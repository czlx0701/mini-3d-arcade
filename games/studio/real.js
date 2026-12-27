import { mergeGeometries } from "../animal-push/vendor/examples/jsm/utils/BufferGeometryUtils.js";
import * as T from "three";

const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 40);
const pivot = new T.Group();
scene.add(pivot);
scene.add(new T.HemisphereLight(0xfff8f4, 0xffe3cf, 1.34));
function light(x, y, z, c, i) {
  let l = new T.DirectionalLight(c, i);
  l.position.set(x, y, z);
  scene.add(l);
  if (x === -4) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.normalBias = 0.006;
    l.shadow.bias = -0.00012;
    l.shadow.radius = 4;
    Object.assign(l.shadow.camera, {
      left: -1.4,
      right: 1.4,
      top: 2.7,
      bottom: -0.3,
      near: 4,
      far: 12,
    });
    l.shadow.camera.updateProjectionMatrix();
  }
}
light(-4, 4.5, 4.2, 0xfff4e6, 2.35);
light(-2.9, 4, -4, 0xffdfb8, 2.68);
light(4, 2, 3, 0xd3e4ff, 0.43);
const tex = document.createElement("canvas");
tex.width = tex.height = 128;
const ctx = tex.getContext("2d"),
  g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
g.addColorStop(0, "#382215c4");
g.addColorStop(0.45, "#39211555");
g.addColorStop(1, "#55301800");
ctx.fillStyle = g;
ctx.fillRect(0, 0, 128, 128);
function shadow(w, h, y) {
  let m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(tex),
      transparent: true,
      depthWrite: false,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  scene.add(m);
  return m;
}
// A broad penumbra trails away from the windows. The smaller moving
// occlusion patches directly under each sole follow the ankle height.
const penumbra = shadow(2.72, 1.76, 0);
penumbra.position.set(0.55, 0, -0.32);
penumbra.rotation.order = "YXZ";
penumbra.rotation.y = 0.64;
penumbra.material.opacity = 0.58;
const sole = [shadow(0.32, 0.72, 0), shadow(0.32, 0.72, 0)];
const contacts = [shadow(0.53, 1.46, 0), shadow(0.53, 1.46, 0)];
const { sin, cos, PI } = Math;
const head = new T.Group(),
  tails = [];
pivot.add(head);
head.scale.setScalar(0.000547);
function portrait(data, map) {
  map.flipY = false;
  map.colorSpace = T.SRGBColorSpace;
  const [n, count] = new Uint32Array(data, 0, 2);
  let offset = 8;
  const read = (size) => {
    const attr = new T.BufferAttribute(
      new Float32Array(data, offset, n * size),
      size,
    );
    offset += 4 * n * size;
    return attr;
  };
  const geo = new T.BufferGeometry();
  for (const [key, size] of Object.entries({
    position: 3,
    uv: 2,
    color: 3,
    coverage: 1,
  }))
    geo.setAttribute(key, read(size));
  geo.morphAttributes.position = [read(3), read(3)];
  geo.morphTargetsRelative = true;
  geo.setIndex(new T.BufferAttribute(new Uint16Array(data, offset, count), 1));
  geo.computeVertexNormals();
  const blink = { value: 0 };
  const material = new T.MeshStandardMaterial({
    roughness: 0.78,
    map,
    vertexColors: true,
    side: T.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.blink = blink;
    shader.vertexShader =
      "attribute float coverage; varying float weightUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nweightUV=coverage;",
      );
    shader.fragmentShader =
      "uniform float blink; varying float weightUV;\n" +
      shader.fragmentShader
        .replace("#include <map_fragment>", "")
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,vMapUv).rgb,weightUV);",
        );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
    vec2 eye=(vMapUv*1254.-vec2(633.,531.));
    eye.x=abs(eye.x)-108.;
    float cornea=(1.-smoothstep(.63,1.,length(eye/vec2(29.,16.))))*weightUV;
    roughnessFactor=mix(.8,.34,cornea);`,
      )
      .replace(
        "#include <opaque_fragment>",
        `
    vec2 glint=vMapUv*1254.-vec2(vMapUv.x<.5?517.:733.,523.);
    float reflection=1.-smoothstep(.48,1.15,length(glint/vec2(4.,5.)));
    outgoingLight+=vec3(.49,.45,.38)*cornea*reflection*(1.-blink);
    #include <opaque_fragment>`,
      );
  };
  const mesh = new T.Mesh(geo, material);
  mesh.onBeforeRender = () => {
    blink.value = mesh.morphTargetInfluences[1];
  };
  head.add(mesh);
  return mesh;
}
function oval(parent, mat, x, y, z, w, h, d, tilt = 0) {
  const m = new T.Mesh(new T.SphereGeometry(1, 32, 24), mat);
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.rotation.z = tilt;
  parent.add(m);
  return m;
}
// Sweep locks from the hairline toward a side part. Use the portrait only
// on the front, so the scalp retains volume all the way around.
function hair(map) {
  const dark = new T.MeshStandardMaterial({
    color: 0x211617,
    roughness: 0.55,
    side: T.DoubleSide,
  });
  const band = new T.MeshStandardMaterial({ color: 0xa62d31, roughness: 0.8 });
  const cap = new T.SphereGeometry(1, 144, 64, 0, PI * 2, 0, PI - 0.001);
  const { position: p, uv } = cap.attributes;
  const mask = [];
  function scalp(a, t, offset) {
    const front = Math.max(0, cos(a));
    const edge =
      -1.18 +
      1.805 * Math.pow(front, 0.47) +
      0.1 * sin(3 * a) * front +
      0.25 * Math.exp(-1 * ((Math.abs(sin(a)) - 1) * 9) ** 2) +
      0.018 * sin(15 * a) +
      0.008 * sin(29 * a);
    const lat = edge + (PI / 2 - edge) * t;
    const dir =
      a + 0.52 * sin(t * PI) * cos(a) + 0.08 * sin(2 * PI * t) * sin(2 * a);
    const point = new T.Vector3(
      (339 + offset - 92 * Math.exp(-1 * ((lat + 0.22) * 4.9) ** 2)) *
        sin(dir) *
        cos(lat),
      433 + (428 + offset) * sin(lat),
      -34 + (426 + offset) * cos(dir) * cos(lat),
    );
    // Route swept strands behind the outer ear.
    const ear =
      (1 - T.MathUtils.smoothstep(point.y, 320, 492)) *
      (1 - T.MathUtils.smoothstep(Math.abs(point.z + 6), 65, 146));
    point.x *= 1 - 0.24 * ear;
    return point;
  }
  for (let i = 0; i < p.count; i++) {
    const a = ((i % 145) * PI) / 72,
      t = 1 - Math.floor(i / 145) / 64;
    const v = scalp(a, t, 0);
    p.setXYZ(i, v.x, v.y, v.z);
    uv.setXY(i, (632 + 0.933 * v.x) / 1254, (921 - v.y) / 1254);
    mask.push(
      T.MathUtils.smoothstep(v.z, 40, 166) *
        T.MathUtils.smoothstep(v.y, 490, 612),
    );
  }
  cap.setAttribute("coverage", new T.Float32BufferAttribute(mask, 1));
  cap.computeVertexNormals();
  const mat = dark.clone();
  mat.map = map;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float coverage; varying float alphaHair;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nalphaHair=coverage;",
      );
    shader.fragmentShader =
      "varying float alphaHair;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        "diffuseColor.rgb=mix(diffuseColor.rgb,min(texture2D(map,vMapUv).rgb,vec3(.068)),alphaHair);",
      );
  };
  head.add(new T.Mesh(cap, mat));
  function fibers(parent, count, path, opacity) {
    const geo = new T.BufferGeometry(),
      pos = [],
      rgb = [];
    for (let j = 0; j < count; j++) {
      const c = new T.Color(
        [0x251917, 0x140e10, 0x4a3831, 0x38201c, 0x100b0d, 0x201718][j % 6],
      );
      let prev = path(j, 0);
      for (let k = 1; k <= 21; k++) {
        const next = path(j, k / 21);
        pos.push(...prev.toArray(), ...next.toArray());
        rgb.push(c.r, c.g, c.b, c.r, c.g, c.b);
        prev = next;
      }
    }
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    parent.add(
      new T.LineSegments(
        geo,
        new T.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity,
          depthWrite: false,
        }),
      ),
    );
  }
  fibers(
    head,
    940,
    (j, t) =>
      scalp(
        j * 2.39996 + 0.014 * sin(j + t * 7),
        t - 0.061 * (1 - t) * (0.45 + 0.55 * cos(17 * j)),
        1 +
          sin(j * 121) +
          (j % 23 === 0 ? 2 + 4 * sin(PI * t) * cos(2 * j) : 1),
      ),
    0.32,
  );
  // Fine wisps sweep across the temples in the direction of the part.
  fibers(
    head,
    148,
    (j, t) => {
      const side = j % 2 === 0 ? 1 : -1;
      const angle = side * (0.48 + 0.74 * (j / 148) + 0.16 * t);
      return scalp(
        angle,
        0.21 * (1 - t) - (0.045 + 0.042 * cos(j * 34)) * t,
        1 + 4 * sin(PI * t),
      );
    },
    0.27,
  );
  for (const s of [-1, 1]) {
    // Loose strands sweep from the part down past the temple.
    fibers(
      head,
      96,
      (j, t) => {
        const a = s * (0.61 + j * 0.004 + 0.53 * t);
        const v = scalp(
          a,
          0.164 * (1 - t) - t * (0.084 + 0.045 * sin(j * 11)),
          0.7 + 2 * sin(t * PI),
        );
        v.x += s * 4 * sin(PI * t + j * 0.035);
        return v;
      },
      0.38,
    );
    // Taper from the crown toward the tragus without crossing the ear.
    fibers(
      head,
      170,
      (j, t) => {
        const fraction = j / 170;
        const w = sin(j * 137);
        const start = scalp(s * (0.95 + 0.48 * fraction), 0.24 + 0.065 * w, -5);
        const end = new T.Vector3(
          s * (268 + 33 * fraction + 4 * w),
          372 + 42 * fraction + 31 * sin(2.39996 * j) - (j % 17 === 0 ? 36 : 0),
          88 - 89 * fraction + 13 * w,
        );
        const pt = start.lerp(end, t);
        pt.x += s * (18 + 5 * w) * sin(PI * t);
        pt.z += (15 + 5 * w) * sin(PI * t);
        return pt;
      },
      0.29,
    );
    const tail = new T.Group();
    tails.push(tail);
    head.add(tail);
    tail.position.set(s * 266, 202, -143);
    const path = (j, t) => {
      const a = j * 2.39996 + 0.33 * sin(t * 4 + j * 0.3);
      const length = 313 + 52 * cos(j * 43) + 24 * sin(6 * j);
      const radius =
        (31 + 39 * sin(PI * t * 0.91)) * (0.78 + 0.21 * cos(j * 12));
      return new T.Vector3(
        s * (85 * t + 18 * sin(4 * t) + 21 * t ** 3 * sin(j * 3 + 6 * t)) +
          radius * sin(a),
        -t * length,
        -44 * t + 17 * sin(t * 5 + j) * t + radius * cos(a),
      );
    };
    const locks = [];
    for (let j = 0; j < 20; j++) {
      const lock = new T.SphereGeometry(1, 8, 16, 0, 2 * PI, 0, PI - 0.001);
      const q = lock.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const t = Math.floor(i / 9) / 16,
          a = ((i % 9) * PI) / 4;
        const center = path(j, t);
        const r = (22 + 14 * sin(3 * t)) * (1 - t ** 4);
        q.setXYZ(i, center.x + r * cos(a), center.y, center.z + r * sin(a));
      }
      lock.computeVertexNormals();
      locks.push(lock);
    }
    tail.add(new T.Mesh(mergeGeometries(locks), dark));
    fibers(tail, 640, path, 0.64);
    // A folded grosgrain ribbon catches the light on both sides of each tie.
    const ribbon = new T.MeshStandardMaterial({
      color: 0x9b2532,
      roughness: 0.66,
      side: T.DoubleSide,
    });
    for (const d of [-1, 1]) {
      const ribbonGeo = new T.PlaneGeometry(1, 1, 24, 8);
      const attr = ribbonGeo.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        const t = attr.getX(i) + 0.5,
          h = attr.getY(i) * 2;
        const u = sin(t * PI);
        attr.setXYZ(
          i,
          d * (13 + u * 85),
          h * (12 + 25 * u) + s * d * 23 * u - 9,
          79 + 27 * sin(t * 2 * PI) + 6 * cos(h * 5) * u,
        );
      }
      ribbonGeo.computeVertexNormals();
      tail.add(new T.Mesh(ribbonGeo, ribbon));
    }
    oval(tail, ribbon, 0, -7, 86, 23, 25, 19, s * 0.22);

    for (let i = 0; i < 3; i++)
      oval(tail, band, 0, -i * 12, 0, 75, 21, 75, s * 0.38);
  }
}
const audio = $("audio"),
  music = $("#music"),
  pause = $("#pause"),
  zoom = $("#zoom");
let yaw = 0,
  close = false,
  playing = true,
  time = 0.38,
  last = 0,
  sound = false;
let drag,
  repaint = true;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = e.clientX;
};
canvas.onpointermove = (e) => {
  if (drag != null) {
    repaint = true;
    yaw += (e.clientX - drag) * 0.012;
    drag = e.clientX;
  }
};
canvas.onlostpointercapture = () => (drag = null);
function view(c) {
  repaint = true;
  close = c;
  zoom.textContent = c ? "全身" : "近看";
}
zoom.onclick = () => view(!close);
$("#reset").onclick = () => {
  yaw = 0;
  view(false);
};
function playback() {
  if (sound && playing) {
    if (audio.readyState > 0) audio.currentTime = time;
    audio.play().catch(() => {
      if (!playing || !sound) return;
      sound = false;
      music.textContent = "♫ 重试";
    });
  } else audio.pause();
  music.textContent = sound ? "♫ 关闭音乐" : "♫ 开启音乐";
  pause.textContent = playing ? "Ⅱ" : "▶";
  pause.setAttribute("aria-label", playing ? "暂停舞蹈" : "继续舞蹈");
}
music.onclick = () => {
  sound = !sound;
  if (sound) playing = true;
  playback();
};
pause.onclick = () => {
  playing = !playing;
  playback();
};
function resize() {
  repaint = true;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
}
resize();
addEventListener("resize", resize);
// GNM Body proportions retargeted in tailor.py. Bind points are in stage coordinates.
function costume(data) {
  const [length, count] = new Uint32Array(data, 0, 2);
  const joints = JSON.parse(
    new TextDecoder().decode(new Uint8Array(data, 8, length)),
  );
  const bones = {},
    points = {};
  for (const [name, [parent, p]] of Object.entries(joints)) {
    const bone = (bones[name] = new T.Bone());
    points[name] = new T.Vector3(...p);
    bone.position.copy(points[name]);
    if (parent) {
      bones[parent].add(bone);
      bone.position.sub(points[parent]);
    }
  }
  // The deltoid rolls through a fraction of each arm swing. This lets
  // the top of the raglan sleeve retain its volume above shoulder level.
  for (const side of [-1, 1]) {
    const roll = new T.Bone();
    roll.position.copy(bones["Arm" + side].position);
    bones.Chest.add(roll);
    bones["Roll" + side] = roll;
  }
  const start = 8 + length,
    vertex = new Float32Array(data, start, count * 10);
  const geo = new T.BufferGeometry();
  const layers = [],
    names = Object.keys(bones);
  const positions = [],
    colors = [],
    indices = [],
    weights = [];
  for (let i = 0; i < vertex.length; i += 10) {
    const joint = names[vertex[i + 6]];
    layers.push(
      joint.startsWith("Foot")
        ? 3
        : joint.startsWith("Wrist") ||
            (joint === "Chest" && names[vertex[i + 7]] === "Head")
          ? 2
          : joint === "Hips" || joint.startsWith("Leg")
            ? 1
            : 0,
    );
    positions.push(vertex[i], vertex[i + 1], vertex[i + 2]);
    colors.push(vertex[i + 3], vertex[i + 4], vertex[i + 5]);
    const shoulder = joint.startsWith("Arm");
    const roll = shoulder
      ? T.MathUtils.smoothstep(vertex[i + 1], 1.518, 1.742) * 0.79
      : 0;
    indices.push(
      vertex[i + 6],
      vertex[i + 7],
      0,
      shoulder ? names.indexOf(joint.replace("Arm", "Roll")) : 0,
    );
    weights.push(
      1 - vertex[i + 8] - vertex[i + 9] - roll,
      vertex[i + 8],
      vertex[i + 9],
      roll,
    );
  }
  geo.setAttribute("layer", new T.Float32BufferAttribute(layers, 1));
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(indices, 4));
  geo.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  geo.setIndex(
    new T.BufferAttribute(new Uint32Array(data, start + 40 * count), 1),
  );
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float layer; varying float surface; varying vec3 fabric;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsurface=layer;fabric=position;",
      );
    shader.fragmentShader =
      "varying float surface; varying vec3 fabric;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 // Filter the weave at distance so threads do not shimmer during turns.
 vec2 clothUV=vec2(fabric.x+.57*fabric.z,fabric.y);
 float footprint=max(fwidth(clothUV.x),fwidth(clothUV.y));
 float detail=1.-smoothstep(.001,.0045,footprint);
 float twill=sin(dot(clothUV,vec2(1040.,1350.)));
 float knit=cos(clothUV.x*1590.)*sin(clothUV.y*1150.);
 float grain=fract(sin(dot(floor(fabric*480.),vec3(12.98,74.2,45.4)))*43758.54)-.5;
 if(surface<1.5){
   diffuseColor.rgb*=1.+detail*(surface<.5?.063*knit:.077*twill)+(.035+.085*detail)*grain;
   if(surface>.5) diffuseColor.rgb*=1.+.028*sin(357.*clothUV.y+sin(clothUV.x*18.));
 }`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
      roughnessFactor=surface>2.5?.52:surface>1.5?.7:.91;`,
        );
  };
  const body = new T.SkinnedMesh(geo, mat);
  body.add(bones.Hips);
  body.bind(new T.Skeleton(Object.values(bones)));
  body.frustumCulled = false;
  return { body, bones, points };
}

async function start() {
  const [rig, data, map] = await Promise.all([
    fetch("rig.bin").then((r) => r.arrayBuffer()),
    fetch("face.bin").then((r) => r.arrayBuffer()),
    new T.TextureLoader().loadAsync("summer.jpg"),
  ]);
  const { body, bones, points } = costume(rig);
  pivot.add(body);
  const face = portrait(data, map);
  hair(map);
  pivot.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  function rot(name, x, y, z) {
    bones[name].rotation.set(x, y, z, "YZX");
  }
  // Solve the two leg segments to a floor target, then counter-rotate
  // the ankle so the sole stays level during the supporting step.
  function footwork(s, target, lift) {
    const hip = bones["Leg" + s],
      knee = bones["Knee" + s],
      foot = bones["Foot" + s];
    const d = target
      .clone()
      .sub(bones.Hips.position)
      .applyQuaternion(bones.Hips.quaternion.clone().invert())
      .sub(hip.position);
    const upper = -knee.position.y,
      lower = -foot.position.y;
    const distance = T.MathUtils.clamp(d.length(), 0.01, upper + lower);
    const angle = Math.acos(
      T.MathUtils.clamp(
        (distance ** 2 - upper ** 2 - lower ** 2) / (2 * upper * lower),
        -1,
        1,
      ),
    );
    const pitch =
      Math.atan2(-d.z, Math.hypot(d.x, d.y)) -
      Math.atan2(lower * sin(angle), upper + lower * cos(angle));
    hip.rotation.set(pitch, 0, Math.atan2(d.x, -d.y), "ZXY");
    knee.rotation.x = angle;
    foot.quaternion
      .copy(bones.Hips.quaternion)
      .multiply(hip.quaternion)
      .multiply(knee.quaternion)
      .invert();
    foot.rotateY(0.135 * s);
    foot.rotateX(-0.25 * lift);
  }
  // Test the two ends of the hand in chest space. Turn the arm outward
  // before the fingers reach the midline on a crossing gesture.
  const probe = new T.Vector3();
  function clearHands(side) {
    const arm = bones["Arm" + side],
      elbow = bones["Elbow" + side],
      wrist = bones["Wrist" + side];
    let turn = 0;
    for (const tip of [0, -0.095, -0.195]) {
      probe
        .set(0, tip, 0.045)
        .applyQuaternion(wrist.quaternion)
        .add(wrist.position);
      probe
        .applyQuaternion(elbow.quaternion)
        .add(elbow.position)
        .applyQuaternion(arm.quaternion);
      const clearance = tip === -0.195 ? 0.037 : 0.064;
      const distance = side * (arm.position.x + probe.x);
      if (distance < clearance && probe.z > 0.07) {
        const heading = Math.atan2(side * probe.x, probe.z);
        const target = Math.asin(
          T.MathUtils.clamp(
            (clearance - side * arm.position.x) / Math.hypot(probe.x, probe.z),
            -1,
            1,
          ),
        );
        turn = Math.max(turn, target - heading);
      }
    }
    arm.rotation.y = side * turn;
    bones["Roll" + side].quaternion.identity().slerp(arm.quaternion, 0.56);
  }
  function dance(beat) {
    const a = beat * PI,
      sway = sin(a / 2),
      bounce = cos(2 * a),
      step = sin(a),
      part = Math.floor(beat / 8);
    const hop = part === 3 ? Math.max(0, -bounce) ** 2 * 0.084 : 0;
    const shift = 0.097 * sway;
    const dip = 0.049 + 0.025 * bounce + 0.019 * sway ** 2;
    body.position.set(shift, hop - dip, 0);
    rot("Hips", 0.025, 0.11 * sway, -0.031 * sway);
    rot("Chest", 0.041 * bounce, -0.26 * sway + 0.065 * step, 0.137 * sway);
    rot(
      "Head",
      0.055 * cos(2 * a - 0.6),
      0.094 * sway,
      -0.18 * sin(a / 2 - 0.29),
    );
    for (const s of [-1, 1]) {
      const lift = Math.max(0, s * step) ** 2;
      const kick = lift * (part === 2 ? 0.235 : 0.115);
      const reach = part === 1 ? 0.152 : 0.065;
      footwork(
        s,
        new T.Vector3(
          s * (0.176 + lift * reach) - shift,
          points["Foot" + s].y + dip + lift * (part === 2 ? 0.177 : 0.112),
          kick,
        ),
        lift,
      );
      const poses = [
        [-0.18, 1.122 + s * 1.03 * sway, -0.35, 0.34],
        [
          -1.14 + 0.28 * step,
          0.54 + 0.26 * step,
          -0.9 + 0.51 * bounce,
          -0.28 + 0.22 * sway,
        ],
        [-0.31, 0.86 + 0.35 * bounce, -0.58, 1.24 * sway * s],
        [-0.14, 1.51 - 0.57 * cos(2 * a - 0.22) + 0.36 * s * step, -0.21, 0.26],
      ];
      const prev = poses[(part + 3) % 4],
        blend = Math.min(1, (beat % 8) * 1.32);
      const [x, z, ex, ez] = poses[part].map((v, i) =>
        T.MathUtils.lerp(prev[i], v, blend * blend * (3 - 2 * blend)),
      );
      rot("Arm" + s, x, 0, s * (z + 0.24 + 0.08 * sin(2 * a - 0.1)));

      rot("Elbow" + s, ex, 0, s * ez);
      rot(
        "Wrist" + s,
        0.16 * sin(a - 0.31),
        0.18 * s * sin(a * 0.5 - 0.4),
        s * 0.18 * cos(2 * a - 0.46),
      );
      clearHands(s);
      const tail = tails[(s + 1) / 2];
      tail.rotation.z =
        s * (0.11 - 0.082 * cos(2 * a - 0.86)) +
        0.14 * sin(a - 0.67) +
        0.085 * sin(0.5 * a - 0.5);
      tail.rotation.x =
        0.14 + 0.09 * sin(2 * a - 0.38) + s * 0.1 * sin(a * 0.5);
      tail.rotation.y = 0.18 * sin(a - 0.36);
    }
    for (const s of [-1, 1]) {
      const contact = contacts[(s + 1) / 2];
      bones["Foot" + s].getWorldPosition(contact.position);
      contact.material.opacity = Math.max(
        0,
        1 - (contact.position.y - 0.123) * 6,
      );
      const patch = sole[(s + 1) / 2];
      patch.material.opacity = contact.material.opacity ** 3;
      patch.position.copy(contact.position);
      const angle = yaw + s * 0.135;
      patch.rotation.order = "YXZ";
      patch.rotation.y = angle;
      patch.position.x += 0.076 * sin(angle);
      patch.position.z += 0.076 * cos(angle);
      patch.position.y = 0;
      contact.position.y = 0;
    }
    pivot.worldToLocal(bones.Head.getWorldPosition(head.position));
    head.quaternion
      .copy(bones.Hips.quaternion)
      .multiply(bones.Chest.quaternion)
      .multiply(bones.Head.quaternion);
    face.morphTargetInfluences[0] =
      0.33 + 0.16 * cos(a * 0.5) + 0.08 * sin(a * 0.25);
    // A quicker close and a slower release, away from the same beat on each phrase.
    const blinkAt = [3.2, 10.76, 19.4, 24.2, 29.7];
    face.morphTargetInfluences[1] = Math.max(
      ...blinkAt.map((mark) => {
        const phase = (beat - mark) / (beat < mark ? 0.1 : 0.172);
        return Math.exp(-phase * phase);
      }),
    );
  }
  function frame(now) {
    if (!playing && !repaint) {
      last = now;
      return;
    }
    repaint = false;
    if (playing)
      time = sound
        ? audio.currentTime % 16
        : (time + (last ? now - last : 0) / 1000) % 16;
    last = now;
    pivot.rotation.y = yaw;
    dance((time * 2) % 32);
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const scale = Math.min(
      Math.max(80, h - 143) / (close ? 0.82 : 2.56),
      w / (close ? 1.02 : 1.95),
    );
    const y = close ? head.position.y + 0.14 : 1.218;
    document.body.style.backgroundPosition = close
      ? "center center"
      : "center bottom";
    document.body.style.backgroundSize = close
      ? "max(100%, 310vh) auto"
      : "max(100%, " +
        (h * 0.5 - 1.218 * scale + Math.min(62, h * 0.077)) * 11 +
        "px) auto";
    camera.position.set(
      close ? head.position.clone().applyQuaternion(pivot.quaternion).x : 0,
      y + (close ? 0 : 0.85),
      10,
    );
    camera.lookAt(camera.position.x, y, 0);
    camera.right = w / (2 * scale);
    camera.left = -camera.right;
    camera.top = h / (2 * scale);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  $("#status").hidden = true;
  renderer.setAnimationLoop(frame);
}
start().catch((e) => {
  console.error(e);
  $("#status").textContent = "加载失败，请刷新重试";
});
