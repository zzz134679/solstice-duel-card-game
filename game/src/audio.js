// audio.js — synthesized WebAudio: UI, card play, hits, flip chime, fanfares.
let ctx = null;
let muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur = 0.14, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur = 0.18, vol = 0.2, freq = 900, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}
export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.1),
  draw: () => noise(0.12, 0.1, 2400),
  playSun: () => { tone(520, 0.16, 'triangle', 0.16, 880); noise(0.1, 0.08, 3200); },
  playMoon: () => { tone(880, 0.2, 'sine', 0.14, 520); tone(1320, 0.16, 'sine', 0.07, null, 0.05); },
  flip: () => { tone(440, 0.22, 'sine', 0.15, 990); tone(990, 0.22, 'sine', 0.1, 440, 0.1); },
  hit: () => { noise(0.16, 0.24, 700); tone(160, 0.18, 'square', 0.1, 70); },
  hurt: () => { noise(0.2, 0.22, 500); tone(220, 0.24, 'sawtooth', 0.09, 110); },
  block: () => { tone(340, 0.14, 'triangle', 0.16, 240); noise(0.08, 0.1, 1600); },
  heal: () => { tone(523, 0.18, 'sine', 0.12); tone(784, 0.22, 'sine', 0.12, null, 0.1); },
  burst: () => { noise(0.4, 0.28, 1200); [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.15, null, i * 0.07)); },
  coin: () => { tone(1180, 0.09, 'square', 0.06); tone(1560, 0.14, 'square', 0.06, null, 0.07); },
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.42, 'triangle', 0.16, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'sine', 0.15, null, i * 0.18)),
  error: () => tone(180, 0.14, 'square', 0.08, 140),
};
