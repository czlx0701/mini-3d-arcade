import { profileDistance } from "./seabed.js";
export const visitors = ["manta", "whaleshark"];
// Pick a fixed transect across open water. Include both ends of the body
// when testing the corridor. Tapping identifies a visitor but cannot lure it ashore.
function route(p, yaw, speed) {
  for (const angle of [yaw, yaw + 0.52, yaw - 0.52, yaw + 1.05, yaw - 1.05]) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    for (const distance of [7 + speed * 10, 10, 13]) {
      const x = p.x - distance * s,
        z = p.z - distance * c;
      let clear = true;
      for (let i = -28; i <= 28; i += 2) {
        if (profileDistance(x + c * i, z - s * i) < 44) {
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
    if (time < next || profileDistance(p.x, p.z) < 40) return null;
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
