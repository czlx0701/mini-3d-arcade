import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// Original models. Compare the pale fingertips of Metacarcinus magister
// with the heavy black-tipped claws of Cancer productus.
export function buildCrab(rock) {
  const pos = [],
    colors = [],
    indices = [];
  const up = new T.Vector3(0, 1, 0);
  const shell = rock ? 0xa52e20 : 0x694044,
    leg = rock ? 0xc44526 : 0xd99758,
    joint = rock ? 0xfa9851 : 0xffe3bb,
    tip = rock ? 0x221722 : 0xfff6d5;
  function part(g, c, x, y, z, q, rough = 0) {
    const offset = pos.length / 3,
      p = g.attributes.position,
      color = new T.Color(c);
    for (let i = 0; i < p.count; i++) {
      const a = new T.Vector3().fromBufferAttribute(p, i);
      if (q) a.applyQuaternion(q);
      const noise = Math.sin(a.x * 212 + a.y * 416) * Math.sin(a.z * 327);
      a.multiplyScalar(1 + rough * noise * 0.024);
      pos.push(a.x + x, a.y + y, a.z + z);
      const f = (0.89 + rough * 0.33 * noise) * (a.y < 0 ? 0.78 : 1);
      colors.push(color.r * f, color.g * f, color.b * f);
    }
    for (const j of g.index.array) indices.push(offset + j);
    g.dispose();
  }
  function oval(c, x, y, z, w, h, d, detail = 8) {
    part(
      new T.SphereGeometry(1, detail, Math.max(5, detail / 2)).scale(w, h, d),
      c,
      x,
      y,
      z,
      null,
      detail >= 16 ? 1 : 0,
    );
  }
  function segment(c, a, b, r, s) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const q = new T.Quaternion().setFromUnitVectors(up, v.clone().normalize());
    part(
      new T.CylinderGeometry(s, r, v.length(), 7),
      c,
      ...a.map((n, i) => (n + b[i]) / 2),
      q,
    );
  }
  const w = rock ? 0.254 : 0.237;
  oval(joint, 0, -0.018, 0, w * 0.95, 0.067, 0.167);
  oval(shell, 0, 0.016, 0, w, 0.091, 0.178, 40);
  for (const side of [-1, 1]) {
    const point = (x, y, z) => [x * side, y, z];
    for (let i = 0; i < 9; i++) {
      const a = 0.3 + i * 0.145,
        x = w * Math.sin(a),
        z = 0.173 * Math.cos(a);
      segment(
        shell,
        point(x * 0.94, 0.02, z),
        point(x * 1.08, 0.022, z + 0.017),
        0.022,
        0.001,
      );
    }
    oval(0x170f0b, ...point(0.078, 0.04, 0.171), 0.017, 0.015, 0.014);
    oval(0xffecc2, ...point(0.079, 0.048, 0.181), 0.005, 0.004, 0.004);
    for (let i = 0; i < 4; i++) {
      const z = 0.064 - 0.067 * i,
        reach = 0.49 - i * 0.029;
      const a = point(0.15, -0.04, z),
        b = point(0.32 - 0.018 * i, 0.028, z * 1.64),
        c = point(reach, -0.036, z * 2.1 - 0.024),
        d = point(reach - 0.028, -0.142, z * 2.28 - 0.045);
      segment(leg, a, b, 0.032, 0.024);
      oval(joint, ...b, 0.024, 0.024, 0.024);
      segment(leg, b, c, 0.024, 0.014);
      segment(joint, c, d, 0.014, 0.001);
    }
    const elbow = point(0.328, -0.008, 0.172),
      wrist = point(0.261, 0.023, 0.255);
    segment(shell, point(0.159, -0.032, 0.074), elbow, 0.047, 0.052);
    segment(leg, elbow, wrist, 0.053, 0.044);
    const h = rock ? 0.068 : 0.048;
    oval(leg, ...point(0.208, 0.02, 0.266), 0.104, h, 0.061, 18);
    segment(
      leg,
      point(0.186, 0.01, 0.273),
      point(0.096, -0.004, 0.305),
      h * 0.66,
      0.024,
    );
    segment(
      tip,
      point(0.101, -0.004, 0.305),
      point(0.044, 0.007, 0.314),
      0.026,
      0.003,
    );
    segment(
      shell,
      point(0.174, 0.052, 0.281),
      point(0.087, 0.057, 0.299),
      h * 0.44,
      0.018,
    );
    segment(
      tip,
      point(0.092, 0.057, 0.299),
      point(0.042, 0.025, 0.314),
      0.019,
      0.002,
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.49 }),
  );
}

// Pick permanent sandy runs around reef edges, in patch-local coordinates.
// Reserve room for every foot and antenna through the whole walking cycle.
export function seedBottom(pool, crowns, cx, cz) {
  const occupied = [];
  for (const animal of pool) animal.mesh.visible = false;
  const counts = { dungeness: 0, rockcrab: 0, bluecrab: 0, prawn: 0 };
  const keys = Object.keys(counts);
  const groups = keys.map((key) => pool.filter((a) => a.key === key));
  function place(key, x, z, i, j) {
    const group = groups[key],
      entry = group[counts[keys[key]]];
    if (!entry) return;
    const margin = key === 3 ? 0.72 : 0.84;
    if (
      crowns.some(
        (c) => (c.x - x) ** 2 + (c.z - z) ** 2 < (c.radius + margin) ** 2,
      )
    )
      return;
    if (
      occupied.some(
        (o) => (x - o.x) ** 2 + (z - o.z) ** 2 < (key === 3 ? 0.83 : 1.45),
      )
    )
      return;
    occupied.push({ x, z });
    counts[keys[key]]++;
    Object.assign(entry, { x, z, seed: i * 2.4 + j * 1.73 });
    entry.mesh.visible = true;
  }
  // Hand-place a few encounters along the entrance channel. Hold their
  // coordinates fixed when the local origin rolls into a neighbouring patch.
  if (Math.abs(cx) <= 2 && Math.abs(cz + 1) <= 2) {
    place(0, -0.45 - cx * 5, -2.38 - cz * 5, 0, 0);
    place(1, 0.42 - cx * 5, -3.77 - cz * 5, 0, 2);
    place(2, -0.46 - cx * 5, -5.26 - cz * 5, 0, 4);
    place(3, -0.55 - cx * 5, -3.91 - cz * 5, 0, 1.98);
    place(3, 0.48 - cx * 5, -2.1 - cz * 5, 0, 1.84);
    place(3, 0.48 - cx * 5, -5.83 - cz * 5, 0, 2.02);
  }
  // Traverse from the centre out, including the shallows at the entry point.
  for (let r = 0; r <= 5; r++)
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        const i = Math.round((cx * 5) / 3) + a,
          j = Math.round((cz * 5) / 3) + b;
        const x = i * 3 - cx * 5,
          z = j * 3 - cz * 5 - 2.65;
        const k = (((i + 2 * j) % 3) + 3) % 3;
        for (let n = 0; n < 2; n++) {
          const before = occupied.length;
          for (let t = 0; t < 12 && before === occupied.length; t++) {
            const angle = t * 2.4 + i * 1.3 + j * 2 + n * 3;
            const d = n ? 1.32 + 0.05 * t : 0.13 * t;
            place(
              n ? 3 : k,
              x + d * Math.cos(angle),
              z + d * Math.sin(angle),
              i,
              j + n * 0.5,
            );
          }
        }
      }
}
export function walkBottom(a, t, shift, bedHeight, x, z) {
  const { mesh, key, seed } = a,
    shrimp = key === "prawn";
  if (!mesh.visible) return;
  const time = t * (0.69 + 0.12 * Math.sin(seed)) + seed;
  a.phase.value = time;
  const dx =
    (shrimp ? 0.22 : 0.29) * Math.sin(time + 0.24 * Math.sin(2 * time));
  const dz = (shrimp ? 0.12 : 0.035) * Math.cos(time * 0.82);
  const px = a.x + shift.x + dx,
    pz = a.z + shift.y + dz;
  const y = bedHeight(x + px, z + pz) + (mesh.userData.bottom || 0.13);
  mesh.position.set(
    px,
    y +
      (shrimp
        ? 0.045 + 0.08 * Math.pow(Math.max(0, Math.sin(time * 1.54)), 4)
        : -0.008),
    pz,
  );
  mesh.rotation.y = shrimp
    ? seed + 0.25 * Math.sin(time)
    : 0.26 * Math.sin(seed) + 0.09 * Math.cos(time);
}
