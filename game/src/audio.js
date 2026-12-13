// audio.js — tiny WebAudio voices: paper, ink, brass. No files, no network.
// Sounds fire on real actions only (card played, hit landed, turn ended), never on a loop.

let ctx = null;

function ensureContext() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  playCard() { tone(520, 0.12, "triangle", 0.10, 780); },
  hit()      { tone(160, 0.16, "sawtooth", 0.12, 70); },
  block()    { tone(300, 0.14, "sine", 0.12, 210); },
  burn()     { tone(900, 0.20, "sawtooth", 0.05, 1400); },
  hurt()     { tone(220, 0.22, "square", 0.08, 110); },
  coin()     { tone(1180, 0.10, "sine", 0.09, 1560); },
  turn()     { tone(392, 0.14, "triangle", 0.09, 330); },
  win()      { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, "triangle", 0.10), i * 110)); },
  lose()     { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.34, "triangle", 0.10), i * 140)); },
};
