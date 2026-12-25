/**
 * youtubeSyncService.js
 * Manages YouTube video ID parsing, curated couple presets, 
 * local persistence, recommendation algorithm, and real-time couple synchronization for Lovi.
 */

export const CURATED_YOUTUBE_PRESETS = [
  // --- ROMANTIC & COZY MUSIC (TOP PICKS) ---
  {
    id: '09R8_2nJtjg',
    title: 'Maroon 5 - Sugar (Wedding Surprises Music Video) ❤️',
    channel: 'Maroon 5',
    duration: '05:01',
    durationSec: 301,
    category: 'Playful Nostalgia',
    badge: 'Love Celebration',
    tags: ['music', 'pop', 'love', 'wedding', 'sweet', 'celebration', 'dance'],
    thumbnail: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'LjhCEhWiKXk',
    title: 'Bruno Mars - Just The Way You Are (Official Music Video)',
    channel: 'Bruno Mars',
    duration: '03:56',
    durationSec: 236,
    category: 'Romantic Songs',
    badge: 'Cozy Romance',
    tags: ['music', 'pop', 'love', 'romantic', 'sweet', 'cozy'],
    thumbnail: 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'Way9Dexny3w',
    title: "Dune: Part Two - Official Main Trailer",
    channel: 'Warner Bros. Pictures',
    duration: '03:02',
    durationSec: 182,
    category: 'Cinematic & Movies',
    badge: 'Sci-Fi Epic',
    tags: ['dune', 'action', 'trailer', 'epic', 'cinema', 'desert'],
    thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'shW9i6k8cB0',
    title: "Spider-Man: Across the Spider-Verse - Official Trailer",
    channel: 'Sony Pictures Entertainment',
    duration: '02:40',
    durationSec: 160,
    category: 'Cinematic & Movies',
    badge: 'Animation Trailer',
    tags: ['spiderman', 'marvel', 'action', 'animation', 'trailer', 'cinema'],
    thumbnail: 'https://images.unsplash.com/photo-1635805737707-575885ab0820?auto=format&fit=crop&w=600&q=80'
  },

  // --- ANIMATION & COZY SHORTS ---
  {
    id: 'YE7VzlLtp-4',
    title: 'Big Buck Bunny 🐰 Cozy Cartoon Short Film',
    channel: 'Blender Animation Studio',
    duration: '09:56',
    durationSec: 596,
    category: 'Cozy Animation',
    badge: 'Cozy Film',
    tags: ['animation', 'cartoon', 'bunny', 'cozy', 'sweet', 'wholesome'],
    thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'C0DPdy98e4c',
    title: 'Piper 🐦 Disney Pixar Wholesome Animated Short',
    channel: 'Pixar Animation Fans',
    duration: '03:45',
    durationSec: 225,
    category: 'Cozy Animation',
    badge: 'Pixar Gem',
    tags: ['animation', 'pixar', 'cute', 'cozy', 'birds', 'beach', 'wholesome'],
    thumbnail: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=600&q=80'
  },

  // --- PIANO & AMBIENT LO-FI ---
  {
    id: '1ZYbU82GVz4',
    title: 'Relaxing Piano Music & Gentle Nature Sounds 4K',
    channel: 'Nature Melodies',
    duration: '3:04:12',
    durationSec: 11052,
    category: 'Piano Relax',
    badge: 'Peaceful',
    tags: ['piano', 'relax', 'study', 'peaceful', 'nature', 'calm', 'sleep'],
    thumbnail: 'https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'lTRiuFIWV54',
    title: 'Studio Ghibli Peaceful Piano Collection 🍃',
    channel: 'Ghibli Chill Room',
    duration: '1:45:20',
    durationSec: 6320,
    category: 'Piano Relax',
    badge: 'Ghibli Vibe',
    tags: ['ghibli', 'piano', 'relax', 'anime', 'nostalgia', 'peaceful', 'cozy'],
    thumbnail: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80'
  },

  // --- CUTE ANIMALS & PETS ---
  {
    id: 'SB-qEYVdvXA',
    title: 'Golden Retriever Puppies First Day at Home 🐶',
    channel: 'Happy Paws World',
    duration: '05:32',
    durationSec: 332,
    category: 'Cute Animals',
    badge: 'Puppy Love',
    tags: ['puppy', 'dog', 'golden retriever', 'cute', 'pets', 'animals', 'wholesome'],
    thumbnail: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'O91DT1pR1ew',
    title: 'Cutest Baby Red Pandas Playing in the Snow ❄️',
    channel: 'Wild Animals Adorable',
    duration: '03:48',
    durationSec: 228,
    category: 'Cute Animals',
    badge: 'Adorable',
    tags: ['panda', 'cute', 'snow', 'pets', 'animals', 'wholesome', 'nature'],
    thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=600&q=80'
  },

  // --- SPACE & NATURE 4K ---
  {
    id: '1La4QzGeaaQ',
    title: 'Northern Lights Aurora Borealis in 4K Ultra HD 🌌',
    channel: 'Arctic Explorers',
    duration: '06:18',
    durationSec: 378,
    category: 'Space & Stars',
    badge: 'Aurora Vibe',
    tags: ['space', 'aurora', 'northern lights', 'stars', 'night', 'nature', '4k'],
    thumbnail: 'https://images.unsplash.com/photo-1517411032315-54ef2cb783bb?auto=format&fit=crop&w=600&q=80'
  },

  // --- PLAYFUL & ROMANTIC POP ---
  {
    id: 'dQw4w9WgXcQ',
    title: 'Rick Astley - Never Gonna Give You Up 🎵',
    channel: 'Rick Astley Official',
    duration: '03:32',
    durationSec: 212,
    category: 'Playful Nostalgia',
    badge: 'Classic Love Song',
    tags: ['music', 'pop', '80s', 'classic', 'love', 'dance', 'fun'],
    thumbnail: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=600&q=80'
  }
];

export const YOUTUBE_REACTIONS = [
  { emoji: '🍿', label: 'Popcorn', desc: 'Munching snacks together' },
  { emoji: '❤️', label: 'Love', desc: 'Heart flutter' },
  { emoji: '🥺', label: 'Hug', desc: 'Sweet emotional moment' },
  { emoji: '😂', label: 'Laugh', desc: 'Cracking up together' },
  { emoji: '✨', label: 'Sparkle', desc: 'Magical scene' },
  { emoji: '🥱', label: 'Sleepy', desc: 'Cozy and sleepy' }
];

/**
 * YouTube Algorithmic Next-Video Recommendation Engine.
 * Intelligently recommends the next video based on:
 * 1. Category continuity (e.g., cute animals -> cute animals, lofi -> lofi)
 * 2. Tag similarity & mood overlap
 * 3. Channel affinity
 * 4. Watch history penalty (avoids repeating videos recently watched)
 * 5. Slight exploration randomness (like YouTube's Discovery feed)
 */
export function getNextAlgorithmicVideo(currentVideoId, watchHistory = []) {
  if (!Array.isArray(watchHistory)) watchHistory = [];
  
  // Find current video details
  const currentVideo = CURATED_YOUTUBE_PRESETS.find(p => p.id === currentVideoId);
  const currentCategory = currentVideo?.category || '';
  const currentTags = currentVideo?.tags || [];
  const currentChannel = currentVideo?.channel || '';

  // Score all available candidates
  const scored = CURATED_YOUTUBE_PRESETS.map((preset) => {
    let score = 0;

    // Never pick the identical video back-to-back
    if (preset.id === currentVideoId) {
      return { preset, score: -9999 };
    }

    // Penalize recently watched videos (strongest penalty for most recent)
    const historyIndex = watchHistory.lastIndexOf(preset.id);
    if (historyIndex !== -1) {
      const recency = watchHistory.length - 1 - historyIndex;
      if (recency < 3) score -= 80;
      else if (recency < 6) score -= 30;
      else score -= 10;
    }

    // 1. Same category boost (strongest aesthetic affinity)
    if (currentCategory && preset.category === currentCategory) {
      score += 45;
    }

    // 2. Tag similarity boost
    if (Array.isArray(preset.tags) && currentTags.length > 0) {
      const commonTags = preset.tags.filter(t => currentTags.includes(t));
      score += commonTags.length * 14;
    }

    // 3. Same channel boost
    if (currentChannel && preset.channel === currentChannel) {
      score += 15;
    }

    // 4. Subtle YouTube Discovery Jitter (adds healthy variety among top contenders)
    score += Math.random() * 12;

    return { preset, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Return the highest scoring recommended video
  const chosen = scored[0]?.preset || CURATED_YOUTUBE_PRESETS[0];
  return chosen;
}

/**
 * Extracts a YouTube Video ID from any standard URL, short link, or embed link.
 * Returns null if not valid.
 */
export function extractYouTubeId(input) {
  if (!input || typeof input !== 'string') return null;
  let text = input.trim();

  // 1. If an HTML iframe snippet was pasted, extract the src URL
  if (text.includes('<iframe') && text.includes('src=')) {
    const srcMatch = text.match(/src=["']([^"']+)["']/i);
    if (srcMatch && srcMatch[1]) {
      text = srcMatch[1].trim();
    }
  }

  // 2. If already a clean 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(text)) {
    return text;
  }

  // 3. Try parsing with URL parser
  try {
    let urlString = text;
    if (!urlString.startsWith('http://') && !urlString.startsWith('https://')) {
      const urlMatch = text.match(/https?:\/\/[^\s"']+/i);
      if (urlMatch) {
        urlString = urlMatch[0];
      } else if (text.startsWith('youtube.com') || text.startsWith('www.youtube') || text.startsWith('youtu.be') || text.startsWith('m.youtube')) {
        urlString = 'https://' + text;
      }
    }

    const parsed = new URL(urlString);
    const hostname = parsed.hostname.toLowerCase();

    // youtu.be/ID
    if (hostname === 'youtu.be' || hostname.endsWith('.youtu.be')) {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0]?.split('?')[0];
      if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return id;
    }

    // youtube.com, m.youtube.com, music.youtube.com, youtube-nocookie.com
    if (hostname.includes('youtube.com') || hostname.includes('youtube-nocookie.com')) {
      // /watch?v=ID
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;

      // /shorts/ID, /live/ID, /embed/ID, /v/ID
      const parts = parsed.pathname.split('/').filter(Boolean);
      const prefixIdx = parts.findIndex(p => ['shorts', 'live', 'embed', 'v'].includes(p.toLowerCase()));
      if (prefixIdx !== -1 && parts[prefixIdx + 1]) {
        const id = parts[prefixIdx + 1].split('?')[0];
        if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return id;
      }
    }
  } catch (e) {
    // Fall back to regex
  }

  // 4. Safe fallback regex patterns
  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/i,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/i,
    /youtube\.com\/(?:shorts|live|embed|v)\/([a-zA-Z0-9_-]{11})/i,
    /\/vi?\/([a-zA-Z0-9_-]{11})/i
  ];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * Constructs a secure YouTube embed URL with auto-play, muted/unmuted origin parameters.
 */
export function getYouTubeEmbedUrl(videoId, autoPlay = true, isMuted = false) {
  if (!videoId) return '';
  const origin = typeof window !== 'undefined' && window.location ? window.location.origin : '';
  const params = new URLSearchParams({
    autoplay: autoPlay ? '1' : '0',
    rel: '0',
    modestbranding: '1',
    enablejsapi: '1',
    playsinline: '1',
    mute: isMuted ? '1' : '0'
  });
  if (origin) {
    params.set('origin', origin);
  }
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
}

const STORAGE_KEY = 'lovi_youtube_watch_state';
const HISTORY_KEY = 'lovi_youtube_watch_history';

export function getSavedYouTubeState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.videoId) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Failed to read YouTube watch state:', e);
  }
  return {
    videoId: CURATED_YOUTUBE_PRESETS[0].id,
    title: CURATED_YOUTUBE_PRESETS[0].title,
    channel: CURATED_YOUTUBE_PRESETS[0].channel,
    duration: CURATED_YOUTUBE_PRESETS[0].duration,
    durationSec: CURATED_YOUTUBE_PRESETS[0].durationSec,
    currentTime: 0,
    isPlaying: true,
    updatedAt: Date.now(),
    updatedBy: 'Alex'
  };
}

export function saveYouTubeState(state) {
  try {
    const current = getSavedYouTubeState();
    const updated = {
      ...current,
      ...state,
      updatedAt: Date.now()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.warn('Failed to save YouTube watch state:', e);
  }
}

export function getWatchHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return [];
}

export function recordWatchHistory(videoId) {
  if (!videoId) return;
  try {
    const history = getWatchHistory();
    const filtered = history.filter(id => id !== videoId);
    filtered.push(videoId);
    // Keep last 30 items
    if (filtered.length > 30) filtered.splice(0, filtered.length - 30);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(filtered));
  } catch (e) {}
}

/**
 * Format raw seconds into mm:ss or hh:mm:ss
 */
export function formatVideoTime(seconds) {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const sec = Math.floor(seconds);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  const pad = (n) => n.toString().padStart(2, '0');
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const remM = m % 60;
    return `${h}:${pad(remM)}:${pad(s)}`;
  }
  return `${pad(m)}:${pad(s)}`;
}
