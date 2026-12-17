export const LEVELS = [
  { capacity: 3, stacks: [[0,1,0], [2,0,1], [1,2,2], [], []] },
  { capacity: 4, stacks: [[0,2,1,0], [1,0,2,2], [2,1,0,1], [], []] },
  { capacity: 4, stacks: [[0,1,3,2], [1,2,0,3], [2,3,1,0], [3,0,2,1], [], []] },
  { capacity: 4, stacks: [[2,0,3,1], [3,1,0,2], [1,3,2,0], [0,2,1,3], [], []] },
  { capacity: 4, stacks: [[0,1,2,0], [1,2,0,1], [2,0,1,2], [3,4,3,4], [4,3,4,3], [], []] },
  { capacity: 4, stacks: [[0,1,3,2], [1,2,0,3], [2,3,1,0], [3,0,2,1], [4,5,4,5], [5,4,5,4], [], []] },
  { capacity: 4, stacks: [[0,1,3,2], [1,2,0,3], [2,3,1,0], [3,0,2,1], [4,5,6,4], [5,6,4,5], [6,4,5,6], [], []] }
];

export const isComplete = (stack, capacity) =>
  stack.length === capacity && stack.every(kind => kind === stack[0]);

export const isWon = stacks => stacks.every(stack => !stack.length);

export function legalMove(stacks, source, target, capacity) {
  const from = stacks[source];
  const to = stacks[target];
  if (source === target || !from.length || isComplete(from, capacity) || to.length === capacity) return 0;
  const kind = from.at(-1);
  if (to.length && to.at(-1) !== kind) return 0;
  let count = 0;
  while (from[from.length - 1 - count] === kind && to.length + count < capacity) count++;
  return count;
}

export function applyMove(stacks, from, to, count, capacity) {
  const next = stacks.map(stack => [...stack]);
  next[to].push(...next[from].splice(-count));
  const complete = isComplete(next[to],capacity);
  if (complete) next[to] = [];
  return { stacks:next, complete };
}

export function findHint(stacks, capacity) {
  const keyOf = state => state.map(stack => stack.join('')).sort().join('|');
  const frontier = new Map();
  const seen = new Set([keyOf(stacks)]);
  function add(entry) {
    const groups = entry.stacks.reduce((sum,stack) =>
      sum+stack.filter((kind,i) => kind !== stack[i-1]).length,0);
    const score = groups*4 + entry.steps;
    if (!frontier.has(score)) frontier.set(score,[]);
    frontier.get(score).push(entry);
  }
  add({ stacks, first:null, steps:0 });
  for (let expanded = 0; frontier.size; expanded++) {
    if (expanded >= 12000) return undefined;
    const score = Math.min(...frontier.keys());
    const entries = frontier.get(score);
    const current = entries.pop();
    if (!entries.length) frontier.delete(score);
    if (isWon(current.stacks)) return current.first;
    for (let from = 0; from < stacks.length; from++) {
      for (let to = 0; to < stacks.length; to++) {
        const count = legalMove(current.stacks,from,to,capacity);
        if (!count) continue;
        const next = applyMove(current.stacks,from,to,count,capacity).stacks;
        const key = keyOf(next);
        if (seen.has(key)) continue;
        seen.add(key);
        add({ stacks:next, first:current.first || { from,to }, steps:current.steps+1 });
      }
    }
  }
  return null;
}

function shuffled(values) {
  const result = [...values];
  for (let i=result.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [result[i],result[j]] = [result[j],result[i]];
  }
  return result;
}

export const boardKey = stacks => stacks.map(stack => stack.join('')).join('|');

export function freshBoard(level, previous) {
  const {stacks,capacity} = level;
  const colors = shuffled(new Set(stacks.flat()));
  const original = shuffled(stacks.map(stack => stack.map(kind => colors[kind])));
  const mixedSlots = original.flatMap((stack,row) => stack.map((_,col) => [row,col]));
  for (let tries=0;tries<8;tries++) {
    const board = original.map(stack => [...stack]);
    const [[r,a],[s,b]] = shuffled(mixedSlots);
    if (r === s || board[r][a] === board[s][b]) continue;
    [board[r][a],board[s][b]] = [board[s][b],board[r][a]];
    if (board.some(stack => isComplete(stack,capacity)) || boardKey(board) === previous) continue;
    if (findHint(board,capacity)) return board;
  }
  // Relabeling and moving entire perches preserves an already verified solution.
  if (boardKey(original) === previous) {
    const first = original.findIndex(stack => stack.length);
    const empty = original.findIndex(stack => !stack.length);
    [original[first],original[empty]] = [original[empty],original[first]];
  }
  return original;
}
