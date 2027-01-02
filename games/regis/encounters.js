import { profileDepth } from "./seabed.js";
export const visitors = ["manta", "whaleshark"];
// Use water depth in metres so changing the shelf length preserves habitats.
// Pick a fixed transect across open water. Include both ends of the body
// when testing the corridor. Tapping identifies a visitor but cannot lure it ashore.
function route(p, yaw, speed, minimum = 20, lead = 10, offset = 7) {
  for (const angle of [yaw, yaw + 0.52, yaw - 0.52, yaw + 1.05, yaw - 1.05]) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    for (const distance of [offset + speed * lead, 10, 13]) {
      const x = p.x - distance * s,
        z = p.z - distance * c;
      let clear = true;
      for (let i = -28; i <= 28; i += 2) {
        if (profileDepth(x + c * i, z - s * i) < minimum) {
          clear = false;
          break;
        }
      }
      if (clear) return { x, z, c, s, yaw: angle };
    }
  }
}
export function createEncounters(random = Math.random) {
  let next, active, index;
  function reset() {
    active = null;
    index = Math.floor(random() * visitors.length);
    next = 8 + random() * 12;
  }
  reset();
  function update(time, yaw, p, speed = 0) {
    if (active) {
      // A short dive out of view also covers swimmers following alongside.
      if (time < active.start + 30) return active;
      active = null;
      next = time + 42 + random() * 54;
    }
    if (time < next || profileDepth(p.x, p.z) < 18) return null;
    const path = route(p, yaw, speed);
    if (!path) {
      next = time + 2;
      return null;
    }
    active = {
      ...path,
      key: visitors[index],
      start: time,
      sign: random() < 0.5 ? -1 : 1,
    };
    index = (index + 1) % visitors.length;
    return active;
  }
  return { reset, update };
}
export function crossingGoal(goal, visit, t, p) {
  const u = t - visit.start;
  const along = visit.sign * (u - 15) * 1.6;
  return goal.set(
    visit.x + visit.c * along - p.x,
    (visit.key === "manta" ? -0.35 : -1.32) +
      0.42 * Math.sin(u * 0.37) -
      Math.max(0, u - 24) ** 2 * 0.42,
    visit.z - visit.s * along - p.z,
  );
}

// Separate clocks let the shark cruise below passing schools without
// replacing a rare visitor. All paths remain fixed in world coordinates.
export const patrols = [
  { key: "blacktip", count: 1, minimum: 18, y: -1.65, speed: 1.9, offset: 4.4 },
  { key: "mackerel", count: 7, minimum: 9, y: 1.21, speed: 1.95, offset: 4.6 },
  { key: "tuna", count: 3, minimum: 15, y: 0.1, speed: 2.55, offset: 4.3 },
  { key: "mahi", count: 2, minimum: 12, y: 1.05, speed: 2.15, offset: 5.2 },
];
export function createPatrols(random = Math.random) {
  const lanes = patrols.map((spec) => ({ spec }));
  function reset() {
    for (const [i, lane] of lanes.entries()) {
      lane.next = [4, 10, 30, 40][i] + random() * 4;
      lane.active = null;
    }
  }
  reset();
  function update(time, yaw, p, approach = 0) {
    const depthBand = profileDepth(p.x, p.z);
    for (const lane of lanes) {
      const { spec, active } = lane;
      if (active) {
        if (time < active.end) continue;
        lane.active = null;
        lane.next = time + 16 + random() * 18;
      }
      if (time < lane.next || depthBand < spec.minimum) continue;
      const half = 24 / spec.speed;
      const path = route(
        p,
        yaw,
        approach,
        spec.minimum,
        half * 0.85,
        spec.offset,
      );
      if (!path) {
        lane.next = time + 2;
        continue;
      }
      lane.active = {
        ...path,
        ...spec,
        start: time,
        end: time + half * 2,
        sign: random() < 0.5 ? -1 : 1,
      };
    }
  }
  return { lanes, reset, update };
}
export function patrolPose(mesh, pass, member, t, p) {
  const u = t - pass.start,
    row = (member % 3) - 1;
  const along =
    pass.sign *
    (u * pass.speed -
      24 -
      0.77 * Math.floor(member / 3) -
      0.28 * Math.abs(row));
  const angle = 0.42 * u - 0.47 * member;
  const across = (pass.count === 1 ? 0 : row * 0.7) + 0.78 * Math.sin(angle);
  const y = pass.y + 0.24 * Math.sin(0.7 * angle + member) + 0.13 * row;
  mesh.position.set(
    pass.x + pass.c * along - pass.s * across - p.x,
    y,
    pass.z - pass.s * along - pass.c * across - p.z,
  );
  mesh.rotation.y =
    pass.yaw +
    Math.atan2(0.78 * 0.42 * Math.cos(angle), pass.sign * pass.speed);
}
