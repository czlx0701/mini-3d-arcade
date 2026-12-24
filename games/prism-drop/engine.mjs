// Rows are stored bottom first. A plan is a constructive proof of solvability.
export const empty = () => Array.from({ length: 8 }, () => Array(6).fill(0));
const shapes = [
  [[0, 0]],
  [
    [0, 0],
    [1, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [0, 1],
    [1, 0],
  ],
];
const pick = (n) => Math.floor(Math.random() * n);
export const width = (cells) => 1 + Math.max(...cells.map(([x]) => x));
export function cells({ id, r }) {
  let pts = shapes[id];
  for (let i = 0; i < r; i++) {
    const w = width(pts);
    pts = pts.map(([x, y]) => [y, w - 1 - x]);
  }
  return pts;
}
export function fits(board, p, y) {
  return cells(p).every(([dx, dy]) => board[y + dy]?.[p.x + dx] === 0);
}
export function landing(board, p) {
  let y = 7 - Math.max(...cells(p).map(([, dy]) => dy));
  if (!fits(board, p, y)) return -1;
  while (fits(board, p, y - 1)) y--;
  return y;
}
export function place(board, p) {
  const y = landing(board, p);
  if (y < 0) return null;
  const result = board.map((row) => row.slice());
  for (const [dx, dy] of cells(p)) result[y + dy][p.x + dx] = p.color;
  const full = result.flatMap((row, i) => (row.every(Boolean) ? [i] : []));
  return {
    y,
    full,
    board: result.filter((_, i) => !full.includes(i)).concat(empty().slice(0, full.length)),
  };
}

export function generate(level, help = 0) {
  const plan = [];
  const piece = (id, x, r = 0) =>
    plan.push({
      id,
      x,
      r,
      color: 1 + pick(5),
      start: level >= 3 && (id === 1 || id === 3) ? (r + 1 + pick(3)) % 4 : r,
    });
  if (level === 1) {
    for (let i = 0; i < 8; i++) {
      const id = i === 0 ? 1 : pick(4);
      const board = empty();
      const x = i === 0 ? [1, 3][pick(2)] : pick(id === 0 ? 6 : 5);
      piece(id, x);
      const base = 1 + pick(2);
      // Lower rows have open ends. Only the target shelf can clear.
      for (let j = 0; j < base; j++)
        board[j] = [5, 2, 4, 1, 3, 2].map((c, k) =>
          k === (x < 3 ? 5 : 0) ? 0 : ((c + j + i) % 5) + 1,
        );
      for (let j = 0; j < (id === 2 ? 2 : 1); j++)
        board[base + j] = Array.from({ length: 6 }, (_, k) => 1 + ((k + j + i) % 5));
      for (const [dx, dy] of cells(plan.at(-1))) board[base + dy][x + dx] = 0;
      plan.at(-1).board = board;
    }
    return { plan, goal: plan.reduce((n, p) => n + 1 + (p.id === 2), 0) };
  }
  // Tile two rows with 2x2 squares, complementary L + dot, or strips.
  // Finish every two-high piece before the first row collapses.
  const goal = help > 0 ? 6 : 8;
  for (let i = 0; i < goal; i += 2) {
    const singles = [];
    for (let x = 0; x < 6; x += 2) {
      const kind = level === 3 && x === 0 && i === 0 ? 3 : pick(level === 2 || help > 0 ? 3 : 4);
      if (kind === 0) piece(2, x);
      else if (kind === 3) {
        piece(3, x);
        singles.push(x + 1);
      } else singles.push(x, x + 1);
    }
    // Fill vacant bottom cells first. L top gaps remain after collapse.
    for (const row of [singles.filter((x) => singles.includes(x ^ 1)), singles]) {
      for (let j = 0; j < row.length; j++) {
        if (row[j + 1] === row[j] + 1 && pick(4)) {
          piece(1, row[j++]);
        } else piece(0, row[j]);
      }
    }
  }
  return { goal, plan };
}

export function recommend(game) {
  const { board, p, plan, index, level } = game;
  const ideal = plan[index];
  if (ideal && (game.onTrack || level === 1) && landing(board, ideal) <= p.y) return ideal;
  let best,
    score = -Infinity;
  for (let r = 0; r < (level < 3 ? 1 : 4); r++) {
    for (let x = 0; x < 6; x++) {
      const move = { ...p, x, r };
      const result = place(board, move);
      if (!result || result.y > p.y) continue;
      let value = result.full.length * 20;
      for (let j = 0; j < 6; j++) {
        const h = result.board.reduce((n, row, k) => (row[j] ? k + 1 : n), 0);
        value -= h * h;
        for (let k = 0; k < h; k++) if (!result.board[k][j]) value -= 12;
      }
      if (value > score) {
        score = value;
        best = move;
      }
    }
  }
  return best;
}
