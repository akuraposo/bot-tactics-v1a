// ASHEN BANNER — all sound is synthesized with WebAudio: steel, bowstrings,
// fire, holy light and a low war-drum under the enemy phase. No audio files.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, filterFreq = 1200, delay = 0) {
  if (muted) return;
  const ac = ensureCtx(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = filterFreq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  move() { noise(0.12, 0.04, 600); tone(180, 0.1, 'sine', 0.03, 140); },
  sword() { noise(0.16, 0.14, 3200); tone(1400, 0.12, 'square', 0.03, 500); },
  bow() { tone(900, 0.14, 'sawtooth', 0.04, 300); noise(0.08, 0.05, 2400); },
  fire() { noise(0.4, 0.16, 900); tone(220, 0.35, 'sawtooth', 0.05, 60); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.25, 'sine', 0.07, null, i * 0.09)); },
  hit() { tone(120, 0.15, 'square', 0.1, 60); noise(0.1, 0.1, 800); },
  miss() { noise(0.18, 0.06, 2000); tone(700, 0.15, 'sine', 0.03, 1100); },
  death() { tone(300, 0.5, 'sawtooth', 0.08, 50); noise(0.4, 0.08, 500); },
  drum() { tone(65, 0.35, 'sine', 0.22, 40); noise(0.1, 0.05, 300); },
  horn() { tone(392, 0.3, 'sawtooth', 0.06); tone(523, 0.45, 'sawtooth', 0.06, null, 0.12); },
  levelup() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, null, i * 0.11)); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, null, i * 0.16)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'triangle', 0.09, null, i * 0.2)); },
};
