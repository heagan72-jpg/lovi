// Gathers what a couple saved in one year. Nothing is guessed: what Lovi doesn't know is left out.

/** When something was made: its own date if that names a year, else when it was saved, else the time in its id */
export function whenOf(item) {
  const text = typeof item?.date === 'string' && /\b(19|20)\d\d\b/.test(item.date) ? item.date.trim() : '';
  const made = item?.createdAt ?? item?.addedAt;
  const fromId = String(item?.id || '').match(/\d{13}/)?.[0];
  for (const value of [
    text && (/^\d{4}-\d\d-\d\d$/.test(text) ? `${text}T00:00` : text), // a bare date is read as London time otherwise
    made?.seconds ? made.seconds * 1000 : made, fromId && Number(fromId)
  ]) {
    if (!value) continue;
    const when = new Date(value);
    if (!Number.isNaN(when.getTime())) return when;
  }
  return null;
}

/** December and January look back on the year that ends or has just ended */
export const recapYear = (now = new Date()) => (now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear());
export const isRecapSeason = (now = new Date()) => now.getMonth() === 11 || now.getMonth() === 0;

/** `count` items spread evenly over the list, first and last included */
export function spread(list, count) {
  if (list.length <= count) return list;
  return Array.from({ length: count }, (_, i) => list[Math.round(i * (list.length - 1) / (count - 1))]);
}

const words = (text) => (String(text || '').match(/\S+/g) || []).length;

export function buildRecap({ year, memories = [], letters = [], notes = [], songs = [], plays = [], myId = '' }) {
  const ofYear = (list) => list.map(item => ({ item, when: whenOf(item) })).filter(x => x.when?.getFullYear() === year).sort((a, b) => a.when - b.when);
  const moments = ofYear(memories.filter(Boolean));
  const mail = ofYear(letters.filter(Boolean));
  const small = ofYear(notes.filter(Boolean));
  const saved = ofYear(songs.filter(s => s && !s.onDevice));

  const days = Array.from({ length: 12 }, (_, m) => new Array(new Date(year, m + 1, 0).getDate()).fill(0));
  for (const { when } of [...moments, ...mail, ...small, ...saved]) days[when.getMonth()][when.getDate() - 1] += 1;
  const months = days.map(d => d.reduce((sum, n) => sum + n, 0));
  const most = Math.max(...months);

  const by = {};
  for (const { item } of saved) { const artist = (item.subtitle || item.artist || '').split(/,| & | feat/i)[0].trim(); if (artist) by[artist] = (by[artist] || 0) + 1; }
  const [artist, times] = Object.entries(by).sort((a, b) => b[1] - a[1])[0] || [];

  const isMine = ({ item }) => String(item.senderId || '') === String(myId);
  return {
    year, days,
    total: months.reduce((sum, n) => sum + n, 0),
    fullest: most > 0 && months.filter(n => n === most).length === 1 ? months.indexOf(most) : null,
    photos: moments.map(({ item, when }) => ({ src: item.imageUrl || item.photoUrl || item.url || item.image, title: item.title || '', when, booth: item.category === 'Photobooth' })).filter(p => p.src),
    letters: { mine: mail.filter(isMine).length, theirs: mail.filter(x => !isMine(x)).length, words: [...mail, ...small].reduce((sum, { item }) => sum + words(item.content || item.text), 0), notes: small.length },
    songs: saved.map(({ item }) => item),
    artist: times > 1 ? artist : null,
    top: [...plays].filter(p => p.n > 1).sort((a, b) => b.n - a.n).slice(0, 5)
  };
}
