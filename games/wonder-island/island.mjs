import * as T from '../candy-tail-3d/vendor/three.module.min.js';
import {
  group,
  ball,
  box,
  mesh,
  tube,
  ring,
  blossom,
  bake,
  wood,
  honey,
  cream,
  leaf,
  coral,
  teal,
  ink,
  sin,
  cos,
  PI,
  tau,
} from './toys.mjs';

export const edgeX = 23.73,
  edgeZ = 14.3;
export const river = (z) => -0.35 + 0.51 * cos(0.91 * z);
export const garden = [
  [3.15, 3.42],
  [4.63, 3.42],
  [6.1, 3.42],
];
export const trees = [
  [-5.83, -3.3],
  [-3.12, -3.93],
];
export function buildIsland(scene) {
  let seed = 92;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fixed = group(scene),
    surf = group(scene),
    bushes = [],
    flowers = [],
    crowns = [],
    ripples = [],
    fish = [],
    clouds = [];
  const sea = mesh(scene, new T.PlaneGeometry(110, 110), 0x55d6df, 0, -1, 0);
  sea.rotation.x = -PI / 2;
  sea.castShadow = false;
  // A narrow rim of shallows follows the sand.
  box(surf, 0x8ce8dc, 0, -1.39, 0, 2 * edgeX + 1.86, 0.86, 2 * edgeZ + 2.04, 0.42);
  box(surf, 0xd1ffeb, 0, -1.38, 0, 2 * edgeX + 1.2, 0.94, 2 * edgeZ + 1.4, 0.46);
  box(surf, 0xf6b65d, 0, -0.89, 0, 2 * edgeX + 0.52, 0.94, 2 * edgeZ + 0.74, 0.45);
  box(surf, 0xffdb85, 0, -0.68, 0, 2 * edgeX + 0.43, 0.51, 2 * edgeZ + 0.61, 0.22);
  box(surf, 0x2cbfe3, -0.4, -0.41, 0, 4.4, 0.31, 2 * edgeZ + 0.25, 0.15);
  for (const z of [-edgeZ - 0.27, edgeZ + 0.27]) {
    box(surf, 0x2cbfe3, river(z), -0.41, z - Math.sign(z) * 0.18, 2.32, 0.31, 0.62, 0.13);
    for (let i = -5; i <= 5; i++) {
      const x = river(z) + 0.22 * i;
      box(surf, i % 3 ? 0x33c6eb : 0x7debfa, x, -0.71, z + Math.sign(z) * 0.14, 0.27, 0.91, 0.28, 0.11);
      ball(surf, 0xddfff8, x, -0.91, z + Math.sign(z) * 0.37, 0.27, random() * 0.16 + 0.13, 0.25);
    }
  }
  const glint = new T.CircleGeometry(1, 8).rotateX(-PI / 2);
  for (let i = 0; i < 380; i++) {
    const x = 70 * (random() - 0.5),
      z = 68 * (random() - 0.5);
    if (Math.abs(x) < edgeX && Math.abs(z) < edgeZ) continue;
    mesh(surf, glint, i % 3 ? 0x8ae7ec : 0xb0ffff, x, -0.985, z).scale.set(
      0.18 + random() * 0.33,
      1,
      0.039,
    );
  }
  bake(surf).castShadow = false;
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    for (const [color, bevel, y] of [
      [0x83bf40, 0.17, -0.16],
      [0xabe44e, 0.13, -0.13],
    ]) {
      const shape = new T.Shape();
      const x = side * edgeX,
        inset = side * (edgeX - 1.18);
      shape.moveTo(river(edgeZ) + side * 1.26, -edgeZ);
      shape.lineTo(inset, -edgeZ);
      shape.quadraticCurveTo(x, -edgeZ, x, 1.18 - edgeZ);
      shape.lineTo(x, edgeZ - 1.18);
      shape.quadraticCurveTo(x, edgeZ, inset, edgeZ);
      for (let k = 0; k <= 112; k++) {
        const z = -edgeZ + (2 * edgeZ * k) / 112;
        shape.lineTo(river(z) + side * 1.26, -z);
      }
      const geo = new T.ExtrudeGeometry(shape, {
        depth: 0.22,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 3,
      });
      mesh(fixed, geo, color, 0, y - 0.22, 0).rotation.x = -PI / 2;
    }
  }
  for (let i = 0; i < 30; i++) {
    const b = ball(
      scene,
      i % 3 ? 0x98fafa : 0xd3ffff,
      0,
      -0.242,
      0,
      0.035,
      0.018,
      0.12 + 0.25 * random(),
    );
    b.castShadow = false;
    ripples.push({ b, side: random() * 1.92 - 0.96, phase: random() * 2 * edgeZ });
  }
  for (let i = 0; i < 4; i++) {
    const f = group(scene);
    const c = i % 2 ? 0xfe8028 : 0xffc836;
    ball(f, c, 0, 0, 0, 0.137, 0.09, 0.26);
    for (const s of [-1, 1]) ball(f, c, 0.068 * s, 0, 0.28, 0.055, 0.042, 0.13).rotation.y = s * 0.7;
    ball(f, cream, 0, 0, -0.05, 0.145, 0.092, 0.054);
    bake(f).castShadow = false;
    fish.push(f);
  }
  for (let i = 0; i < 190; i++) {
    const x = (random() - 0.5) * edgeX * 2,
      z = (random() - 0.5) * edgeZ * 2;
    if (Math.abs(x - river(z)) < 1.39) continue;
    mesh(fixed, glint, i % 3 ? 0x96d43e : 0xc6f064, x, 0.012, z).scale.set(
      0.06 + random() * 0.13,
      1,
      0.042 + random() * 0.05,
    );
    if (i % 7 === 1) blossom(fixed, i % 2 ? cream : 0xffb819, x, 0.063, z, 0.1);
  }
  for (const [x, z] of [
    [-7, -4.5],
    [-6.95, -1.98],
    [-14.95, 3.85],
    [-6.85, 4.54],
    [-2.4, -4.7],
    [1.75, 4.82],
    [6.92, -4.51],
    [7, -1.86],
    [14.92, 1.9],
    [-2.19, 4.71],
  ]) {
    const b = group(scene, x, 0, z);
    for (const s of [-1, 0, 1])
      ball(b, s ? 0x46b767 : 0x6dca43, s * 0.47, 0.28, 0, 0.45, s ? 0.43 : 0.65, 0.47);
    for (const s of [-1, 1]) blossom(b, s > 0 ? cream : 0xff7896, s * 0.32, 0.68, 0.31, 0.15);
    bake(b);
    bushes.push(b);
  }
  for (const [i, [x, z]] of trees.entries()) {
    tube(fixed, wood, x, 0.93, z, 0.2, 1.96, 0.33);
    for (const s of [-1, 1])
      tube(fixed, wood, x + s * 0.29, 1.44, z, 0.13, 1, 0.17).rotation.z = -s * 0.79;
    const b = group(scene, x, 1.3, z);
    const c = i ? 0x83cc38 : 0x37b95a;
    ball(b, c, 0, 1.28, 0, 1.05, 1.08, 0.99);
    for (const s of [-1, 1]) ball(b, c, 0.65 * s, 0.78, 0.05, 0.81, 0.81, 0.85);
    ball(b, i ? 0xa4d83a : 0x55c348, 0, 0.75, 0.45, 0.92, 0.86, 0.73);
    for (let j = 0; j < 7; j++) {
      const a = (j * tau) / 7;
      ball(b, i ? 0xffbf1c : 0xf6382d, 1.03 * sin(a), 1.1 + 0.72 * cos(a), 0.67, 0.21, 0.23, 0.21);
    }
    bake(b);
    crowns.push(b);
  }
  for (const side of [-1, 1]) {
    const x = side * 15.32;
    for (let j = 0; j < 6; j++) box(fixed, cream, x, 0.46, -4.6 + 0.61 * j, 0.18, 1, 0.36, 0.09);
    for (const h of [0.25, 0.67]) box(fixed, 0xffcc80, x + 0.067 * side, h, -3, 0.17, 0.15, 3.89);
  }
  // Picnic quilt and paths
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 5; j++)
      box(
        fixed,
        [
          [cream, 0xffafa4],
          [0xffafa4, 0xff6464],
        ][i % 2][j % 2],
        -6.28 + 0.45 * i,
        0.025,
        2.73 + 0.45 * j,
        0.453,
        0.055,
        0.453,
        0.024,
      );
  for (const [x, z] of [
    [3.6, -1.59],
    [3.47, -0.93],
    [3.07, -0.35],
    [2.4, 0.05],
    [1.65, 0.24],
    [-1.48, 0.27],
    [-2.22, 0.1],
    [-2.79, -0.43],
  ]) {
    ball(fixed, 0xf9df97, x, 0.004, z, 0.48, 0.044, 0.32);
  }
  for (const [i, [x, z]] of garden.entries()) {
    box(fixed, 0xa26546, x, 0.07, z, 1.45, 0.24, 1.49, 0.11);
    for (const s of [-1, 1]) box(fixed, honey, x, 0.16, z + 0.71 * s, 1.47, 0.32, 0.14);
    box(fixed, honey, x - 0.71, 0.16, z, 0.12, 0.32, 1.48);
    const flower = group(scene, x, 0.19, z);
    tube(flower, leaf, 0, 0.44, 0, 0.052, 0.92);
    for (const s of [-1, 1])
      ball(flower, leaf, s * 0.2, 0.36, 0, 0.29, 0.11, 0.14).rotation.z = s * 0.58;
    blossom(flower, [0xff6180, cream, 0x9858ee][i], 0, 0.99, 0, 0.5);
    bake(flower);
    flowers.push(flower);
  }
  box(fixed, honey, 6.81, 0.16, 3.42, 0.12, 0.32, 1.48);
  const house = group(scene, 3.59, 0, -3.54);
  const cottage = group(house);
  box(cottage, 0xffd98a, 0, 1.13, 0, 4.21, 2.27, 2.91, 0.14);
  box(cottage, wood, 0, 0.19, 0, 4.35, 0.36, 3.04);
  box(cottage, cream, 0, 2.21, 0, 4.28, 0.24, 3);
  box(cottage, cream, 0, 2.22, 0, 2.79, 2.79, 2.87).rotation.z = PI / 4;
  for (const s of [-1, 1]) {
    box(cottage, wood, 2.01 * s, 1.28, 1.4, 0.18, 2.22, 0.21);
    const roof = group(cottage, 1.29 * s, 3.09, 0);
    roof.rotation.z = -0.716 * s;
    box(roof, wood, 0, 0, 0, 3.53, 0.32, 3.79, 0.14);
    for (let i = -4; i <= 4; i++)
      box(roof, i % 2 ? 0xf64c34 : 0xff6740, 0, 0.195, 0.42 * i, 3.55, 0.31, 0.44, 0.15);
    box(roof, cream, 0, 0, 1.91, 3.56, 0.21, 0.15, 0.06);
  }
  box(cottage, coral, 0, 4.29, 0, 0.46, 0.44, 3.9, 0.22);
  box(cottage, wood, 1.68, 3.43, -0.51, 0.72, 1.44, 0.69);
  box(cottage, cream, 1.68, 4.13, -0.51, 0.87, 0.29, 0.84);
  const glass = new T.MeshStandardMaterial({ color: 0x4385a0 });
  for (const [x, y, s] of [
    [-1.26, 1.26, 0.9],
    [1.26, 1.26, 0.9],
    [0, 2.93, 0.7],
  ]) {
    box(cottage, wood, x, y, 1.5, s + 0.21, s + 0.21, 0.22, 0.105);
    box(house, glass, x, y, 1.638, s, s, 0.09);
    for (const r of [0, PI / 2]) box(cottage, cream, x, y, 1.702, s, 0.072, 0.11).rotation.z = r;
    if (x) box(cottage, cream, x, y - 0.55, 1.62, 1.26, 0.12, 0.35);
  }
  box(cottage, ink, 0, 0.93, 1.5, 1.18, 1.94, 0.17, 0.08);
  bake(cottage);
  const door = group(house, -0.55, 0, 1.62);
  box(door, teal, 0.55, 0.93, 0, 1.11, 1.83, 0.16, 0.075);
  ball(door, honey, 0.88, 0.8, 0.13, 0.123);
  blossom(door, cream, 0.55, 1.39, 0.1, 0.23).rotation.x = 0;
  bake(door);
  const wheel = group(scene, 0.05, 0.86, -2.15);
  for (const s of [-1, 1]) ring(wheel, wood, 0, 0, 0.41 * s, 1.12, 0.112);
  for (let i = 0; i < 12; i++) {
    const arm = group(wheel);
    arm.rotation.z = (i * tau) / 12;
    box(arm, honey, 0, 1.18, 0, 0.32, 0.14, 1.04);
    if (i % 2 === 0) box(arm, wood, 0, 0.53, 0.4, 0.145, 1.1, 0.16);
  }
  tube(wheel, honey, 0, 0, 0.14, 0.28, 1.18).rotation.x = PI / 2;
  ball(wheel, coral, 0, 0, 0.76, 0.16);
  bake(wheel);
  const gear = group(scene, 1.48, 1.02, -1.65);
  ring(gear, 0xffa530, 0, 0, 0, 0.36, 0.13);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    box(gear, honey, 0.49 * sin(a), 0.49 * cos(a), 0, 0.197, 0.22, 0.24).rotation.z = -a;
  }
  ball(gear, wood, 0, 0, 0, 0.23);
  bake(gear);
  for (const [x, y, z] of [
    [-6, 3, -10],
    [7, 2, 10],
    [-8, 2, 16],
    [6, 4, -16],
    [-13, 4, -3],
    [14, 2, 2],
  ]) {
    const c = group(scene, x * 1.45, y, Math.sign(z) * (edgeZ + 7 + Math.abs(z) * 0.55));
    for (const s of [-1, 0, 1])
      ball(c, 0xfffef6, s * 1.28, 0, 0, 1.25, s ? 0.81 : 1.32, s ? 0.89 : 1.32);
    bake(c).castShadow = false;
    clouds.push(c);
  }
  bake(fixed);
  return { house, wheel, gear, door, flowers, bushes, glass, crowns, clouds, fish, ripples };
}
