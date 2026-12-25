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

// iPadOS may present a desktop Mac user agent. Use media playback on
// Apple touch devices so effects don't rely on the Web Audio output route.
const appleTouch =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const media = new Map();
let useMedia = appleTouch || !(window.AudioContext || window.webkitAudioContext);
let priorSession;
function session(on) {
  if (!appleTouch || !navigator.audioSession) return;
  try {
    if (on && priorSession === undefined) {
      priorSession = navigator.audioSession.type;
      navigator.audioSession.type = 'playback';
    } else if (!on && priorSession !== undefined) {
      navigator.audioSession.type = priorSession;
      priorSession = undefined;
    }
  } catch {
    /* Older Safari releases can expose a read-only session. */
  }
}
// The track is mixed quietly in the file because iOS ignores element.volume.
let musicOn = false,
  started = false;
const music = new Audio();
music.loop = true;
music.preload = 'none';
music.playsInline = true;
music.src = new URL('./sounds/meadow.mp3', import.meta.url).href;
function syncMusic() {
  if (!started || !musicOn || muted || document.hidden) {
    music.pause();
  } else if (music.paused) {
    music.play().catch(() => {}); // The next user gesture can retry.
  }
}
export function setMusic(on) {
  musicOn = on;
  syncMusic();
}
function player(name) {
  if (!media.has(name)) {
    const el = new Audio();
    el.preload = 'auto';
    el.playsInline = true;
    el.src = new URL('./sounds/' + name + '.mp3', import.meta.url).href;
    media.set(name, el);
  }
  return media.get(name);
}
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
  if (muted || document.hidden) return;
  session(true);
  started = true;
  syncMusic();
  if (useMedia) {
    for (const name of Object.keys(levels)) player(name);
    // Keep Web Audio ready for gestures where native media playback is denied.
    if (!Audio) return;
  }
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
    if (!useMedia) for (const name of Object.keys(levels)) load(name);
  } else resume();
}
for (const event of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
  document.addEventListener(event, unlock, { capture: true, passive: true });

export function setMuted(value) {
  muted = Boolean(value);
  if (muted) silence();
}

function silence() {
  music.pause();
  generation++;
  session(false);
  for (const el of media.values()) if (!el.paused) el.pause();
  for (const node of active) node.stop();
  active.clear();
  recent.clear();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) silence();
  else if (!muted) {
    resume();
    syncMusic();
  }
});
window.addEventListener('pagehide', silence);
window.addEventListener('pageshow', () => {
  if (!muted) {
    resume();
    syncMusic();
  }
});

export async function sound(name) {
  if (muted || !levels[name] || document.hidden) return;
  const now = performance.now(),
    token = generation;
  const previous = recent.get(name) ?? -Infinity;
  if (now - previous < (name === 'pick' || name === 'drop' ? 85 : name === 'paw' ? 260 : 300)) return;
  recent.set(name, now);
  if (useMedia) {
    const el = player(name);
    try {
      if (el.currentTime) el.currentTime = 0;
      await el.play();
      return;
    } catch (err) {
      if (err.name === 'AbortError' || token !== generation || muted) return;
      // Safari may block audio started by the animation loop (footsteps).
      // One blocked step shouldn't disable native playback for direct taps.
      if (name !== 'paw' && context) useMedia = false;
    }
  }
  if (!context) return;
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
