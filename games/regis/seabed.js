import * as T from "../candy-tail-3d/vendor/three.module.min.js";
import { createNoise2D } from "./vendor/simplex-noise.js";

import { cell, nearby } from "./ocean.mjs";
import { waterLevel } from "./submerged.js";
let seed = 7193;
const noise = createNoise2D(
  () => (seed = (seed * 16807) % 2147483647) / 2147483647,
);
const smooth = T.MathUtils.smoothstep;

// A shallow nursery at the entry joins the fringing reef of each island.
// The nearest-cell neighbourhood covers even the widest reef plus its slope.
export const shelfLength = 85;
const sampleSpacing = shelfLength / 3;
// Keep the whole transect clear of the island fringe at the 273 m mark.
export const transectYaw = 1.5;
const neighbourhoods = new Map();
export function profileDistance(x, z) {
  const i = Math.round(x / cell),
    j = Math.round(z / cell);
  const key = i + "," + j;
  let lands = neighbourhoods.get(key);
  if (!lands) {
    lands = nearby(x, z, 1);
    if (neighbourhoods.size >= 16)
      neighbourhoods.delete(neighbourhoods.keys().next().value);
    neighbourhoods.set(key, lands);
  }
  let distance = Math.sqrt(x * x + z * z);
  // The offshore profile rises again around islands. The 3x3 neighbourhood
  // includes all islands within 24 m of shore even at a cell boundary.
  for (const l of lands) {
    const dx = x - l.x,
      dz = z - l.z;
    distance = Math.min(
      distance,
      transectLength * smooth(Math.sqrt(dx * dx + dz * dz) - l.r, 6, 24),
    );
  }
  return distance;
}
// HMRG/SOEST, University of Hawaii at Manoa, via PacIOOS. Main Hawaiian
// Islands Multibeam Bathymetry Synthesis (50 m). Hanauma Bay transect:
// https://pae-paha.pacioos.hawaii.edu/thredds/dodsC/hmrg_bathytopo_50m_mhi
// -z[8542-i][8610+i], i=0..14, from (21.271,-157.695) southeast.
// Depth in metres. Map the first three intervals (~228 m) to 85 m
// and keep that same horizontal scale for all 14 intervals.
// Reuse the profile around island margins. For play only, not navigation.
const bay = [
  4.0, 4.68, 5.16, 6.54, 10.32, 13.92, 17.04, 19.56, 23.25, 26.24, 31.51, 33.97,
  34.81, 35.94, 35.9,
];
export const transectLength = (bay.length - 1) * sampleSpacing;
export function bayDepth(d) {
  const u = T.MathUtils.clamp(d / sampleSpacing, 0, bay.length - 1);
  const i = Math.min(Math.floor(u), bay.length - 2);
  return T.MathUtils.lerp(bay[i], bay[i + 1], u - i);
}
export function profileDepth(x, z) {
  return bayDepth(profileDistance(x, z));
}
export function offshore(x, z) {
  return smooth(profileDepth(x, z), 6.54, 21);
}
// Reef spurs separated by broad, meandering sand channels. The entrance
// follows the first channel. Offshore the banks break up into separate knolls.
export function relief(x, z) {
  const bend = 1.9 * noise(x * 0.039, z * 0.046) + 0.72 * Math.sin(z * 0.43);
  const ridge = Math.abs(Math.sin((x + bend) * 0.308));
  const shelf = smooth(ridge, 0.16, 0.95);
  const basin = noise(3.75 + x * 0.045, 7 + z * 0.051);
  const knoll = noise(12 + x * 0.129, z * 0.138);
  const ripples = 0.025 * Math.sin(3.4 * z + 0.87 * x + 2 * knoll);
  const d = profileDistance(x, z);
  const detail =
    1.11 * shelf + 0.69 * basin + (0.15 + 0.21 * shelf) * knoll + ripples;
  const bank = waterLevel - bayDepth(d);
  return bank + detail - 0.55;
}

// The central 48 m cover all visible and interactive objects. Shift in
// whole texture periods. Reuse the overlap and evaluate only new strips.
export function createSeabed() {
  const span = 56,
    n = span * 2 + 1,
    center = (n - 1) / 2;
  const bed = new T.PlaneGeometry(span, span, n - 1, n - 1).rotateX(
    -Math.PI / 2,
  );
  const pos = bed.attributes.position;
  // Stretch only the final invisible strip into a skirt beyond the optical
  // range so downward rays always hit water haze, even over a 36 m floor.
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getX(i)) === 28) pos.setX(i, pos.getX(i) * 5);
    if (Math.abs(pos.getZ(i)) === 28) pos.setZ(i, pos.getZ(i) * 5);
  }
  let ox = Infinity,
    oz = Infinity;
  const previous = new Float32Array(n * n);
  function move(x, z) {
    const ax = 8 * Math.round(x / 8),
      az = 8 * Math.round(z / 8);
    if (ax === ox && az === oz) return;
    const dx = 2 * (ax - ox),
      dz = 2 * (az - oz);
    for (let i = 0; i < pos.count; i++) previous[i] = pos.getY(i);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const u = i + dx,
          v = j + dz;
        pos.setY(
          j * n + i,
          u >= 0 && v >= 0 && u < n && v < n
            ? previous[v * n + u]
            : relief(ax + (i - center) * 0.5, az + (j - center) * 0.5),
        );
      }
    ox = ax;
    oz = az;
    pos.needsUpdate = true;
    bed.computeVertexNormals();
  }
  function height(x, z) {
    const gx = (x - ox) * 2 + center,
      gz = (z - oz) * 2 + center;
    const ix = Math.floor(gx),
      iz = Math.floor(gz);
    if (ix < 0 || iz < 0 || ix >= n - 1 || iz >= n - 1) return relief(x, z);
    const u = gx - ix,
      v = gz - iz,
      i = ix + iz * n;
    const b = pos.getY(i + 1),
      c = pos.getY(i + n);
    return u + v <= 1
      ? pos.getY(i) * (1 - u - v) + b * u + c * v
      : pos.getY(i + n + 1) * (u + v - 1) + b * (1 - v) + c * (1 - u);
  }
  return {
    bed,
    height,
    update(x, z, floor) {
      move(x, z);
      floor.position.set(ox - x, 0, oz - z);
    },
  };
}
