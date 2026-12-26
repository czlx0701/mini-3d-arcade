import {
  group,
  ball,
  box,
  tube,
  ring,
  blossom,
  bake,
  toy,
  cream,
  wood,
  ink,
  teal,
  honey,
  coral,
  PI,
  sin,
  cos,
  tau,
} from './toys.mjs';

export const paint = [0xf56272, 0x486feb, 0x5cb954, 0xffa923];
const white = 0xfffaf1,
  mint = 0x74d8c3,
  rose = 0xff8791,
  lilac = 0xa694eb;

export function star(g, x, y, z, r, c = honey) {
  for (let k = 0; k < 5; k++) {
    const a = (k * tau) / 5;
    ball(
      g,
      c,
      x + r * 0.37 * sin(a),
      y + r * 0.37 * cos(a),
      z,
      r * 0.32,
      r * 0.62,
      r * 0.27,
    ).rotation.z = -a;
  }
}
export function decor(scene, room) {
  const back = group(scene),
    floor = group(scene);
  const bath = room === 'bath',
    bed = room === 'bed';
  const color = bath ? 0x9fe8ef : bed ? 0xd0c0fd : 0xffda98;
  box(back, color, 0, 4, -0.35, 34, 13, 0.36);
  for (let x = -10; x <= 10; x++) {
    if (bath)
      for (let j = 0; j < 6; j++)
        box(back, (j + x) % 2 ? 0xc6f5fa : 0xe2ffff, x, 0.49 + j, -0.17, 0.98, 0.98, 0.08);
    else box(back, bed ? 0xe4d8ff : 0xffedbc, x, 3, -0.16, 0.39, 12, 0.04);
  }
  box(back, white, 0, 0.18, 0, 34, 0.35, 0.25);
  // A framed picture above the furniture.
  box(back, wood, 0, 3.22, 0, 2.87, 2.28, 0.23, 0.11);
  box(back, bed ? 0x425088 : 0x69cfe9, 0, 3.22, 0.15, 2.55, 1.99, 0.14, 0.06);
  ball(back, 0xffdf69, 0.56, 3.55, 0.24, 0.38, 0.38, 0.06);
  if (bed) {
    ball(back, 0x425088, 0.43, 3.67, 0.29, 0.33, 0.33, 0.045);
    for (let i = 0; i < 6; i++) star(back, -1 + i * 0.36, 3.4 + 0.39 * sin(i * 3), 0.27, 0.095, cream);
  }
  for (let k = -1; k <= 1; k++)
    ball(back, white, k * 0.28 - 0.56, 3.16, 0.28, 0.31, k ? 0.14 : 0.25, 0.082);
  for (const s of [-1, 1]) {
    ball(back, s > 0 ? mint : teal, s * 0.62, 2.51, 0.26, 0.64, 0.29, 0.04);
    const x = 3.58 * s;
    box(back, wood, x, 2.39, 0, 2.56, 0.16, 0.59);
    for (let k = -1; k <= 1; k++) {
      const px = x + k * 0.62;
      if (bath) {
        box(back, [rose, white, teal][k + 1], px, 2.84, 0.08, 0.49, 0.73, 0.37, 0.15);
        tube(back, cream, px, 3.26, 0.08, 0.128, 0.17);
        ball(back, honey, px, 2.89, 0.27, 0.11);
      } else if (k !== s) {
        box(back, [teal, coral, lilac][k + 1], px, 2.98, 0.09, 0.48, 1.02, 0.38, 0.05);
        for (const y of [2.63, 3.27]) box(back, white, px, y, 0.29, 0.48, 0.068, 0.02);
      } else {
        tube(back, coral, px, 2.7, 0.1, 0.32, 0.44, 0.22);
        for (const side of [-1, 1])
          ball(back, 0x57af55, px + side * 0.16, 3.18, 0.12, 0.15, 0.4, 0.14).rotation.z = -side * 0.54;
      }
    }
  }
  for (let k = -9; k <= 9; k++)
    box(
      floor,
      bath ? (k % 2 ? 0x86d9d9 : 0xa8e7de) : k % 2 ? 0xf4bd80 : 0xffce91,
      0,
      -0.14,
      1.4 * k,
      35,
      0.27,
      1.39,
      0.04,
    );
  ball(floor, cream, 0, 0.001, 1, 4.63, 0.042, 3.6);
  ball(floor, bath ? teal : bed ? lilac : rose, 0, 0.025, 1, 4.35, 0.041, 3.32);
  for (let k = 0; k < 24; k++)
    ball(
      floor,
      white,
      3.98 * sin((k * tau) / 24),
      0.064,
      1 + 2.94 * cos((k * tau) / 24),
      0.076,
      0.014,
      0.076,
    );
  bake(back);
  bake(floor);
  return { back, floor };
}

export function furniture(parent, name) {
  const g = group(parent);
  switch (name) {
    case 'sofa':
    case 'bed': {
      const bed = name === 'bed',
        c = bed ? wood : teal;
      for (const s of [-1, 1]) {
        box(g, wood, s * 1.49, 0.22, 0, 0.22, 0.44, 1.22);
        if (!bed) box(g, mint, s * 1.75, 0.72, 0, 0.45, 0.98, 1.91, 0.21);
      }
      box(g, c, 0, 0.57, 0, 3.76, 0.57, bed ? 2.58 : 1.88, 0.22);
      box(g, c, 0, 1.14, -0.87, 3.79, 1.61, 0.48, 0.23);
      box(g, bed ? white : mint, 0, 0.9, 0.18, 3.38, 0.4, bed ? 2.26 : 1.58, 0.19);
      if (bed) {
        box(g, 0xf5d3ed, 0, 1.23, -0.41, 2.39, 0.33, 0.92, 0.16);
        star(g, 0, 1.72, -0.6, 0.228);
      } else
        for (const s of [-1, 1]) {
          box(
            g,
            s > 0 ? 0xffb938 : 0xff8878,
            s * 1.12,
            1.46,
            -0.42,
            0.75,
            0.75,
            0.35,
            0.166,
          ).rotation.z = -s * 0.26;
          blossom(g, cream, s * 1.12, 1.46, -0.22, 0.2).rotation.x = 0;
        }
      break;
    }
    case 'quilt':
      box(g, lilac, 0, 0.28, 0, 3.43, 0.83, 1.15, 0.3);
      box(g, cream, 0, 0.71, -0.13, 3.35, 0.18, 0.43, 0.085);
      for (let k = -2; k <= 2; k++) star(g, k * 0.61, 0.38, 0.594, 0.154, k % 2 ? white : honey);
      break;
    case 'tub':
      for (const s of [-1, 1]) {
        box(g, white, s * 1.69, 0.64, 0, 0.31, 1.13, 1.94, 0.15);
        box(g, white, 0, 0.64, s * 0.91, 3.54, 1.13, 0.32, 0.15);
        ball(g, honey, 1.3 * s, 0.15, 0.79, 0.17);
      }
      box(g, 0xa1dedc, 0, 0.19, 0, 3.26, 0.27, 1.71, 0.1);
      box(g, mint, 0, 0.67, 1.06, 3.19, 0.72, 0.064, 0.03);
      for (let k = -2; k <= 2; k++) ball(g, white, 0.6 * k, 0.7, 1.1, 0.095, 0.095, 0.027);
      break;
    case 'tap':
      tube(g, honey, 0, 0.6, 0, 0.093, 1.24);
      box(g, honey, -0.31, 1.17, 0, 0.8, 0.21, 0.21, 0.09);
      tube(g, honey, -0.61, 1, 0, 0.14, 0.33);
      blossom(g, coral, 0, 1.43, 0, 0.335).rotation.x = 0;
      break;
    case 'water':
      box(g, 0x54ccf9, 0, 0.055, 0, 3.14, 0.13, 1.64, 0.055);
      for (let i = 0; i < 10; i++)
        ball(g, 0xe3fbff, 1.31 * sin(i * 2), 0.13, 0.54 * cos(i), 0.21, 0.06, 0.16);
      break;
    case 'soap':
      box(g, 0xf9628b, 0, 0.23, 0, 1.01, 0.44, 0.73, 0.19);
      blossom(g, cream, 0, 0.46, 0, 0.207).rotation.x = -PI / 2;
      break;
    case 'towel':
      for (let k = 0; k < 3; k++)
        box(g, k === 1 ? cream : 0xffb745, 0, 0.12 + k * 0.2, 0, 1.12, 0.23, 0.77, 0.115);
      box(g, cream, 0.26, 0.35, 0, 0.17, 0.72, 0.8, 0.06);
      break;
    case 'ducky':
      ball(g, honey, 0, 0.29, 0, 0.49, 0.33, 0.41);
      ball(g, 0xffda32, 0, 0.71, 0.07, 0.35);
      ball(g, coral, 0, 0.64, 0.41, 0.24, 0.09, 0.17);
      for (const s of [-1, 1]) {
        ball(g, ink, 0.15 * s, 0.77, 0.36, 0.049);
        ball(g, 0xffe459, 0.4 * s, 0.3, 0.1, 0.16, 0.2, 0.23);
      }
      break;
    case 'lamp':
      tube(g, wood, 0, 0.14, 0, 0.44, 0.23);
      tube(g, wood, 0, 0.68, 0, 0.084, 1.1);
      tube(g, 0xffb036, 0, 1.23, 0, 0.39, 0.75, 0.71);
      ball(g, cream, 0, 0.86, 0, 0.62, 0.14, 0.62);
      star(g, 0, 1.18, 0.57, 0.25, cream);
      break;
    case 'bearToy':
      for (const s of [-1, 1]) {
        ball(g, wood, s * 0.33, 1.06, 0, 0.2);
        ball(g, wood, s * 0.31, 0.38, 0, 0.15, 0.22, 0.14);
        ball(g, honey, s * 0.2, 0.156, 0.178, 0.155);
      }
      ball(g, 0xd48344, 0, 0.4, 0, 0.326, 0.352, 0.28);
      ball(g, 0xde9256, 0, 0.84, 0, 0.466, 0.41, 0.36);
      ball(g, cream, 0, 0.76, 0.29, 0.21, 0.156, 0.1);
      ball(g, ink, 0, 0.802, 0.39, 0.071, 0.055, 0.04);
      for (const s of [-1, 1]) ball(g, ink, s * 0.208, 0.895, 0.32, 0.049);
      break;
    case 'book':
      box(g, coral, 0, 0.14, 0, 1.13, 0.25, 0.87, 0.1);
      box(g, cream, 0, 0.16, 0.033, 1.04, 0.109, 0.85);
      star(g, 0, 0.275, 0, 0.26, cream);
      break;
    case 'pillow':
      box(g, 0xff9099, 0, 0.26, 0, 1.23, 0.52, 0.86, 0.23);
      blossom(g, white, 0, 0.52, 0, 0.244).rotation.x = -PI / 2;
      break;
    case 'paint':
      ball(g, cream, 0, 0.093, 0, 0.77, 0.125, 0.592);
      for (let i = 0; i < 4; i++)
        ball(
          g,
          paint[i],
          0.455 * sin((i * PI) / 2),
          0.212,
          0.32 * cos((i * PI) / 2),
          0.195,
          0.093,
          0.158,
        );
      break;
    case 'cube':
    case 'brick':
    case 'box':
      box(g, { brick: coral, cube: teal, box: honey }[name], 0, 0.42, 0, 0.86, 0.84, 0.86, 0.113);
      box(g, white, 0, 0.421, 0.422, 0.63, 0.611, 0.038);
      star(g, 0, 0.416, 0.461, 0.236, name === 'brick' ? teal : coral);
      break;
    default:
      toy(g, name);
      return g;
  }
  bake(g);
  return g;
}
