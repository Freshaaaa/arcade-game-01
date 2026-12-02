// VOID HARVEST — audio: all sounds are synthesized with WebAudio.
// No audio files, nothing loads over the network. The context is created
// lazily on the first user gesture (browsers block audio before that).

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export function sfxLaser() {
  tone(880, 0.09, 'square', 0.06, 220);
}

export function sfxOre(combo) {
  // Pitch climbs with the combo so a hot streak sounds hot.
  const base = 520 + Math.min(combo, 5) * 90;
  tone(base, 0.08, 'sine', 0.09, base * 1.6);
}

export function sfxBreak() {
  noise(0.18, 0.16, 900);
  tone(140, 0.16, 'triangle', 0.1, 60);
}

export function sfxHit() {
  noise(0.35, 0.25, 500);
  tone(90, 0.35, 'sawtooth', 0.14, 40);
}

export function sfxWave() {
  tone(330, 0.12, 'triangle', 0.1);
  setTimeout(() => tone(495, 0.16, 'triangle', 0.1), 120);
}

export function sfxGameOver() {
  tone(392, 0.25, 'triangle', 0.12, 370);
  setTimeout(() => tone(311, 0.25, 'triangle', 0.12, 294), 220);
  setTimeout(() => tone(233, 0.5, 'triangle', 0.12, 110), 440);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
