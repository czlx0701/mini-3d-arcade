import { sound, soundButton } from '../effects.mjs';
import { makePuzzle, puzzleSignature, PuzzlePlay, MIN_SIZE, MAX_SIZE, DIFFICULTIES } from './puzzle.mjs';
import { BoardScene, palette, names } from './scene.mjs';

soundButton('candy-tail-3d');

const board = document.querySelector('#board');
const stage = document.querySelector('#stage');
const sizes = document.querySelector('#sizes');
const levels = document.querySelector('#levels');
const reset = document.querySelector('#reset');
const next = document.querySelector('#next');
const progress = document.querySelector('#progress');
const gapHint = document.querySelector('#gap-hint');
const dock = document.querySelector('.dock');
const status = document.querySelector('#status');
const difficultyStyles = {
  easy: { label: '简单', emoji: '🌱' },
  normal: { label: '普通', emoji: '⚡' },
  hard: { label: '困难', emoji: '🔥' },
};
let scene;
try {
  scene = new BoardScene(board, stage);
} catch (error) {
  console.error(error);
  document.querySelector('#fallback').hidden = false;
  board.hidden = true;
  reset.disabled = true;
}

if (scene) start();

function start() {
  let play;
  let cursor = 0;
  let pointer = null;
  const sizeButtons = [];
  const levelButtons = new Map();

  for (let size = MIN_SIZE; size <= MAX_SIZE; size++) {
    const button = document.createElement('button');
    button.className = 'size';
    button.type = 'button';
    button.textContent = `${size}×${size}`;
    button.setAttribute('aria-label', `${size} 乘 ${size} 格`);
    button.addEventListener('click', () => {
      if (play.puzzle.size !== size) load(freshPuzzle(size));
    });
    sizeButtons.push(button);
    sizes.append(button);
  }

  for (const difficulty of DIFFICULTIES) {
    const button = document.createElement('button');
    const { emoji, label } = difficultyStyles[difficulty];
    button.className = 'tier';
    button.type = 'button';
    button.textContent = emoji;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.addEventListener('click', () => {
      if (play.puzzle.difficulty !== difficulty) load(freshPuzzle(play.puzzle.size, difficulty));
    });
    levelButtons.set(difficulty, button);
    levels.append(button);
  }

  function freshPuzzle(size, difficulty = play.puzzle.difficulty) {
    let puzzle;
    const prior = play.puzzle.size === size ? puzzleSignature(play.puzzle.pairs) : null;
    do {
      const seed = crypto.getRandomValues(new Uint32Array(1))[0];
      puzzle = makePuzzle(size, seed, difficulty);
    } while (puzzleSignature(puzzle.pairs) === prior);
    return puzzle;
  }

  function load(puzzle) {
    forgetPointer();
    play = new PuzzlePlay(puzzle);
    cursor = puzzle.pairs[0][0];
    sizeButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(puzzle.size === index + MIN_SIZE)));
    levelButtons.forEach((button, difficulty) => button.setAttribute('aria-pressed', String(puzzle.difficulty === difficulty)));
    scene.setPuzzle(puzzle);
    progress.replaceChildren(...puzzle.pairs.map((_, index) => {
      const peg = document.createElement('span');
      peg.className = 'pebble';
      peg.style.setProperty('--gem', `#${palette[index].toString(16).padStart(6, '0')}`);
      peg.setAttribute('aria-hidden', 'true');
      return peg;
    }));
    updateProgress();
    if (document.activeElement === board && board.matches(':focus-visible')) scene.setCursor(cursor);
    status.textContent = `${puzzle.size} 乘 ${puzzle.size}，${difficultyStyles[puzzle.difficulty].label}，${puzzle.pairs.length} 对颜色。`;
  }

  function updateProgress() {
    let count = 0;
    Array.from(progress.children).forEach((peg, color) => {
      const done = play.joined(color);
      peg.classList.toggle('done', done);
      if (done) count++;
    });
    progress.setAttribute('aria-label', `已连接 ${count} 对，共 ${play.paths.length} 对`);
    const gaps = count === play.paths.length && play.active < 0
      ? play.owners.reduce((total, owner) => total + Number(owner < 0), 0)
      : 0;
    gapHint.hidden = gaps === 0;
    gapHint.textContent = gaps ? `还差 ${gaps} 格` : '';
    if (gaps) scene.showGaps(play.owners);
    const complete = play.won && play.active < 0;
    next.disabled = !complete;
    dock.classList.toggle('won', complete);
    return gaps;
  }

  function begin(cell) {
    if (cell < 0 || (play.ends[cell] < 0 && play.owners[cell] < 0)) return false;
    if (play.won) {
      play.reopen();
      scene.stopCelebration();
    }
    const color = play.begin(cell);
    if (color < 0) return false;
    sound('pick');
    scene.setPaths(play.paths, play.owners, color);
    updateProgress();
    status.textContent = `${names[color]}连线。`;
    return true;
  }

  function finish(restore = false) {
    const color = play.active;
    if (color < 0) return;
    const removed = play.end(restore);
    if (removed >= 0) scene.setPaths(play.paths, play.owners, removed);
    const gaps = updateProgress();
    if (!restore && (play.won || play.joined(color))) sound(play.won ? 'win' : 'clear');
    if (play.won) {
      scene.celebrate(play.paths);
      status.textContent = '通关！连线变成了小蛇。可以重玩或进入下一关。';
    } else if (gaps) {
      status.textContent = `颜色都接上了，还要填满 ${gaps} 格。`;
    } else if (play.joined(color)) {
      status.textContent = `${names[color]}已连接。`;
    } else if (!restore) {
      status.textContent = `${names[color]}未接到另一端，已清除。`;
    }
  }

  function dragTo(clientX, clientY) {
    if (!pointer) return;
    const point = scene.locate(clientX, clientY);
    if (!point) return;
    if (!pointer.started) {
      if (point.distanceTo(pointer.origin) < scene.unit * .14) return;
      if (play.active >= 0) finish();
      if (!begin(pointer.cell)) return;
      pointer.started = true;
    }
    const start = pointer.last;
    const delta = start.distanceTo(point);
    if (delta < 0.0001) return;
    // Check the cells between touch events so a fast drag cannot jump over a line.
    const steps = Math.min(160, Math.ceil(delta / (scene.unit * .14)));
    const probe = start.clone();
    let changed = -1;
    for (let step = 1; step <= steps; step++) {
      probe.copy(start).lerp(point, step / steps);
      const cell = scene.cellAt(probe);
      if (cell === pointer.lastCell) continue;
      pointer.lastCell = cell;
      const color = play.move(cell);
      if (color >= 0) changed = color;
      if (play.won) break;
    }
    pointer.last = point;
    if (changed >= 0) {
      scene.setPaths(play.paths, play.owners, changed);
      if (play.won) {
        finish();
        forgetPointer();
      } else {
        updateProgress();
      }
    }
  }

  function forgetPointer() {
    if (!pointer) return;
    const id = pointer.id;
    pointer = null;
    if (board.hasPointerCapture(id)) board.releasePointerCapture(id);
  }

  board.addEventListener('pointerdown', event => {
    if (pointer || !event.isPrimary || event.button !== 0) return;
    scene.setCursor(-1);
    const point = scene.locate(event.clientX, event.clientY);
    const cell = scene.cellAt(point);
    if (cell < 0 || (play.ends[cell] < 0 && play.owners[cell] < 0)) return;
    event.preventDefault();
    board.setPointerCapture(event.pointerId);
    pointer = { id: event.pointerId, origin: point, last: point, cell, lastCell: cell, started: false };
  });
  board.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    const events = event.getCoalescedEvents?.() ?? [];
    for (const sample of events) dragTo(sample.clientX, sample.clientY);
    dragTo(event.clientX, event.clientY);
  });
  board.addEventListener('pointerup', event => {
    if (pointer?.id !== event.pointerId) return;
    dragTo(event.clientX, event.clientY);
    if (pointer?.started) finish();
    forgetPointer();
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    board.addEventListener(type, event => {
      if (pointer?.id !== event.pointerId) return;
      if (pointer.started) finish(true);
      forgetPointer();
    });
  }
  board.addEventListener('contextmenu', event => event.preventDefault());

  board.addEventListener('focus', () => {
    if (board.matches(':focus-visible')) scene.setCursor(cursor);
  });
  board.addEventListener('blur', () => {
    scene.setCursor(-1);
    if (!pointer && play.active >= 0) finish();
  });
  board.addEventListener('keydown', event => {
    if (pointer) return;
    if (event.key === ' ' || event.key === 'Enter' || event.key === 'Escape') {
      event.preventDefault();
      if (play.active >= 0) finish();
      else if (event.key !== 'Escape') begin(cursor);
      scene.setCursor(cursor);
      return;
    }
    const size = play.puzzle.size;
    const column = cursor % size;
    const row = Math.floor(cursor / size);
    const shifts = {
      ArrowLeft: column > 0 ? -1 : 0,
      ArrowRight: column < size - 1 ? 1 : 0,
      ArrowUp: row > 0 ? -size : 0,
      ArrowDown: row < size - 1 ? size : 0,
    };
    if (!(event.key in shifts)) return;
    event.preventDefault();
    const target = cursor + shifts[event.key];
    const change = play.move(target);
    if (change >= 0 || play.active < 0) cursor = target;
    if (change >= 0) {
      scene.setPaths(play.paths, play.owners, change);
      if (play.won) finish();
      else updateProgress();
    }
    scene.setCursor(cursor);
  });

  reset.addEventListener('click', event => {
    load(play.puzzle);
    if (event.detail === 0) board.focus({ preventScroll: true });
  });
  next.addEventListener('click', event => {
    if (!play.won) return;
    load(freshPuzzle(play.puzzle.size));
    if (event.detail === 0) board.focus({ preventScroll: true });
  });

  load(makePuzzle(MIN_SIZE, 13372026));
}
