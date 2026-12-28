import assert from 'node:assert/strict';
import { Group } from '../games/candy-tail-3d/vendor/three.module.min.js';
import { companions } from '../games/wonder-island/companions.mjs';
import { life } from '../games/wonder-island/life.mjs';

function simulate(xs, { sleep = false, protect = false } = {}) {
  const animals = xs.map((x, id) => ({
    kind: ['rabbit', 'bear', 'dog'][id],
    animal: true,
    id,
    x,
    z: 0,
    sleep: id === 0 && sleep,
    g: new Group(),
  }));
  const ball = { kind: 'ball', x: 1, z: 2, g: new Group() };
  const actions = new Set(),
    guests = new Set();
  let now = 0;
  const deps = {
    play() {},
    save() {},
    water: () => false,
    obstacles: () => [],
    limitX: 40,
    limitZ: 40,
    advance(a, p) {
      Object.assign(a, p);
      return true;
    },
    react(a, action, duration) {
      a.action = action;
      a.until = now + duration;
    },
  };
  const pairing = companions(new Group(), deps);
  const world = life({
    ...deps,
    animals,
    items: [...animals, ball],
    pairing,
    meet(a, b) {
      guests.add(a);
      guests.add(b);
    },
    inView: () => true,
    showInvite(a, kind) {
      if (a) actions.add(kind);
    },
  });
  if (protect) world.pause(animals[1], 0);
  for (let n = 1; n <= (protect ? 400 : 640); n++) {
    now = n * 0.05;
    pairing.tick(now, 0.05);
    world.tick(now, 0.05, animals[0]);
    pairing.draw(now);
    assert.equal(animals[0].x, xs[0]);
    if (protect) assert.equal(animals[1].x, xs[1]);
  }
  pairing.stop();
  assert(animals.every((a) => !a.pose));
  assert.deepEqual([ball.x, ball.z], [1, 2]);
  return { actions, guests };
}
const trio = simulate([0, -2, 2]);
assert.equal(trio.guests.size, 3);
assert(trio.actions.has('rally') && trio.actions.has('brush') && trio.actions.has('dance'));
assert(simulate([0, 2], { sleep: true }).actions.has('tuck'));
assert.equal(simulate([0, 5], { protect: true }).guests.size, 0);
console.log('Three friends, rally, dance, grooming, nap and protected placement OK');
