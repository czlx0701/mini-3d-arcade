import { hands } from './hands.mjs';
import { weather } from './weather.mjs';
import { bonds } from './bonds.mjs';
import { life } from './life.mjs';
import { garden as createGarden, gardenPositions, buildGarden, gardenIcons } from './garden.mjs';
import { patioPositions, patioIcons, buildPatio, seats, patioTick, swingOffset } from './patio.mjs';
import { animalEyes } from './eyes.mjs';
import { cottage } from './cottage.mjs';
import { companions } from './companions.mjs';
import { archipelago, islands, ocean, floatie } from './archipelago.mjs';
import { clear, route } from './navigation.mjs';
import { makeRoom } from './rooms.mjs';
import { createKitchen } from './kitchen.mjs';
import { outings, buildOutings, makeProp, pairs } from './outings.mjs';
import { favorite, foods, response } from './feeding.mjs';
import { clearings } from './clearings.mjs';
import { shore } from './shore.mjs';
import { createClues, flowerTrails } from './clues.mjs';
import * as T from '../candy-tail-3d/vendor/three.module.min.js';
import { createAnimal } from './animals.mjs';
import { buildIsland, edgeX, edgeZ, river, garden, trees } from './island.mjs';
import { group, ball, box, bake, ring, toy, sin, cos, PI, tau } from './toys.mjs';
import { sound, unlock, setMuted, setMusic } from './sounds.mjs';

const canvas = document.querySelector('canvas');
let renderer;
try {
  renderer = new T.WebGLRenderer({ canvas, antialias: true });
} catch (error) {
  document.querySelector('#fallback').hidden = false;
  throw error;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-9, 9, 6, -6, 0.1, 120);
scene.background = new T.Color(0x73dadf);
const sun = new T.DirectionalLight(0xfff0db, 2.05);
sun.position.set(-6, 12, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.5, far: 36 });
sun.shadow.normalBias = 0.028;
sun.shadow.bias = -0.00035;
const sky = new T.HemisphereLight(0xfff8f8, 0xffdfc6, 1.93);
const starlight = new T.PointLight(0xffdf81, 0, 5);
scene.add(starlight);
const lantern = new T.PointLight(0xffb82a, 0, 4);
const houseLight = new T.PointLight(0xffbc4f, 0, 6);
houseLight.position.set(3.7, 1.6, -0.75);
scene.add(sun, sky, lantern, houseLight);
const world = buildIsland(scene);
const beach = shore(scene);
const waters = archipelago(scene);
const limitX = 64,
  limitZ = 47;
const places = clearings(scene);
const key = 'wonder-stroll-v1';
let saved;
try {
  saved = JSON.parse(localStorage.getItem(key));
} catch {}
const climates = ['clear', 'snow', 'rain'];
let mode = climates.includes(saved?.mode) ? saved.mode : 'clear';
const weatherButton = document.querySelector('#weather');
let night = !!saved?.night,
  mute = !!saved?.mute,
  music = saved?.music ?? true;
let kitchen,
  inside = false,
  cooking = saved?.cooking;
const home = saved?.home ?? { pets: {} };
const rooms = new Map();
let activeRoom;
const porch = document.querySelector('#porch');
let flowers = garden.map((_, i) => Number(saved?.flowers?.[i] ?? i === 1));
const play = (name) => {
  if (!mute) sound(name);
};
const clamp = T.MathUtils.clamp;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const positions = [
  ['rabbit', -4.97, 0.16],
  ['bear', -2.66, 2.01],
  ['squirrel', -3.24, -1.54],
  ['cat', 5.27, -0.02],
  ['duck', -0.25, 2.1],
  ['dog', 2.64, 1.78],
  ['stone', -1.07, -4.68],
  ['bridge', -1.8, 0.3],
  ['can', 6.17, 1.63],
  ['apple', -5.72, -1.45],
  ['pear', -2.1, -2.25],
  ['carrot', -6.48, 0.24],
  ['carrot', -4.38, 1.55],
  ['acorn', -4.35, -1.38],
  ['honey', -3.51, 3.6],
  ['fish', 4.02, 0.51],
  ['bone', 1.78, 3.24],
  ['ball', 3.86, 1.75],
  ['hat', -5.85, 3.77],
  ['boat', -0.78, 4.34],
  ['basket', -4.89, 3.77],
  ['apple', -5.86, 2.72],
  ['lamp', 6.76, -0.46],
  ['seed', 6.75, 0.79],
  ['mushroom', -6.92, -0.99],
  ['mushroom', -2.32, 3.53],
  ['block', -6.61, 1.94],
  ['drum', -3.72, -0.08],
  ['acorn', -1.61, 1.68],
  ['pear', 5.64, 4.69],
];
// A picnic clearing to the west and a play area to the east.
for (const [id, x, z] of [
  [0, -9, 1],
  [1, -12.1, -0.5],
  [11, -10.9, 2.7],
  [13, -14, 1],
  [14, -13, 2],
  [17, 10, 2],
  [18, -10, -1],
  [20, -11, 3.5],
  [21, -13, -1],
  [24, -14, -2],
  [25, -8, 3.8],
  [26, 12, -1],
  [27, 13, 3],
  [28, 9, -1],
]) {
  positions[id][1] = x;
  positions[id][2] = z;
}
// Append new objects so existing saves keep their item ids.
const oldHomes = [...positions, ...places.oldHomes];
// Leave clear walking lanes between the smaller groups in the village.
for (const [id, x, z] of [
  [1, -14.4, 0.2],
  [3, 8.4, -0.1],
  [9, -17.5, -1.8],
  [10, -3, -7.8],
  [11, -10.4, 4.8],
  [13, -18, 2],
  [14, -16.5, 4.5],
  [15, 10.9, -1.2],
  [18, -11.2, -1.3],
  [20, -14.1, 5.2],
  [21, -20, 0.5],
  [22, 6.9, -6.2],
  [24, -20.5, -3.1],
  [25, -7.5, 7],
  [26, 15, 1],
  [27, 18, 4],
  [28, 13, 5],
  [29, 3.2, 7.3],
])
  positions[id] = [positions[id][0], x, z];
positions.push(...places.toys, ...buildOutings(scene), ...waters.props);
// A single reusable picnic serving per friend. Keep existing island IDs stable.
const picnicStart = positions.length;
for (const [kind, x, z] of positions.slice(0, 6)) positions.push([favorite(kind), x, z]);
// Save IDs of the picnic portions are already in use.
const picnicEnd = positions.length;
positions.push(['ball', -11.45, 4.02]);
positions.push(...patioPositions, ...gardenPositions);
const giftStart = positions.length;
for (const [, x, z] of positions.slice(0, 6)) positions.push(['present', x, z]);
function wrapGift(model, k) {
  const color = [0xf5789d, 0xffaa2f, 0x62ccac, 0xb68eff, 0x54cfff, 0xff8062][k];
  box(model, color, 0, 0.29, 0, 0.68, 0.56, 0.64, 0.08);
  box(model, color, 0, 0.58, 0, 0.74, 0.15, 0.7, 0.04);
  box(model, 0xfff4cc, 0, 0.34, 0, 0.125, 0.66, 0.715, 0.024);
  box(model, 0xfff4cc, 0, 0.34, 0, 0.754, 0.66, 0.125, 0.024);
  for (const side of [-1, 1]) ring(model, 0xfff4cc, side * 0.13, 0.755, 0, 0.118, 0.042).scale.y = 0.74;
  ball(model, 0xffdd68, 0, 0.745, 0, 0.105);
  bake(model);
}
const meadow = group(scene);
const grove = [];
for (const side of [-1, 1]) {
  for (let j = 0; j < 5; j++) {
    const x = side * (8.3 + j * 1.7),
      z = -3.6 + 0.55 * cos(j * 2),
      r = 1 + 0.35 * sin(j * 4);
    const tree = group(scene, x, 0, z);
    grove.push(tree);
    box(tree, 0xa77148, 0, 0.72, 0, 0.42, 1.54, 0.44, 0.16);
    ball(
      tree,
      side < 0 ? [0x62c984, 0x32b785][j % 2] : [0xff9e98, 0xffc562][j % 2],
      0,
      1.85,
      0,
      r,
      r * 1.26,
      r,
    );
    bake(tree);
    ball(meadow, 0x74cc52, x + 0.45, 0.32, z + 0.6, 0.74, 0.49, 0.64);
  }
  for (let j = 0; j < 21; j++) {
    const x = side * (5 + j * 0.46);
    ball(meadow, 0xe7ed86, x, 0.012, 1.1 + 0.46 * sin(x), 0.18, 0.018, 0.15);
    if (j % 3 === 0)
      for (let k = 0; k < 3; k++)
        ball(meadow, k ? 0xfffcde : 0xffbb39, x + 0.13 * k, 0.08, 4.1 + 0.23 * cos(x + k), 0.1);
  }
}
bake(meadow);
const items = positions.map(([kind, x, z], id) => {
  const animal = id < 6,
    g = group(scene),
    model = animal ? createAnimal(kind) : new T.Group();
  if (kind === 'present') wrapGift(model, id - giftStart);
  else if (!animal && !buildPatio(model, kind) && !buildGarden(model, kind) && !makeProp(model, kind))
    toy(model, kind);
  g.add(model);
  if (animal) {
    model.scale.setScalar(1.18);
    model.traverse((part) => {
      if (part.isMesh) part.castShadow = true;
    });
  }
  const a = saved?.items?.[id];
  // Only migrate untouched defaults once. Keep every hand-placed object and stack.
  const [, oldX, oldZ] = oldHomes[id] ?? [kind, x, z];
  const untouched =
    !saved?.wideIsland &&
    a?.owner == null &&
    !a?.grown &&
    !a?.sleep &&
    a?.x === oldX &&
    a?.z === oldZ &&
    !saved.items.some((other) => other?.owner === id);
  const valid = !untouched && a?.kind === kind && Number.isFinite(a.x) && Number.isFinite(a.z);
  const item = {
    kind,
    g,
    model,
    id,
    animal,
    memory: animal && valid ? a.memory : undefined,
    unused:
      kind === 'present' || (id >= picnicStart && id < picnicEnd) ? !valid || !!a.unused : undefined,
    band: animal ? floatie(g, id) : null,
    home: { x, z },
    x: valid ? a.x : x,
    z: valid ? a.z : z,
    garden: valid ? a.garden : undefined,
    turn: valid ? a.turn : undefined,
    grown: !!a?.grown,
    changed: !!a?.changed,
    owner: valid ? a.owner : null,
    sleep: !!a?.sleep,
    height: animal
      ? 0.96
      : ({
          picnicTable: 0.74,
          chair: 0.7,
          mat: 0.09,
          swing: 1,
          parasol: 1.95,
          bridge: 0.16,
          snowman: 1,
          sand: 0.42,
          moon: 0.8,
          stone: 0.47,
          boat: 0.59,
          can: 0.47,
          bone: 0.16,
          hat: 0.22,
        }[kind] ?? 0.38),
    action: 'idle',
    until: 0,
    bounce: 0,
  };
  g.visible = !item.unused;
  g.position.set(item.x, 0, item.z);
  return item;
});
const animals = items.slice(0, 6);
const get = (k) => items.find((i) => i.kind === k);
const stone = get('stone'),
  bridge = get('bridge'),
  boat = get('boat');
// Stacks always go from a lighter object to a heavier base.
function plugsIn(i, j) {
  return (i.kind === 'star' || i.kind === 'carrot') && pairs[i.kind] === j?.kind;
}
function fits(i, j) {
  if (!j || i === j || i.kind === 'present') return false;
  if (plugsIn(i, j)) return j.changed;
  if (j.kind in seats) return i.animal;
  if (j.kind === 'picnicTable')
    return foods.includes(i.kind) || i.kind === 'basket' || i.kind === 'cup';
  if (i.kind in patioIcons || i.kind in gardenIcons) return false;
  if (j.animal) return i.kind === 'hat';
  if (j === boat) return i.animal;
  if (j.kind === 'basket') return foods.includes(i.kind);
  return j.kind === 'block' && ![bridge, stone, boat].includes(i);
}
const occupied = new Set();
for (const i of items) {
  if (!Number.isInteger(i.owner) || !fits(i, items[i.owner]) || occupied.has(i.owner)) i.owner = null;
  else occupied.add(i.owner);
}
const pairing = companions(scene, { play, save, advance, water });
const clues = createClues(scene, get, animals);
const trails = flowerTrails(scene, play);
const bag = document.querySelector('#bag');
const icons = {
  ...patioIcons,
  ...gardenIcons,
  ball: '⚽',
  apple: '🍎',
  pear: '🍐',
  carrot: '🥕',
  honey: '🍯',
  acorn: '🌰',
  fish: '🐟',
  bone: '🦴',
  hat: '🎩',
  basket: '🧺',
  lamp: '🏮',
  seed: '🌱',
  mushroom: '🍄',
  block: '🧱',
  drum: '🥁',
  pot: '🫖',
  cup: '🍵',
  spade: '🪏',
  shell: '🐚',
  star: '⭐',
  can: '🚿',
};
function portable(i) {
  return (
    i &&
    !i.unused &&
    Object.hasOwn(icons, i.kind) &&
    i.owner == null &&
    !i.eaten &&
    !items.some((j) => j.owner === i.id)
  );
}
let packed = portable(items[saved?.packed]) ? items[saved.packed] : null;
function showBag() {
  bag.textContent = packed ? icons[packed.kind] : '🎒';
  bag.setAttribute('aria-label', packed ? '放到动物身边' : '收起身边的玩具');
  bag.classList.toggle('full', !!packed);
  if (packed) packed.g.visible = false;
}
showBag();
function inBag(p) {
  const b = bag.getBoundingClientRect();
  return Math.hypot(p.x - b.x - b.width / 2, p.y - b.y - b.height / 2) < 39;
}
function pack(i) {
  packed = i;
  i.roll = i.push = null;
  play('pick');
  showBag();
}
bag.onclick = () => {
  if (drag || pinch) return;
  wildlife.interrupt(time);
  pairing.stop();
  unlock();
  if (packed) {
    const i = packed;
    packed = null;
    Object.assign(
      i,
      eyes.active
        ? { x: hero.x + 1.92 * sin(eyes.yaw), z: hero.z - 1.92 * cos(eyes.yaw) }
        : { x: hero.x + 0.95, z: hero.z + 0.72 },
    );
    separate(i);
    i.g.visible = true;
    bounce(i);
    burst(i, gold, 5);
    play('drop');
    showBag();
  } else {
    const closest = items.filter(portable).sort((a, b) => distance(hero, a) - distance(hero, b))[0];
    if (closest && distance(hero, closest) < 3.6) pack(closest);
    else
      bag.animate(
        [{ transform: 'rotate(-12deg)' }, { transform: 'rotate(12deg)' }, { transform: 'none' }],
        300,
      );
  }
  save();
};
let resetting = false;
function save() {
  if (resetting) return;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        wideIsland: true,
        mode,
        packed: packed?.id,
        hero: hero.kind,
        night,
        mute,
        music,
        flowers,
        cooking,
        home,
        items: items.map(
          ({ kind, x, z, owner, sleep, grown, changed, unused, garden, turn, memory }) => ({
            memory,
            garden,
            turn,
            unused,
            kind,
            x,
            z,
            owner,
            sleep,
            grown,
            changed,
          }),
        ),
      }),
    );
  } catch {}
}
let hero = animals.find((i) => i.kind === saved?.hero) ?? animals[0];
let goal = null,
  follow = true,
  stride = 0;
function defaultZoom() {
  if (Math.abs(hero.x) <= edgeX && Math.abs(hero.z) <= edgeZ) return 1;
  return innerWidth < innerHeight ? 0.64 : 0.73;
}
let zoom = defaultZoom(),
  px = hero.x,
  pz = hero.z,
  angle,
  unit,
  w,
  h,
  time = 0,
  drag = null,
  focus = null,
  focusEnd = 0,
  flow = 0,
  turn = 0;
const climate = weather(scene);
const friendsBook = bonds({ animals, items, react, burst, play, save, water, advance, seat, separate });
const pots = createGarden({ scene, items, animals, play, save, react, burst });
function seat(a, i) {
  if (!(i.kind in seats) || items.some((j) => j.owner === i.id) || i === packed) return false;
  Object.assign(a, { owner: i.id, x: i.x, z: i.z, walk: null, fall: 0, bounce: 0 });
  react(a);
  play('pick');
  return true;
}
const inviteButton = document.querySelector('#invitation');
const activities = {
  rally: ['⚽', '传球'],
  brush: ['🪮', '梳毛'],
  dance: ['🥁', '一起跳舞'],
  tuck: ['🛏️', '盖毯子'],
};
let host = null;
function showInvite(a, kind, replay) {
  if (!a) {
    host = null;
    inviteButton.hidden = true;
    return;
  }
  if (host === a && !inviteButton.hidden) return;
  host = a;
  const [icon, name] = activities[kind];
  inviteButton.textContent = icon;
  inviteButton.setAttribute('aria-label', (replay ? '再玩一次，' : '一起玩，') + name);
  inviteButton.classList.toggle('replay', replay);
  inviteButton.hidden = false;
}
function placeInvite() {
  if (!host) return;
  const p = center(host);
  const side = p.x < innerWidth / 2 ? 1 : -1;
  const x = clamp(p.x + side * 43, 30, innerWidth - 30),
    y = clamp(p.y - 64, 94, innerHeight - 96);
  inviteButton.style.transform = 'translate(' + (x - 25) + 'px,' + (y - 23) + 'px)';
  inviteButton.classList.toggle('left', side < 0);
}
function inView(a) {
  if (!a.g.visible) return false;
  const p = center(a);
  return p.x > 18 && p.x < innerWidth - 18 && p.y > 58 && p.y < innerHeight - 35;
}
const wildlife = life({
  pairing,
  meet: friendsBook.meet,
  inView,
  showInvite,
  animals,
  items,
  react,
  play,
  advance,
  water,
  save,
  seat,
  burst,
  obstacles,
  limitX,
  limitZ,
});
inviteButton.onclick = () => {
  unlock();
  wildlife.accept();
};
const defaultLabel = canvas.getAttribute('aria-label');
let houseWalk = null,
  tourStarted = false,
  walking = false,
  foot = 0;
const eyes = animalEyes(scene, canvas, {
  tap: eyeTap,
  save,
  stop() {
    goal = null;
    wildlife.interrupt(time);
    pairing.stop();
    menu(false);
    showTrips(false);
  },
});
const paws = hands(eyes.camera);
const eyesButton = document.querySelector('#eyes');
function faceIsland() {
  if (items[hero.owner]?.kind in seats) {
    const angle = items[hero.owner].model.rotation.y;
    eyes.face(sin(angle), cos(angle), -0.2);
    return;
  }
  if (Math.hypot(hero.x - 3.59, hero.z + 1.92) < 6) eyes.face(3.59 - hero.x, -1.92 - hero.z, -0.045);
  else if (Math.abs(hero.x) > edgeX || Math.abs(hero.z) > edgeZ) {
    const island = islands.find(([, , x, z]) => distance({ x, z }, hero) < 7);
    if (island) eyes.face(island[2] - hero.x, island[3] - 1.72 - hero.z, -0.05);
    else eyes.face(-hero.x, -hero.z);
  } else {
    const other = animals
      .filter((a) => a !== hero && distance(a, hero) > 1)
      .sort((a, b) => distance(hero, a) - distance(hero, b))[0];
    if (hero.kind === 'rabbit' && distance(hero, { x: -9, z: 1 }) < 1.8) eyes.face(7, -2);
    else if (other && distance(hero, other) < 8) eyes.face(other.x - hero.x, other.z - hero.z);
    else eyes.face(-hero.x, -hero.z);
  }
}
function faceRoom(id) {
  houseWalk ??= cottage(home);
  tourStarted = true;
  houseWalk.reset(id);
  eyes.face(id === 'lounge' ? -0.32 : id === 'kitchen' ? 0.31 : id === 'bed' ? -0.15 : 0.14, -1, -0.11);
  setRoomButtons(id);
}
function toggleEyes(on, id) {
  cancel();
  pointers.clear();
  goal = null;
  wildlife.interrupt(time);
  pairing.stop();
  menu(false);
  showTrips(false);
  walking = false;
  foot = 0;
  eyes.enable(on);
  if (!on) paws.tick(null, time, 0);
  for (const a of animals) a.model.rotation.y = 0;
  canvas.setAttribute('aria-label', on ? '左下角摇杆走路，滑动画面转头，点地面走过去。' : defaultLabel);
  if (inside) {
    activeRoom?.cancel();
    if (on) {
      document.body.classList.remove('asking');
      const room = document.body.dataset.room;
      if (!houseWalk || !tourStarted || houseWalk.name() !== room) faceRoom(room);
      else {
        houseWalk.stop();
        setRoomButtons(room);
      }
    } else switchRoom(id || houseWalk.name());
  } else {
    px = hero.x;
    pz = hero.z;
    follow = true;
    view();
    if (on) faceIsland();
  }
  renderer.shadowMap.needsUpdate = true;
  play('pick');
  save();
}
eyesButton.onclick = () => toggleEyes(!eyes.active);
function eyeTap(p) {
  if (inside) {
    const room = houseWalk.hit(p, eyes);
    if (room === 'exit') leaveHouse();
    else if (room) toggleEyes(false, room);
    return;
  }
  const hit = eyes.pick(p);
  if (!hit) return;
  const { x, z } = hit.point;
  let node = hit.object,
    item;
  while (node) {
    if (node === world.house && hero.z > -2 && distance(hero, { x: 3.59, z: -1.92 }) < 6) {
      enterHouse();
      return;
    }
    item = items.find((i) => i.g === node);
    if (item) break;
    node = node.parent;
  }
  // A little finger can land in the gap between the seat and backrest.
  // Only fill that gap when the ray continued beyond the furniture.
  if (!item) {
    item = items.find((i) => {
      if (!(i.kind in seats) || !i.g.visible || distance(hero, i) >= hit.distance) return false;
      const q = center(i);
      return Math.hypot(p.x - q.x, p.y - q.y) < 24;
    });
  }
  if (item && distance(hero, item) < 5) {
    goal = null;
    if (item.kind === 'present') friendsBook.take(item);
    else if (packed && pots.accepts(packed, item)) pots.combine(packed, item);
    else if (item.kind in gardenIcons) pots.tap(item);
    else if (item.kind in seats) {
      if (seat(hero, item)) {
        faceIsland();
        walking = false;
      } else bounce(item);
    } else if (packed && fits(packed, item)) {
      const held = packed;
      packed = null;
      held.g.visible = true;
      showBag();
      interact(held, item);
      wildlife.invite(held, time);
    } else if (item.animal) {
      if (packed) {
        const gift = packed;
        packed = null;
        showBag();
        gift.g.visible = true;
        Object.assign(gift, { x: item.x, z: item.z });
        if (!interact(gift, item)) beside(gift, item);
        if (!gift.eaten && gift.owner == null) separate(gift);
      } else {
        paws.pet(time);
        friendsBook.pet(item);
        react(item, 'relax', 1);
        item.love = time + 1.3;
        play(['dog', 'cat', 'duck'].includes(item.kind) ? item.kind : 'pick');
      }
    } else if (!packed && item.owner != null && item.kind in icons) {
      item.owner = null;
      pack(item);
    } else if (!packed && portable(item)) pack(item);
    else tap(item);
    save();
    return;
  }
  if (packed && !item && hit.point.y < 0.2 && distance(hero, { x, z }) < 4) {
    const held = packed;
    packed = null;
    showBag();
    held.g.visible = true;
    Object.assign(held, { x: clamp(x, -limitX, limitX), z: clamp(z, -limitZ, limitZ) });
    separate(held);
    bounce(held);
    play('drop');
    wildlife.invite(held, time);
    save();
    return;
  }
  if (waters.touch((a, b, y, r) => Math.hypot(x - a, z - b) < r, time)) return;
  if (Math.abs(hit.point.y) < 0.2 || hit.point.y < 0 || item) {
    go(p, { x, z });
  }
}
function stand() {
  const chair = items[hero.owner];
  hero.owner = null;
  if (chair?.kind in seats) {
    hero.model.rotation.y = 0;
    separate(hero);
  }
}
function stepEyes(dt) {
  const input = eyes.direction(dt);
  if (inside) {
    walking = houseWalk.walk(input, dt);
    const id = houseWalk.name();
    if (id !== document.body.dataset.room) setRoomButtons(id);
    if (houseWalk.pos.z > 7.42 && Math.abs(houseWalk.pos.x + 3.65) < 0.98 && input?.z > 0) {
      leaveHouse();
      return;
    }
  } else {
    walking = !!goal;
    if (input) {
      goal = null;
      hero.walk = null;
      stand();
      hero.sleep = false;
      const speed = dt * (ocean(hero) ? 3.6 : 2.84);
      const dx = input.x * speed,
        dz = input.z * speed;
      const move = (u, v) => {
        const end = { x: clamp(hero.x + u, -limitX, limitX), z: clamp(hero.z + v, -limitZ, limitZ) };
        return distance(end, hero) > 0.00001 && advance(hero, end);
      };
      walking = move(dx, dz) || move(dx, 0) || move(0, dz);
      if (walking && hero.z < -1.04 && hero.z > -1.65 && Math.abs(hero.x - 3.59) < 0.66 && dz < 0) {
        enterHouse();
        return;
      }
    }
    px = hero.x;
    pz = hero.z;
  }
  if (walking && (inside || input)) {
    foot -= dt;
    if (foot <= 0) {
      if (inside || !water(hero)) play('paw');
      foot = 0.39;
    }
  }
}

// Keep the same compass direction when the device rotates.
let portrait,
  centerY,
  lightMode = false,
  slowFrames = 0;
function view() {
  angle = 0.49;
  centerY = 1.05;
  unit = Math.min(innerWidth / 5.8, innerHeight / 5.7) * zoom;
  w = innerWidth / unit;
  h = innerHeight / unit;
  px = clamp(px, -limitX, limitX);
  pz = clamp(pz, -limitZ, limitZ);
  Object.assign(camera, { left: -w / 2, right: w / 2, bottom: -h / 2, top: h / 2 });
  camera.position.set(
    px - (portrait ? 43 * cos(angle) : 0),
    centerY + sin(angle) * 43,
    pz + (portrait ? 0 : 43 * cos(angle)),
  );
  camera.lookAt(px, centerY, pz);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
function resize() {
  eyes.resize();
  if (zoom === 0.64 || zoom === 0.73) zoom = defaultZoom();
  activeRoom?.resize();
  portrait = false;
  const facing = portrait ? -PI / 2 : 0;
  world.house.rotation.y = world.gear.rotation.y = world.wheel.rotation.y = facing;
  world.house.scale.setScalar(portrait ? 0.79 : 1);
  world.house.position.set(portrait ? 4.54 : 3.59, 0, portrait ? -3.19 : -3.54);
  world.crowns.forEach((tree, k) => {
    tree.rotation.y = facing;
    tree.scale.setScalar(portrait ? (k ? 0.68 : 0.89) : 1);
    tree.position.y = portrait && k ? 0.96 : 1.3;
  });
  world.flowers.forEach((f) => (f.rotation.y = facing));
  world.gear.position.set(portrait ? 0.74 : 1.48, 1.02, portrait ? -0.75 : -1.65);
  houseLight.position.set(portrait ? 2.57 : 3.7, 1.6, portrait ? -3.05 : -0.75);
  for (const i of items) i.model.rotation.y = i.turn ? (i.turn * PI) / 2 : i === bridge ? 0 : facing;
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      lightMode ? 1 : 2,
      Math.sqrt((lightMode ? 620000 : 1800000) / (innerWidth * innerHeight)),
    ),
  );
  renderer.setSize(innerWidth, innerHeight, false);
  view();
}
addEventListener('resize', resize);
resize();
function project(x, y, z) {
  if (eyes.active) return eyes.project(x, y, z);
  const u = portrait ? z - pz : x - px;
  const v = portrait ? px - x : z - pz;
  return {
    x: innerWidth / 2 + u * unit,
    y: innerHeight / 2 + unit * (v * sin(angle) + (centerY - y) * cos(angle)),
  };
}
function offset(dx, dy) {
  const u = dx / unit,
    v = dy / (unit * sin(angle));
  return portrait ? { x: -v, z: u } : { x: u, z: v };
}
function ground(p, y = 0) {
  const d = offset(p.x - innerWidth / 2, p.y - innerHeight / 2 - unit * (centerY - y) * cos(angle));
  return { x: px + d.x, z: pz + d.z };
}
function center(i) {
  const p = i.g.position;
  return project(p.x, p.y + i.height, p.z);
}
export function screen(kind) {
  if (inside && !eyes.active) return activeRoom.screen(kind);
  if (kind === 'isletPad') {
    const island = islands.find(([, , x, z]) => distance({ x, z }, hero) < 7);
    if (!island) return null;
    const [, , x, z] = island;
    return project(x - 2.32, 0.13, z - 1.39);
  }
  if (kind === 'gardenCan') return center(items[giftStart - 1]);
  if (kind === 'present')
    return center(items.find((i) => i.kind === 'present' && !i.unused) ?? items[giftStart]);
  if (kind === 'picnicBall') return center(items[picnicEnd]);
  if (kind === 'door') return project(3.59, 1, -1.92);
  if (kind === 'leftEnd' || kind === 'rightEnd') {
    const p = { x: bridge.x + (kind === 'leftEnd' ? -1.17 : 1.17), z: bridge.z };
    return project(p.x, boardHeight(p), p.z);
  }
  if (kind === 'garden') return project(garden[0][0], 0.48, garden[0][1]);
  if (kind === 'river') return project(river(0.28), 0, 0.28);
  return center(get(kind));
}
function zoomTo(value, p = { x: innerWidth / 2, y: innerHeight / 2 }) {
  const before = ground(p);
  zoom = clamp(value, 0.6, 1.65);
  view();
  const after = ground(p);
  px += before.x - after.x;
  pz += before.z - after.z;
  view();
}
function ui() {
  setMuted(mute);
  setMusic(music);
  for (const [id, v] of Object.entries({ night, mute, music }))
    document.getElementById(id).setAttribute('aria-pressed', v);
  sun.color.set(night ? 0x9cafff : 0xfff0db);
  sky.color.set(night ? 0x849eff : 0xfff8f8);
  sky.groundColor.set(night ? 0x947eb7 : 0xffdfc6);
  sky.intensity = night ? 1.39 : 1.93;
  sun.intensity = night ? 1.21 : mode === 'rain' ? 1.1 : 1.99;
  if (!night && mode !== 'clear') sky.color.set(mode === 'rain' ? 0xb5cff6 : 0xdef8ff);
  const idx = climates.indexOf(mode);
  weatherButton.textContent = ['🌤️', '❄️', '🌧️'][idx];
  weatherButton.setAttribute(
    'aria-label',
    ['晴天，切换到下雪', '下雪，切换到下雨', '下雨，切换到晴天'][idx],
  );
  save();
}
weatherButton.onclick = () => {
  mode = climates[(climates.indexOf(mode) + 1) % climates.length];
  ui();
  play(mode === 'rain' ? 'water' : mode === 'snow' ? 'chime' : 'bird');
};
document.querySelector('#night').onclick = () => {
  night = !night;
  animals.forEach((a) => (a.sleep = night));
  ui();
  play('chime');
};
document.querySelector('#music').onclick = () => {
  music = !music;
  ui();
};
document.querySelector('#mute').onclick = () => {
  mute = !mute;
  ui();
  if (!mute) {
    unlock();
    play('chime');
  }
};
document.querySelector('#plus').onclick = () => zoomTo(zoom * 1.38);
document.querySelector('#minus').onclick = () => zoomTo(zoom / 1.38);
document.querySelector('#fit').onclick = () => {
  follow = true;
  zoom = defaultZoom();
  px = hero.x;
  pz = hero.z;
  view();
};
const friend = document.querySelector('#friend'),
  friends = document.querySelector('#friends');
const mapButton = document.querySelector('#map'),
  trips = document.querySelector('#trips');
function showTrips(open) {
  if (open) wildlife.interrupt(time);
  trips.hidden = !open;
  mapButton.setAttribute('aria-expanded', open);
}
function toggleTrips() {
  menu(false);
  showTrips(trips.hidden);
}
mapButton.onclick = toggleTrips;
const stops = [
  islands[0],
  outings[0],
  outings[4],
  outings[1],
  islands[1],
  islands[4],
  ['🍄', '果树林', -9, 1],
  ['🏡', '河边小屋', 2.6, 1.15],
  ['🌼', '风车草地', 28, 1],
  islands[5],
  islands[2],
  outings[2],
  outings[5],
  outings[3],
  islands[3],
  ['🧺', '野餐草坪', -13.5, 10.6],
  ['🌷', '蝴蝶花园', -5.5, 2.2],
];
for (const [icon, title, x, z] of stops) {
  const b = document.createElement('button');
  b.textContent = icon;
  b.setAttribute('aria-label', title);
  b.onclick = () => {
    if (drag || pinch) return;
    wildlife.interrupt(time);
    pairing.stop();
    showTrips(false);
    goal = null;
    const offshore = Math.abs(x) > edgeX || Math.abs(z) > edgeZ;
    Object.assign(hero, { x: offshore ? x + 1.31 : x, z, owner: null, walk: null, fall: 0 });
    separate(hero);
    hero.model.rotation.y = 0;
    px = hero.x;
    pz = hero.z;
    follow = true;
    zoom = defaultZoom();
    view();
    if (eyes.active) {
      eyes.cancel();
      faceIsland();
    }
    react(hero, 'happy', 0.5);
    play('chime');
    save();
  };
  trips.append(b);
}
const restore = document.querySelector('#restore');
const resetButton = document.querySelector('#resetIsland');
trips.append(resetButton);
resetButton.onclick = () => {
  showTrips(false);
  eyes.cancel();
  goal = null;
  restore.showModal();
};
document.querySelector('#keepIsland').onclick = () => restore.close();
document.querySelector('#confirmReset').onclick = () => {
  if (!restore.open) return;
  // The normal pagehide handler must not write the old world back on reload.
  resetting = true;
  try {
    localStorage.removeItem(key);
    location.reload();
  } catch {
    resetting = false;
    restore.querySelector('p').textContent = '无法清除本机存档，请检查浏览器存储权限。';
  }
};
const faces = ['🐰', '🐻', '🐿️', '🐱', '🦆', '🐶'];
function menu(open) {
  if (open) wildlife.interrupt(time);
  if (open) {
    showTrips(false);
    for (const a of animals)
      friends.children[a.id].classList.toggle(
        'taster',
        inside && activeRoom === kitchen && kitchen.ready && kitchen.likes(a.kind),
      );
  }
  friends.hidden = !open;
  friend.setAttribute('aria-expanded', open);
}
function select(i) {
  if (time > 0) wildlife.interrupt(time);
  pairing.stop();
  goal = null;
  hero.model.rotation.y = 0;
  hero = i;
  follow = true;
  friend.textContent = faces[i.id];
  for (const a of animals) friends.children[a.id].setAttribute('aria-pressed', a === i);
  menu(false);
}
for (const a of animals) {
  const button = document.createElement('button');
  button.textContent = faces[a.id];
  button.setAttribute('aria-label', ['小兔', '小熊', '松鼠', '小猫', '小鸭', '小狗'][a.id]);
  button.onclick = () => {
    select(a);
    if (inside) {
      if (!eyes.active) activeRoom.select(a.kind);
      document.body.classList.remove('asking');
      play('pick');
      save();
      return;
    }
    react(a);
    a.love = time + 1;
    px = a.x;
    pz = a.z;
    view();
    if (eyes.active) {
      eyes.cancel();
      faceIsland();
    }
    play('pick');
    save();
  };
  friends.append(button);
}
friend.onclick = () => menu(friends.hidden);
canvas.addEventListener('pointerdown', () => {
  menu(false);
  showTrips(false);
});
function enterHouse() {
  if (inside || drag || pinch) return;
  wildlife.interrupt(time);
  pairing.stop();
  goal = null;
  kitchen ??= createKitchen(play, cooking, (next) => {
    cooking = next;
    save();
  });
  rooms.set('kitchen', kitchen);
  menu(false);
  showTrips(false);
  porch.hidden = true;
  inside = true;
  document.body.classList.add('inside');
  if (eyes.active) {
    eyes.cancel();
    faceRoom('lounge');
  } else switchRoom('kitchen');
  renderer.shadowMap.autoUpdate = true;
  renderer.shadowMap.needsUpdate = true;
  play('chime');
}
const roomButtons = document.querySelectorAll('#rooms button');
function switchRoom(id) {
  activeRoom?.cancel();
  if (!rooms.has(id)) rooms.set(id, makeRoom(id, home, play, save));
  activeRoom = rooms.get(id);
  activeRoom.select(hero.kind);
  activeRoom.resize();
  menu(false);
  document.body.classList.remove('asking');
  setRoomButtons(id);
}
function setRoomButtons(id) {
  document.body.dataset.room = id;
  for (const b of roomButtons) {
    const current = b.dataset.room === id;
    b.setAttribute('aria-pressed', current);
    if (current && !eyes.active) canvas.setAttribute('aria-label', b.getAttribute('aria-label'));
  }
  renderer.shadowMap.needsUpdate = true;
}
for (const b of roomButtons)
  b.onclick = () => {
    if (inside && eyes.active) {
      eyes.cancel();
      if (b.dataset.room === houseWalk.name()) toggleEyes(false, b.dataset.room);
      else {
        faceRoom(b.dataset.room);
        play('pick');
      }
      return;
    }
    if (inside && b.dataset.room !== document.body.dataset.room) {
      switchRoom(b.dataset.room);
      play('pick');
    }
  };
function leaveHouse() {
  if (!inside) return;
  inside = false;
  activeRoom?.cancel();
  tourStarted = false;
  houseWalk?.stop();
  activeRoom = undefined;
  eyes.cancel();
  delete document.body.dataset.room;
  menu(false);
  document.body.classList.remove('inside', 'asking');
  if (!eyes.active) canvas.setAttribute('aria-label', defaultLabel);
  for (const b of friends.children) b.classList.remove('taster');
  Object.assign(hero, { x: 3.59, z: -0.52, owner: null, walk: null, fall: 0 });
  separate(hero);
  if (eyes.active) eyes.face(0.05, 1);
  px = 2.6;
  pz = 1.15;
  follow = false;
  zoom = 1;
  view();
  hero.model.rotation.y = 0;

  renderer.shadowMap.needsUpdate = true;
  react(hero, 'happy', 0.62);
  play('drop');
  save();
}
function showDoor() {
  const p = screen('door');
  const top = eyes.active ? p.y - 42 : p.y - unit * 1.3;
  porch.hidden =
    inside ||
    (eyes.active && (hero.z < -1.9 || Math.hypot(hero.x - 3.59, hero.z + 1.92) > 6)) ||
    !!drag ||
    !!pinch ||
    world.house.scale.y < 0.85 ||
    p.x < 30 ||
    p.x > innerWidth - 30 ||
    p.y < 55 ||
    p.y > innerHeight - 34;
  if (!porch.hidden) {
    porch.style.left = p.x + 'px';
    porch.style.top = Math.max(86, top) + 'px';
  }
}
porch.onclick = enterHouse;
document.querySelector('#leave').onclick = leaveHouse;
document.querySelector('#undo').onclick = () => {
  if (inside && activeRoom === kitchen) kitchen.reset();
};
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (eyes.active) toggleEyes(false);
    else leaveHouse();
  }
});
// A drag can suppress the next synthesized click on touch screens. Handle the
// release directly for fixed controls and retain keyboard/programmatic clicks.
for (const button of document.querySelectorAll(
  'header button, footer button, #friend, #map, #bag, #leave, #undo, #porch, #rooms button',
)) {
  const activate = button.onclick;
  button.onpointerup = (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    const { left, right, top, bottom } = button.getBoundingClientRect();
    const padding = button === porch ? 16 : 5;
    if (
      event.clientX >= left - padding &&
      event.clientX <= right + padding &&
      event.clientY >= top - padding &&
      event.clientY <= bottom + padding
    )
      activate();
  };
  button.onclick = (event) => {
    if (event.detail === 0) activate();
  };
}
select(hero);
const halo = ring(scene, 0xfff6aa, 0, 0, 0, 0.65, 0.042);
halo.rotation.x = -PI / 2;
halo.castShadow = false;
ui();
const effects = [],
  pool = [];
const glowing = (c) => new T.MeshBasicMaterial({ color: c });
const gold = glowing(0xffff84),
  pink = glowing(0xff537c),
  blue = glowing(0x9cffff),
  white = glowing(0xfff6df);
function burst(p, mat = gold, n = 9, base = 0.52) {
  for (let i = 0; i < n; i++) {
    let b = pool.pop();
    if (!b) {
      b = ball(scene, mat, 0, 0, 0, 0.07);
      b.castShadow = b.receiveShadow = false;
    }
    b.visible = true;
    b.material = mat;
    b.position.set(p.x, base, p.z);
    const a = (i * tau) / n;
    effects.push({
      b,
      dx: cos(a) * 0.91,
      dz: sin(a) * 0.91,
      dy: 1.5 + Math.random() * 1.92,
      life: 0.76,
    });
  }
}
const target = ring(scene, white, 0, 0, 0, 0.64, 0.044);
target.rotation.x = PI / 2;
target.visible = target.castShadow = false;
const hints = items
  .filter((i) => i.model.userData.surprise)
  .map((item) => {
    const halo = ring(scene, gold, 0, 0, 0, 0.74, 0.035);
    halo.rotation.x = -PI / 2;
    halo.castShadow = false;
    return { item, halo };
  });
function hintPairs() {
  const tool = drag?.moving ? drag.item : items.find((i) => i !== packed && i.hint > time);
  for (const { item, halo } of hints) {
    halo.visible =
      !!tool && pairs[tool.kind] === item.kind && !item.changed && distance(tool, item) < 7;
    if (halo.visible) {
      halo.position.copy(item.g.position);
      halo.position.y += 0.11;
      halo.scale.setScalar(1 + 0.09 * sin(time * 6));
    }
  }
}
const tracks = Array.from({ length: 14 }, () => {
  const t = ball(scene, 0x82b942, 0, 0.016, 0, 0.098, 0.016, 0.145);
  t.userData.grass = t.material;
  t.castShadow = t.visible = false;
  return t;
});
let track = 0;
function water(p) {
  return ocean(p) || Math.abs(p.x - river(p.z)) < 1.08;
}
function overBridge(p) {
  return (
    p !== stone &&
    bridge !== p &&
    drag?.item !== bridge &&
    Math.abs(p.z - bridge.z) < 0.57 &&
    Math.abs(p.x - bridge.x) < 1.53
  );
}
// On land the same plank balances on the stone. Lever arms and toy
// weights determine which end tips. Positions remain draggable on both ends.
let tilt = 0,
  speed = 0;
function seesaw() {
  return (
    drag?.item !== stone && drag?.item !== bridge && !water(stone) && distance(stone, bridge) < 0.08
  );
}
function boardHeight(p) {
  return seesaw() ? 1.16 + (p.x - bridge.x) * Math.tan(tilt) : ocean(bridge) ? -0.72 : 0.27;
}
function balance(dt) {
  if (!seesaw()) {
    speed = tilt = 0;
    return;
  }
  let torque = 0;
  for (const i of items) {
    if (i === packed || i.unused || !overBridge(i) || i === drag?.item || i.owner != null || i.eaten)
      continue;
    const weight = i.kind === 'bear' ? 2 : i.animal ? 1 : 0.54;
    torque += (i.x - bridge.x) * weight;
  }
  const target = clamp(-torque * 0.31, -0.4, 0.4);
  speed += ((target - tilt) * 45 - speed * 8) * dt;
  tilt = clamp(tilt + speed * dt, -0.45, 0.45);
}
function react(a, action = 'happy', length = 1.13) {
  a.sleep = false;
  a.action = action;
  a.until = time + length;
}
function bounce(i) {
  i.bounce = time + 0.63;
}
const terrain = [...waters.rocks];
function solid(x, z, r) {
  terrain.push({ x, z, r });
}
for (const [x, z] of trees) solid(x, z, 0.36);
for (const g of grove) solid(g.position.x, g.position.z, 0.32);
for (const g of world.bushes) solid(g.position.x, g.position.z, 0.54);
for (const g of places.spinners) solid(g.position.x, g.position.z, 0.2);
for (const side of [-1, 1]) {
  for (const [, , x, z] of outings) solid(x + side * 3.9, z - 2.65, 0.34);
  for (let z = -4.6; z <= -1.5; z += 0.5) solid(side * 15.32, z, 0.22);
}
solid(0.05, -2.15, 0.85);
for (let x = 1.9; x < 5.6; x += 0.66) for (let z = -4.68; z < -2; z += 0.55) solid(x, z, 0.56);
function radius(i) {
  if (i.kind in patioIcons)
    return { picnicTable: 1.14, chair: 0.62, mat: 0.86, swing: 1.2, parasol: 0.42 }[i.kind];
  if (i.kind.endsWith('Planter')) return 0.49;
  if (i.animal) return 0.58;
  if (i === boat || i.kind === 'snowman') return 0.67;
  return ['drum', 'basket', 'ball', 'mushroom', 'block', 'sand', 'stone'].includes(i.kind)
    ? 0.45
    : 0.33;
}
function obstacles(i, walking = false) {
  const r = radius(i);
  const blocks = terrain.map((o) => ({ x: o.x, z: o.z, r: r + o.r }));
  for (const j of items) {
    if (
      j === i ||
      j === bridge ||
      j === packed ||
      j.unused ||
      j.owner != null ||
      j.eaten ||
      (drag?.moving && drag.item === j)
    )
      continue;
    if (walking && j.kind === 'ball') continue;
    blocks.push({ x: j.x, z: j.z, r: r + radius(j) });
  }
  return blocks;
}
function separate(i) {
  if (i === bridge || (i === stone && water(i))) return;
  const blocks = obstacles(i);
  const free = (p) => Math.abs(p.x) <= limitX && Math.abs(p.z) <= limitZ && clear(p, p, blocks);
  if (free(i)) return;
  let fallback;
  for (let r = 0.18; r < 6; r += 0.22) {
    for (let k = 0; k < 24; k++) {
      const p = { x: i.x + r * sin((k * PI) / 12), z: i.z + r * cos((k * PI) / 12) };
      if (!free(p)) continue;
      if (water(p) === water(i)) {
        Object.assign(i, p);
        return;
      }
      fallback ??= p;
    }
  }
  if (fallback) Object.assign(i, fallback);
}
function advance(i, p) {
  if (!clear(i, p, obstacles(i, true))) return false;
  const pushes = [];
  for (const b of items) {
    if (b.kind !== 'ball' || b === packed || b.owner != null || b === drag?.item) continue;
    const gap = radius(i) + radius(b),
      d = distance(b, p);
    if (d >= gap || d >= distance(b, i)) continue;
    const q = { x: p.x + ((b.x - p.x) * gap) / d, z: p.z + ((b.z - p.z) * gap) / d };
    if (Math.abs(q.x) > limitX || Math.abs(q.z) > limitZ || !clear(b, q, obstacles(b))) return false;
    pushes.push([b, q]);
  }
  for (const [b, q] of pushes) {
    b.model.rotation.z -= (q.x - b.x) / radius(b);
    b.model.rotation.x += (q.z - b.z) / radius(b);
    Object.assign(b, q);
  }
  Object.assign(i, p);
  return true;
}
function unseat(i) {
  for (const j of items)
    if (j.owner === i.id) {
      j.owner = null;
      j.x = clamp(i.x + 0.79, -limitX, limitX);
      j.z = clamp(i.z + 0.72, -limitZ, limitZ);
      separate(j);
      bounce(j);
    }
}
function waterGarden(k, toggle = false) {
  const [x, z] = garden[k];
  flowers[k] = toggle ? 1 - flowers[k] : 1;
  burst({ x, z }, blue, 6, 1.36);
  play('water');
  if (flowers.every(Boolean)) {
    for (const a of animals) react(a);
    burst({ x: 4.61, z: 3.43 }, gold, 7, 1.68);
    play('bird');
  }
}
function drum(i) {
  wildlife.invite(i, time);
  play('drum');
  bounce(i);
  animals.forEach((a) => {
    if (distance(a, i) < 5.5) react(a);
  });
  burst(i, gold);
}
function transform(i) {
  i.changed = !i.changed;
  if (!i.changed) unseat(i);
  bounce(i);
  if (i.changed) burst(i, i.kind === 'cup' ? white : gold, 6, 0.88);
  play(i.kind === 'cup' ? 'water' : i.changed ? 'chime' : 'drop');
  for (const a of animals) if (!a.sleep && distance(a, i) < 3) react(a, 'happy', 0.57);
}
function tap(i) {
  wildlife.pause(i, time);
  if (i.kind === 'present') {
    friendsBook.take(i);
    return;
  }
  if (pots.tap(i)) return;
  if (i.kind in patioIcons) {
    i.turn = ((i.turn || 0) + 1) % 4;
    i.model.rotation.y = (i.turn * PI) / 2;
    play('pick');
    bounce(i);
    wildlife.invite(i, time);
    return;
  }
  if (i.model.userData.surprise && (i.changed || i.kind === 'shell')) {
    transform(i);
    return;
  }
  if (pairs[i.kind]) {
    i.hint = time + 1.8;
  }
  if (i.animal) {
    const nap = hero === i && !i.sleep && time - i.lastTap < 0.75;
    i.lastTap = time;
    const waking = i.sleep;
    if (!nap && !waking) friendsBook.pet(i);
    select(i);
    const buddy = landFriend(i);
    if (nap) {
      i.sleep = true;
      i.love = i.wish = i.until = 0;
      if (buddy) pairing.start('tuck', buddy, i, time);
    } else if (buddy && !waking) {
      pairing.start('brush', i, buddy, time);
    } else {
      react(i);
      i.love = time + 1.26;
    }
    play(['cat', 'dog', 'duck'].includes(i.kind) ? i.kind : 'pick');
  } else if (i.kind === 'hat' && items[i.owner]?.animal) {
    const wearer = items[i.owner],
      buddy = landFriend(wearer);
    if (buddy && !wearer.sleep && !items.some((other) => other.owner === buddy.id)) {
      i.owner = buddy.id;
      i.x = buddy.x;
      i.z = buddy.z;
      pairing.start('hat', wearer, buddy, time, i);
      play('pick');
    } else bounce(i);
  } else if (i.kind === 'ball' && i.owner == null && !water(i)) {
    const player = animals
      .filter((a) => !a.sleep && distance(i, a) < 3.6 && landFriend(a))
      .sort((a, b) => distance(a, i) - distance(b, i))[0];
    if (player) passBall(i, player, landFriend(player));
    else {
      bounce(i);
      play('drop');
    }
  } else if (i === bridge && seesaw()) {
    speed = 2;
    play('pick');
  } else if (i.kind === 'drum') drum(i);
  else if (i.kind === 'basket' || i.kind === 'boat') {
    unseat(i);
    bounce(i);
    play('pick');
  } else if (i.kind === 'can') {
    const gaps = garden.map(([x, z]) => distance(i, { x, z }));
    const closest = Math.min(...gaps);
    if (closest < 2.3) waterGarden(gaps.indexOf(closest));
    else {
      burst({ x: i.x - (portrait ? 0 : 0.92), z: i.z - (portrait ? 0.92 : 0) }, blue, 6, 0.68);
      play('water');
    }
    i.pour = time + 0.73;
  } else if (i.kind === 'stone') {
    if (water(i) && !ocean(i) && i.z < -2.6) {
      i.x = 1.26;
      i.z = -0.92;
      separate(i);
    } else Object.assign(i, i.home);
    bounce(i);
    play('water');
  } else if (i.kind === 'lamp') document.querySelector('#night').click();
  else if (i.kind === 'seed') {
    i.grown = !i.grown;
    bounce(i);
    play('bird');
  } else {
    bounce(i);
    play('pick');
    burst(i, i.kind === 'mushroom' ? pink : gold, 5);
  }
}
function shake(g) {
  g.userData.shake = time + 0.73;
}
function surface(p) {
  const top = ground(p);
  if (!ocean(top)) return top;
  const sea = ground(p, -1);
  return ocean(sea) ? sea : top;
}
function scenery(p) {
  const { x, z } = surface(p);
  const near = (a, b, y, r) =>
    Math.hypot(p.x - project(a, y, b).x, p.y - project(a, y, b).y) < unit * r;
  if (waters.touch(near, time)) return;
  if (ocean({ x, z })) {
    beach.jump({ x, z }, time);
    play('water');
    go(p);
    return;
  }
  const spinner = places.spinners.find((f) => near(f.position.x, f.position.z, 1.35, 0.66));
  if (spinner) {
    places.spin(spinner, time);
    play('pick');
    return;
  }
  for (const [k, [a, b]] of trees.entries())
    if (near(a, b, 2.22, 1.48)) {
      const fruit = items.filter((it) => it.id < picnicStart && it.kind === (k ? 'pear' : 'apple'));
      const i = fruit.find((it) => it !== packed && it.owner == null && !it.eaten);
      if (!i) {
        shake(world.crowns[k]);
        play('bird');
        return;
      }
      i.x = a + 0.51;
      i.z = b + 1.42;
      i.fall = time + 1;
      separate(i);
      shake(world.crowns[k]);
      burst(i, gold, 7, 2.06);
      play('bird');
      return;
    }
  for (const [k, [a, b]] of garden.entries())
    if (near(a, b, 0.69, 0.79)) {
      waterGarden(k, true);
      return;
    }
  if (near(0.05, -2.15, 0.86, 1.25) || near(world.gear.position.x, world.gear.position.z, 1, 0.56)) {
    turn = time + 2.4;
    play('water');
    burst({ x: 0, z: -1.8 }, blue);
    return;
  }
  if (world.house.scale.y > 0.8 && near(world.house.position.x, world.house.position.z, 1.86, 2.21)) {
    enterHouse();
    return;
  }
  for (const b of world.bushes)
    if (near(b.position.x, b.position.z, 0.45, 0.86)) {
      shake(b);
      burst(b.position);
      play('bird');
      return;
    }
  if (water({ x, z })) {
    play('water');
    burst({ x, z }, blue, 9, -0.34);
  }
  go(p);
}
function nearest(p, available, radius = 0.62) {
  let best = null,
    d = Infinity;
  for (const i of items) {
    if (!i.g.visible || !available(i)) continue;
    const c = center(i);
    const dx = Math.max(0, Math.abs(c.x - p.x) - (i === bridge && !portrait ? unit * 1.04 : 0));
    const dy = Math.max(
      0,
      Math.abs(c.y - p.y) - (i.animal ? unit * 0.26 : i === bridge && portrait ? unit * 0.88 : 0),
    );
    const gap = Math.hypot(dx, dy);
    if (gap < d && gap < Math.max(18, unit * (i.animal ? 0.74 : radius))) {
      best = i;
      d = gap;
    }
  }
  return best;
}
// Leave declined items and the dog's bone within reach, even near a shore.
function beside(item, animal) {
  const side =
    Math.abs(animal.x) > limitX - 1.12
      ? -Math.sign(animal.x)
      : center(animal).x < innerWidth / 2
        ? 1
        : -1;
  item.x = clamp(animal.x + side * 1.12, -limitX, limitX);
  item.z = clamp(animal.z + 0.65, -limitZ, limitZ);
  separate(item);
}
function playmate(a) {
  return animals
    .filter((b) => b !== a && !b.sleep && b.owner == null && distance(a, b) < 2.85)
    .sort((b, c) => distance(a, b) - distance(a, c))[0];
}
// The visitor brings the other animal's favourite. Keep the food in reach
// without taking anything from a basket, the backpack, or another scene.
function shareSnack(from, to) {
  to.wish = time + 2.35;
  to.wishSide = to.x < from.x ? -1 : 1;
  const snack = items[picnicStart + to.id];
  const nearby = items.find(
    (i) =>
      i.kind === snack.kind &&
      !i.unused &&
      i !== packed &&
      !i.eaten &&
      i.owner == null &&
      distance(i, to) < 2.5,
  );
  if (nearby) {
    bounce(nearby);
    return;
  }
  if (snack === packed || snack.eaten || snack.owner != null) return;
  snack.unused = false;
  snack.g.visible = true;
  snack.x = clamp((from.x + to.x) / 2, -limitX, limitX);
  snack.z = clamp(Math.max(from.z, to.z) + 1.49, -limitZ, limitZ);
  separate(snack);
  snack.push = { x: from.x, z: from.z, start: time };
  bounce(snack);
}
function landFriend(a) {
  if (a.owner != null || water(a)) return null;
  const b = playmate(a);
  return b && !water(b) ? b : null;
}
function passBall(ball, a, b) {
  ball.x = clamp((a.x + b.x) / 2, -limitX, limitX);
  ball.z = clamp(Math.max(a.z, b.z) + 2.1, -limitZ, limitZ);
  if (water(ball)) ball.z = Math.max(a.z, b.z);
  separate(ball);
  ball.roll = null;
  ball.fall = ball.bounce = 0;
  pairing.start('ball', a, b, time, ball);
}
function greet(a) {
  const sleeper = animals.find(
    (b) => b !== a && b.sleep && b.owner == null && !water(b) && distance(a, b) < 2.85,
  );
  if (sleeper && !water(a) && a.owner == null) {
    pairing.start('tuck', a, sleeper, time);
    return;
  }
  const b = playmate(a);
  if (!b || water(a) || water(b) || a.owner != null || (b.action === 'eat' && b.until > time)) return;
  for (const [one, other] of [
    [a, b],
    [b, a],
  ]) {
    react(one, 'happy', 0.85);
    one.interest = other;
    one.interestEnd = time + 1.17;
  }
  friendsBook.meet(a, b);
  a.love = time + 1.29;
  shareSnack(a, b);
  play('chime');
}
function offer(item, animal) {
  const result = response(animal.kind, item.kind);
  animal.love = animal.wish = 0;
  animal.wishSide = 0;
  if (result === 'decline') {
    react(animal, 'decline', 0.74);
    animal.wish = time + 2.35;
    beside(item, animal);
    item.push = { x: animal.x, z: animal.z, start: time };
    // A nearby friend perks up after the item lands, without taking it.
    const friend = animals.find((a) => favorite(a.kind) === item.kind);
    if (friend && !friend.sleep && distance(friend, item) < 4.5) {
      friend.interest = item;
      friend.interestEnd = time + 1.56;
    }
    play('pushback');
    return;
  }
  friendsBook.feed(animal, item.kind);
  const fetch = result === 'fetch';
  const loved = fetch || result === 'favorite';
  react(animal, fetch ? 'happy' : 'eat', fetch ? 0.95 : 1.38);
  if (loved) animal.love = time + 1.65;
  item.eaten = time + 1.41;
  item.mouth = animal;
  const buddy = playmate(animal);
  if (buddy && !water(animal) && !water(buddy) && animal.owner == null) {
    if (buddy.fed === animal) {
      animal.fed = buddy.fed = false;
      if (buddy.until <= time) react(buddy, 'happy', 1.28);
      buddy.love = animal.love = time + 1.75;
      buddy.wish = 0;
      play('chime');
    } else {
      animal.fed = buddy;
      shareSnack(animal, buddy);
    }
  }
  if (fetch || item.unused === false) beside(item, animal);
  else Object.assign(item, item.home);
  play(fetch ? 'gnaw' : ['honey', 'fish'].includes(item.kind) ? 'nibble' : 'crunch');
  burst(animal, loved ? pink : gold, loved ? 7 : 4, 1.72);
}
function interact(i, j) {
  if (pots.combine(i, j)) return true;
  if (i.animal && j.kind in seats) {
    unseat(j);
    return seat(i, j);
  }
  if (pairs[i.kind] === j.kind) {
    if (!j.changed) {
      transform(j);
      if (plugsIn(i, j)) {
        i.owner = j.id;
        i.x = j.x;
        i.z = j.z;
        return true;
      }
    } else {
      bounce(j);
      play('pick');
    }
    if (i.kind === 'pot') i.pour = time + 0.73;
    beside(i, j);
  } else if (i.kind === 'can' && j.kind === 'seed') {
    j.grown = true;
    i.pour = time + 0.73;
    burst(j, blue, 6, 1.14);
    play('water');
  } else if (j.animal && foods.includes(i.kind)) {
    offer(i, j);
  } else if (fits(i, j)) {
    unseat(j);
    i.owner = j.id;
    i.bounce = i.fall = 0;
    i.x = j.x;
    i.z = j.z;
    if (j.animal) react(j);
    play('chime');
    burst(j);
  } else if (j.kind === 'mushroom' || j.kind === 'drum') {
    if (j.kind === 'drum') drum(j);
    else play('chime');
    i.fall = time + 1;
    i.z = clamp(j.z + 0.81, -limitZ, limitZ);
    if (i.animal) react(i);
  } else if (j.animal) {
    if (i.animal && j.sleep) {
      beside(i, j);
      return true;
    }
    react(j);
    if (i.animal) react(i);
    if (i.kind === 'ball') {
      const buddy = landFriend(j);
      if (buddy) {
        passBall(i, j, buddy);
        return true;
      }
      const blocks = obstacles(i);
      const sign = [1, -1].find((dir) => {
        const x = j.x + dir * 2.24;
        return Math.abs(x) <= limitX && clear(j, { x, z: j.z }, blocks);
      });
      if (!sign) {
        bounce(i);
        play('drop');
        return true;
      }
      if (j.owner == null) j.walk = { x: j.x + sign * 1.14, z: j.z };
      i.x = j.x + sign * 2.24;
      i.z = j.z;
      i.roll = { x: j.x, start: time };
      play(j.kind === 'dog' ? 'dog' : 'drop');
    } else if (i.kind === 'can') {
      burst(j, blue, 7, 1.45);
      play('water');
    } else {
      burst(j, pink, 7, 1.35);
      play('chime');
    }
  } else return false;
  return true;
}
function destination(i, p) {
  const support = i === bridge ? stone : i === stone ? bridge : null;
  if (support && !water(support) && Math.abs(support.x) < limitX - 1.1) {
    const c = center(support);
    if (Math.hypot(c.x - p.x, c.y - p.y) < unit * 0.78) return { x: support.x, z: support.z };
  }
  if (!support && seesaw()) {
    for (const side of [-1, 1]) {
      const end = { x: bridge.x + side * 1.17, z: bridge.z };
      const c = project(end.x, boardHeight(end), end.z);
      if (Math.hypot(c.x - p.x, c.y - p.y) < unit * 0.74) return end;
    }
  }
  const t = surface(p);
  t.x = clamp(t.x, -limitX, limitX);
  t.z = clamp(t.z, -limitZ, limitZ);
  if (i === bridge && !ocean(t)) {
    if (Math.abs(t.x - river(t.z)) < 1.65) t.x = river(t.z);
    else t.x = clamp(t.x, 1.1 - limitX, limitX - 1.1);
  }
  if (i === stone && !ocean(t) && t.z < -2.85 && Math.abs(t.x - river(t.z)) < 1.5)
    return { ...stone.home };
  if (t.z > -5.4 && (i !== stone || t.x > -0.28) && t.z < -1.48 && t.x > -1.3 && t.x < 6.13)
    t.z = -1.39;

  return t;
}
function receiver(i, p) {
  return nearest(
    p,
    (j) =>
      j !== i &&
      j.owner !== i.id &&
      !j.eaten &&
      (pots.accepts(i, j) ||
        pairs[i.kind] === j.kind ||
        fits(i, j) ||
        j.animal ||
        j.kind === 'drum' ||
        j.kind === 'mushroom' ||
        (i.kind === 'can' && j.kind === 'seed')),
    0.85,
  );
}
function drop(i, p, carried = false) {
  if (!carried) Object.assign(i, destination(i, p));
  if ((i === stone || i === bridge) && seesaw()) {
    speed = 1.8;
    play('chime');
    return;
  }
  if (i !== stone && i !== bridge && seesaw() && overBridge(i)) {
    const occupiedEnd = items.some(
      (other) =>
        other !== packed &&
        !other.unused &&
        other !== i &&
        other.owner == null &&
        overBridge(other) &&
        distance(i, other) < 0.63,
    );
    if (!occupiedEnd) {
      if (i.animal) react(i, 'happy', 0.68);
      play('drop');
      return;
    }
  }
  const gap = garden.map(([x, z]) => distance({ x, z }, i));
  const k = Math.min(...gap) < 1.32 ? gap.indexOf(Math.min(...gap)) : -1;
  const j = receiver(i, p);
  if (
    (i.kind === 'can' || i.kind === 'seed') &&
    k >= 0 &&
    j?.kind !== 'seed' &&
    !(j && pots.accepts(i, j))
  ) {
    if (i.kind === 'seed') i.grown = true;
    waterGarden(k);
    i.z = 2.28;
    if (i.kind === 'can') i.pour = time + 0.7;
  } else if (i !== bridge && i !== stone && j && interact(i, j)) {
    if (!i.eaten && i.owner == null && distance(i, j) < 0.79) i.x = j.x > 0.1 ? j.x - 0.97 : j.x + 0.97;
  } else if (i === bridge && water(i)) {
    burst(i, gold, 8);
    play('chime');
  } else if (water(i) && !overBridge(i)) {
    burst(i, blue);
    play('water');
    if (i.animal) react(i);
    if (i.kind === 'can') i.pour = time + 0.7;
    if (i.kind === 'seed') i.grown = true;
  } else {
    if (i.animal) react(i);
    play('drop');
    if (i.kind === 'ball') i.fall = time + 0.84;
  }
  if (i.owner == null && !i.eaten) {
    separate(i);
    bounce(i);
    if (i.animal) greet(i);
  }
  if (!i.eaten && !i.animal) wildlife.invite(i, time);
}
const mark = ring(scene, 0xfff9ad, 0, 0, 0, 0.31, 0.046);
mark.rotation.x = -PI / 2;
mark.visible = false;
let path = [],
  replan = 0;
function go(p, point) {
  stand();
  hero.walk = null;
  hero.sleep = false;
  const end = point ?? surface(p);
  end.x = clamp(end.x, -limitX, limitX);
  end.z = clamp(end.z, -limitZ, limitZ);
  path = route(hero, end, obstacles(hero, true), limitX, limitZ);
  goal = path.at(-1);
  replan = time + 0.28;
  follow = true;
}
// Scroll the world under a stationary finger. Limit speed independently of
// the distance to the character so releasing at an edge cannot snap the view.
function edgeMotion(value, size) {
  const band = Math.min(76, size * 0.16);
  const speed = clamp((value - size + band) / band, 0, 1) - clamp((band - value) / band, 0, 1);
  return speed * Math.abs(speed);
}
function scrollDrag(dt) {
  const p = pointers.get(drag.id);
  const dx = edgeMotion(p.x, innerWidth),
    dz = edgeMotion(p.y, innerHeight);
  if (!dx && !dz) return;
  const i = drag.item;
  const speed = (dt * 4.6) / Math.max(1, Math.hypot(dx, dz));
  if (i.x * Math.sign(dx) < limitX - 0.01) px += speed * dx;
  if (i.z * Math.sign(dz) < limitZ - 0.01) pz += speed * dz;
  view();
  positionDrag(i, p);
}
function stroll(dt) {
  if (drag?.moving && drag.item && !drag.pan && !drag.carry && !inBag(pointers.get(drag.id)))
    scrollDrag(dt);
  if (drag && !drag.steering && !drag.item && !drag.moving && performance.now() - drag.start > 340) {
    drag.steering = true;
  }
  if (drag?.steering && time >= replan) go(pointers.get(drag.id));
  mark.visible = !!goal;
  if (goal) {
    const next = path[0],
      d = distance(hero, next),
      step = Math.min(dt * (ocean(hero) ? 4.4 : 3.25), d);
    mark.position.set(goal.x, ocean(goal) ? -0.93 : 0.05, goal.z);
    if (d < 0.001) {
      path.shift();
      if (!path.length) {
        goal = null;
        mark.visible = false;
        if (!drag) save();
      }
    } else {
      const dx = (next.x - hero.x) / d,
        dz = (next.z - hero.z) / d;
      const swimming = ocean(hero);
      if (!advance(hero, { x: hero.x + dx * step, z: hero.z + dz * step })) {
        path = route(hero, goal, obstacles(hero), limitX, limitZ);
        goal = path.at(-1);
        if (!goal && !drag) save();
        return;
      }
      if (swimming !== ocean(hero)) {
        burst(hero, blue, 8, -0.68);
        play('water');
      }
      hero.model.rotation.y = Math.atan2(dx, dz);
      stride += step;
      if (stride > 0.48) {
        stride = 0;
        if (!water(hero) || overBridge(hero)) play('paw');
        const t = tracks[track++ % tracks.length];
        t.material = ocean(hero) ? white : t.userData.grass;
        t.position.set(hero.x, ocean(hero) ? -0.975 : 0.02, hero.z + (track % 2 ? 0.12 : -0.12));
        t.end = time + 1.55;
      }
    }
  } else hero.model.rotation.y *= Math.exp(-dt * 9);
  if (!eyes.active && follow && (!drag || drag.steering) && !pinch) {
    // At the shore let the animal approach the screen edge, keeping land in view.
    const boundX = Math.max(0, limitX - w * 0.3),
      boundZ = Math.max(0, limitZ - (h * 0.19) / sin(angle));
    const dx = clamp(hero.x, -boundX, boundX) - px,
      dz = clamp(hero.z, -boundZ, boundZ) - pz;
    const ease = Math.min(1 - Math.exp(-dt * 5), (dt * 4.3) / Math.max(0.001, Math.hypot(dx, dz)));
    px += dx * ease;
    pz += dz * ease;
    view();
  }
}
const pointers = new Map();
let pinch = null;
function pair() {
  const [a, b] = pointers.values();
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
}
function cancel() {
  if (drag?.moving && drag.item) {
    Object.assign(drag.item, drag.original);
    if (drag.item.animal) follow = false;
  }
  drag = null;
  pinch = null;
  target.visible = false;
}
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
  if (eyes.active) {
    wildlife.interrupt(time);
    pairing.stop();
    return eyes.down(e);
  }
  if (inside) return activeRoom.down(e);
  wildlife.interrupt(time);
  pairing.stop();
  goal = null;
  canvas.setPointerCapture(e.pointerId);
  const p = { x: e.clientX, y: e.clientY };
  if (pointers.size >= 2) return;
  pointers.set(e.pointerId, p);
  if (pointers.size >= 2) {
    if (
      drag?.item &&
      (drag.item.kind === 'can' ||
        drag.item.animal ||
        drag.item.kind in patioIcons ||
        drag.item.kind in gardenIcons)
    ) {
      // One hand holds the animal. Each new swipe pans from the current view.
      drag.pan = { id: e.pointerId, p };
      return;
    }
    cancel();
    pinch = pair();
    return;
  }
  const doorway = screen('door');
  const onDoor =
    world.house.scale.y > 0.8 &&
    Math.abs(p.x - doorway.x) < 0.56 * unit &&
    Math.abs(p.y - doorway.y) < 0.76 * unit;
  const i = nearest(p, (i) => !i.eaten, 0.4);
  drag = {
    start: performance.now(),
    item: i,
    p,
    onDoor,
    id: e.pointerId,
    px,
    pz,
    original: i && { x: i.x, z: i.z, owner: i.owner },
  };
  focus = ground(p);
  focusEnd = time + 1.5;
};
canvas.onpointermove = (e) => {
  if (eyes.active) {
    return eyes.move(e);
  }
  if (inside) return activeRoom.move(e);
  const p = { x: e.clientX, y: e.clientY };
  focus = ground(p);
  focusEnd = time + 1.72;
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, p);
  if (drag?.pan?.id === e.pointerId) {
    const dx = p.x - drag.pan.p.x,
      dy = p.y - drag.pan.p.y;
    if (!drag.carry && Math.hypot(dx, dy) < 5) return;
    if (!drag.carry) {
      const i = drag.item;
      const finger = pointers.get(drag.id);
      const anchor = project(i.x, 0, i.z);
      drag.carry = { dx: anchor.x - finger.x, dy: anchor.y - finger.y, height: i.g.position.y };
      beginLift(i);
      follow = false;
    }
    const d = offset(dx, dy);
    px -= d.x;
    pz -= d.z;
    view();
    drag.pan.p = p;
    carryAnimal();
    return;
  }
  if (pinch && pointers.size > 1) {
    follow = false;
    const next = pair();
    zoomTo((zoom * next.d) / pinch.d, next);
    const d = offset(pinch.x - next.x, pinch.y - next.y);
    px += d.x;
    pz += d.z;
    view();
    pinch = next;
    return;
  }
  if (!drag || drag.id !== e.pointerId) return;
  const dx = p.x - drag.p.x,
    dy = p.y - drag.p.y;
  if (drag.pan && !drag.carry) return;
  if (drag.carry) {
    carryAnimal();
    return;
  }
  if (drag.steering) return;
  if (!drag.moving && Math.hypot(dx, dy) < 11) return;
  const i = drag.item;
  if (!i) {
    drag.moving = true;
    follow = false;
    const d = offset(dx, dy);
    px = drag.px - d.x;
    pz = drag.pz - d.z;
    view();
    return;
  }
  beginLift(i);
  positionDrag(i, p);
};
function beginLift(i) {
  if (drag.moving) return;
  wildlife.pause(i, time);
  i.owner = null;
  i.walk = null;
  i.roll = i.push = null;
  i.wish = 0;
  i.sleep = false;
  i.fall = i.bounce = 0;
  play('pick');
  drag.moving = true;
}
// Project the same grab point each frame, independent of terrain height.
// Only the final release resolves obstacles and interaction targets.
function carryAnimal() {
  const { item, carry, id } = drag;
  const p = pointers.get(id);
  const t = ground({ x: p.x + carry.dx, y: p.y + carry.dy });
  item.x = clamp(t.x, -limitX, limitX);
  item.z = clamp(t.z, -limitZ, limitZ);
  target.visible = true;
  target.position.set(item.x, ocean(item) ? -0.94 : 0.067, item.z);
}
function heldPoint(p) {
  // Keep the held animal and the shadow inside the visible play area.
  return {
    x: clamp(p.x, 0.72 * unit, innerWidth - 0.72 * unit),
    y: clamp(p.y, Math.min(innerHeight * 0.52, 2.6 * unit), innerHeight - 0.32 * unit),
  };
}
function positionDrag(i, point) {
  const p = i.animal ? heldPoint(point) : point;
  if (foods.includes(i.kind)) drag.receiver = receiver(i, p);
  Object.assign(i, destination(i, p));
  target.visible = true;
  target.position.set(
    i.x,
    overBridge(i) ? boardHeight(i) + 0.02 : ocean(i) ? -0.94 : water(i) ? -0.19 : 0.067,
    i.z,
  );
  if (i.animal && (!drag.last || distance(drag.last, i) > 0.5)) {
    if (!water(i)) {
      const t = tracks[track++ % tracks.length];
      t.material = ocean(i) ? white : t.userData.grass;
      t.position.set(i.x + (track % 2 ? 0.13 : -0.13), ocean(i) ? -0.975 : 0.022, i.z);
      t.end = time + 2.5;
    }
    drag.last = { x: i.x, z: i.z };
  }
}
canvas.onpointerup = (e) => {
  if (eyes.active) {
    return eyes.up(e);
  }
  if (inside) return activeRoom.up(e);
  if (!pointers.delete(e.pointerId)) return;
  if (drag?.pan?.id === e.pointerId) {
    drag.pan = null;
    return;
  }
  if (!drag || drag.id !== e.pointerId) {
    pinch = null;
    return;
  }
  const { item: i, moving, p, steering, onDoor, carry, pan } = drag;
  if (pan) pointers.delete(pan.id);
  drag = null;
  target.visible = false;
  if (steering) {
    goal = null;
    follow = false;
  } else if (moving) {
    if (i) {
      const point = { x: e.clientX, y: e.clientY };
      if (!packed && portable(i) && inBag(point)) pack(i);
      else if (carry) drop(i, project(i.x, carry.height + i.height, i.z), true);
      else drop(i, i.animal ? heldPoint(point) : point);
      if (i.animal) follow = false;
    }
  } else if (onDoor && (!i || Math.hypot(center(i).x - p.x, center(i).y - p.y) > 0.54 * unit))
    enterHouse();
  else if (i) tap(i);
  else scenery(p);
  save();
};
canvas.onpointercancel = (e) => {
  if (eyes.active) return eyes.up(e, true);
  if (inside) return activeRoom.cancel();
  if (!pointers.delete(e.pointerId)) return;
  if (drag?.pan?.id === e.pointerId) {
    drag.pan = null;
    return;
  }
  goal = null;
  cancel();
  pointers.clear();
};
canvas.onwheel = (e) => {
  e.preventDefault();
  if (eyes.active) return;
  zoomTo(zoom * Math.exp(-e.deltaY * 0.0015), e);
};
addEventListener('pagehide', () => {
  eyes.cancel();
  activeRoom?.cancel();
  cancel();
  pointers.clear();
  save();
});
addEventListener('resize', () => {
  eyes.cancel();
  cancel();
  pointers.clear();
});
function updateItem(i, dt) {
  if (i === packed || i.unused) return;
  const held = drag?.item === i && drag.moving;
  const g = i.g,
    base = items[i.owner];
  g.visible = !plugsIn(i, base);
  if (!g.visible) {
    i.x = base.x;
    i.z = base.z;
    return;
  }
  if (i.kind in patioIcons)
    patioTick(
      i,
      time,
      items.some((j) => j.owner === i.id),
    );
  if (i.walk) {
    const x = i.x + (i.walk.x - i.x) * dt * 4;
    if (Math.abs(x) > limitX || !advance(i, { x, z: i.z }) || distance(i, i.walk) < 0.055) {
      i.walk = null;
      separate(i);
      save();
    }
  }
  const wet = water(i) && !overBridge(i) && i !== bridge && i !== stone;
  const atSea = ocean(i);
  if (i === boat && wet && !atSea && !held && flow > 0.15) {
    if (i.z > edgeZ - 0.6) i.direction = -1;
    else if (i.z < 1.1) i.direction = 1;
    const z = i.z + dt * flow * (i.direction || 1) * 0.55;
    const p = { x: river(z), z };
    if (clear(i, p, obstacles(i))) Object.assign(i, p);
    else i.direction = -(i.direction || 1);
  }
  let y = overBridge(i) ? boardHeight(i) : wet ? -0.23 + 0.06 * sin(time * 3 + i.id) : 0;
  if (i === stone && water(i)) y = -0.15;
  if (atSea && !overBridge(i)) y = -0.99 + (i.animal ? -0.13 : 0) + 0.05 * sin(time * 3 + i.id);
  if (i.band) i.band.visible = atSea && !base && !held && !overBridge(i);
  if (i === bridge && seesaw()) y = 0.91;
  if (base) {
    i.x = base.x;
    i.z = base.z;
    if (base === boat) {
      i.x -= portrait ? 0.23 : 0;
      i.z += portrait ? 0 : 0.23;
    }
    y =
      base.g.position.y +
      (base.animal
        ? base.sleep
          ? 1.46
          : 1.59
        : base === boat
          ? 0.32
          : base.kind === 'basket'
            ? 0.48
            : 0.72);
  }
  if (base?.kind === 'picnicTable') y = base.g.position.y + 0.82;
  if (base && base.kind in seats) {
    y = base.g.position.y + seats[base.kind];
    if (base.kind === 'swing') {
      const off = swingOffset(time);
      y += off.y;
      i.x += sin(base.model.rotation.y) * off.z;
      i.z += cos(base.model.rotation.y) * off.z;
    }
    i.model.rotation.y = base.model.rotation.y;
  }
  if (held) y = drag.carry?.height ?? 1.05 + Math.min(0.7, 18 / unit);
  if (i.fall > time) y += 2.04 * sin(PI * (i.fall - time));
  if (i.bounce > time) y += Math.abs(sin((i.bounce - time) * 10)) * (i.bounce - time) * 0.53;
  let scale = i.grown ? 1.37 : 1;
  if (i.eaten) {
    const t = (i.eaten - time) / 1.41;
    if (t > 0) {
      g.position.set(
        i.mouth.x - (portrait ? 0.61 : 0),
        i.mouth.g.position.y + 0.96 + 0.09 * sin(time * 13),
        i.mouth.z + (portrait ? 0 : 0.61),
      );
      if (i.kind === 'bone') {
        // Hold the bone crosswise, then put it down intact.
        const release = 1 - Math.min(1, t * 4);
        g.position.x += (i.x - g.position.x) * release;
        g.position.z += (i.z - g.position.z) * release;
        g.position.y *= 1 - release;
        g.scale.setScalar(0.86 + 0.14 * release);
      } else g.scale.setScalar(t * 0.81);
      return;
    }
    i.eaten = null;
    separate(i);
    bounce(i);
  }
  g.position.set(i.x, y, i.z);
  if (i.push) {
    const t = Math.min(1, (time - i.push.start) / 0.34);
    g.position.x += (i.push.x - i.x) * (1 - t) ** 2;
    g.position.z += (i.push.z - i.z) * (1 - t) ** 2;
    g.position.y += 0.51 * (1 - t);
    if (t === 1) i.push = null;
  }
  if (i.roll) {
    const phase = clamp((time - i.roll.start) * 1.8, 0, 1);
    g.position.x += (i.roll.x - i.x) * (1 - phase) ** 2;
    g.rotation.z = (i.roll.x - i.x) * phase * 2.45;
    if (phase === 1) i.roll = null;
  }
  if (i.model.userData.surprise) {
    const prop = i.model.userData.surprise;
    prop.visible = i.changed;
    if (i.kind === 'cup') prop.position.y = 0.012 + 0.012 * sin(time * 5);
    if (i.kind === 'moon') prop.rotation.z = 0.1 * sin(time * 2);
  }
  g.scale.setScalar(scale * (held ? 1.12 : 1));
  if (!i.roll) {
    const tilt =
      i.pour > time
        ? 0.73 * sin((i.pour - time) * 4.48)
        : held
          ? 0.09 * sin(time * 6)
          : wet
            ? 0.06 * sin(time * 3)
            : 0;
    g.rotation.set(portrait ? -tilt : 0, 0, portrait ? 0 : tilt);
  }
  if (i === bridge && seesaw()) g.rotation.z = tilt;
  if (i.animal) {
    pairing.cover(i, i.sleep && landFriend(i), dt);
    const action = held
      ? 'held'
      : i.sleep
        ? 'sleep'
        : i.band.visible
          ? 'swim'
          : i.walk || (i === hero && goal)
            ? 'walk'
            : i.until > time
              ? i.action
              : wet && !base
                ? 'swim'
                : 'idle';
    const preview = drag?.receiver === i && !i.sleep ? response(i.kind, drag.item.kind) : null;
    const curious =
      i.interestEnd > time &&
      i.interestEnd - time < 1.2 &&
      !i.sleep &&
      !held &&
      !drag &&
      !i.interest.eaten &&
      distance(i, i.interest) < 4.5;
    const look = focus && focusEnd > time && !held;
    i.model.userData.animate(time, {
      action,
      seated: !!base && base.kind in seats,
      ...i.pose,
      preview: preview ?? (curious ? 'favorite' : null),
      remaining: i.until - time,
      lookX: curious
        ? clamp(i.interest.x - i.x, -1, 1)
        : look
          ? clamp((portrait ? focus.z - i.z : focus.x - i.x) * 0.46, -1, 1)
          : 0.14 * sin(time + i.id),
      lookY: look ? clamp((portrait ? focus.x - i.x : i.z - focus.z) * 0.38, -1, 1) : 0,
    });
  }
}
let last = performance.now(),
  powered = false;
function animate(now) {
  if (restore.open || resetting) {
    last = now;
    return;
  }
  // Reduce fill rate and shadow updates after sustained slow frames.
  // Keep touch projection in CSS pixels and avoid resizing during a grab.
  if (!lightMode && !document.hidden) {
    slowFrames = now - last > 55 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames >= 8 && !drag && !pinch) {
      lightMode = true;
      resize();
    }
  }
  const dt = Math.min((now - last) / 1000, 0.08);
  last = now;
  if (inside && !eyes.active) {
    activeRoom.draw(renderer, dt);
    const ask = activeRoom === kitchen && kitchen.refusal;
    if (ask && !document.body.classList.contains('asking')) {
      menu(true);
    }
    document.body.classList.toggle('asking', ask);
    return;
  }
  time += dt;
  pairing.tick(time, dt);
  pots.tick(time, dt, mode === 'rain');
  if (!inside && !drag && !pinch) friendsBook.tick(time, dt, hero);
  climate({
    mode,
    time,
    dt,
    x: px,
    z: pz,
    night,
    eyes: eyes.active,
    hero,
    animals,
    items,
    play,
    water,
    drag,
  });
  if (!inside && !drag && !pinch && !goal && !walking && friends.hidden && trips.hidden)
    wildlife.tick(time, dt, hero);
  if (eyes.active) stepEyes(dt);
  if (!inside) stroll(dt);
  trails(hero, time, portrait);
  waters.update(
    time,
    dt,
    items,
    drag?.moving ? drag.item : null,
    packed,
    play,
    burst,
    px,
    pz,
    hero,
    eyes.active,
  );
  places.update(time, dt, hero);
  // Lower foreground scenery when the followed animal walks behind it.
  for (const tree of grove) {
    const dz = tree.position.z - hero.z;
    const hide = !eyes.active && Math.abs(tree.position.x - hero.x) < 1.65 && dz > -0.5 && dz < 6;
    tree.scale.y += ((hide ? 0.14 : 1) - tree.scale.y) * dt * 8;
  }
  const behind = !eyes.active && hero.z < -4.8 && hero.z > -11.6 && Math.abs(hero.x - 3.59) < 3;
  world.house.scale.y += ((behind ? 0.12 : 1) - world.house.scale.y) * dt * 8;
  balance(dt);
  beach.update(time, portrait);
  const open = !(stone.z < -2.6 && !ocean(stone) && water(stone)) || turn > time;
  flow += (Number(open) - flow) * dt * 2.1;
  world.wheel.rotation.z -= flow * dt * 1.71;
  world.gear.rotation.z += flow * dt * 3.62;
  const atDoor = Math.hypot(hero.x - 3.59, hero.z + 1.92) < 2.3;
  world.door.rotation.y += (-1.38 * Number(atDoor) - world.door.rotation.y) * dt * 6;
  if (powered !== flow > 0.66) {
    powered = !powered;
    if (powered) {
      play('chime');
      burst(houseLight.position, gold, 8, 2.82);
    }
  }
  world.glass.emissive.set(powered ? 0xffb332 : 0);
  houseLight.intensity = powered ? 4 : 0;
  lantern.position.copy(get('lamp').g.position);
  lantern.position.y += 0.81;
  lantern.intensity = night ? 5 : 0;
  if (packed === get('lamp')) lantern.position.set(hero.x, 1.6, hero.z);
  const moon = get('moon');
  starlight.position.copy(moon.g.position);
  starlight.position.y += 1.42;
  starlight.position.z += 0.86;
  starlight.intensity = moon.changed ? 4.5 + sin(time * 3) : 0;
  for (const [k, f] of world.flowers.entries()) {
    f.scale.setScalar(f.scale.x + ((flowers[k] ? 1 : 0.29) - f.scale.x) * dt * 5);
    f.rotation.z = 0.093 * sin(time * 2 + k);
  }
  for (const c of [...world.bushes, ...world.crowns]) {
    c.rotation.z =
      0.033 * sin(time * 1.6 + c.position.x) +
      Math.max(0, (c.userData.shake || 0) - time) * 0.42 * sin(time * 24);
  }
  for (const c of world.clouds) c.position.x += dt * 0.29 * cos(time * 0.25 + c.position.z);
  for (const r of world.ripples) {
    r.phase = (r.phase + dt * (0.24 + flow * 1.48)) % (2 * edgeZ);
    r.b.position.z = r.phase - edgeZ;
    r.b.position.x = river(r.b.position.z) + r.side;
  }
  world.fish.forEach((f, k) => {
    const z = (edgeZ - 0.7) * sin(0.17 * time + k * 1.71);
    f.position.set(river(z) + 0.61 * sin(k * 3 + time * 1.6), -0.24, z);
    f.rotation.y = (cos(0.17 * time + k * 1.71) > 0 ? PI : 0) + 0.52 * sin(time * 5 + k);
  });
  for (let k = effects.length - 1; k >= 0; k--) {
    const e = effects[k];
    e.life -= dt;
    if (e.life <= 0) {
      e.b.visible = false;
      pool.push(e.b);
      effects.splice(k, 1);
      continue;
    }
    e.dy -= dt * 8.1;
    e.b.position.x += e.dx * dt;
    e.b.position.z += e.dz * dt;
    e.b.position.y += e.dy * dt;
    e.b.scale.setScalar(e.life * 0.154);
  }
  for (const t of tracks) t.visible = t.end > time;
  for (const i of items) if (i.owner == null) updateItem(i, dt);
  for (const i of items) if (i.owner != null && items[i.owner].owner == null) updateItem(i, dt);
  for (const i of items) if (i.owner != null && items[i.owner].owner != null) updateItem(i, dt);
  pairing.draw(time);
  halo.position.copy(hero.g.position);
  halo.position.y += hero.band.visible ? 0.21 : 0.055;
  halo.visible = !eyes.active && hero.owner == null && drag?.item !== hero;
  if (eyes.active) {
    eyes.frame(
      hero,
      time,
      dt,
      night,
      inside ? houseWalk.pos : null,
      walking,
      mode,
      items[hero.owner]?.kind in seats,
    );
    paws.tick(inside ? null : packed, time, dt);
    for (const a of animals) {
      if (a === hero) a.g.visible = false;
      else a.model.rotation.y = Math.atan2(hero.x - a.x, hero.z - a.z);
    }
    for (const i of items) if (i.owner === hero.id) i.g.visible = false;
  }
  placeInvite();
  world.house.visible = !inside;
  hintPairs();
  clues(time, night, flowers, flow, portrait, center, unit);
  renderer.shadowMap.autoUpdate = !lightMode;
  if (lightMode && (drag || Math.floor(time * 10) !== Math.floor((time - dt) * 10)))
    renderer.shadowMap.needsUpdate = true;
  sun.target.position.set(px, 0, pz);
  sun.target.updateMatrixWorld();
  sun.position.set(px - 6, 12, pz + 6);
  showDoor();
  if (eyes.active) {
    renderer.render(scene, eyes.camera);
    if (inside) houseWalk.draw(renderer, eyes, time, night);
  } else renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);
