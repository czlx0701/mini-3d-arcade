// Use the same cross-section on both sides of every colour seam.
// Adjacent coplanar boxes used to fight for depth, especially in tight turns.
export function oval(t) {
  return [-16 + 10 * Math.cos(t), 11 + 4.8 * Math.sin(t)];
}

export function buildTrack(T, parent, white, red) {
  const vertices = [],
    colors = [],
    indices = [];
  const count = 200;
  function section(i) {
    const t = ((i % count) * Math.PI * 2) / count;
    const [x, z] = oval(t);
    const nx = 4.8 * Math.cos(t),
      nz = 10 * Math.sin(t);
    const length = Math.hypot(nx, nz);
    return (d, y) => [x + (nx / length) * d, y, z + (nz / length) * d];
  }
  for (let i = 0; i < count; i++) {
    const a = section(i),
      b = section(i + 1);
    function band(color, u, y, v, h) {
      const k = vertices.length / 3;
      vertices.push(...a(u, y), ...b(u, y), ...b(v, h), ...a(v, h));
      const rgb = new T.Color(color).toArray();
      colors.push(...rgb, ...rgb, ...rgb, ...rgb);
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    band(0x566276, -1.56, 0.025, 1.56, 0.025);
    if (i % 8 < 4) band(white, -0.05, 0.04, 0.05, 0.04);
    for (const start of [-1.84, 1.56]) {
      const c = i % 4 < 2 ? red : white;
      band(c, start, -0.07, start, 0.16);
      band(c, start, 0.16, start + 0.28, 0.16);
      band(c, start + 0.28, 0.16, start + 0.28, -0.07);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const track = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true }),
  );
  track.receiveShadow = true;
  parent.add(track);
}
