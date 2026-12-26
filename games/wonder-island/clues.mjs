import { favorite } from './feeding.mjs';
import * as T from '../candy-tail-3d/vendor/three.module.min.js';
import { group, ball, toy, blossom, bake, sin, cos, PI, tau } from './toys.mjs';
import { garden } from './island.mjs';

function butterfly(scene, color) {
  const bug = group(scene),
    wings = [];
  ball(bug, 0x84354a, 0, 0, 0, 0.049, 0.165, 0.05);
  for (const s of [-1, 1]) {
    const wing = group(bug);
    ball(wing, color, s * 0.16, 0.065, 0, 0.16, 0.14, 0.048).rotation.z = s * 0.57;
    ball(wing, color, s * 0.126, -0.094, 0, 0.107, 0.105, 0.044);
    ball(wing, 0xfff7a4, s * 0.196, 0.095, 0.041, 0.051);
    bake(wing).castShadow = false;
    wings.push(wing);
  }
  return (t, x, y, z, portrait) => {
    bug.position.set(x, y, z);
    bug.rotation.set(-0.38, (portrait ? -PI / 2 : 0) - 0.32 * sin(t), 0.3 * cos(t * 3), 'YXZ');
    wings[0].rotation.y = 0.68 + 0.54 * sin(17 * t);
    wings[1].rotation.y = -wings[0].rotation.y;
  };
}

function heartShape() {
  const shape = new T.Shape();
  shape.moveTo(0, 0.1);
  shape.bezierCurveTo(-0.17, 0.36, -0.48, 0.04, 0, -0.23);
  shape.bezierCurveTo(0.48, 0.04, 0.17, 0.36, 0, 0.1);
  return new T.ExtrudeGeometry(shape, {
    depth: 0.035,
    bevelSize: 0.012,
    bevelThickness: 0.011,
    bevelSegments: 2,
  });
}

export function createClues(scene, get, animals) {
  const pinkBug = butterfly(scene, 0xff4580),
    yellowBug = butterfly(scene, 0xffb40f);
  const sprout = get('seed');
  const bloom = blossom(sprout.g, 0xff4b93, 0, 0.68, 0, 0.241);
  bake(bloom);
  const heart = heartShape(),
    red = new T.MeshBasicMaterial({ color: 0xff3565 });
  const sprites = animals.map((a) => {
    const love = new T.Mesh(heart, red);
    scene.add(love);
    const bubble = ball(
      scene,
      new T.MeshBasicMaterial({ color: 0xdfebff, transparent: true, opacity: 0.55 }),
      0,
      0,
      0,
      0.1,
    );
    // Use the same model as the object on the ground so children can match it.
    const wish = group(scene);
    const white = new T.MeshBasicMaterial({ color: 0xfffdf0 });
    ball(wish, white, 0, 0, 0, 0.59, 0.52, 0.11);
    ball(wish, white, -0.39, -0.4, 0, 0.12);
    ball(wish, white, -0.58, -0.54, 0, 0.065);
    const icon = group(wish, 0, -0.27, 0.34);
    toy(icon, favorite(a.kind));
    icon.scale.setScalar(0.76);
    if (a.kind === 'dog') {
      icon.position.y = -0.1;
      icon.rotation.x = 0.48;
      icon.rotation.z = 0.32;
      ball(wish, 0x70cdd6, 0, 0, 0.06, 0.54, 0.47, 0.08);
    }
    if (a.kind === 'rabbit') {
      icon.position.x = -0.09;
      icon.scale.setScalar(0.65);
    }
    wish.traverse((m) => {
      m.castShadow = false;
      m.receiveShadow = false;
    });
    return { a, love, bubble, wish };
  });
  const glints = Array.from({ length: 12 }, (_, k) => {
    const b = ball(
      scene,
      new T.MeshBasicMaterial({ color: k % 2 ? 0xffff92 : 0xffef75 }),
      0,
      0,
      0,
      0.067,
    );
    b.castShadow = false;
    return b;
  });
  const beads = Array.from({ length: 5 }, () => ball(scene, 0xc9fcff, 0, 0, 0, 0.073));
  return (t, night, flowers, flow, portrait, center, unit) => {
    bloom.rotation.set(-0.75, portrait ? -PI / 2 : 0, 0, 'YXZ');
    bloom.visible = sprout.grown;
    const k = flowers.every(Boolean) ? Math.floor(t * 0.3) % 3 : flowers.indexOf(1);
    const [x, z] = garden[Math.max(0, k)];
    pinkBug(t, x + 0.63 * cos(t * 1.4), 1.64 + 0.18 * sin(t * 2.52), z + 0.38 * sin(t * 1.4), portrait);
    yellowBug(
      t + 2,
      -5.66 + 1.36 * cos(t * 0.74),
      2.71 + 0.47 * sin(t * 1.45),
      -2 + 0.32 * sin(t),
      portrait,
    );
    for (const { a, love, bubble, wish } of sprites) {
      const left = a.wish - t;
      wish.visible = left > 0 && !a.sleep;
      if (wish.visible) {
        const point = center(a);
        // Place picnic wishes outside the pair, keeping both faces visible.
        const room = 1.78 * unit;
        const side =
          point.x < room
            ? 1
            : point.x > innerWidth - room
              ? -1
              : a.wishSide || (point.x < innerWidth / 2 ? 1 : -1);
        const size = Math.min(1, left * 4, (2.35 - left) * 6);
        wish.position.copy(a.g.position);
        wish.position.x += 1.13 * side;
        wish.position.y += Math.min(1.99, (point.y / unit - 0.56) / 0.88 + 0.96) + 0.035 * sin(t * 5);
        wish.rotation.x = -0.49;
        wish.scale.set(size * side, size, size);
      }
      const lift = a.love - t;
      love.visible = lift > 0;
      if (love.visible) {
        love.position.copy(a.g.position);
        love.position.y += 2.58 - 0.55 * lift;
        love.rotation.set(-0.69, portrait ? -PI / 2 : 0, 0, 'YXZ');
        love.scale.setScalar(Math.min(1, lift * 3));
      }
      bubble.visible = !!a.sleep;
      if (a.sleep) {
        const r = 0.088 + 0.062 * sin(t * 3 + a.id);
        bubble.position.copy(a.g.position);
        bubble.position.addScalar(0.33);
        bubble.position.y += 0.86;
        bubble.scale.setScalar(r);
      }
    }
    for (const [k, b] of glints.entries()) {
      b.visible = night;
      if (night) {
        const a = (k * tau) / glints.length;
        b.position.set(
          6.57 * cos(a) + 0.49 * sin(k + t),
          1.06 + 0.61 * sin(k + t * 1.8),
          4.73 * sin(a) + 0.48 * cos(t),
        );
        b.scale.setScalar(0.045 + 0.029 * sin(4 * t + k));
      }
    }
    const stone = get('stone');
    for (const [k, b] of beads.entries()) {
      const phase = (t * 1.22 + k * 0.2) % 1;
      b.visible = flow > 0.2 || stone.z < -3;
      if (flow > 0.2)
        b.position.set(
          -0.65 + 0.34 * cos(PI * phase),
          -0.18 + 0.41 * sin(PI * phase),
          -1.57 + 0.73 * phase,
        );
      else b.position.set(-0.86 + 0.78 * cos(k * 2), -0.21 + phase * 1.56, -4.33 + 0.36 * sin(k * 2));
      b.scale.setScalar(0.09 * sin(phase * PI));
    }
  };
}

// Small discoveries in the spaces between the mapped destinations.
export function flowerTrails(scene, play) {
  const patches = [
    [-9, 7],
    [9, -8],
    [-19, -15],
    [19, 15],
    [26, -7],
    [-26, 8],
  ].map(([x, z], j) => {
    const color = [0xff789d, 0xb59aff, 0xffc34d][j % 3];
    const root = group(scene, x, 0, z);
    const flowers = Array.from({ length: 9 }, (_, k) => {
      const a = 2.4 * k,
        r = 0.62 * Math.sqrt(k);
      const f = blossom(root, k % 3 ? color : 0xfff0cf, sin(a) * r, 0.15, cos(a) * r, 0.3);
      bake(f).castShadow = false;
      return f;
    });
    return { x, z, root, flowers, fly: butterfly(root, color), start: -100, inside: false };
  });
  return (hero, t, portrait) => {
    for (const p of patches) {
      const dx = hero.x - p.x,
        dz = hero.z - p.z,
        d = Math.hypot(dx, dz);
      p.root.visible = d < 21;
      if (d > 4) p.inside = false;
      if (!p.root.visible) continue;
      if (!p.inside && d < 2.4 && t - p.start > 6) {
        p.start = t;
        p.inside = true;
        play('bird');
      }
      const age = t - p.start;
      const follow =
        T.MathUtils.smoothstep(age, 0, 1.1) *
        (1 - T.MathUtils.smoothstep(age, 3, 5)) *
        (1 - T.MathUtils.smoothstep(d, 7, 11));
      p.fly(
        t,
        follow * dx + 1.3 * sin(t * 2),
        0.72 + 1.35 * follow + 0.23 * cos(t * 4),
        follow * dz + 0.8 * cos(t * 2),
        portrait,
      );
      p.flowers.forEach((f, k) => {
        const phase = age - k * 0.1;
        const bloom =
          T.MathUtils.smoothstep(phase, 0, 0.36) * (1 - T.MathUtils.smoothstep(phase, 5, 6));
        f.scale.setScalar(0.39 + 0.73 * bloom);
        f.position.y = 0.11 + 0.17 * bloom;
        f.rotation.z = 0.18 * sin(t * 3 + k);
      });
    }
  };
}
