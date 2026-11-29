// Tiny Web Audio synth — no audio files. All sounds are optional and only play after a user gesture.

let ctx: AudioContext | null = null;
let enabled = true;
let ambient: { stop: () => void } | null = null;
let unlocked = false;
if (typeof window !== "undefined") {
  const unlock = () => { unlocked = true; window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
}

function ac(): AudioContext | null {
  if (typeof window === "undefined" || !unlocked) return null; // browsers block audio before a user gesture
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur = 0.08, type: OscillatorType = "square", vol = 0.04, delay = 0, slideTo?: number) {
  if (!enabled) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  setEnabled(v: boolean) { enabled = v; },
  key() { tone(1800 + Math.random() * 400, 0.015, "square", 0.012); },
  exec() { tone(660, 0.05, "square", 0.03); tone(990, 0.06, "square", 0.025, 0.05); },
  error() { tone(180, 0.18, "sawtooth", 0.05, 0, 90); },
  success() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, "triangle", 0.06, i * 0.08)); },
  achievement() { [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.16, "square", 0.035, i * 0.07)); },
  boot() { tone(110, 0.6, "sawtooth", 0.03, 0, 440); tone(880, 0.1, "square", 0.03, 0.6); },
  blip() { tone(1200, 0.03, "sine", 0.03); },
  setAmbient(on: boolean) {
    if (!on) { ambient?.stop(); ambient = null; return; }
    if (ambient) return;
    const c = ac();
    if (!c) return;
    const g = c.createGain();
    g.gain.value = 0.018;
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 420;
    const oscs = [55, 82.4, 110.3].map((fr) => {
      const o = c.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = fr;
      o.connect(f);
      o.start();
      return o;
    });
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 0.08;
    lg.gain.value = 260;
    lfo.connect(lg).connect(f.frequency);
    lfo.start();
    f.connect(g).connect(c.destination);
    ambient = { stop: () => { [...oscs, lfo].forEach((o) => o.stop()); g.disconnect(); } };
  },
};
