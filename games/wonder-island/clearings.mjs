import { group, ball, box, blossom, bake, sin, cos, PI, cream, wood } from './toys.mjs';

// Paths lead from the original island to paired activities on each bank.
export function clearings(scene) {
  const toys = [],
    spinners = [];
  const paths = group(scene);
  for (const side of [-1, 1]) {
    for (const x of [6.8, 17.4]) {
      for (let k = -16; k <= 16; k++) {
        const z = k * 0.66;
        ball(paths, 0xf4e790, side * (x + 0.55 * sin(z)), 0.012, z, 0.19, 0.02, 0.125);
      }
    }
    for (const z of [-9, 1, 9]) {
      for (let k = 0; k < 31; k++) {
        const x = 2 + k * 0.62;
        if (z === 1 && x < 14) continue;
        ball(paths, 0xffedaf, x * side, 0.012, z + 0.37 * cos(x), 0.21, 0.02, 0.14);
      }
    }
  }
  bake(paths).castShadow = false;
  for (const [x, z, color, kinds] of [
    [-18, -10, 0xff7e80, ['basket', 'pear', 'apple', 'honey']],
    [-7, -10, 0xb798ff, ['mushroom', 'mushroom', 'acorn', 'seed']],
    [7, -10, 0xffb035, ['can', 'seed', 'seed', 'seed']],
    [18, -10, 0x49d6bb, ['block', 'block', 'block', 'ball']],
    [-20, 1, 0xff955b, ['drum', 'drum', 'ball', 'hat']],
    [20, 1, 0x72c4ff, ['basket', 'bone', 'fish', 'carrot']],
    [-18, 10, 0xff82b8, ['block', 'mushroom', 'mushroom', 'ball']],
    [-7, 10, 0xffac57, ['hat', 'basket', 'apple', 'pear']],
    [7, 10, 0x51d4e8, ['ball', 'drum', 'block', 'block']],
    [18, 10, 0xb089ff, ['can', 'seed', 'seed', 'mushroom']],
  ]) {
    const patch = group(scene, x, 0, z);
    ball(patch, 0xd0ed73, 0, 0.005, 0, 3.45, 0.023, 2.58);
    for (const [k, kind] of kinds.entries()) {
      toys.push([kind, x + [-2.1, -0.92, 1.1, 2.2][k], z + [0.12, 1.2, 0.55, -0.25][k]]);
    }
    for (let k = -1; k <= 1; k++) {
      const dx = k * 1.65,
        dz = -1.85 + 0.32 * k * k;
      box(patch, wood, dx, 0.66, dz, 0.096, 1.4, 0.1);
      const rotor = group(scene, x + dx, 1.35, z + dz + 0.1);
      for (let j = 0; j < 4; j++) {
        const a = (j * PI) / 2;
        ball(
          rotor,
          j % 2 ? cream : color,
          0.35 * sin(a),
          0.35 * cos(a),
          0,
          0.19,
          0.35,
          0.085,
        ).rotation.z = 0.33 - a;
      }
      ball(rotor, 0xffb937, 0, 0, 0.11, 0.155);
      bake(rotor);
      rotor.userData = { patch, begin: -10, near: false };
      spinners.push(rotor);
    }
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const dx = (3.6 + 0.38 * cos(k * 3)) * side;
        ball(patch, 0x56bb65, dx, 0.14, k - 1.8, 0.55, 0.34, 0.61);
        blossom(patch, k % 2 ? cream : color, dx, 0.45, k - 1.8, 0.22);
      }
    }
    bake(patch);
  }
  function spin(first, t) {
    for (const f of spinners)
      if (f.userData.patch === first.userData.patch)
        f.userData.begin = t + 0.14 * Math.abs(f.position.x - first.position.x);
  }
  function update(t, dt, hero) {
    for (const f of spinners) {
      const d = f.userData;
      const near = Math.hypot(hero.x - f.position.x, hero.z - f.position.z) < 1.45;
      if (near && !d.near) spin(f, t);
      d.near = near;
      const elapsed = t - d.begin;
      f.rotation.z -= dt * (0.13 + (elapsed >= 0 ? Math.max(0, 2.2 - elapsed) * 3.5 : 0));
    }
  }
  return { toys, spinners, update, spin };
}
