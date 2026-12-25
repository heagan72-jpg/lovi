// Everything the two of you kept, as one .zip: the photos as ordinary files, and a page that shows it all without Lovi.

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function crc32(bytes) { let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) c = TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

/** A .zip without compression: photos and videos are compressed already. shortcut: at most 4 GB and 65,535 files, move to zip64 beyond that */
export function zip(files, when = new Date()) {
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1);
  const day = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const parts = []; const list = []; let at = 0; let listSize = 0;
  for (const { name, bytes } of files) {
    const path = new TextEncoder().encode(name);
    const about = new DataView(new ArrayBuffer(26)); // the part both headers share
    [[0, 20], [2, 0x0800], [4, 0], [6, time], [8, day], [22, path.length], [24, 0]].forEach(([o, v]) => about.setUint16(o, v, true));
    [[10, crc32(bytes)], [14, bytes.length], [18, bytes.length]].forEach(([o, v]) => about.setUint32(o, v, true));
    const entry = new DataView(new ArrayBuffer(14)); entry.setUint32(10, at, true);
    parts.push(Uint8Array.of(0x50, 0x4B, 3, 4), about, path, bytes);
    list.push(Uint8Array.of(0x50, 0x4B, 1, 2, 20, 0), about, entry, path);
    at += 30 + path.length + bytes.length; listSize += 46 + path.length;
  }
  const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054B50, true);
  end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, listSize, true); end.setUint32(16, at, true);
  return new Blob([...parts, ...list, end], { type: 'application/zip' });
}

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fileSafe = (v) => String(v || '').normalize('NFC').replace(/[^\p{L}\p{N} _-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 50).trim();
const KINDS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/heic': 'heic', 'image/avif': 'avif', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };

async function read(url) {
  if (!/^(data:|blob:|https?:)/i.test(url)) throw new Error('not a file');
  const answer = await fetch(url); if (!answer.ok) throw new Error(`status ${answer.status}`);
  const kind = KINDS[(answer.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()];
  if (!kind) throw new Error('not a photo or video'); // an error page is no photo
  return { kind, bytes: new Uint8Array(await answer.arrayBuffer()) };
}

// Letters say "Just now" for ever; the moment they were sent is in their id
const sentOn = (letter) => { const ms = Number(/^letter_(\d{13})_/.exec(letter.id)?.[1]); return ms ? new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : letter.date; };

/** Returns { blob, photos, missing }. `missing` counts the files that could not be read, so the person can be told. */
export async function archiveMemories({ names, memories = [], letters = [], notes = [], capsules = [] }, onProgress) {
  const files = []; let photos = 0; let missing = 0;
  const keep = async (url, title) => {
    try {
      const { kind, bytes } = await read(url);
      const name = `photos/${String(files.length + 1).padStart(3, '0')} ${fileSafe(title) || 'Photo'}.${kind}`;
      files.push({ name, bytes }); photos++; onProgress?.(photos);
      const src = name.split('/').map(encodeURIComponent).join('/');
      return /mp4|webm|mov/.test(kind) ? `<video src="${src}" controls></video>` : `<img src="${src}" alt="${esc(title)}" loading="lazy">`;
    } catch { missing++; return '<p class="small">This file could not be saved.</p>'; }
  };
  const item = (title, small, text, media = '') => `<article>${media}<h3>${esc(title)}</h3><p class="small">${esc(small.filter(Boolean).join(', '))}</p><p>${esc(text)}</p></article>`;
  const part = (title, items) => (items.length ? `<h2>${title}</h2><div class="${title.toLowerCase()}">${items.join('\n')}</div>` : '');

  // One after the other: a phone cannot hold hundreds of photos twice
  const kept = [];
  for (const m of memories) {
    const media = (m.imageUrl ? await keep(m.imageUrl, m.title) : '') + (m.motionUrl ? await keep(m.motionUrl, `${m.title || 'Photo'} video`) : '');
    kept.push(item(m.title, [m.date, m.location], m.note, media));
  }
  const buried = [];
  for (const c of capsules) {
    const sealed = c.isSealed ?? c.locked ?? false; // a sealed one stays a surprise here too
    buried.push(item(c.title, [`From ${c.author || 'your partner'}`, c.buriedDate], sealed ? 'Still sealed. Open it in Lovi, then download again to keep what is inside.' : c.content, !sealed && c.photoUrl ? await keep(c.photoUrl, c.title) : ''));
  }
  const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(names)}</title>
<style>body{font:17px/1.55 Georgia,serif;color:#2b2623;background:#fbf7f0;max-width:1000px;margin:0 auto;padding:32px 20px}h1,h2,h3{font-weight:500;line-height:1.25}h2{margin-top:56px}h3{margin:12px 0 0}p{margin:4px 0;white-space:pre-wrap;overflow-wrap:anywhere}.small{color:#6d625b;font-size:15px}.photos{columns:290px;column-gap:28px}article{break-inside:avoid;margin:0 0 32px}img,video{display:block;width:100%}.letters article,.notes article,.capsules article{max-width:640px}.capsules img{max-width:360px}</style>
<h1>${esc(names)}</h1><p class="small">Saved from Lovi on ${esc(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))}</p>
${part('Photos', kept)}
${part('Letters', letters.map((l) => item(l.title, [l.sender && `From ${l.sender}`, sentOn(l)], l.content)))}
${part('Notes', notes.map((n) => item(n.author, [n.createdAt && new Date(n.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })], n.text)))}
${part('Capsules', buried)}</html>`;
  files.unshift({ name: 'Open me.html', bytes: new TextEncoder().encode(page) });
  return { blob: zip(files), photos, missing };
}
