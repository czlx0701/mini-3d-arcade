import * as T from "../candy-tail-3d/vendor/three.module.min.js";
import { immerse } from "./submerged.js";

// Local GLBs, original authors and licences in scans/nature-credits.txt.
// Cache immutable templates and share their geometry and image resources.
const templates = new Map();
export function naturalModel(key) {
  if (!templates.has(key))
    templates.set(
      key,
      import("../animal-push/vendor/examples/jsm/loaders/GLTFLoader.js")
        .then(({ GLTFLoader }) =>
          new GLTFLoader().loadAsync(
            new URL("./scans/" + key + ".glb", import.meta.url).href,
          ),
        )
        .then(({ scene }) => scene)
        .catch((error) => {
          templates.delete(key);
          throw error;
        }),
    );
  return templates.get(key);
}

// Radians per second at cruising speed. The smaller predators take more
// strokes per body length. Whales pause between powered beats.
export const cruise = {
  orca: 2.06,
  humpback: 1.43,
  bluewhale: 1.08,
  sperm: 1.37,
  hammer: 4.1,
  tiger: 3.48,
};
export async function fitSwimmer(group, key, phase, length, uniforms) {
  const model = (await naturalModel(key)).clone();
  const shark = key === "hammer" || key === "tiger";
  const bend = shark ? "xz" : "xy";
  model.scale.setScalar(length);
  model.traverse((o) => {
    if (!o.isMesh) return;
    const mat = (o.material = o.material.clone());
    mat.metalness = 0;
    mat.roughness = shark ? 0.52 : key === "orca" ? 0.36 : 0.47;
    if (mat.normalMap) mat.normalScale.setScalar(0.42);
    if (key === "sperm") mat.color.setRGB(0.118, 0.128, 0.136);
    if (key === "orca") mat.color.setRGB(1.35, 1.32, 1.25);
    mat.customProgramCacheKey = () => "swim-" + key;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.swimTime = phase;
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
     #include <color_fragment>
     // Restore dark diffuse detail without making the pale ventral markings emissive.
     diffuseColor.rgb+=vec3(.008,.012,.015)*(1.-smoothstep(.01,.21,diffuseColor.g));
   `,
      );
      // Rotate both the position and the normal about successive vertebral
      // pivots. The fluke trails the peduncle instead of stretching vertically.
      shader.vertexShader =
        `
    uniform float swimTime;
    mat2 joint(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    ` +
        shader.vertexShader
          .replace(
            "#include <beginnormal_vertex>",
            `
    #include <beginnormal_vertex>
    float cycle=swimTime*${cruise[key].toFixed(2)}+.21*sin(.59*swimTime);
    float drive=${shark ? "1." : ".24+.76*smoothstep(-.8,.22,cos(.47*swimTime))"};
    float rear=drive*smoothstep(.0,.27,-position.x);
    float hinge=smoothstep(.29,.42,-position.x)*drive;
    mat2 spine=joint(rear*sin(cycle)*${shark ? ".36" : ".225"});
    mat2 tail=joint(hinge*sin(cycle-1.37)*${shark ? ".52" : ".38"});
    float outboard=smoothstep(.081,.16,abs(position.z))*smoothstep(-.2,.01,position.x);
    mat2 fin=joint(outboard*sign(position.z)*(.108*sin(.54*cycle)+.04*cos(cycle)));
    objectNormal.yz=fin*objectNormal.yz;
    objectNormal.${bend}=spine*tail*objectNormal.${bend};
    `,
          )
          .replace(
            "#include <begin_vertex>",
            `
    #include <begin_vertex>
    vec2 shoulder=vec2(-.036,sign(position.z)*.075);
    transformed.yz=shoulder+fin*(transformed.yz-shoulder);
    vec2 flukeRoot=vec2(-.392,0.);
    vec2 pivot=vec2(-.13,0.);
    transformed.${bend}=flukeRoot+tail*(transformed.${bend}-flukeRoot);
    transformed.${bend}=pivot+spine*(transformed.${bend}-pivot);
    `,
          );
    };
    immerse(mat, uniforms, "animal");
  });
  for (const fallback of group.children) fallback.material?.dispose();
  group.clear();
  group.add(model);
  group.userData.detailed = true;
}

// Render nearby palms in five shared batches, independent of island count.
// Tree-local origin is the foot of the trunk. Only leaf tips bend in wind.
export function palmGrove(scene, clock) {
  const batches = [];
  const climber = { value: new T.Vector3(0, -80, 0) };
  scene.userData.climber = climber.value;
  const matrices = Array.from({ length: 144 }, () => new T.Matrix4());
  const clip = new T.Matrix4(),
    frustum = new T.Frustum(),
    bounds = new T.Sphere();
  scene.onBeforeRender = (_renderer, _world, camera) => {
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip);
    for (const batch of batches) batch.count = 0;
    for (let i = 0; i < count; i++) {
      const matrix = matrices[i];
      bounds.center.set(0, 6, 0).applyMatrix4(matrix);
      bounds.radius = matrix.getMaxScaleOnAxis() * 8;
      if (!frustum.intersectsSphere(bounds)) continue;
      const distant =
        bounds.center.distanceToSquared(camera.position) > 45 * 45;
      for (const batch of batches) {
        if (distant && batch.userData.small) continue;
        batch.setMatrixAt(batch.count++, matrix);
      }
    }
    for (const batch of batches)
      if (batch.count) batch.instanceMatrix.needsUpdate = true;
  };
  let count = 0;
  naturalModel("palm")
    .then((model) =>
      model.traverse((o) => {
        if (!o.isMesh) return;
        const mat = o.material;
        mat.roughness = 0.79;
        if (mat.alphaTest) {
          mat.alphaTest = 0.32;
          mat.map.anisotropy = 2;
          mat.customProgramCacheKey = () => "wind-pinnae";
          mat.onBeforeCompile = (shader) => {
            shader.uniforms.breeze = clock;
            shader.uniforms.climber = climber;
            shader.vertexShader =
              "uniform float breeze;uniform vec3 climber;\n" +
              shader.vertexShader.replace(
                "#include <begin_vertex>",
                `
       #include <begin_vertex>
       float tip=smoothstep(.46,2.96,length(position.xz-vec2(.82,0.)));
       vec3 crown=(instanceMatrix*vec4(.82,10.4,0.,1.)).xyz;
       vec3 toLeaf=mat3(instanceMatrix)*(position-vec3(.82,10.4,0.));
       float nearClimber=1.-smoothstep(2.8,5.,distance(crown,climber));
       float facing=smoothstep(.05,1.6,dot(toLeaf.xz,normalize(cameraPosition.xz-crown.xz+vec2(.0001))));
       transformed.y+=nearClimber*facing*max(0.,10.36-position.y);
       transformed.x+=tip*.11*sin(breeze*1.7+position.z);
       transformed.y+=tip*.088*sin(breeze*2.2+position.x*1.2);
     `,
              );
          };
        }
        const batch = new T.InstancedMesh(o.geometry, mat, 144);
        batch.userData.small = /Tree_[34]Mat/.test(mat.name);
        batch.count = 0;
        batch.frustumCulled = false;
        batches.push(batch);
        scene.add(batch);
      }),
    )
    .catch(console.warn);
  return {
    begin() {
      count = 0;
    },
    place(island, near) {
      const detailed = near && batches.length > 0;
      if (detailed) island.updateMatrix();
      for (const palm of island.children) {
        if (palm.userData.tree === undefined) continue;
        palm.visible = !detailed || count >= matrices.length;
        if (palm.visible) continue;
        palm.updateMatrix();
        matrices[count++].multiplyMatrices(island.matrix, palm.matrix);
      }
    },
  };
}

// Moore Lab's specimen has folded wings. Add tapered flight surfaces only
// while it lifts off, keeping the original back and tail visible at rest.
function flightWing(side) {
  const g = new T.PlaneGeometry(1, 1, 14, 3),
    pos = g.attributes.position;
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5,
      v = pos.getY(i);
    const chord = (1 - u ** 3) * (0.26 + 0.065 * Math.sin(4 * u));
    pos.setXYZ(
      i,
      side * (0.047 + 0.87 * u),
      0.05 * Math.sin(u * Math.PI) - 0.09 * v * v,
      0.081 + 0.085 * Math.sin(u * 4) - 0.21 * u * u + v * chord,
    );
    const light = 0.9 - 0.48 * u * u - 0.27 * (v < -0.2 ? u : 0);
    colors.push(light * 0.94, light * 0.98, light);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.8,
    }),
  );
}
export function shoreAnimal(root, kind, cyl, ball) {
  const animal = new T.Group(),
    legs = new T.Group(),
    wings = [];
  root.add(animal);
  const key = ["hermit", "tern", "ghost"][kind],
    stride = { value: 0 },
    retreat = { value: 0 };
  if (kind === 1) {
    animal.add(legs);
    for (const s of [-1, 1]) {
      cyl(legs, 0xba512c, 0.043 * s, 0.104, 0.02, 0.009, 0.208);
      ball(legs, 0xc06939, 0.043 * s, 0.014, 0.044, 0.024, 0.012, 0.05);
      const wing = flightWing(s);
      wing.position.set(0, 0.268, 0);
      animal.add(wing);
      wings.push(wing);
    }
  }
  naturalModel(key)
    .then((source) => {
      const model = source.clone();
      model.scale.setScalar([0.87, 1.05, 1.03][kind]);
      if (kind === 2) model.rotation.y = Math.PI;
      model.position.y = kind === 1 ? 0.18 : kind === 2 ? 0.012 : 0;
      model.traverse((o) => {
        if (!o.isMesh) return;
        const mat = (o.material = o.material.clone());
        mat.side = T.DoubleSide;
        mat.roughness = kind === 1 ? 0.82 : 0.56;
        if (kind === 2) mat.color.setRGB(1.7, 1.58, 1.32);
        if (kind === 1 || (kind === 0 && /shell/i.test(mat.name))) return;
        mat.customProgramCacheKey = () => "shore-" + key;
        mat.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, { stride, retreat });
          shader.vertexShader =
            "uniform float stride,retreat;\n" +
            shader.vertexShader.replace(
              "#include <begin_vertex>",
              `
      #include <begin_vertex>
      float tip=(1.-smoothstep(.025,.18,position.y))*smoothstep(.08,.26,abs(position.x));
      float stepPhase=stride+sign(position.x)*1.57+position.z*27.;
      transformed.y+=tip*.048*max(0.,sin(stepPhase));
      transformed.x+=tip*.044*cos(stepPhase);
      ${kind === 0 ? "transformed.z-=retreat*.21*smoothstep(-.04,.39,position.z);" : ""}
    `,
            );
        };
      });
      animal.add(model);
      animal.userData.ready = true;
    })
    .catch(console.warn);
  function pose(t, wave) {
    stride.value = t * 8.5;
    retreat.value = wave;
    if (kind !== 1) return;
    legs.scale.y = 1 - 0.76 * wave;
    legs.position.y = 0.15 * wave;
    wings.forEach((wing, i) => {
      wing.visible = wave > 0.02;
      wing.scale.x = Math.min(1, wave * 3);
      wing.rotation.z = (i ? 1 : -1) * (0.2 + 0.91 * Math.sin(t * 14));
    });
  }
  return { animal, pose };
}
