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

test("reef fish swim distinct paths with independent tails", async () => {
  const { reefFish, schoolGoal } = await import("../games/regis/wildlife.js");
  const names = new Set();
  for (const kind of [0, 1, 2]) {
    const fish = reefFish(kind);
    names.add(fish.name);
    const sibling = fish.clone();
    const tail = (model) => model.children.find((part) => part.userData.animated);
    tail(fish).rotation.y = 0.3;
    assert.equal(tail(sibling).rotation.y, 0);
    const position = fish.position;
    schoolGoal(position, kind, 0, 0);
    for (let step = 1; step < 240; step++) {
      const last = position.clone();
      schoolGoal(position, kind, 0, step / 30);
      assert.ok(position.y > 0 && position.y < 3.45);
      const distance = position.distanceTo(last);
      assert.ok(distance > 0 && distance < 0.12);
      if (kind === 1) {
        schoolGoal(sibling.position, kind, 5, step / 30);
        assert.ok(position.distanceTo(sibling.position) < 3.5);
      }
    }
  }
  assert.equal(names.size, 3);
});
