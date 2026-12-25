// Finds songs on YouTube without an API key. Runs on Vercel (project lovi-alerts).
//   ?q=...         the best match, used to play a song that was found in the store
//   ?q=...&list=1  up to 20 matches, used by "Add a song" for songs the store does not have
const seconds = (text) => text.split(':').reduce((total, part) => total * 60 + Number(part), 0);

/** The JSON object that starts at html[from], up to its own closing bracket */
function objectAt(html, from) {
  let depth = 0; let inText = false;
  for (let i = from; i < html.length; i++) {
    const c = html[i];
    if (inText) { if (c === '\\') i++; else if (c === '"') inText = false; }
    else if (c === '"') inText = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return JSON.parse(html.slice(from, i + 1));
  }
  return null;
}

/** Every normal video on a YouTube results page, in order; live streams have no length and are left out.
 *  Reads each entry by itself, because YouTube changes the code around the list from one visit to the next. */
export function videosIn(html) {
  const found = [];
  for (const m of html.matchAll(/"videoRenderer":(?=\{)/g)) {
    let v; try { v = objectAt(html, m.index + m[0].length); } catch { continue; }
    if (!/^[\w-]{11}$/.test(v?.videoId) || !v.lengthText?.simpleText) continue;
    found.push({ videoId: v.videoId, title: v.title?.runs?.map((r) => r.text).join('') || '', channel: v.ownerText?.runs?.[0]?.text || '', duration: seconds(v.lengthText.simpleText) });
  }
  return found;
}

async function resultsPage(search) {
  const response = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(search)}`, {
    signal: AbortSignal.timeout(8000),
    redirect: 'manual', // a redirect is YouTube's robot check: stop there and ask again later
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9'
    }
  });
  if (!response.ok) throw new Error(`YouTube responded with HTTP ${response.status}`);
  return response.text();
}

export const config = { maxDuration: 20 };

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const query = String(req.query?.q || '').trim().slice(0, 200);
  if (!query) return res.status(400).json({ error: 'Missing query parameter q' });
  const wantsList = Boolean(req.query.list);

  try {
    const search = `${query} ${wantsList ? 'song' : 'audio'}`;
    const html = await resultsPage(search);
    // Shorter is a clip, longer is a mix or a whole album
    const songs = videosIn(html).filter((v) => v.duration >= 45 && v.duration <= 900);
    if (songs.length) res.setHeader('Cache-Control', 'public, s-maxage=86400'); // Vercel answers the same search from its copy for a day
    if (wantsList) return res.status(200).json({ songs: songs.slice(0, 20) });

    const videoId = songs[0]?.videoId || html.match(/"videoId":"([\w-]{11})"/)?.[1];
    if (!videoId) return res.status(404).json({ success: false, error: 'No match found' });
    return res.status(200).json({ success: true, videoId, title: songs[0]?.title });
  } catch (err) {
    console.error('[search-youtube]', err.message);
    return res.status(502).json({ success: false, error: 'Search failed' });
  }
}
