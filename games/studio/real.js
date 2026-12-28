import { mergeGeometries } from "../animal-push/vendor/examples/jsm/utils/BufferGeometryUtils.js";
import * as T from "three";

const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(32, 1, 0.1, 40);
const pivot = new T.Group();
scene.add(pivot);
scene.add(new T.HemisphereLight(0xfffaff, 0xffe1c7, 1.16));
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
    l.shadow.radius = 6;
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
light(-4, 4.5, 4.2, 0xfff7ea, 2.57);
light(-2.9, 4, -4, 0xffe0bd, 2.43);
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
const floor = new T.Mesh(
  new T.PlaneGeometry(10, 7),
  new T.ShadowMaterial({ color: 0x472715, opacity: 0.205, depthWrite: false }),
);
floor.rotation.x = -(Math.PI / 2);
floor.receiveShadow = true;
// Soften the projected shadow towards the back of the photographed floor.
floor.material.onBeforeCompile = (shader) => {
  shader.vertexShader =
    "varying float floorDepth;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nfloorDepth=position.y;",
    );
  shader.fragmentShader =
    "varying float floorDepth;\n" +
    shader.fragmentShader.replace(
      "#include <tonemapping_fragment>",
      "gl_FragColor.a*=1.-smoothstep(.55,1.95,floorDepth);\n#include <tonemapping_fragment>",
    );
};
scene.add(floor);
const penumbra = shadow(2.72, 1.76, 0);
penumbra.position.set(0.55, 0, -0.32);
penumbra.rotation.order = "YXZ";
penumbra.rotation.y = 0.64;
penumbra.material.opacity = 0.33;
const sole = [shadow(0.32, 0.72, 0), shadow(0.32, 0.72, 0)];
const contacts = [shadow(0.48, 0.83, 0), shadow(0.48, 0.83, 0)];
const { sin, cos, PI } = Math;
const head = new T.Group(),
  tails = [];
pivot.add(head);
head.scale.setScalar(0.000547);
function morphNormals(geo) {
  // Match lighting to the altered geometry
  // Compute normal deltas once, not on every frame.
  const deformed = new T.BufferGeometry();
  deformed.setIndex(geo.index);
  const rest = geo.attributes.position;
  const pose = rest.clone();
  deformed.setAttribute("position", pose);
  geo.morphAttributes.normal = geo.morphAttributes.position.map((delta) => {
    for (let k = 0; k < pose.array.length; k++)
      pose.array[k] = rest.array[k] + delta.array[k];
    deformed.computeVertexNormals();
    const normals = deformed.attributes.normal.clone();
    for (let k = 0; k < normals.array.length; k++)
      normals.array[k] -= geo.attributes.normal.array[k];
    return normals;
  });
}
// Local cloth correctives in bind space. Each sleeve and trouser leg
// has an independent compression field. The neck and shoes stay fixed.
function tailorFolds(geo, names, points) {
  const { position, skinIndex, layer } = geo.attributes;
  const offsets = Array.from(
    { length: 7 },
    () => new T.BufferAttribute(new Float32Array(position.count * 3), 3),
  );
  const smooth = T.MathUtils.smoothstep;
  const bell = (u) => Math.exp(-u * u);
  for (let i = 0; i < position.count; i++) {
    const name = names[skinIndex.getX(i)];
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    const s = x < 0 ? -1 : 1,
      k = s < 0 ? 0 : 1;
    if (name === "Chest" && layer.getX(i) === 0 && y < 1.718) {
      const angle = Math.atan2(x, z);
      const side = smooth(Math.abs(x), 0.045, 0.24);
      const lower = 1 - smooth(y, 1.14, 1.54);
      const drape =
        bell((y - 1.304) / 0.135) *
        sin(53 * y - 4.8 * Math.abs(x) + 2.4 * cos(angle * 2));
      const pinch = 0.011 * drape * side;
      const lift =
        0.056 * side * lower + 0.022 * side * bell((y - 1.55) / 0.12);
      offsets[k].setXYZ(
        i,
        pinch * sin(angle) - s * 0.012 * side * lower,
        lift,
        pinch * cos(angle),
      );
      const settle =
        0.008 * bell((y - 1.212) / 0.08) * sin(68 * y + 3.8 * sin(2 * angle));
      offsets[6].setXYZ(
        i,
        settle * sin(angle),
        0.013 * lower,
        settle * cos(angle),
      );
    } else if (name.startsWith("Arm")) {
      const u = y - points["Elbow" + s].y;
      const a = Math.atan2(x - points["Arm" + s].x, z);
      const inner = 0.5 + 0.5 * cos(a);
      const fold =
        bell(u / 0.097) *
        (0.009 * sin(87 * u + 2.9 * sin(a) + 0.7 * s) * inner + 0.006);
      offsets[k + 2].setXYZ(
        i,
        fold * sin(a),
        -0.012 * inner * sin(35 * u) * bell(u / 0.09),
        fold * cos(a),
      );
      const pull =
        bell((y - 1.56) / 0.075) * (0.005 * sin(61 * y + 3 * cos(a)) + 0.003);
      offsets[k].setXYZ(
        i,
        pull * sin(a),
        0.004 * sin(a) * s * bell((y - 1.62) / 0.085),
        pull * cos(a),
      );
    } else if (name.startsWith("Leg")) {
      const u = y - points["Knee" + s].y;
      const a = Math.atan2(x - points["Leg" + s].x, z);
      const crease = sin(76 * u + 1.8 * cos(a) + s * 2 * sin(a));
      const fold =
        bell(u / 0.105) * (0.013 * crease * (0.6 - 0.4 * cos(a)) + 0.007);
      offsets[k + 4].setXYZ(
        i,
        fold * sin(a),
        -0.008 * bell(u / 0.1) * sin(28 * u),
        fold * cos(a),
      );
    }
  }
  geo.morphAttributes.position = offsets;
  geo.morphTargetsRelative = true;
  morphNormals(geo);
}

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
  // The previous asset had only two expressions and no measured scalp.
  if (data.byteLength !== 8 + n * 32 * 4 + count * 2 + 257 * 74 * 4)
    throw new Error("Incompatible portrait data");
  const geo = new T.BufferGeometry();
  for (const [key, size] of Object.entries({
    position: 3,
    uv: 2,
    color: 3,
    coverage: 1,
    roots: 1,
    eyeball: 1,
  }))
    geo.setAttribute(key, read(size));
  geo.morphAttributes.position = Array.from({ length: 7 }, () => read(3));
  geo.morphTargetsRelative = true;
  geo.setIndex(new T.BufferAttribute(new Uint16Array(data, offset, count), 1));
  geo.computeVertexNormals();
  morphNormals(geo);
  offset += count * 2;
  const fit = {
    edge: new Float32Array(data, offset, 257),
    radii: new Float32Array(data, offset + 257 * 4, 257 * 73),
  };
  const blink = { value: new T.Vector2() },
    look = { value: new T.Vector2() };
  const warmth = { value: 0 };
  const material = new T.MeshStandardMaterial({
    roughness: 0.78,
    map,
    vertexColors: true,
    side: T.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.blink = blink;
    shader.uniforms.warmth = warmth;
    shader.uniforms.look = look;
    shader.vertexShader =
      "attribute float coverage,roots,eyeball; varying float weightUV,hairRoot,ocular;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nweightUV=coverage;hairRoot=roots;ocular=eyeball;",
      );
    shader.fragmentShader =
      "uniform float warmth;uniform vec2 blink,look; varying float weightUV,hairRoot,ocular;\n" +
      shader.fragmentShader.replace("#include <map_fragment>", "").replace(
        "#include <color_fragment>",
        `#include <color_fragment>
          vec2 shifted=vMapUv-ocular*(look+vec2(sign(vMapUv.x-.5)*3.7,0.))/1254.;
          vec2 pixel=shifted*1254.-vec2(633.,531.);
          vec2 cheek=(vec2(abs(pixel.x),pixel.y)-vec2(153.,96.))/vec2(87.,62.);
          vec2 mouth=(pixel-vec2(0.,226.))/vec2(96.,32.);
          float flush=exp(-dot(cheek,cheek))*weightUV;
          float lip=exp(-dot(mouth,mouth))*weightUV;
          vec3 portrait=texture2D(map,shifted).rgb;
          diffuseColor.rgb=mix(diffuseColor.rgb,portrait,weightUV);
          diffuseColor.rgb*=1.+vec3(.055,-.032,-.013)*flush*(.45+warmth);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.019,.009,.007),smoothstep(.02,1.,hairRoot));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
    vec2 eye=(shifted*1254.-vec2(633.,531.));
    eye.x=abs(eye.x)-108.;
    float cornea=(1.-smoothstep(.63,1.,length(eye/vec2(29.,16.))))*weightUV;
    roughnessFactor=mix(.79-.22*lip-.07*flush,.36,cornea);
    float enamel=step(.82,diffuseColor.g/max(diffuseColor.r,.01))*(1.-weightUV)*step(.16,diffuseColor.r);
    roughnessFactor=mix(roughnessFactor,.54,enamel);`,
      )
      .replace(
        "#include <opaque_fragment>",
        `
    // Soft skin sheen falls away from the eyes, hairline and teeth.
    float skinMask=(1.-ocular)*(1.-hairRoot)*(1.-enamel)*smoothstep(.13,.36,diffuseColor.r);
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=skinMask*rim*vec3(.041,.023,.016);
    // Warm reflected light on enamel and a soft highlight from the window.
    outgoingLight=mix(outgoingLight,diffuseColor.rgb*.66,.36*enamel);
    vec2 glint=shifted*1254.-vec2(vMapUv.x<.5?517.:733.,523.);
    float reflection=1.-smoothstep(.48,1.15,length(glint/vec2(4.,5.)));
    outgoingLight+=vec3(.27,.247,.21)*cornea*reflection*ocular*(1.-(vMapUv.x>.5?blink.x:blink.y));
    #include <opaque_fragment>`,
      );
  };
  const mesh = new T.Mesh(geo, material);
  mesh.userData.look = look.value;
  mesh.userData.fit = fit;
  mesh.onBeforeRender = () => {
    warmth.value = mesh.morphTargetInfluences[0];
    blink.value.set(
      mesh.morphTargetInfluences[1],
      mesh.morphTargetInfluences[2],
    );
  };
  eyelashes(mesh);
  head.add(mesh);
  return mesh;
}
// Anchor each tapered lash to the upper lid rim in the GNM v3 topology.
// Inherit all seven facial offsets and rotate the tips as the eyelid closes.
function eyelashes(face) {
  const { attributes, morphAttributes } = face.geometry;
  const points = [],
    rgba = [],
    targets = morphAttributes.position.map(() => []);
  const rim = [
    6098, 6123, 6122, 6121, 6120, 6119, 6118, 6117, 6116, 6115, 6114, 6113,
    6112, 6124,
  ];
  function interpolate(attribute, i, f) {
    return new T.Vector3()
      .fromBufferAttribute(attribute, i[0])
      .lerp(new T.Vector3().fromBufferAttribute(attribute, i[1]), f);
  }
  for (const side of [-1, 1]) {
    const indices = rim.map((i) => (side === 1 ? i : i + 6128));
    for (let j = 0; j < 52; j++) {
      const along = (j + 0.34 + 0.22 * sin(j * 18.1)) / 52;
      const u = along * (indices.length - 1),
        a = Math.floor(u),
        pair = indices.slice(a, a + 2);
      const base = interpolate(attributes.position, pair, u - a);
      const deltas = morphAttributes.position.map((attr) =>
        interpolate(attr, pair, u - a),
      );
      const length =
        (7 + 11 * sin(along * 2.35)) * (0.86 + 0.15 * cos(j * 13.9));
      for (let k = 0; k < 4; k++)
        for (const t of [k / 4, (k + 1) / 4]) {
          const outward = side * (along - 0.35 + 0.09 * sin(j * 3.76));
          points.push(
            base.x + length * t * outward,
            base.y + length * t * (0.58 * t - 0.18),
            base.z + 1.9 + length * t * 0.82,
          );
          rgba.push(0.026, 0.013, 0.01, 0.71 * (1 - t * t));
          deltas.forEach((d, i) => {
            const closing = i === (side === 1 ? 1 : 2);
            targets[i].push(d.x, d.y - (closing ? length * t * 0.78 : 0), d.z);
          });
        }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgba, 4));
  geo.morphAttributes.position = targets.map(
    (a) => new T.Float32BufferAttribute(a, 3),
  );
  geo.morphTargetsRelative = true;
  const lashes = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
  );
  lashes.morphTargetInfluences = face.morphTargetInfluences;
  face.add(lashes);
}
// A soft window reflection perpendicular to each strand. Compute it in
// view space so the sheen travels over the hair as the head turns.
function strandMaterial(opacity) {
  const material = new T.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec3 tangentHair;\n" +
      shader.vertexShader.replace(
        "#include <color_vertex>",
        `#include <color_vertex>
    vec3 tangentV=normalize(mat3(modelViewMatrix)*tangentHair+vec3(0.,.00001,0.));
    vec3 halfVector=normalize(vec3(-.44,.55,1.7));
    float dotTH=dot(tangentV,halfVector);
    float gloss=pow(max(0.,1.-dotTH*dotTH),18.);
    vColor.rgb+=vec3(.033,.024,.018)*gloss;`,
      );
  };
  return material;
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
function hair(map, fit) {
  const dark = new T.MeshStandardMaterial({
    color: 0x211617,
    roughness: 0.67,
    side: T.DoubleSide,
  });
  const band = new T.MeshStandardMaterial({ color: 0xa62d31, roughness: 0.8 });
  const cap = new T.SphereGeometry(1, 256, 80, 0, PI * 2, 0, PI - 0.001);
  const { position: p, uv } = cap.attributes;
  const mask = [];
  // Sample the fitted head in cylindrical coordinates. The first few
  // millimetres follow the actual skin before the hair gains volume.
  const { edge, radii } = fit;
  const lerp = T.MathUtils.lerp,
    smooth = T.MathUtils.smoothstep;
  function radial(a, y, extra = 0) {
    const u = (T.MathUtils.euclideanModulo(a + PI, 2 * PI) * 128) / PI;
    const i = Math.floor(u);
    const v = T.MathUtils.clamp((y - 60) / 10, 0, 71.999);
    const j = Math.floor(v);
    const at = (k) => lerp(radii[73 * k + j], radii[73 * k + j + 1], v - j);
    const r = lerp(at(i), at(i + 1), u - i) + extra;
    return new T.Vector3(r * sin(a), y, r * cos(a));
  }
  function line(a) {
    const u = (T.MathUtils.euclideanModulo(a + PI, 2 * PI) * 128) / PI;
    return lerp(edge[Math.floor(u)], edge[Math.floor(u) + 1], u % 1);
  }
  function scalp(a, t, offset) {
    const root = line(a);
    const lat = lerp(Math.asin((root - 433) / 428), PI / 2, t);
    const y = 433 + 428 * sin(lat);
    const behind = smooth(-cos(a), -0.11, 0.86);
    const dir = a + 0.15 * sin(PI * t) * cos(a);
    const tuft =
      offset + 0.86 * sin(19 * dir + 4 * t) + 0.54 * sin(31 * dir + 3 * t);
    const ct = cos(lat);
    // Use a common crown and a fuller occipital arc. A separate front
    // radius lets the contour meet the forehead with no overhanging lip.
    const outer = new T.Vector3(
      (329 + tuft) * sin(dir) * ct,
      y + tuft * sin(lat),
      -26 + (367 + 14 * behind + tuft) * cos(dir) * ct,
    );
    const base = radial(a, y, -5 + tuft + 13 * smooth(y - root, 0, 61));
    const aboveEar = smooth(y, 345, 550);
    const side = smooth(Math.abs(sin(a)), 0.64, 0.97);
    const arc = lerp(
      smooth(y - root, 0, 147),
      smooth(y - root, -30, 145),
      behind,
    );
    const bulk = lerp(arc, aboveEar * arc, side);
    const point = base.lerp(outer, bulk);
    const ear =
      (1 - smooth(y, 334, 421)) * (1 - smooth(Math.abs(point.z + 12), 49, 100));
    point.x *= 1 - 0.09 * ear;
    return point;
  }
  for (let i = 0; i < p.count; i++) {
    const a = ((i % 257) * PI) / 128 - PI,
      t = 1 - Math.floor(i / 257) / 80;
    const v = scalp(a, t, 0);
    p.setXYZ(i, v.x, v.y, v.z);
    uv.setXY(i, (632 + 0.93 * v.x) / 1254, (907 - v.y) / 1254);
    mask.push(smooth(v.z, -30, 143) * smooth(v.y, 462, 585));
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
        "diffuseColor.rgb=mix(diffuseColor.rgb,min(texture2D(map,vMapUv).rgb,vec3(.26,.18,.14)),alphaHair);",
      );
  };
  head.add(new T.Mesh(cap, mat));
  function fibers(parent, count, path, opacity, taper = false, tips = false) {
    const geo = new T.BufferGeometry(),
      pos = [],
      tangents = [],
      rgb = [];
    const segments = count > 1500 || count === 880 || count === 130 ? 9 : 19;
    for (let j = 0; j < count; j++) {
      const c = new T.Color(
        [0x251917, 0x140e10, 0x4a3831, 0x38201c, 0x100b0d, 0x201718][j % 6],
      );
      let prev = path(j, 0);
      for (let k = 1; k <= segments; k++) {
        const next = path(j, k / segments);
        pos.push(...prev.toArray(), ...next.toArray());
        const dx = next.x - prev.x,
          dy = next.y - prev.y,
          dz = next.z - prev.z;
        tangents.push(dx, dy, dz, dx, dy, dz);
        const alpha = (k) =>
          tips
            ? 1 - T.MathUtils.smoothstep(k, segments * 0.68, segments)
            : taper
              ? T.MathUtils.smoothstep(k, 0, segments * 0.47)
              : 1;
        rgb.push(c.r, c.g, c.b, alpha(k - 1), c.r, c.g, c.b, alpha(k));
        prev = next;
      }
    }
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 4));
    geo.setAttribute("tangentHair", new T.Float32BufferAttribute(tangents, 3));
    parent.add(new T.LineSegments(geo, strandMaterial(opacity)));
  }
  const rand = (n) =>
    T.MathUtils.euclideanModulo(sin(n * 78.233 + 1.37) * 43758.5453, 1);
  fibers(
    head,
    1290,
    (j, t) => {
      const a = j * 2.399963;
      return scalp(
        a + 0.008 * sin(6 * t + j),
        t,
        1.2 + rand(j) * 1.8 + (j % 31 === 0 ? 8 : 0) * sin(PI * t),
      );
    },
    0.28,
  );
  // Different root depths, lengths and curvature break up the silhouette.
  // Grow hairs from the skin and comb them back along the neighbouring roots.
  function babyHair(j, t, fine) {
    const s = j % 2 ? 1 : -1;
    const a = s * (fine ? 0.72 + 1.36 * rand(j) : PI * rand(j));
    const turn = lerp(
      -0.23 + 0.07 * rand(j * 11),
      s * (0.03 + 0.09 * rand(11 * j)),
      smooth(Math.abs(a), 0.42, 0.92),
    );
    const u = a + turn * (t - 0.2) + 0.01 * sin(t * PI + j);
    const y = line(a);
    const depth = (fine ? 13 : 9) + (fine ? 38 : 40) * rand(j + 7);
    const rise = lerp(-depth, 55 + 64 * rand(j + 5), t);
    const h = y + rise + 7 * sin(PI * t) * sin(j);
    const lift =
      1.7 + rand(j * 13) * 1.8 + sin(PI * t) * (3 + 4 * rand(j + 32));
    const base = radial(u, h, lift);
    const lat = Math.asin(T.MathUtils.clamp((h - 433) / 428, -1, 1));
    const lower = Math.asin((line(u) - 433) / 428);
    if (h < 371 && Math.abs(base.z) < 71) base.x *= 0.86;
    return base.lerp(
      scalp(u, Math.max(0, (lat - lower) / (PI / 2 - lower)), 2),
      smooth(rise, 0, 55),
    );
  }
  fibers(head, 1350, (j, t) => babyHair(j, t, false), 0.23, true);
  fibers(head, 880, (j, t) => babyHair(j, t, true), 0.26, true);
  // Locks fan out from the part and turn towards the two low ties.
  // Bias the strand thickness and reflections together within each bundle.
  fibers(
    head,
    1260,
    (j, t) => {
      const s = j % 2 ? 1 : -1;
      const q = rand(Math.floor(j / 5) * 17) + rand(j) * 0.025;
      const u = t * t * (3 - 2 * t);
      const start = 0.27 + 0.12 * q;
      const a = lerp(start, s * (1.97 + 0.75 * q), u);
      // Interpolate in height, not across the scalloped hairline:
      // neighbouring locks must not dip into the notch above the ear.
      const h =
        lerp(682 + 171 * q, 236 + 104 * q, u ** (1.56 + q)) +
        6 * sin(t * PI * 2 + q * 5);
      const lower = Math.asin((line(a) - 433) / 428);
      const v = Math.max(
        0.018,
        (Math.asin((h - 433) / 428) - lower) / (PI / 2 - lower),
      );
      return scalp(
        a + 0.009 * sin(j + t * 7),
        v,
        1.3 + rand(j) * 3 + (j % 45 === 0 ? 5 : 0) * sin(PI * t),
      );
    },
    0.18,
    true,
  );
  // Sweep the upper section across the crown and down the back.
  fibers(
    head,
    1280,
    (j, t) => {
      const s = j % 2 ? 1 : -1;
      const q = rand(j + 204);
      const a = s * lerp(2.97 - 0.13 * q, 2.04 + 0.69 * q, t);
      const h = lerp(858 - 331 * q, 192 + 85 * q, t ** 1.16);
      const lower = Math.asin((line(a) - 433) / 428);
      const v = Math.max(
        0.014,
        (Math.asin((h - 433) / 428) - lower) / (PI / 2 - lower),
      );
      return scalp(a + 0.014 * sin(j + 4 * t), v, 2 + rand(j) * 2);
    },
    0.19,
    true,
  );
  for (const s of [-1, 1]) {
    // Gather the hair at the nape behind each ribbon.
    // Fine, tapered wisps in front of the pinna. The free ends vary in
    // length and bend back toward the ear instead of forming a blunt edge.
    fibers(
      head,
      130,
      (j, t) => {
        const q = rand(j + 551);
        const root = s * (1.12 + 0.223 * q);
        const endY = 325 + 73 * rand(j + 264) + 49 * Math.abs(q - 0.65);
        const angle =
          root +
          s * (0.065 * (1 - t) - 0.026 * sin(PI * t) + 0.016 * sin(5 * t + j));
        const h = lerp(endY, 489 + 33 * rand(j), t);
        const point = radial(angle, h, 2 + 5 * rand(j + 71) + 3 * sin(PI * t));
        const lat = Math.asin((h - 433) / 428);
        const lo = Math.asin((line(angle) - 433) / 428);
        return point.lerp(
          scalp(angle, Math.max(0, (lat - lo) / (PI / 2 - lo)), 2),
          smooth(t, 0.3, 0.93),
        );
      },
      0.35,
      true,
    );
    const gather = oval(head, dark, s * 220, 242, -167, 68, 113, 69, s * 0.54);
    gather.rotation.x = -0.21;
    fibers(
      head,
      280,
      (j, t) => {
        const spread = rand(j) * 2 * PI;
        const a = s * (2.09 + 0.46 * rand(j + 13));
        const start = scalp(a, 0.18 + 0.13 * rand(j + 81), 3);
        const end = new T.Vector3(
          s * (257 + 43 * cos(spread)),
          212,
          -155 + 43 * sin(spread),
        );
        const pt = start.lerp(end, t);
        pt.x += s * 27 * sin(t * PI);
        pt.z -= 19 * sin(t * PI);
        return pt;
      },
      0.46,
      true,
    );
    const tail = new T.Group();
    tails.push(tail);
    head.add(tail);
    tail.position.set(s * 257, 202, -155);
    const path = (j, t) => {
      const a = j * 2.39996 + 0.25 * sin(t * 4 + j * 0.3) + 0.24 * t * t;
      const length = 319 + 44 * cos(j * 43 + s) + 32 * sin(6 * j);
      const radius =
        (32 + 35 * sin(PI * t * 0.96)) * (0.78 + 0.21 * cos(j * 12));
      return new T.Vector3(
        s *
          (88 * t +
            21 * sin(4 * t) +
            24 * t ** 3 * sin(j * 3 + 6 * t) -
            18 * t ** 4) +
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
        const r = (21 + 12 * sin(3 * t)) * (1 - t ** 2.8);
        q.setXYZ(i, center.x + r * cos(a), center.y, center.z + r * sin(a));
      }
      lock.computeVertexNormals();
      locks.push(lock);
    }
    tail.add(new T.Mesh(mergeGeometries(locks), dark));
    // Each lock guides a fan of finer hairs that separate at the ends.
    fibers(
      tail,
      1120,
      (j, t) => {
        const guide = j % 20,
          a = j * 2.39996;
        const u = t * (0.93 + 0.07 * rand(j + 17));
        const p = path(guide, u);
        const spread =
          (20 + 12 * sin(3 * u)) *
          (1 - 0.56 * u ** 3) *
          (0.65 + 0.55 * rand(j + 34));
        p.x += spread * sin(a + 0.6 * t) + t * t * 12 * sin(j + 4 * t);
        p.z += spread * cos(a + 0.6 * t);
        p.y -= t * t * (8 + 60 * rand(j + 7));
        return p;
      },
      0.53,
      false,
      true,
    );
    // Bend the dense locks and the fine strands together. Store two
    // bending modes, with zero displacement at the hair tie. These also
    // drive the depth pass, keeping the shadows attached to the ends.
    tail.userData.bend = [0, 0];
    for (const lock of tail.children) {
      const geo = lock.geometry;
      const p = geo.attributes.position;
      const modes = [p.clone(), p.clone()];
      for (let i = 0; i < p.count; i++) {
        const along = T.MathUtils.clamp(-p.getY(i) / 358, 0, 1);
        const gain = along * along;
        modes[0].setXYZ(i, 47 * gain, 9 * gain * s, 0);
        modes[1].setXYZ(i, 0, 4 * gain, -27 * gain);
      }
      geo.morphAttributes.position = modes;
      geo.morphTargetsRelative = true;
      lock.updateMorphTargets();
      lock.morphTargetInfluences = tail.userData.bend;
    }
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
        : joint.startsWith("Digit") ||
            joint.startsWith("Wrist") ||
            (joint === "Chest" && names[vertex[i + 7]] === "Head")
          ? 2
          : joint === "Hips" ||
              joint.startsWith("Leg") ||
              joint.startsWith("Knee")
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
  tailorFolds(geo, names, points);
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
 }
 // The patch is embroidered directly on the deformed chest, including
 // its perimeter stitching and small relief along the edge.
 if(surface<.5 && fabric.z>.105 && abs(fabric.x)<.11 && fabric.y>1.39 && fabric.y<1.61){
    vec2 p=fabric.xy-vec2(0.,1.505);
    float r=length(p);
    float angle=atan(p.x,p.y);
    float sector=mod(angle+.62831853,1.25663706)-.62831853;
    vec2 v=r*vec2(sin(abs(sector)),cos(sector))-vec2(0.,.051);
    vec2 edge=vec2(.0135,-.0324);
    float star=v.x*edge.y-v.y*edge.x;
    float aa=max(.00045,fwidth(r)*.6);
    float thread=.93+.07*sin(angle*122.)*detail;
    float outline=1.-smoothstep(.068-aa,.068+aa,r);
    float crest=smoothstep(-aa*.036,aa*.036,star);
    vec3 felt=vec3(.38,.034,.049)*(.94+.24*grain*detail);
    vec3 yarn=vec3(.86,.74,.57)*thread;
    float piping=1.-smoothstep(.002-aa,.002+aa,abs(r-.059));
    float running=step(.0,sin(angle*45.))*(1.-smoothstep(0.,.0016+aa,abs(r-.074)));
    vec3 badge=mix(felt,yarn,max(crest,piping));
    diffuseColor.rgb*=1.-.24*exp(-abs(r-.068)*235.);
    diffuseColor.rgb=mix(diffuseColor.rgb,badge,outline);
    diffuseColor.rgb=mix(diffuseColor.rgb,felt,.74*running);
 }
 if(surface<.5 && abs(fabric.x)<.24 && fabric.y>1.53 && abs(fabric.z)>.096){
   float seam=abs(fabric.x)+1.03*(fabric.y-1.605)-.212;
   float stitch=1.-smoothstep(.0007,.0018+footprint,abs(seam+.009));
   diffuseColor.rgb*=1.-.28*stitch*(.63+.37*sin(630.*fabric.y));
 }
 if(surface>.5 && surface<1.5){
   float fade=1.-smoothstep(.84,.93,fabric.y);
   float wear=detail*(.5+.5*sin(654.*clothUV.y+1.14*sin(95.*clothUV.x)));
   diffuseColor.rgb*=1.+fade*.14*(wear-.25);
 }
`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
      roughnessFactor=surface>2.5?.52:surface>1.5?.63:.91;
      if(surface>1.5 && surface<2.5){
        float nails=smoothstep(.31,.43,diffuseColor.b)*smoothstep(.62,.81,diffuseColor.r);
        roughnessFactor-=.21*nails;
      }`,
        );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      if(surface>1.5 && surface<2.5){
        float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight+=vec3(.051,.022,.014)*rim;
      }
      #include <opaque_fragment>`,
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
    fetch("rig.bin?cloth=3").then((r) => r.arrayBuffer()),
    fetch("face.bin?fit=4").then((r) => r.arrayBuffer()),
    new T.TextureLoader().loadAsync("summer.jpg"),
  ]);
  const { body, bones, points } = costume(rig);
  pivot.add(body);
  const face = portrait(data, map);
  hair(map, face.userData.fit);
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
  // Curves for the four phrases: point, frame the face, flick, open.
  const fingers = ["thumb", "index", "middle", "ring", "pinky"];
  function gesture(side, part, blend, a, sway, step) {
    const active = T.MathUtils.smoothstep(side * sway, -0.32, 0.89);
    const fan = Math.max(0, -cos(2 * a - 0.2));
    function curl(phrase, index) {
      switch (phrase) {
        case 0:
          return index === 1 ? 0.17 - 0.16 * active : 0.29 + 0.69 * active;
        case 1:
          return 0.17 + 0.09 * cos(2 * a - 0.21 * index);
        case 2:
          return 0.13 + 0.53 * (0.5 + 0.5 * sin(a - 0.14 * index) * side);
        default:
          return 0.21 - 0.17 * fan;
      }
    }
    const spread = [0, -0.094, -0.022, 0.054, 0.14];
    const previous = (part + 3) % 4;
    const openness = T.MathUtils.lerp(
      [0.12, 0.67, 0.36, 0.94][previous],
      [0.12, 0.67, 0.36, 0.94][part],
      blend,
    );
    for (let i = 0; i < 5; i++) {
      const flex = T.MathUtils.lerp(curl(previous, i), curl(part, i), blend);
      for (let j = 1; j <= 3; j++) {
        const name = "Digit_" + fingers[i] + "_" + j + "_" + side;
        if (i === 0)
          rot(name, 0.078 * flex, side * 0.19 * flex, -side * 0.29 * flex);
        else
          rot(
            name,
            j === 1 ? spread[i] * openness : 0,
            0,
            -side * flex * [0, 0.85, 1.18, 0.7][j],
          );
      }
    }
    // The palm turns outwards as the wrist lifts.
    return (
      side *
      T.MathUtils.lerp(
        [0.53 * active, 0.01, 0.28 * step, 0.87][previous],
        [0.53 * active, 0.01, 0.28 * step, 0.87][part],
        blend,
      )
    );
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
    rot(
      "Chest",
      -0.027 + 0.035 * bounce,
      -0.26 * sway + 0.065 * step,
      0.137 * sway,
    );
    rot(
      "Head",
      -0.049 + 0.037 * cos(2 * a - 0.6) - 0.041 * sway ** 2,
      0.125 * sway - 0.051 * step,
      -0.127 * sin(a / 2 - 0.29),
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
        [
          -0.18,
          1.19 + (s * 1.07 * Math.tanh(1.7 * sway)) / Math.tanh(1.7),
          -0.35,
          0.34,
        ],
        [
          -0.974 + 0.18 * step,
          0.54 + 0.26 * step,
          -0.81 + 0.4 * bounce,
          -0.12 + 0.19 * sway,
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
        0.13 * s * sin(a * 0.5 - 0.4) +
          gesture(s, part, blend * blend * (3 - 2 * blend), a, sway, step),
        s * 0.18 * cos(2 * a - 0.46),
      );
      clearHands(s);
      const k = s < 0 ? 0 : 1;
      const fold = body.morphTargetInfluences;
      fold[k] = T.MathUtils.smoothstep(
        Math.abs(bones["Arm" + s].rotation.z),
        0.37,
        2.45,
      );
      fold[k + 2] = Math.min(1, Math.hypot(ex, ez) / 1.32);
      fold[k + 4] = T.MathUtils.smoothstep(
        bones["Knee" + s].rotation.x,
        0.23,
        1.52,
      );
      const tail = tails[(s + 1) / 2];
      tail.rotation.z =
        s * (0.11 - 0.082 * cos(2 * a - 0.86)) +
        0.14 * sin(a - 0.67) +
        0.085 * sin(0.5 * a - 0.5);
      tail.rotation.x =
        0.21 + 0.085 * sin(2 * a - 0.38) + s * 0.1 * sin(a * 0.5);
      tail.rotation.y = 0.18 * sin(a - 0.36);
      tail.userData.bend[0] =
        0.58 * sin(a - 1.36) - s * 0.33 * cos(2 * a - 1.8);
      tail.userData.bend[1] =
        s * 0.43 * sin(a * 0.5 - 1.6) + 0.44 * sin(2 * a - 1.3);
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
    body.morphTargetInfluences[6] = 0.54 * sin(2 * a - 0.66) + hop * 4;
    pivot.worldToLocal(bones.Head.getWorldPosition(head.position));
    head.quaternion
      .copy(bones.Hips.quaternion)
      .multiply(bones.Chest.quaternion)
      .multiply(bones.Head.quaternion);
    // Sample the wrists after the shoulder and hand correction. A small
    // lead in the gaze anticipates the arm sweep. Heights are chest-relative.
    const wrist = (s) =>
      bones.Chest.worldToLocal(
        bones["Wrist" + s].getWorldPosition(new T.Vector3()),
      );
    const l = wrist(-1),
      r = wrist(1);
    const smooth = T.MathUtils.smoothstep;
    const raised = smooth(Math.max(l.y, r.y), 0.52, 0.94);
    const reach = smooth(Math.max(l.z, r.z), 0.21, 0.48);
    const framing = reach * (1 - smooth(l.distanceTo(r), 0.28, 0.67));
    const pulse = (center, attack, release) => {
      const d = beat - center;
      return Math.exp(-((d / (d < 0 ? attack : release)) ** 2));
    };
    const pointing = raised * smooth(Math.min(beat, 8 - beat), 0, 0.63);
    const flick = part === 2 ? Math.abs(step) ** 2 : 0;
    const jump = part === 3 ? smooth(hop, 0, 0.08) : 0;
    const wink = smooth(framing, 0, 0.22) * pulse(9.58, 0.105, 0.28);
    const secondWink = smooth(framing, 0, 0.22) * pulse(13.58, 0.11, 0.25);
    const blink = Math.max(
      pulse(3.75, 0.1, 0.17),
      pulse(7.72, 0.11, 0.17),
      pulse(15.85, 0.1, 0.16),
      pulse(19.97, 0.11, 0.16),
      pulse(23.92, 0.11, 0.17),
      pulse(28.03, 0.1, 0.16),
    );
    const beam =
      smooth(Math.min(beat - 24, 32 - beat), 0, 0.48) *
      smooth(Math.min(l.y, r.y), 0.51, 0.94);
    const [smile, closeLeft, closeRight, brows, open, tilt] = [
      0.26 +
        0.21 * raised +
        0.31 * framing +
        0.11 * reach +
        0.33 * beam +
        0.09 * sin(a / 2 - 0.7),
      Math.max(blink, wink),
      Math.max(blink, secondWink),
      0.16 + 0.53 * pointing + 0.56 * flick + 0.45 * jump + 0.31 * wink,
      0.09 * pointing + 0.33 * flick + 0.21 * jump + 0.12 * beam,
      0.086 * sin(a / 2) + 0.18 * (wink - secondWink),
    ];
    const controls = face.morphTargetInfluences;
    // Ease back to a small smile during the intake before a new phrase.
    const resetSmile = Math.max(
      pulse(7.73, 0.55, 0.35),
      pulse(15.67, 0.52, 0.43),
      pulse(23.76, 0.55, 0.46),
    );
    controls[0] = smile * (1 - 0.93 * resetSmile);
    controls[1] = closeLeft;
    controls[2] = closeRight;
    controls[3] = brows;
    controls[4] = 0.21 * sin(a * 0.5) - 0.5 * wink + 0.5 * secondWink;
    controls[5] = open * (1 - resetSmile);
    controls[6] = tilt;
    face.userData.look.set(
      2.7 * (r.y - l.y) * pointing * (1 - 0.74 * sway ** 2) +
        2.1 *
          (pulse(0.37, 0.1, 0.36) -
            pulse(2.38, 0.14, 0.38) +
            pulse(4.36, 0.14, 0.35) -
            pulse(6.38, 0.14, 0.32)) +
        0.75 * sin(a / 2 + 0.43),
      -1.65 * pointing - 0.7 * beam + 1.6 * flick,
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
      : w / h < 1
        ? "26% bottom"
        : "center bottom";
    document.body.style.backgroundSize = close
      ? "max(100%, 310vh) auto"
      : "max(100%, " +
        (h * 0.5 - 1.218 * scale + Math.min(62, h * 0.077)) * 11 +
        "px) auto";
    const distance = close ? 2.53 : 5.95;
    camera.position.set(
      close ? head.position.clone().applyQuaternion(pivot.quaternion).x : 0,
      y + (close ? 0.045 : 0.24),
      distance,
    );
    camera.lookAt(camera.position.x, y, 0);
    camera.aspect = w / h;
    camera.fov = T.MathUtils.radToDeg(
      2 * Math.atan(h / (2 * scale * distance)),
    );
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
