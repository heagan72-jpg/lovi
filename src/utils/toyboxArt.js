/**
 * Our own toys, for the "Toy box" photobooth frames: a wooden shelf, a little train and a crayon drawing.
 * All original shapes. Every toy stands on (x, y): x is its middle, y is the floor, s is its height.
 */
const HAND = "'Caveat', 'Segoe Print', cursive";
const LETTER = "'Fraunces', Georgia, serif";

const shape = (ctx, fill, path) => { ctx.fillStyle = fill; ctx.beginPath(); path(); ctx.fill(); };
const disc = (ctx, fill, x, y, r) => shape(ctx, fill, () => ctx.arc(x, y, r, 0, Math.PI * 2));
const box = (ctx, fill, x, y, w, h, r = 0) => shape(ctx, fill, () => ctx.roundRect(x, y, w, h, r));
const poly = (ctx, fill, points) => shape(ctx, fill, () => { points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); });
const at = (ctx, x, y, rot, draw) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); draw(); ctx.restore(); };
/** Same "random" numbers on both phones, so both print the same strip */
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ---------- Painted wooden toys ----------
/** The dark side of a rounded toy, always on the right: the light comes from the left */
const shade = (ctx, clip, x, y, w, h) => { ctx.save(); ctx.beginPath(); clip(); ctx.clip(); ctx.fillStyle = 'rgb(59 42 34 / 0.13)'; ctx.fillRect(x, y, w, h); ctx.restore(); };

function rings(ctx, x, y, s) {
  box(ctx, '#D9A968', x - s * 0.4, y - s * 0.09, s * 0.8, s * 0.09, s * 0.03);
  box(ctx, '#D9A968', x - s * 0.035, y - s * 0.92, s * 0.07, s * 0.85, s * 0.03);
  ['#C8452F', '#E2A032', '#4F8A6B', '#3C6E99'].forEach((c, i) => {
    const w = s * (0.74 - i * 0.12); const top = y - s * (0.28 + i * 0.185);
    const path = () => ctx.roundRect(x - w / 2, top, w, s * 0.175, s * 0.087);
    shape(ctx, c, path); shade(ctx, path, x + w * 0.2, top, w, s);
  });
  disc(ctx, '#C8452F', x, y - s * 0.94, s * 0.075);
}

function block(ctx, x, y, s, letter, color, rot = 0) {
  at(ctx, x, y, rot, () => {
    poly(ctx, '#B98849', [[s * 0.42, -s * 0.84], [s * 0.56, -s * 0.94], [s * 0.56, -s * 0.12], [s * 0.42, 0]]);
    poly(ctx, '#F0D3A0', [[-s * 0.42, -s * 0.84], [-s * 0.28, -s * 0.94], [s * 0.56, -s * 0.94], [s * 0.42, -s * 0.84]]);
    box(ctx, '#E5BF83', -s * 0.42, -s * 0.84, s * 0.84, s * 0.84, s * 0.04);
    box(ctx, color, -s * 0.34, -s * 0.76, s * 0.68, s * 0.68, s * 0.05);
    ctx.fillStyle = '#FBF1DC';
    ctx.font = `700 ${Math.round(s * 0.6)}px ${LETTER}`;
    ctx.textAlign = 'center';
    ctx.fillText(letter, 0, -s * 0.21);
  });
}

function ball(ctx, x, y, s) {
  const r = s / 2; const path = () => ctx.arc(0, 0, r, 0, Math.PI * 2);
  at(ctx, x, y - r, -0.35, () => {
    shape(ctx, '#F7EBD3', path);
    ctx.save(); ctx.beginPath(); path(); ctx.clip();
    ctx.fillStyle = '#C8452F'; ctx.fillRect(-r, -r * 0.42, s, r * 0.84);
    ctx.fillStyle = '#F7EBD3'; ctx.fillRect(-r, -r * 0.09, s, r * 0.18);
    ctx.restore();
    shade(ctx, () => { path(); ctx.moveTo(r * 0.72, 0); ctx.arc(-r * 0.28, -r * 0.2, r, 0, Math.PI * 2, true); }, -r, -r, s, s);
  });
}

function spinner(ctx, x, y, s) {
  at(ctx, x, y, 0.2, () => {
    box(ctx, '#D9A968', -s * 0.03, -s * 0.98, s * 0.06, s * 0.4, s * 0.02);
    disc(ctx, '#C8452F', 0, -s * 0.97, s * 0.06);
    const path = () => { ctx.moveTo(-s * 0.44, -s * 0.52); ctx.quadraticCurveTo(-s * 0.3, -s * 0.7, 0, -s * 0.7); ctx.quadraticCurveTo(s * 0.3, -s * 0.7, s * 0.44, -s * 0.52); ctx.quadraticCurveTo(s * 0.3, -s * 0.2, 0, 0); ctx.quadraticCurveTo(-s * 0.3, -s * 0.2, -s * 0.44, -s * 0.52); };
    shape(ctx, '#3C6E99', path);
    ctx.save(); ctx.beginPath(); path(); ctx.clip();
    ctx.fillStyle = '#E2A032'; ctx.fillRect(-s, -s * 0.56, s * 2, s * 0.1);
    ctx.fillStyle = '#F7EBD3'; ctx.fillRect(-s, -s * 0.36, s * 2, s * 0.05);
    ctx.restore();
    shade(ctx, path, s * 0.13, -s, s, s);
  });
}

function boat(ctx, x, y, s) {
  box(ctx, '#D9A968', x - s * 0.03, y - s * 0.98, s * 0.05, s * 0.75);
  poly(ctx, '#F7EBD3', [[x + s * 0.06, y - s * 0.94], [x + s * 0.52, y - s * 0.34], [x + s * 0.06, y - s * 0.34]]);
  poly(ctx, '#E2A032', [[x - s * 0.07, y - s * 0.8], [x - s * 0.4, y - s * 0.34], [x - s * 0.07, y - s * 0.34]]);
  const hull = () => { ctx.moveTo(x - s * 0.58, y - s * 0.27); ctx.lineTo(x + s * 0.62, y - s * 0.27); ctx.quadraticCurveTo(x + s * 0.5, y, x + s * 0.3, y); ctx.lineTo(x - s * 0.36, y); ctx.quadraticCurveTo(x - s * 0.54, y - s * 0.04, x - s * 0.58, y - s * 0.27); };
  shape(ctx, '#4F8A6B', hull); shade(ctx, hull, x - s, y - s * 0.09, s * 2, s);
}

function wheels(ctx, y, r, ...xs) {
  xs.forEach(x => { disc(ctx, '#2E211B', x, y - r, r); disc(ctx, '#E2A032', x, y - r, r * 0.62); disc(ctx, '#2E211B', x, y - r, r * 0.17); });
}

function engine(ctx, x, y, s) {
  box(ctx, '#2E211B', x - s * 0.62, y - s * 0.3, s * 1.24, s * 0.1);
  box(ctx, '#C8452F', x - s * 0.62, y - s * 0.86, s * 0.5, s * 0.58, s * 0.03);
  box(ctx, '#8F2D20', x - s * 0.69, y - s * 0.94, s * 0.64, s * 0.1, s * 0.03);
  box(ctx, '#F3D9A2', x - s * 0.51, y - s * 0.75, s * 0.28, s * 0.22, s * 0.03);
  box(ctx, '#D2573F', x - s * 0.14, y - s * 0.62, s * 0.72, s * 0.34, s * 0.09);
  [0.06, 0.34].forEach(d => box(ctx, '#E2A032', x + s * d, y - s * 0.62, s * 0.05, s * 0.34));
  poly(ctx, '#2E211B', [[x + s * 0.32, y - s * 0.62], [x + s * 0.28, y - s * 0.88], [x + s * 0.52, y - s * 0.88], [x + s * 0.48, y - s * 0.62]]);
  poly(ctx, '#2E211B', [[x + s * 0.62, y - s * 0.24], [x + s * 0.8, y - s * 0.05], [x + s * 0.62, y - s * 0.05]]);
  wheels(ctx, y, s * 0.17, x - s * 0.38, x + s * 0.02, x + s * 0.4);
}

function wagon(ctx, x, y, s, color) {
  box(ctx, '#2E211B', x - s * 0.72, y - s * 0.24, s * 1.44, s * 0.05);
  box(ctx, color, x - s * 0.52, y - s * 0.5, s * 1.04, s * 0.28, s * 0.03);
  box(ctx, 'rgb(255 255 255 / 0.22)', x - s * 0.52, y - s * 0.5, s * 1.04, s * 0.06, s * 0.03);
  wheels(ctx, y, s * 0.13, x - s * 0.3, x + s * 0.3);
}

// ---------- Crayon ----------
/** A waxy line: a few thin passes that never quite land on each other */
function crayon(ctx, color, width, points, seed = 7, closed = false) {
  const r = dice(seed * 7919 + 13); const j = () => (r() - 0.5) * width;
  ctx.save();
  ctx.strokeStyle = color; ctx.lineCap = ctx.lineJoin = 'round';
  for (let pass = 0; pass < 5; pass++) {
    ctx.globalAlpha = 0.5; ctx.lineWidth = width * (0.28 + r() * 0.3);
    ctx.beginPath();
    const p = points.map(([x, y]) => [x + j(), y + j()]);
    if (closed) p.push(p[0]);
    ctx.moveTo(...p[0]);
    for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    ctx.lineTo(...p[p.length - 1]);
    ctx.stroke();
  }
  ctx.restore();
}
const round = (x, y, rx, ry = rx, from = 0, to = Math.PI * 2) => Array.from({ length: 17 }, (_, i) => { const a = from + ((to - from) * i) / 16; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
/** Filled in the way a child does it: one zigzag */
function scribble(ctx, color, width, x, y, w, h, seed) {
  const n = Math.max(4, Math.round(h / (width * 0.95)));
  crayon(ctx, color, width, Array.from({ length: n + 1 }, (_, i) => [x + (i % 2 ? w : 0), y + (h * i) / n]), seed);
}

/** The same zigzag kept inside an oval, on a slant */
function scribbleOval(ctx, color, width, x, y, rx, ry, seed) {
  const n = Math.max(6, Math.round((ry * 2) / (width * 0.8)));
  at(ctx, x, y, -0.5, () => crayon(ctx, color, width * 1.2, Array.from({ length: n + 1 }, (_, i) => {
    const t = -0.94 + (1.88 * i) / n; const half = Math.sqrt(1 - t * t) * rx * 1.15;
    return [i % 2 ? half : -half, t * ry];
  }), seed));
}

function crayonSun(ctx, x, y, s, w) {
  crayon(ctx, '#E9A21F', w, round(x, y, s * 0.5), 3);
  scribbleOval(ctx, '#F2BC45', w, x, y, s * 0.45, s * 0.45, 5);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2; crayon(ctx, '#E9A21F', w, [[x + Math.cos(a) * s * 0.68, y + Math.sin(a) * s * 0.68], [x + Math.cos(a) * s * 0.96, y + Math.sin(a) * s * 0.96]], 20 + i); }
}
function crayonHouse(ctx, x, y, s, w) {
  scribble(ctx, '#E58A6D', w, x - s * 0.36, y - s * 0.52, s * 0.72, s * 0.46, 31);
  crayon(ctx, '#B63D2A', w, [[x - s * 0.42, y], [x - s * 0.42, y - s * 0.58], [x - s * 0.42, y - s * 0.58], [x + s * 0.42, y - s * 0.58], [x + s * 0.42, y - s * 0.58], [x + s * 0.42, y]], 32);
  crayon(ctx, '#3C6E99', w, [[x - s * 0.55, y - s * 0.56], [x, y - s * 0.98], [x, y - s * 0.98], [x + s * 0.55, y - s * 0.56]], 33);
  crayon(ctx, '#5B3A29', w, [[x - s * 0.1, y], [x - s * 0.1, y - s * 0.32], [x + s * 0.12, y - s * 0.32], [x + s * 0.12, y]], 34);
}
function crayonFlower(ctx, x, y, s, w, color, seed) {
  crayon(ctx, '#4F8A4B', w, [[x, y], [x + s * 0.05, y - s * 0.35], [x, y - s * 0.62]], seed);
  crayon(ctx, '#4F8A4B', w, [[x, y - s * 0.2], [x + s * 0.2, y - s * 0.36]], seed + 1);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - 0.3; crayon(ctx, color, w, round(x + Math.cos(a) * s * 0.17, y - s * 0.76 + Math.sin(a) * s * 0.17, s * 0.1), seed + 2 + i); }
  crayon(ctx, '#E9A21F', w * 1.5, round(x, y - s * 0.76, s * 0.04), seed + 9);
}
function crayonBalloon(ctx, x, y, s, w, color, seed) {
  scribbleOval(ctx, color, w, x, y - s * 0.66, s * 0.26, s * 0.29, seed);
  crayon(ctx, color, w, round(x, y - s * 0.66, s * 0.28, s * 0.33), seed + 1);
  crayon(ctx, '#5B4A40', w * 0.6, [[x, y - s * 0.32], [x + s * 0.08, y - s * 0.2], [x - s * 0.05, y - s * 0.08], [x + s * 0.02, y]], seed + 2);
}

// ---------- The three frames ----------
export const TOYBOX_BAND = { toy_shelf: [0.2, 0.2], toy_train: [0.13, 0.32], crayon_day: [0.17, 0.27] };

export const TOYBOX_PAPER = {
  toy_shelf(ctx, g, f, initials) {
    const { W, H, top, pad, foot, footTop } = g;
    // Striped wallpaper
    ctx.fillStyle = '#EBD5AA';
    const stripe = W / 40;
    for (let x = stripe / 2; x < W; x += stripe * 2) ctx.fillRect(x, 0, stripe, H);
    // The shelf, right above the photos
    const plank = top * 0.1; const floor = top - plank * 1.7;
    box(ctx, 'rgb(59 42 34 / 0.12)', pad * 0.6, floor + plank, W - pad * 1.2, plank * 0.5);
    box(ctx, '#B97F45', pad * 0.45, floor, W - pad * 0.9, plank, plank * 0.2);
    box(ctx, '#D59F63', pad * 0.45, floor, W - pad * 0.9, plank * 0.34, plank * 0.2);
    const s = floor * 0.76; const span = Math.min(W - pad * 3, s * 8.4); const x = (k) => W / 2 + (k - 0.5) * span;
    rings(ctx, x(0.04), floor, s); boat(ctx, x(0.23), floor, s * 0.92);
    block(ctx, x(0.42), floor, s * 0.72, initials[0], '#C8452F'); block(ctx, x(0.545), floor, s * 0.72, initials[1], '#3C6E99', -0.09);
    ball(ctx, x(0.735), floor, s * 0.62); spinner(ctx, x(0.93), floor, s * 0.86);
    // A paper label for the names
    const lw = W * 0.7; const lh = foot * 0.66; const ly = footTop + (foot - lh) * 0.5;
    box(ctx, 'rgb(59 42 34 / 0.14)', (W - lw) / 2 + W * 0.004, ly + W * 0.005, lw, lh, W * 0.008);
    box(ctx, '#FFFAEE', (W - lw) / 2, ly, lw, lh, W * 0.008);
    [-1, 1].forEach(d => disc(ctx, f.accent, W / 2 + d * (lw / 2 - lh * 0.16), ly + lh / 2, lh * 0.05));
    mats(ctx, g, '#FFFAEE', W * 0.008);
  },
  toy_train(ctx, g, f, initials) {
    const { W, H, top, foot, footTop } = g;
    // Paper flags on a string
    const n = Math.max(9, Math.round(W / (top * 0.72))); const sag = (t) => top * (0.16 + 0.2 * 4 * t * (1 - t)); const flag = W / n;
    for (let i = 0; i < n; i++) {
      const a = i / n + 0.12 / n; const b = (i + 1) / n - 0.12 / n;
      poly(ctx, ['#E2A032', '#F3E6CB', '#D2573F', '#7FB3A3'][i % 4], [[a * W, sag(a)], [b * W, sag(b)], [((a + b) / 2) * W, sag((a + b) / 2) + flag * 0.52]]);
    }
    ctx.strokeStyle = '#F3E6CB'; ctx.lineWidth = W * 0.0022; ctx.beginPath();
    for (let i = 0; i <= 40; i++) ctx.lineTo((i / 40) * W, sag(i / 40));
    ctx.stroke();
    mats(ctx, g, '#F3E6CB', W * 0.007);
    // Hills, and rails along the bottom edge
    const rail = H - foot * 0.13;
    ctx.save(); ctx.beginPath(); ctx.rect(0, footTop, W, foot); ctx.clip();
    [[0.16, 0.36, 0.3], [0.9, 0.42, 0.36], [0.55, 0.5, 0.22]].forEach(([x, w, h], i) => shape(ctx, i === 2 ? '#2F6A6C' : '#296065', () => ctx.ellipse(W * x, rail, W * w, foot * h, 0, Math.PI, 0)));
    ctx.restore();
    box(ctx, '#17383F', 0, rail, W, H - rail);
    for (let x = foot * 0.05; x < W; x += foot * 0.17) box(ctx, '#B98849', x, rail + foot * 0.018, foot * 0.08, foot * 0.04);
    box(ctx, '#E9DCC0', 0, rail, W, foot * 0.018);
    const s = foot * 0.36; const x = W / 2 + s * 2.3; const back = (k) => x - s * (0.12 + 1.42 * k);
    for (const [k, c] of [[1, '#E2A032'], [2, '#7FB3A3'], [3, '#D2573F']]) wagon(ctx, back(k), rail, s, c);
    block(ctx, back(1) - s * 0.04, rail - s * 0.48, s * 0.5, initials[1], '#C8452F');
    block(ctx, back(2) - s * 0.04, rail - s * 0.48, s * 0.5, initials[0], '#3C6E99');
    ball(ctx, back(3) - s * 0.2, rail - s * 0.44, s * 0.4); spinner(ctx, back(3) + s * 0.22, rail - s * 0.46, s * 0.48);
    engine(ctx, x, rail, s);
    [[0.42, 1.05, 0.1], [0.24, 1.26, 0.135], [-0.06, 1.44, 0.17]].forEach(([dx, dy, r]) => disc(ctx, 'rgb(243 230 203 / 0.85)', x + s * dx, rail - s * dy, s * r));
  },
  crayon_day(ctx, g) {
    const { W, H, top, foot, pad } = g;
    const w = Math.min(W * 0.0055, foot * 0.022);
    crayonSun(ctx, pad + top * 0.5, top * 0.46, top * 0.44, w);
    [0, 1, 2, 3].forEach(i => crayon(ctx, ['#C8452F', '#E9A21F', '#4F8A4B', '#3C6E99'][i], w * 1.7, round(W * 0.52, top * 0.86, top * (0.82 - i * 0.1), top * (0.66 - i * 0.1), Math.PI, Math.PI * 2), 50 + i));
    crayonBalloon(ctx, W - pad - top * 0.75, top * 0.92, top * 0.8, w, '#C8452F', 61); crayonBalloon(ctx, W - pad - top * 0.25, top * 0.98, top * 0.7, w, '#3C6E99', 66);
    const ground = H - foot * 0.13; const s = foot * 0.62;
    crayonHouse(ctx, pad + s * 0.55, ground, s, w);
    [[0, 0.55, '#D4577A'], [0.42, 0.72, '#8059A3'], [0.82, 0.5, '#C8452F']].forEach(([dx, h, c], i) => crayonFlower(ctx, W - pad - s * (0.2 + dx), ground, s * h, w * 0.85, c, 80 + i * 12));
    const r = dice(99); const step = W / 90;
    crayon(ctx, '#4F8A4B', w * 1.3, Array.from({ length: 91 }, (_, i) => [i * step, ground - (i % 2 ? foot * (0.03 + r() * 0.05) : 0)]), 95);
    crayon(ctx, '#6FA35F', w * 1.6, Array.from({ length: 30 }, (_, i) => [(i / 29) * W, ground + foot * (0.045 + r() * 0.03)]), 96);
    g.slots.forEach((q, i) => { const m = w * 1.1; crayon(ctx, '#5B4A40', w * 0.9, [[q.x - m, q.y - m], [q.x - m, q.y - m], [q.x + q.w / 2, q.y - m], [q.x + q.w + m, q.y - m], [q.x + q.w + m, q.y - m], [q.x + q.w + m, q.y + q.h / 2], [q.x + q.w + m, q.y + q.h + m], [q.x + q.w + m, q.y + q.h + m], [q.x + q.w / 2, q.y + q.h + m], [q.x - m, q.y + q.h + m], [q.x - m, q.y + q.h + m], [q.x - m, q.y + q.h / 2], [q.x - m, q.y - m]], 110 + i); });
  }
};

function mats(ctx, g, color, m) { g.slots.forEach(q => box(ctx, color, q.x - m, q.y - m, q.w + m * 2, q.h + m * 2, m * 0.6)); }

/** Masking tape over two corners of the crayon frame's photos: it lies on top of the photo */
export function toyboxOverlay(ctx, g, frame) {
  if (frame.id !== 'crayon_day') return;
  const u = g.W / 100; const first = g.slots[0]; const last = g.slots[g.slots.length - 1];
  [[first.x, first.y, -0.72], [last.x + last.w, last.y + last.h, -0.78], [last.x + last.w, first.y, 0.7], [first.x, last.y + last.h, 0.76]].forEach(([x, y, rot], i) => at(ctx, x, y, rot, () => {
    const l = u * 4.6; const h = u * 1.35; const teeth = 5;
    const edge = (side) => Array.from({ length: teeth + 1 }, (_, k) => [side * (l + (k % 2 ? u * 0.25 : 0)), side * h * (-1 + (2 * k) / teeth)]);
    ctx.globalAlpha = 0.88;
    poly(ctx, i % 2 ? '#E9CF8E' : '#E6D7B2', [...edge(1), ...edge(-1)]);
  }));
}

export const TOYBOX_TYPE = { toy_shelf: (s) => `600 ${s}px ${LETTER}`, toy_train: (s) => `600 ${s}px ${LETTER}`, crayon_day: (s) => `700 ${Math.round(s * 1.35)}px ${HAND}` };
export const TOYBOX_FONTS = [`600 80px ${LETTER}`, `700 80px ${LETTER}`, `700 80px ${HAND}`];
