import { distance } from "./walk.mjs";

// A visit has a fixed meeting point. Swimming away never drags it along.
export function createTurtle() {
  const state = { x: 3, z: -28, heading: Math.PI, height: -0.18 };
  const reef = [
    { x: -6, z: -29 },
    { x: -1, z: -32 },
    { x: 6, z: -30 },
    { x: 2, z: -27 },
  ];
  let leg = 0,
    visit = null,
    nextVisit = 2,
    pause = 0,
    wave = 0;

  function greet(swimmer) {
    if (swimmer.z >= -24.4 || distance(state, swimmer) > 7) return false;
    wave = 1.3;
    if (!visit) {
      // Pick a point on the near side of the swimmer, inside the lagoon.
      const a = Math.atan2(state.z - swimmer.z, state.x - swimmer.x);
      for (const turn of [0, 0.8, -0.8, 1.6, -1.6, Math.PI]) {
        const x = swimmer.x + 2.15 * Math.cos(a + turn),
          z = swimmer.z + 2.15 * Math.sin(a + turn);
        if (Math.abs(x) <= 8 && z <= -26 && z >= -33) {
          visit = { x, z, origin: { x: swimmer.x, z: swimmer.z } };
          pause = 2;
          break;
        }
      }
    }
    return true;
  }

  function update(dt, swimmer) {
    nextVisit -= dt;
    wave = Math.max(0, wave - dt);
    if (!visit && nextVisit <= 0 && distance(state, swimmer) < 5.5)
      greet(swimmer);
    if (
      visit &&
      (swimmer.z >= -24.4 ||
        distance(swimmer, visit.origin) > 1.6 ||
        pause <= 0)
    ) {
      visit = null;
      nextVisit = 16;
      // Head away after saying hello.
      if (distance(reef[leg], state) < 4) leg = (leg + 1) % reef.length;
    }
    const dest = visit || reef[leg],
      d = distance(state, dest);
    const waiting = visit && d < 0.1;
    const look = waiting ? visit.origin : dest;
    const angle =
      Math.atan2(state.z - look.z, look.x - state.x) - state.heading;
    state.heading +=
      Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 5);
    if (waiting) pause -= dt;
    else if (d < 0.1) leg = (leg + 1) % reef.length;
    else {
      const step = Math.min(d, dt * (visit ? 1.55 : 1.1)) / d;
      state.x += (dest.x - state.x) * step;
      state.z += (dest.z - state.z) * step;
    }
    state.height = -0.18 + 0.36 * Math.sin((Math.PI * wave) / 1.3);
    return state;
  }
  return { update, greet };
}
