import * as T from '../candy-tail-3d/vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../candy-tail-3d/vendor/RoundedBoxGeometry.js';

const cream = 0xfff4d8,
  white = 0xfffdfa,
  pink = 0xff8993,
  ink = 0x392131;
export const coats = {
  rabbit: [0xfff8ec, 0xffaca9, white, 0xfc596e],
  bear: [0xd88946, 0x88422c, 0xffdf9e, 0x14c5bb],
  squirrel: [0xf5813c, 0xa54024, cream, 0x63bf49],
  cat: [0xffbb56, 0xd66526, cream, 0xe63757],
  duck: [0xffdc3f, 0xff8b17, 0xfff3ae, 0x389ee9],
  dog: [0xffdeb1, 0x914128, white, 0x549be8],
};
const toy = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.66 });
const ball = new T.SphereGeometry(1, 14, 10);
const bead = new T.SphereGeometry(1, 9, 7);
const headShape = new RoundedBoxGeometry(1, 0.83, 0.79, 4, 0.365);
const parts = new Map();

// Bake all the coloured details attached to one joint into one draw call.
function joint(parent, name, x, y, z, sculpt) {
  if (!parts.has(name)) {
    const positions = [],
      normals = [],
      colors = [],
      indices = [];
    const p = new T.Vector3(),
      n = new T.Vector3(),
      c = new T.Color();
    const transform = new T.Object3D(),
      normalMatrix = new T.Matrix3();
    function oval(color, x, y, z, w, h, d, roll = 0, pitch = 0, yaw = 0, shape) {
      const geo = shape || (Math.max(w, h, d) > 0.17 ? ball : bead);
      transform.position.set(x, y, z);
      transform.rotation.set(pitch, yaw, roll, 'YXZ');
      transform.scale.set(w, h, d);
      transform.updateMatrix();
      normalMatrix.getNormalMatrix(transform.matrix);
      c.setHex(color);
      const offset = positions.length / 3;
      for (let i = 0; i < geo.attributes.position.count; i++) {
        p.fromBufferAttribute(geo.attributes.position, i).applyMatrix4(transform.matrix);
        n.fromBufferAttribute(geo.attributes.normal, i).applyNormalMatrix(normalMatrix);
        positions.push(p.x, p.y, p.z);
        normals.push(n.x, n.y, n.z);
        colors.push(c.r, c.g, c.b);
      }
      for (let i = 0; i < (geo.index?.count ?? geo.attributes.position.count); i++)
        indices.push(offset + (geo.index ? geo.index.getX(i) : i));
    }
    function arc(color, radius, ...points) {
      const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
      const tube = new T.TubeGeometry(curve, 10, radius, 6);
      oval(color, 0, 0, 0, 1, 1, 1, 0, 0, 0, tube);
      for (const point of [points[0], points.at(-1)]) oval(color, ...point, radius, radius, radius);
    }
    sculpt(oval, arc);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    parts.set(name, geo);
  }
  const mesh = new T.Mesh(parts.get(name), toy);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

const sides = [-1, 1];
export function createAnimal(kind) {
  const [fur, dark, bib, accent] = coats[kind];
  const duck = kind === 'duck',
    cat = kind === 'cat',
    dog = kind === 'dog';
  const rabbit = kind === 'rabbit',
    bear = kind === 'bear',
    squirrel = kind === 'squirrel';
  const root = new T.Group();
  const body = joint(root, kind + 'Body', 0, 0.436, 0, (o) => {
    o(fur, 0, 0, 0, 0.36, 0.39, 0.316);
    o(bib, 0, -0.029, 0.172, 0.265, 0.306, 0.169);
    o(accent, 0, 0.197, 0, 0.38, 0.098, 0.336);
    if (cat || dog) {
      o(0xffbb23, 0, 0.113, 0.331, 0.079, 0.08, 0.059);
      o(0xfff389, -0.024, 0.14, 0.378, 0.023, 0.02, 0.012);
      o(0x904419, 0, 0.094, 0.385, 0.012, 0.023, 0.009);
    } else {
      for (const s of sides) o(accent, s * 0.089, 0.137, 0.329, 0.106, 0.083, 0.05, s * 0.32);
      o(duck ? white : 0xffce3b, 0, 0.14, 0.368, 0.054, 0.056, 0.04);
    }
  });

  const head = joint(body, kind + 'Head', 0, 0.556, 0.028, (o, arc) => {
    o(fur, 0, 0, 0, 1, 1, 1, 0, 0, 0, headShape);
    if (dog) {
      o(dark, -0.222, 0.059, 0.346, 0.178, 0.215, 0.068, 0, 0, -0.28);
    }
    if (cat) {
      for (const s of [-1, 0, 1])
        o(
          dark,
          0.107 * s,
          0.313,
          0.291,
          0.042,
          0.133 + (s === 0 ? 0.05 : 0),
          0.029,
          -s * 0.18,
          -0.77,
          s * 0.13,
        );
    }
    if (squirrel) {
      for (const s of sides) o(dark, 0.103 * s, 0.344, 0.227, 0.045, 0.192, 0.035, 0, -0.97, s * 0.12);
    }
    for (const s of sides) {
      o(pink, s * 0.31, -0.098, 0.346, 0.082, 0.049, 0.026, 0, 0.12, s * 0.51);
      o(0xffcfbf, s * 0.289, -0.09, 0.376, 0.019, 0.009, 0.006, 0, 0, s * 0.5);
      if (cat)
        for (const j of [-1, 1])
          o(ink, s * 0.411, -0.106 + j * 0.044, 0.285, 0.087, 0.009, 0.01, s * j * 0.184, 0, s * 0.58);
      if (bear || dog || squirrel)
        o(
          dog && s < 0 ? cream : dark,
          s * 0.207,
          0.167,
          0.384,
          0.046,
          0.018,
          0.015,
          s * 0.19,
          -0.26,
          s * 0.18,
        );
    }
    if (duck) {
      o(dark, 0, -0.146, 0.433, 0.134, 0.047, 0.091);
      o(0xffa221, 0, -0.091, 0.447, 0.163, 0.059, 0.116);
      for (const s of sides) o(0xc35b18, s * 0.041, -0.047, 0.494, 0.011, 0.009, 0.014);
      o(fur, 0.048, 0.418, -0.053, 0.064, 0.169, 0.072, -0.59, -0.43);
      o(fur, -0.045, 0.418, -0.031, 0.059, 0.115, 0.067, 0.51, -0.35);
    } else {
      const snout = dog || bear;
      o(bib, 0, -0.133, 0.375, snout ? 0.21 : 0.16, snout ? 0.153 : 0.117, 0.083);
      const nose = cat || rabbit ? 0xf46d78 : ink;
      o(nose, 0, -0.082, 0.462, snout ? 0.071 : 0.047, snout ? 0.048 : 0.033, 0.037);
      o(white, -0.014, -0.069, 0.495, 0.012, 0.007, 0.005);
      for (const s of sides)
        arc(ink, 0.0095, [0, -0.117, 0.461], [s * 0.039, -0.153, 0.458], [s * 0.081, -0.135, 0.449]);
      if (dog) o(0xff6579, 0, -0.181, 0.452, 0.043, 0.054, 0.018);
      if (rabbit || squirrel) {
        for (const s of sides) o(white, s * 0.02, -0.17, 0.45, 0.021, 0.034, 0.011);
      }
    }
  });
  const eyes = joint(head, dog ? 'dogEyes' : 'eyes', 0, 0.014, 0, (o) => {
    for (const s of sides) {
      const z = dog && s < 0 ? 0.418 : 0.396;
      o(ink, s * 0.192, 0, z, 0.075, 0.09, 0.039, 0, 0, s * 0.16);
      o(0x8d4833, s * 0.192, -0.049, z + 0.029, 0.045, 0.024, 0.009, 0, 0, s * 0.16);
      o(white, s * 0.192 - 0.021, 0.032, z + 0.036, 0.024, 0.025, 0.011);
      o(white, s * 0.192 + 0.026, -0.025, z + 0.036, 0.011, 0.011, 0.007);
    }
  });
  const lids = joint(head, dog ? 'dogLids' : 'lids', 0, 0, 0, (o, arc) => {
    for (const s of sides) {
      const z = dog && s < 0 ? 0.422 : 0.401;
      arc(ink, 0.015, [s * 0.13, 0, z], [s * 0.19, 0.034, z], [s * 0.254, 0, z - 0.014]);
    }
  });
  const ears = duck
    ? []
    : sides.map((s) =>
        joint(
          head,
          kind + 'Ear',
          s * (dog ? 0.41 : rabbit ? 0.19 : 0.268),
          dog ? 0.195 : 0.29,
          -0.019,
          (o) => {
            if (rabbit) {
              o(fur, 0, 0.202, 0, 0.141, 0.372, 0.108);
              o(dark, 0, 0.228, 0.056, 0.089, 0.266, 0.063);
            } else if (dog) {
              o(dark, 0, -0.17, 0, 0.159, 0.326, 0.19);
              o(0xb25936, 0, -0.291, 0.137, 0.09, 0.11, 0.047);
            } else if (bear) {
              o(fur, 0, 0.048, 0, 0.196, 0.193, 0.124);
              o(dark, 0, 0.059, 0.059, 0.124, 0.124, 0.077);
            } else {
              o(fur, 0, 0.038, 0, 0.169, 0.169, 0.126);
              o(fur, 0, 0.142, 0, 0.112, 0.148, 0.087);
              o(pink, 0, 0.088, 0.065, 0.106, 0.121, 0.067);
              o(pink, 0, 0.173, 0.051, 0.057, 0.068, 0.047);
            }
          },
        ),
      );
  if (rabbit || bear || squirrel)
    joint(
      head,
      kind + 'Top',
      rabbit ? 0.27 : 0,
      rabbit ? 0.363 : 0.395,
      rabbit ? 0.265 : 0.148,
      (o) => {
        if (rabbit) {
          for (const s of sides) o(accent, s * 0.097, s * 0.01, 0, 0.111, 0.097, 0.058, s * 0.31);
          o(0xffcb40, 0, 0, 0.046, 0.059, 0.06, 0.048);
        } else if (bear) {
          o(0xffbd23, 0, 0, -0.124, 0.276, 0.055, 0.269);
          o(0xffcf36, 0, 0.025, -0.124, 0.207, 0.112, 0.204);
          o(accent, 0.012, 0.13, -0.124, 0.043, 0.05, 0.041);
        } else {
          o(accent, 0.104, 0.079, -0.126, 0.177, 0.072, 0.078, 0.536);
          o(0x99da46, -0.069, 0.067, -0.13, 0.126, 0.063, 0.076, -0.68);
        }
      },
    );
  const arms = sides.map((s) =>
    joint(body, kind + 'Arm', s * 0.317, 0.109, 0.069, (o) => {
      o(fur, 0, -0.126, 0, 0.109, 0.215, 0.128);
      if (!duck) o(cat || dog ? bib : fur, 0, -0.251, 0, 0.106, 0.109, 0.113);
      if (duck) o(0xffeb79, 0, -0.163, 0.084, 0.068, 0.139, 0.06);
    }),
  );
  const feet = sides.map((s) =>
    joint(body, kind + 'Foot', s * 0.183, -0.294, 0.092, (o) => {
      o(
        duck ? dark : cat || dog ? bib : fur,
        0,
        duck ? -0.075 : 0,
        0.052,
        0.153,
        duck ? 0.067 : 0.142,
        duck ? 0.222 : 0.183,
      );
      if (duck)
        for (const i of [-1, 1]) o(dark, i * 0.091, -0.074, 0.161, 0.084, 0.059, 0.122, -i * 0.15);
      else for (const i of [-1, 1]) o(bear ? dark : pink, i * 0.037, -0.041, 0.222, 0.012, 0.022, 0.01);
    }),
  );
  const tail = joint(body, kind + 'Tail', 0, -0.116, -0.234, (o, arc) => {
    if (squirrel) {
      o(fur, 0, 0.299, -0.247, 0.252, 0.455, 0.222, 0.37);
      o(fur, -0.193, 0.633, -0.273, 0.306, 0.337, 0.266);
      o(cream, -0.34, 0.668, -0.143, 0.157, 0.215, 0.158, -0.316);
    } else if (cat || dog) {
      arc(
        fur,
        0.085,
        [0, 0, 0],
        [0.243, 0.081, -0.173],
        [0.397, 0.324, -0.188],
        [0.503, 0.466, -0.158],
      );
      o(bib, 0.519, 0.48, -0.156, 0.093, 0.128, 0.09, -0.59);
    } else o(duck ? fur : bib, 0, 0.049, -0.088, 0.151, 0.151, 0.151);
  });
  const phase = Object.keys(coats).indexOf(kind) * 1.07;
  root.userData.animate = (
    time,
    {
      seated = false,
      lookX = 0,
      lookY = 0,
      action = 'idle',
      preview = null,
      remaining = 0,
      side = 0,
      stroke = 0,
    } = {},
  ) => {
    const t = time + phase;
    const sleep = action === 'sleep',
      happy = action === 'happy',
      eat = action === 'eat';
    const walk = action === 'walk',
      held = action === 'held',
      swim = action === 'swim';
    const active = held || walk || swim || happy;
    const breathe = Math.sin(t * (sleep ? 2.1 : 3.4));
    const wave = Math.sin(t * (happy ? 13 : held ? 7 : swim ? 5 : 9));
    const hop = happy ? Math.abs(wave) * 0.216 : walk ? Math.abs(wave) * 0.065 : 0;
    const chew = eat ? Math.sin(time * 12) : 0;
    const x = sleep ? 0 : side || lookX,
      y = sleep ? 0 : lookY;
    body.position.y = 0.436 + hop + (swim ? 0.048 * wave : 0) - (sleep ? 0.081 : 0);
    body.scale.y = (sleep ? 0.8 : 1) + 0.024 * breathe;
    body.rotation.set(
      swim ? 0.325 : held ? -0.167 : eat ? 0.105 : 0,
      x * 0.131,
      active ? 0.066 * wave : 0.024 * breathe,
    );
    head.rotation.set(
      (sleep ? 0.207 : eat ? -0.041 + 0.158 * chew : swim ? -0.562 : -0.304) - y * 0.171,
      x * 0.337 + 0.042 * Math.sin(t * 2),
      sleep ? -0.253 : 0.055 * Math.sin(t * 1.93) + x * 0.076,
    );
    if (action === 'brush' || action === 'relax') {
      head.rotation.z += side * (0.16 + 0.075 * stroke);
      body.rotation.z -= side * 0.15;
      if (action === 'relax') head.rotation.x -= 0.12;
    } else if (action === 'decline') {
      const progress = 1 - Math.max(0, Math.min(1, remaining / 0.74));
      const ease = Math.sin(progress * Math.PI);
      head.rotation.y = 0.57 * Math.sin(progress * 4 * Math.PI) * ease;
      body.rotation.x -= 0.13 * ease;
    } else if (preview === 'decline') {
      head.rotation.z += 0.25;
    } else if (preview) {
      body.rotation.x += 0.14;
      if (preview !== 'eat') body.position.y += 0.13 * Math.abs(Math.sin(time * 8));
    }
    head.scale.y = 1 + 0.019 * chew;
    eyes.position.set(x * 0.024, 0.014 + y * 0.028, 0);
    const blink = Math.min(1, Math.abs(((t + 1.6) % 3.59) - 1.8) * 10);
    lids.visible = sleep || happy || action === 'relax' || blink < 0.17 || chew > 0.54;
    lids.scale.y = sleep ? -1 : 1;
    eyes.visible = !lids.visible;
    eyes.scale.y = Math.max(0.09, blink);
    tail.rotation.y = (dog ? 0.7 : squirrel ? 0.18 : 0.398) * Math.sin(t * (dog || happy ? 9 : 3));
    tail.rotation.z = (squirrel ? 0.61 : cat ? -0.31 : 0) + 0.154 * Math.sin(t * 3);
    tail.rotation.x = 0.14 * breathe;
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        swing = s * wave;
      if (ears.length) {
        ears[i].rotation.z =
          s *
          ((dog ? 0.401 : rabbit ? -0.282 : cat ? -0.26 : 0.407) +
            (sleep ? 0.34 : 0) +
            0.077 * breathe +
            (active ? 0.16 * swing : 0.19 * Math.pow(Math.max(0, Math.sin(t * 2.94 + i)), 14)));
        ears[i].rotation.x = (rabbit ? -0.24 : 0) + (active ? 0.157 * wave : 0.072 * breathe);
      }
      arms[i].rotation.z =
        s *
        (happy
          ? 2.26 + 0.28 * wave
          : held
            ? 1.38 + 0.3 * swing
            : swim
              ? 1.31
              : eat
                ? -0.84
                : 0.255 + 0.075 * breathe);
      arms[i].rotation.x = eat
        ? -1.91 + 0.12 * chew
        : walk
          ? 0.71 * swing
          : swim
            ? swing
            : held
              ? -0.52
              : -0.34;
      arms[i].rotation.y = swim ? swing : 0;
      if (action === 'brush' && s === side) {
        arms[i].rotation.z = s * (2.16 + 0.34 * stroke);
        arms[i].rotation.x = -0.39;
      } else if (action === 'throw') {
        arms[i].rotation.x = -1.81;
        arms[i].rotation.z = s * 0.27;
      }
      feet[i].rotation.x = held || swim ? 0.49 * swing : walk ? 0.44 * swing : 0;
      feet[i].position.y = -0.294 + (walk ? 0.116 * Math.max(0, swing) : 0);
      feet[i].position.z = 0.092 + (walk ? 0.145 * swing : 0);
      if (seated) {
        feet[i].position.setZ(0.34);
        feet[i].position.y = -0.21;
        feet[i].rotation.x = -0.7 + 0.13 * swing;
      }
    }
  };
  root.userData.animate(0);
  return root;
}
