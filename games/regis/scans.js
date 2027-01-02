import { immerse } from "./submerged.js";
import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// CC BY scans and Poly Haven CC0 maps. See scans/credits.txt.
const species = [
  "elkhorn",
  "branch",
  "pipe",
  "thicket",
  "feather",
  "leaf",
  "lettuce",
];
const scans = new Map();
let loader,
  gravel,
  consuming = false;
function sourceFor(name) {
  if (!scans.has(name)) {
    loader ??=
      import("../animal-push/vendor/examples/jsm/loaders/GLTFLoader.js").then(
        (m) => new m.GLTFLoader(),
      );
    scans.set(
      name,
      loader
        .then((l) =>
          l.loadAsync(
            new URL("./scans/" + name + ".glb", import.meta.url).href,
          ),
        )
        .then((g) => g.scene.children[0])
        .catch((err) => {
          scans.delete(name);
          throw err;
        }),
    );
  }
  return scans.get(name);
}
// Warm only the reef when approaching the beach. Share the decoded
// resources with the first dive and avoid concurrent large scan decodes.
export async function warmReef() {
  await Promise.all([gravelMaps(), ...species.slice(0, 3).map(sourceFor)]);
  for (const name of species.slice(3)) {
    if (consuming) return;
    await sourceFor(name);
  }
}
export async function loadCorals(uniforms, names = species, onReady) {
  consuming = true;
  return Promise.all(
    names.map(async (name, index) => {
      const source = await sourceFor(name);
      scans.delete(name);
      const geo = source.geometry;
      geo.applyMatrix4(source.matrix);
      // The thin-leaf colony was scanned on a sloping reef.
      if (name === "leaf") geo.rotateX(-0.81);
      if (name === "feather") geo.rotateX(-1.04);
      if (name === "thicket") geo.rotateX(0.52);
      if (name === "colorful") geo.rotateX(Math.PI / 2);
      geo.computeBoundingBox();
      const box = geo.boundingBox;
      const center = box.getCenter(new T.Vector3());
      const size = box.getSize(new T.Vector3());
      const scale = 1 / Math.max(size.x, size.z);
      geo.translate(-center.x, -box.min.y, -center.z);
      geo.scale(scale, scale, scale);
      const map = source.material.map;
      map.anisotropy = 4;
      const material = new T.MeshStandardMaterial({
        map,
        side: T.DoubleSide,
        roughness:
          name === "macro" || name === "scallop" || name === "colorful"
            ? 0.38
            : 0.8,
      });
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\ndiffuseColor.rgb=pow(diffuseColor.rgb,vec3(.82));",
        );
      };
      immerse(material, uniforms);
      const mesh = new T.InstancedMesh(geo, material, 64);
      mesh.name = name;
      mesh.userData.height = size.y * scale;
      const vertices = geo.attributes.position;
      let radius = 0.58;
      for (let j = 0; j < vertices.count; j++)
        radius = Math.max(
          radius,
          Math.hypot(vertices.getX(j), vertices.getZ(j)),
        );
      mesh.userData.radius = radius;
      mesh.frustumCulled = false;
      mesh.count = 0;
      onReady?.(mesh, index, names.length);
      return mesh;
    }),
  );
}

function gravelMaps() {
  if (gravel) return gravel;
  const loader = new T.TextureLoader();
  return (gravel = Promise.all(
    ["diff", "nor_gl", "arm", "sand"].map(async (name) => {
      const map = await loader.loadAsync(
        new URL("./scans/" + name + ".webp", import.meta.url).href,
      );
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.repeat.setScalar(14);
      map.anisotropy = 4;
      return map;
    }),
  ).catch((err) => {
    gravel = null;
    throw err;
  }));
}
export async function loadGravel(bottom) {
  const maps = await gravelMaps();
  maps[3].colorSpace = maps[0].colorSpace = T.SRGBColorSpace;
  Object.assign(bottom, {
    map: maps[0],
    normalMap: maps[1],
    aoMap: maps[2],
    roughnessMap: maps[2],
    needsUpdate: true,
  });
  bottom.normalScale.setScalar(0.47);
  return maps;
}
