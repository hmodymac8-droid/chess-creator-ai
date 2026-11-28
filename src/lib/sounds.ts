// Synthesized wooden piece sounds (no audio files needed).
// Each "hit" is a short click transient + a couple of damped resonant modes (the wood body)
// + a soft low thump (the board). Everything runs through a compressor so it never clips.
export type SoundKind = "move" | "capture" | "check" | "end";

let ctx: AudioContext | null = null;
// Per-context output chain; set right before scheduling (scheduling is synchronous).
let out: AudioNode | null = null;
let noise: AudioBuffer | null = null;
const chains = new WeakMap<BaseAudioContext, { out: AudioNode; noise: AudioBuffer }>();

function setup(a: BaseAudioContext) {
  const hit = chains.get(a);
  if (hit) { out = hit.out; noise = hit.noise; return; }
  const comp = a.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 4;
  comp.attack.value = 0.002; comp.release.value = 0.12;
  const master = a.createGain();
  master.gain.value = 1.8;
  comp.connect(master).connect(a.destination);
  out = comp;
  const n = a.createBuffer(1, Math.floor(a.sampleRate * 0.05), a.sampleRate);
  const d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noise = n;
  chains.set(a, { out: comp, noise: n });
}

const ac = () => {
  ctx ??= new AudioContext();
  return ctx;
};

/** Exponential decay envelope on a gain node. */
function env(a: BaseAudioContext, t: number, peak: number, decay: number) {
  const g = a.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.0015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  g.connect(out!);
  return g;
}

/** One wooden "tock". pitch scales the whole hit; bright adds more click. */
function hit(a: BaseAudioContext, t: number, { pitch = 1, level = 1, bright = 1 } = {}) {
  const v = 1 + (Math.random() - 0.5) * 0.06; // slight variation so repeats don't sound robotic
  const p = pitch * v;

  // 1) Click transient: very short band-passed noise.
  const src = a.createBufferSource();
  src.buffer = noise;
  const bp = a.createBiquadFilter();
  bp.type = "bandpass"; bp.frequency.value = 3200 * p; bp.Q.value = 0.9;
  const lp = a.createBiquadFilter();
  lp.type = "lowpass"; lp.frequency.value = 6500;
  src.connect(bp).connect(lp).connect(env(a, t, 0.32 * level * bright, 0.012));
  src.start(t); src.stop(t + 0.03);

  // 2) Wood body: damped modes with inharmonic ratios, higher ones die faster.
  const modes: [number, number, number][] = [[620, 0.30, 0.075], [1480, 0.13, 0.045], [2650, 0.06, 0.025]];
  for (const [f, gain, decay] of modes) {
    const o = a.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(f * p * 1.04, t);
    o.frequency.exponentialRampToValueAtTime(f * p, t + 0.02); // tiny pitch drop on impact
    o.connect(env(a, t, gain * level, decay));
    o.start(t); o.stop(t + decay + 0.02);
  }

  // 3) Board thump: low sine, quick decay.
  const th = a.createOscillator();
  th.type = "sine";
  th.frequency.setValueAtTime(190 * p, t);
  th.frequency.exponentialRampToValueAtTime(120 * p, t + 0.06);
  th.connect(env(a, t, 0.22 * level, 0.07));
  th.start(t); th.stop(t + 0.1);
}

/** Soft bell-like tone, for check and game end. */
function tone(a: BaseAudioContext, t: number, freq: number, level: number, decay: number) {
  for (const [ratio, g] of [[1, 1], [2.01, 0.35], [3.98, 0.12]] as const) {
    const o = a.createOscillator();
    o.type = "sine";
    o.frequency.value = freq * ratio;
    o.connect(env(a, t, 0.12 * level * g, decay / ratio ** 0.5));
    o.start(t); o.stop(t + decay + 0.05);
  }
}

/** Schedule a sound on any context (exported for offline rendering in tests). */
export function renderSound(a: BaseAudioContext, kind: SoundKind, at = 0) {
  setup(a);
  const t = a.currentTime + at + 0.005;
  if (kind === "move") hit(a, t);
  else if (kind === "capture") {
    // Two pieces knocking: a bright clack, then the captured piece settling.
    hit(a, t, { pitch: 1.25, level: 1.15, bright: 1.6 });
    hit(a, t + 0.028, { pitch: 0.9, level: 0.55, bright: 0.8 });
  } else if (kind === "check") {
    hit(a, t);
    tone(a, t + 0.01, 1320, 0.9, 0.25);
  } else {
    hit(a, t, { level: 0.8 });
    tone(a, t + 0.05, 784, 1, 0.6);
    tone(a, t + 0.2, 1046.5, 1, 0.9);
  }
}

export function playSound(kind: SoundKind) {
  try {
    const a = ac();
    if (a.state === "suspended") void a.resume();
    renderSound(a, kind);
  } catch { /* audio unavailable */ }
}
