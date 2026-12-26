import * as T from '../candy-tail-3d/vendor/three.module.min.js';
import {
  group,
  ball,
  box,
  ring,
  tube,
  blossom,
  bake,
  toy,
  cream,
  wood,
  teal,
  honey,
  leaf,
  coral,
  ink,
  PI,
  sin,
  cos,
  tau,
} from './toys.mjs';
import { createAnimal } from './animals.mjs';
import { response } from './feeding.mjs';

const pantry = ['apple', 'pear', 'carrot', 'fish', 'honey'];
const shades = { apple: 0xe43930, pear: 0xffcf42, carrot: 0xff822a, fish: 0x61b4df, honey: 0xffb325 };
const white = 0xfffbec,
  mint = 0x70d7bc,
  dark = 0x245468;
const clamp = T.MathUtils.clamp;
function room(scene) {
  const wall = group(scene),
    shelf = group(scene),
    counter = group(scene);
  box(wall, 0xffdfb4, 0, 4, -0.21, 32, 12, 0.28);
  for (let x = -10; x <= 10; x++)
    for (let y = 0; y < 3; y++)
      box(wall, (x + y) % 2 ? 0xaee8d8 : 0xc7f3e1, x, y + 0.48, 0, 0.98, 0.97, 0.12);
  // A small framed view of the island above the worktop.
  box(wall, wood, 0, 2.42, 0.14, 3.92, 3.42, 0.22, 0.11);
  box(wall, 0x7fdff3, 0, 2.42, 0.27, 3.62, 3.08, 0.12);
  ball(wall, 0xffdf68, 0.95, 3.12, 0.36, 0.37, 0.37, 0.05);
  for (const x of [-1, 1]) {
    ball(wall, 0x78cc65, x, 1.56, 0.37, 0.8, 0.69, 0.068);
    ball(wall, 0xb6e659, x * 0.48, 1.28, 0.46, 1.14, 0.48, 0.056);
    for (let j = -1; j <= 1; j++)
      ball(wall, white, -0.91 + j * 0.25, 3.21, 0.39, 0.26, j ? 0.135 : 0.228, 0.04);
  }
  for (const x of [-1.82, 0, 1.82]) box(wall, cream, x, 2.42, 0.55, 0.114, 3.2, 0.12);
  for (const y of [0.91, 2.56, 3.96]) box(wall, cream, 0, y, 0.56, 3.8, 0.13, 0.12);
  box(wall, wood, 0, 0.83, 0.58, 4.19, 0.2, 0.63);
  for (let k = -4; k <= 4; k++) {
    const c = k % 2 ? 0xfa6858 : 0xff9e83;
    box(wall, c, k * 0.45, 3.84, 0.63, 0.46, 0.67, 0.19, 0.09);
    ball(wall, c, k * 0.45, 3.53, 0.63, 0.225, 0.18, 0.093);
  }
  for (const side of [-1, 1]) {
    box(wall, wood, side * 4.64, 1.68, 0.3, 3.79, 0.21, 0.72);
    for (let k = 0; k < 3; k++) {
      const x = side * (3.35 + k * 0.87);
      tube(wall, [white, 0xfba787, teal][k], x, 2.2, 0.39, 0.346, 0.84);
      ball(wall, wood, x, 2.67, 0.39, 0.36, 0.12, 0.36);
      ball(wall, wood, x, 2.81, 0.39, 0.088);
      blossom(wall, cream, x, 2.2, 0.73, 0.15).rotation.x = 0;
    }
    for (let k = 0; k < 3; k++) {
      const x = side * (3.42 + k * 0.85);
      box(wall, wood, x, 1, 0.35, 0.105, 0.87, 0.095);
      ball(wall, k === 2 ? coral : 0xffb148, x, 0.71, 0.38, 0.216, 0.29, 0.106);
    }
  }
  bake(wall);
  // Planks run along the long edge. Keep the front lip below the plates.
  for (let k = -6; k <= 6; k++) {
    box(counter, k % 2 ? 0xf5c58a : 0xffd099, 0, -0.17, k * 1.54, 32, 0.33, 1.53, 0.036);
  }
  bake(counter);
  box(shelf, wood, 0, -0.23, 0, 32, 0.42, 0.39);
  box(shelf, teal, 0, -2.71, 0, 32, 4.5, 0.25);
  for (let i = -8; i <= 8; i++) {
    box(shelf, mint, i * 1.78, -1.63, 0.17, 1.69, 2.15, 0.15);
    ball(shelf, honey, i * 1.78, -0.99, 0.32, 0.135);
  }
  bake(shelf);
  return { wall, counter, shelf };
}
export function oven(scene) {
  const g = group(scene),
    body = group(g);
  box(body, 0xe54832, 0, 1, 0, 2.25, 1.98, 1.57, 0.23);
  box(body, coral, 0, 1.12, 0.01, 2.27, 1.82, 1.62, 0.23);
  box(body, cream, 0, 1.71, 0.813, 2, 0.45, 0.089, 0.09);
  box(body, ink, 0, 0.86, 0.82, 1.98, 1.23, 0.107, 0.099);
  for (const s of [-1, 1]) {
    ball(body, teal, 0.74 * s, 1.71, 0.94, 0.158, 0.158, 0.1);
    box(body, cream, 0.74 * s, 1.78, 1.035, 0.032, 0.094, 0.034);
    box(body, wood, 0.76 * s, 0.08, 0.4, 0.27, 0.19, 0.44);
  }
  box(body, cream, 0, 1.37, 0.975, 1.55, 0.145, 0.17);
  for (const x of [-0.24, 0, 0.24]) ball(body, 0xf3a125, x, 1.7, 0.883, 0.055);
  bake(body);
  const glass = new T.MeshStandardMaterial({ color: dark });
  box(g, glass, 0, 0.82, 0.891, 1.68, 0.878, 0.065, 0.032);
  const bun = group(g, 0, 0.65, 1);
  ball(bun, 0xffc043, 0, 0, 0, 0.51, 0.24, 0.06);
  for (let k = -1; k <= 1; k++)
    box(bun, cream, k * 0.22, 0.076, 0.063, 0.058, 0.16, 0.027).rotation.z = -0.38;
  bake(bun);
  const dial = group(g, 0, 2.15, 0);
  ball(dial, teal, 0, 0, 0, 0.31, 0.31, 0.22);
  ball(dial, white, 0, 0, 0.18, 0.25, 0.25, 0.066);
  const needle = box(dial, coral, 0, 0, 0.255, 0.04, 0.29, 0.031);
  return { g, glass, bun, needle };
}
function slices(parent, kind) {
  const g = group(parent);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.238;
    if (kind === 'honey') ball(g, shades[kind], x, 0.074, i * 0.108, 0.24, 0.084, 0.25);
    else if (kind === 'carrot')
      tube(g, shades[kind], x, 0.15, -i * 0.082, 0.19, 0.21).rotation.z = -0.34;
    else {
      ball(g, shades[kind], x, 0.14, 0, 0.142, 0.145, 0.34).rotation.y = i * 0.38;
      ball(g, kind === 'fish' ? 0xff9d83 : white, x, 0.21, 0, 0.116, 0.088, 0.29).rotation.y = i * 0.38;
    }
  }
  bake(g);
  return g;
}
function pastry(parent, kind) {
  const g = group(parent);
  const cake = kind === 'carrot' || kind === 'honey';
  tube(g, 0xcf722c, 0, 0.203, 0, 0.78, 0.34, 0.675);
  tube(g, cake ? white : shades[kind], 0, 0.38, 0, 0.714, 0.123);
  if (!cake) {
    for (let i = 0; i < 20; i++)
      ball(g, 0xffbc51, 0.707 * sin((tau * i) / 20), 0.38, 0.707 * cos((tau * i) / 20), 0.124);
    for (const s of [-1, 1])
      for (let i = -1; i <= 1; i++)
        box(
          g,
          0xffd479,
          0.235 * i,
          0.47,
          0.235 * i * s,
          1.31 - Math.abs(i) * 0.19,
          0.063,
          0.097,
          0.026,
        ).rotation.y = (s * PI) / 4;
  } else {
    tube(g, cream, 0, 0.195, 0, 0.756, 0.067);
    for (let i = 0; i < 12; i++)
      ball(g, white, 0.623 * sin((tau * i) / 12), 0.46, 0.623 * cos((tau * i) / 12), 0.131);
  }
  bake(g);
  return g;
}
export function createKitchen(play, saved, commit) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-5, 5, 4, -4, 0.1, 100);
  scene.background = new T.Color(0x9be6c9);
  const light = new T.DirectionalLight(0xfff3dd, 2.15);
  light.position.set(-4, 10, 5);
  light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -9, right: 9, bottom: -10, top: 10, near: 0.1, far: 32 });
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.normalBias = 0.027;
  scene.add(light, new T.HemisphereLight(0xfff9f1, 0xffdec4, 1.96));
  const { wall, counter, shelf } = room(scene);
  const stove = oven(scene),
    board = group(scene),
    prep = group(scene),
    chef = group(scene);
  box(board, wood, 0, 0.13, 0, 3.45, 0.22, 2.32, 0.104);
  box(board, 0xffdb95, 0, 0.24, 0, 3.4, 0.13, 2.27, 0.055);
  for (const s of [-1, 1]) box(board, 0xe49a47, s * 1.48, 0.31, 0, 0.078, 0.025, 2.05);
  bake(board);
  const choices = {},
    dishes = {},
    guests = new Map();
  for (const kind of pantry) {
    const plate = group(scene);
    tube(plate, teal, 0, 0.086, 0, 0.627, 0.12, 0.51);
    tube(plate, white, 0, 0.157, 0, 0.602, 0.045);
    bake(plate);
    const raw = group(scene);
    toy(raw, kind);
    choices[kind] = { plate, raw };
    dishes[kind] = pastry(prep, kind);
  }
  const cut = [0, 1].map(() => Object.fromEntries(pantry.map((k) => [k, slices(prep, k)])));
  const toppings = [0, 1].map(() =>
    Object.fromEntries(
      pantry.map((k) => {
        const g = group(prep);
        toy(g, k);
        return [k, g];
      }),
    ),
  );
  const hearts = group(scene);
  for (const s of [-1, 1])
    ball(hearts, 0xff3868, 0.1 * s, 0, 0, 0.134, 0.221, 0.1).rotation.z = -s * 0.72;
  bake(hearts);
  const arrow = group(scene);
  for (const s of [-1, 1])
    box(arrow, 0xffcc19, 0.108 * s, 0, 0, 0.16, 0.4, 0.15).rotation.z = -s * 0.72;
  bake(arrow);
  const glow = ring(scene, new T.MeshBasicMaterial({ color: 0xffeb52 }), 0, 0.03, 0, 1, 0.043);
  glow.rotation.x = -PI / 2;
  let recipe = Array.isArray(saved?.recipe)
    ? saved.recipe.filter((k) => pantry.includes(k)).slice(0, 2)
    : [];
  let ready = !!saved?.ready && recipe.length > 0;
  let step = 'idle',
    start = 0,
    t = 0,
    guest,
    kind,
    hand,
    look = 0,
    emotion = 'idle',
    until = 0;
  const persist = () => commit({ recipe: [...recipe], ready });
  const angle = 0.52,
    C = cos(angle),
    S = sin(angle);
  let unit, width, height, tall;
  function resize() {
    hand = null;
    unit = Math.min(innerWidth / (innerWidth >= innerHeight ? 9.8 : 6.75), innerHeight / 6.45);
    width = innerWidth / unit;
    height = innerHeight / unit;
    tall = width < 9.3;
    Object.assign(camera, { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 });
    camera.position.set(0, 36 * S, 36 * C);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const dx = tall ? 1.62 : Math.min(3.42, width * 0.304);
    const back = tall ? -Math.min(4.25, height * 0.29) : -1.02;
    const front = Math.min(height * 0.34, 4.65) / S;
    wall.position.z = back - 1.58;
    shelf.position.z = front + 1.1;
    counter.scale.z = (front + 1.12) / 10;
    chef.position.set(-dx, 0, back + 0.29);
    chef.scale.setScalar(tall ? 1.24 : 1.29);
    stove.g.position.set(dx, 0.069, back);
    board.position.z = tall ? 0.76 : 0.09;
    board.scale.set(tall ? 1.12 : 1, 1, tall ? 1.26 : 1);
    const spacing = Math.min(1.81, width / 5.24);
    pantry.forEach((food, k) => {
      const { plate, raw } = choices[food];
      plate.position.set((k - 2) * spacing, 0, front);
      raw.position.copy(plate.position);
      raw.position.y = 0.19;
      raw.scale.setScalar(Math.min(1.23, spacing * 0.79));
    });
  }
  function point(x, y, z) {
    return { x: innerWidth / 2 + x * unit, y: innerHeight / 2 + (z * S - y * C) * unit };
  }
  function screen(name) {
    if (choices[name]) {
      const p = choices[name].plate.position;
      return point(p.x, 0.53, p.z);
    }
    const p = name === 'oven' ? stove.g.position : name === 'chef' ? chef.position : board.position;
    return point(p.x, name === 'chef' ? 1.04 : name === 'oven' ? 0.98 : 0.51, p.z);
  }
  function hit(p) {
    for (const name of pantry) {
      const a = screen(name);
      if (Math.hypot(a.x - p.x, a.y - p.y) < Math.min(0.81 * unit, innerWidth / 10)) return name;
    }
    for (const name of ['oven', 'chef', 'board']) {
      const a = screen(name);
      if (
        Math.abs(p.x - a.x) < unit * (name === 'board' ? 1.91 : 1.18) &&
        Math.abs(p.y - a.y) < unit * (name === 'board' ? 0.88 : 1.18)
      )
        return name;
    }
  }
  let suggestion;
  function select(name) {
    suggestion = {
      rabbit: 'carrot',
      bear: 'honey',
      duck: 'pear',
      cat: 'fish',
      squirrel: 'apple',
      dog: 'apple',
    }[name];
    if (guest) guest.visible = false;
    if (!guests.has(name)) {
      const model = createAnimal(name);
      chef.add(model);
      guests.set(name, model);
    }
    kind = name;
    guest = guests.get(name);
    guest.visible = true;
    hand = null;
    emotion = 'idle';
    until = 0;
    if (step === 'decline') phase('idle');
  }
  function action(type, duration) {
    emotion = type;
    until = t + duration;
  }
  function phase(name) {
    step = name;
    start = t;
  }
  function reset() {
    hand = null;
    if (ready || step === 'bake') {
      ready = false;
      recipe = [];
    } else recipe.pop();
    phase('idle');
    persist();
    play('drop');
  }
  function likes(name) {
    return (
      recipe.some((food) => response(name, food) !== 'decline') &&
      (!recipe.includes('fish') || response(name, 'fish') !== 'decline')
    );
  }
  function use(name) {
    if (step !== 'idle') return;
    if (name === 'chef' && !ready) {
      action('happy', 0.7);
      play('pick');
      return;
    }
    if (ready) {
      if (name !== 'chef' && name !== 'board') return;
      if (!likes(kind)) {
        action('decline', 0.74);
        play('pushback');
        phase('decline');
        return;
      }
      action('eat', 1.15);
      play('nibble');
      phase('eat');
      return;
    }
    if (pantry.includes(name)) {
      if (recipe.length === 2) recipe.pop();
      recipe.push(name);
      play(name === 'honey' ? 'water' : 'crunch');
      phase('slice');
      persist();
    } else if ((name === 'board' || name === 'oven') && recipe.length) {
      phase('bake');
      play('drop');
    }
  }
  function down(e) {
    if (hand || step !== 'idle') return;
    const p = { x: e.clientX, y: e.clientY },
      name = hit(p);
    if (!name) return;
    hand = { name, p, at: p, id: e.pointerId, moved: false };
    e.target.setPointerCapture(e.pointerId);
    if (pantry.includes(name) || name === 'board') play('pick');
  }
  function move(e) {
    if (hand?.id !== e.pointerId) return;
    hand.at = { x: e.clientX, y: e.clientY };
    if (Math.hypot(hand.p.x - e.clientX, hand.p.y - e.clientY) > 10) hand.moved = true;
  }
  function up(e) {
    if (hand?.id !== e.pointerId) return;
    move(e);
    const { name, moved, at } = hand;
    hand = null;
    const target = hit(at);
    if (
      !moved ||
      target === name ||
      (pantry.includes(name) && target === 'board') ||
      (name === 'board' && target === (ready ? 'chef' : 'oven'))
    )
      use(name);
  }
  function floatAt(g, p, y) {
    const x = (p.x - innerWidth / 2) / unit;
    g.position.set(x, y, ((p.y - innerHeight / 2) / unit + y * C - 0.34) / S);
  }
  function draw(renderer, dt) {
    t += dt;
    const age = t - start;
    if (step === 'slice' && age > 0.32) phase('idle');
    if (step === 'bake' && age > 1.56) {
      ready = true;
      phase('idle');
      persist();
      play('chime');
      action('happy', 0.66);
    }
    if (step === 'eat' && age > 1.1) {
      recipe = [];
      ready = false;
      phase('idle');
      action('happy', 0.8);
      persist();
    }
    if (step === 'decline' && age > 1.6) phase('idle');
    const baking = step === 'bake',
      dragged = hand?.moved ? hand.name : null;
    const aim = ready ? 'chef' : recipe.length ? 'oven' : 'board';
    for (const food of pantry) {
      const { raw, plate } = choices[food];
      raw.position.copy(plate.position);
      raw.position.y = 0.19;
      if (!recipe.length && !hand && food === suggestion)
        raw.position.y += 0.17 * Math.max(0, sin(t * 3.2)) ** 4;
      if (dragged === food && !ready) floatAt(raw, hand.at, 1.6);
    }
    stove.glass.emissive.setHex(baking ? 0xff810b : 0);
    stove.bun.visible = baking;
    stove.bun.scale.y = 0.45 + Math.min(1, age) * 0.8;
    stove.needle.rotation.z = baking ? -age * 5 : 0;
    const primary = recipe[0];
    prep.visible = !!primary;
    prep.scale.setScalar(1);
    prep.position.set(0, 0.32, board.position.z);
    if (dragged === 'board') floatAt(prep, hand.at, 1.58);
    else if (baking) {
      const u = Math.min(1, age / 0.36);
      prep.position.lerp(stove.g.position, u);
      prep.position.y += sin(u * PI) * 0.66 + u;
      prep.scale.setScalar(1 - u);
    } else if (step === 'eat') {
      const u = Math.min(1, age / 0.82);
      prep.position.lerp(chef.position, u);
      prep.position.y += u * 1.21 + 0.45 * sin(u * PI);
      prep.position.z += u * 0.65;
      prep.scale.setScalar(1 - u);
    } else if (step === 'decline') prep.position.x = 0.14 * sin(age * 15) * Math.max(0, 1 - age);
    for (const k of pantry) {
      dishes[k].visible = ready && k === primary;
      for (let j = 0; j < 2; j++) {
        const piece = cut[j][k],
          top = toppings[j][k];
        const chosen = recipe[j] === k;
        const x = recipe.length === 2 ? (j ? 1 : -1) : 0;
        piece.visible = chosen && !ready;
        top.visible = chosen && ready;
        piece.position.set(
          x * 0.65,
          step === 'slice' && j === recipe.length - 1 ? 0.3 * Math.abs(sin(age * 15)) : 0,
          0,
        );
        top.position.set(x * 0.26, 0.53, 0);
        top.scale.setScalar(0.49);
      }
    }
    const dest = pantry.includes(dragged) ? 'board' : aim;
    const target =
      dest === 'chef' ? chef.position : dest === 'oven' ? stove.g.position : board.position;
    glow.visible = step === 'idle' && !!dragged;
    glow.position.set(target.x, 0.05, target.z);
    glow.scale.set(dest === 'board' ? 2 : 1.32, 1.25, 1);
    arrow.visible = !hand && step === 'idle' && !!primary;
    arrow.position.set(target.x, 2.81 + 0.07 * sin(5 * t), target.z + 0.3);
    if (!tall) arrow.position.set(target.x * 0.51, 1.14 + 0.07 * sin(5 * t), target.z);
    arrow.rotation.z = tall ? 0 : dest === 'chef' ? -PI / 2 : PI / 2;
    hearts.visible = emotion === 'happy' && until > t;
    hearts.position.set(chef.position.x + 0.76, 2.19 + 0.18 * sin(t * 6), chef.position.z);
    look +=
      (clamp(((hand?.at.x ?? innerWidth * 0.5) - screen('chef').x) / unit, -1, 1) - look) * dt * 6;
    guest.userData.animate(t, {
      action: t < until ? emotion : 'idle',
      remaining: until - t,
      lookX: look,
      lookY: -0.3,
    });
    renderer.render(scene, camera);
  }
  resize();
  return {
    likes,
    select,
    draw,
    down,
    move,
    up,
    screen,
    reset,
    resize,
    cancel() {
      hand = null;
    },
    get ready() {
      return ready;
    },
    get refusal() {
      return step === 'decline';
    },
  };
}
