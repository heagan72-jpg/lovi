/**
 * photoUploadHelper.js
 * Client-side photo processing for gallery uploads.
 * Optimizes, compresses, and generates crisp base64 data URLs safe for local storage and fast rendering.
 */

export function processImageFile(file, maxWidth = 960, maxHeight = 960, quality = 0.76) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      return reject(new Error('Please select a valid image file.'));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));

    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to load image.'));

      img.onload = () => {
        let { width, height } = img;

        // Calculate aspect-preserving dimensions
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        // Enable high quality bicubic smoothing
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Fill white background to support any transparency cleanly in JPEG
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);

        ctx.drawImage(img, 0, 0, width, height);

        // Convert to optimized JPEG for web storage and Firestore/RTDB limits (<200KB)
        const dataUrl = canvas.toDataURL('image/jpeg', quality);

        resolve({
          dataUrl,
          name: file.name,
          width,
          height,
          originalSize: file.size,
          optimizedSize: Math.round((dataUrl.length * 3) / 4)
        });
      };

      img.src = event.target.result;
    };

    reader.readAsDataURL(file);
  });
}
