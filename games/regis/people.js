export function buildGuests({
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
  cars,
  kart,
}) {
  // Pocket-sized resort guests. Heads and limbs pivot independently of the walk collider.
  const girl = group(),
    feet = [],
    hair = 0x4a221b,
    skin = 0xffbf8c;
  const { pets, animatePeople } = (() => {
    const soft = new T.SphereGeometry(1, 22, 16),
      eyes = [],
      arms = [],
      ears = [],
      heads = [];
    const oval = (p, c, x, y, z, a, b = a, d = a) =>
      mesh(p, soft, c, x, y, z, a, b, d);
    const coral = 0xf03845,
      cream = 0xfff4d4,
      espresso = 0x301922,
      honey = 0xffc544;
    const joint = (p, x, y, z) => {
      const m = group(p, x, y, z);
      m.userData.animated = true;
      return m;
    };
    // Shape hems and woven hat edges as scalloped surfaces of revolution.
    function turn(p, c, profile, pleat = 0) {
      const geo = new T.LatheGeometry(
        profile.map((v) => new T.Vector2(...v)),
        72,
      );
      const xyz = geo.attributes.position;
      if (pleat) {
        for (let i = 0; i < xyz.count; i++) {
          const f = 1 + pleat * cos(12 * Math.atan2(xyz.getX(i), xyz.getZ(i)));
          xyz.setXYZ(i, xyz.getX(i) * f, xyz.getY(i), xyz.getZ(i) * f);
        }
        geo.computeVertexNormals();
      }
      return mesh(p, geo, c, 0, 0, 0);
    }
    function blossom(p, x, y, z, r, c = white) {
      const flower = group(p, x, y, z);
      for (let j = 0; j < 5; j++) {
        const t = (j * 2 * pi) / 5;
        ball(
          flower,
          c,
          r * 0.55 * sin(t),
          r * 0.55 * cos(t),
          0,
          0.337 * r,
          0.525 * r,
          0.2 * r,
        ).rotation.z = -t + 0.2;
      }
      ball(flower, 0xffa30d, 0, 0, r * 0.16, 0.34 * r);
      return flower;
    }
    function bow(p, c, x, y, z, scale) {
      const b = group(p, x, y, z);
      for (let s of [-1, 1]) {
        ball(b, c, s * 0.116, 0.016, 0, 0.127, 0.094, 0.065).rotation.z =
          s * 0.25;
        ball(b, c, s * 0.078, -0.104, 0, 0.059, 0.134, 0.034).rotation.z =
          s * 0.44;
      }
      ball(b, honey, 0, 0, 0.046, 0.063);
      b.scale.setScalar(scale);
      return b;
    }
    function gaze(p, index, x, y, z, scale) {
      const pair = joint(p, 0, y, z);
      eyes[index] = pair;
      for (let s of [-1, 1]) {
        const m = group(pair, s * x, 0, 0);
        m.rotation.y = 0.31 * s;
        m.scale.setScalar(scale);
        ball(m, 0xfff6e9, 0, -0.005, 0, 0.094, 0.122, 0.047);
        ball(m, espresso, 0, 0.007, 0.013, 0.09, 0.121, 0.051);
        ball(m, 0xa34d25, 0, -0.042, 0.047, 0.066, 0.066, 0.021);
        ball(m, 0x20141f, 0, 0.021, 0.047, 0.07, 0.085, 0.031);
        ball(m, 0xffffff, -0.024, 0.061, 0.078, 0.031);
        ball(m, white, 0.038, -0.034, 0.072, 0.014);
        if (!index)
          ball(
            m,
            espresso,
            s * 0.077,
            0.085,
            0.018,
            0.018,
            0.048,
            0.02,
          ).rotation.z = -s * 0.86;
      }
    }
    function pet(i, fur, accent) {
      const p = group(),
        head = joint(p, 0, 1.064, 0);
      heads.push(head);
      oval(p, fur, 0, 0.459, 0, 0.43, 0.49, 0.378);
      ball(p, cream, 0, 0.442, 0.203, 0.338, 0.392, 0.21);
      oval(head, fur, 0, 0.024, 0.01, 0.613, 0.532, 0.509);
      if (i === 2) {
        // Pale blaze, cinnamon tabby stripes and a curved tail.
        tube(
          p,
          fur,
          [
            [0, 0.25, -0.28],
            [0.356, 0.228, -0.36],
            [0.59, 0.48, -0.31],
            [0.587, 0.768, -0.39],
          ],
          0.087,
        );
        ball(p, cream, 0.587, 0.768, -0.39, 0.09);
        for (let j = -1; j <= 1; j++)
          ball(
            head,
            0xbc5718,
            j * 0.103,
            0.409,
            0.344,
            0.036,
            j ? 0.081 : 0.106,
            0.035,
          ).rotation.x = -0.85;
      } else ball(p, i ? fur : white, 0, 0.395, -0.39, 0.165);
      for (let s of [-1, 1]) {
        const ear = joint(
          head,
          s * (i === 0 ? 0.248 : 0.38),
          i === 0 ? 0.377 : 0.32,
          0,
        );
        ears.push({ ear, s, i });
        if (i === 2) {
          const triangle = [
            [0, -0.125],
            [0.216, 0],
            [0.165, 0.137],
            [0.057, 0.308],
            [0.025, 0.326],
            [0, 0.33],
          ];
          turn(ear, fur, triangle);
          ball(ear, 0xff9083, 0, 0.102, 0.139, 0.091, 0.129, 0.029).rotation.x =
            -0.446;
        } else {
          const h = i ? 0.202 : 0.414,
            w = i ? 0.215 : 0.156;
          oval(ear, fur, 0, h * 0.66, 0, w, h, 0.145);
          ball(
            ear,
            i ? 0x804028 : 0xff9aa1,
            0,
            h * 0.739,
            0.089,
            w * 0.606,
            h * 0.74,
            0.066,
          );
        }
        ball(p, fur, s * 0.396, 0.442, 0.149, 0.139, 0.226, 0.144).rotation.z =
          s * 0.435;
        ball(p, fur, s * 0.226, 0.157, 0.188, 0.203, 0.154, 0.219);
        ball(p, cream, s * 0.226, 0.159, 0.346, 0.14, 0.1, 0.091);
        ball(
          head,
          0xff9582,
          s * 0.362,
          -0.064,
          0.409,
          0.077,
          0.041,
          0.031,
        ).rotation.y = 0.595 * s;
        oval(head, cream, s * 0.062, -0.081, 0.49, 0.109, 0.085, 0.054);
        if (i === 2)
          for (let j = 0; j < 2; j++)
            ball(
              head,
              wood,
              s * 0.438,
              -0.08 * j,
              0.39,
              0.12,
              0.012,
              0.012,
            ).rotation.z = s * (0.12 - j * 0.19);
      }
      gaze(head, i + 1, 0.231, 0.049, 0.471, 0.817);
      ball(head, espresso, 0, -0.051, 0.553, 0.052, 0.036, 0.026);
      tube(
        head,
        espresso,
        [
          [-0.064, -0.121, 0.54],
          [0, -0.139, 0.542],
          [0.064, -0.121, 0.54],
        ],
        0.011,
      );
      ring(p, accent, 0, 0.664, 0, 0.379, 0.079).scale.y = 0.91;
      bow(p, accent, 0, 0.6, 0.42, 0.796);
      if (i === 0) blossom(head, 0.365, 0.378, 0.277, 0.121);
      return p;
    }
    const pets = [
      pet(0, 0xfffbef, 0xf44168),
      pet(1, 0xc97b3f, teal),
      pet(2, 0xffa02f, 0x3299ff),
    ];
    pets[0].position.set(2.1, 0, 4.5);
    pets[1].position.set(-12, 0, -1.2);
    pets[2].position.set(3.7, 0, 31.48);
    for (const s of [-1, 1]) {
      const f = joint(girl, s * 0.164, 0.542, 0);
      feet.push(f);
      cyl(f, skin, 0, -0.161, 0, 0.098, 0.421);
      cyl(f, cream, 0, -0.315, 0, 0.108, 0.144);
      ring(f, cream, 0, -0.255, 0, 0.107, 0.023);
      ball(f, 0xac3134, 0, -0.468, 0.045, 0.151, 0.074, 0.201);
      oval(f, coral, 0, -0.414, 0.053, 0.151, 0.098, 0.205);
      ball(f, cream, 0, -0.365, 0.129, 0.133, 0.041, 0.045);
      ball(f, honey, 0, -0.35, 0.171, 0.033);
      const arm = joint(girl, s * 0.28, 0.97, 0);
      arms.push(arm);
      oval(arm, skin, 0, -0.17, 0, 0.095, 0.214, 0.101);
      ball(arm, skin, 0, -0.351, 0.014, 0.108, 0.117, 0.109);
      ball(arm, skin, -s * 0.067, -0.304, 0.077, 0.046);
      ball(arm, cream, 0, -0.053, 0, 0.137, 0.146, 0.135);
      ring(arm, coral, 0, -0.141, 0, 0.108, 0.021);
    }
    oval(girl, coral, 0, 0.87, 0, 0.302, 0.296, 0.241);
    turn(
      girl,
      coral,
      [
        [0, 0.348],
        [0.414, 0.348],
        [0.448, 0.363],
        [0.45, 0.396],
        [0.429, 0.472],
        [0.287, 0.715],
        [0.268, 0.825],
        [0, 0.845],
      ],
      0.034,
    ).scale.z = 0.91;
    turn(
      girl,
      white,
      [
        [0.449, 0.381],
        [0.454, 0.397],
        [0.448, 0.425],
      ],
      0.034,
    ).scale.z = 0.91;
    for (let j = 0; j < 12; j++) {
      const b = group(girl);
      b.rotation.y = (j * pi) / 6;
      blossom(b, 0, 0.503, 0.395, 0.045, cream).rotation.x = -0.416;
    }
    ring(girl, honey, 0, 0.763, 0, 0.292, 0.035).scale.y = 0.86;
    bow(girl, coral, 0, 0.753, -0.273, 1.1).rotation.y = pi;
    for (let s of [-1, 1])
      ball(girl, cream, s * 0.099, 1.002, 0.199, 0.125, 0.092, 0.041);
    const head = joint(girl, 0, 1.585, 0);
    oval(head, hair, 0, 0.027, -0.102, 0.583, 0.575, 0.502);
    oval(head, skin, 0, 0, 0.047, 0.538, 0.523, 0.495);
    gaze(head, 0, 0.199, 0.002, 0.498, 1);
    for (let s of [-1, 1]) {
      ball(head, skin, s * 0.525, -0.045, 0.037, 0.079, 0.104, 0.093);
      ball(head, coral, s * 0.534, -0.122, 0.117, 0.037);
      ball(
        head,
        0xff8675,
        s * 0.31,
        -0.107,
        0.44,
        0.079,
        0.04,
        0.02,
      ).rotation.y = s * 0.62;
      ball(
        head,
        hair,
        s * 0.211,
        0.164,
        0.484,
        0.067,
        0.016,
        0.013,
      ).rotation.z = 0.06 * s;
      oval(head, hair, s * 0.45, 0.187, 0.223, 0.127, 0.312, 0.164).rotation.z =
        s * 0.23;
      const bun = group(head, 0.464 * s, -0.223, -0.226);
      oval(bun, hair, 0, 0, 0, 0.19, 0.205, 0.218);
      oval(bun, 0x652d1d, s * 0.047, -0.089, -0.014, 0.169, 0.178, 0.161);
      oval(bun, hair, s * 0.008, -0.184, 0.019, 0.131, 0.128, 0.122);
      bow(bun, coral, 0.059 * s, 0.085, 0.147, 0.64).rotation.z = 0.65 * s;
    }
    oval(head, hair, -0.188, 0.322, 0.35, 0.318, 0.156, 0.147).rotation.z =
      0.412;
    oval(head, hair, 0.246, 0.322, 0.358, 0.237, 0.129, 0.136).rotation.z =
      -0.57;
    ball(head, 0xff9f6c, 0, -0.083, 0.535, 0.03, 0.023, 0.019);
    ball(head, 0x6b242c, 0, -0.162, 0.514, 0.078, 0.057, 0.012);
    ball(head, 0xff766a, 0, -0.185, 0.524, 0.049, 0.025, 0.009);
    oval(head, hair, 0, 0.366, 0.116, 0.476, 0.206, 0.323);
    const hat = joint(head, 0, 0.433, -0.044);
    hat.rotation.x = -0.115;
    turn(hat, 0xffcf67, [
      [0, -0.05],
      [0.527, -0.046],
      [0.782, -0.067],
      [0.806, -0.042],
      [0.798, -0.018],
      [0.578, 0.032],
      [0.532, 0.066],
      [0.503, 0.211],
      [0.456, 0.31],
      [0.362, 0.374],
      [0.216, 0.398],
      [0, 0.408],
    ]);
    ring(hat, 0xf29b30, 0, -0.041, 0, 0.798, 0.015);
    for (let j = 0; j < 4; j++)
      ring(hat, 0xe9a343, 0, 0.015 - j * 0.011, 0, 0.638 + j * 0.041, 0.007);
    turn(hat, coral, [
      [0.549, 0.061],
      [0.542, 0.105],
      [0.507, 0.22],
    ]);
    bow(hat, coral, 0, 0.115, -0.53, 1.05).rotation.y = pi;
    const corsage = group(hat, 0.348, 0.137, 0.424);
    corsage.rotation.y = 0.661;
    for (let s of [-1, 1])
      ball(
        corsage,
        0x25925d,
        s * 0.132,
        0.016,
        0,
        0.063,
        0.131,
        0.052,
      ).rotation.z = -s * 1.074;
    blossom(corsage, 0, 0, 0.052, 0.148);
    girl.position.z = 6;
    for (let o of [girl, ...pets, ...cars, kart])
      o.traverse((m) => (m.castShadow = false));
    function animatePeople(t, moving, ride, elapsed, floating) {
      hat.visible = ride !== "rest";
      const slide = ride === "slide" && elapsed > 1.65;
      head.rotation.z = 0.049 * sin(t * 1.56);
      head.rotation.y = moving ? 0 : 0.093 * sin(t * 1.13);
      head.rotation.x = slide ? -0.16 : 0.036 * cos(t * 1.88);
      arms.forEach((arm, i) => {
        const side = i ? 1 : -1;
        arm.rotation.z =
          side * (slide ? 2.37 : floating ? 0.95 : 0.289 + 0.052 * sin(t * 2));
        arm.rotation.x =
          ride === "kart"
            ? -1.15
            : moving
              ? -0.635 * sin(t * 12 + i * pi)
              : -0.167;
      });
      eyes.forEach((pair, i) => {
        const d = ((t + i * 1.51) % (3.98 + 0.21 * i)) - 2.7;
        pair.scale.y =
          !i && ride === "rest"
            ? 0.08
            : Math.max(0.077, Math.min(1, Math.abs(d) * 10));
      });
      ears.forEach(
        ({ ear, s, i }) =>
          (ear.rotation.z =
            -s * ((i ? 0.41 : 0.216) + 0.087 * sin(t * 3.22 + s + i))),
      );
      heads.forEach((h, i) => (h.rotation.z = 0.096 * sin(t * 1.73 + i)));
    }
    return { pets, animatePeople };
  })();

  return { girl, feet, hair, skin, pets, animatePeople };
}
