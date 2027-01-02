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
