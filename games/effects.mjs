// One audio engine per game. All clips are short mono MP3s so the same file
// works with native media, Web Audio and the Arcade offline range handler.
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const Context = window.AudioContext || window.webkitAudioContext;
const clips = new Map(), players = new Map(), playing = new Set(), last = new Map();
const sources = {
  pick: 'pick', win: 'chime', bite: 'crunch', drop: 'drop', step: 'paw',
};
const url = name => new URL(sources[name] ?
  './wonder-island/sounds/' + sources[name] + '.mp3' :
  './effects/' + name + '.mp3', import.meta.url).href;

let context, enabled = true, generation = 0, priorSession;
function unlock() {
  if (!enabled || document.hidden) return;
  if (apple && navigator.audioSession && priorSession === undefined) {
    try {
      priorSession = navigator.audioSession.type;
      navigator.audioSession.type = 'playback';
    } catch {} // Some iOS releases make the audio session read-only.
  }
  if (!Context) return;
  try {
    context ??= new Context();
    if (context.state !== 'running') context.resume().catch(() => {});
  } catch {} // Native playback remains available.
}
for (const event of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
  document.addEventListener(event, unlock, {capture: true, passive: true});

function silence() {
  generation++;
  last.clear();
  for (const node of playing) node.stop();
  playing.clear();
  for (const player of players.values()) player.pause();
  if (priorSession !== undefined) {
    try { navigator.audioSession.type = priorSession; } catch {}
    priorSession = undefined;
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) silence(); });
window.addEventListener('pagehide', silence);

export function setSound(on) {
  enabled = on;
  if (!enabled) silence();
}

function decode(name) {
  if (!clips.has(name)) {
    clips.set(name, fetch(url(name))
      .then(response => response.arrayBuffer())
      .then(bytes => context.decodeAudioData(bytes))
      .catch(() => { clips.delete(name); return null; }));
  }
  return clips.get(name);
}

async function native(name) {
  if (!players.has(name)) {
    const el = new Audio(url(name));
    el.playsInline = true;
    players.set(name, el);
  }
  const el = players.get(name);
  try {
    if (el.currentTime) el.currentTime = 0;
    await el.play();
    return true;
  } catch (e) { return e.name === 'AbortError'; }
}

export async function sound(name) {
  if (!enabled || document.hidden) return;
  const token = generation, now = performance.now();
  if (now - (last.get(name) ?? -Infinity) < (name === 'step' ? 240 : 65)) return;
  last.set(name, now);
  unlock();
  // Safari can require a direct play() during the gesture. Animated departures
  // can be outside that window, so retain the unlocked AudioContext as backup.
  if (apple || !context) {
    if (await native(name) || !context) return;
  }
  // Never discard the first move just because a clip is still decoding.
  const buffer = await decode(name);
  if (token !== generation || performance.now()-now > 1100) return;
  if (!buffer || context.state !== 'running') {
    if (!apple) await native(name);
    return;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.onended = () => { playing.delete(source); source.disconnect(); };
  if (playing.size >= 4) {
    const oldest = playing.values().next().value;
    oldest.stop();
    playing.delete(oldest);
  }
  playing.add(source);
  source.start();
}

// Games without a pre-existing sound preference share this small control.
export function soundButton(game) {
  const key = game + '-sound';
  const button = document.querySelector('#sound');
  try { setSound(localStorage.getItem(key) !== 'off'); } catch {}
  function update() {
    button.setAttribute('aria-pressed', String(enabled));
    button.textContent = enabled ? '🔊' : '🔇';
  }
  update();
  button.addEventListener('click', () => {
    setSound(!enabled);
    update();
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch {}
    if (enabled) sound('pick');
  });
}
