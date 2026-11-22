// audio.js — every sound in Velvet Vault is synthesized live with WebAudio.
// No audio files are loaded; the game plays offline with zero network requests.

let ctx = null;
let master = null;
let musicNodes = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

// --- Game effects -----------------------------------------------------------

export function sfxStep(sneaking) {
  noiseBurst(0.05, sneaking ? 0.03 : 0.06, sneaking ? 500 : 900);
}

export function sfxPickup() {
  tone(880, 0.12, 'sine', 0.22);
  tone(1318, 0.18, 'sine', 0.2, 0.07);
}

export function sfxLockpickTick() {
  tone(1900, 0.04, 'square', 0.07);
}

export function sfxUnlock() {
  tone(523, 0.12, 'triangle', 0.22);
  tone(659, 0.12, 'triangle', 0.22, 0.09);
  tone(784, 0.22, 'triangle', 0.24, 0.18);
}

export function sfxEmp() {
  tone(1400, 0.5, 'sawtooth', 0.16, 0, 120);
  noiseBurst(0.4, 0.18, 2400);
}

export function sfxSmoke() {
  noiseBurst(0.7, 0.2, 700);
}

export function sfxDisguise() {
  tone(392, 0.15, 'sine', 0.18);
  tone(523, 0.2, 'sine', 0.18, 0.1);
}

export function sfxSpotted() {
  tone(220, 0.16, 'square', 0.2, 0, 330);
  tone(330, 0.16, 'square', 0.2, 0.14, 440);
}

export function sfxAlarmLoop(on) {
  // The alarm is a slow two-note siren while the meter is high; handled by
  // the music layer below, this just marks the transition.
  if (on) tone(660, 0.3, 'sine', 0.12, 0, 880);
}

export function sfxCaught() {
  tone(392, 0.25, 'sawtooth', 0.22, 0, 196);
  tone(311, 0.3, 'sawtooth', 0.22, 0.22, 155);
  tone(233, 0.55, 'sawtooth', 0.24, 0.5, 110);
  noiseBurst(0.3, 0.15, 500, 0.1);
}

export function sfxWin() {
  const notes = [523, 659, 784, 1046, 1318];
  notes.forEach((n, i) => tone(n, 0.28, 'triangle', 0.22, i * 0.11));
  tone(1568, 0.5, 'sine', 0.16, 0.58);
}

export function sfxClick() {
  tone(700, 0.05, 'sine', 0.12);
}

// --- Ambient music ----------------------------------------------------------
// A quiet late-night jazz pad: a slow bass walk under soft chords. It starts
// on the first user gesture (browsers require one) and never fetches audio.

const CHORDS = [
  [220.0, 261.6, 329.6], // Am
  [174.6, 220.0, 261.6], // F
  [196.0, 246.9, 293.7], // G
  [164.8, 207.7, 246.9], // E
];

export function startMusic() {
  ensureAudio();
  if (!ctx || musicNodes) return;
  const padGain = ctx.createGain();
  padGain.gain.value = 0.05;
  padGain.connect(master);
  const bassGain = ctx.createGain();
  bassGain.gain.value = 0.12;
  bassGain.connect(master);
  musicNodes = { padGain, bassGain, chord: 0, step: 0 };
  scheduleBar();
}

function scheduleBar() {
  if (!ctx || !musicNodes) return;
  const barLen = 3.2;
  const chord = CHORDS[musicNodes.chord % CHORDS.length];
  for (const f of chord) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.6);
    g.gain.linearRampToValueAtTime(0, ctx.currentTime + barLen);
    osc.connect(g);
    g.connect(musicNodes.padGain);
    osc.start();
    osc.stop(ctx.currentTime + barLen + 0.1);
  }
  // Walking bass: root, fifth, root, octave over the bar.
  const root = chord[0] / 2;
  const bassNotes = [root, root * 1.5, root, root * 2];
  bassNotes.forEach((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f;
    const g = ctx.createGain();
    const t0 = ctx.currentTime + i * (barLen / 4);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(1, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + barLen / 4);
    osc.connect(g);
    g.connect(musicNodes.bassGain);
    osc.start(t0);
    osc.stop(t0 + barLen / 4 + 0.05);
  });
  musicNodes.chord += 1;
  setTimeout(scheduleBar, barLen * 1000);
}
