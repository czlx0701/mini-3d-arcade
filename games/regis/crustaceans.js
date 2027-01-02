import { waterLevel } from "./submerged.js";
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
export function seedBottom(pool, crowns, cx, cz, bed) {
  const occupied = [];
  const routes = new Map(
    pool.filter((a) => a.mesh.visible).map((a) => [a.id, a.route]),
  );
  for (const animal of pool) animal.mesh.visible = false;
  const counts = { dungeness: 0, rockcrab: 0, bluecrab: 0, prawn: 0 };
  const keys = Object.keys(counts);
  const groups = keys.map((key) => pool.filter((a) => a.key === key));
  function place(key, x, z, i, j) {
    const group = groups[key],
      entry = group[counts[keys[key]]];
    if (!entry) return;
    if (bed && waterLevel - bed(x + cx * 5, z + cz * 5) > 7.5) return;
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
    const id = [key, i, j].join(",");
    Object.assign(entry, {
      id,
      x,
      z,
      seed: i * 2.4 + j * 1.73,
      route: routes.get(id),
      crowns,
    });
    // A scan may have finished loading since this route was chosen.
    const r = entry.route;
    if (r && blocked(entry, r.x, r.z, r.tx - r.x, r.tz - r.z))
      entry.route = null;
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
// The museum scan has the original legs fused in a fixed pose. Retain
// the carapace, eyes and chelae and rebuild the walking limbs below them.
export function freeBlueLegs(geo) {
  const p = geo.attributes.position,
    index = geo.index.array,
    keep = [];
  for (let i = 0; i < index.length; i += 3) {
    let x = 0,
      z = 0;
    for (let k = 0; k < 3; k++) {
      x += p.getX(index[i + k]) / 3;
      z += p.getZ(index[i + k]) / 3;
    }
    if (
      z > 0.11 ||
      (x / 0.307) ** 2 + ((z + 0.068) / 0.19) ** 2 < 1.04 ||
      (z > 0.015 && Math.abs(x) < 0.34)
    ) {
      keep.push(index[i], index[i + 1], index[i + 2]);
    }
  }
  geo.setIndex(keep);
}

export function attachLegs(body, key) {
  const blue = key === "bluecrab",
    rock = key === "rockcrab";
  const limbs = new T.InstancedMesh(
    new T.CylinderGeometry(0.6, 1, 1, 7),
    new T.MeshStandardMaterial({ roughness: 0.54 }),
    24,
  );
  const palette = blue
    ? [0x246586, 0x359bd7, 0x97d7ee]
    : rock
      ? [0x8f201b, 0xcf4323, 0x57201a]
      : [0x8c4731, 0xd68e54, 0xffe6ba];
  for (let i = 0; i < 24; i++) limbs.setColorAt(i, new T.Color(palette[i % 3]));
  limbs.instanceMatrix.setUsage(T.DynamicDrawUsage);
  limbs.boundingSphere = new T.Sphere(new T.Vector3(), 0.9);
  body.add(limbs);
  return limbs;
}
const up = new T.Vector3(0, 1, 0),
  bone = new T.Object3D(),
  dir = new T.Vector3();
const hip = new T.Vector3(),
  knee = new T.Vector3(),
  ankle = new T.Vector3(),
  tip = new T.Vector3(),
  bend = new T.Vector3();
function segment(limbs, i, a, b, r, flat = 1) {
  dir.subVectors(b, a);
  bone.position.lerpVectors(a, b, 0.5);
  bone.scale.set(r, dir.length() + (i % 3 === 2 ? 0 : 0.006), r * flat);
  bone.quaternion.setFromUnitVectors(up, dir.normalize());
  bone.updateMatrix();
  limbs.setMatrixAt(i, bone.matrix);
}

// A route is relative to a fixed patch address, so rebasing cannot reset
// a crawl. Reject the whole swept path if a coral base blocks it.
function blocked(a, x, z, dx, dz) {
  const lengthSq = dx * dx + dz * dz;
  const clearance = a.key === "prawn" ? 0.69 : 0.57;
  return a.crowns?.some((c) => {
    const u = c.x - a.x - x,
      v = c.z - a.z - z;
    const f = lengthSq
      ? T.MathUtils.clamp((u * dx + v * dz) / lengthSq, 0, 1)
      : 0;
    return (u - f * dx) ** 2 + (v - f * dz) ** 2 < (c.radius + clearance) ** 2;
  });
}
function chooseRoute(a, time) {
  const prev = a.route;
  const x = prev?.tx ?? 0,
    z = prev?.tz ?? 0;
  let state = prev?.state ?? Math.floor((a.seed + 17) * 739391) >>> 0;
  const rand = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const shrimp = a.key === "prawn";
  const heading = prev?.yaw ?? (shrimp ? a.seed : 0.36 * Math.sin(a.seed));
  let yaw = heading,
    run = 0;
  for (let i = 0; i < 24; i++) {
    const angle = heading + (rand() - 0.5) * (i < 7 ? 1.9 : 6.28);
    const d =
      (shrimp ? -1 : rand() < 0.5 ? -1 : 1) *
      (0.82 + rand() * 1.65) *
      (i > 15 ? 0.5 : 1);
    const dx = d * Math.cos(angle),
      dz = -d * Math.sin(angle);
    if (Math.hypot(x + dx, z + dz) > 3.2) continue;
    if (blocked(a, x, z, dx, dz)) continue;
    yaw = angle;
    run = d;
    break;
  }
  const steps = Math.ceil(Math.abs(run) / (shrimp ? 0.54 : 0.103));
  const duration = shrimp ? steps * 1.03 : (steps + 3) / 4.3;
  const start = time + (prev ? 0 : -rand() * duration);
  const turn = shrimp
    ? Math.abs(yaw - heading) * 0.44
    : Math.ceil(Math.abs(yaw - heading) * 3.4) / 4.3;
  return {
    x,
    z,
    tx: x + run * Math.cos(yaw),
    tz: z - run * Math.sin(yaw),
    heading,
    yaw,
    run,
    steps,
    start,
    turn,
    end: start + turn + duration,
    next: start + turn + duration + 0.8 + rand() * 2.6,
    state,
  };
}
const travel = (r, beat) =>
  r.run * T.MathUtils.clamp((beat - 1.5) / Math.max(1, r.steps), 0, 1);
function orientation(r, beat) {
  return (
    r.heading +
    (r.yaw - r.heading) *
      (r.turn ? T.MathUtils.smoothstep(beat, -r.turn * 4.3, 0) : 1)
  );
}
function gait(r, beat, leg) {
  const phase = beat + ((leg + (leg >> 2)) % 2) + 0.075 * ((leg % 4) - 1.5);
  const u = phase - 2 * Math.floor(phase / 2),
    start = beat - u;
  const blend = T.MathUtils.smoothstep(u, 0.08, 0.91);
  const from = travel(r, start - 0.5),
    to = travel(r, start + 1.5);
  const a = orientation(r, start - 0.5),
    b = orientation(r, start + 1.5);
  return {
    direction: T.MathUtils.lerp(a, b, blend),
    foot: T.MathUtils.lerp(from, to, blend),
    lift:
      u < 1 && (from !== to || a !== b) ? 0.075 * Math.sin(Math.PI * blend) : 0,
  };
}
function walkCrab(a, shift, bed, x, z, yaw, elapsed) {
  const { mesh, route: r, key } = a,
    body = mesh.children[0],
    limbs = body?.children[0];
  const scale = body?.scale.x || 0.9,
    beat = elapsed * 4.3;
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    offset = travel(r, beat);
  const px = a.x + shift.x + r.x + offset * c,
    pz = a.z + shift.y + r.z - offset * s;
  const py =
    bed(x + px, z + pz) +
    scale *
      (0.135 +
        0.007 *
          Math.sin(beat * 2 * Math.PI) *
          T.MathUtils.smoothstep(beat + r.turn * 4.3, 0, 1));
  mesh.position.set(px, py, pz);
  mesh.rotation.set(0, yaw, 0);
  if (!limbs) return;
  const blue = key === "bluecrab";
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1,
      j = i % 4,
      { foot, lift, direction } = gait(r, beat, i);
    // During a pivot each planted foot still holds its prior compass bearing.
    const turn = direction - yaw,
      hx = side * (0.422 - 0.026 * j),
      hz = (blue ? 0.05 : 0.125) - j * 0.132;
    const fx =
      Math.cos(turn) * hx + Math.sin(turn) * hz + (foot - offset) / scale;
    const fz = Math.cos(turn) * hz - Math.sin(turn) * hx;
    const ground = bed(
      x + px + scale * (c * fx + s * fz),
      z + pz + scale * (c * fz - s * fx),
    );
    tip.set(fx, (ground - py) / scale + lift, fz);
    hip.set(
      side * (blue ? 0.213 : 0.179),
      -0.034,
      (blue ? 0.008 : 0.074) - j * 0.06,
    );
    ankle.copy(tip);
    ankle.x += side * 0.021;
    ankle.y += 0.102;
    ankle.z += 0.018;
    // Solve two-link IK in the vertical plane through hip and ankle.
    dir.subVectors(ankle, hip);
    const length = dir.length();
    dir.normalize();
    bend.copy(up).addScaledVector(dir, -dir.y).normalize();
    knee
      .lerpVectors(hip, ankle, 0.5)
      .addScaledVector(
        bend,
        Math.sqrt(
          Math.max(0.001, (blue ? 0.19 : 0.208) ** 2 - length * length * 0.25),
        ),
      );
    segment(limbs, i * 3, hip, knee, 0.031);
    segment(limbs, i * 3 + 1, knee, ankle, 0.024);
    segment(limbs, i * 3 + 2, ankle, tip, 0.014, blue && j === 3 ? 2.9 : 1);
  }
  limbs.instanceMatrix.needsUpdate = true;
}

// Curl quickly, coast backwards, then extend the abdomen during recovery.
export function prawnStroke(t) {
  const u = t - Math.floor(t),
    ease = T.MathUtils.smoothstep;
  const curl = ease(u, 0.06, 0.18) - ease(u, 0.23, 0.62);
  const push = ease(u, 0.08, 0.29) - ease(u, 0.34, 1);
  return { curl, push };
}
export function walkBottom(a, t, shift, bedHeight, x, z) {
  const { mesh, key, seed } = a;
  if (!mesh.visible) return;
  const time = t * (0.88 + 0.12 * Math.sin(seed)) + seed;
  a.phase.value = time;
  if (!a.route || time >= a.route.next) a.route = chooseRoute(a, time);
  const r = a.route;
  const yaw = T.MathUtils.lerp(
    r.heading,
    r.yaw,
    r.turn ? T.MathUtils.smoothstep(time, r.start, r.start + r.turn) : 1,
  );
  const elapsed = Math.min(time, r.end) - r.start - r.turn;
  if (key !== "prawn") return walkCrab(a, shift, bedHeight, x, z, yaw, elapsed);
  const cycle = Math.min(r.steps, Math.max(0, elapsed) / 1.03);
  const { curl, push } = prawnStroke(cycle);
  a.phase.curl = curl;
  // Each tail snap advances the prawn to a new position. Coast to rest
  // without sliding forwards again on the recovery stroke.
  const u = cycle % 1;
  const progress =
    Math.floor(cycle) +
    0.76 * T.MathUtils.smoothstep(u, 0.08, 0.32) +
    0.24 * T.MathUtils.smoothstep(u, 0.23, 0.95);
  const run = (r.run * progress) / Math.max(1, r.steps);
  const px = a.x + shift.x + r.x + Math.cos(yaw) * run,
    pz = a.z + shift.y + r.z - Math.sin(yaw) * run;
  mesh.rotation.set(0, yaw, -0.14 * curl + 0.06 * push, "YXZ");
  mesh.position.set(
    px,
    bedHeight(x + px, z + pz) + 0.123 + Math.max(0.172 * curl, 0.153 * push),
    pz,
  );
}
