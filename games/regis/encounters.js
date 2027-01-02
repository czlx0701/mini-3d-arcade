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
    index = 0;
    next = 8 + random() * 12;
  }
  reset();
  function update(time, yaw, p, speed = 0) {
    if (active) {
      // A short dive out of view also covers swimmers following alongside.
      if (time < active.start + 30) return active;
      active = null;
      next = time + 16 + random() * 16;
    }
    if (time < next) return null;
    const depth = profileDepth(p.x, p.z);
    if (depth < 10) return null;
    const key = depth < 18 ? "manta" : visitors[index];
    const path = route(p, yaw, speed, key === "manta" ? 9 : 20, 14, 6);
    if (!path) {
      next = time + 2;
      return null;
    }
    active = {
      ...path,
      key,
      start: time,
      sign: random() < 0.5 ? -1 : 1,
    };
    index = key === "manta" ? 1 : 0;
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
      Math.max(0, u - 24) ** 2 * (visit.key === "manta" ? 0.09 : 0.32),
    visit.z - visit.s * along - p.z,
  );
}

// Separate clocks let the shark cruise below passing schools without
// replacing a rare visitor. All paths remain fixed in world coordinates.
// Rotate species within each habitat so a long swim sees the whole set
// without drawing a pod of large animals at once.
const whales = [
  "humpback",
  "pilot",
  "orca",
  "humpback",
  "bluewhale",
  "pilot",
  "sperm",
];
const sharks = ["blacktip", "hammer", "whitetip", "tiger"];
export const patrols = [
  {
    cycle: sharks,
    key: "blacktip",
    count: 1,
    minimum: 18,
    y: -1.65,
    speed: 1.9,
    offset: 4.4,
  },
  { key: "mackerel", count: 7, minimum: 9, y: 1.21, speed: 1.95, offset: 4.6 },
  { key: "tuna", count: 3, minimum: 15, y: 0.1, speed: 2.55, offset: 4.3 },
  { key: "mahi", count: 2, minimum: 12, y: 1.05, speed: 2.15, offset: 5.2 },
  { key: "moon", count: 3, minimum: 8, y: 1.25, speed: 0.32, offset: 4 },
  {
    cycle: whales,
    key: "humpback",
    count: 1,
    minimum: 22,
    y: -3.2,
    speed: 2.05,
    offset: 7,
  },
];
export function createPatrols(random = Math.random) {
  const lanes = patrols.map((spec) => ({ spec }));
  function reset() {
    for (const [i, lane] of lanes.entries()) {
      lane.next = [4, 10, 30, 40, 6, 12][i] + random() * 4;
      lane.cycle = lane.spec.cycle;
      lane.index = lane.cycle ? Math.floor(random() * lane.cycle.length) : 0;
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
      const jelly = spec.key === "moon";
      const half = jelly ? 12 : 24 / spec.speed;
      const path = route(
        p,
        yaw,
        approach,
        spec.minimum,
        jelly ? 2 : half * 0.94,
        spec.offset,
      );
      if (!path) {
        lane.next = time + 2;
        continue;
      }
      const key = lane.cycle ? lane.cycle[lane.index] : spec.key;
      if (lane.cycle) lane.index = (lane.index + 1) % lane.cycle.length;
      lane.active = {
        ...path,
        ...spec,
        key,
        y: key === "bluewhale" ? -4.8 : spec.y,
        label: !!lane.cycle,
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
  if (pass.key === "moon") {
    const drift = (u - 12) * pass.speed * pass.sign + row * 1.38;
    const sway = 0.37 * Math.sin(0.4 * u + member * 2);
    mesh.position.set(
      pass.x + pass.c * drift - pass.s * sway - p.x,
      pass.y +
        row * 0.55 +
        0.24 * Math.sin(0.5 * u + member * 3) -
        0.018 * (u - 12) ** 2,
      pass.z - pass.s * drift - pass.c * sway - p.z,
    );
    mesh.scale.setScalar(Math.min(1, u / 3, (pass.end - t) / 3));
    return;
  }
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
  const heading =
    pass.yaw +
    Math.atan2(0.78 * 0.42 * Math.cos(angle), pass.sign * pass.speed);
  if (pass.cycle && mesh.rotation.set) {
    const bank = 0.073 * pass.sign * Math.sin(angle);
    const pitch = Math.atan2(
      0.24 * 0.7 * 0.42 * Math.cos(0.7 * angle + member),
      pass.speed,
    );
    mesh.rotation.set(bank, heading, pitch, "YZX");
  } else mesh.rotation.y = heading;
}
