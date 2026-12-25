// Play quiet movement under clearer, louder interaction cues.
const levels = {
  pick: 0.94,
  drop: 0.95,
  water: 1.18,
  chime: 1.18,
  nibble: 1.85,
  crunch: 1.48,
  gnaw: 1.04,
  pushback: 1.12,
  paw: 0.43,
  drum: 1.24,
  cat: 1.38,
  dog: 1.22,
  duck: 1.25,
  bird: 1.12,
};
const samples = new Map(),
  active = new Set(),
  recent = new Map();
let context,
  output,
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

// Wait briefly for touchend if a drag started before audio was permitted.
function waitForActivation(ctx) {
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      ctx.removeEventListener('statechange', check);
      resolve();
    };
    const check = () => {
      if (ctx.state === 'running') finish();
    };
    const timer = setTimeout(finish, 650);
    ctx.addEventListener('statechange', check);
    check();
  });
}

function resume() {
  if (context && context.state !== 'running' && context.state !== 'closed')
    context.resume().catch(() => {});
}

// Some mobile browsers grant activation only on release. Capture before
// the game processes the drop, and retry after an iOS audio interruption.
export function unlock() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (muted || document.hidden || !Audio) return;
  if (!context || context.state === 'closed') {
    try {
      context = new Audio();
    } catch {
      return;
    }
    output = context.createDynamicsCompressor();
    output.threshold.value = -9;
    output.knee.value = 8;
    output.ratio.value = 8;
    output.attack.value = 0.002;
    output.release.value = 0.13;
    output.connect(context.destination);
    resume();
    for (const name of Object.keys(levels)) load(name);
  } else resume();
}
for (const event of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
  document.addEventListener(event, unlock, { capture: true, passive: true });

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
  else if (!muted) resume();
});
window.addEventListener('pagehide', silence);
window.addEventListener('pageshow', () => {
  if (!muted) resume();
});

export async function sound(name) {
  if (muted || !context || !levels[name] || document.hidden) return;
  const now = performance.now(),
    token = generation;
  const previous = recent.get(name) ?? -Infinity;
  if (now - previous < (name === 'pick' || name === 'drop' ? 85 : name === 'paw' ? 260 : 300)) return;
  recent.set(name, now);
  const buffer = await load(name);
  if (buffer && context.state !== 'running') await waitForActivation(context);
  if (
    !buffer ||
    token !== generation ||
    muted ||
    document.hidden ||
    context.state !== 'running' ||
    performance.now() - now > 1200
  )
    return;
  if (name === 'paw' && active.size >= 2) return;
  if (active.size >= 4) {
    const oldest = active.values().next().value;
    active.delete(oldest);
    oldest.stop();
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  const gain = context.createGain();
  gain.gain.value = levels[name];
  source.connect(gain).connect(output);
  active.add(source);
  source.onended = () => {
    active.delete(source);
    source.disconnect();
    gain.disconnect();
  };
  source.start();
}
