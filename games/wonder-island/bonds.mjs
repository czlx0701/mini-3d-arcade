import { favorite } from './feeding.mjs';
import { group, ball, blossom, bake, leaf } from './toys.mjs';

const petals = [0xff5889, 0x43e5cf, 0xfff8dc, 0xbb87ff, 0x53bcff, 0xff6473];
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// The head is the first joint on the torso. Attaching here lets the flower
// follow nods, jumping, sleepy tilts and ear movements without a second rig.
function clip(a) {
  const head = a.model.children[0].children[0];
  const g = group(head, -0.356, 0.274, 0.28);
  g.rotation.set(-0.35, -0.47, 0.22);
  ball(g, leaf, -0.124, -0.084, -0.04, 0.104, 0.044, 0.027).rotation.z = 0.51;
  ball(g, 0x86db51, 0.08, 0.11, -0.04, 0.083, 0.052, 0.029).rotation.z = 1.12;
  blossom(g, petals[a.id], 0, 0, 0, 0.153).rotation.x = 0;
  bake(g);
  return g;
}

export function bonds({ animals, items, react, burst, play, save, water, separate }) {
  const boxes = items.filter((i) => i.kind === 'present');
  const near = new Map(),
    clips = new Map();
  let now = 0,
    next = 1.4;
  for (const a of animals) {
    a.memory ??= {};
    a.memory.friends ??= {};
    if (a.memory.flower) clips.set(a, clip(a));
  }

  // Store only kindness and pair history, never wall-clock timers or penalties.
  function care(a, n) {
    a.memory.care = Math.min(20, (a.memory.care || 0) + n);
  }
  function meet(a, b) {
    if (!a || !b || a === b) return;
    for (const [one, other] of [
      [a, b],
      [b, a],
    ]) {
      const friends = one.memory.friends;
      friends[other.kind] = Math.min(12, (friends[other.kind] || 0) + 1);
    }
  }
  function pet(a) {
    care(a, 1);
    if (!a.sleep) {
      react(a, 'relax', 0.64);
      a.love = now + 1.2;
    }
  }

  function present(a, box) {
    // Place it beside the giver without taking any play space already occupied.
    const side = a.x > 0 ? -1 : 1;
    box.x = a.x + side * 1.34;
    box.z = a.z + 0.68;
    box.owner = null;
    box.unused = false;
    separate(box);
    box.g.visible = true;
    box.push = { x: a.x, z: a.z, start: now };
    box.bounce = now + 0.74;
    a.interest = box;
    a.interestEnd = now + 1.12;
    react(a, 'throw', 0.54);
    burst(box, undefined, 5, 0.65);
    play('chime');
    save();
  }
  function take(i) {
    const a = animals[boxes.indexOf(i)];
    if (!a || i.unused) return false;
    i.unused = true;
    i.owner = null;
    i.g.visible = false;
    i.push = null;
    a.memory.flower = true;
    if (!clips.has(a)) clips.set(a, clip(a));
    clips.get(a).scale.setScalar(0.01);
    burst(i, undefined, 7, 0.65);
    if (!a.sleep) {
      a.love = now + 1.52;
      if (!(a.until > now)) react(a);
      burst(a, undefined, 5, 1.75);
    }
    play('chime');
    save();
    return true;
  }

  function idle(a) {
    return !a.sleep && !a.pose && !a.walk && !(a.until > now || a.interestEnd > now || a.fall > now);
  }
  function tick(t, dt, hero) {
    now = t;
    for (const g of clips.values()) {
      if (g.scale.x < 1) g.scale.setScalar(Math.min(1, g.scale.x + dt * 2.85));
    }
    if (now < next) return;
    for (const a of animals) {
      if (!idle(a) || gap(a, hero) > 7) continue;
      const box = boxes[a.id];
      if (a.memory.care >= 4 && !a.memory.flower && box?.unused && !water(a)) {
        present(a, box);
        next = now + 2.4;
        return;
      }
    }
    // Wave once on arrival, only after a real separation. Friends recognise
    // each other farther away after repeated play, without changing their spots.
    for (const a of animals) {
      if (a === hero) continue;
      const friends = a.memory.friends[hero.kind] || 0;
      if (!friends && !a.memory.care) continue;
      const range = 3.2 + Math.min(1.7, friends * 0.45);
      const d = gap(a, hero);
      if (d > range + 1.3 && near.get(a) === hero) near.delete(a);
      if (d > range || near.get(a) === hero || !idle(a) || water(a)) continue;
      near.set(a, hero);
      a.interest = hero;
      a.interestEnd = now + 1.1;
      a.love = now + 1.34;
      react(a, 'throw', 0.65);
      if (a.memory.sharedFavorite) a.wish = now + 1.15;
      if (friends > 1 && idle(hero)) {
        hero.interest = a;
        hero.interestEnd = now + 0.89;
        hero.love = now + 1.06;
      }
      next = now + 3;
      break;
    }
  }
  return {
    feed: (a, kind) => {
      care(a, 2);
      if (kind === favorite(a.kind)) a.memory.sharedFavorite = true;
    },
    meet,
    pet,
    tick,
    take,
  };
}
