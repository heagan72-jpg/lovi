// Cozy Web Audio API Synthesizer - 100% self-contained
let audioCtx = null;
let ambientInterval = null;
let rainNode = null;
let isAmbientPlaying = false;

// Thoroughly terminate any lingering old synth loops from previous audio sessions
if (typeof window !== 'undefined') {
  if (window.__toyStoryInterval) {
    clearInterval(window.__toyStoryInterval);
    window.__toyStoryInterval = null;
  }
  if (window.__globalAudioCtx) {
    try {
      window.__globalAudioCtx.close();
    } catch (e) {}
    window.__globalAudioCtx = null;
  }
}

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
      if (typeof window !== 'undefined') {
        window.__globalAudioCtx = audioCtx;
      }
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// Gentle soft bell / marimba note
export function playChimeNote(freq = 523.25, time = 0, duration = 0.6) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime + time);

    gain.gain.setValueAtTime(0, ctx.currentTime + time);
    gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + time + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + time + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime + time);
    osc.stop(ctx.currentTime + time + duration);
  } catch (e) {
    console.warn("Audio unavailable:", e);
  }
}

// Gentle poke / love nudge sound (3 ascending soft notes)
export function playPokeSound() {
  playChimeNote(440.0, 0, 0.3);      // A4
  playChimeNote(554.37, 0.07, 0.35);  // C#5
  playChimeNote(659.25, 0.14, 0.45);   // E5
}

// Pop sound - silenced completely to eliminate any possible pixel sound perception
export function playPopSound() {
  // Completely silent
}

// Tactile bump sound - silenced completely to avoid pixel sound perception
export function playBumpSound() {
  // Completely silent
}

// Custom Photobooth Shutter Sound: "Shutter Click sound effect (no copyright ) [xtg4Vn3MM7w]"
const SHUTTER_SOUND_FILE = 'Shutter Click sound effect (no copyright ) [xtg4Vn3MM7w].mp3';
const SHUTTER_SOUND_URL = '/audio/' + encodeURIComponent(SHUTTER_SOUND_FILE);

let shutterAudioPool = [];
const POOL_SIZE = 4;
let poolIndex = 0;

function initShutterAudioPool() {
  if (typeof window === 'undefined') return;
  if (shutterAudioPool.length === 0) {
    for (let i = 0; i < POOL_SIZE; i++) {
      const a = new Audio(SHUTTER_SOUND_URL);
      a.preload = 'auto';
      a.volume = 0.92;
      shutterAudioPool.push(a);
    }
  }
}

// Fallback synth click in case audio playback is blocked
function fallbackSynthShutter() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'square';
    osc1.frequency.setValueAtTime(120, ctx.currentTime);
    gain1.gain.setValueAtTime(0.1, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start();
    osc1.stop(ctx.currentTime + 0.04);
  } catch (e) {}
}

// Shutter click for Photobooth
export function playShutterSound() {
  try {
    if (typeof window !== 'undefined') {
      initShutterAudioPool();
      if (shutterAudioPool.length > 0) {
        const audio = shutterAudioPool[poolIndex];
        poolIndex = (poolIndex + 1) % POOL_SIZE;
        audio.currentTime = 0;
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            fallbackSynthShutter();
          });
        }
        return;
      }
    }
    fallbackSynthShutter();
  } catch (e) {
    fallbackSynthShutter();
  }
}

// Celebrate chime (check-in / memory added)
export function playCelebrateSound() {
  const notes = [523.25, 659.25, 783.99, 1046.50]; // C E G C
  notes.forEach((freq, idx) => {
    playChimeNote(freq, idx * 0.09, 0.7);
  });
}

// Custom Photobooth Printer Sound: "Instax printing sound [y6swRIr77g0]"
const PRINTER_SOUND_URL = '/audio/instax_printing.mp3';
let printerAudio = null;

function getPrinterAudio() {
  if (typeof window === 'undefined') return null;
  if (!printerAudio) {
    printerAudio = new Audio(PRINTER_SOUND_URL);
    printerAudio.preload = 'auto';
    printerAudio.volume = 1.0;
  }
  return printerAudio;
}

function fallbackSynthPrinter() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.linearRampToValueAtTime(135, now + 1.4);
    osc.frequency.linearRampToValueAtTime(108, now + 3.0);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 3.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 3.1);
  } catch (e) {}
}

export function startPrinterSound() {
  try {
    stopPrinterSound();
    const audio = getPrinterAudio();
    if (audio) {
      audio.currentTime = 0;
      audio.loop = false;
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn('[Photobooth] Instax printing audio play deferred:', err);
          fallbackSynthPrinter();
        });
      }
    } else {
      fallbackSynthPrinter();
    }
  } catch (e) {
    fallbackSynthPrinter();
  }
}

export function stopPrinterSound() {
  try {
    if (printerAudio) {
      printerAudio.pause();
      printerAudio.currentTime = 0;
    }
  } catch (e) {}
}

// Door walkthrough transition sound (latch turn + soft hinge swing + warm arrival chime)
export function playDoorTransitionSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Soft brass latch turn / click
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(340, now);
    clickOsc.frequency.exponentialRampToValueAtTime(140, now + 0.045);
    clickGain.gain.setValueAtTime(0.08, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.045);

    // 2. Door opening air / hinge warmth
    const creakOsc = ctx.createOscillator();
    const creakGain = ctx.createGain();
    creakOsc.type = 'sine';
    creakOsc.frequency.setValueAtTime(190, now + 0.03);
    creakOsc.frequency.linearRampToValueAtTime(280, now + 0.22);
    creakGain.gain.setValueAtTime(0, now + 0.03);
    creakGain.gain.linearRampToValueAtTime(0.035, now + 0.09);
    creakGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    creakOsc.connect(creakGain);
    creakGain.connect(ctx.destination);
    creakOsc.start(now + 0.03);
    creakOsc.stop(now + 0.32);

    // 3. Sweet arrival chime chord as door opens into the room
    playChimeNote(523.25, 0.24, 0.55); // C5
    playChimeNote(659.25, 0.30, 0.55); // E5
    playChimeNote(783.99, 0.36, 0.75); // G5
  } catch (e) {
    console.warn('Door sound notice:', e);
  }
}

// Time Capsule Sealing sound (vault lock click + deep resonance + chime)
export function playTimeCapsuleSealSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Heavy vault mechanical latch click
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.08);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);

    // Deep brass chamber resonance
    const resOsc = ctx.createOscillator();
    const resGain = ctx.createGain();
    resOsc.type = 'sine';
    resOsc.frequency.setValueAtTime(140, now + 0.04);
    resOsc.frequency.exponentialRampToValueAtTime(95, now + 0.35);
    resGain.gain.setValueAtTime(0.08, now + 0.04);
    resGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    resOsc.connect(resGain);
    resGain.connect(ctx.destination);
    resOsc.start(now + 0.04);
    resOsc.stop(now + 0.35);

    // Sweet lock confirmation chime
    playChimeNote(440.0, 0.16, 0.4);  // A4
    playChimeNote(659.25, 0.26, 0.6); // E5
  } catch (e) {
    console.warn('Capsule seal audio unavailable:', e);
  }
}

// Time Capsule Unsealing sound (breaking wax seal / golden lid opening + celebratory chime)
export function playTimeCapsuleUnsealSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Soft air / lock release rush
    const rushOsc = ctx.createOscillator();
    const rushGain = ctx.createGain();
    rushOsc.type = 'sine';
    rushOsc.frequency.setValueAtTime(260, now);
    rushOsc.frequency.exponentialRampToValueAtTime(620, now + 0.22);
    rushGain.gain.setValueAtTime(0.05, now);
    rushGain.gain.linearRampToValueAtTime(0.09, now + 0.09);
    rushGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    rushOsc.connect(rushGain);
    rushGain.connect(ctx.destination);
    rushOsc.start(now);
    rushOsc.stop(now + 0.28);

    // Triumphant opening chime chord (D5 -> F#5 -> A5 -> D6)
    playChimeNote(587.33, 0.12, 0.6); // D5
    playChimeNote(739.99, 0.20, 0.6); // F#5
    playChimeNote(880.00, 0.28, 0.7); // A5
    playChimeNote(1174.66, 0.36, 0.9); // D6
  } catch (e) {
    console.warn('Capsule unseal audio unavailable:', e);
  }
}

// TV Power & Remote click sound (vintage cathode power zap + satisfying relay click)
export function playTVClickSound(isOn = true) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (isOn) {
      // 1. Crisp relay switch click
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(480, now);
      clickOsc.frequency.exponentialRampToValueAtTime(110, now + 0.035);
      clickGain.gain.setValueAtTime(0.12, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      clickOsc.connect(clickGain);
      clickGain.connect(ctx.destination);
      clickOsc.start(now);
      clickOsc.stop(now + 0.035);

      // 2. High-voltage cathode tube wake chirp (soft, cozy warm sweep)
      const humOsc = ctx.createOscillator();
      const humGain = ctx.createGain();
      humOsc.type = 'sine';
      humOsc.frequency.setValueAtTime(180, now + 0.02);
      humOsc.frequency.exponentialRampToValueAtTime(540, now + 0.16);
      humGain.gain.setValueAtTime(0.001, now + 0.02);
      humGain.gain.linearRampToValueAtTime(0.06, now + 0.07);
      humGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      humOsc.connect(humGain);
      humGain.connect(ctx.destination);
      humOsc.start(now + 0.02);
      humOsc.stop(now + 0.22);
    } else {
      // Power down: deep descending thump click
      const offOsc = ctx.createOscillator();
      const offGain = ctx.createGain();
      offOsc.type = 'sine';
      offOsc.frequency.setValueAtTime(320, now);
      offOsc.frequency.exponentialRampToValueAtTime(60, now + 0.09);
      offGain.gain.setValueAtTime(0.10, now);
      offGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      offOsc.connect(offGain);
      offGain.connect(ctx.destination);
      offOsc.start(now);
      offOsc.stop(now + 0.09);
    }
  } catch (e) {
    console.warn('TV click sound unavailable:', e);
  }
}

// Cozy Lo-Fi Ambient Chord Generator
export function toggleLoFiMusic(shouldPlay) {
  const ctx = getAudioContext();
  if (!ctx) return false;

  if (!shouldPlay) {
    if (ambientInterval) {
      clearInterval(ambientInterval);
      ambientInterval = null;
    }
    if (rainNode) {
      try {
        rainNode.stop();
        rainNode.disconnect();
      } catch (e) {}
      rainNode = null;
    }
    isAmbientPlaying = false;
    return false;
  }

  if (isAmbientPlaying) return true;
  isAmbientPlaying = true;

  // Soft vinyl rain/white noise
  try {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.015;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    // Filter to sound like soft cozy rain
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 800;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.15;

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start();
    rainNode = noise;
  } catch (e) {}

  // Cozy Lo-Fi Rhodes chords: Dmaj7 - Bm7 - Gmaj7 - A7sus
  const chords = [
    [293.66, 369.99, 440.00, 554.37], // Dmaj7
    [246.94, 293.66, 369.99, 440.00], // Bm7
    [196.00, 246.94, 293.66, 369.99], // Gmaj7
    [220.00, 293.66, 329.63, 440.00], // A7sus4
  ];

  let chordIndex = 0;
  const playChord = () => {
    if (!isAmbientPlaying) return;
    const chord = chords[chordIndex % chords.length];
    chordIndex++;

    const baseTime = ctx.currentTime + 0.03;
    chord.forEach((freq, i) => {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const startTime = baseTime + i * 0.03;
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.035, startTime + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 3.8);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 3.9);
      } catch (e) {}
    });
  };

  playChord();
  ambientInterval = setInterval(playChord, 4000);
  return true;
}

// ==========================================
// TOY STORY SPECIAL EDITION THEME MUSIC
// "You've Got a Friend in Me" (Randy Newman)
// Plays the soundtrack with user-controlled volume (persisted).
// ==========================================
export const TOY_STORY_VOLUME_STORAGE_KEY = 'lovi_toy_story_volume';

export function getSavedToyStoryVolume() {
  if (typeof window === 'undefined') return 0.5;
  try {
    const saved = localStorage.getItem(TOY_STORY_VOLUME_STORAGE_KEY);
    if (saved !== null) {
      const parsed = parseFloat(saved);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 1) {
        return parsed;
      }
    }
  } catch (e) {}
  return 0.5; // default 50%
}

let saveToyStoryVolumeTimer = null;
export function setToyStoryVolume(volume) {
  const clamped = Math.max(0, Math.min(1, Number(volume)));
  if (saveToyStoryVolumeTimer) clearTimeout(saveToyStoryVolumeTimer);
  saveToyStoryVolumeTimer = setTimeout(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(TOY_STORY_VOLUME_STORAGE_KEY, String(clamped));
      }
    } catch (e) {}
  }, 250);
  if (toyStoryAudio) {
    toyStoryAudio.volume = clamped;
  }
  return clamped;
}

let toyStoryAudio = null;
let toyStoryInterval = null;
let isToyStoryPlaying = false;
let customToyStoryAudioUrl = null;

export function setCustomToyStoryAudioUrl(url) {
  customToyStoryAudioUrl = url;
  if (toyStoryAudio) {
    try {
      toyStoryAudio.pause();
    } catch (e) {}
    toyStoryAudio = null;
  }
}

export function isToyStoryMusicActive() {
  return isToyStoryPlaying;
}

// Alien chime sound (soft and gentle, no arcade synth tones)
export function playAlienClawSound() {
  // Silent / disabled to prevent unwanted synth or pixel sounds
}

// Clock tick sound (disabled to prevent any mechanical or pixel noise)
export function playClockTickSound() {
  // Silent / disabled
}

export function toggleToyStoryMusic(shouldPlay) {
  if (!shouldPlay) {
    if (toyStoryAudio) {
      try {
        toyStoryAudio.pause();
        toyStoryAudio.currentTime = 0;
      } catch (e) {}
    }
    if (toyStoryInterval) {
      clearInterval(toyStoryInterval);
      toyStoryInterval = null;
    }
    isToyStoryPlaying = false;
    return false;
  }

  // Terminate any active Web Audio oscillators so only the official MP3 plays
  if (audioCtx) {
    try {
      audioCtx.close();
    } catch (e) {}
    audioCtx = null;
  }

  if (isToyStoryPlaying && toyStoryAudio && !toyStoryAudio.paused) return true;
  isToyStoryPlaying = true;

  // Stop ambient lo-fi if running
  if (isAmbientPlaying) {
    toggleLoFiMusic(false);
  }

  // Play soundtrack at the user's saved volume (defaults to 50%)
  const audioSrc = customToyStoryAudioUrl || '/audio/youve_got_a_friend_in_me.mp3';
  const currentVolume = getSavedToyStoryVolume();
  try {
    if (!toyStoryAudio) {
      toyStoryAudio = new Audio(audioSrc);
      toyStoryAudio.preload = 'auto';
      toyStoryAudio.load();
      toyStoryAudio.loop = true;
      toyStoryAudio.volume = currentVolume;
    } else {
      toyStoryAudio.volume = currentVolume;
      if (toyStoryAudio.src !== (window.location.origin + audioSrc) && !toyStoryAudio.src.endsWith(audioSrc)) {
        toyStoryAudio.src = audioSrc;
        toyStoryAudio.preload = 'auto';
        toyStoryAudio.load();
      }
    }

    const playPromise = toyStoryAudio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          // Playing audio track smoothly at saved volume
        })
        .catch((err) => {
          console.warn('Audio play request waiting for user interaction:', err);
        });
    }
    return true;
  } catch (e) {
    console.warn('Could not initialize Audio element:', e);
  }
}

// Satisfying paper crumple / crinkle sound effect
export function playPaperCrumpleSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    // Generate short burst of crinkly filtered white noise
    const bufferSize = ctx.sampleRate * 0.35;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // Modulate noise with crackles
      const crackle = Math.random() > 0.3 ? (Math.random() * 2 - 1) : 0;
      data[i] = crackle * Math.pow(1 - i / bufferSize, 0.7);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400 + Math.random() * 800, ctx.currentTime);
    filter.Q.setValueAtTime(1.8, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(ctx.currentTime);
  } catch (e) {
    console.warn("Paper crumple sound error:", e);
  }
}

// Trash basket toss & drop sound effect
export function playTrashTossSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    
    // Whoosh
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.22);
    
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.22);
    
    // Pop/rustle landing
    setTimeout(() => {
      playPaperCrumpleSound();
    }, 180);
  } catch (e) {
    console.warn("Trash toss sound error:", e);
  }
}



