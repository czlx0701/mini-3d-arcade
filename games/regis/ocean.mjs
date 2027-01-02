import { createNoise2D } from "./vendor/simplex-noise.js";

let seed = 41072;
const noise = createNoise2D(
  () => (seed = (seed * 16807) % 2147483647) / 2147483647,
);

// Positions stay in JS doubles. Renderers only receive local offsets.
import SimpleTiledModel from "./vendor/wavefunctioncollapse.js";
export const cell = 32;
const size = 12,
  cache = new Map();
const tiles = ["deep", "shoal", "reef", "island"].map((name, i) => ({
  name,
  weight: [4, 3, 4, 3][i],
  symmetry: "X",
  bitmap: [i, 0, 0, 255],
}));
const neighbors = [
  "deep deep",
  "deep shoal",
  "shoal shoal",
  "shoal reef",
  "reef reef",
  "reef island",
].map((pair) => {
  const [left, right] = pair.split(" ");
  return { left, right };
});
// Persist solved terrain only, never scene objects or player data. The
// version also identifies the deterministic island and coral generators.
const prefix = "regis:terrain:v2:";
function remember(key, data, save = true) {
  if (cache.size >= 32) cache.delete(cache.keys().next().value);
  cache.set(key, data);
  if (save)
    try {
      globalThis.localStorage?.setItem(prefix + key, data.join(""));
    } catch {
      // Private mode or full quota: the same world seed still reconstructs it.
    }
  return data;
}
// Each border has only shoal and reef, mutually compatible across seams.
// The same cell therefore solves identically, even when approached in reverse.
function solve(a, b) {
  const key = a + "," + b;
  if (cache.has(key)) return cache.get(key);
  try {
    const saved = globalThis.localStorage?.getItem(prefix + key);
    if (saved?.length === size * size && /^[0-3]+$/.test(saved))
      return remember(key, Uint8Array.from(saved, Number), false);
  } catch {}
  let state =
    (Math.imul(a, 1597334677) ^ Math.imul(b, 3812015801) ^ 9034523) >>> 0;
  const next = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let attempt = 0; attempt < 12; attempt++) {
    const model = new SimpleTiledModel(
      { tilesize: 1, tiles, neighbors },
      null,
      size,
      size,
      false,
    );
    model.initialize();
    model.clear();
    for (let i = 0; i < size * size; i++) {
      const x = i % size,
        z = Math.floor(i / size);
      const edge = x === 0 || z === 0 || x === size - 1 || z === size - 1;
      const home = a === 0 && b === 0 && x === size / 2;
      const fixed = home && (z === size / 2 + 1 || z === size / 2 - 2);
      for (let k = 0; k < 4; k++) {
        if (
          fixed
            ? k !== 3
            : x === 2 && z === 9
              ? k !== 0
              : edge && (k === 0 || k === 3)
        )
          model.ban(i, k);
      }
    }
    model.propagate();
    if (model.iterate(0, next)) {
      const solved = Uint8Array.from(model.observed);
      return remember(key, solved);
    }
  }
  // A contradiction must never terminate an ongoing voyage. A continuous
  // reef is compatible with both permitted boundary types.
  const fallback = new Uint8Array(size * size).fill(2);
  if (!a && !b) {
    fallback[7 * size + 6] = 3;
    fallback[4 * size + 6] = 3;
  }
  return remember(key, fallback);
}
export function biome(i, j) {
  const x = i + size / 2,
    z = j + size / 2,
    a = Math.floor(x / size),
    b = Math.floor(z / size);
  return solve(a, b)[x - a * size + (z - b * size) * size];
}
export function island(i, j) {
  if (biome(i, j) !== 3) return null;
  if (i === 0 && j === 1) return { x: 0, z: 32, r: 14, home: true, kind: 0 };
  const n = noise(i * 0.58 + 12.3, j * 0.58 + 1.9);

  return {
    x: i * cell + 2 * noise(j + 0.4, i * 2.4),
    z: j * cell + 2 * noise(i - 0.6, j * 1.3),
    r: 13.4 + 3.2 * n,
    phase: noise(i + 0.18, j - 0.32) * Math.PI,
    ridges: 3 + Math.floor(1.99 * (1 + noise(j + 0.81, i - 0.51))),
    aspect: 0.84 + 0.14 * noise(j + 0.72, i - 3.51),
    elevation: 0.85 + 0.35 * noise(j - 0.39, i + 0.67),
    kind:
      i === 0 && j === -2
        ? 0
        : Math.min(2, Math.floor(1.5 + noise(i + 0.7, j - 8.2) * 1.5)),
  };
}
export function nearby(x, z, radius = 5) {
  const items = [];
  const a = Math.round(x / cell),
    b = Math.round(z / cell);
  for (let i = a - radius; i <= a + radius; i++)
    for (let j = b - radius; j <= b + radius; j++) {
      const land = island(i, j);
      if (land) items.push(land);
    }
  return items;
}
export function createVoyage() {
  const p = { x: 0, z: 0, lands: [] };
  let a, b;
  function reset(x = 0, z = 0) {
    p.x = x;
    p.z = z;
    a = Math.round(x / cell);
    b = Math.round(z / cell);
    p.lands = nearby(x, z);
  }
  function move(dx, dz) {
    let x = p.x + dx,
      z = p.z + dz;
    for (const land of p.lands) {
      const u = x - land.x,
        v = z - land.z;
      const d = Math.hypot(u, v),
        limit = land.r + 2.5;
      if (d >= limit) continue;
      x = land.x + limit * (d ? u / d : 1);
      z = land.z + limit * (d ? v / d : 0);
    }
    if (Math.round(x / cell) !== a || Math.round(z / cell) !== b) reset(x, z);
    else {
      p.x = x;
      p.z = z;
    }
  }
  reset();
  return { p, reset, move };
}

// Stable coral addresses and colours, independent of travel direction.
export function reefPatch(i, j) {
  const n = noise(i * 0.28, j * 0.28);
  const type = biome(Math.round((i * 5) / cell), Math.round((j * 5) / cell));
  return [
    i * 5 + noise(i + 4.7, j + 0.31) * 1.32,
    j * 5 + noise(j - 0.73, i + 3.4) * 1.32,
    [0.27, 0.59, 0.88, 0.94][type] + n * 0.19,
    noise(i * 3.5, j + 1.27) * Math.PI,
  ];
}
