import * as T from '../candy-tail-3d/vendor/three.module.min.js';
import {
  group,
  mesh,
  ball,
  box,
  tube,
  bake,
  blossom,
  cream,
  wood,
  honey,
  teal,
  tau,
  sin,
  cos,
} from './toys.mjs';

// Leave the path between the grove and the river clear. Append these in save order.
export const patioPositions = [
  ['picnicTable', -13.5, 8.5],
  ['chair', -15.55, 8.1],
  ['chair', -11.45, 8.1],
  ['parasol', -16.75, 6.35],
  ['mat', -10.2, 10.7],
  ['swing', -18.65, 8.8],
];
export const patioIcons = { picnicTable: '🍽️', chair: '🪑', parasol: '⛱️', mat: '🧺', swing: '🛝' };
export const seats = { chair: 0.55, mat: 0.08, swing: 0.54 };
const berry = 0xff605b,
  peach = 0xffaca1,
  birch = 0xffd084,
  mint = 0x83e8cc;

function table(g) {
  for (const x of [-0.74, 0.74]) {
    for (const z of [-0.42, 0.42]) {
      tube(g, wood, x, 0.35, z, 0.106, 0.72, 0.085).rotation.z = 0.23 * x;
    }
    box(g, honey, x, 0.27, 0, 0.12, 0.15, 1.05);
  }
  box(g, honey, 0, 0.64, 0, 2.06, 0.18, 1.33, 0.09);
  box(g, birch, 0, 0.747, 0, 2.17, 0.135, 1.42, 0.067);
  // Striped table runner drapes over each edge.
  box(g, teal, 0, 0.802, 0, 0.79, 0.036, 1.47, 0.018);
  for (const s of [-1, 1]) {
    box(g, cream, 0.3 * s, 0.82, 0, 0.046, 0.009, 1.43, 0);
    box(g, teal, 0, 0.597, s * 0.711, 0.79, 0.44, 0.05, 0.024);
    const daisy = blossom(g, cream, 0, 0.59, s * 0.747, 0.155);
    daisy.rotation.set(0, s < 0 ? Math.PI : 0, 0);
    tube(g, cream, 0.71 * s, 0.837, 0, 0.284, 0.048, 0.233);
    tube(g, peach, 0.71 * s, 0.863, 0, 0.215, 0.012);
  }
}

function chair(g) {
  for (const s of [-1, 1]) {
    for (const z of [-0.38, 0.38])
      tube(g, honey, 0.43 * s, 0.21, z, 0.083, 0.42, 0.07).rotation.z = 0.12 * s;
    box(g, honey, s * 0.47, 0.8, -0.48, 0.135, 0.96, 0.14);
    ball(g, birch, s * 0.47, 1.26, -0.48, 0.095);
  }
  box(g, birch, 0, 0.373, 0, 1.24, 0.16, 1.14, 0.08);
  box(g, mint, 0, 0.487, 0.038, 1.16, 0.126, 1.01, 0.063);
  box(g, teal, 0, 1.026, -0.5, 1.28, 0.505, 0.215, 0.106);
  blossom(g, cream, 0, 1.065, -0.37, 0.197).rotation.x = 0;
}

function parasol(g) {
  tube(g, teal, 0, 0.105, 0, 0.275, 0.21, 0.44);
  tube(g, birch, 0, 1.28, 0, 0.061, 2.46);
  tube(g, honey, 0, 0.37, 0, 0.105, 0.36);
  // Individual fabric panels share a curved profile. A shallow underside stays
  // visible when the player stands beneath the umbrella in animal-eye view.
  const panel = new T.SphereGeometry(1, 4, 5, 0, tau / 10, 0, Math.PI / 2);
  for (let j = 0; j < 10; j++) {
    const color = j % 2 ? cream : berry;
    const a = (j * tau) / 10;
    const cloth = mesh(g, panel, color, 0, 2.02, 0);
    cloth.rotation.y = a;
    cloth.scale.set(1.38, 0.6, 1.38);
    const edge = group(g);
    edge.rotation.y = a + tau / 20;
    ball(edge, color, -1.293, 2.012, 0, 0.139, 0.195, 0.429);
  }
  ball(g, peach, 0, 2.02, 0, 1.336, 0.071, 1.336);
  ball(g, honey, 0, 2.644, 0, 0.114);
  bake(g);
  panel.dispose();
}

function blanket(g) {
  box(g, berry, 0, 0.047, 0, 2.44, 0.055, 2.04, 0.027);
  for (let x = -3; x <= 3; x++)
    for (let z = -2; z <= 2; z++) {
      const shade = x % 2 && z % 2 ? cream : x % 2 || z % 2 ? peach : berry;
      box(g, shade, x * 0.32, 0.074, z * 0.36, 0.32, 0.012, 0.36, 0);
    }
  for (const s of [-1, 1])
    for (let n = -5; n <= 5; n++)
      box(g, n % 2 ? cream : peach, s * 1.268, 0.045, n * 0.178, 0.174, 0.046, 0.08, 0.02);
}

const ropeLength = 2.14;
function swing(g) {
  for (const s of [-1, 1]) {
    for (const f of [-1, 1])
      tube(g, birch, s * 1.15, 1.32, f * 0.49, 0.099, 2.8, 0.122).rotation.x = -f * 0.35;
    ball(g, teal, s * 1.15, 2.6, 0, 0.195);
    blossom(g, cream, s * 1.15, 2.62, 0.175, 0.151).rotation.x = 0;
  }
  box(g, honey, 0, 2.6, 0, 2.88, 0.231, 0.244, 0.11);
  bake(g);
  const pivot = group(g, 0, 2.6, 0);
  for (const s of [-1, 1]) {
    tube(pivot, wood, 0.779 * s, -ropeLength / 2, 0, 0.038, ropeLength);
    ball(pivot, honey, 0.779 * s, -ropeLength - 0.082, 0, 0.085);
  }
  box(pivot, teal, 0, -ropeLength, 0, 1.77, 0.16, 0.93, 0.08);
  box(pivot, mint, 0, -ropeLength, 0.465, 1.415, 0.064, 0.022, 0.01);
  bake(pivot);
  g.userData.pivot = pivot;
}

export function buildPatio(g, kind) {
  switch (kind) {
    case 'picnicTable':
      table(g);
      break;
    case 'chair':
      chair(g);
      break;
    case 'mat':
      blanket(g);
      break;
    case 'parasol':
      parasol(g);
      return true;
    case 'swing':
      swing(g);
      return true;
    default:
      return false;
  }
  bake(g);
  return true;
}

const arc = (time) => 0.22 * sin(time * 2.72);
export function swingOffset(time) {
  const angle = arc(time);
  return { y: ropeLength * (1 - cos(angle)), z: -ropeLength * sin(angle) };
}

export function patioTick(i, time, occupied) {
  if (i.kind === 'swing')
    i.model.userData.pivot.rotation.x = occupied ? arc(time) : 0.026 * sin(time * 1.61);
}
