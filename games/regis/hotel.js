export function buildResort({
  T,
  scene,
  group,
  put,
  nav,
  box,
  mesh,
  ball,
  cyl,
  ring,
  tube,
  land,
  pi,
  cos,
  sin,
  white,
  red,
  gold,
  teal,
  ink,
  wood,
  pink,
}) {
  // The hotel and the promenade share deep verandas, brass fittings and tiled eaves.
  const structures = [],
    jets = group(scene, 32, 0, 10);
  {
    const sand = 0xf4d6a6,
      bronze = 0xd49240,
      rosewood = 0x703925,
      ivory = 0xfff4d4,
      jade = 0x176f73,
      shell = 0xffe4d3,
      glass = 0x356476;
    const sides = [-1, 1];
    function building(x, z, w) {
      const p = group(scene, x, 0, z);
      nav.block(x, z + 0.29, w + 0.42, 6.85);
      structures.push([p, x, z, w]);
      return p;
    }
    function profile(p, c, x, y, z, shape, d) {
      const g = new T.ExtrudeGeometry(shape, {
        depth: d,
        bevelEnabled: true,
        bevelSize: 0.018,
        bevelThickness: 0.02,
        bevelSegments: 1,
        curveSegments: 8,
      });
      return mesh(p, g, c, x, y, z);
    }
    function arch(p, c, x, y, z, w, h) {
      let r = w * 0.5;
      let a = new T.Shape();
      a.moveTo(-r, 0);
      a.lineTo(-r, h - r);
      a.absarc(0, h - r, r, pi, 0, true);
      a.lineTo(r, 0);
      a.closePath();
      profile(p, c, x, y, z, a, 0.068);
    }
    function roof(p, x, y, z, w, d, h, tile) {
      const g = group(p, x, y, z);
      box(g, rosewood, 0, -0.11, 0, w, 0.21, d);
      box(g, bronze, 0, -0.03, 0, w + 0.04, 0.065, d + 0.04);
      // Taper all four sides of each course, with a stepped tile lip.
      const n = 8;
      for (let i = 0; i < n; i++) {
        const b = new T.BoxGeometry(1, 1, 1),
          v = b.attributes.position;
        for (let k = 0; k < v.count; k++) {
          let a = v.getY(k) + 0.5,
            t = (i + a) / n;
          let inset = d * 0.89 * t + (a === 1 ? 0.17 : 0);
          v.setXYZ(
            k,
            v.getX(k) * (w - inset),
            a * (h / n + 0.045),
            v.getZ(k) * (d - inset),
          );
        }
        b.computeVertexNormals();
        mesh(g, b, tile, 0, (i * h) / n, 0);
      }
      box(g, rosewood, 0, h + 0.027, 0, w - d * 0.89 + 0.24, 0.14, d * 0.13);
      box(g, bronze, 0, h + 0.125, 0, w - d * 0.89 + 0.31, 0.07, 0.17);
    }
    function lantern(p, x, y, z, c) {
      cyl(p, rosewood, x, y + 0.34, z, 0.035, 0.62, 0.035, 8);
      ball(p, c, x, y, z, 0.205, 0.297, 0.205);
      for (const s of sides)
        cyl(p, bronze, x, y + s * 0.247, z, 0.147, 0.068, 0.147, 10);
      cyl(p, red, x, y - 0.356, z, 0.031, 0.16, 0.069, 8);
    }
    function planter(p, x, z, c) {
      cyl(p, 0xbd6542, x, 0.34, z, 0.26, 0.68, 0.443, 12);
      cyl(p, ivory, x, 0.583, z, 0.43, 0.088, 0.44, 12);
      for (let j = 0; j < 7; j++) {
        let a = (2 * pi * j) / 7;
        let f = group(p, x, 0.69, z);
        f.rotation.y = a;
        ball(
          f,
          j % 2 ? 0x329565 : 0x7ebf3b,
          0.211,
          0.239,
          0,
          0.105,
          0.44,
          0.146,
        ).rotation.z = -0.51 - (j % 2) * 0.38;
        if (j % 2 === 0)
          ball(f, c, 0.262, 0.564, 0, 0.097, 0.16, 0.097).rotation.z = -0.4;
      }
    }
    function column(p, x, y, z, h, c) {
      cyl(p, c, x, y + h / 2, z, 0.195, h, 0.164, 12);
      for (let k of [0, h - 0.285]) {
        cyl(p, sand, x, y + k + 0.143, z, 0.245, 0.286, 0.245, 12);
        cyl(p, bronze, x, y + k + 0.136, z, 0.257, 0.049, 0.257, 12);
      }
    }
    function bay(p, x, y, w) {
      // The recessed glazing sits well behind each balcony.
      box(p, rosewood, x, y + 1.36, 1.117, w - 0.12, 2.49, 0.135);
      for (let s of sides) {
        box(p, glass, x + s * w * 0.22, y + 1.34, 1.197, w * 0.41, 2.22, 0.036);
        box(
          p,
          0x7cadac,
          x + s * w * 0.22,
          y + 2.124,
          1.223,
          w * 0.39,
          0.46,
          0.028,
        );
        box(
          p,
          sand,
          x + s * w * 0.382,
          y + 1.347,
          1.279,
          w * 0.127,
          2.26,
          0.085,
        );
      }
      box(p, rosewood, x, y + 0.653, 2.69, w, 0.751, 0.113);
      box(p, bronze, x, y + 1.067, 2.69, w, 0.074, 0.149);
      for (let j = -2; j <= 2; j++)
        box(
          p,
          0xb77842,
          x + (j * w) / 5.5,
          y + 0.634,
          2.759,
          0.081,
          0.627,
          0.038,
        );
    }
    function lodge(x, z, w, floors, entry) {
      let p = building(x, z, w);
      let n = Math.round(w / 3.4),
        span = (w - 0.74) / n;
      const base = 3.57,
        level = 2.84;
      box(
        p,
        sand,
        0,
        (base + (floors - 1) * level) / 2,
        -0.94,
        w,
        base + (floors - 1) * level,
        4.02,
      );
      for (let j = 0; j < floors; j++) {
        let y = j ? base + level * (j - 1) : 0;
        let h = j ? level : base;
        box(p, ivory, 0, y + 0.081, 0, w + 0.23, 0.242, 6);
        box(p, bronze, 0, y + 0.046, 3.03, w + 0.22, 0.076, 0.066);
        for (let i = 0; i <= n; i++) {
          let u = (i - n / 2) * span;
          if (x !== 19 || j || Math.abs(u) > 0.1)
            column(p, u, y, 2.63, h, ivory);
          if (i === n) continue;
          if (j) bay(p, u + span / 2, y, span);
          else {
            const a = u + span / 2;
            arch(p, rosewood, a, 0.151, 1.16, span - 0.21, 3.18);
            arch(p, glass, a, 0.198, 1.251, span - 0.42, 2.965);
            box(p, bronze, a, 1.62, 1.35, 0.073, 2.84, 0.065);
            box(p, bronze, a, 2.22, 1.35, span - 0.516, 0.076, 0.068);
            lantern(p, a, 2.81, 2.47, 0xffcb60);
          }
        }
      }
      roof(
        p,
        0,
        base + (floors - 1) * level + 0.16,
        0,
        w + 0.94,
        7.02,
        1.88,
        0x784431,
      );
      // Bracketed porte-cochère with rolling luggage and a low reception desk.
      const front = group(p, entry - x, 0, 0);
      roof(front, 0, 3.66, 2.378, 6.87, 3.07, 0.96, 0x217578);
      // Open-front suite with a padded headboard, rolled towels and a striped runner.
      if (x === 19) {
        box(front, rosewood, 0, 1.11, 1.62, 3.82, 1.81, 0.18);
        for (let i = -5; i <= 5; i++) {
          const h = 1.46 + 0.29 * Math.cos(i * 0.35);
          box(front, jade, i * 0.321, 0.521 + h / 2, 1.797, 0.313, h, 0.204);
          ball(front, jade, i * 0.321, h + 0.51, 1.79, 0.158, 0.137, 0.112);
          ball(front, bronze, i * 0.321, 1.733, 1.922, 0.037);
        }
        box(front, rosewood, 0, 0.427, 2.53, 3.82, 0.472, 1.815);
        box(front, white, 0, 0.783, 2.53, 3.74, 0.32, 1.76);
        box(front, 0x34b6bc, 0, 0.965, 3.06, 3.78, 0.081, 0.568);
        box(front, jade, 0, 0.828, 3.399, 3.78, 0.361, 0.075);
        for (let s of sides) {
          const a = s * 0.834;
          ball(front, white, a, 1.209, 2.177, 0.777, 0.314, 0.278).rotation.x =
            -0.38;
          ball(front, gold, a, 1.132, 2.431, 0.342, 0.269, 0.126).rotation.z =
            s * 0.197;
          box(front, rosewood, s * 2.435, 0.619, 2.26, 0.836, 0.812, 0.739);
          cyl(front, bronze, s * 2.435, 1.329, 2.26, 0.09, 0.694);
          cyl(front, 0xffd987, s * 2.435, 1.751, 2.26, 0.355, 0.43, 0.226);
          ball(front, bronze, s * 2.435, 2.013, 2.26, 0.063);
          for (let j = 0; j < 5; j++)
            ball(
              front,
              ivory,
              s * (2.8 + 0.092 * j),
              1.762,
              1.709,
              0.088,
              1.63,
              0.145,
            );
          cyl(front, white, s * 0.142, 1.141, 3.064, 0.138, 0.497).rotation.x =
            pi / 2;
        }
        cyl(front, white, 0, 1.371, 3.064, 0.138, 0.477).rotation.x = pi / 2;
        return;
      }
      box(front, rosewood, 0, 0.63, 2.382, 4.73, 1.09, 0.85);
      for (let i = -6; i <= 6; i++)
        box(front, 0xaa6336, i * 0.349, 0.644, 2.815, 0.274, 0.85, 0.042);
      box(front, ivory, 0, 1.23, 2.383, 4.94, 0.186, 1.03);
      box(front, gold, 0, 0.22, 2.858, 4.74, 0.088, 0.04);
      cyl(front, bronze, -0.47, 1.361, 2.37, 0.217, 0.075);
      ball(front, gold, -0.47, 1.396, 2.37, 0.178, 0.153, 0.178);
      ball(front, rosewood, -0.47, 1.562, 2.37, 0.048);
      for (let s of sides) {
        planter(front, s * 2.841, 3.07, pink);
        lantern(front, s * 1.74, 2.848, 3.358, 0xffbe56);
        const u = s * 2.026;
        box(front, teal, u, 0.602, 3.25, 0.706, 0.871, 0.448);
        for (let m of sides) {
          box(front, bronze, u + m * 0.219, 0.606, 3.252, 0.075, 0.899, 0.47);
          ball(front, ink, u + m * 0.218, 0.114, 3.26, 0.098);
        }
        box(front, rosewood, u, 1.092, 3.25, 0.276, 0.115, 0.09);
      }
    }
    lodge(-16, -6, 21, 3, -9.528);
    lodge(-30, -6, 10, 4, -30);
    lodge(19, 10, 20.4, 3, 19);
    // The east courtyard is open on all four sides.
    const court = group(land, 32, 0, 10);
    nav.block(32, 10, 4.7, 4.7);
    cyl(court, rosewood, 0, 0.12, 0, 2.35, 0.22, 2.35, 48);
    cyl(court, ivory, 0, 0.29, 0, 2.23, 0.26, 2.32, 48);
    ring(court, bronze, 0, 0.44, 0, 2.2, 0.065);
    cyl(court, 0x38cdcc, 0, 0.43, 0, 2.12, 0.04, 2.12, 48);
    cyl(court, jade, 0, 0.94, 0, 0.48, 1, 0.24);
    cyl(court, ivory, 0, 1.47, 0, 0.29, 0.41, 1.01);
    ring(court, bronze, 0, 1.68, 0, 1, 0.05);
    cyl(court, 0x40dce2, 0, 1.68, 0, 0.96, 0.03);
    ball(court, gold, 0, 1.8, 0, 0.24);
    for (let i = 0; i < 8; i++) {
      const stream = group(jets);
      stream.rotation.y = (i * pi) / 4;
      tube(
        stream,
        0x6cdeee,
        [
          [0, 1.8, 0],
          [0, 2.37, 0.6],
          [0, 2.13, 1.1],
          [0, 0.45, 1.78],
        ],
        0.046,
      );
      for (let j = 0; j < 4; j++)
        ball(
          stream,
          0xdfffff,
          0.082 * sin(j * 3.8),
          0.47 + 0.07 * j,
          1.78 + 0.1 * cos(j * 4),
          0.076,
        );
    }
    for (const side of sides) {
      for (const z of [5.2, 14.8]) {
        const x = 32 + side * 4.5;
        planter(land, x, z, pink);
        nav.block(x, z, 1, 1);
      }
    }
    function crest(p, kind, c) {
      const sign = group(p, 0, 4.008, 3.859);
      for (const [z, r, k] of [
        [0, 0.948, bronze],
        [0.082, 0.886, ivory],
        [0.139, 0.803, c],
      ]) {
        cyl(sign, k, 0, 0, z, r, 0.086, r, 36).rotation.x = pi / 2;
      }
      const badge = group(sign, 0, 0, 0.205);
      if (kind === 0) {
        badge.rotation.z = -0.76;
        cyl(badge, ivory, 0, 0, 0, 0.041, 1.488);
        for (let j = -2; j <= 2; j++)
          box(
            badge,
            [gold, 0x82bd39, 0xffb583, 0x82bd39, gold][j + 2],
            0,
            0.232 * j,
            0.05,
            0.48,
            0.21,
            0.194,
          ).rotation.z = j * 0.073;
      } else if (kind === 1) {
        ball(badge, ivory, -0.12, 0, 0, 0.49, 0.32, 0.148);
        cyl(badge, gold, 0.433, 0, 0, 0.286, 0.393, 0, 4).rotation.z = pi / 2;
        ball(badge, ink, -0.34, 0.043, 0.131, 0.059);
        for (let j = 0; j < 3; j++)
          ball(badge, 0x7cddd2, 0.222 * j - 0.02, 0.296 + 0.148 * j, 0, 0.053);
      } else if (kind === 2) {
        ball(badge, ivory, 0, 0.018, 0, 0.522, 0.424, 0.17);
        cyl(badge, rosewood, 0, 0.31, 0.13, 0.025, 0.678).rotation.z = -0.61;
        ball(
          badge,
          0x68aa39,
          -0.204,
          0.352,
          0.16,
          0.278,
          0.108,
          0.051,
        ).rotation.z = -0.54;
        ball(badge, 0x82be3e, -0.054, 0.477, 0.16, 0.111, 0.239, 0.069);
        ball(badge, 0xdb9744, 0, 0.248, 0.159, 0.411, 0.073, 0.056);
      } else {
        const k = new T.Shape();
        k.moveTo(-0.443, -0.28);
        k.lineTo(-0.57, 0.302);
        k.lineTo(-0.247, 0.066);
        k.lineTo(0, 0.435);
        k.lineTo(0.247, 0.066);
        k.lineTo(0.57, 0.302);
        k.lineTo(0.443, -0.28);
        k.closePath();
        profile(badge, gold, 0, 0, 0, k, 0.097);
        box(badge, ivory, 0, -0.334, 0.062, 0.897, 0.094, 0.074);
        ball(badge, pink, 0, -0.043, 0.132, 0.101, 0.138, 0.058);
      }
    }
    function turret(p, x, z, h) {
      cyl(p, shell, x, h / 2, z, 0.907, h, 0.907, 20);
      for (let y of [0.35, h - 0.41, h - 0.19]) {
        cyl(p, 0xf6a6aa, x, y, z, 1, 0.16, 1.021, 20);
        cyl(p, gold, x, y + 0.104, z, 1.023, 0.055, 1.033, 20);
      }
      arch(p, 0x644483, x, h - 1.793, z + 0.907, 0.512, 1.091);
      for (let i = 0; i < 4; i++)
        cyl(
          p,
          0xe35180,
          x,
          h + 0.265 + 0.51 * i,
          z,
          1.142 - i * 0.277,
          0.542,
          0.796 - i * 0.264,
          20,
        );
      ball(p, gold, x, h + 2.117, z, 0.128);
      cyl(p, bronze, x, h + 2.434, z, 0.024, 0.665);
      box(p, red, x + 0.306, h + 2.612, z, 0.612, 0.317, 0.045);
    }
    function cafe(x, kind, c) {
      const p = building(x, 24, 9);
      box(p, ivory, 0, 0.084, 0, 9.17, 0.199, 6.34);
      box(p, kind === 3 ? shell : sand, 0, 1.704, -1, 8.91, 3.57, 4.17);
      for (let i = -1; i <= 1; i++) {
        arch(
          p,
          kind === 3 ? 0xc97487 : rosewood,
          i * 2.774,
          0.134,
          1.113,
          2.599,
          3.324,
        );
        arch(
          p,
          kind === 3 ? 0x84547a : glass,
          i * 2.774,
          0.21,
          1.204,
          2.284,
          2.991,
        );
        box(p, bronze, i * 2.774, 2.186, 1.307, 2.216, 0.071, 0.064);
        box(p, bronze, i * 2.774, 2.19, 1.32, 0.074, 1.59, 0.057);
      }
      box(p, kind === 3 ? shell : rosewood, 0, 0.68, 2.142, 8, 1.064, 0.791);
      for (let j = -10; j <= 10; j++)
        box(p, c, j * 0.371, 0.682, 2.572, 0.318, 0.825, 0.047);
      box(p, ivory, 0, 1.263, 2.114, 8.187, 0.171, 1.029);
      for (let s of sides) {
        column(p, s * 3.991, 0.131, 2.842, 3.399, ivory);
        planter(p, s * 3.966, 3.21, pink);
        lantern(p, s * 1.966, 2.568, 2.824, kind === 2 ? red : 0xffc956);
        for (let j = 0; j < 4; j++) {
          let u = s * (1.392 + j * 0.461),
            h = 0.366 + 0.087 * (j % 3);
          cyl(
            p,
            j % 2 ? c : 0xee9767,
            u,
            1.35 + h / 2,
            1.97,
            0.164,
            h,
            0.182,
            12,
          );
          cyl(p, ivory, u, 1.384 + h, 1.97, 0.187, 0.069, 0.187, 12);
        }
      }
      if (kind === 3) {
        for (const s of sides) {
          nav.block(29 + s * 4, 21, 2, 2);
          turret(p, s * 4, -3, 5.065);
          turret(p, s * 3.797, 2.528, 4.167);
        }
        box(p, shell, 0, 3.55, 0, 8.404, 0.551, 6.174);
        for (let i = -4; i <= 4; i++)
          box(p, shell, 0.709 * i, 4.003, 2.838, 0.449, 0.525, 0.51);
        turret(p, 0, -1.27, 5.33);
      } else {
        roof(
          p,
          0,
          3.678,
          0,
          9.82,
          7.174,
          kind === 2 ? 2.197 : 1.585,
          [0xa1482d, 0x168887, 0xd68431][kind],
        );
        if (kind === 0) {
          box(p, 0xac4c33, -2.81, 4.7, -0.739, 0.885, 2.875, 0.86);
          box(p, rosewood, -2.81, 6.142, -0.739, 1.161, 0.283, 1.051);
        }
      }
      for (let j = -7; j <= 7; j++) {
        const u = j * 0.563,
          k = j % 2 ? c : ivory;
        box(p, k, u, 3.358, 3.113, 0.563, 0.113, 1.312).rotation.x = 0.312;
        ball(p, k, u, 3.146, 3.739, 0.282, 0.177, 0.049);
      }
      crest(p, kind, c);
      for (let s of sides) table(x + s * 3, kind, c);
    }
    function table(x, kind, c) {
      nav.block(x, 28, 2, 3.52);
      const p = group(land, x, 0, 28);
      cyl(p, bronze, 0, 0.101, 0, 0.388, 0.111, 0.261);
      cyl(p, rosewood, 0, 0.545, 0, 0.118, 0.876, 0.108);
      cyl(p, c, 0, 0.832, 0, 1.005, 0.271, 0.991);
      cyl(p, ivory, 0, 0.978, 0, 1.016, 0.079);
      cyl(p, gold, 0, 0.924, 0, 1.019, 0.026);
      box(p, c, 0, 1.025, 0, 0.354, 0.018, 1.922);
      for (let s of sides) {
        cyl(p, wood, 0, 0.278, s * 1.31, 0.315, 0.521, 0.381);
        cyl(p, c, 0, 0.564, s * 1.31, 0.41, 0.114, 0.412);
        cyl(p, ivory, 0, 0.607, s * 1.31, 0.419, 0.034);
        const q = group(p, s * 0.492, 1.067, 0);
        cyl(q, bronze, 0, 0, 0, 0.321, 0.056, 0.39);
        cyl(q, white, 0, 0.045, 0, 0.379, 0.05);
        if (kind === 3) {
          for (let j = 0; j < 4; j++)
            cyl(
              q,
              j % 2 ? white : 0xf29080,
              0,
              0.122 + j * 0.081,
              0,
              0.235,
              0.081,
            );
          ball(q, red, 0, 0.447, 0, 0.102, 0.135, 0.096);
        } else if (kind === 1) {
          ball(q, 0xfa633b, 0, 0.179, 0, 0.192, 0.14, 0.168);
          for (let a of sides) {
            ball(q, red, a * 0.222, 0.204, 0, 0.085, 0.08, 0.098);
            ball(q, ink, a * 0.073, 0.306, 0.073, 0.034);
          }
        } else if (kind === 2) {
          ball(q, white, -0.071, 0.071, 0, 0.217, 0.204, 0.213);
          for (let j = 0; j < 3; j++)
            ball(
              q,
              0xf8a62b,
              0.162,
              0.128,
              j * 0.139 - 0.128,
              0.096,
              0.072,
              0.071,
            );
        } else {
          cyl(q, gold, 0, 0.171, 0, 0.12, 0.496).rotation.z = 1.263;
          ball(q, 0x75a63c, 0.191, 0.144, 0.109, 0.137, 0.044, 0.083);
        }
      }
    }
    cafe(-25, 0, 0xde4528);
    cafe(-9, 1, 0x008393);
    cafe(5, 2, 0xf28817);
    cafe(29, 3, 0xed557c);
  }

  return { structures, jets };
}
