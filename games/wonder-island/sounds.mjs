// Keep tap feedback quiet so that a discovery or an animal call stands out.
const levels = {
  pick: 0.39,
  drop: 0.43,
  water: 0.61,
  chime: 0.5,
  nibble: 0.65,
  drum: 0.57,
  cat: 0.52,
  dog: 0.44,
  duck: 0.53,
  bird: 0.49,
};
const samples = new Map();
const active = new Set();
const recent = new Map();
let context,
  muted = false,
  generation = 0;

function load(name) {
  if (!samples.has(name)) {
    const url = new URL('./sounds/' + name + '.wav', import.meta.url);
    const pending = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error('Sound unavailable');
        return r.arrayBuffer();
      })
      .then((bytes) => context.decodeAudioData(bytes))
      .catch(() => {
        samples.delete(name);
        return null;
      });
    samples.set(name, pending);
  }
  return samples.get(name);
}

// iOS needs audio to start from a user gesture, including after switching apps.
export function unlock() {
  if (muted || !window.AudioContext) return;
  if (!context) {
    try {
      context = new AudioContext();
    } catch {
      return;
    }
    for (const name of Object.keys(levels)) load(name);
  }
  if (context.state !== 'running') context.resume().catch(() => {});
}

export function setMuted(value) {
  muted = Boolean(value);
  if (muted) silence();
}

function silence() {
  generation++;
  for (const node of active) node.stop();
  active.clear();
  recent.clear();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) silence();
});

export async function sound(name) {
  if (muted || !context || !levels[name] || document.hidden) return;
  const now = performance.now();
  const token = generation;
  const previous = recent.get(name) ?? -Infinity;
  if (now - previous < (name === 'pick' || name === 'drop' ? 85 : 330)) return;
  recent.set(name, now);
  const buffer = await load(name);
  if (!buffer || token !== generation || muted || performance.now() - now > 450) return;
  if (active.size >= 3) {
    const oldest = active.values().next().value;
    active.delete(oldest);
    oldest.stop();
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  const gain = context.createGain();
  gain.gain.value = levels[name];
  source.connect(gain).connect(context.destination);
  active.add(source);
  source.onended = () => {
    active.delete(source);
    source.disconnect();
    gain.disconnect();
  };
  source.start();
}
