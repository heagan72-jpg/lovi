/**
 * The one place a photobooth strip is described and drawn: frame designs, slot geometry, paper art, footer.
 * Thumbnails, the live preview, the download and the motion video all call drawStrip, so they always match.
 * Everything is drawn in layout units (layout.canvasWidth x canvasHeight); callers scale the context.
 */
import { drawCoverImage } from './photoboothWebRTC';
import {
  drawCanvasCheckerboard,
  drawCanvasCuteAlien,
  drawCanvasPizzaPlanetLogo,
  drawCanvasTheClaw
} from '../components/PhotoboothToyStoryDecorations';
import { TOYBOX_BAND, TOYBOX_FONTS, TOYBOX_PAPER, TOYBOX_TYPE, toyboxOverlay } from './toyboxArt';

export const FRAME_GROUPS = ['Plain', 'Patterned', 'Toy box', 'Toy Story'];

export const FRAMES = [
  { id: 'classic_white', name: 'White', group: 'Plain', bg: '#FFFFFF', text: '#18181B', secondaryText: '#71717A', accent: '#18181B' },
  { id: 'booth_black', name: 'Black', group: 'Plain', bg: '#141211', text: '#F4EFE8', secondaryText: '#A79F97', accent: '#F4EFE8' },
  { id: 'cream', name: 'Cream', group: 'Plain', bg: '#F8F3E8', text: '#2F2A24', secondaryText: '#7B7063', accent: '#B99B5F' },
  { id: 'linen', name: 'Stitched linen', group: 'Plain', bg: '#E9E1D1', text: '#3F3830', secondaryText: '#74695B', accent: '#A4503C' },

  { id: 'airmail', name: 'Airmail', group: 'Patterned', bg: '#FBF7EE', text: '#1F3560', secondaryText: '#5B6780', accent: '#C2322F' },
  { id: 'gingham', name: 'Picnic gingham', group: 'Patterned', bg: '#FFFBF4', text: '#8E2A22', secondaryText: '#A2574E', accent: '#C4473A' },
  { id: 'hearts', name: 'Hearts', group: 'Patterned', bg: '#FBE6E3', text: '#8F1F34', secondaryText: '#A85563', accent: '#D4475B' },
  { id: 'blush', name: 'Blossom', group: 'Patterned', bg: '#FCEFF1', text: '#7A2440', secondaryText: '#9A5468', accent: '#E58CA4' },
  { id: 'sage', name: 'Eucalyptus', group: 'Patterned', bg: '#EDF1E6', text: '#2C4630', secondaryText: '#5D7560', accent: '#7F9C7B' },
  { id: 'navy', name: 'Starry night', group: 'Patterned', bg: '#1B2743', text: '#F6F0DC', secondaryText: '#AEB8CF', accent: '#EBD594' },
  { id: 'charcoal', name: '35mm film', group: 'Patterned', bg: '#171513', text: '#F3EEE6', secondaryText: '#A8A096', accent: '#F0913A' },

  { id: 'toy_shelf', name: 'Toy shelf', group: 'Toy box', bg: '#F4E3C1', text: '#3B2A22', secondaryText: '#7A6250', accent: '#B97F45' },
  { id: 'toy_train', name: 'Little train', group: 'Toy box', bg: '#1F4E55', text: '#F7EBD3', secondaryText: '#BFD3CB', accent: '#E2A032' },
  { id: 'crayon_day', name: 'Crayon drawing', group: 'Toy box', bg: '#FFFDF6', text: '#3C4A78', secondaryText: '#75695F', accent: '#C8452F' },

  { id: 'pizza_planet', name: 'Pizza Planet Shuttle', group: 'Toy Story', bg: '#FFFDF9', text: '#991B1B', secondaryText: '#DC2626', accent: '#EA580C', slotStroke: '#DC2626' },
  { id: 'alien_toystory', name: 'Alien & The Claw', group: 'Toy Story', bg: '#0F172A', text: '#4ADE80', secondaryText: '#93C5FD', accent: '#F59E0B', slotStroke: '#22C55E' },
  { id: 'andy_cloud', name: "Andy's Room", group: 'Toy Story', bg: '#E0F2FE', text: '#1E3A8A', secondaryText: '#0284C7', accent: '#EA580C', slotStroke: '#38BDF8' }
];

export const PHOTO_FILTERS = {
  color: 'none',
  bw: 'grayscale(100%) contrast(118%) brightness(102%)',
  vintage: 'sepia(45%) contrast(110%) brightness(102%)',
  warm: 'sepia(22%) saturate(125%) contrast(105%)',
  soft_pink: 'contrast(102%) brightness(105%) saturate(112%) hue-rotate(-8deg)'
};

const SERIF = "'Newsreader', Georgia, serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

let fontsReady = null;
/** Canvas text falls back silently if a web font hasn't loaded yet, so wait for it once. */
export function stripFontsReady() {
  if (!fontsReady) {
    fontsReady = Promise.all([`500 80px ${SERIF}`, `italic 400 80px ${SERIF}`, ...TOYBOX_FONTS].map(f => document.fonts.load(f))).catch(() => {});
  }
  return fontsReady;
}

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------

/** Margins and photo slots. Each slot: { x, y, w, h, shot, part: 'both' | 'left' | 'right' }. */
export function stripGeometry(layout, frame) {
  const W = layout.canvasWidth;
  const H = layout.canvasHeight;
  const wide = W / H >= 0.75;
  const pad = Math.round(W * 0.055);
  const toy = frame.group === 'Toy Story';

  // Toy Story prints need a header band for their artwork; the others have even margins like a real strip
  const band = TOYBOX_BAND[frame.id];
  const bandUnit = Math.min(W, H * 0.8); // wide prints would otherwise lose too much photo to the artwork
  const top = band ? Math.round(bandUnit * band[0]) : toy ? Math.round(H * (wide ? 0.095 : frame.id === 'andy_cloud' ? 0.045 : 0.07)) : pad;
  const foot = band ? Math.round(bandUnit * band[1]) : toy ? Math.round(H * (wide ? 0.13 : 0.095)) : Math.round(W * (W > 2400 ? 0.13 : 0.19));
  const checker = frame.id === 'pizza_planet' ? Math.min(Math.round(W * 0.03), Math.round(top * 0.22)) : 0;
  const photosBottom = H - foot - (checker ? checker + 28 : 0);

  const dual = layout.id === 'dual_side';
  const cols = dual || layout.id === 'quad_2x2' ? 2 : 1;
  const rows = dual ? 1 : layout.cutsCount / cols;
  const gap = Math.round(W * 0.018);
  const w = Math.floor((W - pad * 2 - gap * (cols - 1)) / cols);
  const h = Math.floor((photosBottom - top - gap * (rows - 1)) / rows);

  const slots = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      slots.push({
        x: pad + c * (w + gap),
        y: top + r * (h + gap),
        w,
        h,
        shot: dual ? 0 : r * cols + c,
        part: dual ? (c === 0 ? 'left' : 'right') : 'both'
      });
    }
  }
  return { W, H, bg: frame.bg, pad, top, foot, footTop: H - foot, checker, slots };
}

/** Both partners must print the same strip, so left/right is decided by user id, not by who is looking. */
export function isMyPhotoLeft(currentUser, partner) {
  const mine = String(currentUser?.id || currentUser?.uid || '').trim();
  const theirs = String(partner?.id || partner?.uid || '').trim();
  return !theirs || mine.localeCompare(theirs) <= 0;
}

export function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** shots ({ userFrame, partnerFrame }) -> [{ left, right }] images; right is null when both frames are one photo. */
export async function loadStripImages(shots = [], currentUser, partner) {
  const mineLeft = isMyPhotoLeft(currentUser, partner);
  return Promise.all((shots || []).map(async (s) => {
    const same = s?.userFrame === s?.partnerFrame;
    const [mine, theirs] = await Promise.all([loadImage(s?.userFrame), same ? null : loadImage(s?.partnerFrame)]);
    if (!mine || !theirs) return { left: mine || theirs, right: null };
    return mineLeft ? { left: mine, right: theirs } : { left: theirs, right: mine };
  }));
}

// ---------------------------------------------------------------------------
// Little drawings
// ---------------------------------------------------------------------------

function heart(ctx, x, y, s, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.45);
  ctx.bezierCurveTo(-s * 0.95, -s * 0.15, -s * 0.5, -s * 0.8, 0, -s * 0.28);
  ctx.bezierCurveTo(s * 0.5, -s * 0.8, s * 0.95, -s * 0.15, 0, s * 0.45);
  ctx.fill();
  ctx.restore();
}

function blossom(ctx, x, y, s, rot, petal, center) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = petal;
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    // A petal with the small notch that makes it read as cherry blossom
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-s * 0.5, -s * 0.3, -s * 0.42, -s * 0.95, -s * 0.12, -s);
    ctx.lineTo(0, -s * 0.86);
    ctx.lineTo(s * 0.12, -s);
    ctx.bezierCurveTo(s * 0.42, -s * 0.95, s * 0.5, -s * 0.3, 0, 0);
    ctx.fill();
  }
  ctx.fillStyle = center;
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.arc(0, -s * 0.3, s * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function sprig(ctx, x, y, len, rot, light, dark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = dark;
  ctx.lineWidth = len * 0.018;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.1, len, 0);
  ctx.stroke();
  for (let i = 1; i <= 6; i++) {
    const t = i / 6.4;
    const leaf = len * (0.17 - t * 0.07);
    const stemY = -len * 0.2 * t * (1 - t);
    [-1, 1].forEach((side) => {
      ctx.fillStyle = (i + (side > 0 ? 1 : 0)) % 2 ? light : dark;
      ctx.beginPath();
      ctx.ellipse(t * len + leaf * 0.35, stemY + side * leaf * 0.75, leaf, leaf * 0.52, side * 0.95, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

function sparkle(ctx, x, y, s) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? s * 0.22 : s;
    const a = (i * Math.PI) / 4;
    ctx.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r);
  }
  ctx.fill();
}

/** Staggered wrapping-paper grid that leaves the photo area and footer text clear. fn(x, y, n) */
function scatter(ctx, g, step, fn) {
  let n = 0;
  for (let row = 0, y = step * 0.4; y < g.H + step; y += step * 0.86, row++) {
    for (let x = row % 2 ? 0 : step / 2; x < g.W + step; x += step) {
      n++;
      const onText = y > g.footTop && x > g.W * 0.17 && x < g.W * 0.83;
      if (!onText) fn(x, y, n);
    }
  }
  // Clean paper behind the photos: shapes sliced by the thin gaps between cuts look like mistakes
  const last = g.slots[g.slots.length - 1];
  const ink = ctx.fillStyle;
  ctx.fillStyle = g.bg;
  ctx.fillRect(g.pad, g.top, last.x + last.w - g.pad, last.y + last.h - g.top);
  ctx.fillStyle = ink;
}

// ---------------------------------------------------------------------------
// Paper (under the photos), extras (over the photos)
// ---------------------------------------------------------------------------

const PAPER = {
  cream(ctx, g, f) {
    const u = g.W / 100;
    ctx.strokeStyle = f.accent;
    ctx.lineWidth = u * 0.32;
    ctx.strokeRect(u * 1.8, u * 1.8, g.W - u * 3.6, g.H - u * 3.6);
    ctx.lineWidth = u * 0.12;
    ctx.strokeRect(u * 2.7, u * 2.7, g.W - u * 5.4, g.H - u * 5.4);
  },
  linen(ctx, g, f) {
    const u = g.W / 100;
    ctx.strokeStyle = f.accent;
    ctx.lineWidth = u * 0.42;
    ctx.lineCap = 'round';
    ctx.setLineDash([u * 1.7, u * 1.3]);
    ctx.strokeRect(u * 2.4, u * 2.4, g.W - u * 4.8, g.H - u * 4.8);
    ctx.setLineDash([]);
  },
  airmail(ctx, g, f) {
    const { W, H } = g;
    const band = W * 0.028;
    const step = W * 0.036;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.rect(band, band, W - band * 2, H - band * 2);
    ctx.clip('evenodd');
    // Slanted stripes: red, paper, blue, paper
    for (let i = 0, x = -H * 0.6; x < W + step; x += step, i++) {
      if (i % 2) continue;
      ctx.fillStyle = i % 4 ? '#26467F' : f.accent;
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(x + step, H);
      ctx.lineTo(x + step + H * 0.6, 0);
      ctx.lineTo(x + H * 0.6, 0);
      ctx.fill();
    }
    ctx.restore();
    // Postmark
    const r = Math.min(W * 0.055, g.foot * 0.27);
    const cx = W - g.pad - r * 1.15;
    const cy = g.footTop + g.foot * 0.46;
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.strokeStyle = f.text;
    ctx.lineWidth = r * 0.06;
    [r, r * 0.72].forEach((q) => { ctx.beginPath(); ctx.arc(cx, cy, q, 0, Math.PI * 2); ctx.stroke(); });
    ctx.fillStyle = f.text;
    heart(ctx, cx, cy + r * 0.05, r * 0.42);
    ctx.restore();
  },
  gingham(ctx, g, f) {
    const { W, H } = g;
    const cell = W / 26;
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = f.accent;
    for (let x = 0; x < W; x += cell * 2) ctx.fillRect(x, 0, cell, H);
    for (let y = 0; y < H; y += cell * 2) ctx.fillRect(0, y, W, cell);
    ctx.restore();
    // Plain mats around the photos, and a label for the text
    ctx.fillStyle = f.bg;
    const mat = W * 0.009;
    g.slots.forEach(s => ctx.fillRect(s.x - mat, s.y - mat, s.w + mat * 2, s.h + mat * 2));
    const lw = W * 0.72;
    const lh = g.foot * 0.74;
    const ly = g.footTop + (g.foot - lh) * 0.42;
    ctx.beginPath();
    ctx.roundRect((W - lw) / 2, ly, lw, lh, W * 0.012);
    ctx.fill();
    ctx.strokeStyle = f.accent;
    ctx.lineWidth = W * 0.002;
    ctx.beginPath();
    ctx.roundRect((W - lw) / 2 + mat, ly + mat, lw - mat * 2, lh - mat * 2, W * 0.007);
    ctx.stroke();
  },
  hearts(ctx, g, f) {
    const step = g.W * 0.066;
    scatter(ctx, g, step, (x, y, n) => {
      ctx.fillStyle = n % 3 ? f.accent : '#F2A7AE';
      heart(ctx, x, y, step * (n % 3 ? 0.36 : 0.27), ((n * 37) % 11 - 5) * 0.06);
    });
  },
  blush(ctx, g) {
    const step = g.W * 0.105;
    scatter(ctx, g, step, (x, y, n) => {
      ctx.save();
      ctx.globalAlpha = 0.55;
      blossom(ctx, x, y, step * (n % 2 ? 0.2 : 0.27), n * 1.3, '#F6C6D2', '#D9788F');
      ctx.restore();
    });
  },
  navy(ctx, g, f) {
    const step = g.W * 0.075;
    ctx.fillStyle = f.accent;
    scatter(ctx, g, step, (x, y, n) => {
      const dx = ((n * 53) % 17 - 8) * step * 0.03;
      const dy = ((n * 29) % 13 - 6) * step * 0.04;
      if (n % 3 === 0) sparkle(ctx, x + dx, y + dy, step * 0.3);
      else { ctx.beginPath(); ctx.arc(x + dx, y + dy, step * (n % 2 ? 0.055 : 0.035), 0, Math.PI * 2); ctx.fill(); }
    });
    // Crescent moon, cut out of a disc in the paper colour
    const r = Math.min(g.W * 0.045, g.foot * 0.22);
    const cx = g.W * 0.115;
    const cy = g.footTop + g.foot * 0.46;
    ctx.fillStyle = f.bg;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = f.accent;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = f.bg;
    ctx.beginPath(); ctx.arc(cx + r * 0.45, cy - r * 0.18, r * 0.85, 0, Math.PI * 2); ctx.fill();
  },
  charcoal(ctx, g, f) {
    // Sprocket holes down both edges, frame numbers in the film's orange ink
    const w = g.pad * 0.44;
    const h = g.pad * 0.6;
    const count = Math.round(g.H / (h * 1.75));
    const step = g.H / count;
    ctx.fillStyle = '#F3EEE6';
    for (let i = 0; i < count; i++) {
      const y = i * step + (step - h) / 2;
      [(g.pad - w) / 2, g.W - (g.pad + w) / 2].forEach((x) => {
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, w * 0.26);
        ctx.fill();
      });
    }
    ctx.fillStyle = f.accent;
    ctx.font = `600 ${Math.round(g.W * 0.02)}px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('▸ 12', g.pad * 1.1, g.H - g.foot * 0.14);
    ctx.textAlign = 'right';
    ctx.fillText('12A', g.W - g.pad * 1.1, g.H - g.foot * 0.14);
  },
  pizza_planet(ctx, g) {
    const { W, H, top, checker } = g;
    const sq = Math.round(checker / 2);
    drawCanvasCheckerboard(ctx, 16, 16, W - 32, checker, sq, '#DC2626', '#FFFFFF');
    const logoW = Math.min(Math.round(W * 0.32), Math.round(top * 1.5));
    const logoY = 16 + checker + Math.round((top - 16 - checker) / 2);
    drawCanvasPizzaPlanetLogo(ctx, W / 2, logoY, logoW);
    const alien = Math.min(Math.round(W * 0.075), Math.round(top * 0.36));
    drawCanvasCuteAlien(ctx, Math.round(W * 0.14), logoY, alien, 'waving', true);
    drawCanvasCuteAlien(ctx, W - Math.round(W * 0.14), logoY, alien, 'smile', false);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = Math.max(5, Math.round(W * 0.009));
    ctx.strokeRect(16, 16, W - 32, H - 32);
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    drawCanvasCheckerboard(ctx, 16, g.footTop - checker - 8, W - 32, checker, sq, '#DC2626', '#FFFFFF');
  },
  alien_toystory(ctx, g) {
    const { W, H, top, foot } = g;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#060913');
    grad.addColorStop(0.5, '#0D1326');
    grad.addColorStop(1, '#1A1033');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = Math.max(5, Math.round(W * 0.009));
    ctx.strokeRect(16, 16, W - 32, H - 32);
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    drawCanvasTheClaw(ctx, W / 2, Math.round(top * 0.3), Math.min(Math.round(W * 0.11), Math.round(top * 0.44)));
    const size = Math.min(Math.round(W * 0.082), Math.round(top * 0.38));
    const y = Math.round(top * 0.72);
    drawCanvasCuteAlien(ctx, W / 2 - Math.round(size * 1.3), y - 2, size * 0.9, 'smile', false);
    drawCanvasCuteAlien(ctx, W / 2, y, size, 'ooo', false);
    drawCanvasCuteAlien(ctx, W / 2 + Math.round(size * 1.3), y - 2, size * 0.9, 'waving', true);
    corners(ctx, g, ['🛸', '🚀', '🪐', '⭐'], Math.min(Math.round(W * 0.032), Math.round(top * 0.35)), foot);
  },
  andy_cloud(ctx, g) {
    const { W, H, foot } = g;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#BAE6FD');
    grad.addColorStop(0.5, '#E0F2FE');
    grad.addColorStop(1, '#F0F9FF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = Math.max(4, Math.round(W * 0.008));
    ctx.strokeRect(20, 20, W - 40, H - 40);
    corners(ctx, g, ['☁️', '⭐', '🤠', '☁️'], Math.round(W * 0.03), foot);
  }
};

function corners(ctx, g, [tl, tr, bl, br], size, foot) {
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(tl, size * 1.6, g.top * 0.6);
  ctx.fillText(tr, g.W - size * 1.6, g.top * 0.6);
  ctx.fillText(bl, size * 1.6, g.H - foot * 0.35);
  ctx.fillText(br, g.W - size * 1.6, g.H - foot * 0.35);
}

/** Art that overlaps the photo corners. Drawn last so it sits on top of photos and video. */
export function drawStripOverlay(ctx, layout, frame) {
  const g = stripGeometry(layout, frame);
  const u = g.W / 100;
  toyboxOverlay(ctx, g, frame);
  const last = g.slots[g.slots.length - 1];
  const right = last.x + last.w;
  const bottom = last.y + last.h;
  if (frame.id === 'blush') {
    [[g.pad, g.top, 1], [right, bottom, -1]].forEach(([x, y, d]) => {
      blossom(ctx, x + d * u * 6.6, y - d * u * 0.4, u * 2.9, 0.9, '#FBD9E1', '#D9788F');
      blossom(ctx, x - d * u * 0.2, y + d * u * 6.8, u * 2.6, 2.1, '#F3AFC0', '#B84A68');
      blossom(ctx, x + d * u * 1.4, y + d * u * 1.2, u * 4.6, 0.2, '#F8C3D0', '#C95F7B');
    });
  }
  if (frame.id === 'sage') {
    sprig(ctx, g.pad - u * 2, g.top + u * 12, u * 17, -0.95, '#A5BB9E', '#6F8D6C');
    sprig(ctx, g.pad + u * 1, g.top + u * 3, u * 14, -0.12, '#B4C7AD', '#7F9C7B');
    sprig(ctx, right + u * 2, bottom - u * 12, u * 17, Math.PI - 0.95, '#A5BB9E', '#6F8D6C');
    sprig(ctx, right - u * 1, bottom - u * 3, u * 14, Math.PI - 0.12, '#B4C7AD', '#7F9C7B');
  }
}

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------

/** Centred text that shrinks until it fits, so long names and captions are never cut off. */
function fitText(ctx, text, x, y, maxWidth, size, font) {
  ctx.textAlign = 'center';
  ctx.font = font(size);
  const width = ctx.measureText(text).width;
  if (width > maxWidth) ctx.font = font(Math.floor((size * maxWidth) / width));
  ctx.fillText(text, x, y);
}

const TOY_FOOTER = {
  pizza_planet: { title: 'Pizza Planet delivery shuttle', caption: 'Serving our love to the local star cluster', titleColor: '#DC2626', captionColor: '#B91C1C', aliens: ['ooo', 'waving'] },
  alien_toystory: { title: 'The claw has chosen us', caption: 'Picked out of everyone', titleColor: '#F59E0B', captionColor: '#86EFAC', aliens: ['smile', 'ooo'] },
  andy_cloud: { title: 'Andy’s room', caption: 'Best friends, near or far', titleColor: '#EA580C', captionColor: '#0369A1' }
};

function drawFooter(ctx, g, frame, { names, cities, caption, date }) {
  const { W, foot, footTop } = g;
  const mid = W / 2;
  const pad2 = (n) => String(n).padStart(2, '0');
  const stamp = `${date.getFullYear()}.${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}  ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;

  const toy = TOY_FOOTER[frame.id];
  if (toy) {
    const line = foot / 5.2;
    if (toy.aliens) {
      const size = Math.min(Math.round(W * 0.08), Math.round(foot * 0.42));
      drawCanvasCuteAlien(ctx, Math.round(W * 0.12), footTop + line * 2.5, size, toy.aliens[0], false);
      drawCanvasCuteAlien(ctx, W - Math.round(W * 0.12), footTop + line * 2.5, size, toy.aliens[1], true);
    }
    const max = W * 0.64;
    const sans = (weight) => (s) => `${weight} ${s}px 'Plus Jakarta Sans', sans-serif`;
    ctx.fillStyle = toy.titleColor;
    fitText(ctx, toy.title, mid, footTop + line, max, Math.min(W * 0.024, line * 0.65), sans(800));
    ctx.fillStyle = frame.text;
    fitText(ctx, names.join(' & '), mid, footTop + line * 2.2, max, Math.min(W * 0.04, line * 0.95), s => `700 ${s}px 'Playfair Display', serif`);
    ctx.fillStyle = frame.secondaryText;
    fitText(ctx, [cities.join(' / '), stamp].filter(Boolean).join('   '), mid, footTop + line * 3.3, max, Math.min(W * 0.022, line * 0.6), sans(600));
    ctx.fillStyle = toy.captionColor;
    fitText(ctx, `“${caption || toy.caption}”`, mid, footTop + line * 4.3, max, Math.min(W * 0.025, line * 0.65), s => `italic 600 ${s}px ${SERIF}`);
    return;
  }

  // Toy box art leaves its own gap for the text: [name, date, caption] heights, and width
  const room = { toy_shelf: [0.44, 0.59, 0.74, 0.58], toy_train: [0.2, 0.3, 0.41, 0.8], crayon_day: [0.4, 0.55, 0.72, 0.46] }[frame.id];
  const max = W * (room ? room[3] : 0.62);
  const [nameY, stampY] = room || (caption ? [0.38, 0.55] : [0.47, 0.65]);
  const nameFont = TOYBOX_TYPE[frame.id] || (s => `500 ${s}px ${SERIF}`);
  ctx.fillStyle = frame.text;
  fitText(ctx, names.join(' & '), mid, footTop + foot * nameY, max, Math.min(W * 0.044, foot * (room ? 0.145 : 0.24)), nameFont);
  ctx.fillStyle = frame.secondaryText;
  fitText(ctx, [stamp, cities.join(' / ')].filter(Boolean).join('   '), mid, footTop + foot * stampY, max, Math.min(W * 0.019, foot * (room ? 0.062 : 0.1)), s => `500 ${s}px ${MONO}`);
  if (caption) {
    ctx.fillStyle = frame.text;
    fitText(ctx, `“${caption}”`, mid, footTop + foot * (room ? room[2] : 0.75), max, Math.min(W * 0.027, foot * (room ? 0.085 : 0.145)), s => `italic 400 ${s}px ${SERIF}`);
  }
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

function drawPlaceholder(ctx, x, y, w, h, tone) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = tone ? '#D9D2C8' : '#CBC3B8';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = tone ? '#B9AFA2' : '#A99F92';
  const r = Math.min(w, h) * 0.2;
  const cx = x + w / 2;
  ctx.beginPath(); ctx.arc(cx, y + h * 0.42, r, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx, y + h * 0.42 + r * 3.1, r * 2, r * 1.9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSlot(ctx, slot, pair) {
  const { x, y, w, h, part } = slot;
  const put = (img, tone, ...box) => {
    // Fill the cut and crop toward the face; fitting the whole wide webcam image left empty bars
    if (img) drawCoverImage(ctx, img, ...box, false, 0.38, 0.5, false);
    else drawPlaceholder(ctx, ...box, tone);
  };
  if (part !== 'both') {
    put(part === 'left' ? pair?.left : (pair?.right || pair?.left), part === 'left' ? 0 : 1, x, y, w, h);
    return;
  }
  if (pair && !pair.right) { put(pair.left, 0, x, y, w, h); return; }

  // Two people share the cut: side by side, or stacked when the cut is tall and the photos are wide
  const wideShot = !pair || pair.left.naturalWidth >= pair.left.naturalHeight;
  if (h >= w * 0.85 && wideShot) {
    const half = Math.floor(h / 2);
    put(pair?.left, 0, x, y, w, half);
    put(pair?.right, 1, x, y + half, w, h - half);
  } else {
    const half = Math.floor(w / 2);
    put(pair?.left, 0, x, y, half, h);
    put(pair?.right, 1, x + half, y, w - half, h);
  }
}

/**
 * Draw a whole strip in layout units.
 * images: [{ left, right }] from loadStripImages; leave empty for a preview with placeholders.
 */
export function drawStrip(ctx, { layout, frame, images = [], filter = 'color', currentUser, partner, caption = '', date = new Date() }) {
  const g = stripGeometry(layout, frame);
  const city = (u) => {
    const c = u?.city?.split(',')[0]?.trim();
    return c && !/waiting/i.test(c) ? c : null; // an unpaired partner's city is the placeholder "Waiting to connect"
  };

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = frame.bg;
  ctx.fillRect(0, 0, g.W, g.H);
  if (PAPER[frame.id]) PAPER[frame.id](ctx, g, frame);
  const names = [currentUser?.name || 'You', partner?.name || 'Partner'];
  TOYBOX_PAPER[frame.id]?.(ctx, g, frame, names.map(n => ([...n.trim()][0] || '?').toUpperCase()));

  g.slots.forEach((slot) => {
    ctx.filter = images.length ? (PHOTO_FILTERS[filter] || 'none') : 'none';
    drawSlot(ctx, slot, images[slot.shot] || images[0]);
    ctx.filter = 'none';
    if (frame.slotStroke) {
      ctx.strokeStyle = frame.slotStroke;
      ctx.lineWidth = 6;
      ctx.strokeRect(slot.x, slot.y, slot.w, slot.h);
    }
  });

  drawStripOverlay(ctx, layout, frame);
  drawFooter(ctx, g, frame, {
    names,
    cities: [city(currentUser), city(partner)].filter(Boolean),
    caption: (caption || '').trim(),
    date
  });
  ctx.restore();
}
