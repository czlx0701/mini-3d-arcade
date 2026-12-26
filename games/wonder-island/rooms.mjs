import * as T from '../candy-tail-3d/vendor/three.module.min.js';
import { group, ball, box, ring, bake, cream, PI, sin, cos, tau } from './toys.mjs';
import { createAnimal } from './animals.mjs';
import { decor, furniture, paint, star } from './furnishings.mjs';

const props = {
  lounge: ['paint', 'ball', 'cube', 'brick', 'box'],
  bath: ['soap', 'ducky', 'towel'],
  bed: ['book', 'bearToy', 'pillow'],
};
const fixtures = { lounge: 'sofa', bath: 'tub', bed: 'bed' };
const cubes = props.lounge.slice(2);
const clamp = T.MathUtils.clamp;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function makeRoom(room, home, play, save) {
  const bath = room === 'bath',
    bed = room === 'bed',
    lounge = room === 'lounge';
  const data = (home[room] ??= { spots: {}, stack: [], docked: false });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-5, 5, 4, -4, 0.1, 100);
  const sun = new T.DirectionalLight(0xffefd5, 2.02);
  sun.position.set(-4, 9, 5);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 10, bottom: -10, near: 0.1, far: 35 });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.025;
  const sky = new T.HemisphereLight(0xfff9f1, 0xffdddc, 1.98);
  const lamp = new T.PointLight(0xffad44, 0, 5);
  scene.add(sun, sky, lamp);
  const { back, floor } = decor(scene, room);
  const main = fixtures[room],
    names = props[room];
  const actors = new Map(),
    actor = group(scene),
    objects = { pet: actor };
  for (const n of [main, ...names, ...(bath ? ['tap', 'water'] : bed ? ['lamp', 'quilt'] : [])])
    objects[n] = furniture(scene, n);
  const stains = paint.map((c) => {
    const g = group(actor);
    for (const [x, y, z, r] of [
      [-0.27, 0.55, 0.33, 0.108],
      [0.2, 0.41, 0.365, 0.069],
      [0.37, 1.04, 0.404, 0.09],
      [-0.35, 1.22, 0.411, 0.07],
    ])
      ball(g, c, x, y, z, r, r * 0.82, 0.044);
    bake(g);
    return g;
  });
  const foam = group(actor);
  for (let k = 0; k < 11; k++)
    ball(
      foam,
      k % 2 ? 0xe2ffff : 0xffffff,
      0.37 * cos(k * 2.4),
      1.53 + 0.13 * sin(k * 1.37),
      0.187 * sin(k * 2.4),
      0.155 + 0.044 * sin(k),
    );
  bake(foam);
  const wet = group(actor);
  for (let k = -1; k <= 1; k++)
    ball(wet, 0x43b7ed, k * 0.38, 1.1 + 0.12 * cos(k * 3), 0.54, 0.043, 0.095, 0.047);
  bake(wet);
  const halo = ring(scene, new T.MeshBasicMaterial({ color: 0xfff9a2 }), 0, 0.1, 0, 0.78, 0.046);
  halo.rotation.x = -PI / 2;
  halo.castShadow = false;
  const joy = group(scene);
  for (const s of [-1, 1])
    ball(joy, 0xff3962, 0.12 * s, 0, 0, 0.15, 0.229, 0.111).rotation.z = -s * 0.72;
  bake(joy).castShadow = false;
  const trails = Array.from({ length: 12 }, () => {
    const g = group(scene);
    const m = new T.MeshBasicMaterial({ color: 0xffffff });
    ball(g, m, 0, 0, 0, 0.124, 0.025, 0.127);
    for (let k = -1; k <= 1; k++)
      ball(g, m, k * 0.116, 0, -0.145 + 0.045 * Math.abs(k), 0.052, 0.018, 0.056);
    g.visible = false;
    return { g, m, end: 0 };
  });
  const bubbles = bath
    ? Array.from({ length: 13 }, (_, k) => {
        const g = group(scene);
        ball(
          g,
          new T.MeshBasicMaterial({
            color: k % 2 ? 0xbdffff : 0xffcaff,
            transparent: true,
            opacity: 0.59,
          }),
          0,
          0,
          0,
          0.19,
        ).castShadow = false;
        ball(g, 0xffffff, -0.054, 0.073, 0.145, 0.052).castShadow = false;
        g.visible = false;
        return g;
      })
    : [];
  const stream = bath ? box(scene, 0x7cdfff, 0, 0, 0, 0.093, 1, 0.093) : null;
  const stars = bed
    ? Array.from({ length: 14 }, (_, k) => {
        const g = group(scene);
        star(g, 0, 0, 0, 0.136 + 0.06 * sin(k), k % 2 ? cream : 0xffdf65);
        const mesh = bake(g);
        mesh.castShadow = false;
        mesh.material = new T.MeshBasicMaterial({ vertexColors: true });
        return g;
      })
    : [];
  const S = sin(0.48),
    C = cos(0.48);
  let unit,
    W,
    H,
    focusX,
    focusZ,
    model,
    kind,
    petState,
    hand,
    now = 0,
    reaction = '',
    until = 0,
    trail = 0,
    lastPrint;
  let waterHeight = data.full ? 1 : 0.32,
    bubbleStart = -10,
    story = -10,
    flight = null,
    aim = null,
    settle = 0;
  const grounded = {};
  const fixed = (x, z, y = 0) => new T.Vector3(x, y, z);
  function project(v, up = 0) {
    return { x: innerWidth / 2 + v.x * unit, y: innerHeight / 2 + (v.z * S - (v.y + up) * C) * unit };
  }
  function screen(n) {
    const p = objects[n];
    const up =
      {
        pet: 1.13,
        tap: 1.31,
        lamp: 1.03,
        bed: 1,
        tub: 0.76,
        sofa: 1,
        paint: 0.19,
        book: 0.19,
        bearToy: 0.66,
      }[n] ?? 0.44;
    return project(p.position, up);
  }
  function layout() {
    hand = null;
    flight = null;
    unit = Math.min(innerWidth / 6.9, innerHeight / 6.8);
    W = innerWidth / unit;
    H = innerHeight / unit;
    Object.assign(camera, { left: -W / 2, right: W / 2, bottom: -H / 2, top: H / 2 });
    camera.position.set(0, 36 * S, 36 * C);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const wide = W > 9;
    focusX = wide ? 1.39 : 0.61;
    focusZ = wide ? 0.46 : -Math.min(2.9, H * 0.155);
    if (lounge && !wide) focusX = 0.84;
    back.position.z = focusZ - 2.05;
    floor.scale.z = Math.max(1, H / 10);
    objects[main].position.set(focusX, 0.04, focusZ);
    if (bath) objects.tap.position.set(focusX + 1.55, 1.06, focusZ - 0.6);
    if (bed) objects.lamp.position.set(focusX - 2.76, 0.08, focusZ - 0.35);
    grounded.pet = fixed(wide ? -2.37 : -1.98, wide ? 1.19 : 1.46, 0.07);
    const gap = Math.min(2.15, W / (names.length + 0.41));
    names.forEach(
      (n, k) =>
        (grounded[n] = fixed((k - (names.length - 1) / 2) * gap, Math.min(H * 0.316, 4.32) / S, 0.08)),
    );
    for (const tr of trails) tr.g.visible = false;
    lastPrint = null;
    positionAll();
  }
  function spot(n) {
    const pos = data.spots[n];
    return pos ? fixed(pos[0] * W, (pos[1] * H) / S, 0.083) : grounded[n];
  }
  function place(n, v) {
    // Reserve a footprint on the floor. Explicit stacking and docking use
    // separate positions, so they remain available even in a crowded room.
    const others = [...names, 'pet'].filter(
      (k) => k !== n && !(k === 'pet' && data.docked) && !data.stack.slice(1).includes(k),
    );
    for (let r = 0; r < 8; r += 0.24) {
      for (let k = 0; k < 24; k++) {
        const x = clamp((v.x + r * cos((k * tau) / 24)) / W, -0.405, 0.405) * W;
        const z = (clamp(((v.z + r * sin((k * tau) / 24)) * S) / H, -0.045, 0.314) * H) / S;
        if (Math.abs(x - focusX) < 2.35 && Math.abs(z - focusZ) < 1.68) continue;
        if (
          others.some((other) => {
            const q = spot(other);
            return Math.hypot(x - q.x, z - q.z) < (n === 'pet' || other === 'pet' ? 1.29 : 1.03);
          })
        )
          continue;
        data.spots[n] = [x / W, (z * S) / H];
        return;
      }
    }
  }
  function positionAll() {
    for (const n of names) objects[n].position.copy(spot(n));
    actor.position.copy(spot('pet'));
    actor.scale.setScalar(1.22);
    if (data.docked) {
      actor.position.set(
        focusX,
        bath ? Math.max(0.31, waterHeight - 0.58) : 1.07,
        focusZ + (bath ? -0.1 : 0),
      );
      if (bed) actor.position.z -= 0.34;
    }
    if (data.stack.length) {
      const origin = spot(data.stack[0]);
      data.stack.forEach((n, k) =>
        objects[n].position.copy(origin).addScaledVector(camera.up, k * 0.843),
      );
    }
    if (bath) {
      objects.water.position.set(focusX, waterHeight, focusZ);
      if (data.duck)
        objects.ducky.position.set(
          focusX - 0.94,
          waterHeight + 0.12 + 0.038 * sin(now * 4),
          focusZ + 0.27,
        );
    }
    if (bed) {
      objects.quilt.position.set(focusX, 1.12, focusZ + 0.81);
      objects.quilt.visible = !!data.cover;
      if (data.hug)
        objects.bearToy.position.set(
          actor.position.x + 0.48,
          actor.position.y + 0.37,
          actor.position.z + 0.53,
        );
      if (data.pillow) objects.pillow.position.set(focusX - 0.99, 1.14, focusZ);
    }
  }
  function select(name) {
    if (model) model.visible = false;
    if (!actors.has(name)) {
      const a = createAnimal(name);
      actor.add(a);
      actors.set(name, a);
    }
    kind = name;
    petState = home.pets[name] ??= {};
    model = actors.get(name);
    model.visible = true;
    hand = null;
    until = 0;
    lastPrint = null;
    positionAll();
  }
  function react(sound = 'chime', action = 'happy', length = 0.7) {
    play(sound);
    reaction = action;
    until = now + length;
  }
  function prints() {
    const v = actor.position;
    if (
      data.docked ||
      (!petState.wet && petState.color == null) ||
      (lastPrint && v.distanceTo(lastPrint) < 0.34)
    )
      return;
    const tr = trails[trail++ % trails.length];
    tr.g.visible = true;
    tr.end = now + 4;
    tr.g.position.set(v.x + (trail % 2 ? 0.19 : -0.19), 0.096, v.z + 0.11);
    tr.m.color.setHex(petState.wet ? 0x67ceff : paint[petState.color]);
    lastPrint = v.clone();
  }
  function detach(n) {
    if (n === 'pet') {
      data.docked = false;
      data.cover = false;
    }
    if (n === 'ducky') data.duck = false;
    if (n === 'pillow') data.pillow = false;
    if (n === 'bearToy') data.hug = false;
    if (data.stack.includes(n)) {
      for (const k of data.stack) place(k, objects[k].position);
      data.stack = data.stack.filter((k) => k !== n);
    }
  }
  function hit(p, skip) {
    let result,
      best = Infinity;
    for (const n of [...names, 'pet', bath ? 'tap' : bed ? 'lamp' : null]) {
      if (!n || n === skip) continue;
      const a = screen(n),
        dx = a.x - p.x,
        dy = a.y - p.y;
      const gap = Math.hypot(dx, dy * (n === 'pet' ? 0.69 : 1));
      if (gap < best && gap < Math.max(23, unit * (n === 'pet' ? 0.85 : 0.67))) {
        best = gap;
        result = n;
      }
    }
    if (result) return result;
    const a = screen(main);
    if (Math.abs(p.x - a.x) < unit * 1.93 && Math.abs(p.y - a.y) < unit * 1.05) return main;
  }
  function dock() {
    data.docked = true;
    if (bath) {
      if (!data.full) data.full = true;
      petState.wet = true;
      if (petState.soapy) {
        delete petState.color;
        petState.soapy = false;
      }
      react('water', 'swim', 1.2);
    } else if (bed) {
      data.cover = true;
      react('drop', 'idle', 0.2);
    } else react('pick');
  }
  function scatter() {
    const pieces = data.stack.length ? [...data.stack] : cubes;
    data.stack = [];
    pieces.forEach((n, i) => {
      const q = grounded[n].clone();
      q.z -= i % 2 ? 1 : 0.25;
      place(n, q);
      objects[n].userData.pop = now + 0.6 + i * 0.107;
    });
    react('drum');
  }
  function launch(n) {
    const g = objects[n];
    flight = { n, from: g.position.clone(), to: spot(n), start: now };
    flight.from.set(actor.position.x, actor.position.y + 0.92, actor.position.z + 0.48);
    react(kind === 'dog' ? 'dog' : 'pick');
  }
  function use(n, target, moved) {
    if (moved) {
      const v = objects[n].position;
      if (n === 'pet') {
        if (target === main) {
          dock();
          return;
        }
        if (names.includes(target)) {
          use(target, 'pet', false);
          return;
        }
        place(n, v);
        react('drop', 'idle', 0.14);
        return;
      }
      if (cubes.includes(n) && cubes.includes(target)) {
        const stack = data.stack.includes(target) ? data.stack : [target];
        data.stack = [...stack, n];
        play('chime');
        return;
      }
      if (n === 'ball' && cubes.includes(target)) {
        scatter();
        return;
      }
      if (target !== 'pet' && target !== main) {
        place(n, v);
        play('drop');
        return;
      }
    }
    if (n === main || n === 'pet') {
      if (data.docked && bed) {
        data.cover = !data.cover;
        play('pick');
      } else if (data.docked && bath) {
        react('water', 'swim');
        bubbleStart = now;
      } else if (data.docked) {
        react('drum');
        settle = now + 0.73;
      } else dock();
    } else if (n === 'paint') {
      petState.color = ((petState.color ?? -1) + 1) % paint.length;
      petState.wet = petState.soapy = false;
      lastPrint = null;
      prints();
      react('pick');
    } else if (n === 'ball') launch(n);
    else if (cubes.includes(n)) {
      if (data.stack.length === 3) scatter();
      else {
        if (!data.stack.length) data.stack = [n];
        const next = data.stack.includes(n) ? cubes.find((k) => !data.stack.includes(k)) : n;
        data.stack.push(next);
        play('drop');
      }
    } else if (n === 'tap') {
      if (data.docked && (petState.color != null || petState.soapy)) {
        delete petState.color;
        petState.soapy = false;
        petState.wet = true;
        data.full = true;
      } else data.full = !data.full;
      react('water', 'swim');
    } else if (n === 'soap') {
      petState.soapy = true;
      petState.wet = true;
      bubbleStart = now;
      if (data.docked) {
        data.full = true;
        delete petState.color;
      }
      react('water');
    } else if (n === 'towel') {
      if (petState.soapy) delete petState.color;
      petState.wet = petState.soapy = false;
      if (data.docked) {
        data.docked = false;
        delete data.spots.pet;
      }
      react();
    } else if (n === 'ducky') {
      data.duck = !data.duck;
      if (!data.duck) delete data.spots.ducky;
      else data.full = true;
      react('duck');
    } else if (n === 'lamp') {
      data.dark = !data.dark;
      play('chime');
    } else if (n === 'bearToy') {
      data.hug = !data.hug;
      react('pick');
    } else if (n === 'book') {
      story = now;
      react('bird');
    } else if (n === 'pillow') {
      if (target === 'pet') launch(n);
      else {
        data.pillow = !data.pillow;
        play('drop');
      }
    }
  }
  function down(e) {
    if (hand) return;
    const p = { x: e.clientX, y: e.clientY };
    for (const g of bubbles)
      if (g.visible && dist(p, project(g.position)) < Math.max(23, 0.33 * unit)) {
        g.visible = false;
        g.userData.popped = true;
        play('pick');
        return;
      }
    const n = hit(p);
    hand = { n, p, id: e.pointerId, moved: false };
    e.target.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (hand?.id !== e.pointerId) return;
    const { n, p } = hand,
      at = { x: e.clientX, y: e.clientY };
    if (![...names, 'pet'].includes(n) || (!hand.moved && dist(p, at) < 9)) return;
    if (!hand.moved) {
      hand.moved = true;
      flight = null;
      play('pick');
    }
    const v = objects[n].position;
    v.set(
      clamp((at.x - innerWidth / 2) / unit, -W * 0.42, W * 0.42),
      0.59,
      clamp(((at.y - innerHeight / 2) / unit + 0.35) / S, -1.05, (H * 0.31) / S),
    );
    hand.target = hit(at, n);
    if (n === 'pet') prints();
  }
  function up(e) {
    if (hand?.id !== e.pointerId) return;
    move(e);
    const { n, moved, target } = hand;
    hand = null;
    if (n) {
      if (moved) detach(n);
      use(n, target, moved);
    } else {
      detach('pet');
      place(
        'pet',
        fixed((e.clientX - innerWidth / 2) / unit, (e.clientY - innerHeight / 2) / unit / S),
      );
      react('paw', 'walk', 0.39);
    }
    positionAll();
    prints();
    save();
  }
  function cancel() {
    hand = null;
    positionAll();
  }
  function draw(renderer, dt) {
    now += dt;
    const held = hand?.moved ? hand.n : null;
    const previous = held ? objects[held].position.clone() : null;

    const level = data.full ? 1 : 0.32;
    waterHeight += (level - waterHeight) * (1 - Math.exp(-dt * 3));
    positionAll();
    if (held) objects[held].position.copy(previous);
    if (held === 'pet') actor.position.y = 0.62;
    if (lounge) {
      for (const n of cubes) {
        const life = objects[n].userData.pop - now;
        if (life > 0 && held !== n) objects[n].position.y += Math.abs(sin(life * 8)) * life;
      }
      if (settle > now && data.docked) actor.position.y += 0.87 * Math.abs(sin((settle - now) * 8));
    }
    if (flight) {
      const u = clamp((now - flight.start) / 0.85, 0, 1);
      const g = objects[flight.n];
      g.position.lerpVectors(flight.from, flight.to, u);
      g.position.y += 1.45 * sin(u * PI);
      if (u === 1) flight = null;
    }
    if (bath) {
      stream.visible = Math.abs(level - waterHeight) > 0.045 && data.full;
      stream.position.set(focusX + 0.94, 1.17 + waterHeight * 0.5, focusZ - 0.6);
      stream.scale.y = 1.78 - waterHeight;
      objects.ducky.rotation.z = data.duck ? 0.09 * sin(now * 4) : 0;
      bubbles.forEach((g, k) => {
        const u = (now - bubbleStart - k * 0.095) / 3.45;
        if (g.userData.start !== bubbleStart) {
          g.userData.start = bubbleStart;
          g.userData.popped = false;
        }
        g.visible = !g.userData.popped && u >= 0 && u < 1;
        if (g.visible) {
          g.position.set(
            actor.position.x + 1.23 * sin(3 * k + u * 3),
            actor.position.y + 0.58 + 3.45 * u,
            actor.position.z + 0.97 + 0.22 * cos(k * 2),
          );
          g.scale.setScalar(0.72 + 0.64 * sin(PI * u));
        }
      });
    }
    const asleep = bed && data.docked && data.cover && data.dark;
    if (bed) {
      sky.intensity += ((data.dark ? 0.78 : 1.98) - sky.intensity) * dt * 6;
      sun.intensity += ((data.dark ? 0.44 : 2.02) - sun.intensity) * dt * 6;
      sky.color.set(data.dark ? 0xc0c7ff : 0xfff9f1);
      lamp.position.copy(objects.lamp.position);
      lamp.position.y += 1.19;
      lamp.intensity = data.dark ? 0.9 : 3;
      stars.forEach((g, k) => {
        const u = now - story;
        g.visible = u < 5 || asleep;
        g.position.set(
          3.03 * sin(k * 17.8),
          2.51 + 0.45 * sin(now * 2 + k) + 0.63 * cos(k * 2),
          focusZ - 0.61,
        );
        g.scale.setScalar(0.86 + 0.23 * sin(k + now * 4));
        g.rotation.z = 0.24 * sin(k + now);
      });
    }
    stains.forEach((g, k) => (g.visible = petState.color === k));
    foam.visible = !!petState.soapy;
    wet.visible = !!petState.wet && !foam.visible;
    wet.position.y = -0.59 * ((now * 1.35) % 1);
    for (const tr of trails)
      if (tr.g.visible) {
        tr.g.visible = tr.end > now;
        tr.g.scale.setScalar(clamp((tr.end - now) * 2, 0, 1));
      }
    const action =
      held === 'pet'
        ? 'held'
        : asleep
          ? 'sleep'
          : until > now
            ? reaction
            : bath && data.docked && data.full
              ? 'swim'
              : 'idle';
    model.userData.animate(now, {
      action,
      lookX: held ? clamp(objects[held].position.x - actor.position.x, -1, 1) : 0,
      lookY: -0.25,
    });
    joy.visible = action === 'happy';
    joy.position.copy(actor.position);
    joy.position.x += 0.69;
    joy.position.y += 2.25 + 0.13 * sin(now * 5);
    halo.visible = !!held;
    if (held) {
      const target = hand.target || (held === 'pet' ? main : 'pet');
      halo.position.copy(objects[target].position);
      halo.position.y += target === main ? 1.23 : 0.092;
      halo.scale.setScalar(target === main ? 1.6 : 1);
    }
    renderer.render(scene, camera);
  }
  layout();
  return { resize: layout, select, screen, down, move, up, cancel, draw };
}
