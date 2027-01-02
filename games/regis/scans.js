import { immerse } from "./submerged.js";
import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// CC BY scans and Poly Haven CC0 maps. See scans/credits.txt.
export async function loadCorals(
  uniforms,
  names = [
    "elkhorn",
    "branch",
    "pipe",
    "thicket",
    "feather",
    "leaf",
    "lettuce",
  ],
) {
  const { GLTFLoader } =
    await import("../animal-push/vendor/examples/jsm/loaders/GLTFLoader.js");
  const loader = new GLTFLoader();
  return Promise.all(
    names.map(async (name) => {
      const { scene } = await loader.loadAsync(
        new URL("./scans/" + name + ".glb", import.meta.url).href,
      );
      const source = scene.children[0];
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
      return mesh;
    }),
  );
}

export async function loadGravel(bottom) {
  const loader = new T.TextureLoader();
  const maps = await Promise.all(
    ["diff", "nor_gl", "arm", "sand"].map(async (name) => {
      const map = await loader.loadAsync(
        new URL("./scans/" + name + ".webp", import.meta.url).href,
      );
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.repeat.setScalar(22);
      map.anisotropy = 4;
      return map;
    }),
  );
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
