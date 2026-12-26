import { sound, soundButton } from '../effects.mjs';
import { advance, begin, directions, levels, queueTurn } from './rules.mjs';
import { garden, pets } from './scene.mjs';

soundButton('garden-snake');

const speeds = [
  { name: '慢速', ms: 575 },
  { name: '悠闲', ms: 375 },
  { name: '轻快', ms: 235 },
  { name: '飞快', ms: 150 },
];
const messages = {
  edge: '碰到边缘啦',
  rocks: '碰到石头啦',
  tail: '咬到尾巴啦',
  win: '把棋盘填满啦！',
};

const element = id => document.getElementById(id);
const root = document.querySelector('.game');
const board = element('board');
const play = element('play');
const pause = element('pause');
const overlay = element('overlay');
const overlayAction = element('overlay-action');
const speedInput = element('speed');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(`garden-snake:${key}`)) ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(`garden-snake:${key}`, JSON.stringify(value));
  } catch {
    // The game also works with storage disabled.
  }
}

let level = read('level', 'easy');
if (!Object.hasOwn(levels, level)) level = 'easy';
let speed = read('speed', 0);
if (!Number.isInteger(speed) || !speeds[speed]) speed = 0;
const records = Object.fromEntries(Object.keys(levels).map(key => {
  const score = read(`best-${key}`, 0);
  return [key, Number.isInteger(score) && score > 0 ? score : 0];
}));

let phase = 'ready';
let petIndex = Math.floor(Math.random() * pets.length);
let game = begin(level);
let previous = game;
let tailTrail = game.snake.at(-1);
let displayedScore = 0;
let nextTick = 0;
let lastMove = 0;
let duration = 0;
let pausedAt = 0;
let biteAt = -Infinity;
let scene;

function showScores() {
  if (game.score > displayedScore) sound('bite');
  displayedScore = game.score;
  if (displayedScore > records[game.level]) {
    records[game.level] = displayedScore;
    save(`best-${game.level}`, displayedScore);
  }
  element('score').textContent = displayedScore;
  element('best').textContent = records[game.level];
}

function showSpeed() {
  element('pace').textContent = speeds[speed].name;
  speedInput.setAttribute('aria-valuetext', speeds[speed].name);
}

function showPhase() {
  root.dataset.phase = phase;
  pause.disabled = phase !== 'running';
  overlay.hidden = phase === 'ready' || phase === 'running';
  play.textContent = {
    ready: '开始游戏', running: '重新开始', paused: '重新开始', finished: '再玩一局',
  }[phase];
  if (phase === 'paused') {
    element('message').textContent = '休息一下';
    element('result').textContent = '';
    overlayAction.textContent = '继续游戏';
  } else if (phase === 'finished') {
    element('message').textContent = messages[game.result];
    element('result').textContent = `吃了 ${game.score} 颗果子`;
    overlayAction.textContent = '再玩一局';
  }
  element('announcement').textContent = overlay.hidden ? '' :
    [element('message').textContent, element('result').textContent].filter(Boolean).join('，');
}

function showLevel() {
  element('rule').textContent = levels[game.level].label;
  element('level-next').hidden = level === game.level;
}

function prepare() {
  game = begin(level);
  previous = game;
  tailTrail = game.snake.at(-1);
  duration = 0;
  biteAt = -Infinity;
  const pet = pets[petIndex];
  element('pet-name').textContent = pet.name;
  element('pet-color').style.backgroundColor = pet.coat;
  scene.setup(game, pet);
  showLevel();
  showScores();
}

function start() {
  if (!scene) return;
  if (phase !== 'ready') {
    const offset = 1 + Math.floor(Math.random() * (pets.length - 1));
    petIndex = (petIndex + offset) % pets.length;
    prepare();
  }
  phase = 'running';
  nextTick = performance.now();
  showPhase();
}

function pauseGame() {
  if (phase !== 'running') return;
  const focusContinue = document.activeElement === pause;
  pausedAt = performance.now();
  phase = 'paused';
  showPhase();
  if (focusContinue) overlayAction.focus({ preventScroll: true });
}

function resume() {
  if (phase !== 'paused') return;
  const elapsed = performance.now() - pausedAt;
  nextTick += elapsed;
  lastMove += elapsed;
  biteAt += elapsed;
  phase = 'running';
  showPhase();
}

function input(direction) {
  if (!scene || phase === 'finished') return;
  if (phase === 'ready') start();
  if (phase === 'running') queueTurn(game, directions[direction]);
}

const bitePoint = .78;

function moveFraction(time) {
  return duration ? Math.max(0, Math.min(1, (time - lastMove) / duration)) : 0;
}

function updateSpeed(time) {
  if (!duration) return;
  const progress = moveFraction(time);
  duration = speeds[speed].ms;
  lastMove = time - progress * duration;
  nextTick = lastMove + duration;
  if (time < biteAt) biteAt = lastMove + duration * bitePoint;
}

function frame(now) {
  if (phase === 'running' && now >= nextTick) {
    if (displayedScore !== game.score) showScores();
    const next = advance(game);
    if (next.snake !== game.snake) {
      if (game.snake.length === previous.snake.length) tailTrail = previous.snake.at(-1);
      previous = game;
      duration = speeds[speed].ms;
      // Keep the same clock across frames, and recover from a long stall in one move.
      lastMove = now - nextTick < duration ? nextTick : now;
      nextTick = lastMove + duration;
      if (next.score > game.score) biteAt = lastMove + duration * bitePoint;
    } else if (next.result) {
      phase = 'finished';
    }
    game = next;
    if (phase === 'finished') { sound(game.result === 'win' ? 'win' : 'drop'); showPhase(); }
  }
  const time = phase === 'paused' ? pausedAt : now;
  if (displayedScore !== game.score && (motion.matches || time >= biteAt)) showScores();
  const fraction = duration && motion.matches ? 1 : moveFraction(time);
  const animate = !motion.matches && phase !== 'finished' && phase !== 'paused';
  scene.draw(game, previous, tailTrail, fraction, time, {
    animate, preview: phase === 'ready', biteAge: motion.matches ? Infinity : time - biteAt,
  });
  requestAnimationFrame(frame);
}

function initialize() {
  for (const radio of document.querySelectorAll('[name=level]')) {
    radio.checked = radio.value === level;
    radio.addEventListener('change', () => {
      level = radio.value;
      save('level', level);
      if (phase === 'ready') prepare();
      else showLevel();
    });
  }
  speedInput.value = speed;
  showSpeed();
  speedInput.addEventListener('input', () => {
    speed = Number(speedInput.value);
    save('speed', speed);
    showSpeed();
    if (phase === 'running') updateSpeed(performance.now());
    if (phase === 'paused') updateSpeed(pausedAt);
  });

  play.addEventListener('click', start);
  pause.addEventListener('click', pauseGame);
  overlayAction.addEventListener('click', () => phase === 'paused' ? resume() : start());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseGame();
  });

  let gesture;
  board.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    board.setPointerCapture(event.pointerId);
  });
  board.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    const x = event.clientX - gesture.x;
    const y = event.clientY - gesture.y;
    if (Math.max(Math.abs(x), Math.abs(y)) < 17) return;
    const direction = Math.abs(x) > Math.abs(y)
      ? (x > 0 ? 'right' : 'left')
      : (y > 0 ? 'down' : 'up');
    input(direction);
    gesture = undefined;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    board.addEventListener(type, event => {
      if (gesture?.id === event.pointerId) gesture = undefined;
    });
  }

  prepare();
  showPhase();
  scene.resize();
  new ResizeObserver(scene.resize).observe(board);
  requestAnimationFrame(frame);
}

try {
  scene = garden(board);
  initialize();
} catch (error) {
  console.error(error);
  play.disabled = true;
  overlay.hidden = false;
  element('message').textContent = '3D 棋盘加载失败';
  element('result').textContent = '请在支持 WebGL 2 的浏览器中打开。';
  overlayAction.hidden = true;
}
