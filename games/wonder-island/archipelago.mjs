import { group, tube, ball, ring, blossom, bake, cream, ink, sin, cos, PI, tau } from './toys.mjs';
import { edgeX, edgeZ } from './island.mjs';

// Append only. Each island adds three portable items after all mainland save IDs.
export const islands = [
  ['🐢', '海龟湾', -56, -15, 0x79e2b5, 'turtle', ['carrot', 'pear', 'shell']],
  ['🗼', '日出灯塔', 56, -15, 0xffcf7b, 'light', ['lamp', 'star', 'ball']],
  ['🐳', '泡泡泉', -56, 15, 0x8de4ea, 'spout', ['ball', 'shell', 'drum']],
  ['🐢', '珊瑚湾', 56, 15, 0xffaca3, 'turtle', ['apple', 'carrot', 'basket']],
  ['🗼', '北极灯塔', -10, -40, 0xc2bdff, 'light', ['moon', 'star', 'lamp']],
  ['🐳', '彩虹泉', 10, 40, 0xffbaca, 'spout', ['block', 'ball', 'can']],
];
export function ocean(p) {
  if (Math.abs(p.x) <= edgeX && Math.abs(p.z) <= edgeZ) return false;
  return !islands.some(([, , x, z]) => ((p.x - x) / 6.25) ** 2 + ((p.z - z) / 5.1) ** 2 <= 1);
}
export function floatie(g, k) {
  const band = group(g, 0, 0.36, 0);
  ring(band, [0xff775c, 0x45cbe6, 0xffc237][k % 3], 0, 0, 0, 0.74, 0.155).rotation.x = PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = (PI * i) / 2;
    ball(band, cream, 0.74 * sin(a), 0, 0.74 * cos(a), 0.19, 0.16, 0.16).rotation.y = a;
  }
  bake(band);
  band.visible = false;
  return band;
}
function turtle(g) {
  ball(g, 0x169f89, 0, 0.46, 0, 1, 0.64, 0.81);
  ball(g, 0x92db52, 0, 0.46, 0, 1.06, 0.17, 0.87);
  for (let i = 0; i < 6; i++)
    ball(g, 0x51c36d, 0.65 * sin((i * PI) / 3), 0.88, 0.5 * cos((i * PI) / 3), 0.25, 0.12, 0.22);
  ball(g, 0x92db52, 0, 1.07, 0, 0.35, 0.11, 0.29);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) ball(g, 0x5cbf77, x * 0.81, 0.17, z * 0.53, 0.35, 0.15, 0.24);
  const head = group(g, 0, 0.62, 0.92);
  ball(head, 0x9ee962, 0, 0, 0, 0.54, 0.51, 0.52);
  for (const s of [-1, 1]) {
    ball(head, ink, s * 0.22, 0.04, 0.46, 0.061, 0.088, 0.056);
    ball(head, 0xff937f, s * 0.34, -0.09, 0.39, 0.094, 0.056, 0.04);
  }
  ball(head, ink, 0, -0.092, 0.506, 0.066, 0.035, 0.024);
  bake(head);
  return head;
}
export function archipelago(scene) {
  const props = [],
    rocks = [];
  const regions = islands.map(([, , x, z, color, type, kinds]) => {
    const root = group(scene, x, 0, z),
      base = group(root);
    // Flat tops let the same movement code work on every shore.
    for (const [r, y, c] of [
      [7.54, -0.96, 0x8ef5df],
      [7.13, -0.85, 0xc3fff0],
      [6.52, -0.33, 0xffd27e],
      [6.29, 0.012, color],
    ]) {
      const land = tube(base, c, 0, y - 0.54, 0, r, 1.08, r + 0.36);
      land.scale.z = 0.82;
    }
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24;
      const u = 5.49 * sin(a),
        v = 4.38 * cos(a);
      ball(base, i % 2 ? cream : 0xffe7a2, u, 0.039, v, 0.16, 0.059, 0.11);
      if (i % 4 === 0) blossom(base, cream, u, 0.19, v, 0.22);
    }
    // Follow paired paw marks down to the water, then bobbing buoys across it.
    const side = Math.abs(x) > 45;
    const d = side ? -Math.sign(x) : -Math.sign(z);
    for (let i = 0; i < 16; i++) {
      const step = (side ? 6.9 : 5.9) + i * 0.91,
        shift = sin(i * 0.78) * 0.54;
      const dx = side ? d * step : shift,
        dz = side ? shift : d * step;
      if (i < 5) {
        ball(base, i % 2 ? cream : 0xff755a, dx, -0.91, dz, 0.24);
        ring(base, 0xd0fff8, dx, -0.962, dz, 0.37, 0.026).rotation.x = PI / 2;
      } else
        for (const sign of [-1, 1]) {
          const u = dx + (side ? 0 : sign * 0.18),
            v = dz + (side ? sign * 0.18 : 0);
          ball(base, 0xfff5be, u, 0.026, v, 0.138, 0.03, 0.125);
          for (const s of [-1, 1])
            ball(
              base,
              0xfff5be,
              u + (side ? -d * 0.17 : s * 0.08),
              0.026,
              v + (side ? s * 0.08 : -d * 0.17),
              0.058,
              0.03,
              0.06,
            );
        }
    }
    kinds.forEach((name, i) =>
      props.push([name, x + [-2.31, 2.42, 3.68][i], z + [1.52, 1.41, -0.68][i]]),
    );
    const landmark = group(root, 0, 0, -1.72);
    const pad = { x: x - 2.32, z: z - 1.39 };
    const button = group(root, -2.32, 0.07, -1.39);
    tube(button, cream, 0, 0, 0, 0.79, 0.094);
    tube(
      button,
      type === 'turtle' ? 0xff994a : type === 'light' ? 0xffca29 : 0x2bc1ed,
      0,
      0.075,
      0,
      0.65,
      0.1,
    );
    for (const s of [-1, 0, 1])
      ball(button, cream, s * 0.24, 0.14, -0.21 + 0.09 * Math.abs(s), 0.09, 0.04, 0.11);
    ball(button, cream, 0, 0.14, 0.17, 0.25, 0.04, 0.17);
    bake(button);
    const parts = group(landmark);
    let head, beam;
    if (type === 'turtle') {
      head = turtle(parts);
    } else if (type === 'light') {
      for (let j = 0; j < 4; j++)
        tube(
          parts,
          j % 2 ? cream : 0xfa6056,
          0,
          0.33 + j * 0.62,
          0,
          0.87 - 0.09 * j,
          0.64,
          0.96 - 0.09 * j,
        );
      tube(parts, 0x365575, 0, 2.54, 0, 0.91, 0.18);
      tube(parts, 0xffec84, 0, 3, 0, 0.49, 0.8);
      tube(parts, 0xff624d, 0, 3.66, 0, 0.09, 0.62, 0.88);
      ball(parts, 0xffc13f, 0, 4.06, 0, 0.18);
      beam = group(landmark, 0, 3, 0);
      for (let j = 0; j < 8; j++) ball(beam, 0xfff8bb, 0, 0, 0.72 + j * 0.46, 0.13 + j * 0.016);
      bake(beam);
    } else {
      ball(parts, 0x418dea, 0, 0.82, 0, 1.24, 0.92, 0.95);
      ball(parts, 0xc3faff, 0, 0.51, 0.31, 1.06, 0.53, 0.76);
      for (const s of [-1, 1]) {
        ball(parts, ink, s * 0.52, 0.9, 0.865, 0.09);
        ball(parts, 0xff9899, s * 0.69, 0.76, 0.81, 0.15, 0.082, 0.055);
        ball(parts, 0x418dea, s * 1.17, 0.53, 0, 0.41, 0.18, 0.21).rotation.z = s * 0.36;
      }
      ball(parts, ink, 0, 0.84, 0.996, 0.14, 0.076, 0.05);
      ring(parts, 0x3176ce, 0, 1.72, 0, 0.18, 0.06).rotation.x = PI / 2;
    }
    if (!head) bake(parts);
    const drops =
      type === 'spout'
        ? Array.from({ length: 15 }, () => ball(landmark, 0x8cecff, 0, 0, 0, 0.131))
        : null;
    rocks.push({ x, z: z - 1.72, r: type === 'spout' ? 1.19 : 1 });
    bake(base);
    return { x, z, root, type, head, parts, drops, button, beam, pad, end: -10, on: false };
  });
  function touch(near, t) {
    for (const r of regions)
      if (near(r.x, r.z - 1.72, r.beam ? 1.95 : 0.9, 1.14) || near(r.pad.x, r.pad.z, 0.13, 0.69)) {
        r.end = t + 3.4;
        r.on = false;
        return true;
      }
    return false;
  }
  function update(t, dt, items, held, packed, play, burst, viewX, viewZ, hero, immersive = false) {
    for (const r of regions) {
      r.root.visible = Math.abs(r.x - viewX) < 40 && Math.abs(r.z - viewZ) < 44;
      if (!r.root.visible) continue;
      const on =
        r.end > t ||
        items.some(
          (i) =>
            i !== held &&
            i !== packed &&
            !i.unused &&
            i.owner == null &&
            !i.eaten &&
            Math.hypot(i.x - r.pad.x, i.z - r.pad.z) < 0.79,
        );
      if (on && !r.on) {
        play(r.head ? 'bird' : r.beam ? 'chime' : 'water');
        burst(r.pad, undefined, 6, 0.49);
      }
      r.on = on;
      r.button.position.y = on ? -0.052 : 0.082 + 0.024 * sin(3 * t);
      const behind =
        !immersive && Math.abs(hero.x - r.x) < 1.65 && hero.z < r.z - 1.72 && hero.z > r.z - 9;
      r.parts.scale.y += ((behind ? 0.28 : 1) - r.parts.scale.y) * dt * 7;
      if (r.head) {
        const h = r.head;
        h.position.z += ((on ? 1.21 : 0.63) - h.position.z) * dt * 7;
        h.position.y = 0.63 + (on ? 0.37 + 0.14 * sin(6 * t) : 0.04 * sin(2 * t));
        h.rotation.y = on ? -0.53 + 0.29 * sin(t * 4) : 0.15 * sin(t * 2);
      } else if (r.beam) {
        r.beam.visible = on && !behind;
        r.beam.rotation.y = t * 2;
      } else
        r.drops.forEach((g, i) => {
          g.visible = on && !behind;
          const u = (t + i / 15) % 1;
          g.position.set(1.62 * u * sin(i * 4), 1.74 + u * (10 - 11 * u), 1.42 * u * cos(i * 4));
          g.scale.setScalar(0.16 - 0.09 * u);
        });
    }
  }
  return { props, rocks, touch, update };
}
