import assert from "node:assert/strict";
import { world, gap, distance } from "../games/regis/walk.mjs";
const nav = world();
nav.block(0, 0, 8, 6);
nav.block(-6, 4, 0.03, 4);
nav.bake();
const start = { x: 0, z: 6 },
  end = { x: 0, z: -6 };
const rabbit = { x: 0, z: 4 };
assert(!nav.clear(start, end));
assert(!nav.clear({ x: -7, z: 4 }, { x: -5, z: 4 }));
assert(!nav.clear({ x: -3, z: 4 }, { x: 3, z: 4 }, [rabbit]));
assert(!nav.clear(start, rabbit, [rabbit]));
assert(distance(nav.nearest(rabbit, [rabbit]), rabbit) >= gap);
for (const dest of [end, rabbit, { x: 0, z: 0 }, { x: 100, z: 50 }]) {
  let p = start;
  const steps = nav.route(start, dest, [rabbit]);
  assert(steps.length);
  for (const step of steps) {
    assert(nav.clear(p, step, [rabbit]));
    for (let i = 0; i <= 100; i++) {
      let t = i / 100;
      assert(
        nav.open({ x: p.x + (step.x - p.x) * t, z: p.z + (step.z - p.z) * t }, [
          rabbit,
        ]),
      );
    }
    p = step;
  }
  if (dest === end) assert.deepEqual(p, end);
}
console.log("Regis walk tests passed");

import { createTurtle } from "../games/regis/turtle.mjs";

// Guests on land and changes of map location don't move the turtle.
const patrol = createTurtle(),
  control = createTurtle();
for (let i = 0; i < 1800; i++) {
  const a = patrol.update(0.05, { x: i % 2 ? 39 : -39, z: 5 });
  assert.deepEqual(a, control.update(0.05, { x: 0, z: 6 }));
  assert(Math.abs(a.x) <= 6 && a.z <= -27 && a.z >= -32);
}
const swimmer = { x: 0, z: -27 },
  guest = createTurtle();
assert(guest.greet(swimmer));
for (let i = 0; i < 20; i++) guest.update(0.05, swimmer);
const meeting = { ...guest.update(0.05, swimmer) };
assert(Math.abs(distance(swimmer, meeting) - 2.15) < 0.11);
assert(distance(meeting, guest.update(0.05, { x: 1, z: -27 })) < 0.001);
for (let i = 0; i < 105; i++) guest.update(0.05, swimmer);
assert(distance(meeting, guest.update(0.05, swimmer)) > 2);
assert(!guest.greet({ x: 35, z: -28 }));
let previous = { ...meeting };
const local = createTurtle();
for (let i = 0; i < 2000; i++) {
  const p = local.update(0.05, { x: Math.min(36, i / 10), z: -27 });
  if (i) assert(distance(p, previous) <= 0.078);
  assert(Math.abs(p.x) <= 8 && p.z <= -26 && p.z >= -33);
  previous = { ...p };
}
console.log("Turtle patrol and visit tests passed");
