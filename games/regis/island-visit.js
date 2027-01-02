import * as T from "../candy-tail-3d/vendor/three.module.min.js";
const { sin, cos, PI, hypot } = Math;
export function landing(p) {
  let best = null,
    range = 8;
  for (const l of p.lands) {
    if (l.home) continue;
    const d = hypot(p.x - l.x, p.z - l.z) - l.r;
    if (d < range) {
      range = d;
      best = l;
    }
  }
  return best;
}
export function islandName(l) {
  const id = Math.abs(Math.round(l.phase * 131 + l.x * 7 + l.z * 11));
  return (
    ["星沙", "月牙", "薄荷", "晨光", "海风", "珊瑚", "珍珠", "彩虹"][id % 8] +
    ["椰林", "翠峰", "灯塔"][l.kind] +
    "岛"
  );
}
// The land and the character both stay in the moored boat's frame.
// Query the actual triangles rather than assuming a circular beach.
export function createVisit({
  scene,
  girl,
  feet,
  ball,
  group,
  pack,
  cyl,
  beep,
  shade,
}) {
  const root = group(scene),
    hero = girl.clone();
  root.add(hero);
  hero.scale.setScalar(0.84);
  const shadow = shade(root, 0, 0, 0, 1.69, 1.14);
  const nut = ball(root, 0xaccc38, 0, 0, 0, 0.215, 0.258, 0.215);
  const groundNormal = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  root.visible = false;
  hero.visible = true;
  const legs = feet.map((f) => hero.children[girl.children.indexOf(f)]);
  const arms = hero.children.filter(
    (o) => o.userData.animated && Math.abs(o.position.y - 0.97) < 0.01,
  );
  const black = 0x241a29,
    cream = 0xfff3d0;
  function resident(kind) {
    const animal = group(root),
      parts = [];
    if (kind === 1) {
      ball(animal, cream, 0, 0.41, 0, 0.22, 0.21, 0.41);
      ball(animal, cream, 0, 0.61, 0.28, 0.19);
      ball(animal, black, 0, 0.686, 0.26, 0.188, 0.13, 0.195);
      ball(animal, 0xff9329, 0, 0.58, 0.51, 0.079, 0.062, 0.208);
      for (const s of [-1, 1]) {
        ball(animal, black, s * 0.155, 0.612, 0.374, 0.032);
        cyl(animal, 0xef7029, s * 0.085, 0.15, 0, 0.022, 0.28);
        ball(animal, 0xef7029, s * 0.085, 0.033, 0.042, 0.06, 0.029, 0.12);
        const wing = group(animal, s * 0.12, 0.47, 0);
        ball(wing, 0xe5f2f9, s * 0.34, 0, -0.11, 0.42, 0.053, 0.19);
        ball(
          wing,
          0x354257,
          s * 0.79,
          0,
          -0.25,
          0.29,
          0.036,
          0.112,
        ).rotation.y = 0.26 * s;
        parts.push(wing);
      }
    } else {
      const shell = kind === 0,
        red = shell ? 0xcd4826 : 0xe39e48;
      ball(animal, red, 0, 0.17, 0, 0.28, 0.14, 0.22);
      if (shell)
        for (let i = 0; i < 5; i++) {
          const r = 0.29 - 0.045 * i;
          ball(
            animal,
            i % 2 ? 0xf0bb6c : 0x98512f,
            -0.06 * i,
            0.32 + 0.075 * i,
            -0.13 - 0.042 * i,
            r,
            r,
            r,
          );
        }
      for (const s of [-1, 1]) {
        cyl(animal, red, 0.12 * s, 0.306, 0.15, 0.022, 0.21);
        ball(animal, black, 0.12 * s, 0.402, 0.15, 0.049);
        for (let j = 0; j < 3; j++) {
          const leg = group(animal, s * 0.18, 0.155, j * 0.13 - 0.13);
          ball(leg, red, s * 0.13, -0.038, 0, 0.2, 0.045, 0.042).rotation.z =
            -0.43 * s;
          parts.push(leg);
        }
        ball(animal, red, 0.248 * s, 0.16, 0.26, 0.11, 0.092, 0.137);
        for (const n of [-1, 1])
          ball(
            animal,
            red,
            0.248 * s + n * 0.055,
            0.17,
            0.382,
            0.037,
            0.054,
            0.086,
          );
      }
    }
    for (const o of parts) o.userData.animated = true;
    pack(animal);
    return { animal, parts };
  }
  const wildlife = [0, 1, 2].map(resident);
  const fruit = group(root);
  // A green fibrous husk enclosing a brown shell, white flesh and clear juice.
  const skin = new T.SphereGeometry(1, 12, 16, 0, PI * 0.5);
  const husks = Array.from({ length: 4 }, (_, i) => {
    const piece = new T.Mesh(
      skin,
      new T.MeshStandardMaterial({
        color: i % 2 ? 0x99b52c : 0xb1c83e,
        side: T.DoubleSide,
      }),
    );
    piece.rotation.y = (i * PI) / 2;
    piece.scale.set(0.32, 0.392, 0.32);
    fruit.add(piece);
    return piece;
  });
  const stem = cyl(fruit, 0x736137, 0, 0.385, 0, 0.068, 0.08, 0.034);
  const straw = cyl(fruit, 0xf27047, 0, 0, 0, 0.014, 0.36);
  straw.rotation.z = -0.29;
  const halves = [-1, 1].map((s) => {
    const half = group(fruit);
    const shell = new T.Mesh(
      new T.SphereGeometry(0.26, 32, 16, 0, PI * 2, PI / 2, PI / 2),
      new T.MeshStandardMaterial({ color: 0x743d23, side: T.DoubleSide }),
    );
    half.add(shell);
    if (s === 1)
      for (let i = 0; i < 3; i++) {
        const a = (i * PI * 2) / 3;
        ball(
          half,
          0x3a1e17,
          0.069 * cos(a),
          -0.079 + 0.059 * sin(a),
          Math.sqrt(
            0.26 ** 2 - (0.069 * cos(a)) ** 2 - (-0.079 + 0.059 * sin(a)) ** 2,
          ),
          0.023,
        );
      }
    cyl(half, 0xfff6df, 0, 0, 0, 0.244, 0.018);
    const juice = cyl(half, 0x9be7de, 0, 0.011, 0, 0.179, 0.012);
    return { s, half, juice };
  });
  const finder = new T.Raycaster(),
    down = new T.Vector3(0, -1, 0),
    v = new T.Vector3();
  let shore,
    land,
    trees,
    animal,
    parts,
    start,
    mode,
    goal,
    tree,
    base,
    elapsed,
    clock,
    reply = 0;
  const heroPos = hero.position;
  const animalNames = ["寄居蟹", "燕鸥", "沙蟹"];
  const distance = (p) => hypot(p.x - heroPos.x, p.z - heroPos.z);
  function height(x, z) {
    finder.set(v.set(x, 30, z), down);
    return finder.intersectObject(shore, false)[0]?.point.y ?? -1;
  }
  function change(next) {
    mode = next;
    elapsed = 0;
  }
  function enter(l, island) {
    land = l;
    root.visible = true;
    clock = reply = 0;
    change("walk");
    fruit.visible = false;
    island.updateWorldMatrix(true, true);
    shore = island.children.at(-1);
    trees = island.children
      .filter((o) => o.userData.tree !== undefined)
      .map((o) => {
        const p = o.getWorldPosition(new T.Vector3());
        const crown = o.localToWorld(new T.Vector3(0.45, 4.68, 0));
        return { p, crown };
      });
    const center = island.position,
      dir = center.clone().normalize();
    heroPos.copy(center);
    for (let d = 0; d < land.r; d += 0.15) {
      const x = center.x - dir.x * d,
        z = center.z - dir.z * d,
        y = height(x, z);
      if (y < 0.19) break;
      heroPos.set(x, y, z);
    }
    hero.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
    wildlife.forEach(({ animal }, i) => (animal.visible = i === l.kind));
    ({ animal, parts } = wildlife[l.kind]);
    start = heroPos.clone().lerp(center, 0.36);
    start.x += dir.z * 1.32;
    start.z -= dir.x * 1.32;
    start.y = height(start.x, start.z);
    if (start.y < 0.14) start.copy(heroPos).lerp(center, 0.4);
    start.y = height(start.x, start.z);
    animal.position.copy(start);
    animal.scale.setScalar(1);
    nut.visible = false;
    return Math.atan2(-dir.x, -dir.z);
  }
  function action(which) {
    if (mode === "walk" || mode === "approach" || mode === "goto") {
      if (which === "animal") {
        goal = animal.position.clone();
        tree = null;
      } else {
        tree =
          typeof which === "object"
            ? which
            : trees.reduce((a, b) => (distance(a.p) < distance(b.p) ? a : b));
        goal = tree.p.clone();
      }
      change("approach");
    } else if (mode === "pick") change("down");
    else if (mode === "peel") change("open");
    else if (mode === "open") change("drink");
    else if (mode === "drink") change("finish");
    else return;
    beep(610);
  }
  function tap(ray) {
    if (mode !== "walk" && mode !== "approach" && mode !== "goto") {
      action();
      return;
    }
    if (ray.intersectObject(animal, true).length) {
      action("animal");
      return;
    }
    for (const item of trees) {
      if (ray.ray.distanceSqToSegment(item.p, item.crown) < 1.8) {
        action(item);
        return;
      }
    }
    const hit = ray.intersectObject(shore, false)[0];
    if (hit && hit.point.y > 0.1) {
      goal = hit.point;
      tree = null;
      change("goto");
    }
  }
  const offset = new T.Vector3(),
    focus = new T.Vector3(),
    dest = new T.Vector3();
  function update(cam, dt, input, yaw, pitch) {
    elapsed += dt;
    clock += dt;
    reply = Math.max(0, reply - dt);
    let walking = false;
    if (input && (mode === "approach" || mode === "goto")) change("walk");
    if ((mode === "approach" || mode === "goto") && elapsed > 12)
      change("walk");
    if (mode === "approach" || mode === "goto") {
      const d = distance(goal),
        stop = mode === "goto" ? 0.14 : tree ? 0.56 : 1.48;
      if (d <= stop) {
        if (mode === "goto") change("walk");
        else if (tree) {
          base = heroPos.clone();
          change("up");
        } else {
          reply = 3;
          change("watch");
          beep(940);
        }
      } else
        input = { x: (goal.x - heroPos.x) / d, z: (goal.z - heroPos.z) / d };
    }
    if (input && ["walk", "approach", "goto"].includes(mode)) {
      let x = heroPos.x + input.x * dt * 3.8,
        z = heroPos.z + input.z * dt * 3.8;
      // Slide around trunks while walking; preserve room for hands and feet.
      for (const { p } of trees) {
        const dx = x - p.x,
          dz = z - p.z,
          d = hypot(dx, dz);
        if (d >= 0.49) continue;
        const turn =
          mode === "walk" ? 0 : dx * input.z - dz * input.x < 0 ? -0.24 : 0.24;
        const a = Math.atan2(dz, dx) + turn;
        x = p.x + 0.49 * cos(a);
        z = p.z + 0.49 * sin(a);
      }
      const y = height(x, z);
      const blocked =
        land.kind === 2 &&
        hypot(x - shore.parent.position.x, z - shore.parent.position.z) < 1.1;
      if (y > 0.085 && !blocked) {
        heroPos.set(x, y, z);
        walking = true;
        hero.rotation.y = Math.atan2(input.x, input.z);
      } else if (mode !== "walk") {
        // Route around the lighthouse or a concave inlet via the inner beach.
        const c = shore.parent.position;
        const a = Math.atan2(heroPos.z - c.z, heroPos.x - c.x);
        const sign =
          Math.sign((goal.z - c.z) * cos(a) - (goal.x - c.x) * sin(a)) || 1;
        const r =
          hypot(heroPos.z - c.z, heroPos.x - c.x) + (blocked ? 0.05 : -0.05);
        const nx = c.x + r * cos(a + (sign * dt * 3) / r),
          nz = c.z + r * sin(a + (sign * dt * 3) / r);
        const h = height(nx, nz);
        if (h > 0.085) heroPos.set(nx, h, nz);
      }
    }
    const climbing = ["up", "pick", "down"].includes(mode);
    if (climbing) {
      const u = T.MathUtils.smoothstep(elapsed, 0, 1.85);
      const f = mode === "pick" ? 1 : mode === "up" ? u : 1 - u;
      heroPos.copy(base);
      heroPos.y += Math.max(0, tree.crown.y - base.y - 1.74) * f;
      heroPos.x += (tree.crown.x - tree.p.x) * f * f;
      heroPos.z += (tree.crown.z - tree.p.z) * f * f;
      hero.rotation.y = Math.atan2(tree.p.x - base.x, tree.p.z - base.z);
      if (u === 1 && mode !== "pick") change(mode === "up" ? "pick" : "peel");
    }
    for (let i = 0; i < 2; i++) {
      const beat =
        (i ? 1 : -1) *
        (mode === "pick" ? 0.06 * sin(clock * 2) : sin(clock * 9));
      legs[i].rotation.x = climbing
        ? -0.63 + 0.37 * beat
        : walking
          ? 0.58 * beat
          : 0;
      arms[i].rotation.set(
        climbing
          ? -2.27 - 0.47 * beat
          : walking
            ? -0.41 * beat
            : reply
              ? -2.4
              : 0,
        0,
        reply ? 0.39 * beat : 0,
      );
    }
    nut.visible = climbing;
    if (climbing) {
      nut.position.copy(tree.crown);
      nut.position.y -= 0.55;
      if (mode === "down")
        nut.position.lerp(
          offset.copy(heroPos).add(v.set(0.29, 0.85, 0.15)),
          Math.min(1, elapsed * 3),
        );
    }
    const ground = height(heroPos.x, heroPos.z);
    shadow.position.copy(heroPos);
    shadow.position.y = ground + 0.045;
    groundNormal
      .set(
        ground - height(heroPos.x + 0.15, heroPos.z),
        0.15,
        ground - height(heroPos.x, heroPos.z + 0.15),
      )
      .normalize();
    shadow.quaternion.setFromUnitVectors(up, groundNormal);
    shadow.rotateX(-PI / 2);
    const wave = sin((reply * PI) / 3);
    animal.position.copy(start);
    if (land.kind === 1) animal.position.y += wave * (1 + 0.2 * sin(clock * 4));
    else {
      animal.position.x += 0.34 * sin(clock * 1.5);
      animal.position.y = height(animal.position.x, animal.position.z);
      if (land.kind === 0) animal.scale.y = 1 - wave * 0.51;
      else animal.position.y -= wave * 0.38;
    }
    animal.rotation.y = Math.atan2(
      heroPos.x - animal.position.x,
      heroPos.z - animal.position.z,
    );
    parts.forEach(
      (p, i) =>
        (p.rotation[land.kind === 1 ? "z" : "y"] =
          (i % 2 ? 1 : -1) *
          (land.kind === 1
            ? 0.13 + wave * 0.86 * sin(clock * 15)
            : 0.38 * sin(clock * 7 + i))),
    );
    if (mode === "watch" && !reply) change("walk");
    const close = mode === "watch";
    focus.copy(heroPos);
    focus.y += 1.03;
    if (close) focus.lerp(animal.position, 0.54);
    const radius = (cam.aspect < 1 ? 6.5 : 5.35) * (close ? 0.77 : 1);
    // Keep the trunk beside the climber, not between the face and the eye.
    if (climbing || close) {
      const target = climbing ? tree.p : start;
      const side =
        Math.atan2(target.x - heroPos.x, target.z - heroPos.z) + PI / 2;
      const diff = side - yaw;
      yaw += Math.atan2(sin(2 * diff), cos(2 * diff)) * 0.5;
    }
    const angle = climbing ? 0.025 : T.MathUtils.clamp(0.4 - pitch, 0.08, 1.28);
    dest
      .set(
        sin(yaw) * radius * cos(angle),
        radius * sin(angle),
        cos(yaw) * radius * cos(angle),
      )
      .add(focus);
    dest.y = Math.max(dest.y, height(dest.x, dest.z) + 0.83);
    cam.position.lerp(dest, 1 - Math.exp(-dt * 10));
    cam.lookAt(focus);
    cam.updateMatrixWorld();
    fruit.visible = ["peel", "open", "drink", "finish"].includes(mode);
    if (fruit.visible) {
      const u = T.MathUtils.smoothstep(elapsed, 0, 0.62);
      fruit.position
        .copy(cam.position)
        .add(offset.set(0, 0.06, -1.35).applyQuaternion(cam.quaternion));
      fruit.quaternion.copy(cam.quaternion);
      fruit.scale.setScalar(
        Math.min(1, cam.aspect * 1.36) * (mode === "finish" ? 1 - u * 0.89 : 1),
      );
      stem.visible = mode === "peel" || (mode === "open" && u < 1);
      for (const h of husks) {
        h.visible = stem.visible;
        const f = mode === "open" ? u : 0;
        const a = h.rotation.y + PI / 4;
        h.position.set(-0.43 * f * cos(a), -0.62 * f * f, 0.43 * f * sin(a));
      }
      stem.position.y = mode === "open" ? 0.385 * (1 - u) : 0.385;
      const split = mode === "drink" ? u : mode === "finish" ? 1 : 0;
      straw.visible = split === 1;
      straw.position.set(0.33, 0.17, 0.025);
      for (const { half, juice, s } of halves) {
        half.position.x = s * 0.285 * split;
        half.rotation.x = s > 0 ? PI - (PI - 0.82) * split : 0.82 * split;
        half.rotation.y = s > 0 ? PI * (1 - split) : 0;
        half.rotation.z = -s * 0.28 * split;
        juice.scale.setScalar(mode === "finish" ? 1 - u : 1);
      }
      if (mode === "finish" && elapsed > 1) {
        change("walk");
        fruit.visible = false;
        beep(880);
      }
    }
  }
  return {
    enter,
    update,
    action,
    tap,
    root,
    get mode() {
      return mode;
    },
    get name() {
      return islandName(land);
    },
    get animal() {
      return animalNames[land.kind];
    },
    get position() {
      return {
        x: heroPos.x + land.x - shore.parent.position.x,
        z: heroPos.z + land.z - shore.parent.position.z,
      };
    },
  };
}
