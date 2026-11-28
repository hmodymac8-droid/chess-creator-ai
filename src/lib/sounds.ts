// Recorded wooden piece sounds (public/sounds, from Kenney's "Impact Sounds", CC0).
// Files are decoded once into AudioBuffers so they play instantly and can overlap.
export type SoundKind = "move" | "capture" | "check" | "end";

const FILES = {
  move: ["move-1", "move-2", "move-3"],
  capture: ["capture-1", "capture-2"],
  end: ["end"],
} as const;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buffers = new Map<string, AudioBuffer>();
let loading: Promise<void> | null = null;

function ac() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  return ctx;
}

function load() {
  loading ??= Promise.all(
    Object.values(FILES).flat().map(async (name) => {
      const res = await fetch(`/sounds/${name}.wav`);
      buffers.set(name, await ac().decodeAudioData(await res.arrayBuffer()));
    }),
  ).then(() => undefined);
  return loading;
}

/** Start fetching the sounds early (e.g. when the board mounts) so the first move isn't silent. */
export function preloadSounds() {
  try { void load().catch(() => { loading = null; }); } catch { /* audio unavailable */ }
}

function play(names: readonly string[], at = 0, gain = 1) {
  const a = ac();
  const name = names[Math.floor(Math.random() * names.length)]!;
  const buf = buffers.get(name);
  if (!buf) return;
  const src = a.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.04; // tiny variation, like real pieces
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(g).connect(master!);
  src.start(a.currentTime + at);
}

function schedule(kind: SoundKind) {
  if (kind === "move") play(FILES.move);
  else if (kind === "capture") play(FILES.capture);
  else if (kind === "check") { play(FILES.move); play(FILES.move, 0.075, 0.55); } // "tok-tok"
  else { play(FILES.move); play(FILES.end, 0.09, 0.9); }
}

export function playSound(kind: SoundKind) {
  try {
    const a = ac();
    if (a.state === "suspended") void a.resume();
    if (buffers.size) schedule(kind);
    else void load().then(() => schedule(kind)).catch(() => { loading = null; });
  } catch { /* audio unavailable */ }
}
