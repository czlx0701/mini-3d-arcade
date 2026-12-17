import { rateRoutes } from './difficulty.mjs';

export const MIN_SIZE = 5;
export const MAX_SIZE = 8;
export const DIFFICULTIES = ['easy', 'normal', 'hard'];
const ratingBands = {
  5: [0, 1.7, 5.1, Infinity],
  6: [0, 4, 10, Infinity],
  7: [0, 7, 17, Infinity],
  8: [0, 10, 24, Infinity],
};

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function distance(a, b, size) {
  return Math.abs(a % size - b % size) + Math.abs(Math.floor(a / size) - Math.floor(b / size));
}

export function puzzleSignature(pairs) {
  return pairs.map(([a, b]) => a < b ? `${a}-${b}` : `${b}-${a}`).sort().join('/');
}

function initialWalk(size) {
  return Array.from({ length: size * size }, (_, index) => {
    const row = Math.floor(index / size);
    const column = index % size;
    return row * size + (row % 2 ? size - 1 - column : column);
  });
}

function gridNeighbors(size) {
  return Array.from({ length: size * size }, (_, cell) => {
    const result = [];
    if (cell % size > 0) result.push(cell - 1);
    if (cell % size < size - 1) result.push(cell + 1);
    if (cell >= size) result.push(cell - size);
    if (cell < size * (size - 1)) result.push(cell + size);
    return result;
  });
}

function mixWalk(walk, neighbors, random, steps) {
  for (let step = 0; step < steps; step++) {
    const fromStart = random() < 0.5;
    const end = fromStart ? walk[0] : walk.at(-1);
    const adjacent = neighbors[end];
    const join = walk.indexOf(adjacent[Math.floor(random() * adjacent.length)]);
    // Joining an endpoint to an interior neighbor reverses one section of the walk.
    // Each cell still occurs exactly once, and the new bridge joins adjacent cells.
    if (fromStart && join > 1) walk = walk.slice(0, join).reverse().concat(walk.slice(join));
    if (!fromStart && join < walk.length - 2) {
      walk = walk.slice(0, join + 1).concat(walk.slice(join + 1).reverse());
    }
  }
  return walk;
}

function splitWalk(walk, size, count, random) {
  const average = walk.length / count;
  const minimum = 3;
  const maxLength = Math.ceil(average * 1.8);
  const lengths = Array(count).fill(minimum);
  for (let left = walk.length - minimum * count; left > 0; left--) {
    const available = lengths.map((length, index) => length < maxLength ? index : -1).filter(index => index >= 0);
    lengths[available[Math.floor(random() * available.length)]]++;
  }
  // Trading length between neighbors gives both short routes and winding ones.
  for (let attempt = 0; attempt < count * 2; attempt++) {
    const from = Math.floor(random() * count);
    const to = (from + 1) % count;
    if (lengths[from] > minimum && lengths[to] < maxLength) {
      lengths[from]--;
      lengths[to]++;
    }
  }
  let position = 0;
  return lengths.map(length => {
    const path = walk.slice(position, position + length);
    position += length;
    return path;
  });
}

function scorePaths(paths, size, random) {
  let score = random() * 4;
  const endpoints = paths.map(path => [path[0], path.at(-1)]);
  for (const [index, path] of paths.entries()) {
    const pair = endpoints[index];
    const separation = distance(...pair, size);
    score += separation === 1 ? -12 : Math.min(separation, 5) * 0.6;
    let turns = 0;
    for (let i = 2; i < path.length; i++) {
      if (path[i] - path[i - 1] !== path[i - 1] - path[i - 2]) turns++;
    }
    score += Math.min(turns, 5) * 0.65;
    if (turns === 0 && path.length > 3) score -= 3;
    if (path.length / (separation + 1) > 1.6) score += 1.5;
  }
  const corners = [0, size - 1, size * (size - 1), size * size - 1];
  score += corners.filter(corner => endpoints.some(pair => pair.includes(corner))).length * 0.55;
  return score;
}

function isManhattanShortest(path, size) {
  return distance(path[0], path.at(-1), size) + 1 === path.length;
}

function forcesFullCoverage(paths, size, neighbors) {
  const endpoints = new Uint8Array(neighbors.length);
  for (const path of paths) {
    endpoints[path[0]] = endpoints[path.at(-1)] = 1;
  }
  const lengths = new Uint8Array(neighbors.length);
  const queue = new Uint8Array(neighbors.length);
  // Every route needs at least its shortest path through cells that are not other colors' endpoints.
  // If those lower bounds already add up to the whole board, no disjoint pairing can leave a gap.
  for (const path of paths) {
    if (isManhattanShortest(path, size)) continue;
    const start = path[0];
    const end = path.at(-1);
    lengths.fill(0);
    lengths[start] = 1;
    queue[0] = start;
    let pending = 1;
    for (let head = 0; head < pending; head++) {
      const length = lengths[queue[head]] + 1;
      if (length >= path.length) break;
      for (const cell of neighbors[queue[head]]) {
        if (cell === end) return false;
        if (endpoints[cell] || lengths[cell]) continue;
        lengths[cell] = length;
        queue[pending++] = cell;
      }
    }
  }
  return true;
}

function shortestPartitions(size, neighbors, random) {
  const vertical = random() < .5;
  const paths = Array.from({ length: size }, (_, lane) => (
    Array.from({ length: size }, (_, step) => vertical ? step * size + lane : lane * size + step)
  ));
  const starting = paths.slice();
  const snapshots = [];
  let edits = 0;
  // Combine neighboring routes and move the cut while keeping both new routes shortest.
  // This preserves a full disjoint solution even when randomized walks fail the certificate.
  for (let change = 0; change < size * 36; change++) {
    const index = Math.floor(random() * size);
    const first = random() < .5 ? paths[index] : paths[index].slice().reverse();
    const adjacent = neighbors[first.at(-1)];
    const matches = paths.flatMap((path, other) => {
      if (other === index) return [];
      if (adjacent.includes(path[0])) return [{ path, other }];
      if (adjacent.includes(path.at(-1))) return [{ path: path.slice().reverse(), other }];
      return [];
    });
    if (!matches.length) continue;
    const { path, other } = matches[Math.floor(random() * matches.length)];
    const joint = first.concat(path);
    const cuts = [];
    for (let cut = 3; cut <= joint.length - 3; cut++) {
      if (cut === first.length) continue;
      if (distance(joint[0], joint[cut - 1], size) + 1 !== cut) continue;
      if (distance(joint[cut], joint.at(-1), size) + 1 !== joint.length - cut) continue;
      cuts.push(cut);
    }
    if (!cuts.length) continue;
    const cut = cuts[Math.floor(random() * cuts.length)];
    paths[index] = joint.slice(0, cut);
    paths[other] = joint.slice(cut);
    edits++;
    if (edits === 2 || edits === 5 || edits % 9 === 0) snapshots.push(paths.slice());
  }
  return snapshots.length ? snapshots : [starting, paths.slice()];
}

function rankedLayouts(size, neighbors, random) {
  const count = size === 5 ? 5 : size - 1;
  let walk = initialWalk(size);
  const winding = [];
  for (let sample = 0; sample < 16; sample++) {
    walk = mixWalk(walk, neighbors, random, walk.length * (sample === 0 ? 14 : 3));
    for (let split = 0; split < 12; split++) {
      const paths = splitWalk(walk, size, count, random);
      if (forcesFullCoverage(paths, size, neighbors)) winding.push({ paths, character: scorePaths(paths, size, random) });
    }
  }
  const candidates = Array.from({ length: 4 }, () => shortestPartitions(size, neighbors, random)).flat();
  winding.sort((a, b) => b.character - a.character);
  candidates.push(...winding.slice(0, 12).map(entry => entry.paths));
  const unique = new Map();
  for (const paths of candidates) {
    const signature = puzzleSignature(paths.map(path => [path[0], path.at(-1)]));
    if (!unique.has(signature)) unique.set(signature, paths);
  }
  return [...unique.values()].map(paths => ({ paths, rating: rateRoutes(paths, neighbors) })).sort((a, b) => a.rating - b.rating);
}

export function makePuzzle(size, seed, difficulty = 'normal') {
  if (!Number.isInteger(size) || size < MIN_SIZE || size > MAX_SIZE) throw new RangeError('Invalid board size');
  const tier = DIFFICULTIES.indexOf(difficulty);
  if (tier < 0) throw new RangeError('Invalid difficulty');
  const random = rng(seed);
  const neighbors = gridNeighbors(size);
  const [minimum, maximum] = ratingBands[size].slice(tier, tier + 2);
  const fits = entry => entry.rating >= minimum && entry.rating < maximum;
  let choices = [];
  for (let attempt = 0; attempt < 3 && !choices.length; attempt++) {
    choices = rankedLayouts(size, neighbors, random).filter(fits);
  }
  // The seed-zero pool supplies certified layouts in all twelve size/difficulty combinations.
  if (!choices.length) choices = rankedLayouts(size, neighbors, rng(0)).filter(fits);
  const percentile = .25 + .5 * random();
  const solution = choices[Math.round(percentile * (choices.length - 1))].paths.slice();
  for (let index = solution.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [solution[index], solution[other]] = [solution[other], solution[index]];
  }
  return { size, seed, difficulty, pairs: solution.map(path => [path[0], path.at(-1)]), solution };
}

export class PuzzlePlay {
  constructor(puzzle) {
    this.puzzle = puzzle;
    this.ends = new Int8Array(puzzle.size ** 2).fill(-1);
    puzzle.pairs.forEach((pair, color) => pair.forEach(cell => { this.ends[cell] = color; }));
    this.clear();
  }

  clear() {
    this.paths = this.puzzle.pairs.map(() => []);
    this.owners = new Int8Array(this.ends.length).fill(-1);
    this.active = -1;
    this.previous = [];
    this.won = false;
  }

  joined(color) {
    const path = this.paths[color];
    return path.length > 1 && this.ends[path.at(-1)] === color;
  }

  trim(color, length) {
    const path = this.paths[color];
    for (let index = length; index < path.length; index++) this.owners[path[index]] = -1;
    path.length = length;
  }

  begin(cell) {
    if (this.won || cell < 0 || cell >= this.ends.length) return -1;
    const endpoint = this.ends[cell];
    const color = endpoint >= 0 ? endpoint : this.owners[cell];
    if (color < 0) return -1;
    const path = this.paths[color];
    this.previous = path.slice();
    if (endpoint >= 0) {
      this.trim(color, 0);
      path.push(cell);
      this.owners[cell] = color;
    } else {
      this.trim(color, path.indexOf(cell) + 1);
    }
    this.active = color;
    return color;
  }

  move(cell) {
    const color = this.active;
    if (color < 0 || cell < 0 || cell >= this.ends.length) return -1;
    const path = this.paths[color];
    const last = path.at(-1);
    if (cell === last) return -1;
    const previous = this.owners[cell] === color ? path.indexOf(cell) : -1;
    if (previous >= 0) {
      if (distance(cell, last, this.puzzle.size) !== 1) return -1;
      this.trim(color, previous + 1);
      this.won = false;
      return color;
    }
    if (this.joined(color) || distance(cell, last, this.puzzle.size) !== 1) return -1;
    if (this.owners[cell] >= 0 || (this.ends[cell] >= 0 && this.ends[cell] !== color)) return -1;
    path.push(cell);
    this.owners[cell] = color;
    this.won = this.paths.every((_, index) => this.joined(index)) && this.owners.every(owner => owner >= 0);
    return color;
  }

  end(restore = false) {
    const color = this.active;
    this.active = -1;
    if (color < 0) return -1;
    if (restore || !this.joined(color)) {
      this.trim(color, 0);
      if (restore) {
        this.paths[color] = this.previous;
        this.previous.forEach(cell => { this.owners[cell] = color; });
      }
      this.won = this.paths.every((_, index) => this.joined(index)) && this.owners.every(owner => owner >= 0);
      this.previous = [];
      return color;
    }
    this.previous = [];
    return -1;
  }

  reopen() {
    this.won = false;
  }
}
