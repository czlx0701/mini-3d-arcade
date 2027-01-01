import assert from "node:assert/strict";
import test from "node:test";
import { createKart, nearestPhase } from "../games/regis/kart.js";
import { oval, count } from "../games/regis/track.js";

test("boost stays between both curbs on tight turns and at low frame rates", async () => {
  const kart = await createKart();
  try {
    for (let i = 0; i < count; i += 4) {
      const t = (i * 2 * Math.PI) / count;
      const [x, z] = oval(t);
      const nx = 4.8 * Math.cos(t),
        nz = 10 * Math.sin(t);
      for (const side of [-1, 1]) {
        const factor = side / Math.hypot(nx, nz);
        kart.start(x, z, 0);
        for (let j = 0; j < 12; j++) {
          const p = kart.advance(
            0.08,
            { x: nx * factor, z: nz * factor },
            true,
          );
          const [u, v] = oval(nearestPhase(p.x, p.z));
          assert.ok(Math.hypot(p.x - u, p.z - v) < 0.56);
          if (j === 11)
            assert.ok((p.x - x) * nx * factor + (p.z - z) * nz * factor > 0.4);
        }
      }
    }
  } finally {
    kart.dispose();
  }
});

test("joystick can reverse, brake and resume after repositioning", async () => {
  const kart = await createKart();
  try {
    for (const x of [-1, 1]) {
      kart.start(-16, 6.2, 0);
      let p;
      for (let i = 0; i < 15; i++) p = kart.advance(1 / 60, { x, z: 0 }, false);
      assert.ok((p.x + 16) * x > 1);
      for (let i = 0; i < 40; i++) p = kart.advance(1 / 60, null, false);
      const q = kart.advance(0.08, null, false);
      assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 0.001);
    }
  } finally {
    kart.dispose();
  }
});
