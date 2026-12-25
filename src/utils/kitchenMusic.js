/**
 * Procedural BGM Synthesizer for Overcooked Kitchen
 * 100% self-contained Web Audio API chiptune / cartoon ragtime music engine.
 * Fast, bouncy, cheerful cartoon kitchen polka with walking bass, marimba melody, and woodblock beats.
 */

let audioCtx = null;
let isPlaying = false;
let isMuted = false;
let masterGain = null;
let musicInterval = null;
let tempoMultiplier = 1.0;

// Notes frequencies (Hz)
const NOTES = {
  C2: 65.41, G2: 98.00, A2: 110.00, B2: 123.47,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
  C6: 1046.50, D6: 1174.66, E6: 1318.51
};

function getAudioContext() {
  if (!audioCtx && typeof window !== 'undefined') {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// 8-Bar Fun Cartoon Ragtime Kitchen Theme Pattern (16 eighth notes per 2-bar phrase)
// Melodies with pitch and duration in eighth notes (0.5 = 1 eighth note, 1 = quarter note)
const MELODY_PATTERN = [
  // Measure 1-2: Happy Kitchen Intro
  { note: 'C5', dur: 0.5 }, { note: 'E5', dur: 0.5 }, { note: 'G5', dur: 0.5 }, { note: 'A5', dur: 0.5 },
  { note: 'G5', dur: 1.0 }, { note: 'E5', dur: 0.5 }, { note: 'C5', dur: 0.5 },
  { note: 'D5', dur: 0.5 }, { note: 'E5', dur: 0.5 }, { note: 'F5', dur: 0.5 }, { note: 'D5', dur: 0.5 },
  { note: 'G5', dur: 1.0 }, { note: 'R', dur: 1.0 },

  // Measure 3-4: Bouncy Cooking Phrase
  { note: 'E5', dur: 0.5 }, { note: 'G5', dur: 0.5 }, { note: 'C6', dur: 0.5 }, { note: 'B5', dur: 0.5 },
  { note: 'A5', dur: 0.5 }, { note: 'G5', dur: 0.5 }, { note: 'E5', dur: 1.0 },
  { note: 'D5', dur: 0.5 }, { note: 'E5', dur: 0.5 }, { note: 'D5', dur: 0.5 }, { note: 'B4', dur: 0.5 },
  { note: 'C5', dur: 1.5 }, { note: 'R', dur: 0.5 },

  // Measure 5-6: Playful Syncopated Bridge
  { note: 'A5', dur: 0.5 }, { note: 'C6', dur: 0.5 }, { note: 'A5', dur: 0.5 }, { note: 'F5', dur: 0.5 },
  { note: 'G5', dur: 0.5 }, { note: 'C6', dur: 0.5 }, { note: 'G5', dur: 0.5 }, { note: 'E5', dur: 0.5 },
  { note: 'F5', dur: 0.5 }, { note: 'A5', dur: 0.5 }, { note: 'F5', dur: 0.5 }, { note: 'D5', dur: 0.5 },
  { note: 'G5', dur: 1.0 }, { note: 'G4', dur: 0.5 }, { note: 'B4', dur: 0.5 },

  // Measure 7-8: Grand Flourish Finish
  { note: 'C5', dur: 0.5 }, { note: 'E5', dur: 0.5 }, { note: 'G5', dur: 0.5 }, { note: 'C6', dur: 0.5 },
  { note: 'D6', dur: 0.5 }, { note: 'C6', dur: 0.5 }, { note: 'B5', dur: 0.5 }, { note: 'A5', dur: 0.5 },
  { note: 'G5', dur: 0.5 }, { note: 'E5', dur: 0.5 }, { note: 'D5', dur: 0.5 }, { note: 'B4', dur: 0.5 },
  { note: 'C5', dur: 1.5 }, { note: 'R', dur: 0.5 }
];

// Oom-Pah Bass Pattern (Root on beat 1, Fifth on beat 3)
const BASS_PATTERN = [
  'C3', 'G2', 'C3', 'G2',
  'D3', 'A2', 'G2', 'B2',
  'C3', 'G2', 'C3', 'G2',
  'G2', 'D3', 'C3', 'G2',
  'F2', 'C3', 'C3', 'G2',
  'D3', 'A2', 'G2', 'B2',
  'C3', 'G2', 'F2', 'A2',
  'G2', 'B2', 'C3', 'G2'
];

// Offbeat Chords (stabs on beats 2 & 4)
const CHORD_PATTERN = [
  ['E4', 'G4'], ['E4', 'G4'],
  ['F4', 'A4'], ['F4', 'G4'],
  ['E4', 'G4'], ['E4', 'G4'],
  ['F4', 'B4'], ['E4', 'G4'],
  ['F4', 'A4'], ['E4', 'G4'],
  ['F4', 'A4'], ['F4', 'B4'],
  ['E4', 'G4'], ['F4', 'A4'],
  ['F4', 'B4'], ['E4', 'C5']
];

/**
 * Play a single marimba/xylophone tone with warm attack and short organic decay
 */
function playMarimbaNote(ctx, dest, noteName, startTime, duration = 0.2, volume = 0.16) {
  if (!noteName || noteName === 'R' || !NOTES[noteName]) return;
  const freq = NOTES[noteName];

  const osc = ctx.createOscillator();
  const oscHarmonic = ctx.createOscillator();
  const gain = ctx.createGain();

  // Primary marimba body
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, startTime);

  // Soft overtone sparkle
  oscHarmonic.type = 'sine';
  oscHarmonic.frequency.setValueAtTime(freq * 3, startTime);

  // Pluck envelope
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  oscHarmonic.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  oscHarmonic.start(startTime);
  osc.stop(startTime + duration + 0.02);
  oscHarmonic.stop(startTime + duration + 0.02);
}

/**
 * Play a warm oom-pah tuba / bass pluck
 */
function playBassNote(ctx, dest, noteName, startTime, duration = 0.22, volume = 0.18) {
  if (!noteName || !NOTES[noteName]) return;
  const freq = NOTES[noteName];

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, startTime);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.95, startTime + duration);

  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/**
 * Play accordion / piano offbeat comping stab
 */
function playChordStab(ctx, dest, chordNotes, startTime, duration = 0.12, volume = 0.08) {
  if (!chordNotes || chordNotes.length === 0) return;

  chordNotes.forEach(nName => {
    if (!NOTES[nName]) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(NOTES[nName], startTime);

    // Warm filter for acoustic feel
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, startTime);

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  });
}

/**
 * Play woodblock click for rhythmic bounce
 */
function playWoodblock(ctx, dest, startTime, isHigh = false, volume = 0.09) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(isHigh ? 900 : 640, startTime);
  osc.frequency.exponentialRampToValueAtTime(isHigh ? 400 : 280, startTime + 0.04);

  gain.gain.setValueAtTime(volume, startTime);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.04);

  osc.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  osc.stop(startTime + 0.045);
}

/**
 * Start the cheerful cartoon background music loop
 */
export function startKitchenMusic(options = {}) {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (isPlaying) return;
  isPlaying = true;

  if (!masterGain) {
    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(isMuted ? 0 : 0.45, ctx.currentTime);
    masterGain.connect(ctx.destination);
  }

  // Base tempo: 132 BPM (1 beat = ~0.454s, 1 eighth note = ~0.227s)
  const baseBPM = 132;
  let currentStep = 0;
  let nextNoteTime = ctx.currentTime + 0.05;

  const scheduleMusic = () => {
    if (!isPlaying) return;

    const secondsPerBeat = 60.0 / (baseBPM * tempoMultiplier);
    const eighthNoteTime = secondsPerBeat / 2;

    // Schedule 1 full measure ahead to ensure rock-solid timing
    while (nextNoteTime < ctx.currentTime + 0.8) {
      const beatInMeasure = currentStep % 16;
      const quarterBeat = currentStep % 4;
      const measureIndex = Math.floor(currentStep / 4) % 8;

      // 1. Woodblock rhythm on every quarter beat
      if (quarterBeat === 0 || quarterBeat === 2) {
        playWoodblock(ctx, masterGain, nextNoteTime, quarterBeat === 2, 0.08);
      }

      // 2. Oom-Pah Bass on beats 1 and 3 (even quarter notes)
      if (quarterBeat === 0) {
        const bassIdx = (Math.floor(currentStep / 2)) % BASS_PATTERN.length;
        playBassNote(ctx, masterGain, BASS_PATTERN[bassIdx], nextNoteTime, secondsPerBeat * 0.9, 0.22);
      }

      // 3. Offbeat Chords on beats 2 and 4 (odd quarter notes)
      if (quarterBeat === 2) {
        const chordIdx = (Math.floor(currentStep / 2)) % CHORD_PATTERN.length;
        playChordStab(ctx, masterGain, CHORD_PATTERN[chordIdx], nextNoteTime, secondsPerBeat * 0.45, 0.09);
      }

      // 4. Melody Note Lookup
      const melIdx = currentStep % MELODY_PATTERN.length;
      const mel = MELODY_PATTERN[melIdx];
      if (mel && mel.note !== 'R') {
        const durSeconds = mel.dur * secondsPerBeat;
        playMarimbaNote(ctx, masterGain, mel.note, nextNoteTime, durSeconds * 0.9, 0.18);
      }

      currentStep = (currentStep + 1) % 64; // 8-measure loop (64 eighth steps)
      nextNoteTime += eighthNoteTime;
    }
  };

  // Schedule loop every 120ms
  musicInterval = setInterval(scheduleMusic, 120);
  scheduleMusic();
}

/**
 * Stop and fade out the background music
 */
export function stopKitchenMusic() {
  isPlaying = false;
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
  if (masterGain && audioCtx) {
    try {
      masterGain.gain.setValueAtTime(masterGain.gain.value, audioCtx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
    } catch (e) {}
  }
}

/**
 * Toggle music mute
 */
export function toggleKitchenMusicMute() {
  isMuted = !isMuted;
  if (masterGain && audioCtx) {
    try {
      masterGain.gain.setValueAtTime(isMuted ? 0 : 0.45, audioCtx.currentTime);
    } catch (e) {}
  }
  try {
    localStorage.setItem('lovi_kitchen_music_muted', String(isMuted));
  } catch (e) {}
  return isMuted;
}

/**
 * Set tempo multiplier (e.g. 1.25x rush during final 30 seconds!)
 */
export function setKitchenMusicTempo(multiplier = 1.0) {
  tempoMultiplier = Math.max(0.8, Math.min(1.5, multiplier));
}

/**
 * Get current mute status
 */
export function isKitchenMusicMuted() {
  try {
    const saved = localStorage.getItem('lovi_kitchen_music_muted');
    if (saved !== null) isMuted = saved === 'true';
  } catch (e) {}
  return isMuted;
}

/**
 * Check if music is currently active
 */
export function isKitchenMusicPlaying() {
  return isPlaying;
}
