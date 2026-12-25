/**
 * vinylAlbumsHelper.js
 * Online song searching and persistent couple vinyl album shelf.
 */

const VINYL_SHELF_STORAGE_KEY = 'lovi_vinyl_shelf_v1';

export const DEFAULT_VINYL_ALBUMS = [
  {
    id: 'vinyl_until_i_found_you',
    title: 'Until I Found You',
    subtitle: 'Stephen Sanchez',
    genre: 'Pop',
    album: 'Easy on My Eyes',
    src: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/64/d2/c5/64d2c511-67f4-ae09-5153-d39c3da413a3/21UMGIM75467.rgb.jpg/600x600bb.jpg',
    fullAudioUrl: '/audio/until_i_found_you.m4a',
    previewUrl: '/audio/until_i_found_you.m4a',
    audioUrl: '/audio/until_i_found_you.m4a',
    youtubeId: 'GxldQ9eX2wo',
    duration: 177, // 2:57 full duration
    durationMs: 177000,
    isDefault: true
  },
  {
    id: 'vinyl_from_the_start',
    title: 'From the Start',
    subtitle: 'Laufey',
    genre: 'Jazz',
    album: 'Bewitched',
    src: 'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/1f/de/6c/1fde6cb4-9703-c214-cdc6-8ecf7d0f0aa0/197189040030.jpg/600x600bb.jpg',
    fullAudioUrl: '/audio/from_the_start.m4a',
    previewUrl: '/audio/from_the_start.m4a',
    audioUrl: '/audio/from_the_start.m4a',
    youtubeId: 'VArOUfVOjqI',
    duration: 169, // 2:49 full duration
    durationMs: 169000,
    isDefault: true
  },
  {
    id: 'vinyl_lover',
    title: 'Lover',
    subtitle: 'Taylor Swift',
    genre: 'Pop',
    album: 'Lover',
    src: 'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/49/3d/ab/493dab54-f920-9043-6181-80993b8116c9/19UMGIM53909.rgb.jpg/600x600bb.jpg',
    fullAudioUrl: '/audio/lover.m4a',
    previewUrl: '/audio/lover.m4a',
    audioUrl: '/audio/lover.m4a',
    youtubeId: '-BjZmE2gtdo',
    duration: 238, // 3:58, the length of our file
    durationMs: 238000,
    isDefault: true
  },
  {
    id: 'vinyl_golden_hour',
    title: 'golden hour',
    subtitle: 'JVKE',
    genre: 'Pop',
    album: 'this is what ____ feels like (Vol. 1-4)',
    src: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/8d/1a/7b/8d1a7b44-316f-7c7f-4380-935673fb697a/5056167175650.jpg/600x600bb.jpg',
    fullAudioUrl: '/audio/golden_hour.m4a',
    previewUrl: '/audio/golden_hour.m4a',
    audioUrl: '/audio/golden_hour.m4a',
    youtubeId: 'PEM0Vs8jf1w',
    duration: 232, // 3:52, the length of our file
    durationMs: 232000,
    isDefault: true
  },
  {
    id: 'vinyl_friend_in_me',
    title: "You've Got a Friend in Me",
    subtitle: 'Randy Newman',
    genre: 'Soundtrack',
    album: 'Toy Story (Original Motion Picture Soundtrack)',
    src: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/91/58/de/9158deb4-bb0c-e30a-10b2-48c1808a077a/00050087330248.rgb.jpg/600x600bb.jpg',
    fullAudioUrl: '/audio/youve_got_a_friend_in_me.mp3',
    previewUrl: '/audio/youve_got_a_friend_in_me.mp3',
    audioUrl: '/audio/youve_got_a_friend_in_me.mp3',
    youtubeId: '0hG-2tQtdlE',
    duration: 124, // 2:04 full duration
    durationMs: 124000,
    isDefault: true
  }
];

/**
 * Searches online songs using the instant iTunes Music Search API.
 * Free, real-time, CORS-enabled, returns HD album covers and 30s preview streams.
 */
export async function searchOnlineSongs(query, { artistOnly = false } = {}) {
  if (!query || !query.trim()) return [];

  const cleanQuery = query.trim();
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&media=music&entity=song&limit=18${artistOnly ? '&attribute=artistTerm' : ''}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Search failed: HTTP ${response.status}`);
    }

    const data = await response.json();
    if (!data.results || !Array.isArray(data.results)) {
      return [];
    }

    return data.results.map((item) => {
      // Get highest available resolution artwork (600x600)
      const rawArt = item.artworkUrl100 || item.artworkUrl60 || '';
      const hdArt = rawArt.replace(/\/\d+x\d+bb\./, '/600x600bb.');

      return {
        id: `song_${item.trackId}`,
        title: item.trackName || 'Untitled Track',
        subtitle: item.artistName || 'Unknown Artist',
        album: item.collectionName || '',
        genre: item.primaryGenreName || '',
        src: hdArt || rawArt,
        previewUrl: item.previewUrl || '',
        releaseDate: item.releaseDate ? item.releaseDate.split('T')[0] : '',
        duration: Math.max(30, Math.round((item.trackTimeMillis || 180000) / 1000)),
        durationMs: item.trackTimeMillis || 180000
      };
    });
  } catch (err) {
    console.error('[vinylAlbumsHelper] Online search error:', err);
    return [];
  }
}

const SEARCH = 'https://lovi-alerts.vercel.app/api/search-youtube'; // sender/api/search-youtube.js
const plain = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const LABEL = /\s*[([][^)\]]*\b(official|lyrics?|audio|video|mv|m\/v|hd|hq|4k|visuali[sz]er|remaster(ed)?|color coded)\b[^)\]]*[)\]]/gi;

/** "Artist - Song (Official Video)" on a channel -> a song with a clean title and artist, so its lyrics can be found */
export function songFromVideo({ videoId, title, channel, duration }) {
  const clean = title.replace(LABEL, '').replace(/\s+/g, ' ').trim() || title;
  const owner = channel.replace(/ - Topic$|VEVO$/i, '').trim();
  // "A - B" can be either way round, so it is only split when the channel shows which side is the artist
  const sides = clean.split(/\s+[-–—|]\s+/);
  const at = sides.length === 2 ? sides.findIndex((side) => plain(side) && plain(side) === plain(owner)) : -1;
  const [name, artist] = at < 0 ? [clean, owner] : [sides[1 - at], sides[at]];
  return {
    id: `yt_${videoId}`, title: name, subtitle: artist, album: '', genre: '', youtubeId: videoId, fromYouTube: true,
    src: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`, previewUrl: '', duration, durationMs: duration * 1000
  };
}

/** Songs the store does not have: covers, live versions, small artists. Throws when the search itself fails. */
export async function searchYouTubeSongs(query) {
  const res = await fetch(`${SEARCH}?list=1&q=${encodeURIComponent(query.trim())}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()).songs.map(songFromVideo);
}

/** Store results first, then YouTube, without the same song by the same artist twice */
export function mergeSongs(store, videos) {
  const seen = new Set(store.map((s) => plain(s.title + s.subtitle)));
  return [...store, ...videos.filter((s) => { const key = plain(s.title + s.subtitle); return !seen.has(key) && seen.add(key); })];
}

const ytCache = new Map();

const OTHER_VERSION = /\b(live|cover|remix|karaoke|sped ?up|slowed|reverb|nightcore|8d|instrumental|reaction|loop|\d+ ?hours?|mashup|tutorial|piano|acoustic|demo)\b/gi;

/** The video that is the same recording as the song in the store: same title, same length, not a live or remixed one */
export function pickRecording(videos, { title = '', duration = 0 } = {}) {
  const name = plain(title.replace(/[([].*$/, '')) || plain(title);
  const asked = new Set((title.match(OTHER_VERSION) || []).map((w) => w.toLowerCase()));
  const score = (v, i) => {
    const kinds = new Set((v.title.match(OTHER_VERSION) || []).map((w) => w.toLowerCase()));
    const others = [...kinds].some((w) => !asked.has(w)) || [...asked].some((w) => !kinds.has(w));
    return (duration ? Math.min(60, Math.abs(v.duration - duration)) : 0) + (others ? 40 : 0) + (plain(v.title).includes(name) ? 0 : 50)
      + (/ - Topic$/.test(v.channel) || /\baudio\b/i.test(v.title) ? 0 : 2) + i * 0.3;
  };
  return videos.map((v, i) => ({ v, s: score(v, i) })).sort((a, b) => a.s - b.s)[0]?.v || null;
}

/** Finds the YouTube recording of a song. Resolves to { videoId, duration }, or null when there is none. Remembered on this device. */
export async function findRecording(artist = '', title = '', duration = 0) {
  const query = `${artist} ${title}`.trim();
  if (!query) return null;
  const cacheKey = `lovi_yt_rec_${query.toLowerCase()}`;
  if (ytCache.has(cacheKey)) return ytCache.get(cacheKey);
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey));
    if (saved?.videoId) { ytCache.set(cacheKey, saved); return saved; }
  } catch { /* look it up again */ }
  const res = await fetch(`${SEARCH}?list=1&q=${encodeURIComponent(`${query} audio`)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const best = pickRecording((await res.json()).songs, { title, duration });
  if (!best) return null;
  const found = { videoId: best.videoId, duration: best.duration };
  ytCache.set(cacheKey, found);
  try { localStorage.setItem(cacheKey, JSON.stringify(found)); } catch { /* storage full: memory is enough */ }
  return found;
}

export async function resolveSongYouTubeId(artist = '', title = '', duration = 0) {
  try {
    return (await findRecording(artist, title, duration))?.videoId || null;
  } catch (err) {
    console.warn('[vinylAlbumsHelper] YouTube search failed:', err?.message || err);
    return null;
  }
}

/**
 * Helper to ensure albums have youtubeId backfilled if matching default tracks
 */
export function enhanceAlbumsWithDefaults(albumsList) {
  if (!Array.isArray(albumsList)) return DEFAULT_VINYL_ALBUMS;
  return albumsList.map((album) => {
    if (!album || typeof album !== 'object') return album;
    const match = DEFAULT_VINYL_ALBUMS.find(
      (d) => d.id === album.id || d.title.toLowerCase() === (album.title || '').toLowerCase()
    );
    if (match) {
      return { 
        ...album,
        genre: match.genre,
        src: match.src,
        youtubeId: album.youtubeId || match.youtubeId,
        fullAudioUrl: match.fullAudioUrl,
        previewUrl: match.previewUrl || match.fullAudioUrl,
        audioUrl: match.audioUrl || match.fullAudioUrl,
        duration: match.duration || album.duration,
        durationMs: match.durationMs || album.durationMs
      };
    }
    return album;
  });
}

/**
 * Loads the couple's vinyl collection from localStorage.
 */
export function loadVinylAlbums(coupleId) {
  try {
    if (coupleId) {
      const scoped = localStorage.getItem(`lovi_vinyl_shelf_${coupleId}`);
      if (scoped) {
        const parsed = JSON.parse(scoped);
        if (Array.isArray(parsed) && parsed.length > 0) return enhanceAlbumsWithDefaults(parsed);
      }
    }
    const saved = localStorage.getItem(VINYL_SHELF_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return enhanceAlbumsWithDefaults(parsed);
      }
    }
  } catch (err) {
    console.warn('[vinylAlbumsHelper] Error loading stored albums:', err);
  }
  return DEFAULT_VINYL_ALBUMS;
}

/**
 * Saves the updated collection to localStorage.
 */
export function saveVinylAlbums(albums, coupleId) {
  try {
    if (coupleId) {
      localStorage.setItem(`lovi_vinyl_shelf_${coupleId}`, JSON.stringify(albums));
    }
    localStorage.setItem(VINYL_SHELF_STORAGE_KEY, JSON.stringify(albums));
  } catch (err) {
    console.error('[vinylAlbumsHelper] Error saving albums:', err);
  }
}
