// Metres from the start stripe. Sample once at equal distances so vehicle
// speed, painted markings and Rapier barriers all follow the same line.
const samples = [{ x: -16, z: 6, d: 0 }];
function segment(distance, fn) {
  const n = Math.ceil(distance * 32);
  for (let i = 1; i <= n; i++) {
    const [x, z] = fn(i / n);
    const prev = samples.at(-1);
    samples.push({ x, z, d: prev.d + Math.hypot(x - prev.x, z - prev.z) });
  }
}
const wave = (t) => 3.35 * Math.sin(Math.PI * t) ** 2;
const pi = Math.PI;
// Start straight, east hairpin and the first half of the chicane.
segment(5, (t) => [-16 + 5 * t, 6]);
segment(5 * pi, (t) => [-11 + 5 * Math.sin(pi * t), 11 - 5 * Math.cos(pi * t)]);
segment(16, (t) => [-11 - 15.5 * t, 16 - wave(t)]);
segment(5, (t) => [-26.5 - 5 * t, 16]);
// Turn south around the restaurants and loop through the palm garden.
segment(5 * pi, (t) => [
  -31.5 - 10 * Math.sin((pi * t) / 2),
  26 - 10 * Math.cos((pi * t) / 2),
]);
segment(9 * pi, (t) => [
  -50.5 + 9 * Math.cos(pi * t),
  26 + 9 * Math.sin(pi * t),
]);
segment(10, (t) => [-59.5, 26 - 10 * t]);
segment(5 * pi, (t) => [
  -49.5 - 10 * Math.cos((pi * t) / 2),
  16 - 10 * Math.sin((pi * t) / 2),
]);
segment(18, (t) => [-49.5 + 18 * t, 6]);
segment(16, (t) => [-31.5 + 15.5 * t, 6 + wave(t)]);
export const lapLength = samples.at(-1).d;
export const count = 800;
export function point(distance) {
  const d = ((distance % lapLength) + lapLength) % lapLength;
  let lo = 0,
    hi = samples.length - 1;
  while (hi - lo > 1) {
    const i = (lo + hi) >> 1;
    if (samples[i].d <= d) lo = i;
    else hi = i;
  }
  const a = samples[lo],
    b = samples[hi],
    f = (d - a.d) / (b.d - a.d);
  return [a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f];
}
export function heading(distance, span = 0.12) {
  const [x, z] = point(distance - span),
    [u, v] = point(distance + span);
  return -Math.atan2(v - z, u - x);
}
export function section(i) {
  const d = ((i % count) * lapLength) / count,
    [x, z] = point(d),
    a = heading(d);
  return (offset, y) => [x - Math.sin(a) * offset, y, z - Math.cos(a) * offset];
}

export function buildTrack(T, parent, white, red, material) {
  const vertices = [],
    colors = [],
    uvs = [],
    indices = [];
  for (let i = 0; i < count; i++) {
    const a = section(i),
      b = section(i + 1);
    function band(color, u, y, v, h) {
      const k = vertices.length / 3;
      vertices.push(...a(u, y), ...b(u, y), ...b(v, h), ...a(v, h));
      const s = (i * 32) / count,
        t = ((i + 1) * 32) / count;
      const r = 0.5 + u / 3.12,
        q = 0.5 + v / 3.12;
      uvs.push(s, r, t, r, t, q, s, q);
      const rgb = new T.Color(color).toArray();
      colors.push(...rgb, ...rgb, ...rgb, ...rgb);
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    band(0x657084, -1.56, 0.025, 1.56, 0.025);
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
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const track = new T.Mesh(geometry, material);
  track.receiveShadow = true;
  parent.add(track);
}
