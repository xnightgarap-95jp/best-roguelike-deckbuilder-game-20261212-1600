// Tiny WebAudio synth: no audio files, every cue is an oscillator envelope.
// Created lazily on the first user gesture so browsers never block it.
let ctx = null;
let muted = false;

export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* audio is decoration; never break the game for it */ }
}

export const sfx = {
  card: () => tone(520, 0.09, 'triangle', 0.06, 760),
  hit: () => tone(160, 0.14, 'square', 0.05, 70),
  block: () => tone(300, 0.1, 'sine', 0.07, 220),
  burn: () => tone(900, 0.18, 'sawtooth', 0.03, 1400),
  hurt: () => tone(220, 0.2, 'square', 0.06, 110),
  coin: () => { tone(988, 0.09, 'sine', 0.06); tone(1319, 0.14, 'sine', 0.06, null, 0.08); },
  turn: () => tone(392, 0.12, 'triangle', 0.05, 523),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, null, i * 0.12)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.07, null, i * 0.16)),
  select: () => tone(660, 0.06, 'sine', 0.04),
};
