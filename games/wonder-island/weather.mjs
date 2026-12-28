import * as T from '../candy-tail-3d/vendor/three.module.min.js';
import { group, ball, bake, PI, tau, sin, cos } from './toys.mjs';
import { edgeX, edgeZ, river } from './island.mjs';
import { islands } from './archipelago.mjs';

// A thin dusting leaves the river, beaches, garden paths and toys exposed.
function blanket(parent) {
  const land = group(parent);
  const white = new T.MeshStandardMaterial({ color: 0xe6f7ff });
  for (const side of [-1, 1]) {
    const shape = new T.Shape();
    shape.moveTo(side * (edgeX - 0.28), edgeZ - 0.28);
    shape.lineTo(side * (edgeX - 0.28), 0.28 - edgeZ);
    for (let i = 0; i <= 144; i++) {
      const z = (edgeZ - 0.28) * (1 - i / 72);
      shape.lineTo(river(z) + side * 1.32, -z);
    }
    const sheet = new T.Mesh(new T.ShapeGeometry(shape), white);
    sheet.rotation.x = -PI / 2;
    sheet.position.y = 0.019;
    land.add(sheet);
  }
  for (const [, , x, z] of islands) {
    const sheet = new T.Mesh(new T.CircleGeometry(6.08, 24), white);
    sheet.rotation.x = -PI / 2;
    sheet.scale.y = 0.81;
    sheet.position.set(x, 0.022, z);
    land.add(sheet);
  }
  const mesh = bake(land);
  mesh.castShadow = false;
  mesh.material = new T.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  mesh.renderOrder = -2;
  return mesh;
}

function rainbow(scene) {
  const arch = group(scene);
  [0xff6474, 0xff9c49, 0xffe758, 0x68e795, 0x66d3ff, 0xa284ff].forEach((color, index) => {
    arch.add(
      new T.Mesh(
        new T.TorusGeometry(2.1 - 0.116 * index, 0.066, 6, 48, PI),
        new T.MeshBasicMaterial({ color }),
      ),
    );
  });
  const mesh = bake(arch);
  mesh.material = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  mesh.castShadow = false;
  arch.visible = false;
  return { arch, material: mesh.material };
}

// One draw call per particle family. No weather mesh should intercept a tap.
function instances(parent, geometry, color, count, lit = false) {
  const Material = lit ? T.MeshStandardMaterial : T.MeshBasicMaterial;
  const m = new T.InstancedMesh(
    geometry,
    new Material({ color, transparent: true, depthWrite: false }),
    count,
  );
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.frustumCulled = false;
  m.count = 0;
  parent.add(m);
  return m;
}
const pose = new T.Object3D();
function place(mesh, x, y, z, w, h = w, d = w, heading = 0, roll = 0) {
  pose.position.set(x, y, z);
  pose.scale.set(w, h, d);
  pose.rotation.set(0, heading, roll);
  pose.updateMatrix();
  mesh.setMatrixAt(mesh.count++, pose.matrix);
  mesh.instanceMatrix.needsUpdate = true;
}

export function weather(scene) {
  const root = group(scene),
    wet = group(root),
    cold = group(root);
  const { arch, material } = rainbow(root);
  const cover = blanket(cold);
  const sphere = new T.SphereGeometry(1, 7, 4);
  const drops = instances(root, sphere, 0xc2f2ff, 300);
  const pools = instances(wet, sphere, 0x74dcfc, 128, true);
  const rings = instances(wet, new T.TorusGeometry(1, 0.044, 4, 20).rotateX(-PI / 2), 0xf0ffff, 128);
  const splash = instances(wet, sphere, 0xa5f4ff, 48);
  const pad = new T.Group();
  ball(pad, 0xffffff, 0, 0, 0.04, 0.1, 0.009, 0.083);
  for (const s of [-1, 0, 1])
    ball(pad, 0xffffff, 0.078 * s, 0, -0.074 + 0.031 * Math.abs(s), 0.035, 0.009, 0.04);
  const paws = instances(cold, bake(pad).geometry, 0x70a7cf, 56);
  root.traverse((m) => {
    if (m.isMesh) m.raycast = () => {};
  });
  root.visible = false;
  const prints = [],
    splashes = [],
    last = new Map();
  const direction = new T.Vector3();
  let previous,
    started = 0,
    bowEnd = 0,
    camera;
  // Stable world-space positions prevent the showers from sliding as the camera moves.
  const particles = Array.from({ length: 300 }, (_, i) => ({
    x: ((i * 127) % 307) / 307,
    z: ((i * 83) % 311) / 311,
    phase: ((i * 53) % 313) / 313,
    size: 0.65 + 0.32 * sin(i * 14),
  }));
  const puddles = [
    { x: -7.36, z: 2.25 },
    { x: -12.5, z: 1.63 },
    { x: 7, z: 1.19 },
    { x: -4, z: 4.2 },
  ];
  for (let i = -6; i <= 6; i++)
    for (let j = -4; j <= 4; j++) {
      const x = i * 6.9 + 1.9 * sin(i * 5 + j),
        z = j * 6.4 + 1.8 * cos(j * 3 - i);
      if (Math.abs(x) > 2.7 && !(x > -15 && x < 10 && Math.abs(z) < 4)) puddles.push({ x, z });
    }
  return function tick({ mode, time, dt, x, z, night, eyes, animals, water, drag, play }) {
    const snow = mode === 'snow',
      rain = mode === 'rain';
    if (mode !== previous) {
      bowEnd = previous === 'rain' && mode === 'clear' ? time + 7 : 0;
      started = time;
      prints.length = splashes.length = 0;
      last.clear();
      previous = mode;
      drops.material.color.set(snow ? 0xffffff : 0xc2f2ff);
    }
    arch.visible = bowEnd > time;
    root.visible = rain || snow || arch.visible;
    if (!root.visible) return;
    wet.visible = rain;
    cold.visible = snow;
    drops.visible = snow || rain;
    const fade = Math.min(1, (time - started) * 1.3);
    if (arch.visible) {
      material.opacity = 0.83 * Math.min(fade, (bowEnd - time) * 0.75);
      if (eyes) {
        camera ??= scene.children.find((c) => c.isPerspectiveCamera);
        if (camera) {
          camera.getWorldDirection(direction);
          direction.y = 0;
          direction.normalize();
          arch.position.set(x + direction.x * 16, 1.3, z + direction.z * 16);
          arch.rotation.y = Math.atan2(direction.x, direction.z);
          arch.scale.setScalar(3.2);
        }
      } else {
        arch.position.set(x, 0.32, z - 2);
        arch.rotation.y = 0;
        arch.scale.setScalar(1);
      }
      return;
    }
    drops.count = pools.count = rings.count = splash.count = paws.count = 0;
    drops.material.opacity = fade * (night ? 0.57 : snow ? 0.86 : 0.72);
    cover.material.opacity = fade * 0.9;
    pools.material.opacity = 0.74 * fade;
    rings.material.opacity = 0.82 * fade;
    splash.material.opacity = 0.94;
    paws.material.opacity = 0.83;
    const span = eyes ? 23 : 17;
    const wrap = (n) => span * (n - Math.floor(n) - 0.5);
    for (const p of particles) {
      const h = 7 * ((p.phase + time * (snow ? 0.138 : 0.98)) % 1);
      const dx = wrap(p.x + (snow ? 0.39 * sin(time + 14 * p.phase) : h * 0.125) / span - x / span);
      const dz = wrap(p.z - z / span);
      if (eyes && dx * dx + dz * dz < 1.24) continue;
      const width = p.size * (snow ? 0.052 : 0.018);
      place(
        drops,
        x + dx,
        6.85 - h,
        z + dz,
        width,
        snow ? width : 0.176 * p.size,
        width,
        0,
        snow ? 0 : 0.125,
      );
    }

    if (rain)
      for (const p of puddles) {
        if (Math.abs(x - p.x) > 18 || Math.abs(z - p.z) > 19 || water(p)) continue;
        const t = (time * 0.92 + Math.abs(p.x)) % 1;
        place(pools, p.x, 0.013, p.z, 1.06 * fade, 0.014, 0.69 * fade);
        place(rings, p.x + 0.25 * sin(p.z), 0.037, p.z + 0.146 * cos(p.x), 0.44 * t, 0.3, 0.44 * t);
      }
    for (const pet of animals) {
      const prev = last.get(pet);
      const dx = pet.x - (prev?.x ?? pet.x),
        dz = pet.z - (prev?.z ?? pet.z);
      const step = Math.hypot(dx, dz);
      const skip = pet.owner != null || pet.sleep || drag?.item === pet || water(pet);
      if (prev && !skip && step < 0.43) continue;
      last.set(pet, { x: pet.x, z: pet.z, side: -(prev?.side ?? 1) });
      if (!prev || skip || step > 1.4 || Math.hypot(pet.x - x, pet.z - z) > 18) continue;
      if (snow) {
        if (prints.length === 56) prints.shift();
        prints.push({
          x: prev.x + (0.136 * prev.side * dz) / step,
          z: prev.z - (0.136 * prev.side * dx) / step,
          a: Math.atan2(-dx, -dz),
          end: time + 7,
        });
      } else if (puddles.some((p) => ((p.x - pet.x) / 1.08) ** 2 + ((p.z - pet.z) / 0.73) ** 2 < 1)) {
        if (splashes.some((s) => s.pet === pet && s.end > time + 0.21)) continue;
        if (splashes.length === 8) splashes.shift();
        splashes.push({ x: pet.x, z: pet.z, pet, end: time + 0.52 });
        play('water');
      }
    }
    while (prints[0]?.end <= time) prints.shift();
    for (const p of prints) {
      const k = Math.min(1, p.end - time);
      place(paws, p.x, 0.034, p.z, k, 1, k, p.a);
    }
    while (splashes[0]?.end <= time) splashes.shift();
    for (const s of splashes) {
      const u = (s.end - time) / 0.52;
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6,
          r = 0.34 + (1 - u) * 0.56;
        place(
          splash,
          s.x + r * sin(a),
          0.16 + 0.52 * sin(PI * u),
          s.z + r * cos(a),
          0.066 * u,
          0.118 * u,
          0.066 * u,
        );
      }
    }
  };
}
