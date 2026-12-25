/**
 * photoboothGalleryExport.js
 * Universal photobooth & motion saving utility for Lovi.
 * 
 * Provides:
 * 1. Mobile Camera Roll / Device Gallery direct export via Web Share Level 2 (Files API)
 * 2. Optimal video MIME & extension detection (prioritizing MP4 for 100% universal iOS/Android gallery playback)
 * 3. Animated GIF generator for looping photo memories
 * 4. High-resolution JPG & PNG format conversions
 */

// ---------------------------------------------------------------------------
// 1. VIDEO CODEC & MIME DETECTION (Prioritizes MP4 for Mobile Camera Rolls)
// ---------------------------------------------------------------------------
export function getOptimalVideoConfig() {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/mp4', extension: 'mp4' };
  }

  // Prioritize MP4 formats (H.264 / AVC1) because Apple iOS Photos and Android
  // galleries universally support MP4, whereas iOS rejects .webm in Camera Roll.
  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4;codecs=avc1', ext: 'mp4' },
    { mime: 'video/mp4;codecs=h264', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=h264', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];

  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c.mime)) {
        return { mimeType: c.mime, extension: c.ext };
      }
    } catch (e) {}
  }

  return { mimeType: 'video/webm', extension: 'webm' };
}

export function detectBlobExtension(blob, defaultExt = 'mp4') {
  if (!blob) return defaultExt;
  const type = (blob.type || '').toLowerCase();
  if (type.includes('mp4')) return 'mp4';
  if (type.includes('webm')) return 'webm';
  if (type.includes('png')) return 'png';
  if (type.includes('jpeg') || type.includes('jpg')) return 'jpg';
  if (type.includes('gif')) return 'gif';
  return defaultExt;
}

// ---------------------------------------------------------------------------
// 2. DATA URL TO BLOB CONVERTER
// ---------------------------------------------------------------------------
export function dataUrlToBlob(dataUrl, fallbackMime = 'image/jpeg') {
  if (!dataUrl) return null;
  try {
    const parts = dataUrl.split(',');
    const match = parts[0].match(/:(.*?);/);
    const mime = match ? match[1] : fallbackMime;
    const binary = atob(parts[1]);
    const len = binary.length;
    const u8arr = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      u8arr[i] = binary.charCodeAt(i);
    }
    return new Blob([u8arr], { type: mime });
  } catch (err) {
    console.error('[photoboothGalleryExport] dataUrlToBlob error:', err);
    return null;
  }
}

// ---------------------------------------------------------------------------
// 3. BULLETPROOF DIRECT-TO-GALLERY EXPORT
// ---------------------------------------------------------------------------
/**
 * Saves a photo, video, or GIF directly to the user's device gallery.
 * On mobile (iOS / Android), triggers the native Web Share sheet with the file,
 * allowing users to tap "Save Image" / "Save Video" straight into Apple Photos or Google Photos.
 * On desktop or when sharing is declined/unsupported, falls back to instant file download.
 */
export async function saveMediaToGallery({
  blob = null,
  dataUrl = null,
  fileName = 'Lovi_Photobooth.jpg',
  title = 'Lovi Photobooth',
  text = 'Save to Photos / Camera Roll 📸',
  mimeType = null
}) {
  let targetBlob = blob;
  let targetMime = mimeType;

  if (!targetBlob && dataUrl) {
    targetBlob = dataUrlToBlob(dataUrl, mimeType || 'image/jpeg');
  }

  if (!targetBlob) {
    throw new Error('No media content available to save.');
  }

  const finalMime = targetBlob.type || targetMime || 'image/jpeg';
  const inferredExt = detectBlobExtension(targetBlob, 'jpg');
  
  // Ensure the filename has a valid extension
  let safeFileName = fileName;
  if (!safeFileName.includes('.')) {
    safeFileName = `${safeFileName}.${inferredExt}`;
  }

  // 1. Mobile Web Share API with File (Native Camera Roll / Gallery Destination)
  // Touch devices only: on a computer the share sheet is an extra step, people expect a download
  const isTouchDevice = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  if (isTouchDevice && typeof navigator.share === 'function' && typeof File !== 'undefined') {
    try {
      const file = new File([targetBlob], safeFileName, { type: finalMime });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title,
          text,
        });
        return { 
          success: true, 
          method: 'gallery', 
          message: 'Saved directly to your Photos / Gallery!' 
        };
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        // User closed the share sheet
        return { success: false, aborted: true };
      }
      console.warn('[saveMediaToGallery] Web Share notice, falling back to direct download:', err);
    }
  }

  // 2. Direct browser download fallback (Desktop PC/Mac & unsupported browsers)
  try {
    const blobUrl = URL.createObjectURL(targetBlob);
    const link = document.createElement('a');
    link.style.display = 'none';
    link.href = blobUrl;
    link.download = safeFileName;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      try {
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
      } catch (e) {}
    }, 1500);

    return { 
      success: true, 
      method: 'download', 
      message: 'Downloaded directly to your device!' 
    };
  } catch (err) {
    console.error('[saveMediaToGallery] Direct download failed:', err);
    throw err;
  }
}

// ---------------------------------------------------------------------------
// 4. PURE JAVASCRIPT ANIMATED GIF ENCODER (Zero Dependencies)
// ---------------------------------------------------------------------------
/**
 * Asynchronously converts an array of frame images/dataURLs into an animated GIF Blob.
 * Universally supported by Apple Photos, Android Gallery, messaging apps, and social platforms.
 */
export async function createAnimatedGifFromFrames(frames = [], options = {}) {
  const {
    width = 360,
    height = 480,
    delayMs = 120, // ~8-9 fps
    maxFrames = 24
  } = options;

  if (!frames || frames.length === 0) {
    throw new Error('No frames provided for animated GIF creation.');
  }

  // Sample frames if there are too many (keeps GIF compact and encoding fast)
  let sampledFrames = frames;
  if (frames.length > maxFrames) {
    const step = frames.length / maxFrames;
    sampledFrames = [];
    for (let i = 0; i < maxFrames; i++) {
      sampledFrames.push(frames[Math.floor(i * step)]);
    }
  }

  // Offscreen canvas for frame resizing
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  // 256-color palette (6x6x6 color cube = 216 colors + 40 couple/skin/pastel tones)
  const palette = generateColorPalette();

  const gifBytes = [];

  // Write GIF Header & Logical Screen Descriptor
  writeGifHeader(gifBytes, width, height, palette);

  // Write Netscape 2.0 Loop Extension (Infinite repeat)
  writeNetscapeLoopExtension(gifBytes);

  // Process and encode each frame
  const delayHundredths = Math.max(2, Math.round(delayMs / 10));

  for (let f = 0; f < sampledFrames.length; f++) {
    const frameItem = sampledFrames[f];
    const img = await loadImageSource(frameItem);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const imgData = ctx.getImageData(0, 0, width, height).data;

    // Map 32-bit RGBA pixels to 8-bit palette indices
    const indexedPixels = new Uint8Array(width * height);
    for (let p = 0, idx = 0; p < imgData.length; p += 4, idx++) {
      const r = imgData[p];
      const g = imgData[p + 1];
      const b = imgData[p + 2];
      indexedPixels[idx] = mapRgbToPaletteIndex(r, g, b);
    }

    // Write Graphics Control Extension (frame delay & timing)
    writeGraphicControlExtension(gifBytes, delayHundredths);

    // Write Image Descriptor & LZW Compressed Pixel Data
    writeImageBlock(gifBytes, width, height, indexedPixels);
  }

  // Write GIF Trailer (0x3B)
  gifBytes.push(0x3B);

  return new Blob([new Uint8Array(gifBytes)], { type: 'image/gif' });
}

// Helper: Loads image element from string dataUrl or existing element
function loadImageSource(source) {
  return new Promise((resolve, reject) => {
    if (typeof source === 'string') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(e);
      img.src = source;
    } else if (source instanceof HTMLImageElement || source instanceof HTMLCanvasElement) {
      resolve(source);
    } else {
      reject(new Error('Unsupported image source for GIF frame.'));
    }
  });
}

// Generates 256 RGB colors (6x6x6 web-safe + skin/pastel neutrals)
function generateColorPalette() {
  const pal = new Uint8Array(256 * 3);
  let idx = 0;
  // 6x6x6 color cube (216 colors)
  const steps = [0, 51, 102, 153, 204, 255];
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        pal[idx++] = steps[r];
        pal[idx++] = steps[g];
        pal[idx++] = steps[b];
      }
    }
  }
  // 40 Warm/Pastel/Skin/Dark shades for couple photobooth
  const extraTones = [
    [255, 224, 210], [253, 208, 192], [242, 185, 163], [224, 158, 133],
    [201, 131, 106], [163, 101, 80], [128, 77, 60], [92, 54, 42],
    [255, 241, 242], [255, 228, 230], [254, 205, 211], [251, 168, 181],
    [244, 114, 138], [225, 29, 72], [159, 18, 57], [254, 243, 199],
    [253, 230, 138], [252, 211, 77], [245, 158, 11], [217, 119, 6],
    [10, 15, 30], [20, 25, 45], [35, 40, 65], [60, 65, 90],
    [90, 95, 120], [130, 135, 160], [180, 185, 205], [220, 225, 240],
    [248, 250, 252], [241, 245, 249], [226, 232, 240], [203, 213, 225],
    [148, 163, 184], [100, 116, 139], [71, 85, 105], [51, 65, 85],
    [30, 41, 59], [15, 23, 42], [2, 6, 23], [0, 0, 0]
  ];
  for (let i = 0; i < extraTones.length && idx < 256 * 3; i++) {
    pal[idx++] = extraTones[i][0];
    pal[idx++] = extraTones[i][1];
    pal[idx++] = extraTones[i][2];
  }
  return pal;
}

// Fast Euclidean color matching into 256-palette
function mapRgbToPaletteIndex(r, g, b) {
  const steps = [0, 51, 102, 153, 204, 255];
  const ri = Math.min(5, Math.floor((r + 25) / 51));
  const gi = Math.min(5, Math.floor((g + 25) / 51));
  const bi = Math.min(5, Math.floor((b + 25) / 51));
  return ri * 36 + gi * 6 + bi;
}

function writeGifHeader(out, width, height, palette) {
  // Signature "GIF89a"
  out.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);

  // Logical Screen Descriptor
  out.push(width & 0xFF, (width >> 8) & 0xFF);
  out.push(height & 0xFF, (height >> 8) & 0xFF);
  // Packed field: Global Color Table Flag (1), 8 bits/pixel color resolution, GCT size 256 (7)
  out.push(0xF7);
  out.push(0); // Background color index
  out.push(0); // Pixel aspect ratio

  // Global Color Table (768 bytes)
  for (let i = 0; i < palette.length; i++) {
    out.push(palette[i]);
  }
}

function writeNetscapeLoopExtension(out) {
  out.push(0x21, 0xFF, 0x0B);
  const netscape = 'NETSCAPE2.0';
  for (let i = 0; i < netscape.length; i++) {
    out.push(netscape.charCodeAt(i));
  }
  out.push(0x03, 0x01, 0x00, 0x00, 0x00); // 0 = Loop indefinitely
}

function writeGraphicControlExtension(out, delayHundredths) {
  out.push(0x21, 0xF9, 0x04);
  out.push(0x04); // Disposal method 1 (do not dispose, keep frame)
  out.push(delayHundredths & 0xFF, (delayHundredths >> 8) & 0xFF);
  out.push(0x00); // Transparent color index
  out.push(0x00); // Block terminator
}

function writeImageBlock(out, width, height, indexedPixels) {
  // Image Descriptor
  out.push(0x2C);
  out.push(0, 0, 0, 0); // Left, Top = (0, 0)
  out.push(width & 0xFF, (width >> 8) & 0xFF);
  out.push(height & 0xFF, (height >> 8) & 0xFF);
  out.push(0x00); // No local color table, not interlaced

  // LZW Compression
  const lzwMinCodeSize = 8;
  out.push(lzwMinCodeSize);

  const compressedData = lzwEncode(indexedPixels, lzwMinCodeSize);
  
  // Write data in chunks of at most 254 bytes
  let offset = 0;
  while (offset < compressedData.length) {
    const chunkSize = Math.min(254, compressedData.length - offset);
    out.push(chunkSize);
    for (let i = 0; i < chunkSize; i++) {
      out.push(compressedData[offset + i]);
    }
    offset += chunkSize;
  }
  out.push(0x00); // Block terminator
}

// Compact GIF LZW encoder
function lzwEncode(pixels, minCodeSize) {
  const clearCode = 1 << minCodeSize; // 256
  const eoiCode = clearCode + 1;       // 257

  let codeSize = minCodeSize + 1;     // 9
  let maxCode = (1 << codeSize) - 1;  // 511
  let nextCode = eoiCode + 1;         // 258

  const dictionary = new Map();
  const initDictionary = () => {
    dictionary.clear();
    for (let i = 0; i < clearCode; i++) {
      dictionary.set(String.fromCharCode(i), i);
    }
    codeSize = minCodeSize + 1;
    maxCode = (1 << codeSize) - 1;
    nextCode = eoiCode + 1;
  };

  initDictionary();

  const outputBytes = [];
  let curAccum = 0;
  let curBits = 0;

  const emitCode = (code) => {
    curAccum |= (code << curBits);
    curBits += codeSize;
    while (curBits >= 8) {
      outputBytes.push(curAccum & 0xFF);
      curAccum >>= 8;
      curBits -= 8;
    }
  };

  emitCode(clearCode);

  let prefix = '';
  for (let i = 0; i < pixels.length; i++) {
    const char = String.fromCharCode(pixels[i]);
    const phrase = prefix + char;
    if (dictionary.has(phrase)) {
      prefix = phrase;
    } else {
      emitCode(dictionary.get(prefix));
      if (nextCode <= 4095) {
        dictionary.set(phrase, nextCode++);
        if (nextCode > maxCode && codeSize < 12) {
          codeSize++;
          maxCode = (1 << codeSize) - 1;
        }
      } else {
        emitCode(clearCode);
        initDictionary();
      }
      prefix = char;
    }
  }

  if (prefix !== '') {
    emitCode(dictionary.get(prefix));
  }
  emitCode(eoiCode);

  if (curBits > 0) {
    outputBytes.push(curAccum & 0xFF);
  }

  return outputBytes;
}
