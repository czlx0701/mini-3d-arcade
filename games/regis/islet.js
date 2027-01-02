import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// A continuous beach, vegetated slope and summit share the same coastline.
// Keep every headland inside the navigation envelope, including at low tide.
const sides = 56,
  rings = 15;
export function shoreMesh() {
  const geo = new T.BufferGeometry(),
    indices = [];
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < sides; i++) {
      const a = j * sides + i,
        b = j * sides + ((i + 1) % sides);
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  geo.setIndex(indices);
  for (const name of ["position", "color"])
    geo.setAttribute(
      name,
      new T.BufferAttribute(new Float32Array((rings + 1) * sides * 3), 3),
    );
  const beach = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }),
  );
  // One instanced batch per nearby island; deterministic shoreline flowers,
  // volcanic stones and leaf clusters sit directly on the terrain vertices.
  const detail = new T.InstancedMesh(pebble, finish, 180);
  detail.frustumCulled = false;
  beach.add(detail);
  return beach;
}
const pebble = new T.IcosahedronGeometry(1, 0),
  finish = new T.MeshStandardMaterial({ roughness: 0.88 });
export function sculpt(mesh, land) {
  // A page mid-update can still have landmarks from the previous bundle.
  const {
    phase: p = land.x * 0.7,
    ridges: k = 4,
    aspect = 0.88,
    kind,
    elevation = 1,
  } = land;
  const { position, color } = mesh.geometry.attributes;
  const sand = new T.Color(0xffe3ae),
    low = new T.Color([0x82ba53, 0x51974e, 0x829b69][kind]),
    high = new T.Color([0x3c964c, 0x226644, 0x707e85][kind]),
    c = new T.Color();
  for (let i = 0; i < sides; i++) {
    const a = (i * Math.PI * 2) / sides,
      coast =
        0.835 +
        0.115 * Math.sin(k * a + p) +
        0.071 * Math.sin(2 * a - p) +
        0.038 * Math.sin(9 * a + 2 * p);
    for (let j = 0; j <= rings; j++) {
      const u = j / rings,
        r = coast * u,
        x = r * Math.cos(a),
        z = r * Math.sin(a) * aspect;
      const h =
        (1 - u * u) *
          (0.16 +
            [0.064, 0.53, 0.29][kind] *
              elevation *
              (1 - u) *
              (1 + 0.26 * Math.sin(13 * x + 6 * z + p) * Math.sin(8 * z)) +
            0.065 * Math.sin(10 * x + p) * Math.cos(9 * z - p)) -
        0.022;
      const n = i + sides * j;
      position.setXYZ(n, x, h, z);
      c.copy(low)
        .lerp(high, T.MathUtils.smoothstep(h, 0.08, 0.38))
        .lerp(sand, 1 - T.MathUtils.smoothstep(h, 0.034, 0.079));
      color.setXYZ(n, c.r, c.g, c.b);
    }
  }
  // Place props at actual vertices on this island, including on steep slopes.
  for (const part of mesh.parent?.children ?? []) {
    if (part.userData.tower) part.position.y = position.getY(0) - 0.8;
    const tree = part.userData.tree;
    if (tree === undefined) continue;
    const i = ((Math.round(p * 8 + tree * 21) % sides) + sides) % sides;
    const j = 8 + Math.round(2 * (1 + Math.sin(tree * 5 + p)));
    part.position.fromBufferAttribute(position, i + sides * j);
    part.position.y -= 0.018;
    // Keep the crown about 10–14 m above its own beach even on small islands.
    part.scale.setScalar((1.16 + 0.19 * Math.cos(p + tree * 2)) / land.r);
  }
  const detail = mesh.children[0],
    dummy = new T.Object3D();
  detail.count = 0;
  function stamp(x, y, z, w, h, d, angle, tint) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, angle, 0.24 * Math.sin(angle));
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    detail.setMatrixAt(detail.count, dummy.matrix);
    detail.setColorAt(detail.count++, c.setHex(tint));
  }
  for (let i = 0; i < 22; i++) {
    const a = p * 17 + i * 2.4,
      j = (i * 17 + Math.round(17 + p * 3)) % sides;
    const shore = i % 3 === 0;
    const n =
      j + sides * (shore ? 13 : 6 + Math.round(5 * (0.5 + 0.5 * Math.cos(a))));
    const x = position.getX(n),
      y = position.getY(n),
      z = position.getZ(n);
    if (y <= 0.008) continue;
    const r = 0.025 + 0.037 * Math.abs(Math.sin(a * 3));
    if (shore || (kind === 2 && i % 2)) {
      for (let k = 0; k < 3; k++)
        stamp(
          x + 0.05 * Math.cos(a + k),
          y,
          z + 0.05 * Math.sin(a + k),
          r,
          r * (kind === 2 ? 0.68 : 0.33),
          r * 0.74,
          k + a,
          shore ? 0xe7ba83 : 0x746962,
        );
    } else {
      for (let k = 0; k < 5; k++) {
        const t = a + k * 1.257;
        stamp(
          x + 0.038 * Math.sin(t),
          y + 0.014,
          z + 0.038 * Math.cos(t),
          0.022,
          r * 0.71,
          0.048,
          t,
          k % 2 ? 0x428c3c : 0x77b942,
        );
      }
      for (let k = 0; k < 4; k++)
        stamp(
          x + 0.032 * Math.cos(a + k),
          y + r * 0.8,
          z + 0.032 * Math.sin(a + k),
          0.018,
          0.017,
          0.016,
          a + k,
          [0xff706d, 0xffca26, 0xfff5cc][
            (kind + Math.floor(Math.abs(p) * 11)) % 3
          ],
        );
    }
  }
  detail.instanceMatrix.needsUpdate = true;
  if (detail.instanceColor) detail.instanceColor.needsUpdate = true;
  position.needsUpdate = color.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  mesh.geometry.computeBoundingSphere();
}
