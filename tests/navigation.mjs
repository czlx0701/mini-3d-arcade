import assert from 'node:assert/strict';
import { clear, route } from '../games/wonder-island/navigation.mjs';

const origin = { x: -4, z: 0 };
const target = { x: 4, z: 0 };
const trunk = [{ x: 0, z: 0, r: 1 }];
assert(!clear(origin, target, trunk));
assert(clear({ x: -0.1, z: 0 }, origin, trunk));
assert(!clear({ x: -0.1, z: 0 }, target, trunk));
assert(!clear(origin, origin, [{ ...origin, r: 1 }]));
assert.deepEqual(route(origin, target, [], 5, 5), [target]);
function check(end, blocks, depth) {
  let last = origin;
  for (const p of route(origin, end, blocks, 5, depth)) {
    assert(Math.abs(p.x) <= 5 && Math.abs(p.z) <= depth);
    assert(clear(last, p, blocks));
    assert(clear(p, p, blocks));
    last = p;
  }
  return last;
}
assert.deepEqual(check(target, trunk, 5), target);
assert(check(target, trunk, 0.8).x <= -1);
assert(check(trunk[0], trunk, 5).x <= -1);
for (let i = 0; i < 200; i++) {
  const blocks = Array.from({ length: 7 }, (_, k) => ({
    x: 2 * Math.sin(i + k * 3), z: 1.5 * Math.cos(2 * i + k), r: 0.85,
  }));
  assert.deepEqual(check(target, blocks, 5), target);
}
console.log('Detours, blocked goals, escape and segment clearance OK');
