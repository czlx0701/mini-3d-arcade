import * as T from '../candy-tail-3d/vendor/three.module.min.js';
import {
  group,
  box,
  ball,
  tube,
  blossom,
  toy,
  bake,
  cream,
  teal,
  honey,
  coral,
  wood,
  PI,
  sin,
} from './toys.mjs';
import { furniture, star } from './furnishings.mjs';
import { oven } from './kitchen.mjs';
import { route, clear } from './navigation.mjs';

// A second scene keeps the generous interior independent of the little
// exterior model. Empty window openings reveal the live outdoor render.
export function cottage(home) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  const ambient = new T.HemisphereLight(0xfff5e2, 0xffcfb0, 2);
  const light = new T.DirectionalLight(0xfff6ed, 1.62);
  light.position.set(-3, 9, 5);
  scene.add(ambient, light);
  const shell = group(scene),
    blocks = [];
  const white = 0xfff9ec,
    rose = 0xf8897c,
    mint = 0x67cdb6;
  const rooms = {
    lounge: [-4, 4, 0xffd998, 0xe77657],
    kitchen: [4, 4, 0xb6ebda, 0x279f97],
    bed: [-4, -4, 0xe2d6ff, 0x9471ca],
    bath: [4, -4, 0xa3e1f4, 0x47afd6],
  };
  const pos = { x: -3.65, z: 6.65 };
  let path = [];
  const name = () => (pos.x < 0 ? (pos.z > 0 ? 'lounge' : 'bed') : pos.z > 0 ? 'kitchen' : 'bath');
  function line(x, z, len, vertical = false) {
    const steps = Math.ceil(len / 0.32);
    for (let n = 0; n <= steps; n++) {
      const u = len * (n / steps - 0.5);
      blocks.push({ x: x + (vertical ? 0 : u), z: z + (vertical ? u : 0), r: 0.43 });
    }
  }
  // Four openings form a loop. Matching coloured door jambs frame the next room.
  for (const [id, [x, z, color, accent]] of Object.entries(rooms)) {
    const floor = group(scene, x, 0, z);
    const wet = id === 'bath' || id === 'kitchen';
    for (let j = 0; j < 8; j++)
      box(
        floor,
        wet ? (j % 2 ? 0xe6fafa : 0xd2eeef) : j % 2 ? 0xf8cd94 : 0xffdba7,
        0,
        -0.09,
        j - 3.5,
        8,
        0.18,
        0.994,
        0.014,
      );
    bake(floor);
    floor.userData.floor = true;
    const rug = group(floor);
    tube(rug, cream, 0, 0.013, 0.35, 2.27, 0.019).scale.z = 0.7;
    tube(rug, accent, 0, 0.028, 0.35, 2.15, 0.02).scale.z = 0.7;
    for (let k = -3; k <= 3; k++)
      ball(rug, cream, k * 0.49, 0.043, 1.58 - 0.045 * k * k, 0.062, 0.012, 0.062);
    bake(rug);
    const ceiling = group(shell, x, 0, z);
    box(ceiling, white, 0, 4.57, 0, 8.04, 0.2, 8.04);
    for (let k = -3; k <= 3; k += 3) box(ceiling, wood, k, 4.39, 0, 0.18, 0.19, 8);
    tube(ceiling, wood, 0, 4, 0, 0.044, 0.82);
    tube(ceiling, accent, 0, 3.61, 0, 0.23, 0.49, 0.62);
    ball(ceiling, 0xfff2a3, 0, 3.34, 0, 0.28, 0.18, 0.28);
    const wall = group(shell, Math.sign(x) * 8, 0, z);
    wall.rotation.y = x < 0 ? PI / 2 : -PI / 2;
    windowWall(wall, color, accent);
    if (z < 0) windowWall(group(shell, x, 0, -8), color, accent);
    else if (x > 0) {
      const w = group(shell, x, 0, 8);
      w.rotation.y = PI;
      windowWall(w, color, accent);
    }
  }
  function windowWall(g, color, accent) {
    for (const s of [-1, 1]) {
      box(g, color, s * 2.98, 2.25, 0, 2.08, 4.54, 0.23);
      box(g, wood, s * 1.96, 1.96, 0.11, 0.19, 2.49, 0.34);
      box(g, accent, s * 1.74, 2.03, 0.26, 0.36, 2.48, 0.23, 0.11);
      for (let n = 0; n < 3; n++) box(g, white, s * (2.38 + n * 0.61), 2.25, 0.12, 0.11, 4.42, 0.026);
    }
    box(g, color, 0, 0.41, 0, 4.02, 0.84, 0.22);
    box(g, color, 0, 3.8, 0, 4.02, 1.44, 0.22);
    box(g, cream, 0, 1.95, 0, 0.085, 2.33, 0.23);
    box(g, cream, 0, 2.34, 0, 4.03, 0.085, 0.23);
    box(g, wood, 0, 0.82, 0.18, 4.33, 0.16, 0.58);
    for (let k = -4; k <= 4; k++) {
      box(g, k % 2 ? accent : cream, k * 0.46, 3.07, 0.3, 0.46, 0.49, 0.2);
      ball(g, k % 2 ? accent : cream, k * 0.46, 2.85, 0.3, 0.23, 0.15, 0.1);
    }
    tube(g, teal, 1.33, 1.06, 0.33, 0.21, 0.32, 0.15);
    for (let k = -1; k <= 1; k++)
      blossom(g, k ? rose : honey, 1.33 + k * 0.19, 1.42 - 0.14 * Math.abs(k), 0.33, 0.16).rotation.x =
        0;
    box(g, white, 0, 0.14, 0.14, 8, 0.28, 0.14);
  }
  function divider(x, z, vertical, door, color) {
    const wall = group(shell, x, 0, z);
    if (vertical) wall.rotation.y = -PI / 2;
    for (const s of [-1, 1]) {
      const len = 4 - s * door - 1.24,
        u = s * (4 - len / 2);
      box(wall, color, u, 2.25, 0, len, 4.56, 0.22);
      box(wall, white, u, 0.14, 0, len, 0.28, 0.29);
      box(wall, wood, door + s * 1.24, 1.54, 0, 0.19, 3.1, 0.39);
      line(x + (vertical ? 0 : u), z + (vertical ? u : 0), len, vertical);
    }
    box(wall, color, door, 3.81, 0, 2.58, 1.48, 0.24);
    box(wall, wood, door, 3.03, 0, 2.77, 0.22, 0.41);
    for (const s of [-1, 1]) star(wall, door, 3.39, s * 0.18, 0.23, honey);
  }
  divider(-4, 0, false, 2, 0xffdfab);
  divider(4, 0, false, -2, 0xbceadb);
  divider(0, 4, true, 0, 0xffdfab);
  divider(0, -4, true, 0, 0xe5d9ff);
  box(shell, 0xffdfab, -4, 2.25, 8, 8, 4.56, 0.21);
  const exit = group(scene, -3.65, 0, 7.82);
  box(exit, wood, 0, 1.49, 0, 2.46, 3.13, 0.31, 0.15);
  box(exit, teal, 0, 1.44, -0.12, 2.15, 2.91, 0.23, 0.115);
  ball(exit, honey, -0.79, 1.21, -0.32, 0.14);
  blossom(exit, cream, 0, 2.04, -0.25, 0.47).rotation.x = 0;
  bake(exit);
  exit.userData.room = 'exit';
  bake(shell);
  function station(id, x, z, width) {
    const g = group(scene, x, 0, z);
    g.userData.room = id;
    for (const dz of [-0.86, -0.29, 0.29, 0.86]) line(x, z + dz, width);
    // A soft contact shadow underneath each piece of furniture.
    ball(g, 0xb69178, 0, 0.052, 0, width * 0.71, 0.022, 1.24);
    return g;
  }
  function put(g, n, x, y, z, size = 1) {
    const m = furniture(g, n);
    m.position.set(x, y, z);
    m.scale.setScalar(size);
    return m;
  }
  const lounge = station('lounge', -5.49, 1.48, 3.94);
  put(lounge, 'sofa', 0, 0, 0);
  put(lounge, 'cube', 1.35, 0, 1.41, 0.7);
  put(lounge, 'brick', 1.35, 0.59, 1.41, 0.7);
  put(lounge, 'ball', -1.55, 0, 1.4);
  const bed = station('bed', -4.82, -5.87, 3.93);
  put(bed, 'bed', 0, 0, 0);
  put(bed, 'quilt', 0, 1, 0.84);
  put(bed, 'bearToy', -0.95, 1.12, -0.14, 0.85);
  put(bed, 'lamp', 2.41, 0, -0.28);
  blocks.push({ x: -2.41, z: -6.15, r: 0.88 });
  const bath = station('bath', 4.7, -5.62, 3.86);
  put(bath, 'tub', 0, 0, 0);
  put(bath, 'tap', 1.56, 1, -0.6);
  const water = put(bath, 'water', 0, 0.82, 0),
    duck = put(bath, 'ducky', -0.71, 0.83, 0.2);
  put(bath, 'soap', 0.62, 1.21, 0.86, 0.68);
  const kitchen = station('kitchen', 5.52, 1.52, 4.05);
  const stove = oven(kitchen);
  stove.g.position.x = -0.99;
  box(kitchen, mint, 1.12, 0.62, 0, 2.02, 1.24, 1.56, 0.1);
  box(kitchen, cream, 1.12, 1.28, 0, 2.17, 0.16, 1.74);
  for (const s of [-1, 1]) {
    box(kitchen, teal, 1.12 + s * 0.48, 0.63, 0.78, 0.92, 1.04, 0.085);
    ball(kitchen, honey, 1.12 + s * 0.18, 0.85, 0.87, 0.067);
  }
  for (const [x, n] of [
    [0.66, 'apple'],
    [1.49, 'pear'],
  ]) {
    const fruit = group(kitchen, x, 1.36, 0);
    toy(fruit, n);
  }
  function reset(id) {
    path = [];
    const [x, z] = rooms[id];
    pos.x = x;
    pos.z = z + 2;
    if (id === 'lounge') {
      pos.x = -3.65;
      pos.z = 6.65;
    }
  }
  function step(dx, dz) {
    const p = { x: pos.x + dx, z: pos.z + dz };
    if (Math.abs(p.x) > 7.55 || Math.abs(p.z) > 7.55 || !clear(pos, p, blocks)) return false;
    Object.assign(pos, p);
    return true;
  }
  function walk(input, dt) {
    if (input) path = [];
    if (!input && path.length) {
      const dx = path[0].x - pos.x,
        dz = path[0].z - pos.z,
        d = Math.hypot(dx, dz);
      if (d < 0.06) {
        path.shift();
        return false;
      }
      const scale = Math.max(d, dt * 2.38);
      input = { x: dx / scale, z: dz / scale };
    }
    if (!input) return false;
    const dx = input.x * dt * 2.38,
      dz = input.z * dt * 2.38;
    return step(dx, dz) || (dx && step(dx, 0)) || (dz && step(0, dz));
  }
  function hit(p, eyes) {
    const pick = eyes.pick(p, scene, camera);
    if (!pick) return;
    for (let obj = pick.object; obj; obj = obj.parent) {
      if (obj.userData.room) return obj.userData.room;
      if (obj.userData.floor) {
        const { x, z } = pick.point;
        path = route(
          pos,
          { x: T.MathUtils.clamp(x, -7.55, 7.55), z: T.MathUtils.clamp(z, -7.55, 7.55) },
          blocks,
          7.55,
          7.55,
        );
        break;
      }
    }
  }
  function draw(renderer, eyes, t, night) {
    camera.copy(eyes.camera, false);
    camera.position.set(pos.x, eyes.camera.position.y, pos.z);
    water.position.y = home.bath?.full === false ? 0.49 : 0.87;
    duck.position.y = water.position.y + 0.05 + 0.046 * sin(t * 3);
    duck.rotation.y = 0.28 * sin(t);
    ambient.intensity = night ? 1.42 : 2.05;
    light.intensity = home.bed?.dark && name() === 'bed' ? 0.47 : 1.54;
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, camera);
    renderer.autoClear = auto;
  }
  return {
    pos,
    reset,
    name,
    hit,
    walk,
    draw,
    stop: () => {
      path = [];
    },
  };
}
