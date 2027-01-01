// Walkable centres, including room for the hat and the swimming ring.
export const gap = 1.58;
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function world() {
  const walls = [],
    W = 207,
    H = 145,
    grid = new Uint8Array(W * H);
  const point = (i) => ({ x: (i % W) / 2 - 64, z: Math.floor(i / W) / 2 - 34 });
  block(-53, -17, 26.58, 36.58);
  block(0, 36.5, 76.58, 5.58);
  function block(x, z, width, depth) {
    walls.push({ x, z, w: width / 2 + 0.71, d: depth / 2 + 0.71 });
  }
  function outside(p) {
    return (
      p.x < -64 ||
      p.x > 39 ||
      p.z < -34 ||
      p.z > 38 ||
      (p.x < -39 && p.z < 2) ||
      (p.z > 33 && p.x > -39)
    );
  }
  function open(p, others = []) {
    if (outside(p)) return false;
    for (const b of walls)
      if (Math.abs(p.x - b.x) < b.w && Math.abs(p.z - b.z) < b.d) return false;
    return others.every((o) => distance(o, p) >= gap);
  }
  function bake() {
    for (let i = 0; i < grid.length; i++) grid[i] = +open(point(i));
  }
  function clear(a, b, others = []) {
    // Slab intersection on the whole segment prevents tunnelling on slow frames.
    const dx = b.x - a.x,
      dz = b.z - a.z;
    if (outside(b)) return false;
    for (const r of walls) {
      if (
        Math.max(a.x, b.x) <= r.x - r.w ||
        Math.min(a.x, b.x) >= r.x + r.w ||
        Math.max(a.z, b.z) <= r.z - r.d ||
        Math.min(a.z, b.z) >= r.z + r.d
      )
        continue;
      if (!dx || !dz) return false;
      const l = (r.x - r.w - a.x) / dx,
        h = (r.x + r.w - a.x) / dx,
        u = (r.z - r.d - a.z) / dz,
        v = (r.z + r.d - a.z) / dz;
      if (
        Math.max(0, Math.min(l, h), Math.min(u, v)) <
        Math.min(1, Math.max(l, h), Math.max(u, v))
      )
        return false;
    }
    for (const o of others) {
      const t = Math.max(
        0,
        Math.min(
          1,
          ((o.x - a.x) * dx + (o.z - a.z) * dz) / (dx * dx + dz * dz || 1),
        ),
      );
      if (Math.hypot(a.x + t * dx - o.x, a.z + t * dz - o.z) < gap)
        return false;
    }
    return true;
  }
  function nearest(dest, others = [], from = null) {
    if (open(dest, others) && (!from || clear(from, dest, others)))
      return { x: dest.x, z: dest.z };
    let best = Infinity,
      result;
    for (let i = 0; i < grid.length; i++)
      if (grid[i]) {
        let p = point(i),
          d = (p.x - dest.x) ** 2 + (p.z - dest.z) ** 2;
        if (
          d < best &&
          others.every((o) => distance(o, p) >= gap) &&
          (!from || clear(from, p, others))
        ) {
          best = d;
          result = p;
        }
      }
    return result;
  }
  function route(start, dest, others = []) {
    let end = nearest(dest, others);
    if (!end) return [];
    if (clear(start, end, others)) return [end];
    const queue = [],
      parent = new Int32Array(grid.length).fill(-1);
    let best = -1,
      score = Infinity;
    for (let i = 0; i < grid.length; i++)
      if (grid[i]) {
        let p = point(i);
        if (distance(start, p) < 0.86 && clear(start, p, others)) {
          queue.push(i);
          parent[i] = i;
        }
      }
    for (let k = 0; k < queue.length; k++) {
      let i = queue[k],
        p = point(i),
        d = distance(p, end);
      if (d < score) {
        best = i;
        score = d;
      }
      if (d < 0.8 && clear(p, end, others)) {
        best = i;
        break;
      }
      for (let j of [i + 1, i - 1, i + W, i - W]) {
        if (!grid[j] || parent[j] !== -1 || Math.abs((j % W) - (i % W)) > 1)
          continue;
        let q = point(j);
        if (!clear(p, q, others)) continue;
        queue.push(j);
        parent[j] = i;
      }
    }
    if (best < 0) return [];
    const path = clear(point(best), end, others) ? [end] : [];
    for (let i = best; ; i = parent[i]) {
      path.unshift(point(i));
      if (parent[i] === i) break;
    }
    let out = [],
      p = start;
    for (let i = 0; i < path.length; i++) {
      if (i + 1 < path.length && clear(p, path[i + 1], others)) continue;
      out.push((p = path[i]));
    }
    return out;
  }
  return { block, bake, nearest, open, route, clear };
}
