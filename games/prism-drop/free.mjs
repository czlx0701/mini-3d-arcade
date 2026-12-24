export const N = 8;
export const empty = () => Array(64).fill(0);
export const shapes = [
  ["1"],
  ["11"],
  ["1", "1"],
  ["111"],
  ["1", "1", "1"],
  ["11", "11"],
  ["10", "11"],
  ["01", "11"],
  ["11", "01"],
  ["11", "10"],
  ["1111"],
  ["1", "1", "1", "1"],
  ["111", "010"],
  ["100", "100", "111"],
  ["011", "110"],
  ["111", "111"],
  ["111", "111", "111"],
].map((rows) => ({
  w: rows[0].length,
  h: rows.length,
  offsets: rows.flatMap((row, y) => [...row].flatMap((v, x) => (v === "1" ? [y * N + x] : []))),
}));

export function start() {
  return {
    // A three-cell gap gives the first hand an immediate clear.
    // prettier-ignore
    board: [
      ...Array(24).fill(0),
      0,0,0,0,0,0,0,3,
      2,0,0,0,0,0,3,3,
      2,2,0,0,0,0,5,5,
      4,4,0,0,0,1,1,1,
      4,4,0,0,0,0,6,6,
    ],
    rack: [
      { id: 6, color: 3 },
      { id: 3, color: 7 },
      { id: 5, color: 2 },
    ],
    moves: 0,
    lines: 0,
    dry: 0,
    combo: 0,
    score: 0,
    hints: 0,
    undos: 0,
  };
}

const rows = Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => y * N + x));
const lines = [...rows, ...rows.map((_, x) => rows.map((row) => row[x]))];
export function fits(board, id, x, y) {
  const { w, h, offsets } = shapes[id];
  return (
    x >= 0 && y >= 0 && x + w <= N && y + h <= N && offsets.every((i) => !board[i + y * N + x])
  );
}
// Find both axes before removing a single cell. Intersections disappear once.
export function place(board, p, x, y) {
  if (!fits(board, p.id, x, y)) return null;
  const next = board.slice();
  const added = shapes[p.id].offsets.map((i) => i + y * N + x);
  for (const i of added) next[i] = p.color;
  const full = lines.filter((line) => line.every((i) => next[i]));
  const removed = [...new Set(full.flat())].map((i) => ({ i, color: next[i] }));
  for (const { i } of removed) next[i] = 0;
  return { board: next, added, removed, count: full.length };
}

function options(board, p) {
  const moves = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const result = place(board, p, x, y);
      if (!result) continue;
      let weight = result.count * 200 + result.added.length * 2;
      for (const i of result.added) {
        for (const d of [-8, 8, -1, 1]) {
          if ((d === -1 && i % 8 === 0) || (d === 1 && i % 8 === 7) || i + d < 0 || i + d >= 64)
            weight++;
          else if (board[i + d]) weight += 2;
        }
      }
      moves.push({ x, y, weight, result });
    }
  return moves;
}
export function suggest({ board, rack }) {
  let best;
  rack.forEach((p, slot) => {
    if (!p) return;
    for (const move of options(board, p))
      if (!best || move.weight > best.weight) best = { ...move, slot };
  });
  return best;
}

// Construct a playable hand by simulating three legal moves. Prefer pieces
// that also fit the original board, so children can choose where to start.
export function deal(game) {
  const { board, lines, dry } = game;
  const assist = dry >= 5 || board.filter(Boolean).length > 36;
  const limit = assist ? 10 : lines < 5 ? 10 : lines < 15 ? 14 : shapes.length;
  const rack = [];
  let next = board;
  for (let i = 0; i < 3; i++) {
    let best;
    const color = 1 + Math.floor(Math.random() * 7);
    for (let id = 0; id < limit; id++) {
      const p = { id, color };
      const moves = options(next, p);
      if (!moves.length) continue;
      const move = moves.reduce((a, b) => (a.weight >= b.weight ? a : b));
      const fitsNow = next === board || board.some((_, j) => fits(board, id, j % 8, j >> 3));
      let rank = Math.random() * 50 + (fitsNow ? 300 : 0);
      if (move.result.count) rank += assist || i === 0 ? 100 : 12;
      if (rack.some((other) => other.id === id)) rank -= 65;
      if (assist && shapes[id].offsets.length <= 2) rank += 20;
      if (!assist && id === 0) rank -= 22;
      if (!best || rank > best.rank) best = { p, move, rank };
    }
    next = best.move.result.board;
    rack.push(best.p);
  }
  return rack;
}
export function play(game, slot, x, y) {
  const p = game.rack[slot];
  if (!p) return;
  const result = place(game.board, p, x, y);
  if (!result) return;
  const { count, added, board } = result;
  const combo = count ? game.combo + 1 : 0;
  const bonus = count && !board.some(Boolean) ? 80 : 0;
  const points = added.length + count * 10 * (count + 1) + Math.max(0, combo - 1) * 10 + bonus;
  const next = {
    ...game,
    board,
    rack: game.rack.slice(),
    combo,
    score: game.score + points,
    moves: game.moves + 1,
    lines: game.lines + count,
    dry: count ? 0 : game.dry + 1,
  };
  next.rack[slot] = null;
  if (!next.rack.some(Boolean)) next.rack = deal(next);
  return { next, result, points };
}
