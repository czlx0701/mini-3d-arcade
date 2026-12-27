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
