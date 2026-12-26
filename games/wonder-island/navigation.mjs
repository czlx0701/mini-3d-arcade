// Obstacles include the moving object's radius. Sweep the whole step, including
// diagonals. Allow escape from an overlap in an old save or after dismounting.
export function clear(a, b, blocks) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    len = dx * dx + dz * dz;
  for (const o of blocks) {
    const x = o.x - a.x,
      z = o.z - a.z;
    if (Math.abs(x) > Math.abs(dx) + o.r || Math.abs(z) > Math.abs(dz) + o.r) continue;
    const dot = x * dx + z * dz;
    if (len && dot <= 0) continue;
    const t = len ? Math.min(1, dot / len) : 0;
    if ((x - dx * t) ** 2 + (z - dz * t) ** 2 < o.r ** 2) return false;
  }
  return true;
}

// Bound work for taps inside scenery. Return the closest reachable point
// when the target is occupied, then remove unnecessary grid turns.
export function route(start, end, blocks, X, Z) {
  const direct = (p, q) => clear(p, q, blocks);
  if (direct(start, end)) return [end];
  // Stop on the near side of an occupied target, avoiding a long search
  // for a gap at the exact centre of a solid object.
  if (!direct(end, end) && direct(start, start)) {
    let high = end,
      low = start;
    for (let i = 0; i < 12; i++) {
      const mid = { x: (low.x + high.x) / 2, z: (low.z + high.z) / 2 };
      if (direct(mid, mid)) low = mid;
      else high = mid;
    }
    end = low;
    if (direct(start, end)) return [end];
  }
  const size = 0.42,
    open = [],
    cost = new Map();
  let best;
  function visit(i, j, g, parent) {
    const x = start.x + i * size,
      z = start.z + j * size,
      key = i * 1024 + j;
    if (Math.abs(x) > X || Math.abs(z) > Z || cost.get(key) <= g) return;
    const h = Math.hypot(end.x - x, end.z - z);
    const node = { x, z, i, j, g, h, f: g + h, parent, key };
    if (parent && !direct(parent, node)) return;
    cost.set(key, g);
    open.push(node);
    if (!best || h < best.h) best = node;
  }
  visit(0, 0, 0, null);
  while (open.length && cost.size < 1800) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[k].f) k = i;
    const p = open[k];
    open[k] = open.at(-1);
    open.pop();
    if (cost.get(p.key) < p.g) continue;
    if (direct(p, end)) {
      best = { ...end, parent: p };
      break;
    }
    if (p.h < size) break;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        if (i || j) visit(p.i + i, p.j + j, p.g + size * Math.hypot(i, j), p);
  }
  const path = [];
  while (best?.parent) {
    path.push({ x: best.x, z: best.z });
    let prev = best.parent;
    while (prev.parent && direct(prev.parent, best)) prev = prev.parent;
    best = prev;
  }
  return path.reverse();
}
