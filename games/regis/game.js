import { world, distance } from "./walk.mjs";
const nav = world();
import * as T from "../candy-tail-3d/vendor/three.module.min.js";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(52, 1, 0.1, 220);
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
scene.fog = new T.FogExp2(0xc3f5ff, 0.016);
const sun = new T.DirectionalLight(0xfff2d4, 2.04);
sun.position.set(-22, 39, 17);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -44,
  right: 44,
  top: 43,
  bottom: -43,
  far: 110,
});
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.normalBias = 0.034;
scene.add(sun, new T.HemisphereLight(0xfff9ff, 0xffdfcd, 1.86));
const pi = Math.PI,
  { sin, cos } = Math,
  white = 0xfff9ea,
  red = 0xf44235,
  gold = 0xffb421,
  teal = 0x00ada9,
  ink = 0x233947,
  wood = 0x99502e,
  pink = 0xff6082;
let seed = 476;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function put(p, m, x, y, z) {
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
const group = (p = scene, x = 0, y = 0, z = 0) =>
    put(p, new T.Group(), x, y, z),
  land = group();
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 12, 9),
  mats = new Map();
function mesh(p, g, c, x, y, z, a = 1, b = 1, d = 1) {
  if (!mats.has(c))
    mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.79 }));
  let m = put(p, new T.Mesh(g, mats.get(c)), x, y, z);
  m.scale.set(a, b, d);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const box = (p, c, x, y, z, a, b, d) => mesh(p, cube, c, x, y, z, a, b, d);
const ball = (p, c, x, y, z, a, b = a, d = a) =>
  mesh(p, sphere, c, x, y, z, a, b, d);
const shapes = new Map();
function cylinder(t, r, h, n) {
  let key = [t, r, h, n].join();
  if (!shapes.has(key)) shapes.set(key, new T.CylinderGeometry(t, r, h, n));
  return shapes.get(key);
}
const cyl = (p, c, x, y, z, r, h, t = r, n = 24) =>
  mesh(p, cylinder(t, r, h, n), c, x, y, z);
function ring(p, c, x, y, z, r, w) {
  let m = mesh(p, new T.TorusGeometry(r, w, 10, 40), c, x, y, z);
  m.rotation.x = pi / 2;
  return m;
}
function tube(p, c, pts, r) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q))),
      32,
      r,
      8,
    ),
    c,
    0,
    0,
    0,
  );
}
function road(x, z, w, d, c = 0xffdda0, h = 0) {
  box(land, c, x, h - 0.15, z, w, 0.3, d).castShadow = false;
}
road(0, 10, 88, 58, 0x80cf56, -0.06);
road(0, -20, 88, 9, 0xffe19d, -0.04);
road(0, 8, 6, 51);
road(0, 1, 88, 5);
road(0, 30, 88, 6);
road(0, -12, 80, 4);
road(0, -110, 400, 171, 0x12bbd4, -0.32);
road(0, -28, 90, 7, 0x45e3dc, -0.29);
for (let i = 0; i < 480; i++)
  ball(
    land,
    i % 3 ? 0x84f5ef : white,
    rand() * 110 - 55,
    -0.27,
    -24.6 - rand() * 34,
    0.2 + rand(),
    0.027,
    0.055,
  );
for (let i = 0; i < 170; i++) {
  let x = rand() * 6 - 3,
    z = rand() * 38 - 16;
  ball(land, 0xffebb9, x, 0.003, z, 0.045 + rand() * 0.13, 0.009, 0.055);
}
for (let i = 0; i < 17; i++) {
  let x = rand() * 150 - 75,
    z = -55 - rand() * 30;
  for (let j = 0; j < 5; j++)
    ball(
      land,
      white,
      x + j * 2,
      7 + (12 * (i % 4)) / 4 + rand(),
      z,
      3,
      1 + rand(),
      2,
    );
}
for (let x of [-40, 34, 46, -53])
  ball(land, 0x32a999, x, -2, -65, 16, 6 + rand() * 5, 10);
for (let x of [-13, 8, 26]) {
  let p = group(land, x, 0, -40);
  ball(p, red, 0, 0, 0, 1.6, 0.43, 0.68);
  cyl(p, wood, 0, 2, 0, 0.05, 4);
  for (let s of [-1, 1]) {
    let g = new T.BufferGeometry();
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [s * 0.1, 0.6, 0, s * 1.55, 0.6, 0, s * 0.1, s < 0 ? 4 : 3, 0],
        3,
      ),
    );
    g.computeVertexNormals();
    let m = mesh(p, g, s < 0 ? white : gold, 0, 0, 0);
    m.material.side = T.DoubleSide;
  }
}
function palm(x, z, k = 1) {
  nav.block(x, z, 1.36 * k, 1.36 * k);
  let p = group(land, x, 0, z);
  p.scale.setScalar(k);
  p.rotation.y = rand() * 6;
  for (let i = 0; i < 12; i++)
    cyl(
      p,
      i % 2 ? 0xbc743a : 0xd79049,
      sin(i * 0.21) * 0.46,
      i * 0.43,
      z * 0,
      0.29 - i * 0.009,
      0.53,
      0.25 - i * 0.009,
      9,
    );
  for (let i = 0; i < 11; i++) {
    let f = group(p, 0.35, 4.87, 0);
    f.rotation.y = i * 2.4;
    let v = [],
      l = i % 2 ? 3.55 : 2.77;
    for (let j = 0; j <= 10; j++) {
      let t = j / 10,
        w = 0.61 * sin(pi * t) ** 0.6,
        h = sin(pi * t) * 1.08 + t * (i % 2 ? -0.9 : 0.87);
      v.push(l * t, h - w * 0.52, -w, l * t, h, 0, l * t, h - w * 0.52, w);
    }
    let g = new T.BufferGeometry(),
      idx = [];
    for (let a = 0; a < 30; a++)
      if (a % 3 < 2) idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    mesh(
      f,
      g,
      [0x119856, 0x62c829, 0x00aa63, 0x95cf24][i % 4],
      0,
      0,
      0,
    ).material.side = T.DoubleSide;
  }
  for (let i = 0; i < 3; i++)
    ball(p, wood, 0.35 + cos(i * 2) * 0.35, 4.78, sin(i * 2) * 0.35, 0.31);
}
function bush(x, z) {
  for (let j = 0; j < 9; j++) {
    let t = j * 2.4;
    ball(
      land,
      [0x009962, 0x70c629, 0x26b553][j % 3],
      x + cos(t) * 0.48,
      0.21,
      z + sin(t) * 0.46,
      0.24,
      0.4 + rand() * 0.42,
      0.25,
    ).rotation.z = -cos(t) * 0.9;
  }
  for (let j = 0; j < 4; j++) {
    let a = x + rand() * 1.3 - 0.65,
      b = z + rand() * 0.65,
      h = 0.55 + rand() * 0.38;
    for (let i = 0; i < 5; i++)
      ball(
        land,
        [pink, gold, red, white][j],
        a + 0.12 * cos(i * 1.257),
        h + 0.12 * sin(i * 1.257),
        b,
        0.11,
      );
    ball(land, gold, a, h, b + 0.08, 0.08);
  }
}
for (let s of [-1, 1]) {
  for (let [x, z, k] of [
    [5.65, 6, 1.18],
    [5, -5, 0.97],
    [8, -13.4, 0.89],
    [20, -13.5, 1],
    [32, -12.6, 1.2],
    [21, 7, 1],
    [4, 16, 1],
    [16, 23, 1.3],
  ])
    palm(x * s, z, k);
  for (let i = 0; i < 14; i++) bush(s * (3.7 + rand()), 4 + rand() * 9);
  for (let i = 0; i < 8; i++) bush(s * (4 + rand() * 6), -10);
}
function umbrella(x, z, c) {
  nav.block(x, z + 0.49, 2.63, 2.87);
  cyl(land, wood, x, 1, z, 0.055, 2.3);
  for (let i = 0; i < 10; i++)
    mesh(
      land,
      new T.CylinderGeometry(0, 1.6, 0.72, 1, 1, true, (i * pi) / 5, pi / 5),
      i % 2 ? white : c,
      x,
      2.35,
      z,
    ).material.side = T.DoubleSide;
  ball(land, c, x, 2.76, z, 0.12);
  for (let a of [-0.8, 0.8]) {
    box(land, white, x + a, 0.22, z + 0.8, 1, 0.28, 2);
    box(land, c, x + a, 0.37, z + 0.9, 0.8, 0.05, 1.7);
  }
}
for (let x of [-26, -14, -5, 5, 14, 26]) umbrella(x, -19, x % 2 ? red : teal);
const structures = [];
function hotel(x, z, n, w, c) {
  let p = group(scene, x, 0, z);
  nav.block(x, z + 0.29, w + 0.42, 6.85);
  structures.push([p, x, z, w]);
  for (let j = 0; j < n; j++) {
    let y = j * 2.8;
    box(p, white, 0, y + 0.1, 0, w, 0.32, 6);
    if (j || n > 1) box(p, 0x4598a3, 0, y + 1.4, -1, w - 0.6, 2.8, 3.9);
    for (let i = -w / 2 + 0.35; i < w / 2; i += 2.6) {
      box(p, white, i, y + 1.4, 2.42, 0.42, 2.8, 0.42);
      box(p, wood, i, y + 1.4, 1, 0.16, 2.8, 0.15);
      if (j) {
        box(p, wood, i + 1, y + 1, 2.65, 2.55, 0.12, 0.15);
        for (let k = 0; k < 6; k++)
          box(p, wood, i + 0.4 * k, y + 0.5, 2.65, 0.05, 1, 0.05);
      }
    }
    box(p, 0xffe2ac, 0, y + 2.8, 0, w + 0.6, 0.34, 6.4);
  }
  for (let i = 0; i < 7; i++)
    box(
      p,
      c,
      0,
      n * 2.8 + 0.3 + i * 0.21,
      0,
      w + 1.6 - i * 0.8,
      0.27,
      7.8 - i * 0.88,
    );
}
hotel(-16, -6, 3, 21, 0x82412d);
hotel(-30, -6, 4, 10, wood);
hotel(19, 10, 3, 14, wood);
for (let [x, c] of [
  [-25, red],
  [-9, teal],
  [5, gold],
  [29, pink],
])
  hotel(x, 24, 1, 9, c);
for (let x of [-25, -9, 5, 29]) {
  for (let a of [-3, 3]) {
    nav.block(x + a, 28, 2, 3.52);
    let p = group(land, x + a, 0, 28);
    cyl(p, wood, 0, 0.42, 0, 0.13, 0.84);
    cyl(p, white, 0, 0.9, 0, 1, 0.12);
    for (let s of [-1, 1]) {
      cyl(p, teal, s * 0.52, 1, 0, 0.39, 0.07);
      ball(
        p,
        x === 29 ? pink : x === 5 ? white : gold,
        s * 0.52,
        1.12,
        0,
        0.33,
        0.2,
        0.29,
      );
      cyl(p, wood, 0, 0.29, s * 1.3, 0.42, 0.58);
    }
  }
}
for (let x of [25, 33]) {
  nav.block(x, 21, 2, 2);
  cyl(land, white, x, 2, 21, 1, 4);
  cyl(land, pink, x, 5, 21, 1.35, 2, 0);
}
// Pool, slide and courtyard circuit
road(13, -5, 14, 9, white, 0.02);
road(13, -5, 13, 8, 0x26dafa, 0.04);
for (let i = 0; i < 55; i++)
  ball(
    land,
    0x98ffff,
    7 + rand() * 12,
    0.05,
    -1.3 - rand() * 7,
    0.34,
    0.01,
    0.05,
  );
for (let x of [13, 17])
  ring(land, x === 13 ? pink : gold, x, 0.19, -3, 0.58, 0.16);
const slide = group();
for (const x of [13, 17]) nav.block(x, -3, 1.43, 1.43);
nav.block(12, -8.7, 1.65, 3.1);
nav.block(11, -5.73, 2.4, 2.91);
for (let s of [-1, 1]) {
  tube(
    slide,
    white,
    [
      [12 + s * 0.76, 0.18, -10.35],
      [12 + s * 0.76, 1.46, -10.29],
      [12 + s * 0.76, 3.92, -8.08],
      [12 + s * 0.76, 3.55, -7.5],
    ],
    0.067,
  );
  for (let j = 0; j < 4; j++)
    cyl(slide, white, 12 + s * 0.76, 0.56 + j * 0.68, -10 + j * 0.6, 0.05, 1.1);
}
for (let i = -1; i <= 1; i++)
  tube(
    slide,
    i ? gold : 0xff8639,
    [
      [12 + i * 0.53, 3, -8],
      [12 + i * 0.53, 2.8, -7],
      [11 + i * 0.53, 0.6, -5],
      [10 + i * 0.53, 0.4, -4],
    ],
    i ? 0.205 : 0.5,
  );
for (let i = 0; i < 8; i++)
  box(slide, teal, 12, 0.18 + i * 0.34, -10 + i * 0.3, 1.5, 0.3, 0.4);
umbrella(16, -11.8, pink);
function oval(t) {
  return [-16 + 10 * cos(t), 11 + 4.8 * sin(t)];
}
for (let i = 0; i < 100; i++) {
  let t = (i * pi) / 50,
    [x, z] = oval(t),
    a = -Math.atan2(4.8 * cos(t), -10 * sin(t));
  box(land, 0x566276, x, 0.005, z, 0.77, 0.04, 3.5).rotation.y = a;
  for (let s of [-1, 1])
    box(
      land,
      i % 2 ? white : red,
      x + sin(a) * s * 1.7,
      0.07,
      z + cos(a) * s * 1.7,
      0.8,
      0.18,
      0.28,
    ).rotation.y = a;
  if (i % 3 === 0)
    box(land, white, x, 0.036, z, 0.56, 0.02, 0.1).rotation.y = a;
}
for (let i = 0; i < 10; i++)
  for (let j = 0; j < 2; j++)
    box(
      land,
      (i + j) % 2 ? white : ink,
      -16 + j * 0.36,
      0.05,
      4.65 + i * 0.36,
      0.36,
      0.02,
      0.36,
    );
const kart = group();
box(kart, red, 0, 0.38, 0, 2, 0.56, 1.2);
box(kart, gold, 0.85, 0.61, 0, 0.52, 0.36, 1.18);
for (let x of [-0.7, 0.7])
  for (let s of [-1, 1])
    cyl(kart, ink, x, 0.32, s * 0.66, 0.33, 0.25).rotation.x = pi / 2;
function drive(t) {
  let [x, z] = oval(t);
  kart.position.set(x, 0, z);
  kart.rotation.y = -Math.atan2(4.8 * cos(t), -10 * sin(t));
}
drive(-pi / 2);
// Toy railway follows a rounded rectangle
const path = new T.CurvePath();
let points = [
  [31, 1],
  [36, -4],
  [36, -11],
  [31, -16],
  [-31, -16],
  [-36, -11],
  [-36, -4],
  [-31, 1],
];
for (let i = 0; i < 8; i++) {
  let [x, z] = points[i],
    [a, b] = points[(i + 1) % 8],
    v = new T.Vector3(x, 0, z),
    u = new T.Vector3(a, 0, b);
  path.add(
    i % 2
      ? new T.LineCurve3(v, u)
      : new T.QuadraticBezierCurve3(
          v,
          new T.Vector3(i % 4 ? x : a, 0, i % 4 ? b : z),
          u,
        ),
  );
}
const length = path.getLength();
function rail(m, d) {
  let t = (((d % length) + length) % length) / length,
    v = path.getPoint(t),
    a = path.getTangent(t);
  m.position.copy(v);
  m.rotation.y = -Math.atan2(a.z, a.x);
}
for (let d = 0; d < length; d += 0.65) {
  let g = group(land);
  rail(g, d);
  box(g, wood, 0, 0.034, 0, 0.26, 0.11, 1.85);
  for (let s of [-1, 1]) box(g, ink, 0, 0.125, s * 0.63, 0.72, 0.1, 0.12);
}
let cars = [];
for (let j = 0; j < 3; j++) {
  let p = group(),
    c = [red, teal, gold][j];
  cars.push(p);
  box(p, ink, 0, 0.79, 0, 3.55, 0.24, 1.68);
  box(p, c, 0, 1, 0, 3.32, 0.39, 1.58);
  for (let x of [-1.13, 0, 1.13])
    for (let s of [-1, 1]) {
      for (let [r, k, f] of [
        [0.45, ink, 0.8],
        [0.33, red, 0.91],
        [0.14, gold, 0.99],
      ])
        cyl(p, k, x, 0.61, s * f, r, 0.17).rotation.x = pi / 2;
    }
  let cab = j ? 0 : -0.92,
    w = j ? 1.44 : 0.67;
  for (let x of [-w, w])
    for (let s of [-1, 1]) cyl(p, gold, cab + x, 1.97, s * 0.71, 0.064, 1.74);
  box(p, c, cab, 1.36, 0, w * 2, 0.45, 1.52);
  if (j !== 1) {
    box(p, gold, cab, 2.76, 0, w * 2 + 0.48, 0.12, 1.95);
    box(p, j ? c : 0x007e83, cab, 2.9, 0, w * 2 + 0.62, 0.22, 2.04);
  }
  if (!j) {
    cyl(p, red, 0.62, 1.63, 0, 0.66, 1.9).rotation.z = pi / 2;
    for (let x of [-0.1, 1.38, 1.6])
      cyl(p, gold, x, 1.63, 0, 0.68, 0.11).rotation.z = pi / 2;
    cyl(p, ink, 1.69, 1.63, 0, 0.55, 0.14).rotation.z = pi / 2;
    ball(p, 0xffed88, 1.8, 1.64, 0, 0.14, 0.29, 0.29);
    cyl(p, ink, 1.05, 2.61, 0, 0.21, 0.87, 0.38);
    cyl(p, red, 1.05, 3.05, 0, 0.41, 0.15);
    ball(p, gold, 0.16, 2.31, 0, 0.25, 0.37, 0.25);
  }
}
let start = length - 31 - (innerWidth < 600 ? 2.45 : 3.6);
function train(d) {
  cars.forEach((m, i) => rail(m, start + d - 3.85 * i));
}
train(0);
for (const p of cars) nav.block(p.position.x, 1, 3.81, 2.21);
nav.block(kart.position.x, kart.position.z, 2.1, 1.62);

const steam = Array.from({ length: 4 }, () => ball(scene, white, 0, 0, 0, 0.2));
// Characters face +Z
function friend(kind, c) {
  let p = group();
  ball(p, c, 0, 0.5, 0, 0.46, 0.53, 0.42);
  ball(p, c, 0, 1.09, 0, 0.61, 0.55, 0.52);
  for (let s of [-1, 1]) {
    let h = kind === 0 ? 0.52 : 0.23;
    ball(p, c, s * 0.32, 1.42 + h * 0.42, 0, 0.18, h, 0.16).rotation.z =
      -s * 0.19;
    ball(
      p,
      pink,
      s * 0.33,
      1.42 + h * 0.42,
      0.085,
      0.095,
      h * 0.78,
      0.09,
    ).rotation.z = -s * 0.19;
    ball(p, ink, s * 0.21, 1.1, 0.49, 0.052, 0.075, 0.05);
    ball(p, 0xff997e, s * 0.34, 0.98, 0.423, 0.082, 0.038, 0.035);
    ball(p, c, s * 0.24, 0.16, 0.19, 0.2, 0.16, 0.23);
    ball(p, c, s * 0.42, 0.59, 0.18, 0.15, 0.22, 0.15);
  }
  ball(p, ink, 0, 1, 0.53, 0.06, 0.042, 0.035);
  cyl(p, [pink, teal, gold][kind], 0, 0.72, 0, 0.47, 0.17);
  return p;
}
const pets = [friend(0, white), friend(1, 0xc57b40), friend(2, 0xffad41)];
pets[0].position.set(2.4, 0, 4.5);
pets[1].position.set(-12, 0, -1.2);
pets[2].position.set(3.7, 0, 31.48);
for (let o of [...pets, ...cars, kart])
  o.traverse((m) => (m.castShadow = false));
const girl = group(),
  skin = 0xffba82,
  hair = 0x552722,
  feet = [];
for (let s of [-1, 1]) {
  let f = group(girl, s * 0.19, 0.53, 0);
  feet.push(f);
  cyl(f, skin, 0, -0.16, 0, 0.108, 0.48);
  ball(f, red, 0, -0.4, 0.04, 0.16, 0.13, 0.22);
  ball(girl, skin, s * 0.36, 0.86, 0, 0.115, 0.29, 0.13).rotation.z = s * 0.34;
  ball(girl, white, s * 0.317, 1.03, 0, 0.15);
  ball(girl, hair, s * 0.43, 1.31, -0.2, 0.22, 0.37, 0.25);
}
cyl(girl, 0xff534d, 0, 0.72, 0, 0.46, 0.8, 0.21);
cyl(girl, white, 0, 0.39, 0, 0.45, 0.06, 0.44);
ball(girl, skin, 0, 1.58, 0, 0.53, 0.52, 0.51);
ball(girl, hair, 0, 1.64, -0.12, 0.56, 0.57, 0.52);
for (let s of [-1, 1]) {
  ball(girl, ink, s * 0.193, 1.55, 0.474, 0.047, 0.071, 0.04);
  ball(girl, 0xff8071, s * 0.29, 1.425, 0.407, 0.078, 0.038, 0.04);
  ball(girl, hair, s * 0.24, 1.91, 0.29, 0.31, 0.18, 0.17).rotation.z =
    s * 0.36;
}
tube(
  girl,
  hair,
  [
    [-0.068, 1.418, 0.487],
    [0, 1.39, 0.49],
    [0.068, 1.418, 0.487],
  ],
  0.013,
);
cyl(girl, 0xffd261, 0, 2.01, 0, 0.81, 0.075, 0.8);
ball(girl, 0xffcf59, 0, 2.08, 0, 0.53, 0.34, 0.53);
cyl(girl, red, 0, 2.127, 0, 0.542, 0.14, 0.5);
for (let s of [-1, 1]) ball(girl, red, s * 0.14, 2.13, -0.52, 0.17, 0.12, 0.07);
ball(girl, gold, 0, 2.12, -0.57, 0.085);
girl.position.z = 6;
girl.traverse((m) => (m.castShadow = false));
let shadows = [girl, ...pets].map(() => {
  let m = ball(scene, ink, 0, 0, 0, 0.54, 0.012, 0.37);
  m.material = new T.MeshBasicMaterial({
    color: 0x773312,
    transparent: true,
    opacity: 0.2,
  });
  m.castShadow = false;
  return m;
});
const float = ring(scene, gold, 0, 0, 0, 0.62, 0.15);
float.castShadow = false;
steam.forEach((m) => (m.castShadow = false));
const sea = [];
for (let i = 0; i < 12; i++) {
  let p = group(),
    t = i === 0,
    c = t ? 0x40c27b : i === 1 ? 0x549cec : i % 2 ? gold : 0xff6746;
  ball(p, t ? 0x208569 : c, 0, 0, 0, 0.76, 0.46, 0.54);
  if (t) {
    ball(p, c, 0.76, 0, 0, 0.35);
    for (let s of [-1, 1])
      for (let x of [-0.35, 0.35])
        ball(p, c, x, -0.08, s * 0.54, 0.25, 0.1, 0.36);
  } else {
    ball(p, c, -0.73, 0, 0, 0.27, 0.41, 0.12);
    ball(p, c, 0, 0.36, 0, 0.18, 0.31, 0.09);
  }
  for (let s of [-1, 1])
    ball(p, ink, t ? 0.89 : 0.45, 0.1, s * (t ? 0.301 : 0.386), 0.055);
  p.traverse((m) => (m.castShadow = false));
  sea.push(p);
}
// The attendants carry a serving tray or a stack of folded towels.
const staff = [];
function towel(p, c, x, y, z) {
  const m = group(p, x, y, z);
  box(m, c, 0, 0, 0, 0.75, 0.135, 0.43);
  for (let s of [-1, 1]) {
    cyl(m, c, s * 0.37, 0, 0, 0.068, 0.43).rotation.x = pi / 2;
    box(m, white, s * 0.29, 0.002, 0, 0.046, 0.14, 0.436);
  }
  return m;
}
function attendant(id, x, z, c) {
  nav.block(x, z, 1.52, 1.56);
  const p = group(scene, x, 0, z),
    pool = id === 1,
    face = id % 2 ? 0xf9b77b : 0xc47c51;
  const torso = group(p, 0, 0.8, 0);
  for (let s of [-1, 1]) {
    cyl(p, ink, s * 0.178, 0.52, 0, 0.145, 0.85);
    ball(p, wood, s * 0.18, 0.14, 0.06, 0.17, 0.14, 0.25);
    ball(torso, c, s * 0.38, 0.6, 0.04, 0.19, 0.21, 0.19);
    tube(
      torso,
      face,
      [
        [s * 0.4, 0.6, 0.06],
        [s * 0.48, 0.29, 0.21],
        [s * 0.4, 0.34, 0.57],
      ],
      0.123,
    );
    ball(torso, face, s * 0.38, 0.34, 0.57, 0.14);
  }
  cyl(torso, c, 0, 0.42, 0, 0.41, 0.84, 0.325);
  box(torso, white, 0, 0.17, 0.375, 0.54, 0.57, 0.062);
  box(torso, gold, 0.16, 0.588, 0.316, 0.18, 0.084, 0.05);
  for (let i = 0; i < 3; i++) ball(torso, ink, 0, 0.55 - i * 0.14, 0.4, 0.029);
  ball(torso, hair, 0, 1.26, -0.07, 0.563, 0.565, 0.51);
  ball(torso, face, 0, 1.24, 0.054, 0.52, 0.506, 0.49);
  for (let s of [-1, 1]) {
    ball(torso, face, 0.51 * s, 1.22, 0, 0.09, 0.117, 0.09);
    ball(torso, hair, s * 0.239, 1.58, 0.316, 0.288, 0.123, 0.142).rotation.z =
      s * 0.32;
    ball(torso, ink, s * 0.195, 1.24, 0.508, 0.049, 0.074, 0.04);
    ball(torso, white, s * 0.195 - 0.01, 1.265, 0.541, 0.017);
    ball(torso, 0xef8861, s * 0.316, 1.14, 0.431, 0.074, 0.037, 0.028);
    ball(torso, c, s * 0.095, 0.765, 0.336, 0.118, 0.084, 0.074);
  }
  tube(
    torso,
    hair,
    [
      [-0.087, 1.11, 0.526],
      [0, 1.073, 0.529],
      [0.087, 1.11, 0.526],
    ],
    0.014,
  );
  cyl(torso, white, 0, 1.759, 0, 0.5, 0.27, 0.54);
  cyl(torso, c, 0, 1.688, 0, 0.526, 0.096);
  if (pool) ball(torso, teal, 0, 1.66, 0.42, 0.52, 0.045, 0.32);
  else if (id >= 7)
    for (let j = -1; j <= 1; j++)
      ball(torso, white, j * 0.3, 1.92, 0, 0.289, 0.23, 0.459);
  else cyl(torso, gold, 0, 1.91, 0, 0.54, 0.043);
  cyl(torso, wood, 0, 0.455, 0.647, 0.559, 0.083);
  cyl(torso, gold, 0, 0.503, 0.647, 0.565, 0.028);
  if (pool) {
    towel(torso, 0x42b9fc, 0, 0.59, 0.69);
    towel(torso, pink, 0, 0.74, 0.69);
  } else if (id === 5) {
    cyl(torso, gold, 0, 0.64, 0.65, 0.25, 0.22, 0.19);
    ball(torso, gold, 0, 0.81, 0.65, 0.078);
  } else {
    ball(torso, 0xc8e6ef, 0, 0.52, 0.654, 0.456, 0.369, 0.457);
    ball(torso, gold, 0, 0.906, 0.65, 0.084);
  }
  staff.push({ id, p, torso });
}
attendant(1, 8, -0.45, teal);
attendant(5, -7.25, -1.31, 0xb12933);
for (let [i, x] of [-25, -9, 5, 29].entries())
  attendant(i + 7, x - 0.91, 28.64, [red, teal, gold, pink][i]);
// Trim, flower boxes, awnings and pendant lamps
for (let [p, x, z, w] of structures) {
  let color = x === 29 ? pink : x === -25 ? red : x === 5 ? gold : teal;
  let count = Math.round(w / 0.6);
  for (let j = 0; j < count; j++) {
    let a = ((j + 0.5) * w) / count - w / 2;
    box(
      p,
      j % 2 ? white : color,
      a,
      2.65,
      3.06,
      w / count + 0.003,
      0.115,
      1.43,
    ).rotation.x = 0.28;
    ball(p, j % 2 ? white : color, a, 2.43, 3.72, w / count / 2, 0.177, 0.062);
  }
  for (let s of [-1, 1]) {
    let a = s * (w / 2 - 1);
    box(p, wood, a, 0.42, 3.21, 1.69, 0.74, 0.53);
    for (let j = 0; j < 6; j++) {
      ball(p, 0x269657, a - 0.68 + j * 0.27, 0.85, 3.22, 0.255, 0.238, 0.25);
      ball(p, j % 2 ? gold : pink, a - 0.68 + j * 0.27, 1.01, 3.35, 0.106);
    }
    cyl(p, wood, s * 1.39, 2.31, 2.81, 0.024, 0.62);
    ball(p, 0xffcc57, s * 1.39, 2, 2.81, 0.19, 0.259, 0.19);
  }
  if (z === 24) {
    box(p, 0x985239, 0, 0.58, 1.57, 7.96, 1.16, 0.8);
    box(p, white, 0, 1.16, 1.57, 8.2, 0.12, 1.01);
    for (let j = -3; j <= 3; j++) {
      cyl(p, color, j, 1.42, 1.65, 0.22, 0.39);
      ball(p, white, j, 1.62, 1.65, 0.225, 0.06, 0.225);
    }
  }
}
// Small details on the train, sun hat and dress.
for (let p of cars) {
  for (let s of [-1, 1]) {
    box(p, gold, 0, 0.946, s * 0.8, 3.25, 0.07, 0.052);
    box(p, wood, 0, 0.57, s * 1.046, 2.27, 0.095, 0.056);
    for (let a of [-1.13, 0, 1.13]) ball(p, gold, a, 0.59, s * 1.09, 0.086);
  }
}
for (let i = 0; i < 20; i++) {
  let t = (i * pi) / 10;
  ball(girl, white, 0.421 * cos(t), 0.456, 0.421 * sin(t), 0.041);
}
for (let i = 0; i < 4; i++)
  ring(girl, 0xeaa442, 0, 2.05, 0, 0.59 + i * 0.055, 0.009);
for (let j = 0; j < 6; j++)
  ball(
    girl,
    white,
    0.38 + 0.105 * cos((j * pi) / 3),
    2.14 + 0.105 * sin((j * pi) / 3),
    0.397,
    0.069,
  );
ball(girl, gold, 0.38, 2.14, 0.452, 0.068);
for (let s of [-1, 1]) ball(girl, white, s * 0.193 - 0.01, 1.573, 0.509, 0.018);
for (let [i, p] of pets.entries()) {
  for (let s of [-1, 1]) ball(p, white, s * 0.21 - 0.008, 1.126, 0.536, 0.018);
  ball(p, gold, 0, 0.687, 0.471, 0.102);
  ball(p, white, 0, 0.51, -0.396, 0.171);
}
nav.bake();

// Batch repeated scenery into instanced meshes
land.updateMatrixWorld();
let batches = new Map();
land.traverse((m) => {
  if (!m.isMesh) return;
  let k = m.geometry.id + "-" + m.material.id + "-" + m.castShadow;
  if (!batches.has(k)) batches.set(k, []);
  batches.get(k).push(m);
});
for (let a of batches.values()) {
  if (a.length < 2) continue;
  let m = new T.InstancedMesh(a[0].geometry, a[0].material, a.length);
  m.castShadow = a[0].castShadow;
  m.receiveShadow = true;
  a.forEach((o, i) => {
    m.setMatrixAt(i, o.matrixWorld);
    o.removeFromParent();
  });
  scene.add(m);
}
const places = [
  ["🚂", "椰林车站", 0, 6, "坐小火车"],
  ["🏊", "儿童泳池", 9.7, -1.1, "玩滑梯"],
  ["🏖️", "沙滩", 0, -20, "下海游泳"],
  ["🐢", "浅海", 0, -27, "和海龟玩"],
  ["🏎️", "卡丁车", -16, 8.4, "开卡丁车"],
  ["🛎️", "酒店大堂", -10, -1, "办入住"],
  ["🛏️", "海景客房", 19, 16, "睡个午觉"],
  ["🍢", "沙滩烧烤", -25, 30, "烤玉米", "🌽 烤玉米", "🍢 烤蔬菜"],
  ["🦐", "海鲜餐厅", -9, 30, "吃海鲜", "🦐 白灼虾", "🐟 清蒸鱼"],
  ["🍚", "海南餐厅", 5, 30, "尝海南菜", "🍚 海南鸡饭", "🥘 糟粕醋火锅"],
  ["🏰", "城堡餐厅", 29, 30, "吃甜点", "🍰 城堡蛋糕", "🍮 芒果布丁"],
];
let muted = false,
  audio;
function beep(f = 570) {
  if (muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.connect(g).connect(audio.destination);
  o.frequency.value = f;
  o.frequency.setValueAtTime(f * 1.3, t + 0.115);
  g.gain.setValueAtTime(0.09, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
  o.start();
  o.stop(t + 0.36);
}
$("#sound").onclick = () => {
  muted = !muted;
  $("#waves").setAttribute(
    "d",
    muted ? "M16 9l6 6m0-6l-6 6" : "M16 8q4 4 0 8m3-11q7 7 0 14",
  );
  beep();
};
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight);
}
resize();
window.onresize = resize;
const dialog = $("dialog"),
  act = $("#act"),
  boost = $("#boost"),
  pos = girl.position;
let ride = "",
  elapsed = 0,
  time = 0,
  buddy = -1,
  stepsToWalk = [],
  follow = [],
  nextFollow = 0,
  arrival = null,
  service = null,
  splash = -10,
  leap = -10,
  fast = false,
  active = -1;
const actors = [girl, ...pets];
const others = (o) => actors.filter((m) => m !== o).map((m) => m.position);
const wet = (p) =>
  p.z < -24.4 || (p.x > 6.5 && p.x < 19.5 && p.z < -1 && p.z > -9);
const marker = ring(scene, white, 0, 0, 0, 0.39, 0.055);
const ripples = Array.from({ length: 3 }, () =>
  ring(scene, 0xe6ffff, 0, 0, 0, 0.5, 0.027),
);
const drops = Array.from({ length: 15 }, () =>
  ball(scene, 0x82efff, 0, 0, 0, 0.075, 0.126, 0.075),
);
const coat = group(girl, 0, 1, 0);
cyl(coat, teal, 0, 0, 0, 0.5, 0.25, 0.456);
for (let s of [-1, 1]) {
  box(coat, teal, s * 0.18, -0.175, 0.435, 0.27, 0.58, 0.124);
  box(coat, white, s * 0.18, -0.395, 0.435, 0.272, 0.05, 0.129);
}
coat.visible = false;
function menu(options, title) {
  const list = $("#choices");
  list.replaceChildren();
  list.style.setProperty(
    "--n",
    options.length > 4
      ? Math.min(4, innerHeight > innerWidth ? 3 : 4)
      : options.length,
  );
  dialog.setAttribute("aria-label", title);
  for (let [icon, name, fn] of options) {
    const b = document.createElement("button");
    b.setAttribute("aria-label", name);
    if (icon.startsWith("<svg")) b.innerHTML = icon;
    else b.textContent = icon;
    b.onclick = () => {
      dialog.close();
      beep();
      fn();
    };
    list.append(b);
  }
  dialog.showModal();
}
$("#close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
function stop() {
  stepsToWalk = [];
  arrival = null;
  follow = [];
}
function place(o, dest) {
  const p = nav.nearest(dest, others(o));
  o.position.set(p.x, 0, p.z);
  o.rotation.y = 0;
}
function go(id, dest) {
  stop();
  ride = "";
  fast = false;
  train(0);
  drive(-pi / 2);
  cancelService();
  let [, , x, z] = places[id];
  splash = -10;
  place(girl, dest || { x: id >= 7 ? x + 0.72 : x, z });
  if (buddy >= 0) place(pets[buddy], { x: pos.x + 1.83, z: pos.z + 0.38 });
}
$("#map").onclick = () =>
  menu(
    places.map(([icon, name], i) => [icon, name, () => go(i)]),
    "地图",
  );
function walk(dest, then = null) {
  if (ride || service) return;
  stepsToWalk = nav.route(pos, dest, others(girl));
  arrival = then;
  if (stepsToWalk.length) {
    let p = stepsToWalk.at(-1);
    marker.position.set(p.x, p.z < -24.4 ? -0.18 : 0.115, p.z);
  }
}
function advance(o, steps, speed, dt) {
  if (!steps.length) return false;
  const p = o.position,
    q = steps[0],
    l = distance(p, q),
    f = Math.min(1, (dt * speed) / (l || 1));
  const n = { x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f };
  if (!nav.clear(p, n, others(o))) {
    const dest = steps.at(-1);
    steps.splice(0, steps.length, ...nav.route(p, dest, others(o)));
    return false;
  }
  if (l > 0.001) o.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
  p.x = n.x;
  p.z = n.z;
  if (f === 1 || l < 0.001) steps.shift();
  return true;
}
function adopt(i) {
  buddy = buddy === i ? -1 : i;
  follow = [];
  nextFollow = 0;
  leap = time;
  beep(780);
}
function towelIcon(c) {
  return (
    '<svg viewBox="0 0 40 40" style="width:84%;stroke:white;stroke-width:1.5"><rect x="4" y="9" width="32" height="22" rx="5" fill="' +
    c +
    '"/><path d="M9 10v20m4-20v20M4 24h32M4 27h32"/></svg>'
  );
}
function serve(host, icon, color) {
  const item = group();
  if (color) towel(item, color, 0, 0, 0).scale.setScalar(1.6);
  else if (icon === "🍰" || icon === "🍮") {
    cyl(item, white, 0, -0.145, 0, 0.54, 0.057);
    if (icon === "🍰") {
      for (let j = 0; j < 5; j++)
        cyl(
          item,
          [gold, white, pink, white, 0xffce79][j],
          0,
          -0.07 + j * 0.09,
          0,
          0.366,
          0.091,
        );
      for (let j = 0; j < 8; j++)
        ball(
          item,
          white,
          0.28 * cos((j * pi) / 4),
          0.34,
          0.28 * sin((j * pi) / 4),
          0.099,
        );
      ball(item, red, 0, 0.42, 0, 0.141, 0.191, 0.141);
      ball(item, 0x50b841, 0.06, 0.58, 0, 0.112, 0.041, 0.067);
    } else {
      cyl(item, 0xffce49, 0, 0.087, 0, 0.37, 0.41, 0.248);
      cyl(item, wood, 0, 0.3, 0, 0.25, 0.05);
      ball(item, white, 0, 0.38, 0, 0.132);
    }
  } else {
    const c = document.createElement("canvas");
    c.width = c.height = 160;
    let ctx = c.getContext("2d");
    ctx.font = "120px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(icon, 80, 125);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    const snack = new T.Sprite(
      new T.SpriteMaterial({ map: texture, depthTest: false }),
    );
    snack.renderOrder = 5;
    snack.scale.setScalar(1.5);
    item.add(snack);
  }
  service = {
    host,
    item,
    color,
    start: time,
    recipient:
      !color && buddy >= 0 && distance(pos, pets[buddy].position) < 4
        ? pets[buddy]
        : girl,
  };
  girl.rotation.y = 0;
}
function cancelService() {
  if (!service) return;
  const { item, host } = service;
  item.traverse((o) => {
    if (o.isSprite) {
      o.material.map.dispose();
      o.material.dispose();
    }
  });
  item.removeFromParent();
  host.torso.rotation.x = 0;
  service = null;
}
function offer(host) {
  const i = host.id;
  if (i === 1)
    menu(
      [
        [towelIcon("#1cb9fb"), "蓝毛巾", () => serve(host, "", 0x1cb9fb)],
        [towelIcon("#ff6892"), "粉毛巾", () => serve(host, "", pink)],
      ],
      "选毛巾",
    );
  else if (i === 5)
    menu(
      [
        ["🔑", "客房", () => go(6)],
        ["🚂", "车站", () => go(0)],
      ],
      "办理入住",
    );
  else
    menu(
      places[i].slice(5).map((d) => {
        let [emoji, name] = d.split(" ");
        return [emoji, name, () => serve(host, emoji)];
      }),
      "选餐",
    );
}
function talk(host) {
  const p = host.p.position;
  const target = { x: p.x + 1.63, z: p.z + 1.88 };
  if (host.id === 1) {
    target.x = p.x + 1.88;
    target.z = p.z - 0.55;
  }
  if (host.id === 5) {
    target.x = p.x - 1.9;
    target.z = p.z;
  }
  const ready = () =>
    distance(pos, p) < 3.8 && nav.clear(pos, target, []) && offer(host);
  if (distance(pos, p) < 3.6 && nav.clear(pos, target, [])) ready();
  else walk(target, ready);
}
function animateService() {
  if (!service) return;
  const { host, item, start, color, recipient } = service;
  const t = Math.min(1, (time - start) / 1.45),
    u = Math.min(1, t * 1.35);
  host.torso.rotation.x = 0.21 * sin(pi * t);
  item.position.copy(host.p.position).add(new T.Vector3(0, 1.65, 0.86));
  item.position.lerp(
    recipient.position
      .clone()
      .add(new T.Vector3(0, recipient === girl ? 1.19 : 0.9, 0.83)),
    u,
  );
  item.position.y += sin(u * pi) * 0.36;
  item.scale.setScalar(Math.min(1, t * 10, (1 - t) * 4));
  if (t >= 1) {
    if (color) {
      coat.visible = true;
      coat.traverse((m) => {
        if (m.material && m.material !== mats.get(white))
          m.material = mats.get(color);
      });
    }
    leap = time;
    beep(880);
    cancelService();
  }
}
function begin(mode) {
  stop();
  ride = mode;
  elapsed = 0;
  fast = false;
  coat.visible = false;
}
function board(mode) {
  if (mode === "train" && distance(pos, { x: 0, z: 6 }) < 5) return begin(mode);
  const goal =
    mode === "train" ? { x: cars[1].position.x, z: 3.2 } : { x: -16, z: 8.4 };
  if (distance(pos, goal) < 2.5) return begin(mode);
  walk(goal, () => {
    if (distance(pos, goal) < 2.5) begin(mode);
  });
}
function use(i) {
  if (service) return;
  beep();
  if (ride === "train") {
    go(0, { x: pos.x, z: pos.z + (pos.z < -6 ? -2 : 2) });
    return;
  }
  if (ride === "kart") {
    go(4);
    return;
  }
  if (ride) return;
  stop();
  if (i === 0) board("train");
  if (i === 4) board("kart");
  if (i === 1)
    walk({ x: 12, z: -11.15 }, () => {
      if (distance(pos, { x: 12, z: -11.15 }) < 0.8) begin("slide");
    });
  if (i === 2) walk({ x: pos.x, z: -27 });
  if (i === 3) leap = time;
  if (i === 6)
    menu(
      [
        ["☀️", "起床", () => {}],
        ["🏝️", "沙滩", () => go(2)],
        ["🍚", "海南餐厅", () => go(9)],
      ],
      "午休",
    );
  if (i === 5 || (i >= 7 && i <= 10)) talk(staff.find((h) => h.id === i));
  if (i === 11) talk(staff[0]);
}
act.onclick = () => use(active);
boost.onclick = () => {
  fast = !fast;
  beep(fast ? 910 : 400);
};
const ray = new T.Raycaster();
canvas.onclick = (e) => {
  if (service || ride) return;
  ray.setFromCamera(
    {
      x: (e.clientX / innerWidth) * 2 - 1,
      y: 1 - (e.clientY / innerHeight) * 2,
    },
    cam,
  );
  const hit = ray.intersectObjects(
    [
      ...staff.map((h) => h.p),
      ...pets,
      ...cars,
      kart,
      slide,
      ...sea,
      ...structures.map((s) => s[0]).filter((m) => m.visible),
    ],
    true,
  )[0];
  const ground = ray.ray.intersectPlane(
    new T.Plane(new T.Vector3(0, 1, 0), pos.z < -24.4 ? 0.29 : 0),
    new T.Vector3(),
  );
  if (
    hit &&
    (!ground || hit.distance <= ground.distanceTo(cam.position) + 0.5)
  ) {
    let m = hit.object;
    while (m.parent !== scene) m = m.parent;
    let h = staff.find((h) => h.p === m);
    stop();
    if (h) return talk(h);
    if (pets.includes(m)) return adopt(pets.indexOf(m));
    if (m === slide) return use(1);
    if (cars.includes(m)) return use(0);
    if (m === kart) return use(4);
    if (sea.includes(m)) {
      leap = time;
      return walk(m.position);
    }
    return walk(hit.point);
  }
  if (ground) walk(ground);
};
const slidePath = new T.CatmullRomCurve3(
  [
    [12, 3.48, -8],
    [12, 3.27, -7],
    [11, 1.01, -5],
    [10, 0.81, -4],
    [9.6, -0.53, -3.12],
  ].map((p) => new T.Vector3(...p)),
);
function move(dt) {
  if (!ride) {
    const moving = advance(girl, stepsToWalk, 5.8, dt);
    if (!stepsToWalk.length && arrival) {
      let f = arrival;
      arrival = null;
      f();
    }
    const swim = wet(pos);
    pos.y = swim
      ? (pos.z < -24 ? -0.85 : -0.54) + 0.06 * sin(time * 4)
      : moving
        ? 0.078 * Math.abs(sin(time * 11))
        : 0;
    feet.forEach(
      (f, i) => (f.rotation.x = moving ? 0.62 * sin(time * 12 + i * pi) : 0),
    );
    float.visible = swim;
    float.position.set(pos.x, pos.y + 0.83, pos.z);
  } else {
    elapsed += dt * (fast ? 1.65 : 1);
    float.visible = false;
    if (ride === "train") {
      train(elapsed * 6);
      pos.copy(cars[1].position);
      pos.y = 1.55;
      girl.rotation.y = cars[1].rotation.y;
    } else if (ride === "kart") {
      drive(-pi / 2 + elapsed * 1.13);
      pos.copy(kart.position);
      pos.y = 0.64;
      girl.rotation.y = kart.rotation.y + pi / 2;
    } else {
      girl.rotation.y = 0;
      if (elapsed < 1.65) {
        let f = elapsed / 1.65;
        pos.set(
          12,
          3.48 * f + 0.07 * Math.abs(sin(f * 8 * pi)),
          -11.15 + 3.15 * f,
        );
        feet.forEach(
          (m, i) => (m.rotation.x = 0.52 * sin(f * 8 * pi + i * pi)),
        );
      } else {
        const t = Math.min(1, (elapsed - 1.65) / 1.46);
        pos.copy(slidePath.getPointAt(t * t));
        feet.forEach((m) => (m.rotation.x = -1.14));
        if (t === 1) {
          ride = "";
          splash = time;
          place(girl, pos);
          pos.y = -0.54;
          for (let m of [...ripples, ...drops]) m.position.copy(pos);
        }
      }
    }
  }
  marker.visible = !!stepsToWalk.length;
  marker.scale.setScalar(1 + 0.15 * sin(time * 8));
}
function updatePets(dt) {
  pets.forEach((p, i) => {
    p.visible = !ride;
    if (ride) return;
    if (i === buddy && !service) {
      if (time > nextFollow) {
        nextFollow = time + 0.44;
        const d = distance(p.position, pos);
        if (
          d > 2.23 ||
          (!stepsToWalk.length && Math.abs(p.position.x - pos.x) < 1.34)
        ) {
          let goal = {
            x: pos.x + 1.94 * Math.sign(p.position.x - pos.x || 1),
            z: pos.z + 0.32,
          };
          if (!nav.open(goal, others(p)))
            goal = {
              x: pos.x + (1.92 * (p.position.x - pos.x)) / d,
              z: pos.z + (1.92 * (p.position.z - pos.z)) / d,
            };
          follow = nav.route(p.position, goal, others(p));
        } else follow = [];
      }
      // Leave the next stretch of the child's path free.
      if (
        follow.length &&
        (!stepsToWalk.length || distance(pos, p.position) > 2.6)
      )
        advance(p, follow, 5.5, dt);
    }
    p.position.y =
      (wet(p.position) ? -0.53 : 0) +
      0.035 * sin(time * 4 + i) +
      (i === buddy && time - leap < 1
        ? 0.4 * Math.abs(sin((time - leap) * 10))
        : 0);
    p.rotation.y = Math.atan2(
      pos.x - p.position.x,
      Math.max(1, pos.z - p.position.z),
    );
  });
  shadows.forEach((m, i) => {
    let o = actors[i];
    m.position.copy(o.position);
    m.position.y = 0.014;
    m.visible = o.visible && !ride && !wet(o.position);
  });
}
function water() {
  const t = time - splash;
  ripples.forEach((m, i) => {
    let a = t - i * 0.16;
    m.visible = a >= 0 && a < 1;
    m.position.y = 0.09;
    m.scale.setScalar(0.48 + a * 3.6);
  });
  drops.forEach((m, i) => {
    m.visible = t < 0.8;
    if (m.visible)
      m.position.set(
        9.6 + cos(i * 2.4) * t * 2.8,
        0.1 + sin((t * pi) / 0.8) * (1.35 + 0.4 * cos(i)),
        -3.12 + sin(i * 2.4) * t * 2.8,
      );
  });
  sea.forEach((p, i) => {
    let a = time * 0.64 + i;
    p.position.set(
      i ? cos(a) * 2.3 + ((i % 5) - 2) * 6 : pos.x + 2.1,
      -0.25 +
        0.19 * sin(a * 3) +
        (i === 0 && time - leap < 1 ? 0.8 * sin((time - leap) * pi) : 0),
      i ? -26 - Math.floor(i / 5) * 3.8 + sin(a) : Math.min(-26, pos.z - 0.5),
    );
    p.rotation.y = i ? a + pi / 2 : pi;
    if (actors.some((o) => distance(o.position, p.position) < 1.87))
      p.position.y = -2;
  });
}
function controls() {
  let id = -1;
  if (
    distance(pos, { x: 0, z: 6 }) < 4.5 ||
    (pos.z >= -1 && pos.z <= 4 && pos.x > -14 && pos.x < 1)
  )
    id = 0;
  if (pos.z < -16) id = 2;
  if (pos.z < -24.4) id = 3;
  if (pos.x > 5 && pos.x < 20 && pos.z < 0.3 && pos.z > -12) id = 1;
  if (pos.x < -5 && pos.x > -27 && pos.z > 4 && pos.z < 17) id = 4;
  if (distance(pos, { x: 19, z: 16 }) < 5) id = 6;
  for (let h of staff)
    if (h.id !== 1 && distance(pos, h.p.position) < 4.6) id = h.id;
  if (
    id === 1 &&
    distance(pos, staff[0].p.position) < 3 &&
    time - splash < 7 &&
    splash > 0
  )
    id = 11;
  active = id;
  act.hidden =
    !!service || ride === "slide" || (!ride && (id < 0 || !!arrival));
  boost.hidden = ride !== "kart";
  const [icon, label] = ride
    ? ["⏏️", "下车"]
    : id === 11
      ? ["🛎️", "拿毛巾"]
      : id === 1
        ? ["🛝", "玩滑梯"]
        : id < 0
          ? ["", ""]
          : [places[id][0], places[id][4]];
  if (act.textContent !== icon) {
    act.textContent = icon;
    act.setAttribute("aria-label", label);
  }
}
function update(dt) {
  move(dt);
  updatePets(dt);
  water();
  animateService();
  controls();
  for (const h of staff)
    h.p.rotation.y = Math.max(
      -0.74,
      Math.min(
        0.74,
        Math.atan2(pos.x - h.p.position.x, Math.max(1, pos.z - h.p.position.z)),
      ),
    );
  steam.forEach((m, i) => {
    const t = (time * 0.47 + i / 4) % 1;
    m.position
      .set(1.05 - t * t * 1.6, 3.4 + t * 2.9, 0)
      .applyMatrix4(cars[0].matrixWorld);
    m.scale.setScalar(0.32 * sin(pi * t) ** 0.65);
  });
  const { x, z } = pos;
  for (let [m, u, v, w] of structures)
    m.visible = !(v > z && v < z + 15 && Math.abs(x - u) < w / 2 + 1);
  const portrait = cam.aspect < 1;
  cam.position.set(x, ride ? 7 : 5.18, z + (portrait ? 11 : 8.6));
  cam.rotation.x = ride ? -0.49 : portrait ? -0.312 : -0.37;
  if (ride === "slide") {
    const a = Math.min(1, elapsed * 1.8, (3.11 - elapsed) * 2);
    cam.position.lerp(new T.Vector3(x + 6.4, 6, z + 5.1), a);
    cam.lookAt(x, 1.3 + a * (pos.y - 0.46), z);
  }
  cam.updateMatrixWorld();
}
let last = 0;
renderer.setAnimationLoop((ms) => {
  const dt = Math.min(0.08, (ms - last) / 1000);
  last = ms;
  if (!dialog.open) {
    time += dt;
    update(dt);
    renderer.render(scene, cam);
  }
});
