// What a song is about, in other people's words: the sentences on Wikipedia that explain its lyrics.
import { nameOf } from './lyricsService.js';

const plain = (s = '') => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/\([^)]*\)/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// Parts of a page that say how well a song sold or who played on it, not what it means
const SKIP = /chart|certif|personnel|credit|track|release history|references|external|see also|cover|live|performance|award|accolade|ranking|reception|commercial|format|notes|media|usage|video|remix|sampl|tangga|referensi|pranala|penghargaan|personel|daftar|sertifikasi/i;
// Sentences that explain the words come first. The looser ones only count when there are none of those
const EXPLAINS = /\b(lyrics?|lyrically|(?:is|are|was|were|it's|song|written|sings?|wrote|all) about|themes?|tells? (?:of|the|a)|telling|narrat\w+|express\w*|meaning|dedicat\w+|love song|break-?up|ballad (?:about|of|dedicated)|(?:written|wrote it) (?:for|as|after)|deals? with|menceritakan|bercerita|mengisahkan|tentang|lirik\w*|makna)\b/i;
const HINTS = /\b(about|inspir\w+|describ\w+|message|depict\w*|refer\w*|anthem|ballad|terinspirasi)\b/i;
const NOISE = /\b(music video|videos?|critics?|reviews?|reviewers?|praised|awards?|charts?|charted|nominat\w+|billboard|magazine|film|album|version|teaser|posters?|interview\w*|studio|penghargaan|tangga lagu)\b/i;

/** The sentences of a page that explain the song. */
export function aboutLyrics(page) {
  let skip = false; const sure = []; const maybe = [];
  for (const row of (page || '').split('\n')) {
    const heading = row.match(/^(=+) (.*?) =+\s*$/);
    if (heading) { if (heading[1].length === 2 || !skip) skip = SKIP.test(heading[2]); continue; }
    if (skip) continue;
    for (const x of row.split(/(?<=[.!?]["”]?)\s+(?=["“A-Z])/)) if (!NOISE.test(x)) { if (EXPLAINS.test(x)) sure.push(x); else if (HINTS.test(x)) maybe.push(x); }
  }
  return (sure.length ? sure : maybe).join(' ').slice(0, 2000);
}

// Wikipedia asks for a rest when it is busy; until then nothing is asked
let restUntil = 0;
async function ask(lang, path) {
  if (Date.now() < restUntil) throw new Error('Wikipedia is resting');
  const res = await fetch(`https://${lang}.wikipedia.org/w/${path}`, { signal: AbortSignal.timeout(6000) });
  if (res.status === 429) restUntil = Date.now() + (Number(res.headers.get('retry-after')) || 60) * 1000;
  const data = res.ok ? await res.json() : null;
  if (!data || data.error) throw new Error(`Wikipedia: ${data?.error?.code || res.status}`);
  return data;
}

/** The page that is really about this song by this artist, out of what a search found. */
export function pageOf(pages, { title, artist }) {
  const who = plain(artist).split(/ (?:and|feat|ft|x|dan) /)[0];
  return pages.find((p) => {
    const says = `${p.title} ${p.description || ''} ${(p.excerpt || '').replace(/<[^>]*>/g, '')}`;
    return plain(p.title) === plain(title) && /\b(song|single|ballad|lagu|singel)\b/i.test(says) && (!who || ` ${plain(says.replace(/[()]/g, ' '))} `.includes(` ${who} `));
  });
}

async function lookUp(name) {
  for (const [lang, word] of [['en', 'song'], ['id', 'lagu']]) {
    const { pages = [] } = await ask(lang, `rest.php/v1/search/page?${new URLSearchParams({ q: `${name.title} ${name.artist} ${word}`, limit: 8 })}`);
    const page = pageOf(pages, name);
    if (page) return aboutLyrics((await ask(lang, `api.php?${new URLSearchParams({ action: 'query', format: 'json', origin: '*', prop: 'extracts', explaintext: 1, pageids: page.id })}`)).query?.pages?.[page.id]?.extract);
  }
  return '';
}

const asked = new Map();
/** Resolves to a few sentences, or '' when nobody wrote about the song. Never fails: without it the lyrics decide alone. */
export function fetchMeaning(song) {
  if (!song?.title || song.onDevice) return Promise.resolve('');
  const name = nameOf(song); const key = `lovi_about_${plain(name.artist)}_${plain(name.title)}`;
  if (asked.has(key)) return asked.get(key);
  const looking = (async () => {
    try { const saved = localStorage.getItem(key); if (saved) return saved; } catch { /* private mode */ }
    try {
      const about = await lookUp(name);
      try { if (about) localStorage.setItem(key, about); } catch { /* storage full: ask again next time */ }
      return about;
    } catch { asked.delete(key); return ''; } // offline or busy: try again next time
  })();
  asked.set(key, looking);
  return looking;
}
