import assert from 'node:assert/strict';
import { favorite, foods, response } from '../games/wonder-island/feeding.mjs';

const items = ['apple', 'pear', 'carrot', 'acorn', 'honey', 'fish', 'bone'];
assert.deepEqual(new Set(foods), new Set(items));
const choices = {
  rabbit: ['carrot', 'apple', 'pear'],
  bear: ['honey', 'apple', 'pear', 'fish'],
  squirrel: ['acorn', 'apple', 'pear'],
  cat: ['fish'],
  duck: ['pear', 'apple'],
  dog: ['bone', 'apple', 'carrot'],
};
for (const [animal, [first, ...others]] of Object.entries(choices)) {
  assert.equal(favorite(animal), first);
  for (const item of items) {
    const expected =
      item === first
        ? animal === 'dog'
          ? 'fetch'
          : 'favorite'
        : others.includes(item)
          ? 'eat'
          : 'decline';
    assert.equal(response(animal, item), expected, animal + ' / ' + item);
  }
}
console.log('All 42 feeding combinations passed');
