import assert from "node:assert/strict";
import test from "node:test";
import {
  biome,
  nearby,
  reefPatch,
  createVoyage,
} from "../games/regis/ocean.mjs";

test("WFC neighbours agree across negative and positive chunk seams", () => {
  const types = new Set();
  for (let j = -162; j <= 162; j++)
    for (let i = -162; i <= 162; i++) {
      const b = biome(i, j);
      types.add(b);
      for (const other of [biome(i + 1, j), biome(i, j + 1)]) {
        assert.ok(Math.abs(b - other) <= 1);
        if (b === 3) assert.equal(other, 2);
      }
    }
  assert.equal(types.size, 4);
  assert.equal(biome(0, 1), 3);
  assert.equal(biome(0, 0), 2);
});
test("ocean and reefs reproduce after eviction and at remote coordinates", () => {
  const at = (i) => [nearby(i, -i), reefPatch(i, -i), biome(i, -i)];
  const origin = at(0),
    distant = at(100000000);
  for (let i = 1; i <= 60; i++) at(400 * i);
  assert.deepEqual(at(0), origin);
  assert.deepEqual(at(100000000), distant);
});
test("boats and snorkelers travel beyond the resort and cannot enter land", () => {
  const { p, move } = createVoyage();
  for (let i = 0; i < 50000; i++) {
    move(0.4, 0.25 * Math.sin(i * 0.001));
    assert.ok(p.lands.length <= 121);
    for (const o of p.lands)
      assert.ok(Math.hypot(p.x - o.x, p.z - o.z) >= o.r + 2.49999);
  }
  assert.ok(p.x > 10000);
});

import {
  Vector3,
  Euler,
} from "../games/candy-tail-3d/vendor/three.module.min.js";
import { schoolGoal, schools } from "../games/regis/wildlife.js";
import { setOarPose } from "../games/regis/voyage.js";
import { readFileSync } from "node:fs";

test("both submerged oars push water astern and recover above water", () => {
  for (const side of [-1, 1])
    for (const speed of [-1, 1]) {
      function blade(t) {
        const rotation = new Euler();
        setOarPose(rotation, side, t * speed, speed);
        return new Vector3(1.23 * side, 0, 0)
          .applyEuler(rotation)
          .add(new Vector3(0, 0.62, 0));
      }
      assert.ok(blade(0).y < 0);
      assert.ok(blade(Math.PI).y > 0.4);
      assert.ok((blade(0.1).z - blade(-0.1).z) * speed > 0);
      assert.ok((blade(Math.PI + 0.1).z - blade(Math.PI - 0.1).z) * speed < 0);
    }
});
test("schools stay grouped without locking all fish to the same path", () => {
  for (const [key, count] of schools) {
    const p = new Vector3(),
      leader = new Vector3();
    for (let i = 0; i < count; i++) {
      schoolGoal(p, key, i, 0);
      for (let step = 1; step < 360; step++) {
        const last = p.clone();
        schoolGoal(p, key, i, step / 30);
        const d = p.distanceTo(last);
        assert.ok(p.y > 0 && p.y < 3.45 && d > 0 && d < 0.12, key);
        if (i && key !== "crab") {
          schoolGoal(leader, key, 0, step / 30);
          assert.ok(
            p.distanceTo(leader) > 0.01 && p.distanceTo(leader) < 6,
            key,
          );
        }
      }
    }
  }
});
test("marine models embed license, geometry and texture resources for offline play", () => {
  const names = [
    ...schools.map(([key]) => key),
    ...visitors,
    ...Object.keys(cruise),
    "palm",
    "ghost",
    "hermit",
    "tern",
    ...patrols.map(({ key }) => key).filter((key) => !oceanLife[key]),
    "bluecrab",
    "prawn",
    "branch",
    "elkhorn",
    "pipe",
    "thicket",
    "feather",
  ];
  for (const key of names) {
    const bytes = readFileSync(
      new URL("../games/regis/scans/" + key + ".glb", import.meta.url),
    );
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
    assert.match(gltf.asset.extras.license, /CC-BY-4.0/);
    assert.ok(gltf.meshes.length && gltf.buffers.every((b) => !b.uri));
    assert.ok(
      (gltf.images || []).every(
        (image) => !image.uri && gltf.bufferViews[image.bufferView],
      ),
    );
  }
});

test("Rapier 3D sweeps stop at reefs, clear overhead and follow recycled patches", async () => {
  const { createReefPhysics } = await import("../games/regis/reef-motion.js");
  const physics = await createReefPhysics();
  const start = new Vector3(-3, 1, 0),
    step = new Vector3(6, 0, 0);
  physics.rebuild([{ x: 0, z: 0, radius: 1, top: 2 }]);
  for (const [key] of schools) {
    const allowed = physics.sweep(start, step, key);
    assert.ok(allowed > 0 && allowed < 0.34, key);
    const stop = start.clone().addScaledVector(step, allowed);
    assert.equal(physics.blocked(stop, key), false);
    assert.equal(physics.sweep(new Vector3(-3, 2.85, 0), step, key), 1);
  }
  assert.ok(
    physics.sweep(start, step, "turtle") < physics.sweep(start, step, "clown"),
  );
  physics.rebuild([{ x: 0, z: 6, radius: 1, top: 2 }]);
  assert.equal(physics.sweep(start, step, "turtle"), 1);
});
test("crabs and striped prawns stay on the sand and avoid reef bases", async () => {
  const { seedBottom, walkBottom } =
    await import("../games/regis/crustaceans.js");
  const { Group } =
    await import("../games/candy-tail-3d/vendor/three.module.min.js");
  const keys = ["bluecrab", "rockcrab", "dungeness", "prawn"];
  const pool = keys.flatMap((key) =>
    Array.from({ length: 8 }, () => ({
      key,
      mesh: new Group(),
      phase: { value: 0 },
    })),
  );
  const rocks = [
    { x: 2.8, z: -3, radius: 1 },
    { x: -3, z: -6, radius: 1.25 },
  ];
  seedBottom(pool, rocks, 0, 0);
  for (const key of keys)
    assert.ok(
      pool.some(
        (a) =>
          a.key === key &&
          a.mesh.visible &&
          Math.abs(a.x) < 1.4 &&
          a.z < 0 &&
          a.z > -6,
      ),
      key,
    );
  for (const a of pool.filter((a) => a.mesh.visible)) {
    for (let t = 0; t < 15; t += 0.25) {
      walkBottom(a, t, { x: 0, y: 0 }, () => 0, 0, 0);
      const { x, y, z } = a.mesh.position;
      assert.ok(y > 0 && y < 0.3);
      for (const r of rocks)
        assert.ok(Math.hypot(x - r.x, z - r.z) > r.radius + 0.37);
    }
  }
});
test("crab feet hold their ground during stance and lift on alternating steps", async () => {
  const { attachLegs, walkBottom } =
    await import("../games/regis/crustaceans.js");
  const { Group, Matrix4, Vector3 } =
    await import("../games/candy-tail-3d/vendor/three.module.min.js");
  const mesh = new Group(),
    body = new Group();
  mesh.add(body);
  body.scale.setScalar(0.9);
  const key = "bluecrab",
    limbs = attachLegs(body, key);
  const animal = {
    mesh,
    key,
    x: 0,
    z: 0,
    seed: 0,
    phase: {},
    route: {
      x: 0,
      z: 0,
      run: 1,
      steps: 10,
      start: 0,
      turn: 0,
      heading: 0,
      yaw: 0,
      end: 4,
      next: 6,
    },
  };
  const bed = (x, z) => 0.06 * x + 0.08 * z;
  function sample(beat, leg) {
    walkBottom(animal, beat / (4.3 * 0.88), { x: 0, y: 0 }, bed, 0, 0);
    const m = new Matrix4();
    limbs.getMatrixAt(3 * leg + 2, m);
    return body.localToWorld(new Vector3(0, 0.5, 0).applyMatrix4(m));
  }
  for (let i = 0; i < 8; i++) {
    const beat = (i + (i >> 2)) % 2 ? 4.35 : 5.35;
    const a = sample(beat, i),
      x = mesh.position.x;
    const b = sample(beat + 0.4, i);
    assert.ok(Math.abs(mesh.position.x - x) > 0.01);
    assert.ok(a.distanceTo(b) < 0.00001);
    assert.ok(Math.abs(a.y - bed(a.x, a.z)) < 0.00001);
    const c = sample(beat + 1.15, i);
    assert.ok(c.y - bed(c.x, c.z) > 0.04);
  }
});
test("prawn contracts before peak backwards thrust and uncurls while coasting", async () => {
  const { prawnStroke } = await import("../games/regis/crustaceans.js");
  const snap = prawnStroke(0.18),
    glide = prawnStroke(0.34),
    recovery = prawnStroke(0.62);
  assert.ok(snap.curl === 1 && snap.push < glide.push);
  assert.ok(glide.curl < snap.curl && glide.push === 1);
  assert.ok(recovery.curl === 0 && recovery.push > 0);
  assert.deepEqual(prawnStroke(1), prawnStroke(0));
});

test("reef foragers reach different targets, pause, then leave without jumping", async () => {
  const { walkBottom } = await import("../games/regis/crustaceans.js");
  const { Group } =
    await import("../games/candy-tail-3d/vendor/three.module.min.js");
  for (const key of ["rockcrab", "prawn"]) {
    const a = {
      mesh: new Group(),
      key,
      seed: 0,
      x: 0,
      z: 0,
      phase: {},
      crowns: [{ x: 1, z: 1, radius: 0.38 }],
    };
    const at = (t) => {
      walkBottom(a, t / 0.88, { x: 0, y: 0 }, () => 0, 0, 0);
      return a.mesh.position.clone();
    };
    at(0);
    const goals = [];
    for (let i = 0; i < 9; i++) {
      const r = a.route;
      const end = at(r.end);
      assert.ok(Math.hypot(end.x - r.tx, end.z - r.tz) < 1e-6);
      assert.ok(end.distanceTo(at(r.next - 0.05)) < 1e-6);
      assert.ok(end.distanceTo(at(r.next + 0.001)) < 1e-5);
      goals.push(end);
    }
    assert.ok(goals.some((v) => v.distanceTo(goals[0]) > 1));
    assert.ok(
      goals.some((v) => Math.abs(v.x * goals[0].z - v.z * goals[0].x) > 0.1),
    );
  }
});

test("saved WFC chunks survive module reload and a missing local store", async () => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const store = new Map();
  try {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (k) => store.get(k),
        setItem: (k, v) => store.set(k, v),
      },
    });
    const a = await import("../games/regis/ocean.mjs?write");
    const before = a.nearby(0, 0);
    assert.equal(store.size, 1);
    let read = 0,
      write = 0;
    globalThis.localStorage.getItem = (k) => {
      read++;
      return store.get(k);
    };
    globalThis.localStorage.setItem = () => {
      write++;
    };
    const b = await import("../games/regis/ocean.mjs?read");
    assert.deepEqual(b.nearby(0, 0), before);
    assert.equal(read, 1);
    assert.equal(write, 0);
    globalThis.localStorage.getItem = globalThis.localStorage.setItem = () => {
      throw Error("storage disabled");
    };
    const c = await import("../games/regis/ocean.mjs?disabled");
    assert.deepEqual(c.nearby(0, 0), before);
  } finally {
    if (prev) Object.defineProperty(globalThis, "localStorage", prev);
    else delete globalThis.localStorage;
  }
});

test("sculpted islands have distinct, repeatable, navigable shorelines", async () => {
  const { shoreMesh, sculpt } = await import("../games/regis/islet.js");
  const mesh = shoreMesh(),
    lands = nearby(0, 0).filter((l) => !l.home);
  const coords = mesh.geometry.attributes.position;
  sculpt(mesh, lands[0]);
  const orig = coords.array.slice();
  for (const l of lands.slice(1)) {
    sculpt(mesh, l);
    assert.notDeepEqual(coords.array, orig);
    assert.ok(l.r > 10 && Number.isFinite(mesh.geometry.boundingSphere.radius));
    for (let j = 0; j < coords.count; j++)
      if (coords.getY(j) > 0)
        assert.ok(Math.hypot(coords.getX(j), coords.getZ(j)) <= 1);
  }
  sculpt(mesh, lands[0]);
  assert.deepEqual(coords.array, orig);
});
test("a newly loaded coral invalidates a previously clear crab path", async () => {
  const { seedBottom } = await import("../games/regis/crustaceans.js");
  const crab = { key: "dungeness", mesh: {} };
  seedBottom([crab], [], 0, 0);
  crab.route = { x: 0, z: 0, tx: 2, tz: 0 };
  seedBottom([crab], [], 0, 0);
  assert.equal(crab.route.tx, 2);
  seedBottom([crab], [{ x: crab.x + 1.45, z: crab.z, radius: 0.3 }], 0, 0);
  assert.equal(crab.route, null);
});

test("reef culling restores the same coral and tint when the viewer turns back", async () => {
  const { reefBatches } = await import("../games/regis/reef-batches.js");
  const T = await import("../games/candy-tail-3d/vendor/three.module.min.js");
  const group = new T.Group(),
    camera = new T.PerspectiveCamera(68, 1, 0.1, 50);
  const batch = reefBatches(),
    mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial(),
      2,
    );
  group.add(mesh);
  for (const i of [0, 1]) {
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(4, 0, i ? 5 : -5));
    mesh.setColorAt(i, new T.Color(i ? 0xff0000 : 0x00ff00));
  }
  batch.rebuild([mesh]);
  group.position.x = -4;
  group.updateMatrixWorld();
  for (const yaw of [0, Math.PI, 0]) {
    camera.rotation.y = yaw;
    camera.updateMatrixWorld();
    batch.select(camera, group);
    assert.equal(mesh.count, 1);
    const color = new T.Color();
    mesh.getColorAt(0, color);
    assert.equal(color.getHex(), yaw ? 0xff0000 : 0x00ff00);
    const version = mesh.instanceMatrix.version;
    batch.select(camera, group);
    assert.equal(mesh.instanceMatrix.version, version);
  }
  group.position.x = 22;
  group.updateMatrixWorld();
  batch.select(camera, group);
  assert.equal(mesh.count, 0);
});

test("sand contact footprints fade, overlap without stacking, and clear on patch reuse", async () => {
  const { bedContacts } = await import("../games/regis/reef-batches.js");
  const ao = bedContacts(),
    { data, width } = ao.map.image;
  ao.clear();
  ao.stamp(0, 0, 1);
  const center = ((width + 1) * width) / 2;
  assert.ok(data[center] > data[center + 4] && data[center + 4] > 0);
  assert.equal(data[center + 10], 0);
  const before = data.slice();
  ao.stamp(0, 0, 1);
  assert.deepEqual(data, before);
  ao.clear();
  assert.ok(!data.some(Boolean));
});

test("moving and instanced PBR surfaces share one water path without a second fog pass", async () => {
  const { immerse, optics, surfaceFragment } =
    await import("../games/regis/submerged.js");
  const T = await import("../games/candy-tail-3d/vendor/three.module.min.js");
  const u = { clock: { value: 1.2 }, tide: { value: new T.Vector2() } };
  assert.ok(surfaceFragment.includes(optics));
  for (const kind of ["scales", "coral", "sand", "animal"]) {
    const mat = new T.MeshStandardMaterial();
    immerse(mat, u, kind);
    const shader = { ...T.ShaderLib.standard, uniforms: {} };
    mat.onBeforeCompile(shader);
    assert.equal(mat.fog, false);
    assert.equal(shader.uniforms.clock, u.clock);
    assert.equal(shader.uniforms.tide, u.tide);
    assert.ok(shader.fragmentShader.includes(optics));
    assert.match(shader.vertexShader, /instanceMatrix\*waterVertex/);
    assert.equal(
      shader.fragmentShader.includes("scaleAxis"),
      kind === "scales",
    );
  }
});

import {
  bayDepth,
  profileDepth,
  createSeabed,
  relief,
  transectYaw,
  shelfLength,
  transectLength,
} from "../games/regis/seabed.js";
import {
  visitors,
  createPatrols,
  patrols,
  patrolPose,
  createEncounters,
  crossingGoal,
} from "../games/regis/encounters.js";
test("Hanauma transect retains measured depth, rolling sand and exact return heights", () => {
  assert.equal(shelfLength, 85);
  assert.ok(Math.abs(transectLength - (14 * 85) / 3) < 1e-9);
  assert.deepEqual(
    [0, 3, 4, 10, 14].map((i) => Number(bayDepth((i * 85) / 3).toFixed(2))),
    [4, 6.54, 10.32, 31.51, 35.9],
  );
  const terrain = createSeabed(),
    floor = { position: new Vector3() };
  const sample = () =>
    Array.from({ length: 81 }, (_, i) =>
      terrain.height((i % 9) - 4.17, Math.floor(i / 9) - 4.71),
    );
  terrain.update(0, 0, floor);
  const start = sample();
  assert.ok(Math.max(...start) - Math.min(...start) > 1.25);
  assert.equal(
    terrain.height(0.25, 0.25),
    (terrain.height(0.5, 0) + terrain.height(0, 0.5)) / 2,
  );
  for (const [x, z] of [
    [8, -8],
    [1301, -400],
    [0, 0],
  ]) {
    terrain.update(x, z, floor);
    if (x < 10)
      sample().forEach((v, i) => assert.ok(Math.abs(v - start[i]) < 1e-10));
  }
  const journey = createVoyage();
  for (let i = 0; i <= transectLength; i++) {
    const { x, z } = journey.p;
    assert.ok(Math.abs(Math.hypot(x, z) - i) < 1e-7);
    assert.ok(Math.abs(3.45 - relief(x, z) - bayDepth(i)) < 1.8);
    assert.ok(bayDepth(i + 1) - bayDepth(i) < 0.19);
    if (i <= shelfLength) {
      assert.ok(3.45 - relief(x, z) < 8);
      assert.ok(bayDepth(i + 1) - bayDepth(i) < 0.06 || i === shelfLength);
    }
    journey.move(-Math.sin(transectYaw), -Math.cos(transectYaw));
  }
});
test("visitors cross deep water on fixed routes and leave a quiet interval", () => {
  const encounters = createEncounters(() => 0);
  const p = { x: -280, z: -20 },
    v = new Vector3();
  assert.equal(encounters.update(30, 0, { x: 0, z: 0 }), null);
  assert.equal(encounters.update(31, 0, { x: -85, z: -6 }), null);
  const visit = encounters.update(32, 0, p);
  assert.equal(visit.key, "manta");
  for (let t = 32; t < 62; t += 0.25) {
    crossingGoal(v, visit, t, p);
    assert.ok(v.y - relief(p.x + v.x, p.z + v.z) > 2);
  }
  assert.equal(encounters.update(62, 0, p), null);
  assert.equal(encounters.update(77, 0, p), null);
  assert.equal(encounters.update(78, 0, p).key, "whaleshark");
});

test("offshore schools and solitary shark patrol independently, with no shallow spawns", () => {
  const patrol = createPatrols(() => 0);
  const p = { x: -280, z: -20 },
    mesh = { position: new Vector3(), rotation: {}, scale: new Vector3() };
  patrol.update(60, 0, { x: -77, z: -34 });
  assert.ok(patrol.lanes.every((l) => !l.active));
  patrol.update(61, 0, p);
  for (const { spec, active } of patrol.lanes) {
    assert.ok(active, spec.key);
    for (let m = 0; m < spec.count; m++) {
      for (let t = 61; t < active.end; t += 0.3) {
        patrolPose(mesh, active, m, t, p);
        const a = mesh.position.clone();
        assert.ok(a.y < 3 && a.y > relief(p.x + a.x, p.z + a.z) + 1, spec.key);
        patrolPose(mesh, active, m, t + 0.01, p);
        if (spec.key === "moon") continue;
        const v = mesh.position.clone().sub(a).setY(0).normalize();
        assert.ok(
          v.dot(
            new Vector3(
              Math.cos(mesh.rotation.y),
              0,
              -Math.sin(mesh.rotation.y),
            ),
          ) > 0.99,
        );
      }
    }
  }
  patrol.reset();
  assert.ok(patrol.lanes.every((l) => !l.active));
});

import { createSwimMotion } from "../games/regis/swim-motion.js";
import { steerShoal } from "../games/regis/wildlife.js";
test("surface stick eases in, glides to a stop, and resets at different frame rates", () => {
  for (const fps of [30, 60, 120]) {
    const motion = createSwimMotion();
    let x = 0,
      z = 0;
    const journey = {
      move(dx, dz) {
        x += dx;
        z += dz;
      },
    };
    const advance = (n, input) => {
      for (let i = 0; i < n; i++) motion.advance(input, 1 / fps, journey);
    };
    advance(fps, { x: 0.5, z: 0 });
    assert.ok(x > 0.7 && x < 1 && z === 0);
    motion.reset();
    advance(5 * fps, { x: 0, z: -1 });
    assert.ok(-z > 14 && -z < 15);
    const end = z;
    advance(fps, null);
    assert.ok(end - z > 0.18 && end - z < 0.28);
    const rest = z;
    advance(fps, null);
    assert.equal(z, rest);
    advance(3, { x: 0, z: -1 });
    const atExit = z;
    motion.reset();
    advance(fps, null);
    assert.equal(z, atExit);
  }
});
test("neighbour separation is symmetric and a tapped fish may approach the swimmer", () => {
  const pair = [-0.15, 0.15].map((x) => ({
    previous: new Vector3(x, 2, -1),
    space: 0.4,
  }));
  const eye = new Vector3(0, 2, 0);
  const [a, b] = pair.map((f) => {
    const target = new Vector3();
    steerShoal(f, pair, eye, target, true);
    return target;
  });
  assert.ok(a.x < 0 && b.x > 0 && a.x === -b.x);
  assert.equal(a.z, 0);
  const target = new Vector3();
  steerShoal(pair[0], pair, eye, target, false);
  assert.ok(target.z < 0 && target.y < 0);
});
test("water uses an independent eye path without a fixed 19 m seabed cutoff", async () => {
  const { immerse } = await import("../games/regis/submerged.js");
  const T = await import("../games/candy-tail-3d/vendor/three.module.min.js");
  const mat = new T.MeshStandardMaterial();
  immerse(mat, {}, "sand");
  const shader = { ...T.ShaderLib.standard, uniforms: {} };
  mat.onBeforeCompile(shader);
  assert.match(
    shader.fragmentShader,
    /throughWater\(outgoingLight,viewPath,depthM\)/,
  );
  assert.match(shader.fragmentShader, /level-cameraPosition.y/);
  assert.doesNotMatch(
    shader.fragmentShader,
    /abyss|smoothstep\(11\.,19\.,viewPath\)/,
  );
});

import { separateTurtle } from "../games/regis/wildlife.js";
import { resortScale } from "../games/regis/voyage.js";
import { Group } from "../games/candy-tail-3d/vendor/three.module.min.js";
import { oceanLife, addPelagic } from "../games/regis/pelagic.js";
test("resort retains angular size proportional to inverse distance beyond camera range", () => {
  for (const d of [40, 125, 126, 250, 500, 2000]) {
    assert.ok(Math.abs(resortScale(d) / Math.min(125, d) - 1 / d) < 1e-8);
    assert.equal(resortScale(d, true), 1);
  }
});
test("passive turtle cannot cross the swimmer even on a head-on approach", () => {
  const eye = new Vector3(0, 2.68, 0),
    p = new Vector3(0, 2.2, -4),
    v = new Vector3();
  for (let i = 0; i < 180; i++) {
    p.z += 0.08;
    v.set(0, 0, 1);
    separateTurtle(p, v, eye, 0);
    assert.ok(p.z <= -1.48);
  }
  p.copy(eye);
  separateTurtle(p, v, eye, 0);
  assert.ok(p.distanceTo(eye) > 1.4);
});
test("manta visits the outer reef before whale shark depth", () => {
  const e = createEncounters(() => 0.9),
    p = { x: -145, z: -10 };
  assert.equal(e.update(22, 1.5, p, 3).key, "manta");
  assert.equal(e.update(53, 1.5, p), null);
  assert.equal(e.update(86, 1.5, p).key, "manta");
});
test("open ocean rotation reaches all species with a bounded draw budget", () => {
  const patrol = createPatrols(() => 0),
    seen = new Set();
  for (let i = 0; i < 500; i++) {
    patrol.update(i, 1.5, { x: -310, z: -22 });
    for (const l of patrol.lanes) if (l.active) seen.add(l.active.key);
  }
  for (const key in oceanLife) {
    assert.ok(seen.has(key), key);
    const g = new Group();
    addPelagic(g, key, { value: 0 }, 1);
    assert.equal(g.children.length, 1);
    const geo = g.children[0].geometry;
    assert.ok(geo.index.count < 24000);
    assert.ok(geo.attributes.position.array.every(Number.isFinite));
  }
});

test("jelly bell transmits background and keeps a lit rim without writing depth", async () => {
  const group = new Group();
  addPelagic(group, "moon", { value: 0 }, 1, {});
  const material = group.children[0].material;
  assert.ok(material.transparent && !material.depthWrite);
  const shader = {
    uniforms: {},
    vertexShader: "#include <project_vertex>",
    fragmentShader:
      "#include <lights_fragment_end>\n#include <opaque_fragment>",
  };
  material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader, /rim\*rim/);
  assert.match(shader.fragmentShader, /lit\*caustic/);
});

import { landing, islandName } from "../games/regis/island-visit.js";
import { shoreMesh, sculpt } from "../games/regis/islet.js";
test("island landings use the mooring envelope, excluding the hotel and open sea", () => {
  const trip = createVoyage();
  assert.equal(landing(trip.p), null);
  trip.reset(0, 15);
  assert.equal(landing(trip.p), null);
  const away = nearby(0, 0, 9).filter((l) => !l.home);
  const names = new Set();
  for (const l of away) {
    trip.reset(l.x, l.z);
    trip.move(0, 0);
    const dock = landing(trip.p);
    assert.equal(dock.x, l.x);
    assert.equal(dock.z, l.z);
    assert.ok(profileDepth(trip.p.x, trip.p.z) < 6);
    names.add(islandName(l));
  }
  assert.ok(names.size > 3);
});
test("island props and walkable palm bases reproduce after mesh reuse", () => {
  const root = new Group(),
    beach = shoreMesh();
  for (let i = 0; i < 6; i++) {
    const palm = new Group();
    palm.userData.tree = i;
    root.add(palm);
  }
  root.add(beach);
  const lands = nearby(0, 0, 10).filter((l) => !l.home);
  const sample = (l) => {
    sculpt(beach, l);
    const mesh = beach.children[0];
    assert.ok(mesh.count > 0 && mesh.count <= mesh.instanceMatrix.count);
    for (const palm of root.children.slice(0, 6)) {
      assert.ok((palm.position.y + 0.018) * l.r > 0.085);
    }
    return mesh.instanceMatrix.array.slice(0, mesh.count * 16);
  };
  const initial = sample(lands[0]);
  for (const l of lands.slice(1)) sample(l);
  assert.deepEqual(sample(lands[0]), initial);
});

import { cruise } from "../games/regis/natural-history.js";
test("detailed swimmers face along the length axis with embedded attribution and bounded textures", () => {
  const credits = readFileSync(
    new URL("../games/regis/scans/nature-credits.txt", import.meta.url),
    "utf8",
  );
  let total = 0;
  for (const key of [
    ...Object.keys(cruise),
    "palm",
    "hermit",
    "ghost",
    "tern",
  ]) {
    const bytes = readFileSync(
      new URL("../games/regis/scans/" + key + ".glb", import.meta.url),
    );
    total += bytes.length;
    const model = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
    for (const field of ["author", "source", "license"])
      assert.ok(credits.includes(model.asset.extras[field]));
    const prim = model.meshes[0].primitives;
    const triangles = prim.reduce(
      (n, p) => n + model.accessors[p.indices].count / 3,
      0,
    );
    assert.ok(triangles <= 10000, key);
    if (key !== "sperm") assert.ok(model.images.length);
    if (cruise[key]) {
      const points = prim.map((p) => model.accessors[p.attributes.POSITION]);
      const span =
        Math.max(...points.map((a) => a.max[0])) -
        Math.min(...points.map((a) => a.min[0]));
      assert.ok(span > 0.97 && span < 1.03, key);
    }
  }
  assert.ok(total < 3 * 1024 * 1024);
  assert.ok(
    cruise.bluewhale < cruise.humpback && cruise.humpback < cruise.orca,
  );
});
test("the harvest point stays at least nine metres up each variation of coconut palm", () => {
  const root = new Group(),
    palm = new Group(),
    shore = shoreMesh();
  palm.userData.tree = 0;
  root.add(palm, shore);
  for (const land of nearby(0, 0, 10).filter((l) => !l.home)) {
    sculpt(shore, land);
    const height = palm.scale.y * land.r * 10.1;
    assert.ok(height > 9 && height < 14);
  }
});
