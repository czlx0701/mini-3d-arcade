import * as THREE from '../candy-tail-3d/vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../candy-tail-3d/vendor/RoundedBoxGeometry.js';
import { levels } from './rules.mjs';

export const pets = [
  { name: '青柠豆豆', coat: '#86c84a', accent: '#d2ed69', ornament: 'leaf' },
  { name: '草莓团团', coat: '#f67b8b', accent: '#ffcfab', ornament: 'flower' },
  { name: '蓝莓泡泡', coat: '#71b8ed', accent: '#c4eaff', ornament: 'bubbles' },
  { name: '柚子卷卷', coat: '#ffb858', accent: '#ffe597', ornament: 'curl' },
];

const groundY = -0.8;
const sphere = new THREE.SphereGeometry(1, 24, 16);
const bodySphere = new THREE.SphereGeometry(1, 16, 12);
const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const matte = color => new THREE.MeshStandardMaterial({ color, roughness: .73 });
const gloss = color => new THREE.MeshStandardMaterial({ color, roughness: .34 });
const ink = gloss('#212c2f');
const white = gloss('#fffbea');
const cheek = matte('#f4918b');
const mouthPaint = matte('#572a37');
const tonguePaint = matte('#ff8d95');
const leaf = matte('#549246');
const lightLeaf = matte('#79a856');
const flower = matte('#fff4da');
const peach = matte('#f6aa80');
const yellow = matte('#efbe5a');
const stem = matte('#795031');
const fruitPaint = [
  gloss('#ec594b'), gloss('#f8ae48'), gloss('#e46784'),
];
const tilePaint = ['#bed389', '#cadd99', '#c4d894'].map(color => new THREE.Color(color));
const riverPaint = ['#87aaa2', '#94b8ae', '#9bbfb2'].map(color => new THREE.Color(color));
const tileMaterial = matte('#ffffff');
const railPaint = matte('#658c53');
const rockPaint = [matte('#86918c'), matte('#a0a899')];
const bark = matte('#73945e');
const boardGeometry = new RoundedBoxGeometry(10.9, .67, 10.9, 4, .22);
const railGeometry = new RoundedBoxGeometry(10.45, .18, .18, 3, .085);
const leafGeometry = new THREE.SphereGeometry(1, 14, 9);

function ball(parent, paint, x, y, z, sx, sy, sz, geometry = sphere) {
  const mesh = new THREE.Mesh(geometry, paint);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  parent.add(mesh);
  return mesh;
}

function curve(parent, paint, points, radius) {
  const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, 16, radius, 8), paint);
  parent.add(mesh);
  return mesh;
}

function blossom(parent, petals, x, y, z, size) {
  for (let index = 0; index < 5; index += 1) {
    const angle = index * Math.PI * 2 / 5;
    ball(parent, petals, x + Math.cos(angle) * size, y, z + Math.sin(angle) * size,
      size * .69, size * .43, size * .69, leafGeometry);
  }
  ball(parent, yellow, x, y + size * .25, z, size * .6, size * .53, size * .6, leafGeometry);
}

function snakeHead(pet) {
  const head = new THREE.Group();
  const coat = gloss(pet.coat);
  const accent = matte(pet.accent);
  ball(head, coat, 0, .39, .02, .442, .392, .46);
  const muzzle = ball(head, accent, 0, .339, .273, .335, .162, .218);
  const jaw = ball(head, accent, 0, .195, .289, .278, .112, .172);
  const mouth = ball(head, mouthPaint, 0, .251, .46, .169, .014, .047);
  const tongue = ball(head, tonguePaint, 0, .2, .493, .083, .029, .022);
  const eyes = [];
  const cheeks = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * .207, .563, .276);
    eye.rotation.x = -.34;
    eye.rotation.y = side * .19;
    head.add(eye);
    ball(eye, white, 0, 0, 0, .124, .145, .087);
    ball(eye, ink, -side * .012, .002, .073, .073, .093, .04);
    ball(eye, white, -.034, .039, .107, .024, .027, .012);
    ball(eye, white, .022, -.029, .106, .011, .013, .007);
    eyes.push(eye);
    const blush = ball(head, cheek, side * .289, .379, .386, .074, .05, .032);
    blush.rotation.y = side * .39;
    cheeks.push(blush);
    ball(head, ink, side * .062, .345, .48, .013, .009, .009);
  }
  const smile = curve(head, stem, [[-.103, .277, .467], [0, .25, .496], [.103, .277, .467]], .012);

  if (pet.ornament === 'leaf') {
    curve(head, stem, [[0, .746, -.06], [.005, .85, -.09], [.055, .94, -.13]], .025);
    ball(head, leaf, -.101, .883, -.079, .161, .046, .088).rotation.z = -.52;
    ball(head, lightLeaf, .104, .917, -.123, .132, .037, .073).rotation.z = .53;
  } else if (pet.ornament === 'flower') {
    const clip = new THREE.Group();
    clip.position.set(-.208, .686, .13);
    clip.rotation.x = .48;
    clip.rotation.z = .37;
    head.add(clip);
    blossom(clip, flower, 0, 0, 0, .092);
  } else if (pet.ornament === 'bubbles') {
    ball(head, accent, -.12, .768, -.12, .105, .101, .1);
    ball(head, accent, .118, .753, -.125, .066, .071, .06);
  } else {
    curve(head, accent, [[-.16, .719, -.12], [-.03, .855, -.165], [.13, .874, -.1],
      [.143, .793, .017], [.061, .784, .053]], .053);
  }
  return { head, eyes, cheeks, coat, accent, muzzle, jaw, mouth, tongue, smile };
}

function makeFruit() {
  const fruit = new THREE.Group();
  const left = ball(fruit, fruitPaint[0], -.091, .26, 0, .22, .254, .236);
  const right = ball(fruit, fruitPaint[0], .091, .26, 0, .22, .254, .236);
  left.rotation.z = -.14;
  right.rotation.z = .14;
  ball(fruit, stem, .008, .532, 0, .031, .1, .035).rotation.z = -.18;
  ball(fruit, leaf, .126, .56, -.014, .145, .037, .074).rotation.z = .36;
  return { fruit, left, right };
}

function scatterGarden(parent) {
  const clusters = [
    [-6.3, -4.8, 1.22], [5.85, -5.47, .95], [-6.14, 2.48, .84],
    [6.12, 3.25, 1.12], [-4.64, 6.06, .93], [4.7, 5.94, .77],
  ];
  for (const [x, z, size] of clusters) {
    ball(parent, bark, x, groundY + .1 * size, z, .54 * size, .24 * size, .36 * size);
    ball(parent, lightLeaf, x + .19, groundY + .22 * size, z + .14, .36 * size, .32 * size, .3 * size);
    ball(parent, railPaint, x - .21, groundY + .17 * size, z - .12, .34 * size, .28 * size, .27 * size);
    blossom(parent, x > 0 ? flower : peach, x + .16, groundY + .52 * size, z + .1, .10 * size);
  }
  for (let index = 0; index < 19; index += 1) {
    const theta = index * 2.399963;
    const x = Math.cos(theta) * (6.05 + (index % 4) * .28);
    const z = Math.sin(theta) * (6.05 + (index % 3) * .33);
    if (Math.max(Math.abs(x), Math.abs(z)) < 5.63) continue;
    if (index % 4 === 0) {
      blossom(parent, flower, x, groundY + .064, z, .085);
    } else {
      ball(parent, index % 2 ? lightLeaf : bark, x, groundY + .012, z, .092, .035, .06)
        .rotation.y = theta;
    }
  }
}

function shadowMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  const radial = context.createRadialGradient(32, 32, 5, 32, 32, 31);
  radial.addColorStop(0, 'rgba(43, 73, 47, .46)');
  radial.addColorStop(.52, 'rgba(43, 73, 47, .31)');
  radial.addColorStop(1, 'rgba(43, 73, 47, 0)');
  context.fillStyle = radial;
  context.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false,
  });
}

const matrix = new THREE.Matrix4();
const rotation = new THREE.Quaternion();
const point = new THREE.Vector3();
const scale = new THREE.Vector3();
function stamp(mesh, index, x, y, z, sx, sy, sz) {
  matrix.compose(point.set(x, y, z), rotation, scale.set(sx, sy, sz));
  mesh.setMatrixAt(index, matrix);
}

const mix = THREE.MathUtils.lerp;
const turnAngle = ({ x, z }) => Math.atan2(x, z);

function roundedPoint(start, corner, end, progress) {
  return mix(mix(start, corner, progress), mix(corner, end, progress), progress);
}

function neighborOffset(offset, size) {
  if (size && Math.abs(offset) > size / 2) return offset - Math.sign(offset) * size;
  return offset;
}

function wrapPosition(value, size) {
  if (value < -.5) return value + size;
  if (value >= size - .5) return value - size;
  return value;
}

function boardPosition(value, width) {
  if (!width) return value;
  const edge = width * .5;
  if (value < -edge) return value + width;
  if (value >= edge) return value - width;
  return value;
}

// Following each arc from midpoint to midpoint gives neighboring moves the
// same endpoint and tangent, even when the direction changes at a cell.
export function sampleTrail(behind, corner, ahead, progress, wrapSize, sample) {
  const startX = neighborOffset(behind.x - corner.x, wrapSize) * .5;
  const startZ = neighborOffset(behind.z - corner.z, wrapSize) * .5;
  const endX = neighborOffset(ahead.x - corner.x, wrapSize) * .5;
  const endZ = neighborOffset(ahead.z - corner.z, wrapSize) * .5;
  const x = corner.x + roundedPoint(startX, 0, endX, progress);
  const z = corner.z + roundedPoint(startZ, 0, endZ, progress);
  sample.x = wrapSize ? wrapPosition(x, wrapSize) : x;
  sample.z = wrapSize ? wrapPosition(z, wrapSize) : z;
  sample.dx = mix(-startX, endX, progress);
  sample.dz = mix(-startZ, endZ, progress);
}

function poseFace(model, biteAge, blink) {
  const open = THREE.MathUtils.smoothstep(biteAge, -125, 0) *
    (1 - THREE.MathUtils.smoothstep(biteAge, 20, 112));
  const chew = THREE.MathUtils.smoothstep(biteAge, 45, 103) *
    (1 - THREE.MathUtils.smoothstep(biteAge, 120, 420));
  const pulse = chew ? chew * (.71 + .29 * Math.cos((biteAge - 110) / 30)) : 0;

  model.smile.visible = open < .13;
  model.mouth.visible = open >= .13;
  model.tongue.visible = open > .48;
  model.jaw.position.y = .195 - open * .098 + pulse * .023;
  model.mouth.position.y = .249 - open * .042;
  model.mouth.scale.y = .014 + open * .102;
  model.tongue.position.y = .2 - open * .063;
  model.muzzle.scale.x = .335 + pulse * .041;
  for (const eye of model.eyes) eye.scale.y = blink * (1 + open * .13 - chew * .57);
  for (const [index, blush] of model.cheeks.entries()) {
    blush.position.x = (index ? 1 : -1) * (.289 + pulse * .041);
    blush.scale.set(.074 + pulse * .034, .05 + pulse * .027, .032 + pulse * .027);
  }
  return open;
}

export function garden(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e6eddb');
  const ambient = new THREE.HemisphereLight('#fff9e6', '#95ad8d', 2.05);
  const sun = new THREE.DirectionalLight('#fff2d9', 2.1);
  sun.position.set(-5, 10, 5);
  scene.add(ambient, sun);
  const camera = new THREE.OrthographicCamera(0, 0, 0, 0, .1, 70);
  camera.position.set(0, 15, 9.8);
  camera.lookAt(0, -.1, .12);
  const board = new THREE.Mesh(boardGeometry, matte('#84a66e'));
  board.position.y = -.46;
  scene.add(board);
  const shadows = shadowMaterial();
  const trayShadow = new THREE.Mesh(plane, shadows);
  trayShadow.position.set(.29, groundY, .33);
  trayShadow.scale.set(15.5, 1, 15);
  scene.add(trayShadow);
  scatterGarden(scene);
  const tiles = new THREE.Group();
  const rocks = new THREE.Group();
  const rails = new THREE.Group();
  const { fruit, left, right } = makeFruit();
  const meal = makeFruit();
  const fruitShadow = new THREE.Mesh(plane, shadows);
  scene.add(tiles, rocks, rails, fruit, meal.fruit, fruitShadow);
  let tileGeometry;
  let face;
  let head;
  let body;
  let spots;
  let bodyShadows;
  let cell = 1;
  let center = 0;
  let boardLevel;
  let fruitKey;
  let fruitTime = 0;
  const capacity = levels.hard.size ** 2;
  const samples = 10;
  const positions = Array.from({ length: capacity }, () => ({ x: 0, z: 0, dx: 0, dz: 0 }));

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    const halfHeight = Math.max(5.35, 5.67 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
  }

  function setup(game, pet) {
    cell = 10 / game.size;
    center = (game.size - 1) / 2;
    if (boardLevel !== game.level) {
      boardLevel = game.level;
      for (const grid of tiles.children) grid.dispose();
      tiles.clear();
      rails.clear();
      tileGeometry?.dispose();
      tileGeometry = new RoundedBoxGeometry(cell - .031, .145, cell - .031, 2, .071);
      const grid = new THREE.InstancedMesh(tileGeometry, tileMaterial, game.size ** 2);
      for (let z = 0; z < game.size; z += 1) {
        for (let x = 0; x < game.size; x += 1) {
          const edge = x === 0 || x === game.size - 1 || z === 0 || z === game.size - 1;
          const index = z * game.size + x;
          const palette = game.level === 'easy' && edge ? riverPaint : tilePaint;
          grid.setColorAt(index, palette[(x + z * 2) % palette.length]);
          stamp(grid, index, (x - center) * cell, -.075, (z - center) * cell, 1, 1, 1);
        }
      }
      tiles.add(grid);
      if (game.level !== 'easy') {
        for (let side = 0; side < 4; side += 1) {
          const rail = new THREE.Mesh(railGeometry, railPaint);
          const sign = side < 2 ? -1 : 1;
          if (side % 2 === 0) rail.position.z = sign * 5.14;
          else {
            rail.position.x = sign * 5.14;
            rail.rotation.y = Math.PI / 2;
          }
          rails.add(rail);
        }
      }
    }
    rocks.clear();
    for (const [index, rock] of game.rocks.entries()) {
      const x = (rock.x - center) * cell;
      const z = (rock.z - center) * cell;
      ball(rocks, rockPaint[index % 2], x, .13, z, cell * .37, .25, cell * .32)
        .rotation.y = index * 1.7;
      ball(rocks, rockPaint[(index + 1) % 2], x + .16 * cell, .073, z + .15 * cell,
        cell * .22, .126, cell * .19);
    }

    if (head) {
      scene.remove(head, body, spots, bodyShadows);
      const geometry = new Set();
      const materials = new Set([body.material, spots.material]);
      head.traverse(object => {
        if (!object.isMesh) return;
        if (object.geometry !== sphere && object.geometry !== leafGeometry) geometry.add(object.geometry);
      });
      geometry.forEach(item => item.dispose());
      materials.forEach(item => item.dispose());
      [body, spots, bodyShadows].forEach(item => item.dispose());
    }
    face = snakeHead(pet);
    ({ head } = face);
    head.scale.setScalar(cell);
    body = new THREE.InstancedMesh(bodySphere, face.coat, capacity * samples);
    spots = new THREE.InstancedMesh(leafGeometry, face.accent, capacity);
    bodyShadows = new THREE.InstancedMesh(plane, shadows, capacity);
    for (const mesh of [body, spots, bodyShadows]) mesh.frustumCulled = false;
    scene.add(bodyShadows, body, spots, head);
    fruitKey = undefined;
  }

  function draw(game, previous, tailTrail, fraction, now, { animate, preview, biteAge }) {
    const { snake } = game;
    const length = snake.length;
    const wrapSize = levels[game.level].wrap ? game.size : 0;
    const worldWrap = wrapSize * cell;
    for (let index = 0; index < length; index += 1) {
      const current = previous.snake[index];
      const corner = current ?? previous.snake.at(-1);
      const behind = previous.snake[index + 1] ?? tailTrail;
      const position = positions[index];
      // The new tail stays on the existing trail until its first movement.
      sampleTrail(behind, corner, snake[index], current ? fraction : 0, wrapSize, position);
      position.x = (position.x - center) * cell;
      position.z = (position.z - center) * cell;
    }

    const idle = animate ? Math.sin(now / 325) * .023 : 0;
    const nose = positions[0];
    const heading = preview ? .73 : turnAngle(
      nose.dx || nose.dz ? { x: nose.dx, z: nose.dz } : game.direction,
    );
    const blink = animate && now % 4300 < 150 ? .23 + Math.abs(now % 4300 - 75) / 97 : 1;
    const open = poseFace(face, biteAge, blink);
    head.position.set(nose.x, (idle + open * .036) * cell, nose.z);
    head.rotation.y = heading;
    head.rotation.x = open * -.17;

    let pieces = 0;
    let dots = 0;
    for (let index = 0; index < length; index += 1) {
      const { x, z } = positions[index];
      if (index === 0) {
        stamp(bodyShadows, index, x + cell * .05, .008, z + cell * .08, cell * 1.31, 1, cell * 1.16);
        continue;
      }

      const ahead = positions[index - 1];
      const behind = index + 1 < length ? positions[index + 1] : positions[index];
      const reach = index === 1 ? .73 : .5;
      const startX = x + neighborOffset(ahead.x - x, worldWrap) * reach;
      const startZ = z + neighborOffset(ahead.z - z, worldWrap) * reach;
      const endX = x + neighborOffset(behind.x - x, worldWrap) * .5;
      const endZ = z + neighborOffset(behind.z - z, worldWrap) * .5;
      const taperAt = offset => 1 - Math.max(0, (index + offset - (length - 3)) / 2) * .48;
      const taper = taperAt(0);
      const startTaper = taperAt(-.5);
      const endTaper = index < length - 1 ? taperAt(.5) : taper;
      for (let step = 0; step < samples; step += 1) {
        const t = step / (samples - 1);
        const radius = .325 * mix(startTaper, endTaper, t) * cell;
        stamp(body, pieces++, boardPosition(roundedPoint(startX, x, endX, t), worldWrap),
          radius * .85, boardPosition(roundedPoint(startZ, z, endZ, t), worldWrap),
          radius, radius * .9, radius);
      }
      const middleX = boardPosition(roundedPoint(startX, x, endX, .5), worldWrap);
      const middleZ = boardPosition(roundedPoint(startZ, z, endZ, .5), worldWrap);
      stamp(bodyShadows, index, middleX + cell * .05, .008, middleZ + cell * .08,
        cell * 1.24, 1, cell * 1.11);
      if (index % 2 === 1) {
        stamp(spots, dots++, middleX, .559 * taper * cell, middleZ,
          .115 * taper * cell, .026 * cell, .14 * taper * cell);
      }
    }
    for (const [mesh, count] of [[body, pieces], [spots, dots], [bodyShadows, length]]) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }

    const eating = game.score > previous.score && previous.food;
    const swallow = eating ? THREE.MathUtils.smoothstep(fraction, .62, .98) : 1;
    meal.fruit.visible = Boolean(eating) && swallow < 1;
    if (meal.fruit.visible) {
      const targetX = head.position.x + Math.sin(heading) * cell * .48;
      const targetZ = head.position.z + Math.cos(heading) * cell * .48;
      meal.left.material = meal.right.material = fruitPaint[previous.score % fruitPaint.length];
      meal.fruit.scale.setScalar(cell * (1 - swallow * .94));
      const foodX = (previous.food.x - center) * cell;
      const foodZ = (previous.food.z - center) * cell;
      meal.fruit.position.set(
        boardPosition(foodX + neighborOffset(targetX - foodX, worldWrap) * swallow, worldWrap),
        mix(.07 * cell, head.position.y + .09 * cell, swallow),
        boardPosition(foodZ + neighborOffset(targetZ - foodZ, worldWrap) * swallow, worldWrap),
      );
    }
    fruit.visible = fruitShadow.visible = Boolean(game.food) && swallow >= .72;
    if (fruit.visible) {
      const key = game.food.z * game.size + game.food.x;
      if (key !== fruitKey) {
        fruitKey = key;
        fruitTime = now;
        left.material = right.material = fruitPaint[game.score % fruitPaint.length];
      }
      const x = (game.food.x - center) * cell;
      const z = (game.food.z - center) * cell;
      const age = Math.min(1, Math.max(0, (now - fruitTime) / 200));
      const bob = animate ? .07 + Math.sin(now / 260) * .042 : .05;
      fruit.position.set(x, cell * (bob + Math.sin(age * Math.PI) * .18), z);
      fruit.scale.setScalar(cell * (animate ? mix(.78, 1, age) : 1));
      fruit.rotation.y = animate ? Math.sin(now / 470) * .23 : 0;
      fruitShadow.position.set(x + .05, .009, z + .06);
      fruitShadow.scale.set(cell * 1.34, 1, cell * 1.23);
    }
    renderer.render(scene, camera);
  }

  return { resize, setup, draw };
}
