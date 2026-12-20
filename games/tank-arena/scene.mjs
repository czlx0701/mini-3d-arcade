import { THREE, addShadow, box, effectPaint, makeBullet, makeTank, makeWall, part, paint, poseTank } from './models.mjs';
import { cellCenter, cellSize } from './rules.mjs';

const basePaint = paint('#445a3e');
const groundPaint = paint('#ffffff');
const darkBorder = paint('#6d8156');
const lightBorder = paint('#a2b078');
const spawnPlayer = paint('#c4e0aa');
const spawnEnemy = paint('#e9b88e');
const tileColors = {
  light: ['#9ca775', '#a4ad7b', '#99a271', '#a8b181', '#9ea97b'].map(color => new THREE.Color(color)),
  dark: ['#53684d', '#586e50', '#4e6449', '#5e7254', '#556a50'].map(color => new THREE.Color(color)),
};
const tileGeometry = new THREE.BoxGeometry(cellSize - .036, .085, cellSize - .036);
const markerGeometry = new THREE.RingGeometry(.47, .52, 4).rotateX(-Math.PI / 2).rotateY(Math.PI / 4);
const particleGeometry = new THREE.BoxGeometry(1, 1, 1);
const sparkGeometry = new THREE.IcosahedronGeometry(1, 0);
const rippleGeometry = new THREE.RingGeometry(.8, 1, 30).rotateX(-Math.PI / 2);

function makeStage(world, width, depth, palette = basePaint) {
  box(world, palette, 0, -.245, 0, width + .48, .44, depth + .48, .21);
  for (const side of [-1, 1]) {
    box(world, darkBorder, side * (width / 2 + .07), .006, 0, .18, .17, depth + .27, .06);
    box(world, darkBorder, 0, .007, side * (depth / 2 + .07), width + .13, .17, .18, .06);
    for (const end of [-1, 1]) {
      box(world, lightBorder, side * (width / 2 - .23), .013, end * (depth / 2 - .23), .45, .12, .45, .055);
    }
  }
}

function ground(world, map) {
  makeStage(world, map.width, map.depth);
  const tiles = new THREE.InstancedMesh(tileGeometry, groundPaint, map.cols * map.rows);
  const matrix = new THREE.Matrix4();
  const variations = [];
  for (let i = 0; i < tiles.count; i += 1) {
    const { x, z } = cellCenter(map, i);
    tiles.setMatrixAt(i, matrix.makeTranslation(x, -.044, z));
    variations.push(Math.floor(Math.random() * tileColors.light.length));
  }
  world.add(tiles);
  for (const [index, material] of [[map.spawn, spawnPlayer], ...map.enemySpawns.map(index => [index, spawnEnemy])]) {
    const { x, z } = cellCenter(map, index);
    part(world, markerGeometry, material, x, .018, z);
  }
  return { tiles, variations };
}

function particles(world) {
  const items = [];
  return {
    burst(x, y, z, type, large = false) {
      const palette = effectPaint[type];
      const count = large ? 19 : 9;
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = .65 + Math.random() * (large ? 3.8 : 2.5);
        const size = (large ? .09 : .045) + Math.random() * .095;
        const chunk = part(world, i % 3 ? particleGeometry : sparkGeometry, palette[i % palette.length], x, y, z);
        chunk.scale.set(size, size * .83, size * (i % 3 ? 1.08 : 2.25));
        chunk.rotation.set(angle, angle * .5, angle * 2);
        items.push({ mesh: chunk, x: Math.sin(angle) * speed, y: .65 + Math.random() * 2.5, z: Math.cos(angle) * speed, life: .23 + Math.random() * .45 });
      }
      const wave = part(world, rippleGeometry, palette[0], x, .047, z);
      wave.scale.setScalar(.16);
      items.push({ mesh: wave, life: large ? .38 : .23, ring: true });
    },
    flash(x, z, type) {
      const spark = part(world, sparkGeometry, effectPaint[type][0], x, .765, z);
      spark.scale.setScalar(.19);
      items.push({ mesh: spark, x: 0, y: 0, z: 0, life: .075 });
    },
    tick(dt) {
      for (let i = items.length - 1; i >= 0; i -= 1) {
        const item = items[i];
        item.life -= dt;
        if (item.life <= 0) {
          item.mesh.removeFromParent();
          items.splice(i, 1);
          continue;
        }
        if (item.ring) {
          item.mesh.scale.addScalar(dt * 3.4);
          continue;
        }
        item.y -= 7.6 * dt;
        item.mesh.position.x += item.x * dt;
        item.mesh.position.y = Math.max(.045, item.mesh.position.y + item.y * dt);
        item.mesh.position.z += item.z * dt;
        item.mesh.rotation.x += 6 * dt;
        item.mesh.rotation.z += 4 * dt;
        if (item.life < .13) item.mesh.scale.multiplyScalar(Math.exp(-dt * 10));
      }
    },
    clear() {
      for (const item of items) item.mesh.removeFromParent();
      items.length = 0;
    },
  };
}

export function createStage(canvas, preview = false) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.36;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff4d4', '#788272', 2.3));
  const sun = new THREE.DirectionalLight('#fff1ce', 2.55);
  sun.position.set(-5, 10, 5);
  const fill = new THREE.DirectionalLight('#d7fbef', .58);
  fill.position.set(7, 5, -6);
  scene.add(sun, fill);
  const world = new THREE.Group();
  scene.add(world);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 120);
  camera.position.set(preview ? 5.6 : 0, 24, preview ? 24 : 19);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  let dimensions = preview ? [9.7, 6.5, 2.4] : [25, 18, 1.1];
  let lastWidth = 0;
  let lastHeight = 0;
  let theme = 'dark';
  let tiles;
  const fx = particles(world);

  function colorTiles() {
    if (!tiles) return;
    const palette = tileColors[theme];
    for (let i = 0; i < tiles.variations.length; i += 1) tiles.tiles.setColorAt(i, palette[tiles.variations[i]]);
    tiles.tiles.instanceColor.needsUpdate = true;
  }

  function render() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    if (width !== lastWidth || height !== lastHeight) {
      renderer.setSize(width, height, false);
      const [boardWidth, boardDepth, top] = dimensions;
      const corners = [-1, 1].flatMap(x => [-1, 1].flatMap(z => [0, top].map(y => (
        new THREE.Vector3(x * boardWidth / 2, y, z * boardDepth / 2).applyMatrix4(camera.matrixWorldInverse)
      ))));
      const minY = Math.min(...corners.map(point => point.y));
      const maxY = Math.max(...corners.map(point => point.y));
      const maxX = Math.max(...corners.map(point => Math.abs(point.x)));
      const aspect = width / height;
      const halfHeight = Math.max((maxY - minY) / 2, maxX / aspect) * (preview ? 1.14 : 1.075);
      const centerY = (minY + maxY) / 2 - (preview ? .39 : 0);
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.top = centerY + halfHeight;
      camera.bottom = centerY - halfHeight;
      camera.updateProjectionMatrix();
      lastWidth = width;
      lastHeight = height;
    }
    renderer.render(scene, camera);
  }

  return {
    world, fx, render,
    setTheme(nextTheme) {
      theme = nextTheme;
      colorTiles();
    },
    placeMap(map) {
      fx.clear();
      for (const child of world.children) {
        if (child.isInstancedMesh) child.dispose();
      }
      world.clear();
      dimensions = [map.width + .48, map.depth + .48, 1.1];
      lastWidth = 0;
      tiles = ground(world, map);
      colorTiles();
      for (const [index, wall] of map.walls) {
        wall.model = makeWall(wall.barrier, index);
        wall.model.root.position.set(wall.x, 0, wall.z);
        world.add(wall.model.root);
      }
    },
  };
}

export function makeShowcase(stage) {
  const { world, fx } = stage;
  makeStage(world, 9.1, 6);
  box(world, paint('#9da574'), 0, -.046, 0, 9.08, .09, 5.97, .13);
  const linePaint = paint('#c6cca2');
  for (const side of [-1, 1]) {
    box(world, linePaint, 0, .01, side * 2.52, 7.9, .017, .024, .008);
    box(world, linePaint, side * 3.95, .01, 0, .024, .017, 5.04, .008);
  }
  for (const x of [-2.65, 2.65]) {
    addShadow(world, x, .09, 1.58, 1.35);
    box(world, paint('#6d855d'), x, .063, .13, 2.85, .13, 2.65, .28);
    box(world, paint('#a9b58a'), x, .137, .13, 2.7, .073, 2.5, .23);
  }
  const left = makeTank(true);
  const right = makeTank(false);
  left.root.scale.setScalar(1.77);
  right.root.scale.setScalar(1.77);
  world.add(left.root, right.root);
  const brick = makeWall(false, 1);
  brick.root.position.set(-.72, 0, -1.95);
  brick.root.rotation.y = -.12;
  brick.root.scale.setScalar(.85);
  const barrier = makeWall(true, 1);
  barrier.root.position.set(.74, 0, -1.95);
  barrier.root.scale.setScalar(.85);
  world.add(brick.root, barrier.root);
  const playerPose = { x: -2.65, z: .11, heading: .74, aim: .92, invulnerable: 0 };
  const enemyPose = { x: 2.65, z: .11, heading: -.67, aim: -.93, invulnerable: 0 };
  const aim = Math.atan2(brick.root.position.x - playerPose.x, brick.root.position.z - playerPose.z);
  const shell = makeBullet(true);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let clock = 0;
  let shot = -1;
  let flight = false;
  return {
    shoot() {
      shot = 0;
      flight = false;
      brick.cap.visible = true;
      shell.removeFromParent();
    },
    tick(dt) {
      clock += dt;
      const wiggle = reduceMotion.matches ? 0 : Math.sin(clock * 1.25);
      playerPose.aim = .92 + wiggle * .1;
      enemyPose.aim = -.93 - wiggle * .11;
      if (shot >= 0) {
        shot += dt;
        const bend = Math.min(1, shot / .28, Math.max(0, (1.2 - shot) / .25));
        playerPose.aim += Math.atan2(Math.sin(aim - playerPose.aim), Math.cos(aim - playerPose.aim)) * bend;
        if (shot >= .28 && !flight) {
          flight = true;
          left.recoil = 1;
          world.add(shell);
          shell.rotation.y = aim;
          fx.flash(playerPose.x + Math.sin(aim) * 1.72, playerPose.z + Math.cos(aim) * 1.72, 'player');
        }
        if (flight && shot < .55) {
          const distance = 1.62 + (shot - .28) * 4.2;
          shell.position.set(playerPose.x + Math.sin(aim) * distance, 1.34, playerPose.z + Math.cos(aim) * distance);
        } else if (shell.parent) {
          shell.removeFromParent();
          brick.cap.visible = false;
          fx.burst(brick.root.position.x, .6, brick.root.position.z, 'brick', true);
        }
        if (shot > 1.5) shot = -1;
      }
      poseTank(left, playerPose, dt, reduceMotion.matches ? 0 : dt * .38, 0);
      poseTank(right, enemyPose, dt, reduceMotion.matches ? 0 : dt * .24, 0);
      fx.tick(dt);
      stage.render();
    },
  };
}

export { disposeTank, disposeWall, makeBullet, makeTank, poseTank } from './models.mjs';
