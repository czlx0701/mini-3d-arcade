import * as T from '../candy-tail-3d/vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../candy-tail-3d/vendor/RoundedBoxGeometry.js';

export const { sin, cos, PI } = Math,
  tau = 2 * PI;
export const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
};
const materials = new Map(),
  geometries = new Map();
function geometry(key, build) {
  if (!geometries.has(key)) geometries.set(key, build());
  return geometries.get(key);
}
export function mesh(p, geo, c, x, y, z) {
  if (!c.isMaterial && !materials.has(c)) materials.set(c, new T.MeshStandardMaterial({ color: c }));
  const m = new T.Mesh(geo, c.isMaterial ? c : materials.get(c));
  p.add(m);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function box(p, c, x, y, z, w, h, d, r = 0.06) {
  return mesh(
    p,
    geometry([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 1, r)),
    c,
    x,
    y,
    z,
  );
}
const sphere = new T.SphereGeometry(1, 14, 10),
  bead = new T.SphereGeometry(1, 9, 6);
export function ball(p, c, x, y, z, w, h = w, d = w) {
  const b = mesh(p, Math.max(w, h, d) < 0.25 || h < 0.04 ? bead : sphere, c, x, y, z);
  b.scale.set(w, h, d);
  return b;
}
export function tube(p, c, x, y, z, r, h, b = r) {
  return mesh(
    p,
    geometry('t' + [r, h, b], () => new T.CylinderGeometry(r, b, h, 18)),
    c,
    x,
    y,
    z,
  );
}
export function ring(p, c, x, y, z, r, w) {
  return mesh(
    p,
    geometry('o' + [r, w], () => new T.TorusGeometry(r, w, 7, 30)),
    c,
    x,
    y,
    z,
  );
}
// Combine fixed pieces into one vertex-coloured mesh in the parent's local space.
const paint = new T.MeshStandardMaterial({ vertexColors: true });
export function bake(g) {
  const positions = [],
    normals = [],
    colors = [],
    indices = [];
  const v = new T.Vector3(),
    normal = new T.Matrix3();
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert();
  g.traverse((m) => {
    if (!m.isMesh) return;
    const mat = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    normal.getNormalMatrix(mat);
    const { attributes: a, index } = m.geometry;
    const offset = positions.length / 3;
    for (let i = 0; i < (index || a.position).count; i++)
      indices.push(offset + (index ? index.getX(i) : i));
    for (let j = 0; j < a.position.count; j++) {
      v.fromBufferAttribute(a.position, j).applyMatrix4(mat).toArray(positions, positions.length);
      v.fromBufferAttribute(a.normal, j).applyNormalMatrix(normal).toArray(normals, normals.length);
      if (a.color) v.fromBufferAttribute(a.color, j).toArray(colors, colors.length);
      else m.material.color.toArray(colors, colors.length);
    }
  });
  g.clear();
  const geo = new T.BufferGeometry();
  for (const [key, data] of Object.entries({ position: positions, normal: normals, color: colors }))
    geo.setAttribute(key, new T.Float32BufferAttribute(data, 3));
  geo.setIndex(indices);
  return mesh(g, geo, paint, 0, 0, 0);
}

export const wood = 0xb26135,
  honey = 0xf9b958,
  cream = 0xfff2c3,
  leaf = 0x4bad4e,
  coral = 0xff5243,
  teal = 0x17c1ba,
  ink = 0x503337;
export function blossom(g, c, x, y, z, r) {
  const f = group(g, x, y, z);
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5;
    ball(f, c, r * 0.58 * sin(a), r * 0.58 * cos(a), 0, r * 0.45, r * 0.55, r * 0.25).rotation.z = -a;
  }
  ball(f, 0xffb51a, 0, 0, 0.17 * r, 0.43 * r);
  f.rotation.x = -0.75;
  return f;
}

export function toy(g, kind) {
  switch (kind) {
    case 'apple':
    case 'pear':
      ball(g, kind === 'pear' ? 0xffc527 : 0xf43136, 0, 0.3, 0, 0.34, 0.32, 0.33);
      if (kind === 'pear') ball(g, 0xffc527, 0, 0.48, 0, 0.24, 0.32, 0.24);
      tube(g, wood, 0, 0.64, 0, 0.044, 0.25).rotation.z = 0.18;
      ball(g, leaf, 0.13, 0.73, 0, 0.21, 0.07, 0.1).rotation.z = 0.45;
      ball(g, cream, -0.15, 0.46, 0.23, 0.045, 0.082, 0.03).rotation.z = -0.55;
      break;
    case 'acorn':
      ball(g, 0xd9883c, 0, 0.29, 0, 0.29, 0.34, 0.29);
      ball(g, 0x864226, 0, 0.47, 0, 0.34, 0.18, 0.34);
      tube(g, wood, 0, 0.68, 0, 0.05, 0.16).rotation.z = -0.35;
      break;
    case 'carrot':
      tube(g, 0xff7514, 0, 0.25, 0, 0.23, 0.74, 0.05).rotation.z = -1;
      ball(g, 0xff7514, 0.3, 0.44, 0, 0.23, 0.16, 0.23).rotation.z = -1;
      for (let i = -1; i <= 1; i++)
        ball(g, leaf, 0.53 + i * 0.05, 0.65 - i * 0.12, 0, 0.1, 0.27, 0.09).rotation.z = -1 - i * 0.6;
      break;
    case 'fish':
      ball(g, 0x49b6ed, 0, 0.27, 0, 0.41, 0.26, 0.17);
      for (const i of [-1, 1])
        ball(g, teal, 0.43, 0.27 + i * 0.1, 0, 0.18, 0.09, 0.085).rotation.z = i * 0.65;
      ball(g, ink, -0.19, 0.32, 0.15, 0.055);
      break;
    case 'bone':
      box(g, cream, 0, 0.17, 0, 0.82, 0.18, 0.2);
      for (const i of [-1, 1]) for (const j of [-1, 1]) ball(g, cream, 0.36 * i, 0.17, 0.1 * j, 0.14);
      break;
    case 'can':
      ring(g, teal, 0.39, 0.47, 0, 0.31, 0.071);
      tube(g, 0x20b7ca, 0, 0.42, 0, 0.36, 0.78, 0.41);
      tube(g, teal, -0.53, 0.52, 0, 0.098, 0.7, 0.13).rotation.z = 0.89;
      tube(g, 0xffb829, -0.83, 0.77, 0, 0.2, 0.18, 0.1).rotation.z = 0.89;
      tube(g, 0x326f9a, 0, 0.82, 0, 0.3, 0.02);
      blossom(g, cream, 0, 0.43, 0.4, 0.2);
      break;
    case 'stone':
      ball(g, 0x8b96a8, 0, 0.32, 0, 0.81, 0.59, 0.67);
      ball(g, 0xb9d1ce, -0.23, 0.75, 0.04, 0.42, 0.17, 0.36);
      for (const i of [-1, 1]) ball(g, 0x617389, i * 0.18, 0.54, 0.58, 0.055);
      break;
    case 'bridge':
      for (let i = -1; i <= 1; i++)
        box(g, i ? honey : 0xffcf76, 0, 0.127, 0.35 * i, 3, 0.24, 0.34, 0.07);
      for (const i of [-1, 1])
        for (const j of [-1, 1]) tube(g, wood, i * 1.22, 0.26, 0.34 * j, 0.068, 0.05);
      break;
    case 'boat':
      box(g, coral, 0, 0.18, 0, 1.26, 0.36, 0.59, 0.17);
      box(g, cream, 0, 0.28, 0, 1.3, 0.1, 0.61);
      tube(g, wood, 0, 0.81, 0, 0.037, 1.14);
      for (const i of [-1, 1])
        tube(g, i > 0 ? 0xffc127 : cream, 0.23 * i, 0.81, 0, 0.02, 0.77, 0.27).scale.z = 0.35;
      box(g, coral, 0.13, 1.36, 0, 0.31, 0.17, 0.05);
      break;
    case 'ball':
      ball(g, coral, 0, 0.41, 0, 0.42);
      tube(g, cream, 0, 0.41, 0, 0.42, 0.19);
      ball(g, 0xffc01c, 0, 0.73, 0, 0.27, 0.12, 0.27);
      break;
    case 'hat':
      tube(g, honey, 0, 0.1, 0, 0.55, 0.12);
      tube(g, 0xffd66d, 0, 0.3, 0, 0.28, 0.38, 0.36);
      tube(g, coral, 0, 0.22, 0, 0.355, 0.11);
      blossom(g, cream, 0.21, 0.2, 0.29, 0.13);
      break;
    case 'basket':
      ring(g, honey, 0, 0.59, 0, 0.5, 0.065);
      tube(g, wood, 0, 0.31, 0, 0.54, 0.58, 0.43);
      for (let i = 0; i < 4; i++) tube(g, honey, 0, 0.13 + 0.14 * i, 0, 0.47 + 0.026 * i, 0.077);
      tube(g, ink, 0, 0.61, 0, 0.47, 0.02);
      break;
    case 'honey':
      ball(g, 0xff9c12, 0, 0.34, 0, 0.33, 0.36, 0.33);
      tube(g, cream, 0, 0.34, 0, 0.335, 0.21);
      tube(g, coral, 0, 0.67, 0, 0.31, 0.12);
      ball(g, honey, 0, 0.36, 0.335, 0.086);
      break;
    case 'seed':
      tube(g, 0xb06937, 0, 0.13, 0, 0.3, 0.26, 0.23);
      for (let i = -1; i <= 1; i += 2)
        ball(g, 0x80cf39, i * 0.13, 0.4, 0, 0.21, 0.09, 0.11).rotation.z = 0.7 * i;
      break;
    case 'mushroom':
      tube(g, cream, 0, 0.26, 0, 0.14, 0.52, 0.2);
      ball(g, coral, 0, 0.55, 0, 0.45, 0.33, 0.45);
      ball(g, cream, 0.07, 0.86, 0, 0.1, 0.05, 0.1);
      for (let i = 0; i < 5; i++)
        ball(g, cream, 0.32 * sin((i * tau) / 5), 0.69, 0.32 * cos((i * tau) / 5), 0.09);
      break;
    case 'block':
      box(g, teal, 0, 0.35, 0, 0.71, 0.71, 0.71, 0.09);
      box(g, cream, 0, 0.36, 0.35, 0.53, 0.53, 0.04);
      blossom(g, coral, 0, 0.38, 0.42, 0.19).rotation.x = 0;
      break;
    case 'drum':
      tube(g, coral, 0, 0.34, 0, 0.47, 0.56);
      for (let y of [0.09, 0.61]) tube(g, honey, 0, y, 0, 0.5, 0.11);
      tube(g, cream, 0, 0.67, 0, 0.44, 0.035);
      for (let i = 0; i < 8; i++)
        ball(g, cream, 0.46 * sin((i * PI) / 4), 0.34, 0.46 * cos((i * PI) / 4), 0.07);
      break;
    case 'lamp':
      ring(g, wood, 0, 0.92, 0, 0.17, 0.046);
      tube(g, 0xfff896, 0, 0.51, 0, 0.27, 0.66);
      tube(g, coral, 0, 0.85, 0, 0.11, 0.22, 0.39);
      tube(g, coral, 0, 0.13, 0, 0.34, 0.18);
      for (const i of [-1, 1]) box(g, wood, i * 0.26, 0.46, 0, 0.05, 0.62, 0.05);
      break;
  }
  bake(g);
}
