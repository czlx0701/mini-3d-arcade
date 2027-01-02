import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// Models and redistribution credits in scans/marine-credits.txt.
// Normalize each bind pose to unit length facing +X, except upright seahorses
// and crabs (which face the swimmer and travel sideways).
const species = {
  turtle: ["海龟", Math.PI / 2, 1.75],
  lion: ["狮子鱼", -Math.PI / 2, 1.05],
  clown: ["小丑鱼", Math.PI / 2, 0.51],
  horse: ["海马", 0, 0.76],
  crab: ["螃蟹", 0, 0.82],
  blue: ["粉蓝倒吊", Math.PI, 0.47],
  tang: ["黄吊鱼", 0, 0.44],
  copper: ["铜带蝴蝶鱼", Math.PI, 0.68],
  lined: ["蓝线蝴蝶鱼", 0, 0.58],
};
const cache = new Map();
async function load(key) {
  const { GLTFLoader } =
    await import("../animal-push/vendor/examples/jsm/loaders/GLTFLoader.js");
  const { scene } = await new GLTFLoader().loadAsync(
    new URL("./scans/" + key + ".glb", import.meta.url).href,
  );
  const meshes = [];
  scene.updateMatrixWorld();
  scene.traverse((o) => {
    if (o.isMesh) meshes.push(o);
  });
  const bounds = new T.Box3();
  for (const m of meshes) {
    const geo = m.geometry;
    geo.applyMatrix4(m.matrixWorld).rotateY(species[key][1]);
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
  return meshes;
}

const motion = {
  turtle:
    "transformed.y+=smoothstep(.14,.43,abs(position.z))*.18*sin(phase*3.1-position.x*3.);",
  horse:
    "transformed.x+=.045*sin(phase*2.8+position.y*6.)*smoothstep(.0,.45,-position.y);",
  crab: "transformed.y+=.046*max(0.,sin(phase*10.+position.z*48.+sign(position.x)*3.14))*smoothstep(.15,.39,abs(position.x));",
  lion: "transformed.z+=.062*sin(phase*3.7+position.x*8.)*smoothstep(.0,.45,-position.x);transformed.y+=.06*sin(phase*2.7+position.z*4.)*smoothstep(.1,.4,abs(position.z));",
  fish: "transformed.z+=.15*sin(phase*8.4+position.x*7.)*smoothstep(.22,.98,.5-position.x);",
};
function skin(mat, key, phase) {
  const style = motion[key] ? key : "fish";
  mat.customProgramCacheKey = () => style;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.phase = phase;
    shader.vertexShader =
      "uniform float phase; varying vec3 localPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nlocalPoint=position;" + motion[style],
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
export async function populate(mesh, key, phase, size = 1) {
  if (!cache.has(key)) cache.set(key, load(key));
  const parts = await cache.get(key);
  mesh.clear();
  mesh.name = species[key][0];
  for (const p of parts) {
    const mat = p.material.clone();
    if (key === "horse") mat.color.setRGB(2.2, 1.75, 1.15);
    if (key === "turtle") mat.color.setRGB(1.38, 1.49, 1.39);
    skin(mat, key, phase);
    const body = new T.Mesh(p.geometry, mat);
    body.scale.setScalar(species[key][2] * size);
    mesh.add(body);
  }
}

export const schools = [
  ["turtle", 1],
  ["lion", 1],
  ["horse", 1],
  ["crab", 4],
  ["clown", 2],
  ["blue", 8],
  ["tang", 6],
  ["copper", 3],
  ["lined", 3],
];
export function schoolGoal(goal, key, index, t) {
  const { sin, cos } = Math;
  if (key === "turtle")
    return goal.set(
      4.1 * sin(t * 0.27),
      1.94 + 0.26 * cos(t * 1.24),
      -5.9 + 1.4 * cos(t * 0.27),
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
  if (key === "crab")
    return goal.set(0.83 * sin(t * 0.81), 0.15, -2.56 + 0.26 * cos(0.53 * t));
  if (key === "clown")
    return goal.set(
      -2.45 + 0.94 * sin(t + index * 0.63),
      1.55 + 0.33 * index + 0.18 * sin(t * 2.3),
      -3.21 + 0.53 * cos(t + index),
    );
  const group = ["blue", "tang", "copper", "lined"].indexOf(key);
  const phase =
    t * [0.42, -0.36, 0.29, -0.27][group] + group * 1.64 - index * 0.133;
  const row = (index % 3) - 1;
  return goal.set(
    [5.1, 4.7, 3.7, 4.1][group] * sin(phase) + row * 0.32,
    [2.21, 1.62, 1.88, 1.55][group] +
      0.18 * sin(phase * 3 + index) +
      row * 0.13,
    [-6.9, -5.55, 1.8, 4.7][group] + 2.25 * cos(phase) + row * 0.37,
  );
}
