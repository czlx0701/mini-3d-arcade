export const directions = {
  up: { x: 0, z: -1 },
  down: { x: 0, z: 1 },
  left: { x: -1, z: 0 },
  right: { x: 1, z: 0 },
};

export const levels = {
  easy: { size: 8, wrap: true, label: '轻松 · 可以穿过边缘' },
  normal: { size: 10, wrap: false, label: '标准 · 小心边缘' },
  hard: { size: 12, wrap: false, label: '挑战 · 绕开石头和边缘' },
};

const rockPatterns = [
  [[2, 2], [3, 2], [4, 2], [8, 2], [9, 2], [2, 8], [3, 8], [5, 9], [8, 8], [9, 9]],
  [[2, 2], [2, 3], [2, 4], [6, 4], [7, 4], [2, 8], [5, 9], [6, 9], [9, 7], [9, 8]],
  [[2, 2], [3, 3], [4, 3], [7, 2], [8, 2], [9, 4], [2, 8], [2, 9], [7, 9], [8, 9]],
];

const same = (a, b) => a.x === b.x && a.z === b.z;
const opposite = (a, b) => a.x === -b.x && a.z === -b.z;
const wrap = (value, size) => (value + size) % size;

export function begin(level, random = Math.random) {
  const { size } = levels[level];
  const z = Math.floor(size / 2);
  const x = Math.floor(size / 2) - 1;
  const snake = [{ x, z }, { x: x - 1, z }, { x: x - 2, z }, { x: x - 2, z: z + 1 }];
  const rocks = level === 'hard'
    ? rockPatterns[Math.floor(random() * rockPatterns.length)].map(([x, z]) => ({ x, z }))
    : [];
  return {
    level, size, rocks, snake, direction: directions.right, turns: [],
    food: { x: x + 3, z: z - 2 }, score: 0, result: null,
  };
}

export function queueTurn(game, direction) {
  const previous = game.turns.at(-1) ?? game.direction;
  if (game.turns.length >= 2 || same(previous, direction) || opposite(previous, direction)) return;
  game.turns.push(direction);
}

export function advance(game, random = Math.random) {
  if (game.result) return game;
  const direction = game.turns.shift() ?? game.direction;
  const head = { x: game.snake[0].x + direction.x, z: game.snake[0].z + direction.z };
  const { size, snake, rocks } = game;
  if (levels[game.level].wrap) {
    head.x = wrap(head.x, size);
    head.z = wrap(head.z, size);
  }
  if (head.x < 0 || head.z < 0 || head.x >= size || head.z >= size) return { ...game, result: 'edge' };
  if (rocks.some(rock => same(head, rock))) return { ...game, result: 'rocks' };

  const eating = same(head, game.food);
  // The tail vacates its cell on a move without food.
  const body = eating ? snake : snake.slice(0, -1);
  if (body.some(part => same(head, part))) return { ...game, result: 'tail' };
  const next = { ...game, direction, snake: [head, ...body] };
  if (!eating) return next;

  next.score += 1;
  const taken = new Set([...rocks, ...next.snake].map(({ x, z }) => z * size + x));
  const available = [];
  for (let cell = 0; cell < size * size; cell += 1) {
    if (!taken.has(cell)) available.push(cell);
  }
  if (!available.length) return { ...next, food: null, result: 'win' };
  const cell = available[Math.floor(random() * available.length)];
  next.food = { x: cell % size, z: Math.floor(cell / size) };
  return next;
}
