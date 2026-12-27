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
    [8, -16, 0.89],
    [20, -17, 1],
    [33, -14, 1.2],
    [21, 7, 1],
    [5, 15, 1],
    [16, 23, 1.3],
  ])
    palm(x * s, z, k);
  for (let i = 0; i < 14; i++) bush(s * (3.7 + rand()), 4 + rand() * 9);
  for (let i = 0; i < 8; i++) bush(s * (4 + rand() * 6), -10);
}
function umbrella(x, z, c) {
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
for (let x of [8, 13, 17])
  ring(land, x === 13 ? pink : gold, x, 0.19, -3, 0.58, 0.16);
for (let i = -1; i <= 1; i++)
  tube(
    land,
    i ? gold : 0xff8639,
    [
      [12 + i * 0.53, 3, -8],
      [12 + i * 0.53, 2.8, -7],
      [11 + i * 0.53, 0.6, -5],
      [10 + i * 0.53, 0.4, -4],
    ],
    i ? 0.16 : 0.5,
  );
for (let i = 0; i < 8; i++)
  box(land, teal, 12, 0.18 + i * 0.34, -10 + i * 0.3, 1.5, 0.3, 0.4);
umbrella(16, -9, pink);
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
pets[1].position.set(-10, 0, -1);
pets[2].position.set(5, 0, 30);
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
  ["🏊", "儿童泳池", 9, -3, "玩滑梯"],
  ["🏖️", "沙滩", 0, -20, "下海游泳"],
  ["🐢", "浅海", 0, -27, "和海龟玩"],
  ["🏎️", "卡丁车", -16, 7, "开卡丁车"],
  ["🛎️", "酒店大堂", -10, -1, "办入住"],
  ["🛏️", "海景客房", 19, 15, "睡个午觉"],
  ["🍢", "沙滩烧烤", -25, 30, "烤玉米", "🌽 烤玉米", "🍢 烤蔬菜"],
  ["🦐", "海鲜餐厅", -9, 30, "吃海鲜", "🦐 白灼虾", "🐟 清蒸鱼"],
  ["🍚", "海南餐厅", 5, 30, "尝海南菜", "🍚 海南鸡饭", "🥘 糟粕醋火锅"],
  ["🏰", "城堡餐厅", 29, 30, "吃甜点", "🍰 城堡蛋糕", "🍮 芒果布丁"],
];
const names = ["小兔", "小熊", "小猫"],
  icons = ["🐰", "🐻", "🐱"];
let ride = "",
  progress = 0,
  buddy = -1,
  target,
  active = -1,
  time = 0,
  jump = 0,
  muted = false,
  audio,
  timer;
const dialog = $("dialog"),
  act = $("#act"),
  stick = $("#stick");
function note(s) {
  $("#toast").textContent = s;
  $("#toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").hidden = true), 2400);
}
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
function menu(title, options, info = "") {
  reset();
  $("h2").textContent = title;
  $("#info").innerHTML = info;
  let list = $("#choices");
  list.replaceChildren();
  options.forEach(([emoji, name, fn]) => {
    let b = document.createElement("button");
    b.innerHTML = "<em>" + emoji + "</em>" + name;
    b.onclick = () => {
      dialog.close();
      beep();
      fn();
    };
    list.append(b);
  });
  dialog.showModal();
  dialog.scrollTop = 0;
}
$("#close").onclick = () => dialog.close();
$("#help").onclick = () =>
  menu(
    "今天想去哪儿？",
    [],
    '<p>拖左下摇杆，或用方向键走路。<br>点地面也能走，点路牌就能到。<br>靠近小动物，点右下按钮邀请它。<br>按空格键也能互动。坐车再点就下车。</p><a href="../../">返回游戏厅</a>',
  );
function go(i) {
  reset();
  ride = "";
  train(0);
  drive(-pi / 2);
  let [, , x, z] = places[i];
  girl.position.set(x, 0, z);
  girl.rotation.y = 0;
  if (buddy >= 0) pets[buddy].position.set(x + 1.4, 0, z);
}
$("#map").onclick = () =>
  menu(
    "三亚 · 瑞吉度假地图",
    places.map(([e, n], i) => [e, n, () => go(i)]),
  );
const tags = [];
for (let [i, x, y, z] of [
  [0, innerWidth < 600 ? -2.2 : -3.9, 3.6, 1],
  [1, 10, 3.7, -6],
  [2, 0, 1.45, -17],
  [4, -16, 2, 6],
  [5, -10, 3, -3],
  [6, 19, 3, 13],
  ...[7, 8, 9, 10].map((i) => [i, places[i][2], 3.3, 27]),
]) {
  let b = document.createElement("button");
  b.className = "tag";
  b.textContent = places[i][0] + " " + places[i][1];
  b.onclick = () => {
    beep();
    go(i);
    if (i === 0 || i === 4 || i >= 7) use(i);
  };
  document.body.append(b);
  tags.push([b, new T.Vector3(x, y, z), i]);
}
function use(i) {
  beep(i === 0 ? 390 : 610);
  if (ride) {
    if (ride === "train") {
      const { x, z } = girl.position;
      go(0);
      girl.position.set(x, 0, z + (z < -6 ? -2 : 2));
      if (buddy >= 0) pets[buddy].position.copy(girl.position);
    } else go(ride === "kart" ? 4 : 1);
    return;
  }
  if (i >= 11) {
    let n = i - 11;
    buddy = buddy === n ? -1 : n;
    note(names[n] + (buddy < 0 ? "在这里等你" : "跟你一起玩！"));
    jump = time;
    return;
  }
  if (i < 0) {
    $("#map").click();
    return;
  }
  if ([0, 1, 4].includes(i)) {
    go(i);
    ride = i === 0 ? "train" : i === 4 ? "kart" : "slide";
    progress = 0;
    if (i === 4) note("摇杆往上加速，往下减速");
    return;
  }
  if (i === 2) {
    go(3);
    note("套好泳圈，和海龟一起游！");
    return;
  }
  if (i === 3) {
    jump = time;
    note("🐢 小海龟来和你碰鼻子啦！");
    return;
  }
  if (i === 5) {
    menu("🛎️ 欢迎入住瑞吉", [
      ["🔑", "去海景房", () => go(6)],
      [
        "🐻",
        "请小熊带路",
        () => {
          buddy = 1;
          go(6);
        },
      ],
      ["🚂", "去车站", () => go(0)],
    ]);
    return;
  }
  if (i === 6) {
    menu(
      "🌙 海风轻轻吹",
      [
        ["☀️", "睡醒啦", () => note("伸个懒腰，出发！")],
        ["🏖️", "去沙滩", () => go(2)],
        ["🍚", "去吃饭", () => go(9)],
      ],
      "<p>💤　🛏️　💤</p>",
    );
    return;
  }
  let p = places[i];
  menu(
    p[1],
    p.slice(5).map((d) => [
      d.split(" ")[0],
      d.split(" ")[1],
      () =>
        menu(
          "谁来尝尝" + d.split(" ")[1] + "？",
          names.map((n, k) => [
            icons[k],
            n,
            () => {
              buddy = k;
              go(i);
              jump = time;
              let snack = document.createElement("div");
              snack.textContent = d.split(" ")[0];
              snack.style.cssText =
                "position:fixed;font-size:42px;left:50%;top:51%;pointer-events:none";
              document.body.append(snack);
              snack.animate(
                [
                  { transform: "translate(-80px,-55px)" },
                  { transform: "translate(55px,-105px)" },
                  { transform: "translate(75px,0) scale(.1)" },
                ],
                { duration: 920 },
              ).onfinish = () => snack.remove();
              note(icons[k] + " 啊呜！" + d + " 真香！");
            },
          ]),
        ),
    ]),
  );
}
act.onclick = () => use(active);
let dx = 0,
  dz = 0,
  keys = {},
  pointer;
function reset() {
  dx = dz = 0;
  keys = {};
  pointer = null;
  target = null;
  $("#stick b").style.transform = "";
}
function steer(e) {
  if (pointer !== e.pointerId) return;
  let r = stick.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    z = e.clientY - r.top - r.height / 2,
    l = Math.max(Math.hypot(x, z), r.width * 0.29);
  dx = x / l;
  dz = z / l;
  target = null;
  $("#stick b").style.transform =
    "translate(" + dx * r.width * 0.29 + "px," + dz * r.width * 0.29 + "px)";
}
stick.onpointerdown = (e) => {
  pointer = e.pointerId;
  stick.setPointerCapture(pointer);
  steer(e);
};
stick.onpointermove = steer;
stick.onlostpointercapture = reset;
window.onblur = reset;
window.onkeydown = (e) => {
  if (dialog.open || e.repeat) return;
  if (e.code === "Space") {
    e.preventDefault();
    act.click();
  } else {
    keys[e.code] = 1;
    target = null;
  }
};
window.onkeyup = (e) => (keys[e.code] = 0);
canvas.onpointerdown = (e) => {
  if (ride) return;
  let ray = new T.Raycaster();
  ray.setFromCamera(
    {
      x: (e.clientX / innerWidth) * 2 - 1,
      y: 1 - (e.clientY / innerHeight) * 2,
    },
    cam,
  );
  let hit = ray.intersectObjects([...pets, ...cars, kart], true)[0];
  if (hit) {
    let m = hit.object;
    while (m.parent !== scene) m = m.parent;
    let i = pets.indexOf(m);
    use(i >= 0 ? 11 + i : m === kart ? 4 : 0);
    return;
  }
  target = ray.ray.intersectPlane(
    new T.Plane(new T.Vector3(0, 1, 0), 0),
    new T.Vector3(),
  );
};
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight);
}
resize();
window.onresize = resize;
function update(dt) {
  let pos = girl.position,
    { x, z } = pos;
  let a =
      dx + !!(keys.ArrowRight || keys.KeyD) - !!(keys.ArrowLeft || keys.KeyA),
    b = dz + !!(keys.ArrowDown || keys.KeyS) - !!(keys.ArrowUp || keys.KeyW);
  if (target) {
    a = target.x - x;
    b = target.z - z;
    if (Math.hypot(a, b) < 0.18) {
      target = null;
      a = b = 0;
    }
  }
  let l = Math.hypot(a, b),
    step = (dt * 5.7) / Math.max(l, 1);
  if (target && l < 1) step = (dt * 5.7) / l;
  let swim = false;
  if (!ride) {
    x = T.MathUtils.clamp(x + a * step, -39, 39);
    z = T.MathUtils.clamp(z + b * step, -34, 33);
    if (l) girl.rotation.y = Math.atan2(a, b);
    swim = z < -24.4 || (x > 6.5 && x < 19.5 && z < -1 && z > -9);
    pos.set(
      x,
      swim
        ? (z < -24 ? -0.85 : -0.54) + 0.06 * sin(time * 4)
        : l
          ? 0.07 * Math.abs(sin(time * 10))
          : 0,
      z,
    );
  } else {
    progress += dt * (ride === "kart" ? Math.max(0.45, 1 - b * 0.65) : 1);
    if (ride === "train") {
      train(progress * 6);
      let m = cars[1];
      pos.copy(m.position);
      pos.y = 1.12;
      girl.rotation.y = m.rotation.y;
    } else if (ride === "kart") {
      let t = -pi / 2 + progress * 1.13;
      drive(t);
      pos.copy(kart.position);
      pos.y = 0.42;
      girl.rotation.y = kart.rotation.y + pi / 2;
    } else {
      let t = Math.min(1, progress / 2);
      pos.set(12 - 2 * t, 3.45 - 3.6 * t * t, -8 + 5 * t);
      girl.rotation.y = 0;
      if (t === 1) {
        ride = "";
        note("💦 哗啦！");
      }
    }
    x = pos.x;
    z = pos.z;
  }
  float.visible = swim;
  float.position.set(x, pos.y + 0.83, z);
  feet.forEach(
    (f, i) => (f.rotation.x = l && !ride ? 0.6 * sin(time * 12 + i * pi) : 0),
  );
  let nearest = Infinity,
    id = -1;
  places.forEach(([, , u, v], i) => {
    let d = Math.hypot(x - u, z - v);
    if (d < nearest) {
      nearest = d;
      id = i;
    }
  });
  if (z < -24.4) id = 3;
  else if (swim) id = 1;
  else if (z < -16) id = 2;
  else if (z > 26)
    id = [7, 8, 9, 10].sort(
      (a, b) => Math.abs(places[a][2] - x) - Math.abs(places[b][2] - x),
    )[0];
  else if (id === 3) id = 2;
  else if (nearest > 6 && !(z >= 0 && z < 5 && x > -11 && x < 1)) id = -1;
  else if (z >= 0 && z < 5 && x > -11 && x < 1) id = 0;
  $("#zone").textContent = "三亚 · " + (places[id]?.[1] || "椰林花园");
  pets.forEach((p, i) => {
    if (buddy === i) {
      p.position.lerp(
        new T.Vector3(x + 1.45, pos.y, z + 0.3),
        Math.min(1, dt * 5),
      );
      p.visible = !ride;
    } else p.visible = true;
    p.position.y =
      (buddy === i && swim ? -0.52 : 0) +
      0.04 * Math.sin(time * 4 + i) +
      (time - jump < 1 && buddy === i
        ? 0.46 * Math.abs(sin((time - jump) * 10))
        : 0);
    p.rotation.y = Math.atan2(x - p.position.x, Math.max(1, z - p.position.z));
    if (
      !swim &&
      id !== 5 &&
      buddy !== i &&
      Math.hypot(x - p.position.x, z - p.position.z) < 1.9 &&
      !(id >= 7)
    )
      id = i + 11;
  });
  shadows.forEach((m, i) => {
    let o = [girl, ...pets][i];
    m.position.copy(o.position);
    m.position.y = 0.014;
    m.visible = o.visible && !ride && o.position.y >= -0.05;
  });
  sea.forEach((p, i) => {
    let t = time * 0.64 + i;
    p.position.set(
      i ? cos(t) * 3 + ((i % 5) - 2) * 5 : x + 1.65,
      -0.25 +
        0.19 * sin(t * 3) +
        (i === 0 && time - jump < 1 ? 0.8 * sin((time - jump) * pi) : 0),
      i ? -28 + 3 * sin(t) : Math.min(-26, z - 0.5),
    );
    p.rotation.y = i ? t + pi / 2 : pi;
  });
  steam.forEach((m, i) => {
    let t = (time * 0.47 + i / 4) % 1;
    m.position
      .set(1.05 - t * t * 1.6, 3.4 + t * 2.9, 0)
      .applyMatrix4(cars[0].matrixWorld);
    m.scale.setScalar(0.32 * sin(pi * t) ** 0.65);
  });
  let label = ride
    ? ride === "slide"
      ? "💦 回泳池"
      : "👋 下车"
    : id < 0
      ? "🗺️ 去哪里"
      : id >= 11
        ? icons[id - 11] + " 邀请" + names[id - 11]
        : places[id][0] + " " + places[id][4];
  if (act.textContent !== label) act.textContent = label;
  active = id;
  for (let [m, u, v, w] of structures)
    m.visible = !(v > z - 0.6 && v < z + 15 && Math.abs(x - u) < w / 2 + 1);
  let distance = cam.aspect < 1 ? 12 : 9;
  cam.position.set(x, 4.45 + (ride ? 2 : 0), z + distance);
  cam.rotation.x = ride ? -0.46 : cam.aspect < 1 ? -0.225 : -0.292;
  cam.updateMatrixWorld();
  let rects = [];
  for (let [el, v, i] of tags) {
    let q = v.clone().project(cam),
      u = ((q.x + 1) * innerWidth) / 2,
      h = ((1 - q.y) * innerHeight) / 2;
    let hide =
      ride ||
      q.z > 1 ||
      u < 54 ||
      u > innerWidth - 54 ||
      h < 104 ||
      h > innerHeight * 0.72 ||
      v.distanceTo(pos) > 26 ||
      rects.some(([a, b]) => Math.abs(a - u) < 114 && Math.abs(b - h) < 45);
    el.style.display = hide ? "none" : "flex";
    if (!hide) {
      rects.push([u, h]);
      el.style.left = u + "px";
      el.style.top = h + "px";
    }
  }
}
let last = 0;
renderer.setAnimationLoop((ms) => {
  let dt = Math.min(0.08, (ms - last) / 1000);
  last = ms;
  if (!dialog.open) {
    time += dt;
    update(dt);
    renderer.render(scene, cam);
  }
});
