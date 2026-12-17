import { distance } from './puzzle.mjs';

function makeCircuit(size, random) {
  const links = Array.from({ length: size * size }, () => []);
  const connect = (a, b) => { links[a].push(b); links[b].push(a); };
  const disconnect = (a, b) => { links[a].splice(links[a].indexOf(b), 1); links[b].splice(links[b].indexOf(a), 1); };
  const side = Math.floor(size / 2);
  const seams = [];

  // Each 2×2 loop joins its neighbors across a seam. A spanning tree keeps every join between separate loops.
  for (let row = 0; row < side; row++) {
    for (let column = 0; column < side; column++) {
      const tile = row * side + column;
      const a = 2 * (row * size + column);
      connect(a, a + 1);
      connect(a + 1, a + size + 1);
      connect(a + size + 1, a + size);
      connect(a + size, a);
      if (column + 1 < side) seams.push({ tile, neighbor: tile + 1, left: [a + 1, a + size + 1], right: [a + 2, a + size + 2] });
      if (row + 1 < side) seams.push({ tile, neighbor: tile + side, left: [a + size, a + size + 1], right: [a + 2 * size, a + 2 * size + 1] });
    }
  }
  const group = Array.from({ length: side ** 2 }, (_, index) => index);
  while (seams.length) {
    const index = Math.floor(random() * seams.length);
    const { tile, neighbor, left: [a, b], right: [c, d] } = seams[index];
    seams[index] = seams.at(-1);
    seams.pop();
    const first = group[tile];
    const second = group[neighbor];
    if (first === second) continue;
    disconnect(a, b);
    disconnect(c, d);
    connect(a, c);
    connect(b, d);
    group.forEach((owner, index) => { if (owner === second) group[index] = first; });
  }
  if (size % 2) {
    // An orthogonal loop has even length. Extend around the odd border in pairs, leaving one corner free.
    for (let index = 0; index < size - 1; index += 2) {
      const bottom = (size - 2) * size + index;
      disconnect(bottom, bottom + 1);
      connect(bottom, bottom + size);
      connect(bottom + size, bottom + size + 1);
      connect(bottom + size + 1, bottom + 1);
      const right = index * size + size - 2;
      disconnect(right, right + size);
      connect(right, right + 1);
      connect(right + 1, right + size + 1);
      connect(right + size + 1, right + size);
    }
  }

  const cycle = [0];
  let previous = 0;
  let cell = links[0][random() < .5 ? 0 : 1];
  while (cell !== 0) {
    cycle.push(cell);
    const next = links[cell][0] === previous ? links[cell][1] : links[cell][0];
    previous = cell;
    cell = next;
  }
  const flipX = random() < .5;
  const flipY = random() < .5;
  const transpose = random() < .5;
  return cycle.map(cell => {
    const row = flipY ? size - 1 - Math.floor(cell / size) : Math.floor(cell / size);
    const column = flipX ? size - 1 - cell % size : cell % size;
    return transpose ? column * size + row : row * size + column;
  });
}

function chooseStarts(cycle, paths, size, spacing) {
  const all = (1 << paths.length) - 1;
  const count = new Uint8Array(all + 1);
  for (let mask = 1; mask <= all; mask++) count[mask] = count[mask >> 1] + (mask & 1);
  let best = Infinity;
  let starts;
  // Assign the evenly spaced starting positions by proximity to each color's solved route.
  for (let shift = 0; shift < Math.ceil(spacing); shift++) {
    const slots = paths.map((_, index) => Math.floor(index * spacing + shift) % cycle.length);
    const costs = slots.map(slot => paths.map(path => {
      const head = cycle[slot];
      const nearest = Math.min(...path.map(cell => distance(cell, head, size)));
      const end = Math.min(distance(path[0], head, size), distance(path.at(-1), head, size));
      const follows = path.includes(cycle[(slot + cycle.length - 1) % cycle.length]);
      return nearest * 5 + end * .7 - Number(follows) * .4;
    }));
    const totals = new Float64Array(all + 1).fill(Infinity);
    totals[0] = 0;
    const choice = new Uint8Array(all + 1);
    for (let mask = 0; mask < all; mask++) {
      for (let color = 0; color < paths.length; color++) {
        const bit = 1 << color;
        if (mask & bit) continue;
        const next = mask | bit;
        const cost = totals[mask] + costs[count[mask]][color];
        if (cost < totals[next]) {
          totals[next] = cost;
          choice[next] = color;
        }
      }
    }
    if (totals[all] >= best) continue;
    best = totals[all];
    starts = Array(paths.length);
    for (let mask = all; mask;) {
      const color = choice[mask];
      starts[color] = slots[count[mask] - 1];
      mask ^= 1 << color;
    }
  }
  return starts;
}

export function planSnakeSwim(paths, size, random = Math.random) {
  const cycle = makeCircuit(size, random);
  const spacing = cycle.length / paths.length;
  const starts = chooseStarts(cycle, paths, size, spacing);
  // All heads advance the same number of cells. Keep at least 1.55 cells between a tail and the next head.
  const lengths = paths.map(path => Math.min(3.25, Math.floor(spacing) - 1.55, Math.max(1.45, (path.length - 1) * .56)));
  return { cycle, starts, lengths };
}
