import * as THREE from '../candy-tail-3d/vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../candy-tail-3d/vendor/RoundedBoxGeometry.js';
import { wallHalf } from './rules.mjs';

export { THREE };
export const paint = (color, roughness = .72) => new THREE.MeshStandardMaterial({ color, roughness });
const ivory = paint('#fff2bf', .45);
const black = paint('#26302b');
const rubber = paint('#303935');
const tread = paint('#49534c');
const steel = paint('#7d9186', .52);
const inset = paint('#35463e', .43);
const amber = new THREE.MeshBasicMaterial({ color: '#ffca7b' });
const cyan = new THREE.MeshBasicMaterial({ color: '#9df7ed' });
const shadow = new THREE.MeshBasicMaterial({ color: '#15251a', transparent: true, opacity: .24, depthWrite: false });
const boxes = new Map();
const cylinders = new Map();
const circle = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
const haloGeometry = new THREE.RingGeometry(.68, .73, 40).rotateX(-Math.PI / 2);
const treadGeometry = new THREE.BoxGeometry(.265, .06, .093);
const treadMatrix = new THREE.Object3D();

export function part(parent, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function box(parent, material, x, y, z, w, h, d, radius = .04) {
  return part(parent, roundedGeometry(w, h, d, radius), material, x, y, z);
}

function roundedGeometry(w, h, d, radius) {
  const key = [w, h, d, radius].join('/');
  if (!boxes.has(key)) {
    boxes.set(key, radius ? new RoundedBoxGeometry(w, h, d, 2, radius) : new THREE.BoxGeometry(w, h, d));
  }
  return boxes.get(key);
}

function cylinder(parent, material, x, y, z, top, bottom, length, sides = 16) {
  const key = [top, bottom, length, sides].join('/');
  if (!cylinders.has(key)) cylinders.set(key, new THREE.CylinderGeometry(top, bottom, length, sides));
  return part(parent, cylinders.get(key), material, x, y, z);
}

export function addShadow(parent, x, z, w, d) {
  const shade = part(parent, circle, shadow, x + .07, .017, z + .08);
  shade.scale.set(w, 1, d);
}

const trackRadius = .175;
const trackHalf = .465;
const straightLength = trackHalf * 2;
const arcLength = Math.PI * trackRadius;
const loopLength = 2 * (straightLength + arcLength);
const linkCount = 24;

function arrangeTreads(links, offset) {
  for (let i = 0; i < linkCount; i += 1) {
    const position = (i * loopLength / linkCount + offset) % loopLength;
    let y;
    let z;
    let angle = 0;
    if (position < straightLength) {
      y = trackRadius;
      z = position - trackHalf;
    } else if (position < straightLength + arcLength) {
      angle = (position - straightLength) / trackRadius;
      y = Math.cos(angle) * trackRadius;
      z = trackHalf + Math.sin(angle) * trackRadius;
    } else if (position < 2 * straightLength + arcLength) {
      angle = Math.PI;
      y = -trackRadius;
      z = trackHalf - (position - straightLength - arcLength);
    } else {
      angle = Math.PI + (position - 2 * straightLength - arcLength) / trackRadius;
      y = Math.cos(angle) * trackRadius;
      z = -trackHalf + Math.sin(angle) * trackRadius;
    }
    treadMatrix.position.set(0, y, z);
    treadMatrix.rotation.x = angle;
    treadMatrix.updateMatrix();
    links.setMatrixAt(i, treadMatrix.matrix);
  }
  links.instanceMatrix.needsUpdate = true;
}

export function makeTank(ally) {
  const root = new THREE.Group();
  const hull = new THREE.Group();
  const turret = new THREE.Group();
  const barrel = new THREE.Group();
  root.add(hull);
  hull.add(turret);
  turret.add(barrel);
  addShadow(root, 0, 0, .76, .84);
  const body = paint(ally ? '#46aaa4' : '#e97255', .48);
  const highlight = paint(ally ? '#87d6c9' : '#ffae81', .47);
  const shade = paint(ally ? '#286c65' : '#a63f34');
  const lens = ally ? cyan : amber;
  const tracks = [];
  const wheels = [];

  for (const side of [-1, 1]) {
    const track = new THREE.Group();
    track.position.set(side * .485, .224, 0);
    hull.add(track);
    box(track, rubber, 0, 0, 0, .235, .34, 1.25, .14);
    for (const z of [-.45, -.15, .15, .45]) {
      const wheel = new THREE.Group();
      wheel.position.set(side * .13, 0, z);
      track.add(wheel);
      cylinder(wheel, inset, 0, 0, 0, .139, .139, .035).rotation.z = Math.PI / 2;
      cylinder(wheel, steel, side * .023, 0, 0, .093, .093, .026, 10).rotation.z = Math.PI / 2;
      box(wheel, shade, side * .039, 0, 0, .018, .129, .033, .008);
      wheels.push(wheel);
    }
    const links = new THREE.InstancedMesh(treadGeometry, tread, linkCount);
    links.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    links.frustumCulled = false;
    arrangeTreads(links, 0);
    track.add(links);
    tracks.push(links);
    box(hull, shade, side * .407, .447, 0, .165, .095, 1.16);
    box(hull, highlight, side * .2, .395, .685, .17, .12, .07);
    box(hull, lens, side * .2, .401, .729, .091, .047, .023, .01);
    box(hull, shade, side * .248, .422, -.638, .112, .09, .088);
  }

  box(hull, shade, 0, .32, 0, .855, .31, 1.36, .085);
  box(hull, body, 0, .486, -.025, .89, .25, 1.26, .09);
  box(hull, highlight, 0, .47, .558, .72, .12, .25, .038).rotation.x = .21;
  for (const z of [-.52, -.45, -.38]) box(hull, shade, 0, .619, z, .35, .025, .031, .008);
  cylinder(turret, inset, 0, .625, .035, .29, .33, .11);
  if (ally) {
    cylinder(turret, body, 0, .773, .033, .245, .333, .285, 12);
    cylinder(turret, highlight, 0, .92, -.013, .169, .18, .046, 12);
    cylinder(turret, ivory, 0, .946, -.013, .093, .101, .021, 12);
    box(turret, shade, -.223, .853, -.13, .072, .135, .12);
  } else {
    box(turret, body, 0, .778, .026, .63, .31, .55, .11);
    box(turret, highlight, 0, .923, .014, .44, .085, .38, .04);
    for (const side of [-1, 1]) {
      box(turret, shade, side * .267, .88, -.025, .105, .10, .37, .032);
      box(turret, ivory, side * .119, .97, -.017, .051, .017, .24, .008).rotation.y = -.31;
    }
  }
  const stem = cylinder(turret, black, ally ? -.23 : .24, .99, -.182, .014, .02, .25, 8);
  stem.rotation.z = ally ? .22 : -.22;
  cylinder(turret, lens, ally ? -.253 : .263, 1.12, -.182, .031, .034, .049, 8);
  box(turret, shade, 0, .754, .31, .29, .23, .19, .045);
  cylinder(barrel, body, 0, .765, .58, .065, .091, .55).rotation.x = Math.PI / 2;
  cylinder(barrel, highlight, 0, .765, .865, .103, .103, .17).rotation.x = Math.PI / 2;
  cylinder(barrel, inset, 0, .765, .954, .06, .06, .018).rotation.x = Math.PI / 2;
  const halo = part(root, haloGeometry, lens, 0, .026, 0);
  halo.visible = false;
  return { root, hull, turret, barrel, tracks, wheels, halo, body, highlight, shade, offsets: [0, 0], recoil: 0, flash: 0 };
}

export function poseTank(model, tank, dt, travel, turn) {
  model.root.position.set(tank.x, 0, tank.z);
  model.hull.rotation.y = tank.heading;
  model.turret.rotation.y = tank.aim - tank.heading;
  model.halo.visible = tank.invulnerable > 0 && Math.sin(tank.invulnerable * 22) > -.25;
  if (travel || turn) {
    for (let i = 0; i < model.tracks.length; i += 1) {
      const offset = model.offsets[i] + travel + turn * (i ? -.485 : .485);
      model.offsets[i] = ((offset % loopLength) + loopLength) % loopLength;
      arrangeTreads(model.tracks[i], model.offsets[i]);
      for (const wheel of model.wheels.slice(i * 4, (i + 1) * 4)) {
        wheel.rotation.x += (travel + turn * (i ? -.485 : .485)) / trackRadius;
      }
    }
  }
  model.recoil = Math.max(0, model.recoil - dt * 5.5);
  model.flash = Math.max(0, model.flash - dt * 5);
  model.barrel.position.z = -.19 * model.recoil;
  model.body.emissive.set('#ffe9ab');
  model.body.emissiveIntensity = model.flash * 1.25;
  model.highlight.emissive.copy(model.body.emissive);
  model.highlight.emissiveIntensity = model.flash * .8;
}

export function disposeTank(model) {
  for (const tracks of model.tracks) tracks.dispose();
  for (const material of [model.body, model.highlight, model.shade]) material.dispose();
  model.root.removeFromParent();
}

const mortar = paint('#8f6049');
const brickPaint = ['#bd8261', '#d29368', '#e6aa7e'].map(color => paint(color));
const brickBase = paint('#ffffff');
const brickGeometry = roundedGeometry(.442, .193, .683, .028);
const brickTransform = new THREE.Object3D();
const barrierPaint = ['#263444', '#344e69', '#526e89'].map(color => paint(color, .58));
const hazardPaint = paint('#edac40');

export function makeWall(barrier, variation = 0) {
  const root = new THREE.Group();
  addShadow(root, 0, 0, .81, .79);
  const width = wallHalf * 2;
  if (barrier) {
    box(root, barrierPaint[0], 0, .098, 0, width, .19, width, .105);
    cylinder(root, barrierPaint[1], 0, .338, 0, .60, .721, .46, 8);
    const cap = cylinder(root, barrierPaint[2], 0, .594, 0, .554, .605, .105, 8);
    box(root, barrierPaint[0], 0, .655, 0, .73, .034, .48, .034);
    for (const x of [-.235, 0, .235]) {
      box(root, hazardPaint, x, .682, 0, .089, .025, .40, .008).rotation.y = -.40;
    }
    for (const x of [-.408, .408]) {
      for (const z of [-.31, .31]) cylinder(root, steel, x, .647, z, .041, .046, .046, 6);
    }
    root.rotation.y = (variation % 4) * Math.PI / 2;
    return { root, cap };
  }
  box(root, mortar, 0, .065, 0, width, .13, width, .04);
  const base = new THREE.InstancedMesh(brickGeometry, brickBase, 12);
  const cap = new THREE.InstancedMesh(brickGeometry, brickBase, 6);
  root.add(base, cap);
  for (let layer = 0; layer < 3; layer += 1) {
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const mesh = layer === 2 ? cap : base;
        const index = (layer % 2) * 6 + row * 3 + col;
        const x = (col - 1) * .462;
        const z = (row - .5) * .7;
        brickTransform.position.set(layer === 1 ? z : x, .205 + layer * .202, layer === 1 ? x : z);
        brickTransform.rotation.y = layer === 1 ? Math.PI / 2 : 0;
        brickTransform.updateMatrix();
        mesh.setMatrixAt(index, brickTransform.matrix);
        mesh.setColorAt(index, brickPaint[(variation + layer * 2 + row + col) % 3].color);
      }
    }
  }
  return { root, cap, base };
}

export function disposeWall(model) {
  model.base?.dispose();
  if (model.cap.isInstancedMesh) model.cap.dispose();
  model.root.removeFromParent();
}

const glowPlayer = new THREE.MeshBasicMaterial({ color: '#f5ffd8' });
const glowEnemy = new THREE.MeshBasicMaterial({ color: '#fff0bb' });
const trailPlayer = new THREE.MeshBasicMaterial({ color: '#73fff0' });
const trailEnemy = new THREE.MeshBasicMaterial({ color: '#ff966a' });
const bulletCore = new THREE.SphereGeometry(.088, 12, 8);
const bulletLight = new THREE.CapsuleGeometry(.045, .44, 3, 7).rotateX(Math.PI / 2);

export function makeBullet(ally) {
  const root = new THREE.Group();
  part(root, bulletCore, ally ? glowPlayer : glowEnemy, 0, 0, .055).scale.z = 1.55;
  part(root, bulletLight, ally ? trailPlayer : trailEnemy, 0, 0, -.175);
  return root;
}

export const effectPaint = {
  player: [glowPlayer, trailPlayer, cyan],
  enemy: [glowEnemy, trailEnemy, amber],
  brick: [glowEnemy, ...brickPaint],
  barrier: [glowEnemy, ...barrierPaint],
};
