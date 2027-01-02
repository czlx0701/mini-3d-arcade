import { landing, createVisit } from "./island-visit.js";
import {
  sky,
  reflections,
  asphalt,
  sand,
  timber,
  movingShadows,
} from "./daylight.js";
import { createTurtle } from "./turtle.mjs";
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
scene.fog = new T.FogExp2(0xc1e7f6, 0.014);
const sun = new T.DirectionalLight(0xffebcc, 2.98);
const sunlight = new T.Vector3(-19, 34, -25).normalize();
sun.target.position.set(-11, 0, 4);
sun.position.copy(sun.target.position).addScaledVector(sunlight, 94);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -68,
  right: 68,
  top: 59,
  bottom: -59,
  near: 8,
  far: 185,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.029;
sun.shadow.bias = -0.00009;
sun.shadow.intensity = 0.86;
scene.add(sun, sun.target, new T.HemisphereLight(0xe1f2ff, 0xffe2c9, 1.94));
sky(scene, sunlight);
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
  if (!mats.has(c)) {
    const woodGrain = [wood, 0xa16038, 0x834a29, 0x703925].includes(c);
    const roughness = c === 0xffe19d ? 1 : woodGrain ? 0.58 : 0.8;
    mats.set(c, new T.MeshStandardMaterial({ color: c, roughness }));
  }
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

// Hand-painted surfaces repeat in world units. The irregular pavers use one draw per road.
function tileTexture(draw, size = 512) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
const travertine = tileTexture((ctx, n) => {
  ctx.fillStyle = "#c89d74";
  ctx.fillRect(0, 0, n, n);
  for (let row = 0; row < 6; row++)
    for (let col = -1; col < 4; col++) {
      const x = (col + (row % 2) * 0.5) * 128,
        y = (row * n) / 6;
      ctx.fillStyle = ["#ffdfae", "#ffebc4", "#ffe2b7", "#ffebc6", "#ffdfb7"][
        Math.floor(rand() * 5)
      ];
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, 126, n / 6 - 2, 6);
      ctx.fill();
      ctx.strokeStyle = "#fff6d9";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  for (let i = 0; i < 5700; i++) {
    ctx.fillStyle = rand() < 0.5 ? "#a46e371a" : "#fff9dd69";
    ctx.fillRect(rand() * 512, rand() * 512, rand() * 4, 1.5);
  }
});
const lawn = tileTexture((ctx, n) => {
  ctx.fillStyle = "#78b652";
  ctx.fillRect(0, 0, n, n);
  for (let i = 0; i < 2000; i++) {
    let x = rand() * n,
      y = rand() * n;
    ctx.fillStyle = ["#d8fa6630", "#28824240", "#b3de4b38"][i % 3];
    ctx.beginPath();
    ctx.ellipse(x, y, rand() * 13 + 1, rand() * 4 + 2, rand(), 0, pi * 2);
    ctx.fill();
  }
  const grassSeed = seed;
  const blades = ctx.getImageData(0, 0, n, n);
  for (let i = 0; i < blades.data.length; i += 4) {
    const f = 1 + 0.28 * (rand() - 0.5);
    for (let j = 0; j < 3; j++) blades.data[i + j] *= f;
  }
  ctx.putImageData(blades, 0, 0);
  seed = grassSeed;
});
const receivers = [];
function surface(x, z, w, d, map, h, repeat) {
  const tex = map.clone();
  tex.repeat.set(w / repeat, d / repeat);
  const m = put(
    land,
    new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshStandardMaterial({
        map: tex,
        roughness: map === lawn ? 1 : 0.63,
        bumpMap: tex,
        bumpScale: map === lawn ? 0.44 : 0.24,
      }),
    ),
    x,
    h,
    z,
  );
  receivers.push(m.material);
  m.rotation.x = -pi / 2;
  m.receiveShadow = true;
}
surface(-12, 16, 116, 70, lawn, -0.06, 8);
const beach = sand();
const strand = put(
  land,
  new T.Mesh(new T.PlaneGeometry(88, 9), beach),
  0,
  -0.04,
  -20,
);
strand.rotation.x = -pi / 2;
strand.receiveShadow = true;
// Plane UVs run towards the sea. Put the dark, reflective strip there.
for (const map of [beach.map, beach.roughnessMap]) {
  map.repeat.y = -1;
  map.offset.y = 1;
}
surface(0, 8, 6, 51, travertine, 0, 6);
surface(0, 1, 88, 5, travertine, 0.002, 6);
surface(0, 30, 88, 6, travertine, 0.002, 6);
surface(0, -12, 80, 4, travertine, 0.002, 6);
surface(22, 16.65, 32, 7.2, travertine, 0.008, 6);
surface(31.5, 9, 12.9, 14, travertine, 0.006, 6);
surface(5, 16, 5, 4, travertine, 0.007, 6);
surface(-18, -1.74, 26, 2.52, travertine, 0.004, 6);
const shadeMap = tileTexture((ctx, n) => {
  let g = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  for (let [t, a] of [
    [0, 0.65],
    [0.32, 0.48],
    [0.64, 0.18],
    [1, 0],
  ])
    g.addColorStop(t, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, n, n);
}, 64);
const contactMat = new T.MeshBasicMaterial({
  color: 0x472334,
  map: shadeMap,
  transparent: true,
  depthWrite: false,
  opacity: 0.6,
});
const disc = new T.PlaneGeometry();
function shade(p, x, y, z, w, d) {
  const m = put(p, new T.Mesh(disc, contactMat), x, y, z);
  m.rotation.x = -pi / 2;
  m.scale.set(w, d, 1);
  return m;
}

// Distant headlands descend to a narrow belt of pale sand.
for (let side of [-1, 1]) {
  for (let i = 0; i < 12; i++) {
    let x = side * (27 + i * 4.3),
      z = -68 + sin(i * 2) * 4,
      y = 2 + Math.pow(sin(i * 0.67), 2) * 4;
    ball(land, 0xffdd98, x, -0.79, z, 7, 1.01, 6);
    ball(land, i % 2 ? 0x159473 : 0x138571, x, -0.8, z, 5.9, y, 5);
    for (let k = 0; k < 7; k++)
      ball(
        land,
        k % 2 ? 0x2f9b45 : 0x63c13b,
        x + k * 0.79 - 2,
        0,
        z + 3,
        1.3,
        1 + rand(),
        1.5,
      );
  }
  for (let i = 0; i < 18; i++) {
    let z = 34 - i * 3.25,
      x = side * ((side < 0 && z >= -1 ? 68 : 44) + rand() * 2);
    ball(
      land,
      i % 2 ? 0x2f9855 : 0x40b253,
      x,
      -0.44,
      z,
      4,
      1.6 + rand() * 3.25,
      4,
    );
  }
  for (let z of [-9, 3, 15, 28])
    palmBorder(side * (side < 0 && z > 0 ? 66 : 42), z);
}
function palmBorder(x, z) {
  cyl(land, wood, x, 2.71, z, 0.331, 6, 0.239);
  for (let i = 0; i < 11; i++) {
    let f = ball(
      land,
      i % 2 ? 0x3fbc55 : 0x19884a,
      x + cos(i * 2.4) * 1.56,
      5.74 + sin(i),
      z + sin(i * 2.4) * 1.56,
      2.4,
      0.278,
      0.612,
    );
    f.rotation.y = -i * 2.4;
  }
}
for (let [x, z, c] of [
  [-13, -43, 0xff5d48],
  [9, -41, 0x07938c],
  [26, -46, 0xec4763],
]) {
  let p = group(land, x, -0.32, z);
  p.rotation.y = 0.24;
  const hull = new T.Shape();
  hull.moveTo(-1.93, 0.686);
  hull.bezierCurveTo(-1.5, -0.46, 1.06, -0.62, 1.964, 0.686);
  hull.closePath();
  mesh(
    p,
    new T.ExtrudeGeometry(hull, {
      depth: 0.873,
      bevelThickness: 0.07,
      bevelSize: 0.056,
      bevelSegments: 2,
    }),
    c,
    0,
    0,
    -0.436,
  );
  box(p, white, 0, 0.727, 0, 4, 0.11, 1.16);
  for (let j = -1; j <= 1; j++)
    ball(p, white, j * 0.605, 0.405, 0.53, 0.108, 0.108, 0.03);
  cyl(p, wood, 0, 2.712, 0, 0.044, 4.34);
  for (let side of [-1, 1]) {
    const sail = new T.Shape();
    sail.moveTo(0.072, 0.94);
    sail.lineTo(1.78, 0.94);
    sail.quadraticCurveTo(0.95, 2.42, 0.072, side < 0 ? 4.58 : 3.78);
    sail.closePath();
    const m = mesh(
      p,
      new T.ExtrudeGeometry(sail, { depth: 0.02, bevelEnabled: false }),
      side < 0 ? white : 0xffb824,
      0,
      0,
      0,
    );
    if (side < 0) m.rotation.y = pi;
  }
  const flag = new T.Shape();
  flag.moveTo(0, 4.88);
  flag.lineTo(-0.81, 4.65);
  flag.lineTo(0, 4.48);
  flag.closePath();
  mesh(
    p,
    new T.ExtrudeGeometry(flag, { depth: 0.045, bevelEnabled: false }),
    red,
    0,
    0,
    0,
  );
}

// Curved fronds with a raised midrib, tapered leaflets and a lime-green sunlit edge.
function bladeGeometry(palm) {
  const v = [],
    colors = [],
    index = [];
  function add(x, y, z, t) {
    v.push(x, y, z);
    colors.push(0.36 + t * 0.64, 0.54 + t * 0.46, 0.42 + 0.55 * t);
  }
  const n = palm ? 18 : 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      b = Math.sin(pi * t) ** 0.67,
      w = b * (palm ? 0.56 : 0.27);
    let h =
      sin(pi * t * 0.89) * (palm ? 1.12 : 0.51) + t * (palm ? -0.49 : 0.32);
    let a = t * (palm ? 3.46 : 0.81);
    add(a, h, 0, 0.45 + t * 0.55);
    for (const side of [-1, 1]) {
      add(a + 0.14 * b, h - 0.075 * b, side * w * 0.39, 0.3 + 0.52 * t);
      add(a + 0.39 * b, h - 0.24 * b, side * w, 0.55 + 0.43 * t);
    }
    if (i === n) continue;
    let j = i * 5;
    for (let [u, l] of [
      [0, 1],
      [1, 2],
      [3, 0],
      [4, 3],
    ])
      index.push(j + u, j + u + 5, j + l, j + l, j + u + 5, j + l + 5);
    if (palm && i % 3 === 1) for (let k of [2, 4]) v[3 * (j + k)] -= 0.26 * b;
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const frond = bladeGeometry(true),
  leaf = bladeGeometry(false);
const greens = [0x258b50, 0x58bb40, 0x92d139, 0x1fa868, 0x88c925].map(
  (color) =>
    new T.MeshStandardMaterial({
      color,
      side: T.DoubleSide,
      vertexColors: true,
    }),
);
function foliage(p, g, i) {
  const m = put(p, new T.Mesh(g, greens[i]), 0, 0, 0);
  m.receiveShadow = m.castShadow = true;
  return m;
}
const palms = [];
function palm(x, z, k = 1) {
  nav.block(x, z, 1.36 * k, 1.36 * k);
  const p = group(scene, x, -0.05, z);
  palms.push(p);
  p.rotation.y = rand() * 6;
  p.scale.setScalar(k);
  shade(land, x, 0.012, z, 2.6, 2.3);
  for (let i = 0; i < 18; i++) {
    let t = i / 18,
      r = 0.18 + 0.115 * (1 - t) ** 3;
    let trunk = cyl(
      p,
      [0x9f5930, 0xb96e3d, 0xce8546][i % 3],
      0.45 * t * t,
      t * 5 + 0.14,
      0,
      r + 0.03,
      0.3,
      r,
      12,
    );
    trunk.rotation.z = -0.18 * t;
  }
  let head = group(p, 0.45, 4.96, 0);
  for (let i = 0; i < 15; i++) {
    const f = foliage(head, frond, i < 7 ? i % 2 : (i % 3) + 1);
    f.rotation.order = "YXZ";
    f.rotation.y = i * 2.4;
    f.rotation.z = i * 0.067 - 0.31;
    f.scale.setScalar(1.22 - i * 0.034);
  }
  for (let i = 0; i < 6; i++)
    ball(
      head,
      i % 2 ? 0x8c4e22 : 0xc38033,
      0.34 * cos(i * 2.4),
      -0.3 + rand() * 0.23,
      0.34 * sin(i * 2.4),
      0.245,
      0.29,
      0.245,
    );
}
function bush(x, z) {
  const p = group(land, x, -0.07, z);
  shade(land, x, 0.009, z, 2.8, 2.4);
  for (let j = 0; j < 12; j++) {
    const m = foliage(p, leaf, [0, 1, 3, 4][j % 4]);
    m.rotation.order = "YXZ";
    m.rotation.y = 2.4 * j;
    m.rotation.z = j * 0.095 - 0.42;
    m.scale.setScalar(0.7 + rand() * 0.49);
  }
  for (let j = 0; j < 3; j++) {
    const f = group(p, rand() - 0.5, 0.58 + rand() * 0.49, rand() * 0.6);
    f.rotation.set(-rand() * 0.96, rand() - 0.5, rand() * 2);
    for (let i = 0; i < 5; i++) {
      let angle = (i * 2 * pi) / 5;
      const petal = ball(
        f,
        [0xff5275, 0xfff9de, 0xff8b21, 0xf12750][
          Math.floor(x + z + 200 + j) % 4
        ],
        0.115 * sin(angle),
        0.115 * cos(angle),
        0,
        0.092,
        0.142,
        0.057,
      );
      petal.rotation.z = -angle;
      petal.rotation.x = 0.41;
    }
    ball(f, 0xffba19, 0, 0, 0.062, 0.075);
  }
}
for (let s of [-1, 1]) {
  for (const [x, z, k] of [
    [5.95, 6, 1.15],
    [5, -5, 1],
    [8, -13.4, 0.89],
    [20, -13.5, 1],
    [32, -12.6, 1.2],
    [36, s < 0 ? 11 : 7, 1],
    [s < 0 ? 6 : 6.5, s < 0 ? 19.7 : 20.6, 1],
    [16, 23, 1.3],
  ])
    palm(x * s, z, k);
  for (let i = 0; i < 16; i++)
    bush(s * (3.5 + rand() * (s < 0 ? 0.12 : 0.97)), 4 + i * 0.61);
  for (let i = 0; i < 9; i++) bush(s * (4 + i * 0.74), -9.95);
  for (let i = 0; i < 11; i++) bush(s * (9 + i * 1.3), s > 0 ? 20.45 : 18.9);
  for (let z = 4; z < 14; z += 0.48)
    box(land, 0xce9460, s * 3.08, 0.023, z, 0.172, 0.18, 0.459);
}
for (let x of [-36, -17, 14, 21, 37]) palm(x, 23, 1.09);
for (let x of [-32, -18, 13, 21, 36]) {
  for (let i = 0; i < 6; i++) bush(x + rand() * 0.77, 21.6 + i * 0.91);
}
for (let x = -37; x <= 37; x += 2.4) bush(x, 36);

import { buildResort } from "./hotel.js";
const { structures, jets } = buildResort({
  T,
  scene,
  group,
  put,
  nav,
  box,
  mesh,
  ball,
  cyl,
  ring,
  tube,
  land,
  pi,
  cos,
  sin,
  white,
  red,
  gold,
  teal,
  ink,
  wood,
  pink,
});
// The west loop frames a palm garden. Leave the full kerb width clear.
for (const [x, z, k] of [
  [-51, 24, 1.3],
  [-48, 27, 0.86],
  [-54, 21, 1],
  [-45, 15, 1.1],
  [-53, 12, 0.84],
  [-46, 1, 1.14],
  [-56, 2, 1.32],
  [-63, 21, 1],
])
  palm(x, z, k);
for (let i = 0; i < 36; i++) {
  const a = (i * pi) / 18;
  bush(-50.5 + 5.1 * cos(a), 23 + 7.1 * sin(a));
}
for (let i = 0; i < 16; i++) {
  const x = -66 + 1.75 * i;
  bush(x, 39.6);
  ball(land, i % 2 ? 0x309764 : 0x56b35c, x, -0.3, 43, 3, 2 + sin(i), 3);
}
for (const [x, z, color, turn] of [
  [-13.5, 6, teal, 0],
  [-59.5, 20, 0xf46552, pi / 2],
  [-40, 6, 0x198fbd, 0],
]) {
  const gate = group(land, x, 0, z);
  gate.rotation.y = turn;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      cyl(
        gate,
        i % 2 ? white : color,
        0,
        0.32 + 0.62 * i,
        s * 2.23,
        0.118,
        0.62,
      );
    ball(gate, gold, 0, 3.98, s * 2.23, 0.19);
    nav.block(x + s * 2.23 * sin(turn), z + s * 2.23 * cos(turn), 0.22, 0.22);
  }
  box(gate, color, 0, 3.61, 0, 0.33, 0.58, 4.73);
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 2; j++)
      box(
        gate,
        (i + j) % 2 ? white : ink,
        0,
        3.5 + 0.22 * j,
        (i - 6.5) * 0.28,
        0.35,
        0.22,
        0.28,
      );
}
import { buildTrack, point, heading, lapLength } from "./track.js";
const paving = asphalt();
buildTrack(T, scene, white, red, paving);
for (let i = 0; i < 10; i++)
  for (let j = 0; j < 2; j++)
    box(
      land,
      (i + j) % 2 ? white : ink,
      -16 + j * 0.36,
      0.05,
      4.47 + i * 0.36,
      0.36,
      0.02,
      0.36,
    );

const kart = group(),
  rubber = 0x202132,
  brass = 0xffbf45;
function axle(p, c, x, y, z, r, h) {
  const m = cyl(p, c, x, y, z, r, h);
  m.rotation.x = pi / 2;
  return m;
}
function rim(p, c, x, y, z, r, t) {
  let m = ring(p, c, x, y, z, r, t);
  m.rotation.x = 0;
  return m;
}
shade(kart, 0, 0.09, 0, 3.7, 2.15);
box(kart, rubber, 0, 0.33, 0, 2.05, 0.26, 1.27);
ball(kart, red, 0.7, 0.588, 0, 0.596, 0.31, 0.57);
box(kart, ink, -0.41, 0.67, 0, 0.19, 0.87, 0.8).rotation.z = 0.2;
ball(kart, 0x483545, -0.11, 0.59, 0, 0.43, 0.117, 0.455);
tube(
  kart,
  ink,
  [
    [0.69, 0.51, 0],
    [0.54, 0.93, 0],
    [0.49, 1.23, 0],
  ],
  0.043,
);
rim(kart, ink, 0.49, 1.2, 0, 0.26, 0.046).rotation.y = -1.21;
for (const s of [-1, 1]) {
  for (const x of [-0.72, 0.72]) {
    axle(kart, rubber, x, 0.404, s * 0.697, 0.349, 0.295);
    rim(kart, rubber, x, 0.404, s * 0.817, 0.297, 0.055);
    axle(kart, brass, x, 0.404, s * 0.864, 0.212, 0.031);
    axle(kart, ink, x, 0.404, s * 0.889, 0.14, 0.02);
    axle(kart, white, x, 0.404, s * 0.909, 0.065, 0.027);
  }
  ball(kart, red, -0.03, 0.569, s * 0.583, 0.433, 0.285, 0.134);
  axle(kart, white, 0, 0.63, s * 0.701, 0.159, 0.017);
  axle(kart, red, 0, 0.63, s * 0.714, 0.101, 0.017);
  box(kart, gold, -0.933, 0.792, s * 0.431, 0.094, 0.865, 0.092);
  ball(kart, white, 1.143, 0.577, s * 0.223, 0.084, 0.098, 0.127);
}
box(kart, red, -0.96, 1.234, 0, 0.314, 0.089, 1.53);
tube(
  kart,
  rubber,
  [
    [1, 0.46, -0.621],
    [1.26, 0.41, -0.426],
    [1.29, 0.41, 0.426],
    [1, 0.46, 0.621],
  ],
  0.063,
);
for (let s of [-1, 1]) {
  let x = s < 0 ? -30 : -10,
    z = 11;
  cyl(land, white, x, 1.57, z, 0.051, 3.31);
  ball(land, brass, x, 3.29, z, 0.12);
  for (let k = 0; k < 6; k++)
    for (let j = 0; j < 4; j++)
      box(
        land,
        (k + j) % 2 ? white : ink,
        x + 0.126 + k * 0.252,
        3 - j * 0.256,
        z + 0.13 * sin(k),
        0.26,
        0.26,
        0.147,
      );
  nav.block(x, z, 0.14, 0.14);
}

function drive(t) {
  let [x, z] = point(t);
  kart.position.set(x, 0, z);
  kart.rotation.y = heading(t, 0.8);
}
drive(0);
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

for (let d = 0; d < length; d += 0.645) {
  const g = group(land);
  rail(g, d);
  box(g, 0x8e4a2d, 0, 0.045, 0, 0.258, 0.099, 1.965);
  for (const s of [-1, 1]) {
    box(g, 0x463438, 0, 0.121, s * 0.651, 0.687, 0.116, 0.136);
    box(g, 0x9d958e, 0, 0.185, s * 0.651, 0.682, 0.021, 0.146);
    box(g, 0x332333, 0, 0.107, s * 0.848, 0.078, 0.048, 0.081);
  }
}
const cars = [],
  wheels = [],
  rods = [];
for (let j = 0; j < 3; j++) {
  const p = group(),
    paint = [0xdb2925, 0x008d91, 0xf58b19][j],
    trim = 0x074856;
  cars.push(p);
  shade(p, 0, 0.014, 0, 5.4, 3.24);
  box(p, ink, 0, 0.793, 0, 3.57, 0.235, 1.584);
  box(p, paint, 0, 1.019, 0, 3.34, 0.335, 1.59);
  box(p, brass, 0, 1.134, 0, 3.39, 0.056, 1.62);
  box(p, trim, 0, 1.19, 0, 3.55, 0.071, 1.78);
  const cab = j ? 0 : -0.946,
    w = j ? 1.439 : 0.647;
  for (let s of [-1, 1]) {
    for (let x of [-1.114, 0, 1.114]) {
      let wheel = group(p, x, 0.656, s * 0.809);
      wheel.userData.animated = true;
      wheels.push(wheel);
      axle(wheel, rubber, 0, 0, 0, 0.471, 0.14);
      axle(wheel, trim, 0, 0, s * 0.073, 0.401, 0.045);
      rim(wheel, paint, 0, 0, s * 0.102, 0.354, 0.048);
      rim(wheel, brass, 0, 0, s * 0.108, 0.41, 0.018);
      for (let i = 0; i < 5; i++)
        box(wheel, paint, 0, 0, s * 0.103, 0.049, 0.673, 0.04).rotation.z =
          (i * pi) / 5;
      axle(wheel, brass, 0, 0, s * 0.157, 0.127, 0.074);
      axle(wheel, ink, 0, 0, s * 0.191, 0.073, 0.046);
    }
    const rod = group(p, 0, 0.656, s * 1.036);
    rod.userData.animated = true;
    rods.push(rod);
    box(rod, 0xbcc8cb, 0, 0, 0, 2.24, 0.074, 0.048);
    for (let x of [-1.114, 0, 1.114])
      axle(rod, brass, x, 0, s * 0.037, 0.069, 0.034);
    for (let i = 0; i < 9; i++)
      axle(p, brass, -1.51 + i * 0.377, 0.995, s * 0.8, 0.025, 0.033);
    for (let x of [cab - w, cab + w]) {
      cyl(p, brass, x, 2.01, s * 0.709, 0.056, 1.695);
      cyl(p, trim, x, 1.52, s * 0.709, 0.091, 0.646);
      cyl(p, brass, x, 1.842, s * 0.709, 0.112, 0.072);
    }
    box(p, paint, cab, 1.439, s * 0.713, w * 2, 0.446, 0.081);
    box(p, brass, cab, 1.664, s * 0.719, w * 2, 0.052, 0.117);
    for (let i = -1; i <= 1; i++)
      axle(p, brass, cab + i * w * 0.54, 1.423, s * 0.765, 0.073, 0.022);
    if (j === 1) continue;
    box(p, brass, cab, 2.713, s * 0.839, w * 2 + 0.378, 0.069, 0.153);
    for (let i = 0; i < 6; i++)
      ball(
        p,
        paint,
        cab - w - 0.075 + (i * (2 * w + 0.15)) / 5,
        2.669,
        s * 0.839,
        (w + 0.12) / 5,
        0.116,
        0.056,
      );
  }
  if (j !== 1) {
    // The clerestory roof has a rolled edge and brass end caps.
    for (let k = -6; k <= 6; k++) {
      let t = k * 0.117;
      box(
        p,
        trim,
        cab,
        2.777 + 0.319 * cos(t * 2.15),
        1.373 * sin(t),
        w * 2 + 0.596,
        0.148,
        0.212,
      ).rotation.x = t * 0.819;
    }
    box(p, brass, cab, 3.184, 0, w * 2 + 0.24, 0.042, 0.359);
  } else {
    for (let x of [-1, 1]) box(p, 0xbb6333, x, 1.531, 0, 0.147, 0.619, 1.332);
    ball(p, 0x8c3420, 0, 1.292, 0, 0.92, 0.138, 0.639);
  }
  if (!j) {
    const boiler = (c, x, y, z, r, h) => {
      cyl(p, c, x, y, z, r, h).rotation.z = pi / 2;
    };
    boiler(paint, 0.659, 1.823, 0, 0.621, 1.83);
    for (let x of [-0.183, 0.205, 1.29, 1.512])
      boiler(brass, x, 1.823, 0, 0.641, 0.057);
    boiler(trim, 1.589, 1.823, 0, 0.64, 0.127);
    boiler(brass, 1.67, 1.823, 0, 0.517, 0.05);
    boiler(ink, 1.71, 1.823, 0, 0.463, 0.059);
    boiler(brass, 1.761, 1.823, 0, 0.29, 0.135);
    ball(p, 0xfff1a6, 1.86, 1.822, 0, 0.088, 0.241, 0.241);
    cyl(p, trim, 1.047, 2.528, 0, 0.239, 0.387, 0.19);
    cyl(p, trim, 1.047, 2.906, 0, 0.182, 0.39, 0.384);
    for (let y of [2.441, 2.722, 3.117])
      cyl(p, brass, 1.047, y, 0, y > 3 ? 0.413 : 0.243, 0.07);
    cyl(p, paint, 1.047, 3.192, 0, 0.443, 0.122);
    cyl(p, ink, 1.047, 3.255, 0, 0.32, 0.009);
    cyl(p, brass, 0.248, 2.529, 0, 0.222, 0.244);
    ball(p, brass, 0.248, 2.663, 0, 0.22, 0.181, 0.217);
    for (let s of [-1, 1]) {
      tube(
        p,
        brass,
        [
          [-0.19, 1.796, s * 0.644],
          [0.97, 1.796, s * 0.644],
          [1.266, 1.72, s * 0.644],
        ],
        0.026,
      );
      for (let k = 0; k < 5; k++)
        box(p, red, 1.821, 0.771, s * k * 0.178, 0.13, 0.81, 0.108).rotation.z =
          0.39;
    }
    box(p, trim, 1.971, 0.403, 0, 0.14, 0.138, 1.782);
  }
}
function wheelsAt(d) {
  const a = d / 0.461;
  for (let m of wheels) m.rotation.z = -a;
  for (let m of rods) {
    m.position.x = 0.173 * cos(a);
    m.position.y = 0.656 - 0.173 * sin(a);
  }
}

let start = length - 31 - (innerWidth < 600 ? 2.45 : 3.6);
function train(d) {
  cars.forEach((m, i) => rail(m, start + d - 3.85 * i));
}
train(0);
for (const p of cars) nav.block(p.position.x, 1, 3.81, 2.21);

const steam = Array.from({ length: 4 }, () => ball(scene, white, 0, 0, 0, 0.2));
import { buildGuests } from "./people.js";
const { girl, feet, hair, skin, pets, animatePeople } = buildGuests({
  T,
  scene,
  group,
  put,
  nav,
  box,
  mesh,
  ball,
  cyl,
  ring,
  tube,
  land,
  pi,
  cos,
  sin,
  white,
  red,
  gold,
  teal,
  ink,
  wood,
  pink,
  cars,
  kart,
});
const shadows = [girl, ...pets].map(() =>
  shade(scene, 0, 0.014, 0, 1.87, 1.26),
);
import { buildCoast } from "./water.js";
const {
  refracted,
  loungers,
  parasols,
  float,
  sea,
  lifeBelt,
  slide,
  animateWater,
} = buildCoast({
  sunlight,
  T,
  scene,
  group,
  put,
  nav,
  box,
  mesh,
  ball,
  cyl,
  ring,
  tube,
  land,
  pi,
  cos,
  sin,
  white,
  red,
  gold,
  teal,
  ink,
  wood,
  pink,
  road,
  steam,
});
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
  for (let s of [-1, 1]) {
    ball(torso, hair, s * 0.21, 1.39, 0.472, 0.072, 0.016, 0.028).rotation.z =
      s * 0.144;
    ball(torso, white, s * 0.186, 1.251, 0.553, 0.019);
    ball(torso, 0xee9364, s * 0.51, 1.219, 0.071, 0.053, 0.065, 0.054);
    ball(torso, white, s * 0.36, 0.622, 0.161, 0.127, 0.123, 0.15);
    box(torso, gold, s * 0.181, 0.125, 0.413, 0.038, 0.452, 0.018);
  }
  ball(torso, face, 0, 1.17, 0.542, 0.052, 0.041, 0.036);
  cyl(torso, gold, 0, 0.812, 0, 0.35, 0.038);
  ball(torso, gold, 0, 0.758, 0.409, 0.053);
  staff.push({ id, p, torso });
}
attendant(1, 8, -0.45, teal);
attendant(5, -7.25, -1.31, 0xb12933);
for (let [i, x] of [-25, -9, 5, 29].entries())
  attendant(i + 7, x - 0.91, 28.64, [red, teal, gold, pink][i]);
nav.bake();

// Batch small scenery by neighbourhood so a bed of flowers behind the
// camera does not force all other beds to be drawn.
land.updateMatrixWorld();
const batches = new Map(),
  tiny = new T.SphereGeometry(1, 7, 5);
land.traverse((m) => {
  if (!m.isMesh || (m.material.map && m.material !== contactMat)) return;
  const e = m.matrixWorld.elements;
  if (m.geometry === sphere && Math.max(m.scale.x, m.scale.y, m.scale.z) < 0.28)
    m.geometry = tiny;
  const local =
    m.geometry === tiny ||
    m.geometry === sphere ||
    m.geometry === leaf ||
    m.geometry === frond;
  const key = [
    m.geometry.id,
    m.material.roughness,
    m.material.side,
    m.castShadow,
    local ? Math.floor((e[12] + 7) / 14) : 0,
    local ? Math.floor((e[14] + 7) / 14) : 0,
  ].join();
  if (!batches.has(key)) batches.set(key, []);
  batches.get(key).push(m);
});
for (const a of batches.values()) {
  if (a.length < 2) continue;
  const mat = a[0].material.clone();
  mat.color.set(0xffffff);
  const m = new T.InstancedMesh(a[0].geometry, mat, a.length);
  m.castShadow = a[0].castShadow;
  m.receiveShadow = a[0].receiveShadow;
  a.forEach((o, i) => {
    m.setMatrixAt(i, o.matrixWorld);
    m.setColorAt(i, o.material.color);
    o.removeFromParent();
  });
  scene.add(m);
}
batches.clear();

// Combine opaque parts in the local coordinates of each rigid joint.
// Keep animated children independent so picking, culling and posing still work.
const finishes = new Map(),
  grain = timber();
function pack(root) {
  const parts = [];
  function collect(node) {
    for (const child of [...node.children]) {
      if (child.userData.animated) {
        pack(child);
        continue;
      }
      if (
        child.isMesh &&
        !child.material.map &&
        child.material.isMeshStandardMaterial &&
        !child.material.transparent &&
        child.geometry.attributes.normal
      )
        parts.push(child);
      collect(child);
    }
  }
  collect(root);
  if (parts.length < 2) return;
  // Preserve distinct finishes when merging geometry. One draw per finish.
  const vehicle = root === kart || cars.includes(root);
  function finish(m) {
    const c = m.material.color.getHex();
    if (c === brass || c === gold || c === 0xd49240 || c === 0xc6873c)
      return "brass";
    if (c === rubber) return "tyre";
    if (c === 0xbb6333 || c === 0x703925 || c === wood) return "wood";
    if (vehicle) return "paint";
    if (c === 0x356476 || c === 0x7cadac) return "glass";

    if (root === slide || root === float) return "plastic";
    if (parasols.includes(root)) return "canvas";
    return "matte";
  }
  const properties = {
    brass: [0.26, 0.78],
    tyre: [0.96, 0],
    paint: [0.29, 0.18],
    glass: [0.12, 0.42],
    wood: [0.54, 0],
    plastic: [0.34, 0],
    canvas: [0.94, 0],
    matte: [0.76, 0],
  };
  const groups = new Map();
  for (const part of parts) {
    const key = finish(part);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(part);
  }
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert();
  const count = parts.reduce(
    (n, o) => n + o.geometry.attributes.position.count,
    0,
  );
  const indices = [],
    xyz = new T.BufferAttribute(new Float32Array(3 * count), 3),
    uv = groups.has("wood")
      ? new T.BufferAttribute(new Float32Array(2 * count), 2)
      : null,
    normals = new T.BufferAttribute(new Float32Array(3 * count), 3),
    palette = new T.BufferAttribute(new Float32Array(3 * count), 3);
  let offset = 0;
  const v = new T.Vector3();
  const g = new T.BufferGeometry(),
    materials = [];
  for (const [key, pieces] of groups) {
    const start = indices.length;
    for (const part of pieces) {
      const matrix = new T.Matrix4().multiplyMatrices(inv, part.matrixWorld);
      const normalMatrix = new T.Matrix3().getNormalMatrix(matrix);
      const { position, normal, color } = part.geometry.attributes,
        tint = part.material.color;
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(matrix);
        xyz.setXYZ(offset + i, v.x, v.y, v.z);
        if (key === "wood")
          uv.setXY(offset + i, (v.x + v.z) * 0.46, v.y * 0.22 + v.z * 0.16);
        v.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
        normals.setXYZ(offset + i, v.x, v.y, v.z);
        if (color) v.fromBufferAttribute(color, i);
        else v.setScalar(1);
        palette.setXYZ(offset + i, tint.r * v.x, tint.g * v.y, tint.b * v.z);
      }
      let index = part.geometry.index;
      for (let i = 0; i < (index ? index.count : position.count); i++)
        indices.push(offset + (index ? index.getX(i) : i));
      offset += position.count;
      part.removeFromParent();
    }
    const [roughness, metalness] = properties[key];
    if (!finishes.has(key))
      finishes.set(
        key,
        key === "paint"
          ? new T.MeshPhysicalMaterial({
              vertexColors: true,
              roughness,
              metalness,
              side: T.DoubleSide,
              clearcoat: 0.58,
              clearcoatRoughness: 0.21,
            })
          : new T.MeshStandardMaterial({
              ...(key === "wood"
                ? { map: grain, bumpMap: grain, bumpScale: 0.14 }
                : {}),
              vertexColors: true,
              roughness,
              metalness,
              side: T.DoubleSide,
            }),
      );
    g.addGroup(start, indices.length - start, materials.length);
    materials.push(finishes.get(key));
  }
  if (uv) g.setAttribute("uv", uv);
  g.setAttribute("position", xyz);
  g.setAttribute("normal", normals);
  g.setAttribute("color", palette);
  g.setIndex(indices);
  const merged = new T.Mesh(
    g,
    materials.length === 1 ? materials[0] : materials,
  );
  merged.castShadow = parts.some((m) => m.castShadow);
  merged.receiveShadow = true;
  root.add(merged);
}
for (const h of staff) {
  h.torso.userData.animated = true;
  h.p.traverse((o) => (o.castShadow = false));
  shade(h.p, 0, 0.018, 0, 1.77, 1.04);
}
for (const root of [
  jets,
  ...parasols,
  ...palms,
  ...structures.map((s) => s[0]),
  ...staff.map((h) => h.p),
  ...cars,
  kart,
  slide,
  girl,
  ...pets,
  ...sea,
  ...lifeBelt,
  float,
])
  pack(root);

// Capture the unobstructed resort before camera cutaways start hiding props.
reflections(renderer, scene, finishes, beach, [
  girl,
  ...pets,
  ...cars,
  kart,
  ...steam,
  float,
  ...shadows,
]);
const projectShadows = movingShadows(
  renderer,
  scene,
  sunlight,
  [girl, ...pets, kart, ...cars, ...staff.map((h) => h.p)],
  [paving, beach, ...receivers],
);
const places = [
  ["🚂", "椰林车站", 0, 6, "坐小火车"],
  ["🏊", "儿童泳池", 9.7, -1.1, "玩滑梯"],
  ["🏖️", "沙滩", 0, -20, "下海游泳"],
  ["🐢", "浅海", 0, -27, "和海龟玩"],
  ["🏎️", "卡丁车", -14, 8.4, "开卡丁车"],
  ["🛎️", "酒店大堂", -10, -1, "办入住"],
  ["🛏️", "海景客房", 19, 16, "睡个午觉"],
  ["🍢", "沙滩烧烤", -25, 30, "烤玉米", "🌽 烤玉米", "🍢 烤蔬菜"],
  ["🦐", "海鲜餐厅", -9, 30, "吃海鲜", "🦐 白灼虾", "🐟 清蒸鱼"],
  ["🍚", "海南餐厅", 5, 30, "尝海南菜", "🍚 海南鸡饭", "🥘 糟粕醋火锅"],
  ["🏰", "城堡餐厅", 29, 30, "吃甜点", "🍰 城堡蛋糕", "🍮 芒果布丁"],
  ["⛲", "喷泉花园", 32, 14.2, "喷高一点"],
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
  adjustSeaSound();
};
import { createStick } from "./input.js";
const zone = $("#stick"),
  stick = createStick(zone),
  auto = $("#auto"),
  fx = $("#fx");
let physics,
  composer,
  enhanced = false,
  manual = false,
  phase = 0,
  returning = null,
  impactAt = -1;
import("./kart.js")
  .then((m) => m.createKart())
  .then((p) => (physics = p))
  .catch((e) => console.warn("自动驾驶模式", e));

function activeScene() {
  return diving ? reef.scene : boating ? boat.scene : scene;
}
function setEffects(enabled) {
  // The asynchronous import can finish after a scene change.
  if (enabled) composer.selectScene(activeScene(), diving);
  enhanced = enabled;
  fx.setAttribute("aria-pressed", String(enabled));
  renderer.autoClear = !enabled;
  renderer.setRenderTarget(null);
  resize();
}
async function toggleEffects(enabled) {
  fx.disabled = true;
  try {
    if (enabled && !composer) {
      const { createEffects } = await import("./effects.js");
      composer = createEffects(renderer, scene, cam);
    }
    setEffects(enabled);
  } catch (e) {
    console.warn("光影增强不可用", e);
    setEffects(false);
  } finally {
    fx.disabled = false;
  }
}
fx.onclick = () => {
  toggleEffects(!enhanced);
  beep();
};
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(enhanced ? 1.25 : 1.6, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  if (enhanced) composer.setSize(innerWidth, innerHeight);
}
resize();
window.onresize = resize;
toggleEffects(true);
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
  petLeap = -10,
  fast = false,
  active = -1;
const actors = [girl, ...pets];
const others = (o) =>
  [...actors, kart].filter((m) => m !== o).map((m) => m.position);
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
  stick.reset();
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
  if (diving || boating) leaveOcean();
  setCabin(false);
  stop();
  girl.rotation.x = 0;
  resting = null;
  ride = "";
  fast = false;
  train(0);
  if (id !== 4 || !dest) {
    phase = 0;
    drive(0);
  }
  cancelService();
  let [, , x, z] = places[id];
  splash = -10;
  place(girl, dest || { x: id >= 7 ? x + 0.72 : x, z });
  if (buddy >= 0) place(pets[buddy], { x: pos.x + 1.83, z: pos.z + 0.38 });
}
import { atlas } from "./atlas.js";
const chart = atlas({
  renderer,
  scene,
  places,
  props: [...structures.map((v) => v[0]), ...palms, ...parasols, ...cars],
  position: (sea) =>
    sea
      ? ashore
        ? visit.position
        : boating || diving
          ? journey.p
          : { x: 0, z: 0 }
      : pos,
  atSea: () => boating || diving,
  getBoat: ensureBoat,
  hideVisit: (hide) => {
    if (ashore) visit.root.visible = !hide;
  },
  jump: go,
  sail(x, z, island) {
    go(2);
    journey.reset(x, z);
    journey.move(0, 0);
    boardBoat();
    if (island) disembark();
  },
});
$("#map").onclick = () => {
  stick.reset();
  chart.open();
  adjustSeaSound();
};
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
  petLeap = time;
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
    cyl(item, teal, 0, -0.14, 0, 0.52, 0.076, 0.56);
    cyl(item, white, 0, -0.101, 0, 0.529, 0.027);
    const herb = 0x6cbe39,
      chili = 0xea3425;
    if (icon === "🍚") {
      ball(item, white, -0.178, 0.014, 0, 0.256, 0.223, 0.254);
      for (let j = 0; j < 4; j++) {
        ball(
          item,
          0xffb545,
          0.146,
          0.004,
          j * 0.134 - 0.18,
          0.202,
          0.134,
          0.088,
        );
        ball(
          item,
          0xffecce,
          0.165,
          0.013,
          j * 0.134 - 0.144,
          0.187,
          0.1,
          0.071,
        );
      }
      for (let i = 0; i < 3; i++)
        ball(
          item,
          herb,
          -0.18 + i * 0.076,
          0.243,
          0,
          0.085,
          0.019,
          0.046,
        ).rotation.y = i;
    } else if (icon === "🥘") {
      cyl(item, 0x764438, 0, 0.041, 0, 0.38, 0.28, 0.51);
      cyl(item, 0xe95217, 0, 0.188, 0, 0.466, 0.021);
      for (let j = 0; j < 12; j++) {
        let a = (j * pi) / 6;
        ball(
          item,
          [white, herb, gold, chili][j % 4],
          0.315 * sin(a),
          0.209,
          0.314 * cos(a),
          0.107,
          0.083,
          0.073,
        );
      }
      for (let j of [-1, 1])
        ball(item, wood, j * 0.516, 0.113, 0, 0.119, 0.079, 0.087);
    } else if (icon === "🌽") {
      cyl(item, gold, 0, 0.094, 0, 0.169, 0.748).rotation.z = pi / 2;
      for (let j = -4; j <= 4; j++)
        for (let i = 0; i < 7; i++) {
          ball(
            item,
            (i + j) % 2 ? gold : 0xffdb44,
            0.082 * j,
            0.096 + 0.142 * cos(i * 0.65),
            0.142 * sin(i * 0.65),
            0.058,
          );
        }
      for (let j of [-1, 1])
        ball(
          item,
          herb,
          -0.26,
          0.02,
          j * 0.143,
          0.216,
          0.056,
          0.079,
        ).rotation.y = -j * 0.37;
    } else if (icon === "🍢") {
      for (let z of [-0.15, 0.15]) {
        cyl(item, wood, 0, 0.077, z, 0.019, 0.97).rotation.z = pi / 2;
        for (let j = 0; j < 5; j++)
          ball(
            item,
            [herb, chili, gold, 0x934528, red][j],
            j * 0.173 - 0.312,
            0.074,
            z,
            0.105,
            0.145,
            0.14,
          );
      }
    } else if (icon === "🦐") {
      for (let z of [-0.16, 0.16]) {
        for (let i = 0; i < 6; i++)
          ball(
            item,
            i % 2 ? 0xff6337 : 0xff955f,
            0.311 * cos(i * 0.51),
            0.034 + 0.14 * sin(i * 0.51),
            z,
            0.119,
            0.123,
            0.12,
          );
        ball(item, ink, 0.334, 0.083, z + 0.105, 0.03);
        for (let j of [-1, 1])
          ball(
            item,
            red,
            -0.348,
            0.075,
            z + j * 0.067,
            0.113,
            0.035,
            0.073,
          ).rotation.y = j * 0.45;
      }
    } else {
      ball(item, 0x61b6d1, 0.045, 0.038, 0, 0.372, 0.14, 0.158);
      for (let j of [-1, 1])
        ball(
          item,
          teal,
          -0.346,
          0.041,
          j * 0.071,
          0.14,
          0.051,
          0.097,
        ).rotation.y = j * 0.61;
      ball(item, ink, 0.296, 0.142, 0.079, 0.035);
      for (let i = 0; i < 3; i++)
        ball(
          item,
          herb,
          -0.08 + i * 0.076,
          0.177,
          0,
          0.024,
          0.024,
          0.127,
        ).rotation.y = 0.28;
    }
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
    petLeap = time;
    beep(880);
    cancelService();
  }
}
let resting = null;
function lieDown(chair) {
  const { x, z } = chair.position;
  const edge = { x: x + 1.48 * chair.userData.side, z: z + 0.4 };
  const target = nav.nearest(edge, others(girl));
  walk(target, () => {
    if (distance(pos, chair.position) > 2.85) return;
    resting = { chair, from: pos.clone() };
    begin("rest");
  });
}
function standUp() {
  ride = "";
  girl.rotation.x = 0;
  place(girl, resting.from);
  resting = null;
}
function begin(mode) {
  stop();
  stick.reset();
  manual = false;
  returning = null;
  if (mode === "kart" && physics) {
    phase = physics.nearestPhase(kart.position.x, kart.position.z);
    returning = { at: time, pos: kart.position.clone(), yaw: kart.rotation.y };
  }
  ride = mode;
  setCabin(mode === "train");
  elapsed = 0;
  fast = false;
  coat.visible = false;
}
function board(mode) {
  if (mode === "train" && distance(pos, { x: 0, z: 6 }) < 5) return begin(mode);
  if (mode === "kart" && distance(pos, kart.position) < 3.5) return begin(mode);
  const goal =
    mode === "train"
      ? { x: cars[1].position.x, z: 3.2 }
      : nav.nearest(kart.position, others(girl));
  if (mode === "train" && distance(pos, goal) < 3.3) return begin(mode);
  walk(goal, () => {
    if (distance(pos, mode === "kart" ? kart.position : goal) < 3.5)
      begin(mode);
  });
}
function use(i) {
  if (ashore) {
    returnBoat();
    boardBoat();
    return;
  }
  if (boating && !diving) {
    go(2);
    beep();
    return;
  }
  if (diving) {
    endDive();
    return;
  }
  if (service) return;
  beep();
  if (ride === "rest") return standUp();
  if (ride === "train") {
    go(0, { x: pos.x, z: pos.z + (pos.z < -6 ? -2 : 2) });
    return;
  }
  if (ride === "kart") {
    go(4, {
      x: pos.x + 2.5 * sin(kart.rotation.y),
      z: pos.z + 2.5 * cos(kart.rotation.y),
    });
    return;
  }
  if (ride) return;
  stop();
  if (i === 11) {
    fountainStart = time;
    beep(990);
    return;
  }
  if (i === 12) return lieDown(nearChair);
  if (i === 0) board("train");
  if (i === 4) board("kart");
  if (i === 1)
    walk({ x: 12, z: -11.15 }, () => {
      if (distance(pos, { x: 12, z: -11.15 }) < 0.8) begin("slide");
    });
  if (i === 2) walk({ x: pos.x, z: -27 });
  if (i === 3) meetTurtle();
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
  if (i === "towel") talk(staff[0]);
}
act.onclick = () => use(active);
boost.onclick = () => {
  fast = !fast;
  beep(fast ? 910 : 400);
};
const ray = new T.Raycaster();
import CameraControls from "./vendor/camera-controls.module.min.js";
CameraControls.install({ THREE: T });
cam.position.set(0, 4.55, 7.54);
// Keep tap detection on the canvas. Controls handles damping and orbit math.
const orbit = new CameraControls(cam);
orbit.smoothTime = 0.16;
import { transectYaw } from "./seabed.js";
import { createReef } from "./reef.js";
import { createBoat } from "./voyage.js";
import { createVoyage } from "./ocean.mjs";
const journey = createVoyage(),
  rowButton = $("#row"),
  bearing = $("#bearing"),
  distanceLabel = $("#range"),
  diveButton = $("#dive");
let boat,
  boating = false,
  firstBoat = false;
const compass = $("#distance");
compass.onclick = () => {
  if (!boating || diving || ashore) return;
  const angle =
    Math.atan2(journey.p.x, journey.p.z - 32) - (firstBoat ? boat.heading : 0);
  const diff = angle - lookYaw;
  desiredYaw = lookYaw + Math.atan2(sin(diff), cos(diff));
  desiredPitch = firstBoat ? 0.2 : 0.1;
};
compass.onkeydown = (e) => {
  if (e.key === "Enter" || e.key === " ") compass.click();
};
function setBoatView() {
  compass.setAttribute("role", "button");
  compass.setAttribute("aria-label", "回望瑞吉岛");
  compass.tabIndex = 0;
  cabinButton.hidden = false;
  cabinButton.textContent = firstBoat ? "🚣" : "👀";
  cabinButton.setAttribute("aria-label", firstBoat ? "船外视角" : "第一视角");
}
function ensureBoat() {
  boat ??= createBoat({
    journey,
    girl,
    feet,
    structures,
    palms,
    sunlight,
    tiles: refracted,
    box,
    ball,
    cyl,
    tube,
    group,
    pack,
  });
  return boat;
}
let warming = false;
function warmLagoon() {
  if (reef || warming) return;
  warming = true;
  import("./scans.js")
    .then((m) => m.warmReef())
    .catch((e) => {
      warming = false;
      console.warn(e);
    });
}
// Reuse the existing sound switch and audio context. Only keep a short
// filtered surf loop while in water, and stop on background or map exit.
let wash, seaLoop;
function adjustSeaSound() {
  const on = audio && diving && !muted && !document.hidden && !chart.active;
  if (!on && wash) {
    wash.gain.gain.setTargetAtTime(0, audio.currentTime, 0.045);
    wash.source.stop(audio.currentTime + 0.22);
    wash = null;
  }
  if (!on || wash) return;
  if (!seaLoop) {
    seaLoop = audio.createBuffer(1, 2 * audio.sampleRate, audio.sampleRate);
    const samples = seaLoop.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  source.buffer = seaLoop;
  source.loop = true;
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(0.09, audio.currentTime, 0.13);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start();
  wash = { source, gain };
}
document.addEventListener("visibilitychange", adjustSeaSound);
function waterline(enter) {
  document.querySelector(".waterline")?.remove();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const sheet = document.createElement("div");
  sheet.className = "waterline";
  document.body.appendChild(sheet);
  const a = sheet.animate(
    [
      { opacity: 0.32, transform: "translateY(" + (enter ? 21 : -21) + "vh)" },
      { opacity: 0.61, offset: 0.26, transform: "translateY(0)" },
      { opacity: 0, transform: "translateY(" + (enter ? -55 : 55) + "vh)" },
    ],
    { duration: 360, easing: "ease-out" },
  );
  a.onfinish = a.oncancel = () => sheet.remove();
}
function boardBoat() {
  warmLagoon();
  stop();
  stick.reset();
  ensureBoat();
  boat.stop(!boating);
  boating = true;
  diving = false;
  adjustSeaSound();
  setCabin(true);
  lookPitch = desiredPitch = 0;
  setBoatView();
  rowButton.hidden = true;
  diveButton.hidden = false;
  $("#distance").hidden = false;
  act.hidden = false;
  act.textContent = "🏖️";
  act.setAttribute("aria-label", "返回沙滩");
  document.body.classList.add("boating");
  composer?.selectScene(boat.scene, false);
  beep(465);
}
function leaveOcean() {
  if (ashore) returnBoat();
  dockButton.hidden = true;
  diving = boating = firstBoat = false;
  adjustSeaSound();
  $("#distance").hidden = true;
  stick.reset();
  setCabin(false);
  composer?.selectScene(scene, false);
  document.body.classList.remove("diving", "boating");
}
const dockButton = $("#dock"),
  wildButton = $("#wild");
let visit,
  ashore = false,
  previousMode = "";
function disembark() {
  const land = landing(journey.p);
  if (!land) return;
  const island = boat.dock(land);
  visit ??= createVisit({
    scene: boat.scene,
    girl,
    feet,
    group,
    ball,
    cyl,
    pack,
    beep,
    shade,
  });
  lookYaw = desiredYaw = visit.enter(land, island);
  lookPitch = desiredPitch = 0;
  ashore = true;
  stick.reset();
  document.body.classList.add("ashore");
  compass.hidden = cabinButton.hidden = diveButton.hidden = true;
  dockButton.hidden = wildButton.hidden = false;
  act.textContent = "🚣";
  act.setAttribute("aria-label", "离开" + visit.name + "回船");
  previousMode = "";
  updateIslandButtons();
  beep(680);
}
function returnBoat() {
  ashore = false;
  zone.hidden = false;
  visit.root.visible = false;
  boat.dock(null);
  document.body.classList.remove("ashore");
  dockButton.hidden = wildButton.hidden = true;
}
function updateIslandButtons() {
  const mode = visit.mode;
  if (previousMode === mode) return;
  previousMode = mode;
  const free = mode === "walk" || mode === "goto" || mode === "approach";
  const next = {
    pick: "摘椰子",
    peel: "剥椰皮",
    open: "开椰壳",
    drink: "喝椰汁",
  }[mode];
  wildButton.hidden = !free;
  wildButton.textContent = { 寄居蟹: "🐚", 沙蟹: "🦀", 燕鸥: "🐦" }[
    visit.animal
  ];
  wildButton.setAttribute("aria-label", "观察" + visit.animal);
  dockButton.hidden = !next && !free;
  dockButton.textContent = mode === "drink" ? "🥤" : next ? "👆" : "🥥";
  dockButton.setAttribute("aria-label", next || "爬椰树");
  zone.hidden = !free;
  if (!free) stick.reset();
}
dockButton.onclick = () => (ashore ? visit.action("tree") : disembark());
wildButton.onclick = () => visit.action("animal");
rowButton.onclick = () => {
  journey.reset();
  boardBoat();
};
let reef,
  diving = false;
function startDive() {
  dockButton.hidden = true;
  compass.removeAttribute("role");
  compass.removeAttribute("aria-label");
  compass.removeAttribute("tabindex");
  stop();
  stick.reset();
  if (!boating) journey.reset();
  $("#distance").hidden = false;
  rowButton.hidden = true;
  reef ??= createReef(refracted, sunlight, journey);
  reef.reset();
  diving = true;
  setCabin(true);
  if (!boating) lookYaw = desiredYaw = transectYaw;
  lookPitch = desiredPitch = -0.48;
  diveButton.hidden = true;
  act.hidden = false;
  act.textContent = "↑";
  act.setAttribute("aria-label", "浮出水面");
  composer?.selectScene(reef.scene, true);
  document.body.classList.add("diving");
  waterline(true);
  beep(385);
  adjustSeaSound();
}
function endDive() {
  waterline(false);
  document.body.classList.remove("diving");
  if (boating || Math.hypot(journey.p.x, journey.p.z) > 9) boardBoat();
  else leaveOcean();
  beep(680);
}
diveButton.onclick = () => {
  if (boating || pos.z < -24.4) startDive();
  else
    walk({ x: pos.x, z: -26.5 }, () => {
      if (pos.z < -24.4) startDive();
    });
};
const cabinButton = $("#cabin");
let cabin = false,
  lookYaw = 0,
  lookPitch = 0,
  desiredYaw = 0,
  desiredPitch = 0;
function centreLook() {
  desiredYaw = ride === "train" ? pi / 2 : 0;
  desiredPitch = diving
    ? -0.34
    : boating
      ? 0
      : ride === "train"
        ? -0.12
        : -0.24;
}
function setCabin(value) {
  cabin = value;
  drag = null;
  centreLook();
  lookYaw = desiredYaw;
  lookPitch = desiredPitch;
  girl.visible = !cabin;
  cabinButton.removeAttribute("aria-label");
  cabinButton.textContent = cabin ? "车外视角" : "第一视角";
  cabinButton.hidden = ride !== "train" && ride !== "kart";
}
cabinButton.onclick = () => {
  if (boating) {
    firstBoat = !firstBoat;
    centreLook();
    lookYaw = desiredYaw;
    lookPitch = desiredPitch;
    setBoatView();
    beep();
    return;
  }
  setCabin(!cabin);
  beep(660);
};
let drag = null,
  targetYaw = 0,
  view = 0,
  lastAngle,
  lastLength,
  lastYaw;
$("#view").onclick = () => {
  if (diving || boating) {
    centreLook();
    return;
  }
  if (cabin) {
    setCabin(false);
    beep(660);
    return;
  }
  view = targetYaw ? 0 : (view + 1) % 3;
  targetYaw = 0;
  orbit.normalizeRotations();
  beep(660);
};
canvas.onpointerdown = (e) => {
  if (drag || e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    angle: cabin ? desiredYaw : targetYaw,
    pitch: desiredPitch,
    moved: false,
  };
};
canvas.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x;
  if (Math.hypot(dx, e.clientY - drag.y) > 9) drag.moved = true;
  if (drag.moved && cabin) {
    desiredYaw = drag.angle + (dx * pi) / Math.min(innerWidth, 560);
    desiredPitch = T.MathUtils.clamp(
      drag.pitch + ((e.clientY - drag.y) * 2.2) / innerHeight,
      -1.1,
      1.1,
    );
  } else if (drag.moved)
    targetYaw = drag.angle - (dx * pi) / Math.min(innerWidth, 550);
};
canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
  if (drag?.id === e.pointerId) drag = null;
};
canvas.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  const tap =
    !drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <= 9;
  drag = null;
  if (tap && ashore) {
    ray.setFromCamera(
      {
        x: (2 * e.clientX) / innerWidth - 1,
        y: 1 - (2 * e.clientY) / innerHeight,
      },
      cam,
    );
    visit.tap(ray);
    return;
  }
  if (tap && diving) {
    ray.setFromCamera(
      {
        x: (2 * e.clientX) / innerWidth - 1,
        y: 1 - (2 * e.clientY) / innerHeight,
      },
      cam,
    );
    if (reef.tap(ray)) beep(825);
    else centreLook();
  } else if (tap && cabin) centreLook();
  else if (tap && e.isPrimary) pick(e);
};
function pick(e) {
  if (ride === "rest") return standUp();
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
      jets,
      ...loungers,
      ...pets,
      ...cars.filter((o) => o.visible),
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
    if (loungers.includes(m)) return lieDown(m);
    while (m.parent !== scene) m = m.parent;
    let h = staff.find((h) => h.p === m);
    stop();
    if (m === jets) return use(11);
    if (h) return talk(h);
    if (pets.includes(m)) return adopt(pets.indexOf(m));
    if (m === slide) return use(1);
    if (cars.includes(m)) return use(0);
    if (m === kart) return use(4);
    if (m === sea[0]) return meetTurtle();
    if (sea.includes(m)) return walk(m.position);
    return walk(hit.point);
  }
  if (ground) walk(ground);
}
const slidePath = new T.CatmullRomCurve3(
  [
    [12, 3.48, -8],
    [12, 3.27, -7],
    [11, 1.01, -5],
    [10, 0.81, -4],
    [9.6, -0.53, -3.12],
  ].map((p) => new T.Vector3(...p)),
);
function takeWheel() {
  if (!physics) return;
  manual = true;
  returning = null;
  physics.start(kart.position.x, kart.position.z, kart.rotation.y);
}
auto.onclick = () => {
  stick.reset();
  if (manual) {
    manual = false;
    phase = physics.nearestPhase(kart.position.x, kart.position.z);
    returning = { at: time, pos: kart.position.clone(), yaw: kart.rotation.y };
  } else takeWheel();
  beep();
};
function driveKart(dt, input) {
  if (input && !manual) takeWheel();
  if (manual) {
    const state = physics.advance(dt, input, fast, cabin);
    kart.position.set(state.x, 0, state.z);
    kart.rotation.y = state.angle;
    if (state.impact > 2.4 && time - impactAt > 0.45) {
      impactAt = time;
      beep(185);
    }
  } else {
    const f = returning
      ? T.MathUtils.smoothstep(time - returning.at, 0, 0.34)
      : 1;
    phase = (phase + dt * (fast ? 13 : 8) * f) % lapLength;
    drive(phase);
    if (returning) {
      kart.position.lerp(returning.pos, 1 - f);
      const a = returning.yaw - kart.rotation.y;
      kart.rotation.y += Math.atan2(sin(a), cos(a)) * (1 - f);
      if (f === 1) returning = null;
    }
  }
}
function walkWithStick(input, dt) {
  if (stepsToWalk.length || arrival) stop();
  const dx = input.x * 5.8 * dt,
    dz = input.z * 5.8 * dt;
  const obstacles = others(girl);
  const axes =
    Math.abs(dx) > Math.abs(dz)
      ? [
          [dx, 0],
          [0, dz],
        ]
      : [
          [0, dz],
          [dx, 0],
        ];
  for (const [x, z] of [[dx, dz], ...axes]) {
    const next = { x: pos.x + x, z: pos.z + z };
    if ((x || z) && nav.clear(pos, next, obstacles)) {
      girl.rotation.y = Math.atan2(x, z);
      pos.x = next.x;
      pos.z = next.z;
      return true;
    }
  }
  return false;
}
let walking = false;
function move(dt) {
  const input = service
    ? null
    : stick.direction(cabin ? 0 : orbit.azimuthAngle);
  walking = false;
  if (!ride) {
    const moving = input
      ? walkWithStick(input, dt)
      : advance(girl, stepsToWalk, 5.8, dt);
    walking = moving;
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
    if (ride === "train" || ride === "kart")
      feet.forEach((f) => (f.rotation.x = -1.36));
    if (ride === "rest") {
      const { chair, from } = resting;
      const f = T.MathUtils.smoothstep(elapsed, 0, 0.62);
      pos.lerpVectors(from, chair.position, f);
      pos.y = f * 0.54 + 0.22 * sin(pi * f);
      pos.z += f * 0.85;
      girl.rotation.set(-1.02 * f, 0, 0);
      feet.forEach((m) => (m.rotation.x = -0.55 * f));
    } else if (ride === "train") {
      train(elapsed * 6);
      pos.copy(cars[1].position);
      pos.y = 1.109;
      girl.rotation.y = cars[1].rotation.y;
    } else if (ride === "kart") {
      driveKart(dt, input);
      pos.copy(kart.position);
      pos.y = 0.345;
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
      (i === buddy && time - petLeap < 1
        ? 0.4 * Math.abs(sin((time - petLeap) * 10))
        : 0);
    p.rotation.y = Math.atan2(
      pos.x - p.position.x,
      Math.max(1, pos.z - p.position.z),
    );
  });
  shadows.forEach((m, i) => {
    let o = actors[i];
    m.position.copy(o.position);
    const offset = enhanced ? 0.04 : i ? 0.36 : 0.52;
    m.position.addScaledVector(sunlight, -offset / sunlight.y);
    m.rotation.z = Math.atan2(sunlight.z, -sunlight.x);
    m.scale.x = enhanced ? 1.32 : i ? 2.2 : 2.65;
    m.scale.y = enhanced ? 0.92 : 1.26;
    m.position.y = o.position.z < -15.5 ? -0.032 : 0.014;
    if (o.position.x < -4 && o.position.z > 3) m.position.y = 0.053;
    m.visible = o.visible && !ride && !wet(o.position);
  });
}
const turtle = createTurtle();
function meetTurtle() {
  if (turtle.greet(pos)) return;
  // The swimmer goes to the reef, even when the turtle is far away.
  const { x, z } = sea[0].position;
  walk({ x, z: z + 1.9 }, () => turtle.greet(pos));
}
function water(dt) {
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
  const swimmingTurtle = turtle.update(dt, pos);
  sea.forEach((p, i) => {
    const a = time * 0.64 + i;
    if (i === 0) {
      p.position.set(
        swimmingTurtle.x,
        swimmingTurtle.height + 0.09 * sin(time * 2.2),
        swimmingTurtle.z,
      );
      p.rotation.y = swimmingTurtle.heading;
    } else {
      p.position.set(
        cos(a) * 2.3 + ((i % 5) - 2) * 6,
        -0.25 + 0.19 * sin(a * 3),
        -26 - Math.floor(i / 5) * 3.8 + sin(a),
      );
      p.rotation.y = a + pi / 2;
    }
    // Dive under a passing swimmer or the turtle without changing course.
    let clearance = i ? distance(swimmingTurtle, p.position) : Infinity;
    for (const o of actors)
      clearance = Math.min(clearance, distance(o.position, p.position));
    p.position.y -= Math.min(2, Math.max(0, (2.05 - clearance) * 3));
  });
}
let nearChair,
  fountainStart = -5;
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
  if (
    (pos.x < -5 && pos.x > -37 && pos.z > 4 && pos.z < 17) ||
    (pos.x <= -37 && pos.z > 3) ||
    distance(pos, kart.position) < 4
  )
    id = 4;
  if (distance(pos, { x: 19, z: 16 }) < 5) id = 6;
  for (let h of staff)
    if (h.id !== 1 && distance(pos, h.p.position) < 4.6) id = h.id;
  if (
    id === 1 &&
    distance(pos, staff[0].p.position) < 3 &&
    time - splash < 7 &&
    splash > 0
  )
    id = "towel";
  if (distance(pos, jets.position) < 5.6) id = 11;
  nearChair = loungers.find((c) => distance(pos, c.position) < 2.56);
  if (nearChair) id = 12;
  active = id;
  act.hidden =
    !!service || ride === "slide" || (!ride && (id < 0 || !!arrival));
  if (pos.z < -12 && !ride) warmLagoon();
  diveButton.hidden = !!ride || !!service || !!arrival || pos.z >= -16;
  rowButton.hidden = diveButton.hidden;
  boost.hidden = ride !== "kart";
  auto.hidden = ride !== "kart" || !physics;
  zone.hidden = !!service || (!!ride && (ride !== "kart" || !physics));
  if (zone.hidden) stick.reset();
  if (auto.getAttribute("aria-pressed") !== String(!manual))
    auto.setAttribute("aria-pressed", String(!manual));
  if (boost.getAttribute("aria-pressed") !== String(fast))
    boost.setAttribute("aria-pressed", String(fast));
  const [icon, label] =
    ride === "rest"
      ? ["🌞", "起身"]
      : !ride && id === 12
        ? ["🛏️", "躺下"]
        : ride
          ? ["⏏️", "下车"]
          : id === "towel"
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
let focusY;
const sight = new T.Ray(),
  bounds = new T.Box3(),
  crossing = new T.Vector3();
function update(dt) {
  // Finishing the beach walk can switch scenes in this very frame.
  if (!diving && !boating) move(dt);
  if (diving || boating) {
    const fov = ashore
      ? cam.aspect < 1
        ? 79
        : 60
      : diving
        ? cam.aspect < 1
          ? 91
          : 68
        : firstBoat
          ? 74
          : 55;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    lookYaw = T.MathUtils.damp(lookYaw, desiredYaw, 17, dt);
    lookPitch = T.MathUtils.damp(lookPitch, desiredPitch, 17, dt);
    if (ashore) {
      boat.update(cam, dt, null, 0, 0, false);
      visit.update(cam, dt, stick.direction(lookYaw), lookYaw, lookPitch);
      updateIslandButtons();
      return;
    }
    const input = stick.direction(!diving && firstBoat ? 0 : lookYaw);
    if (diving) {
      if (!wash && !muted && audio) adjustSeaSound();
      reef.swim(cam, dt, input, lookYaw, lookPitch);
    } else boat.update(cam, dt, input, lookYaw, lookPitch, firstBoat);
    if (!diving) {
      const coast = landing(journey.p);
      dockButton.hidden = !coast;
      if (coast && dockButton.textContent !== "🏝️") {
        dockButton.textContent = "🏝️";
        dockButton.setAttribute("aria-label", "上岛");
      }
    }
    const range = Math.round(Math.hypot(journey.p.x, journey.p.z));
    const label =
      (diving ? "↓ " + Math.round(reef.depth) + " m · " : "") +
      "起点 " +
      range +
      " m";
    if (distanceLabel.textContent !== label) distanceLabel.textContent = label;
    bearing.hidden = range < 4;
    if (range >= 4) {
      const angle =
        Math.atan2(-journey.p.x, journey.p.z) +
        lookYaw +
        (!diving && firstBoat ? boat.heading : 0);
      bearing.style.transform = "rotate(" + angle + "rad)";
    }
    return;
  }
  animatePeople(time, walking, ride, elapsed, float.visible);
  jets.scale.y =
    1 +
    0.022 * sin(time * 4) +
    0.44 *
      Math.max(0, 1 - (time - fountainStart) / 2) *
      Math.abs(sin((time - fountainStart) * 5));
  animateWater(time);
  wheelsAt(ride === "train" ? elapsed * 6 : 0);
  updatePets(dt);
  water(dt);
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
  const portrait = cam.aspect < 1;
  cabinButton.hidden = ride !== "train" && ride !== "kart";
  const fov = cabin ? (portrait ? 92 : 72) : 52;
  if (cam.fov !== fov) {
    cam.fov = fov;
    cam.updateProjectionMatrix();
  }
  const elevation = [0, 0.72, -0.18][view];
  const riding = ride && !resting;
  const radius = resting ? (portrait ? 5.2 : 4.1) : portrait ? 11.3 : 7.54;
  const height = resting ? 3.45 : riding ? 7 : 4.55;
  const pitch = riding ? 0.49 : portrait ? 0.273 : 0.339;
  const focus = resting ? 1 : riding ? 1.65 : height - radius * Math.tan(pitch);
  const angle = Math.atan2(height - focus, radius) + elevation * 0.72;
  const length = Math.hypot(height - focus, radius) * (1 + elevation * 0.38);
  const centerZ =
    z - (resting ? 0.85 * T.MathUtils.smoothstep(elapsed, 0, 0.62) : 0);
  focusY = T.MathUtils.damp(focusY ?? focus, focus, 12, dt);
  orbit.moveTo(x, focusY, centerZ, false);
  if (lastAngle !== angle || targetYaw !== lastYaw) {
    orbit.rotateTo(targetYaw, pi / 2 - angle, lastAngle !== undefined);
    lastAngle = angle;
    lastYaw = targetYaw;
  }
  if (lastLength !== length) {
    orbit.dollyTo(length, lastLength !== undefined);
    lastLength = length;
  }
  orbit.update(dt);
  if (ride === "slide") {
    const a = Math.min(1, elapsed * 1.8, (3.11 - elapsed) * 2);
    cam.position.lerp(new T.Vector3(x + 6.4, 6, z + 5.1), a);
    cam.lookAt(x, T.MathUtils.lerp(focusY, pos.y + 0.84, a), z);
  }
  if (cabin) {
    const trainSeat = ride === "train";
    const vehicle = trainSeat ? cars[1] : kart;
    lookYaw = T.MathUtils.damp(lookYaw, desiredYaw, 19, dt);
    lookPitch = T.MathUtils.damp(lookPitch, desiredPitch, 19, dt);
    cam.position.copy(vehicle.position);
    cam.position.y = trainSeat ? 2.66 : portrait ? 2.06 : 1.79;
    cam.rotation.set(
      lookPitch,
      vehicle.rotation.y - pi / 2 + lookYaw,
      0,
      "YXZ",
    );
  }
  // Test the actual sight line, including side and reverse views.
  sight.origin.set(x, pos.y + (resting ? 0.68 : 1.25), centerZ);
  sight.direction.subVectors(cam.position, sight.origin);
  const limit = sight.direction.length();
  sight.direction.normalize();
  function blocks(u, v, w, d, low, high) {
    bounds.min.set(u - w, low, v - d);
    bounds.max.set(u + w, high, v + d);
    return (
      !cabin &&
      sight.intersectBox(bounds, crossing) &&
      crossing.distanceTo(sight.origin) < limit
    );
  }
  for (const [m, u, v, w] of structures)
    m.visible = !blocks(u, v, w / 2 + 0.6, 3.6, 0, 12);
  const behindTrain =
    ride !== "train" &&
    cars.some((car) =>
      blocks(car.position.x, car.position.z, 2.25, 1.36, 0, 3.65),
    );
  for (const car of cars) car.visible = !behindTrain;
  for (const puff of steam) puff.visible = !behindTrain;
  for (const tree of palms) {
    const { x: u, z: v } = tree.position,
      h = tree.scale.y * 4.85;
    tree.visible =
      !blocks(u, v, 0.85, 0.85, 0, h) &&
      !blocks(u, v, 2.5, 2.5, h - 1.28, h + 1.8);
  }
  for (const canopy of parasols)
    canopy.visible =
      !blocks(canopy.position.x, canopy.position.z, 1.95, 1.95, 2, 3) &&
      !blocks(canopy.position.x, canopy.position.z, 0.23, 0.23, 0, 2.7);
  cam.updateMatrixWorld();
}
let last = 0;
renderer.setAnimationLoop((ms) => {
  const dt = Math.min(0.08, (ms - last) / 1000);
  last = ms;
  if (chart.active) {
    chart.draw();
    return;
  }
  if (!dialog.open) {
    time += dt;
    update(dt);
    if (!diving && !boating) projectShadows(pos, enhanced);
    if (enhanced) composer.render(dt);
    else renderer.render(activeScene(), cam);
  }
});
