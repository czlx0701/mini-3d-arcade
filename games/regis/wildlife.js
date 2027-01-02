import { oceanLife, addPelagic } from "./pelagic.js";
import { immerse } from "./submerged.js";
import { addSeahorseFins } from "./fins.js";
import { attachLegs, freeBlueLegs, buildCrab } from "./crustaceans.js";
import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// Models and redistribution credits in scans/marine-credits.txt, scans/reef-visitors.txt and scans/pelagic-credits.txt.
// Normalize each bind pose to unit length facing +X, except upright seahorses
// and crabs (which face the swimmer and travel sideways).
const species = {
  blacktip: ["黑鳍礁鲨", 0, 2.2],
  mahi: ["鲯鳅", Math.PI / 2, 1.18],
  tuna: ["金枪鱼", Math.PI / 2, 1.23],
  mackerel: ["鲭鱼", -Math.PI / 2, 0.48],
  palette: ["蓝倒吊", Math.PI / 2, 0.48],
  regal: ["锦纹神仙鱼", Math.PI / 2, 0.52],
  yellowfin: ["黄鳍刺尾鱼", Math.PI, 0.56],
  manta: ["蝠鲼", -Math.PI / 2, 4.6],
  whaleshark: ["鲸鲨", 0, 6.8],
  turtle: ["海龟", Math.PI / 2 + 0.35, 1.75],
  lion: ["狮子鱼", -Math.PI / 2, 1.05],
  clown: ["小丑鱼", Math.PI / 2, 0.51],
  horse: ["海马", 0, 0.76],
  bluecrab: ["蓝蟹", 0, 0.91],
  rockcrab: ["红岩蟹", 0, 0.83],
  dungeness: ["珍宝蟹", 0, 0.94],
  prawn: ["斑节虾", 0, 0.75],
  blue: ["粉蓝倒吊", Math.PI, 0.47],
  tang: ["黄吊鱼", 0, 0.44],
  copper: ["铜带蝴蝶鱼", Math.PI, 0.68],
  lined: ["蓝线蝴蝶鱼", 0, 0.58],
};
// Padded envelope of the animated model, including outstretched fins.
const hulls = {
  manta: [2.4, 0.72],
  whaleshark: [3.5, 1.32],
  turtle: [1.01, 0.51],
  lion: [0.61, 0.53],
  horse: [0.27, 0.42],
};
const fishHull = [0.46, 0.36];
export function swimHull(key) {
  return hulls[key] ?? fishHull;
}
const cache = new Map();
async function load(key) {
  if (key === "rockcrab" || key === "dungeness")
    return [buildCrab(key === "rockcrab")];
  const { GLTFLoader } =
    await import("../animal-push/vendor/examples/jsm/loaders/GLTFLoader.js");
  const { scene } = await new GLTFLoader().loadAsync(
    new URL("./scans/" + key + ".glb", import.meta.url).href,
  );
  const meshes = [];
  scene.updateMatrixWorld();
  scene.traverse((o) => {
    // The source scene also contains a detached trail of bubbles.
    if (o.isMesh && (key !== "yellowfin" || o.material.map)) meshes.push(o);
  });
  const bounds = new T.Box3();
  for (const m of meshes) {
    const geo = m.geometry;
    geo.applyMatrix4(m.matrixWorld);
    if (key === "palette") geo.rotateX(-Math.PI / 2);
    if (key === "yellowfin") geo.rotateZ(0.27);
    geo.rotateY(species[key][1]);
    if (key === "manta") geo.rotateX(Math.PI);
    if (key === "bluecrab") geo.rotateX(-Math.PI / 2 + 0.5).rotateY(Math.PI);
    geo.computeBoundingBox();
    bounds.union(geo.boundingBox);
  }
  const center = bounds.getCenter(new T.Vector3()),
    size = bounds.getSize(new T.Vector3());
  const scale = 1 / Math.max(size.x, size.y, size.z);
  for (const m of meshes) {
    m.geometry
      .translate(-center.x, -center.y, -center.z)
      .scale(scale, scale, scale);
  }
  if (key === "bluecrab") for (const m of meshes) freeBlueLegs(m.geometry);
  return meshes;
}

const motion = {
  blacktip: `
   float wave=phase*4.2+position.x*6.1;
   float bend=smoothstep(.1,.99,.5-position.x);
   transformed.z+=.122*bend*sin(wave);
   transformed.y+=.009*sin(phase*2.1)*smoothstep(.07,.16,abs(position.z));`,
  tuna: "transformed.z+=.103*sin(phase*9.1+position.x*6.8)*smoothstep(.42,.98,.5-position.x);",
  mahi: "transformed.z+=.106*sin(phase*6.3+position.x*6.4)*smoothstep(.25,.98,.5-position.x);",
  manta: `
    float span=abs(position.z);
    float wing=smoothstep(.056,.30,span);
    float beat=phase*2.13-span*5.8;
    transformed.y+=wing*(.102*sin(beat)+.018);
    transformed.z*=1.-.065*wing*abs(sin(beat));
    transformed.z+=.038*sin(phase*1.65+position.x*8.)*smoothstep(.0,.45,-position.x);`,
  whaleshark: `
    float tail=smoothstep(.0,.87,.45-position.x);
    transformed.z+=tail*.123*sin(phase*2.85+position.x*6.4);
    transformed.y+=.012*sin(phase*2.85+position.x*5.)*smoothstep(.12,.21,abs(position.z));`,
  turtle: `// Rotate only the low, outboard foreflippers at their shoulders.
    float side=sign(position.z);
    float span=abs(position.z)-.186;
    float influence=smoothstep(.008,.065,span)*smoothstep(-.13,.055,position.x)*(1.-smoothstep(-.025,.014,position.y));
    float angle=influence*(.29+.26*sin(phase*2.35));
    vec2 arm=vec2(span,position.y+.073);
    vec2 stroke=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*arm;
    transformed.zy=vec2(side*(.186+stroke.x),stroke.y-.073);
    // Rear paddles steer with a slight lag. Leave the dome and tail rigid.
    float rear=(1.-smoothstep(-.36,-.265,position.x))*smoothstep(.115,.25,abs(position.z))*(1.-smoothstep(.0,.043,position.y));
    float kick=phase*2.35-1.28+side*.38;
    float tilt=rear*(.12+.34*sin(kick));
    vec2 paddle=vec2(abs(position.z)-.14,position.y+.012);
    vec2 fin=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*paddle;
    transformed.zy+=vec2(side*(fin.x-paddle.x),fin.y-paddle.y);
    transformed.x+=rear*.033*cos(kick);`,
  prawn: `
    // Articulate the tail fan first, followed by the distal and proximal
    // abdomen. Exclude the long antennae which loop under the tail.
    vec2 q=position.xy;
    float tail=(1.-smoothstep(-.30,-.16,q.x))*smoothstep(-.28,-.25,q.y);
    float openTail=mix(-1.,.19,curl);
    float k=tail*openTail*(1.-smoothstep(-.13,-.043,q.y))*.62;
    transformed.xy=vec2(-.4,-.08)+mat2(cos(k),sin(k),-sin(k),cos(k))*(transformed.xy-vec2(-.4,-.08));
    k=tail*openTail*(1.-smoothstep(.075,.205,q.y))*.67;
    transformed.xy=vec2(-.37,.14)+mat2(cos(k),sin(k),-sin(k),cos(k))*(transformed.xy-vec2(-.37,.14));
    k=openTail*(1.-smoothstep(-.315,-.14,q.x))*smoothstep(-.28,-.25,q.y)*.63;
    transformed.xy=vec2(-.21,.245)+mat2(cos(k),sin(k),-sin(k),cos(k))*(transformed.xy-vec2(-.21,.245));
    float whisker=(1.-tail)*(1.-smoothstep(-.37,.12,q.y));
    transformed.y+=whisker*(.355+.018*sin(phase*5.+q.x*6.));
    transformed.z+=whisker*.055*sin(phase*4.+q.x*5.);
    transformed.y-=.104;
  `,
  horse:
    "transformed.x+=.018*sin(phase*2.8+position.y*6.)*smoothstep(.0,.45,-position.y);",
  crab: "",
  lion: "transformed.z+=.062*sin(phase*3.7+position.x*8.)*smoothstep(.0,.45,-position.x);transformed.y+=.06*sin(phase*2.7+position.z*4.)*smoothstep(.1,.4,abs(position.z));",
  fish: "transformed.z+=.15*sin(phase*8.4+position.x*7.)*smoothstep(.22,.98,.5-position.x);",
};
function skin(mat, key, phase) {
  const style =
    key.endsWith("crab") || key === "dungeness"
      ? "crab"
      : motion[key]
        ? key
        : "fish";
  mat.customProgramCacheKey = () => style;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.phase = phase;
    if (key === "prawn")
      shader.uniforms.curl = {
        get value() {
          return phase.curl ?? 0;
        },
      };
    shader.vertexShader =
      "uniform float phase,curl; varying vec3 localPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nlocalPoint=position;" + motion[style],
      );
    if (key === "mahi")
      shader.fragmentShader =
        "varying vec3 localPoint;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
        #include <color_fragment>
        vec2 p=localPoint.xy;
        vec2 grid=p*vec2(32.,43.);
        vec2 dots=fract(grid)-.5+.31*sin(floor(grid.yx)*13.72);
        float speckle=1.-smoothstep(.056,.13,length(dots));
        vec3 flank=mix(vec3(.83,.73,.13),vec3(.014,.37,.42),smoothstep(-.09,.08,p.y));
        flank=mix(flank,vec3(.01,.085,.25),smoothstep(.068,.153,p.y));
        flank=mix(flank,vec3(.01,.12,.24),.8*speckle);
        diffuseColor.rgb=mix(diffuseColor.rgb,flank,.85*smoothstep(.01,.19,diffuseColor.g)*smoothstep(-.37,-.26,p.x));
      `,
        );
    if (key === "lion")
      shader.fragmentShader =
        "varying vec3 localPoint;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
  #include <color_fragment>
  vec3 p=localPoint;
  float stripe=sin(94.*p.x+13.*p.y+1.4*sin(p.y*27.+p.x*34.)+4.*abs(p.z));
  float spot=smoothstep(.67,.84,sin(93.*p.z)*sin(108.*p.y+13.*p.x));
  vec3 pattern=mix(vec3(.29,.038,.013),vec3(1.,.84,.56),smoothstep(.14,.34,stripe));
  diffuseColor.rgb=mix(pattern,mix(vec3(.94,.61,.33),vec3(.04,.012,.006),spot),smoothstep(.1,.23,abs(p.z)));
  `,
        );
  };
}
export async function populate(mesh, key, phase, size = 1, uniforms) {
  if (oceanLife[key]) return addPelagic(mesh, key, phase, size, uniforms);
  if (!cache.has(key)) cache.set(key, load(key));
  const parts = await cache.get(key);
  mesh.clear();
  mesh.name = species[key][0];
  for (const p of parts) {
    const mat = p.material.clone();
    mat.metalness = 0;
    mat.roughness =
      key === "turtle"
        ? 0.58
        : key === "prawn"
          ? 0.34
          : key.endsWith("crab") || key === "dungeness"
            ? 0.49
            : 0.39;
    if (key === "bluecrab") mat.color.setRGB(0.93, 1.13, 1.4);
    if (key === "prawn") mat.color.setRGB(1.65, 1.3, 1);
    if (key === "horse") mat.color.setRGB(2.2, 1.75, 1.15);
    if (key === "turtle") mat.color.setRGB(1.38, 1.49, 1.39);
    skin(mat, key, phase);
    if (uniforms)
      immerse(
        mat,
        uniforms,
        (!motion[key] && key !== "dungeness" && !key.endsWith("crab")) ||
          key === "lion"
          ? "scales"
          : "animal",
      );
    const body = new T.Mesh(p.geometry, mat);
    body.scale.setScalar(species[key][2] * size);
    if (!p.geometry.boundingBox) p.geometry.computeBoundingBox();
    mesh.userData.bottom = Math.max(
      mesh.userData.bottom || 0,
      -p.geometry.boundingBox.min.y * body.scale.y,
    );
    if (key === "horse") addSeahorseFins(body, phase);
    if (key === "dungeness" || key.endsWith("crab")) {
      const limbs = attachLegs(body, key);
      if (uniforms) immerse(limbs.material, uniforms, "animal");
    }
    mesh.add(body);
  }
}

export const schools = [
  ["turtle", 1],
  ["lion", 1],
  ["horse", 1],

  ["clown", 2],
  ["blue", 8],
  ["tang", 6],
  ["copper", 3],
  ["lined", 3],
  ["palette", 5],
  ["regal", 2],
  ["yellowfin", 3],
];
export function schoolGoal(goal, key, index, t) {
  const { sin, cos } = Math;
  if (key === "turtle")
    return goal.set(
      4.1 * sin(t * 0.21),
      2.16 + 0.065 * cos(t * 0.84),
      -5.9 + 1.8 * cos(t * 0.21),
    );
  if (key === "lion")
    return goal.set(
      1.6 + 1.27 * sin(0.56 * t),
      1.68 + 0.24 * cos(t * 0.99),
      -3.6 + 0.78 * cos(t * 0.56),
    );
  if (key === "horse")
    return goal.set(
      -1.22 + 0.27 * sin(0.6 * t),
      1.51 + 0.19 * sin(1.73 * t),
      -2.87 + 0.32 * cos(0.6 * t),
    );

  if (key === "clown")
    return goal.set(
      -2.45 + 0.94 * sin(t + index * 0.63),
      1.55 + 0.33 * index + 0.18 * sin(t * 2.3),
      -3.21 + 0.53 * cos(t + index),
    );
  if (key === "palette") {
    const a = 0.34 * t - 0.18 * index;
    return goal.set(
      5.8 * sin(a),
      1.65 + 0.24 * cos(a * 2.4 + index),
      -9.2 + 2.1 * cos(a) + 0.36 * (index % 2),
    );
  }
  if (key === "regal") {
    const a = 0.46 * t + 0.29 * index;
    return goal.set(
      2.24 + 1.17 * cos(a),
      1.26 + 0.24 * sin(2 * a + index),
      -3.54 + 1.84 * sin(a) - 0.49 * index,
    );
  }
  if (key === "yellowfin") {
    const a = 0.39 * t + 0.2 * index;
    return goal.set(
      -3.15 + 1.94 * cos(a),
      1.17 + 0.25 * sin(1.8 * a + index),
      -6.23 + 2.17 * sin(a) - 0.4 * index,
    );
  }
  const group = ["blue", "tang", "copper", "lined"].indexOf(key);
  const phase =
    t * [0.42, -0.36, 0.29, -0.27][group] + group * 1.64 - index * 0.133;
  const row = (index % 3) - 1;
  const drift = sin(0.71 * t + index * 2.39);
  return goal.set(
    [5.1, 4.7, 3.7, 4.1][group] * sin(phase) + row * 0.41 + 0.46 * drift,
    [2.21, 1.62, 1.88, 1.55][group] +
      0.18 * sin(phase * 3 + index) +
      row * 0.17 +
      0.08 * drift,
    [-6.9, -5.55, 4.1, 5.6][group] +
      2.25 * cos(phase) +
      row * 0.69 +
      0.38 * cos(0.57 * t + index * 3.1),
  );
}

// Soft velocity corrections before the existing Rapier sweep. Use the
// previous frame for all neighbours so iteration order cannot bias a school.
export function steerShoal(fish, shoal, eye, velocity, invited) {
  const p = fish.previous;
  let x = 0,
    z = 0;
  for (const other of shoal) {
    if (other === fish) continue;
    const dx = p.x - other.previous.x,
      dz = p.z - other.previous.z;
    const d2 = dx * dx + dz * dz + (p.y - other.previous.y) ** 2;
    const gap = fish.space + other.space;
    if (d2 >= gap * gap) continue;
    if (d2 < 1e-8) {
      x += shoal.indexOf(fish) < shoal.indexOf(other) ? -1 : 1;
      continue;
    }
    const repel = ((1 - d2 / (gap * gap)) * 2.1) / Math.sqrt(d2);
    x += dx * repel;
    z += dz * repel;
  }
  const dx = p.x - eye.x,
    dz = p.z - eye.z;
  const clearance = 1.85 + fish.space;
  const d2 = dx * dx + dz * dz + (p.y - eye.y) ** 2;
  // Begin a consistent sideways turn before the hard camera boundary.
  if (
    fish.key === "turtle" &&
    d2 < 3.2 ** 2 &&
    dx * velocity.x + dz * velocity.z < 0
  ) {
    const turn =
      ((3.2 - Math.sqrt(d2)) * 1.65) / Math.max(0.1, Math.hypot(dx, dz));
    x -= dz * turn;
    z += dx * turn;
  }
  if (!invited && d2 < clearance * clearance) {
    const repel =
      ((1 - d2 / (clearance * clearance)) * 3.2) / Math.sqrt(0.01 + d2);
    x += dx * repel;
    z += dz * repel;
    velocity.y -= 0.7 * (1 - d2 / (clearance * clearance));
  }
  velocity.x += x;
  velocity.z += z;
}

// The reef sweep protects against rocks, not the camera. Project the turtle
// outside the swimmer even if the swimmer moves faster than it can turn.
export function separateTurtle(p, velocity, eye, forward) {
  const x = p.x - eye.x,
    z = p.z - eye.z;
  const d = Math.hypot(x, z);
  const gap = 1.48;
  if (d >= gap) return;
  const nx = d > 1e-6 ? x / d : Math.cos(forward),
    nz = d > 1e-6 ? z / d : -Math.sin(forward);
  p.x = eye.x + gap * nx;
  p.z = eye.z + gap * nz;
  const inward = Math.min(0, velocity.x * nx + velocity.z * nz);
  velocity.x -= nx * inward;
  velocity.z -= nz * inward;
}
