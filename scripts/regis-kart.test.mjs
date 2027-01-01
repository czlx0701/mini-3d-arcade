import assert from "node:assert/strict";
import test from "node:test";
import { createKart, nearestPhase } from "../games/regis/kart.js";
import { point, heading, lapLength, count } from "../games/regis/track.js";

test("boost stays between both curbs on tight turns and at low frame rates", async () => {
  const kart = await createKart();
  try {
    for (let i = 0; i < count; i += 4) {
      const t = (i * lapLength) / count;
      const [x, z] = point(t);
      const nx = -Math.sin(heading(t)),
        nz = -Math.cos(heading(t));
      for (const side of [-1, 1]) {
        const factor = side / Math.hypot(nx, nz);
        kart.start(x, z, 0);
        for (let j = 0; j < 12; j++) {
          const p = kart.advance(
            0.08,
            { x: nx * factor, z: nz * factor },
            true,
          );
          const [u, v] = point(nearestPhase(p.x, p.z));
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
      kart.start(-16, 6, 0);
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

test("long circuit joins at the start line and supports a full flying lap", () => {
  assert.ok(lapLength > 140);
  assert.deepEqual(point(lapLength), point(0));
  for (let i = 0; i < count; i++) {
    const t = (i * lapLength) / count;
    const [x, z] = point(t);
    const [a, b] = point(t + lapLength / count);
    assert.ok(Math.abs(Math.hypot(a - x, b - z) - lapLength / count) < 0.001);
    assert.ok(Math.cos(heading(t + 0.2) - heading(t)) > 0.99);
  }
});

test("cockpit turns without throttle and reverses without swinging the camera", async () => {
  const kart = await createKart();
  try {
    kart.start(-16, 6, 0);
    const turn = kart.advance(0.08, { x: 1, z: 0 }, false, true);
    assert.ok(turn.angle < 0);
    const p = kart.advance(0.08, { x: 0, z: -1 }, false, true);
    assert.ok(p.x > -16 && p.z > 6);
    let q;
    for (let i = 0; i < 6; i++)
      q = kart.advance(0.08, { x: 0, z: 1 }, false, true);
    assert.ok(q.x < -16 && q.angle === turn.angle);
  } finally {
    kart.dispose();
  }
});
