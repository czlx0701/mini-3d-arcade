import R from "./vendor/rapier.mjs";
import { section, count, point, lapLength } from "./track.js";

// The circuit is flat. Rapier Y corresponds to the resort's Z axis.
export async function createKart() {
  await R.init();
  const world = new R.World({ x: 0, y: 0 });
  const step = 1 / 120;
  world.timestep = step;
  for (const offset of [-1.56, 1.56]) {
    const edge = [];
    for (let i = 0; i <= count; i++) {
      const [x, , z] = section(i)(offset, 0);
      edge.push(x, z);
    }
    world.createCollider(
      R.ColliderDesc.polyline(Float32Array.from(edge)).setFriction(0),
    );
  }
  const car = world.createRigidBody(
    R.RigidBodyDesc.dynamic().setCcdEnabled(true).lockRotations(),
  );
  // Rounded bumper lets the car slide along either curb instead of snagging.
  world.createCollider(
    R.ColliderDesc.ball(1.08).setFriction(0).setRestitution(0.12),
    car,
  );
  let carry = 0,
    angle = 0;
  function start(x, z, yaw) {
    carry = 0;
    angle = yaw;
    car.setTranslation({ x, y: z }, true);
    car.setLinvel({ x: 0, y: 0 }, true);
  }
  function advance(dt, input, fast, cabin = false) {
    carry += Math.min(dt, 0.08);
    let impact = 0;
    while (carry >= step) {
      carry -= step;
      const velocity = car.linvel();
      const speed = fast ? 14 : 8;
      const blend = 1 - Math.exp(-step * (input ? 10 : 19));
      // Steering is relative to the chassis, independent of the passenger's gaze.
      let dx = input?.x || 0,
        dz = input?.z || 0;
      if (cabin) {
        angle -= dx * step * (fast ? 3.25 : 2.35);
        const throttle = -dz;
        dx = throttle * Math.cos(angle);
        dz = -throttle * Math.sin(angle);
      }
      const x = velocity.x + (dx * speed - velocity.x) * blend;
      const y = velocity.y + (dz * speed - velocity.y) * blend;
      car.setLinvel({ x, y }, true);
      world.step();
      const v = car.linvel();
      impact = Math.max(impact, Math.hypot(v.x - x, v.y - y));
      if (!cabin && Math.hypot(v.x, v.y) > 0.3) {
        const delta = -Math.atan2(v.y, v.x) - angle;
        angle +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) *
          (1 - Math.exp(-step * 20));
      }
    }
    const p = car.translation();
    return { x: p.x, z: p.y, angle, impact };
  }
  return { start, advance, nearestPhase, dispose: () => world.free() };
}

// Find the nearest centreline point so automatic laps resume in place.
export function nearestPhase(x, z) {
  let best = Infinity,
    phase = 0;
  for (let i = 0; i < count; i++) {
    const t = (i * lapLength) / count;
    const [u, v] = point(t);
    const d = (u - x) ** 2 + (v - z) ** 2;
    if (d < best) {
      best = d;
      phase = t;
    }
  }
  return phase;
}
