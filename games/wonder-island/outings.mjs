import {
  group,
  ball,
  box,
  tube,
  ring,
  bake,
  blossom,
  cream,
  coral,
  honey,
  teal,
  ink,
  wood,
  PI,
  cos,
  sin,
} from './toys.mjs';

// Index order also defines save ids. A pair's first two props work together.
export const outings = [
  ['⛄', '雪人坡', -38, -15, 0xd5f6ff, ['carrot', 'snowman', 'hat', 'ball', 'carrot']],
  ['🍵', '花园茶会', 38, -15, 0xffccce, ['pot', 'cup', 'cup', 'apple', 'basket']],
  ['🐚', '贝壳沙滩', -38, 15, 0xffdf94, ['spade', 'sand', 'shell', 'sand', 'shell']],
  ['🌟', '星光林', 38, 15, 0xa7aaec, ['star', 'moon', 'star', 'mushroom', 'lamp']],
  ['🍎', '苹果野餐地', -10, -24, 0xc7ed80, ['basket', 'apple', 'pear', 'carrot', 'honey']],
  ['🎈', '弹跳草坪', 10, 24, 0x85e3c5, ['ball', 'drum', 'mushroom', 'block', 'ball']],
];
export const pairs = { carrot: 'snowman', pot: 'cup', spade: 'sand', star: 'moon' };
const pine = 0x379985,
  snow = 0xfffcf4;
export function buildOutings(scene) {
  const props = [];
  for (const [icon, name, x, z, color, kinds] of outings) {
    const patch = group(scene, x, 0, z);
    const beach = icon === '🐚',
      frost = icon === '⛄',
      stars = icon === '🌟';
    ball(patch, color, 0, -0.045, 0, 5.76, 0.084, 4.1);
    for (const sign of [-1, 1]) {
      const dx = sign * 3.9;
      tube(patch, wood, dx, 0.76, -2.65, 0.19, 1.54);
      if (beach) {
        for (let k = 0; k < 7; k++) {
          const a = (k * PI * 2) / 7;
          ball(
            patch,
            pine,
            0.68 * sin(a) + dx,
            1.67,
            -2.65 + 0.68 * cos(a),
            0.37,
            0.17,
            0.96,
          ).rotation.y = a;
        }
        for (const s of [-1, 1]) ball(patch, 0xb56c40, dx + 0.2 * s, 1.35, -2.32, 0.24);
      } else {
        for (let k = 0; k < 3; k++) {
          const r = 1.12 - 0.18 * k;
          tube(patch, stars ? 0x675bb0 : pine, dx, 1.14 + k * 0.67, -2.65, 0.08, 1.46, r);
          if (frost) tube(patch, snow, dx, 1.39 + k * 0.67, -2.65, 0.06, 1.18, 0.86 * r);
        }
        if (icon === '🍎')
          for (let k = 0; k < 5; k++)
            ball(patch, coral, dx + 0.62 * cos(k * 3), 0.76 + k * 0.33, -2, 0.185);
      }
      for (let k = 0; k < 5; k++) {
        const bx = sign * (4 + 0.5 * cos(k * 4)),
          bz = k * 0.8 - 1.05;
        ball(patch, frost ? snow : beach ? 0xf4b963 : pine, bx, 0.13, bz, 0.5, 0.28, 0.44);
        if (!frost && !beach) blossom(patch, stars ? 0xffe885 : 0xff8da1, bx, 0.4, bz, 0.23);
      }
    }
    if (icon === '🍵' || icon === '🍎') {
      for (let k = 0; k < 7; k++)
        for (let l = 0; l < 4; l++)
          box(
            patch,
            (k + l) % 2 ? cream : 0xff9294,
            (k - 3) * 0.74,
            0.047,
            (l - 1) * 0.74,
            0.75,
            0.042,
            0.75,
            0.016,
          );
    }
    for (let k = 0; k < 9; k++) {
      const step = k * 0.83;
      const northSouth = Math.abs(z) > 20;
      ball(
        patch,
        cream,
        northSouth ? 0.35 * sin(k) : -Math.sign(x) * (5.65 + step),
        0.014,
        northSouth ? -Math.sign(z) * (3.9 + step) : 0.3 * sin(k),
        0.19,
        0.019,
        0.13,
      );
    }
    bake(patch);
    kinds.forEach((kind, k) =>
      props.push([kind, x + [-1.63, 1.6, 3, -2.85, 0.5][k], z + [0.95, 0.18, -1, -1.86, 2.96][k]]),
    );
  }
  return props;
}
function star(g, x, y, z, r) {
  for (let k = 0; k < 5; k++) {
    const a = k * PI * 0.4;
    ball(
      g,
      0xffc129,
      x + r * 0.38 * sin(a),
      y + r * 0.38 * cos(a),
      z,
      r * 0.32,
      r * 0.61,
      r * 0.28,
    ).rotation.z = -a;
  }
  for (const s of [-1, 1]) ball(g, ink, x + s * 0.2 * r, y, z + 0.3 * r, 0.065 * r);
}
export function makeProp(g, kind) {
  const surprise = group(g);
  switch (kind) {
    case 'snowman':
      ball(g, snow, 0, 0.45, 0, 0.59, 0.54, 0.55);
      ball(g, snow, 0, 1.16, 0, 0.49);
      ring(g, coral, 0, 0.86, 0, 0.39, 0.105).rotation.x = PI / 2;
      for (const s of [-1, 1]) {
        ball(g, ink, s * 0.18, 1.27, 0.44, 0.048);
        ball(g, 0xff9697, s * 0.31, 1.13, 0.37, 0.085, 0.04, 0.035);
        box(g, wood, s * 0.64, 0.57, 0, 0.1, 0.62, 0.1).rotation.z = -s * 0.94;
      }
      tube(g, teal, 0, 1.61, 0, 0.34, 0.38);
      tube(g, teal, 0, 1.48, 0, 0.48, 0.08);
      for (const y of [0.32, 0.59]) ball(g, ink, 0, y, 0.53, 0.048);
      tube(surprise, 0xff8129, 0, 1.15, 0.67, 0.018, 0.46, 0.115).rotation.x = PI / 2;
      break;
    case 'pot':
      ball(g, teal, 0, 0.4, 0, 0.51, 0.43, 0.46);
      ring(g, cream, -0.44, 0.45, 0, 0.27, 0.072);
      tube(g, teal, 0.51, 0.54, 0, 0.105, 0.66, 0.17).rotation.z = -0.81;
      ball(g, cream, 0, 0.8, 0, 0.32, 0.078, 0.32);
      ball(g, coral, 0, 0.91, 0, 0.097);
      blossom(g, cream, 0, 0.46, 0.43, 0.19).rotation.x = 0;
      break;
    case 'cup':
      tube(g, cream, 0, 0.28, 0, 0.4, 0.48, 0.26);
      tube(g, 0xf2cea4, 0, 0.525, 0, 0.344, 0.014);
      ring(g, coral, 0.39, 0.31, 0, 0.166, 0.049);
      tube(g, coral, 0, 0.06, 0, 0.47, 0.076);
      tube(surprise, 0xba6732, 0, 0.55, 0, 0.345, 0.027);
      for (let k = 0; k < 3; k++)
        ball(surprise, snow, 0.06 * cos(4 * k), 0.73 + k * 0.17, 0, 0.07, 0.105, 0.07);
      break;
    case 'spade':
      box(g, coral, -0.35, 0.15, 0, 0.52, 0.19, 0.54, 0.08);
      box(g, wood, 0.14, 0.26, 0, 0.72, 0.116, 0.116).rotation.z = 0.25;
      ring(g, teal, 0.62, 0.39, 0, 0.16, 0.057);
      break;
    case 'sand':
      ball(g, 0xe6a54d, 0, 0.18, 0, 0.71, 0.26, 0.6);
      for (const x of [-0.38, 0, 0.38]) {
        const h = x ? 0.62 : 1.05;
        tube(surprise, 0xffc362, x, h / 2 + 0.17, 0, 0.24, h, 0.3);
        for (let k = 0; k < 6; k++)
          box(
            surprise,
            0xffd176,
            x + 0.195 * cos((k * PI) / 3),
            h + 0.2,
            0.195 * sin((k * PI) / 3),
            0.119,
            0.18,
            0.119,
            0.02,
          );
      }
      ball(surprise, 0x9f5634, 0, 0.46, 0.27, 0.14, 0.23, 0.041);
      tube(surprise, wood, 0, 1.48, 0, 0.027, 0.6);
      box(surprise, coral, 0.19, 1.68, 0, 0.36, 0.21, 0.06);
      break;
    case 'shell':
      for (let k = -3; k <= 3; k++)
        ball(g, k % 2 ? 0xff908a : 0xffb49e, k * 0.105, 0.25, 0.02, 0.127, 0.38, 0.14).rotation.z =
          -k * 0.21;
      ball(surprise, 0xfff9ea, 0, 0.27, 0.26, 0.2);
      break;
    case 'star':
      star(g, 0, 0.46, 0, 0.5);
      break;
    case 'moon':
      for (let k = -7; k <= 7; k++) {
        const a = k * 0.29;
        ball(g, 0xffcc55, -0.52 * cos(a), 0.83 + 0.58 * sin(a), 0, 0.265 - 0.024 * Math.abs(k));
      }
      for (let k = -1; k <= 1; k++) ball(g, 0xeaf6ff, 0.33 * k, 0.25, 0, 0.39, 0.24, 0.38);
      star(surprise, 0.12, 0.94, 0, 0.38);
      break;
    default:
      g.remove(surprise);
      return false;
  }
  g.remove(surprise);
  bake(g);
  if (surprise.children.length) {
    bake(surprise);
    g.add(surprise);
    g.userData.surprise = surprise;
  }
  return true;
}
