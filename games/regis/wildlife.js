import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// Build each species once. The flexible tail pivots at the caudal peduncle.
export function reefFish(kind) {
  const fish = new T.Group();
  fish.name = ["蝴蝶鱼", "蓝绿光鳃雀鲷", "镰鱼"][kind];
  const silver = kind === 1;
  const gold = new T.Color(0xffc22e),
    ink = new T.Color(0x132032);
  const geo = new T.SphereGeometry(1, 64, 40);
  const p = geo.attributes.position,
    colors = [];
  const h = [0.38, 0.18, 0.35][kind];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const c = new T.Color(0xfff6d5);
    if (silver)
      c.set(0x14c7ab)
        .lerp(new T.Color(0x498aff), 0.5 + 0.5 * y)
        .lerp(new T.Color(0xcfffff), Math.max(0, -y));
    else if (kind === 0) {
      c.lerp(gold, Math.min(1, Math.abs(y) * 1.4 + Math.max(0, -x)));
      if (
        Math.abs(x - 0.58 + 0.18 * y) < 0.12 ||
        Math.hypot(x + 0.5, y - 0.4) < 0.19
      )
        c.copy(ink);
      else if (x < 0.38 && Math.cos((x + 0.33 * Math.abs(y)) * 38) > 0.62)
        c.multiplyScalar(0.64);
    } else if (
      Math.abs(x - 0.36 + 0.44 * y) < 0.21 ||
      Math.abs(x + 0.44 + 0.27 * y) < 0.2
    )
      c.copy(ink);
    else if (x < -0.62) c.copy(gold);
    c.multiplyScalar(0.87 + 0.13 * Math.cos(34 * y + Math.sin(50 * x)));
    colors.push(c.r, c.g, c.b);
    p.setXYZ(
      i,
      0.54 * x + (silver ? 0 : 0.09 * Math.pow(Math.max(0, x), 10)),
      h * y * (1 + 0.21 * x),
      z * (silver ? 0.108 : 0.125),
    );
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  fish.add(
    new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.43,
        metalness: 0.06,
      }),
    ),
  );
  const tail = new T.Group();
  tail.position.x = -0.46;
  tail.userData.animated = true;
  fish.add(tail);
  function fin(parent, points, color) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
    const mesh = new T.Mesh(
      new T.ShapeGeometry(shape),
      new T.MeshStandardMaterial({
        color,
        side: T.DoubleSide,
        roughness: 0.54,
      }),
    );
    parent.add(mesh);
    return mesh;
  }
  const tint = silver ? 0x47e3db : 0xffba12;
  fin(
    tail,
    [
      [0.06, 0.04],
      [-0.27, 0.21],
      [-0.19, 0],
      [-0.27, -0.21],
      [0.06, -0.04],
    ],
    tint,
  );
  if (kind === 2)
    fin(
      fish,
      [
        [0.19, 0.22],
        [0.02, 0.5],
        [-0.38, 0.78],
        [-0.87, 0.82],
        [-0.42, 0.71],
        [-0.21, 0.56],
        [-0.22, 0.23],
      ],
      0xfffee1,
    );
  else
    fin(
      fish,
      [
        [0.22, h * 0.68],
        [-0.25, h * 1.2],
        [-0.47, h * 0.38],
      ],
      tint,
    );
  const eyeGeo = new T.SphereGeometry(0.045, 10, 8);
  const pupil = new T.MeshStandardMaterial({
    color: 0x101423,
    roughness: 0.16,
  });
  for (const side of [-1, 1]) {
    const eye = new T.Mesh(eyeGeo, pupil);
    eye.position.set(0.324, h * 0.22, 0.084 * side);
    fish.add(eye);
    const flipper = fin(
      fish,
      [
        [0.09, 0.02],
        [-0.16, -0.11],
        [-0.12, 0.037],
      ],
      tint,
    );
    flipper.position.z = 0.108 * side;
    flipper.rotation.y = 0.33 * side;
  }
  return fish;
}

export function schoolGoal(goal, kind, index, t) {
  if (kind === 1) {
    const phase = t * 0.57 + index * 0.09;
    goal.set(
      Math.sin(phase) * 4.6 + (index % 2) * 0.44,
      2.11 + 0.19 * Math.sin(phase * 3 + index),
      -5.2 + 1.8 * Math.cos(phase) + index * 0.29,
    );
  } else if (kind === 0) {
    goal.set(
      -2.5 + 1.5 * Math.sin(t * 0.61),
      1.58 + 0.28 * Math.cos(t * 1.32),
      -3.4 + Math.cos(t * 0.61),
    );
  } else
    goal.set(
      3.9 * Math.cos(t * 0.36),
      1.89 + 0.26 * Math.sin(t * 0.8),
      -4.3 + 1.24 * Math.sin(t * 0.36),
    );
}
