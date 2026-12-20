export const levels = {
  easy: { label: '轻松', count: 1, speed: 0, enemySpeed: 1.27, reload: 3.1, turn: 3.8 },
  normal: { label: '标准', count: 3, speed: 1, enemySpeed: 1.78, reload: 2.4, turn: 4.4 },
  hard: { label: '挑战', count: 5, speed: 2, enemySpeed: 2.24, reload: 1.8, turn: 5.2 },
};
export const speeds = [['慢速', 1], ['标准', 1.2], ['快速', 1.45], ['极速', 1.7]];
export const cellSize = 1.55;
export const tankRadius = .62;
export const wallHalf = cellSize * .46;
export const maxEnemies = 7;
export const startingLives = 5;
const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export function neighbors(index, cols, rows) {
  const col = index % cols;
  const row = Math.floor(index / cols);
  return directions.flatMap(([dx, dz]) => {
    const x = col + dx;
    const z = row + dz;
    return x >= 0 && x < cols && z >= 0 && z < rows ? [z * cols + x] : [];
  });
}

export function cellCenter(map, index) {
  return {
    x: (index % map.cols + .5) * cellSize - map.width / 2,
    z: (Math.floor(index / map.cols) + .5) * cellSize - map.depth / 2,
  };
}

export function indexAt(map, x, z) {
  const col = Math.floor((x + map.width / 2) / cellSize);
  const row = Math.floor((z + map.depth / 2) / cellSize);
  return row * map.cols + col;
}

export function distances(map, start) {
  const distance = new Int16Array(map.cols * map.rows).fill(-1);
  if (map.walls.has(start)) return distance;
  const queue = [start];
  distance[start] = 0;
  for (let i = 0; i < queue.length; i += 1) {
    const index = queue[i];
    for (const next of neighbors(index, map.cols, map.rows)) {
      if (distance[next] >= 0 || map.walls.has(next)) continue;
      distance[next] = distance[index] + 1;
      queue.push(next);
    }
  }
  return distance;
}

export function generateMap(portrait, random = Math.random) {
  const cols = portrait ? 11 : 17;
  const rows = portrait ? 15 : 11;
  const spawn = (rows - 2) * cols + (cols - 1) / 2;
  const map = { cols, rows, width: cols * cellSize, depth: rows * cellSize, spawn, walls: new Map() };
  const budget = Math.round(cols * rows * .23);
  for (let attempt = 0; attempt < 220 && map.walls.size < budget; attempt += 1) {
    const col = 1 + Math.floor(random() * (cols - 2));
    const row = 3 + Math.floor(random() * (rows - 6));
    const horizontal = random() < .58;
    const size = 1 + Math.floor(random() * 3);
    const added = [];
    for (let offset = 0; offset < size; offset += 1) {
      const x = col + (horizontal ? offset : 0);
      const z = row + (horizontal ? 0 : offset);
      const index = z * cols + x;
      if (x >= cols - 1 || z >= rows - 3 || map.walls.has(index) || map.walls.size >= budget) break;
      const barrier = random() < .27;
      map.walls.set(index, { ...cellCenter(map, index), barrier, hp: barrier ? Infinity : 2 });
      added.push(index);
    }
    if (!added.length) continue;
    const reachable = distances(map, spawn).reduce((total, value) => total + (value >= 0), 0);
    if (reachable !== cols * rows - map.walls.size) {
      for (const index of added) map.walls.delete(index);
    }
  }
  return map;
}

// Earliest contact along a segment with a wall's horizontal footprint.
export function wallContact(x, z, dx, dz, wall, margin = 0) {
  const half = wallHalf + margin;
  let near = 0;
  let far = 1;
  for (const [offset, delta] of [[x - wall.x, dx], [z - wall.z, dz]]) {
    if (Math.abs(delta) < 1e-8) {
      if (Math.abs(offset) > half) return Infinity;
      continue;
    }
    const start = (-half - offset) / delta;
    const end = (half - offset) / delta;
    near = Math.max(near, Math.min(start, end));
    far = Math.min(far, Math.max(start, end));
    if (near > far) return Infinity;
  }
  return near;
}

export function circleContact(x, z, dx, dz, target, radius) {
  const offsetX = x - target.x;
  const offsetZ = z - target.z;
  const c = offsetX ** 2 + offsetZ ** 2 - radius ** 2;
  if (c <= 0) return 0;
  const a = dx ** 2 + dz ** 2;
  const b = offsetX * dx + offsetZ * dz;
  const discriminant = b ** 2 - a * c;
  if (a === 0 || discriminant < 0 || b >= 0) return Infinity;
  const contact = (-b - Math.sqrt(discriminant)) / a;
  return contact <= 1 ? contact : Infinity;
}

export function moveTank(map, tank, tanks, dx, dz) {
  const permits = (x, z) => {
    if (Math.abs(x) > map.width / 2 - tankRadius || Math.abs(z) > map.depth / 2 - tankRadius) return false;
    for (const wall of map.walls.values()) {
      const nearX = Math.max(Math.abs(x - wall.x) - wallHalf, 0);
      const nearZ = Math.max(Math.abs(z - wall.z) - wallHalf, 0);
      if (nearX ** 2 + nearZ ** 2 < tankRadius ** 2) return false;
    }
    return !tanks.some(other => other !== tank && other.alive && (x - other.x) ** 2 + (z - other.z) ** 2 < (tankRadius * 2) ** 2);
  };
  const oldX = tank.x;
  const oldZ = tank.z;
  if (permits(tank.x + dx, tank.z)) tank.x += dx;
  if (permits(tank.x, tank.z + dz)) tank.z += dz;
  return Math.hypot(tank.x - oldX, tank.z - oldZ);
}

export function turnToward(angle, target, step) {
  const delta = Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
  return angle + Math.sign(delta) * Math.min(Math.abs(delta), step);
}
