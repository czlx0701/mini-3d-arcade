import {
  patrolPose,
  createPatrols,
  visitors,
  createEncounters,
  crossingGoal,
} from "./encounters.js";
import { createSeabed, offshore } from "./seabed.js";
import { seaGrass, plankton } from "./reef-life.js";
import { reefBatches, bedContacts } from "./reef-batches.js";
import {
  immerse,
  waterLevel,
  wavePeriod,
  surfaceFragment,
  optics,
} from "./submerged.js";
import { seedBottom, walkBottom } from "./crustaceans.js";
import { populate, schools, schoolGoal, swimHull } from "./wildlife.js";
import { reefPatch, biome, cell } from "./ocean.mjs";
import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// The reef has its own camera space. Surface navigation stays parked at
// the entry point so leaving the reef cannot strand a swimmer behind props.
export function createReef(tiles, sunlight, journey) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x087ea2);
  const lagoon = scene.background.clone(),
    blueWater = new T.Color(0x06548c);
  scene.fog = new T.FogExp2(0x087ea2, 0.092);
  const light = new T.DirectionalLight(0xfff6df, 2.65);
  light.position.copy(sunlight).multiplyScalar(0.75);
  light.position.y = Math.sqrt(
    1 - light.position.x ** 2 - light.position.z ** 2,
  );
  scene.add(light, new T.HemisphereLight(0xcaf5ff, 0xaccfc0, 2.14));
  const clock = { value: 0 },
    uniforms = {
      clock,
      sunRay: { value: light.position },
      waterColor: { value: scene.background },
      haze: { value: 0.085 },
      tiles: { value: tiles },
      sunlight: { value: sunlight },
    };
  const { sin, cos, PI } = Math;
  let seed = 182;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const terrain = createSeabed();
  const { bed, height: sandHeight } = terrain;
  const shift = new T.Vector2();
  const contacts = bedContacts();
  const sand = { value: null },
    tide = { value: new T.Vector2() };
  const seafloor = [0x377994, 0x85c6ba, 0xffdfaa, 0xffecbc].map(
    (c) => new T.Color(c),
  );
  const bottom = new T.MeshStandardMaterial({ color: 0xffdfaa, roughness: 1 });
  bottom.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, {
      sand,
      occlusion: { value: contacts.map },
      patchShift: { value: shift },
      tide,
    });
    shader.fragmentShader =
      "uniform sampler2D sand,occlusion;uniform vec2 patchShift;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
   #include <color_fragment>
   #ifdef USE_MAP
     vec3 shore=texture2D(sand,vMapUv).rgb*diffuse;
     diffuseColor.rgb=mix(diffuseColor.rgb*1.38,shore*1.55,.76+.11*sin(vMapUv.x*3.14159265+sin(6.2831853*vMapUv.y)));
   #endif
   vec2 uvBed=(submergedPoint.xz-patchShift)/40.+.5;
   float contact=texture2D(occlusion,uvBed).r;
   diffuseColor.rgb*=1.-.67*contact;
`,
      );
  };
  immerse(bottom, uniforms, "sand");
  const floor = new T.Mesh(bed, bottom);

  scene.add(floor);
  uniforms.tide = tide;
  // Open-bottom photogrammetry needs a continuous substrate under each colony.
  const base = new T.SphereGeometry(1, 24, 16);
  const verts = base.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i),
      y = verts.getY(i),
      z = verts.getZ(i);
    const f =
      1 + 0.12 * sin(x * 9 + y * 3) * cos(z * 6) + 0.07 * cos(z * 15 + x * 4);
    verts.setXYZ(i, x * f, y * f, z * f);
  }
  base.computeVertexNormals();
  const rock = new T.MeshStandardMaterial({ color: 0x90aba0, roughness: 0.89 });
  immerse(rock, uniforms);
  const foundations = new T.InstancedMesh(base, rock, 64 * 5);
  foundations.frustumCulled = false;

  let scans,
    shells = [],
    preview;
  const label = document.getElementById("species");
  let labelUntil = 0;
  const shellNames = {
    macro: "小海贝",
    colorful: "彩色海贝",
    scallop: "大扇贝",
  };
  function identify(name) {
    label.textContent = name;
    labelUntil = clock.value + 4;
  }
  import("./scans.js")
    .then(({ loadCorals, loadGravel }) => {
      loadGravel(bottom)
        .then((maps) => {
          sand.value = maps[3];
          rock.map = maps[0].clone();
          rock.normalMap = maps[1].clone();
          for (const map of [rock.map, rock.normalMap]) {
            map.repeat.set(2, 1);
            map.needsUpdate = true;
          }
          rock.normalScale.setScalar(0.53);
          rock.needsUpdate = true;
        })
        .catch(console.warn);
      loadCorals(uniforms, Object.keys(shellNames))
        .then((models) => {
          shells = models;
          patchGroup.add(...models);
          cx = Infinity;
        })
        .catch(console.warn);
      return loadCorals(uniforms);
    })
    .then((models) => {
      scans = models;
      for (const [m] of layers) m.visible = false;
      patchGroup.add(...models, foundations);
      cx = Infinity;
    })
    .catch(console.warn);
  const ceiling = new T.Mesh(
    new T.PlaneGeometry(100, 100),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 world;
   void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader: surfaceFragment,
    }),
  );
  ceiling.rotation.x = PI / 2;
  ceiling.position.y = waterLevel;
  scene.add(ceiling);
  // Eight-by-eight rolling window. A patch keeps its template while
  // onscreen; its slot is recycled only after it has passed into the fog.
  const clusters = Array.from({ length: 64 }, () => [0, 0, 1]);
  let slot = 0;
  const stone = new T.DodecahedronGeometry(1, 0),
    round = new T.SphereGeometry(1, 9, 6),
    stalk = new T.CylinderGeometry(0.63, 1, 1, 7),
    rim = new T.TorusGeometry(1, 0.16, 5, 12);
  const batches = new Map(),
    dummy = new T.Object3D();
  function add(geo, color, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rx, ry, rz, "YZX");
    dummy.updateMatrix();
    if (!batches.has(geo)) batches.set(geo, []);
    batches.get(geo).push([dummy.matrix.clone(), new T.Color(color), slot]);
  }
  for (const [x, z, k] of clusters) {
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4,
        r = k * Math.sqrt(j / 7);
      add(
        stone,
        j % 2 ? 0x437c78 : 0x55727c,
        x + r * cos(a),
        0.13,
        z + r * sin(a),
        k * 0.72,
        (0.32 + rand() * 0.35) * k,
        k * 0.61,
        rand() * 0.4,
        a,
      );
    }
    for (let j = 0; j < 6; j++) {
      const a = (2 * PI * j) / 6,
        u = x + k * 0.72 * cos(a),
        v = z + k * 0.72 * sin(a);
      if (j % 3 === 0) {
        const color = j ? 0xfe9270 : 0xff4767;
        for (let l = -2; l <= 2; l++) {
          const tilt = l * 0.37,
            h = k * (0.93 - 0.12 * Math.abs(l)),
            dx = sin(tilt) * h,
            dz = cos(tilt) * h;
          add(
            stalk,
            color,
            u + dx * 0.5,
            0.4 + dz * 0.5,
            v,
            0.076 * k,
            h,
            0.076 * k,
            -tilt,
          );
          add(
            round,
            0xffbb90,
            u + dx,
            0.4 + dz,
            v,
            0.059 * k,
            0.07 * k,
            0.059 * k,
          );
          const dir = l > 0 ? 1 : -1;
          add(
            stalk,
            color,
            u + dx * 0.64 + dir * 0.09 * k,
            0.4 + dz * 0.64 + 0.08 * k,
            v,
            0.043 * k,
            0.29 * k,
            0.043 * k,
            -dir * 0.8,
          );
        }
      } else if (j % 3 === 1) {
        for (let l = 0; l < 4; l++) {
          const h = k * (0.64 + l * 0.116),
            r = 0.12 * k,
            px = u + 0.23 * cos(l * 1.8),
            pz = v + 0.23 * sin(l * 1.8);
          add(stalk, 0x9256bd, px, h / 2, pz, r * 1.4, h, r * 1.4);
          add(round, 0x482969, px, h, pz, r, 0.018, r);
          add(rim, 0xf2a6da, px, h, pz, r, r, r, 0, 0, PI / 2);
        }
      } else {
        for (let l = 0; l < 7; l++)
          add(
            round,
            l % 2 ? 0x34bb89 : 0x87d955,
            u + 0.26 * cos(l),
            0.52 * k,
            v + 0.26 * sin(l),
            0.074 * k,
            k * (0.42 + rand() * 0.45),
            0.13 * k,
            rand() - 0.5,
            l,
          );
      }
    }
    for (let i = 0; i < 4; i++)
      add(
        round,
        0xffb62c,
        x + 0.25,
        0.57 + i * 0.135,
        z - 0.14,
        0.52 - i * 0.085,
        0.075,
        0.42 - i * 0.06,
        0.1,
      );
    const sx = x + 1.35 * k,
      sz = z + 0.61;
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * PI) / 5;
      add(
        round,
        0xff7436,
        sx + 0.16 * cos(a),
        0.092,
        sz + 0.16 * sin(a),
        0.21,
        0.055,
        0.082,
        0,
        -a,
      );
    }
    slot++;
  }
  const patchGroup = new T.Group(),
    layers = [];
  const grass = seaGrass(uniforms);
  patchGroup.add(grass);
  scene.add(patchGroup, plankton(uniforms));
  const scanBatches = reefBatches();
  scene.onBeforeRender = (_renderer, _scene, camera) =>
    scanBatches.select(camera, patchGroup);
  for (const [geo, list] of batches) {
    const m = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({ roughness: 0.76 }),
      list.length,
    );
    list.forEach(([matrix, color], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, color);
    });
    m.frustumCulled = false;
    layers.push([m, list]);
    patchGroup.add(m);
  }
  let cx = Infinity,
    cz = Infinity;
  const transforms = clusters.map(() => new T.Matrix4());
  const result = new T.Matrix4();
  // Rebuild these bounds only when the reef window moves. Fish can
  // anticipate the top of a colony without raycasting its scan every frame.
  const crowns = [];
  let physics;
  import("./reef-motion.js")
    .then((m) => m.createReefPhysics())
    .then((p) => {
      physics = p;
      physics.rebuild(crowns);
    })
    .catch(console.warn);
  // Soft approach above the actual maximum extent of each colony.
  function clearance(p, radius, pad) {
    const x = p.x + cx * 5,
      z = p.z + cz * 5;
    let min =
      Math.max(
        sandHeight(x, z),
        sandHeight(x + radius, z),
        sandHeight(x - radius, z),
        sandHeight(x, z + radius),
        sandHeight(x, z - radius),
      ) +
      pad +
      0.12;
    for (const c of crowns) {
      const dx = p.x - c.x,
        dz = p.z - c.z;
      const edge = c.radius + radius;
      const d2 = dx * dx + dz * dz;
      if (d2 > (edge + 1.7) ** 2) continue;
      min = Math.max(
        min,
        T.MathUtils.lerp(
          min,
          c.top + pad + 0.055,
          1 - T.MathUtils.smoothstep(Math.sqrt(d2), edge, edge + 1.7),
        ),
      );
    }
    return min;
  }
  function refresh(x, z) {
    const a = Math.round(x / 5),
      b = Math.round(z / 5);
    patchGroup.position.set(a * 5 - x, 0, b * 5 - z);
    shift.set(patchGroup.position.x, patchGroup.position.z);
    tide.value.set(x % wavePeriod, z % wavePeriod);
    // Whole periods keep the local seabed anchored through origin shifts.
    terrain.update(x, z, floor);
    if (cx === a && cz === b) return;
    grass.count = 0;
    contacts.clear();
    crowns.length = 0;
    for (const m of shells) m.count = 0;

    if (scans) {
      foundations.count = 0;
      for (const m of scans) m.count = 0;
    }
    cx = a;
    cz = b;

    for (let i = a - 4; i < a + 4; i++)
      for (let j = b - 4; j < b + 4; j++) {
        const index = (i & 7) + 8 * (j & 7);
        const [u, v, density, rot] = reefPatch(i, j);
        const px = u + 2.5 - a * 5,
          pz = v + 2.5 - b * 5;
        dummy.position.set(px, sandHeight(u + 2.5, v + 2.5), pz);
        // Continue the reef across the shelf, thinning colonies on the slope.
        const depth = waterLevel - dummy.position.y;
        const cover = 1 - T.MathUtils.smoothstep(depth, 7, 11);
        const k = Math.max(0.44, density) * cover;
        clusters[index] = [px, pz, k];
        dummy.scale.setScalar(k);
        dummy.rotation.set(0, rot, 0);
        dummy.updateMatrix();
        transforms[index].copy(dummy.matrix);
        if (k < 0.13) continue;
        if (k > 0.46 && px * px + pz * pz < 13 * 13) {
          const gx = px + 1.86 * k * cos(rot + 1.4),
            gz = pz + 1.86 * k * sin(rot + 1.4);
          if (Math.abs(gx + a * 5) > 1.55) {
            dummy.position.set(
              gx,
              sandHeight(gx + a * 5, gz + b * 5) - 0.026,
              gz,
            );
            dummy.scale.setScalar(0.8 + 0.48 * k);
            dummy.updateMatrix();
            grass.setMatrixAt(grass.count++, dummy.matrix);
            contacts.stamp(gx, gz, 0.34);
          }
        }

        if (
          shells.length &&
          i >= a - 2 &&
          i <= a + 2 &&
          j >= b - 2 &&
          j <= b + 2
        ) {
          // Leave the middle of each reef patch for living coral.
          const sx = (i - a) * 5 + (i === 0 ? 1.22 : 0.56 * sin(rot * 3)),
            sz = (j - b) * 5 + 1.18 + 0.65 * cos(rot * 4);
          const shell = shells[(index + Math.round(4 + rot)) % shells.length];
          const X = sx + a * 5,
            Z = sz + b * 5;
          dummy.position.set(sx, sandHeight(X, Z) - 0.015, sz);
          const normal = new T.Vector3(
            sandHeight(X - 0.16, Z) - sandHeight(X + 0.16, Z),
            0.32,
            sandHeight(X, Z - 0.16) - sandHeight(X, Z + 0.16),
          ).normalize();
          dummy.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), normal);
          dummy.rotateY(rot);
          dummy.scale.setScalar(0.54 + 0.11 * cos(rot * 2));
          dummy.updateMatrix();
          contacts.stamp(sx, sz, 0.43);
          shell.setMatrixAt(shell.count++, dummy.matrix);
        }
        if (scans && px * px + pz * pz < 18 * 18) {
          const species = (index + Math.floor(12 + rot * 3)) % scans.length;
          // Dense shelves flank a sandy channel, with branches rising
          // from the lower colonies rather than equally spaced rock piles.
          const bank = Math.abs(u + 2.5) > 1.25 && k > 0.69;
          const count = bank ? 5 : 2;
          for (let n = 0; n < count; n++) {
            const model = scans[(species + n) % scans.length];
            const angle = rot + n * 2.4;
            const radius = n === 0 ? 0 : (1.13 + 0.16 * n) * k;
            const branch = model.name === "branch";
            const width =
              k *
              (n === 0 ? 3.6 : 1.55 + 0.8 * Math.abs(cos(angle))) *
              (branch ? 0.66 : 1);
            const lift = bank ? (n === 0 ? 0.46 : 0.23) * k : 0;
            // Preserve a continuous sandy run between the two reef banks.
            const rawX = px + radius * cos(angle) + a * 5;
            const sx =
                Math.sign(rawX) *
                  Math.max(
                    Math.abs(rawX),
                    1.42 + width * model.userData.radius,
                  ) -
                a * 5,
              sz = pz + radius * sin(angle);
            const ground = sandHeight(sx + a * 5, sz + b * 5);
            if (waterLevel - ground > 11) continue;
            const X = sx + a * 5,
              Z = sz + b * 5,
              r = width * 0.4;
            const skirt =
              0.55 *
              Math.max(
                0,
                ground -
                  Math.min(
                    sandHeight(X + r, Z),
                    sandHeight(X - r, Z),
                    sandHeight(X, Z + r),
                    sandHeight(X, Z - r),
                  ),
              );
            if (skirt > width * 0.45) continue;
            const height = Math.min(
              width,
              (2.25 - ground - lift) / model.userData.height,
            );
            dummy.position.set(
              sx,
              ground + lift - 0.065 - height * (branch ? 0.04 : 0.085),
              sz,
            );
            crowns.push({
              x: sx,
              z: sz,
              radius: width * model.userData.radius,
              bottom: ground - width * 0.36,
              top: Math.max(
                ground + lift + width * 0.16,
                dummy.position.y + height * model.userData.height,
              ),
            });
            dummy.scale.set(width, height, width);
            dummy.rotation.set(0, angle, 0);
            dummy.updateMatrix();
            model.setMatrixAt(model.count, dummy.matrix);
            const tint =
              model.name === "branch"
                ? [0xff9058, 0xffb7cd, 0xffed98, 0x85ffdd]
                : [0xffe5bd, 0xa5edff, 0xff96ae, 0xe6ffaf];
            model.setColorAt(model.count++, new T.Color(tint[(index + n) % 4]));
            dummy.position.y = ground - 0.07 - skirt;
            dummy.scale.set(
              width * 0.48,
              lift + width * 0.13 + skirt,
              width * 0.45,
            );
            dummy.updateMatrix();
            contacts.stamp(sx, sz, width * 0.71);
            foundations.setMatrixAt(foundations.count++, dummy.matrix);
          }
        }
      }
    grass.instanceMatrix.needsUpdate = true;
    for (const m of shells) {
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
    if (scans) scanBatches.rebuild([...scans, foundations]);
    else
      for (const [m, list] of layers) {
        list.forEach(([matrix, , id], i) =>
          m.setMatrixAt(i, result.multiplyMatrices(transforms[id], matrix)),
        );
        m.instanceMatrix.needsUpdate = true;
      }
    physics?.rebuild(crowns);
    seedBottom(bottomLife, crowns, cx, cz, sandHeight);
  }
  // Thin, overlapping shafts fan out along the same refracted sun direction.
  const shafts = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader:
        optics +
        `varying vec2 v;varying float fade;varying float pulsePhase;
      void main(){
       vec4 p=instanceMatrix*vec4(position,1.);
       vec2 center=mod(instanceMatrix[3].xz-tide+16.,32.)-16.;
       p.xz+=center-instanceMatrix[3].xz;
       vec2 crest=swell(waterUV(center+level*sunRay.xz/sunRay.y));
       pulsePhase=crest.x+crest.y;
       p.xz+=sunRay.xz*p.y/sunRay.y+crest*.08*uv.y;
       vec3 dir=p.xyz-cameraPosition;
       float dist=length(dir);
       float facing=dot(dir/max(.01,dist),sunRay);
       fade=(1.-smoothstep(6.,13.,dist))*smoothstep(.5,2.,dist)*(.46+.54*facing*facing);
       v=uv;
       gl_Position=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader:
        optics +
        `
      varying vec2 v; varying float fade;varying float pulsePhase;
      void main(){
        float t=clock*.57+pulsePhase;
        float x=v.x+.029*sin(6.*v.y+t);
        float feather=sin(3.141593*v.x);
        float pulse=.5+.5*sin(17.*x+t+1.8*sin(8.*x-t));
        float opacity=feather*feather*smoothstep(.0,.86,v.y)*(1.-smoothstep(.88,1.,v.y))*fade;
        gl_FragColor=vec4(.56,.96,1.,opacity*(.024+.104*pulse));
      }`,
    }),
    36,
  );
  for (let i = 0; i < 36; i++) {
    dummy.position.set(
      i === 0 ? -1 : rand() * 30 - 15,
      waterLevel / 2,
      i === 0 ? -5 : rand() * 30 - 15,
    );
    dummy.rotation.set(0, rand() * 0.7, 0);
    dummy.scale.set(0.8 + rand() * 2.3, waterLevel, 1);
    dummy.updateMatrix();
    shafts.setMatrixAt(i, dummy.matrix);
  }
  shafts.frustumCulled = false;
  scene.add(shafts);
  const bottomLife = [];
  for (const key of ["dungeness", "rockcrab", "bluecrab", "prawn"]) {
    for (let i = 0; i < (key === "prawn" ? 24 : 8); i++) {
      const mesh = new T.Group(),
        phase = { value: 0 };
      mesh.userData.benthic = true;
      mesh.visible = false;
      scene.add(mesh);
      populate(mesh, key, phase, 0.86 + 0.14 * rand(), uniforms).catch(
        console.warn,
      );
      bottomLife.push({ mesh, phase, key });
    }
  }
  const encounters = createEncounters();
  const patrol = createPatrols();
  const animals = [];
  for (const [key, count] of [
    ...schools,
    ...visitors.map((key) => [key, 1]),
    ...patrol.lanes.map(({ spec }) => [spec.key, spec.count]),
  ])
    for (let member = 0; member < count; member++) {
      const mesh = new T.Group(),
        phase = { value: 0 };
      scene.add(mesh);
      populate(
        mesh,
        key,
        phase,
        count > 1 ? 0.88 + 0.23 * rand() : 1,
        uniforms,
      ).catch(console.warn);
      const lane = patrol.lanes.find((l) => l.spec.key === key);
      const rare = visitors.includes(key) || !!lane;
      mesh.userData.rare = rare;
      mesh.visible = !rare;
      animals.push({
        rare,
        lane,
        mesh,
        key,
        member,
        phase,
        delta: new T.Vector3(),
        velocity: new T.Vector3(),
      });
    }
  const bubbles = new T.InstancedMesh(
    round,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 norm; void main(){norm=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 norm;void main(){float edge=pow(1.-min(1.,abs(normalize(norm).z)),1.65);gl_FragColor=vec4(.59,.93,1.,.038+.55*edge+.7*smoothstep(.91,1.,dot(norm,normalize(vec3(-.4,.7,.6)))));}`,
    }),
    72,
  );
  bubbles.frustumCulled = false;
  scene.add(bubbles);
  let visitor = null,
    visitTime = 0;
  const goal = new T.Vector3(),
    forward = new T.Vector3(),
    eye = new T.Vector3(),
    towardEye = new T.Vector3();
  function putBack() {
    if (preview) {
      scene.remove(preview);
      preview.material.dispose();
      preview = null;
    }
    label.textContent = "";
  }
  function tap(ray) {
    if (preview) {
      putBack();
      return true;
    }
    const hit = ray.intersectObjects(
      [...animals, ...bottomLife]
        .filter((a) => a.mesh.visible)
        .map((a) => a.mesh),
      true,
    )[0];
    const found = ray.intersectObjects(shells, false)[0];
    if (
      found &&
      found.distance < 8 &&
      (!hit || found.distance < hit.distance)
    ) {
      const source = found.object;
      visitor = null;
      preview = new T.Mesh(
        source.geometry,
        new T.MeshStandardMaterial({
          map: source.material.map,
          side: T.DoubleSide,
          roughness: 0.42,
        }),
      );
      immerse(preview.material, uniforms, "shell");
      scene.add(preview);
      identify(shellNames[source.name] + " · 再点放回");
      return true;
    }
    // Thin antennae and walking legs are difficult to hit on touch screens.
    if (!hit) {
      const nearby = bottomLife.find(
        ({ mesh }) =>
          mesh.visible &&
          mesh.position.distanceTo(eye) < 7 &&
          ray.ray.distanceToPoint(mesh.position) < 0.38,
      );
      if (!nearby) return false;
      identify(nearby.mesh.name);
      visitor = null;
      return true;
    }
    let m = hit.object;
    while (m.parent !== scene) m = m.parent;
    identify(m.name || (animals[0].mesh === m ? "海龟" : "热带鱼"));
    visitor = m.userData.benthic || m.userData.rare ? null : m;
    visitTime = clock.value;
    return true;
  }
  function reset() {
    putBack();
    eye.set(0, 2.68, 0);
    clock.value = 0;
    encounters.reset();
    patrol.reset();
    visitor = null;
  }
  const local = new T.Vector3(),
    ahead = new T.Vector3(),
    step = new T.Vector3();
  function swim(cam, dt, input, yaw, pitch) {
    clock.value += dt;
    const t = clock.value;
    const { x, z } = journey.p;
    if (input) journey.move(input.x * dt * 3.65, input.z * dt * 3.65);
    refresh(journey.p.x, journey.p.z);
    const type = biome(Math.round(x / cell), Math.round(z / cell));
    const openWater = offshore(journey.p.x, journey.p.z);
    scene.background.lerpColors(lagoon, blueWater, openWater);
    scene.fog.color.copy(scene.background);
    const depth = [0.72, 0.28, 0, 0.05][type];
    bottom.color.lerp(seafloor[type], 1 - Math.exp(-dt * 1.4));
    light.intensity = T.MathUtils.damp(
      light.intensity,
      2.72 - depth * 1.85,
      1.7,
      dt,
    );
    scene.fog.density = T.MathUtils.damp(
      scene.fog.density,
      T.MathUtils.lerp([0.12, 0.096, 0.082, 0.075][type], 0.067, openWater),
      2,
      dt,
    );
    uniforms.haze.value = scene.fog.density;
    const dx = journey.p.x - x,
      dz = journey.p.z - z;
    for (const { mesh } of animals) {
      mesh.position.x -= dx;
      mesh.position.z -= dz;
    }
    eye.y = 2.68 + 0.045 * sin(t * 1.9);
    cam.position.copy(eye);
    cam.rotation.set(pitch, yaw, 0, "YXZ");
    cam.updateMatrixWorld();
    cam.getWorldDirection(forward);
    if (t > labelUntil && label.textContent) putBack();
    if (preview) {
      preview.scale.setScalar(Math.min(0.68, cam.aspect * 0.72));
      preview.quaternion.copy(cam.quaternion);
      preview.rotateX(1.1 + 0.38 * sin(t * 1.7));
      preview.rotateY(t * 1.55);
      preview.position.copy(eye).addScaledVector(forward, 1.13);
    }
    for (const animal of bottomLife)
      walkBottom(animal, t, shift, sandHeight, journey.p.x, journey.p.z);
    const approach =
      dt > 0 ? Math.max(0, (dx * forward.x + dz * forward.z) / dt) : 0;
    patrol.update(t, yaw, journey.p, approach);
    const visit = encounters.update(t, yaw, journey.p, approach);
    animals.forEach(
      ({ mesh, key, member, phase, delta, velocity, rare, lane }, i) => {
        if (lane) {
          mesh.visible = !!lane.active;
          if (mesh.visible) {
            patrolPose(mesh, lane.active, member, t, journey.p);
            phase.value = t + member * 0.81;
          }
          return;
        }
        if (rare) {
          if (visit?.key !== key) {
            mesh.visible = false;

            return;
          }
          mesh.visible = true;
          crossingGoal(mesh.position, visit, t, journey.p);
          mesh.rotation.y = visit.yaw + (visit.sign < 0 ? Math.PI : 0);
          phase.value = t;
          towardEye.subVectors(mesh.position, eye);
          const distance = towardEye.length();
          if (
            !visit.announced &&
            mesh.name &&
            distance < 13 &&
            towardEye.dot(forward) > 0.83 * distance &&
            t > labelUntil
          ) {
            identify("稀有访客 · " + mesh.name);
            visit.announced = true;
          }
          return;
        }
        schoolGoal(goal, key, member, t);
        // Reef residents descend with the bank, leaving a few open-water schools.
        if (key !== "turtle" && key !== "blue" && key !== "yellowfin") {
          goal.y -= openWater * 17;
        }
        phase.value = key === "horse" ? t : t + i * 1.38;
        const a = t * 0.43 + i * 2.4;

        if (visitor === mesh && t - visitTime < 4) {
          goal.copy(eye).addScaledVector(forward, i ? 1.6 : 2.65);
          goal.y = T.MathUtils.clamp(goal.y, 1.5, 2.38);
        }
        const turtle = key === "turtle";
        const [radius, pad] = swimHull(key);
        if (t <= dt) {
          mesh.position.copy(goal);
          velocity.set(0, 0, 0);
        }
        // Replenish the school ahead, out of sight in the fog.
        else if (mesh.position.x ** 2 + mesh.position.z ** 2 > 20 * 20) {
          mesh.position.set(16 * sin(a), goal.y, 16 * cos(a));
          if (dx || dz) {
            const r = 16 / Math.hypot(dx, dz);
            mesh.position.x = dx * r + 3 * sin(a);
            mesh.position.z = dz * r + 3 * cos(a);
          }
        }
        local.copy(mesh.position).sub(patchGroup.position);
        // A newly loaded or recycled patch may appear around a swimmer.
        if (!physics || t <= dt || physics.blocked(local, key)) {
          const safe = clearance(local, radius, pad);
          if (local.y < safe) {
            mesh.position.y = local.y = safe;
            velocity.y = 0;
          }
        }
        delta.subVectors(goal, mesh.position);
        const speed = turtle
          ? 1.12
          : key === "horse"
            ? 0.62
            : key === "lion"
              ? 1.08
              : 2.42;
        ahead
          .copy(delta)
          .setY(0)
          .clampLength(0, turtle ? 1.45 : 1.1)
          .add(local);
        goal.y = Math.max(
          goal.y,
          clearance(ahead, radius, pad),
          clearance(local, radius, pad),
        );
        if (goal.y > 0 && mesh.position.distanceTo(eye) < (turtle ? 1.8 : 1.1))
          goal.y = Math.max(clearance(local, radius, pad), 1.3);
        delta.subVectors(goal, mesh.position);
        const greet =
          visitor === mesh && t - visitTime < 4 && delta.length() < 0.35;
        const face = greet ? towardEye.subVectors(eye, mesh.position) : delta;
        let alignment = 1;
        if (
          face.x ** 2 + face.z ** 2 > 0.001 &&
          (key !== "horse" || (visitor === mesh && t - visitTime < 4))
        ) {
          const diff = -Math.atan2(face.z, face.x) - mesh.rotation.y;
          const angle = Math.atan2(sin(diff), cos(diff));
          mesh.rotation.y += angle * (1 - Math.exp(-dt * (turtle ? 2.3 : 5)));
          alignment = Math.max(0.12, cos(angle));
        }
        delta.multiplyScalar(2.3).clampLength(0, speed);
        delta.x *= alignment;
        delta.z *= alignment;
        velocity.lerp(delta, 1 - Math.exp(-dt * (turtle ? 3 : 6)));
        step.copy(velocity).multiplyScalar(dt);
        step.y = Math.min(step.y, 2.85 - local.y);
        // Sweep the whole body through the step. On contact, glide upward
        // without advancing through the obstacle or teleporting onto it.
        const allowed = physics?.sweep(local, step, key) ?? 1;
        mesh.position.addScaledVector(step, allowed);
        if (allowed < 1) {
          local.addScaledVector(step, allowed);
          step.set(0, Math.min(dt * 0.82, 2.85 - local.y), 0);
          mesh.position.addScaledVector(step, physics.sweep(local, step, key));
          velocity.y = Math.max(velocity.y, 0.45);
        }
        if (key === "horse") {
          mesh.rotation.z = 0.09 * sin(t * 1.62);
          if (visitor !== mesh || t - visitTime > 4)
            mesh.rotation.y = T.MathUtils.damp(
              mesh.rotation.y,
              0.46 * sin(t * 0.5),
              5,
              dt,
            );
        }
      },
    );
    for (let i = 0; i < 72; i++) {
      const p = (t * 0.24 + i * 0.618) % 1;
      const origin =
        i < 16 && visitor && t - visitTime < 4 ? visitor.position : null;
      const [x, z] = clusters[Math.floor(i / 8) * 7];
      dummy.position.set(
        (origin?.x ?? x + patchGroup.position.x) + 0.28 * sin(t + i * 5),
        origin
          ? origin.y + p * 1.6
          : T.MathUtils.lerp(
              sandHeight(x + cx * 5, z + cz * 5) + 0.38,
              waterLevel,
              p,
            ),
        (origin?.z ?? z + patchGroup.position.z) + 0.2 * cos(t * 0.8 + i),
      );
      dummy.scale.setScalar(0.013 + (0.038 * (i % 5)) / 5);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
  }
  return {
    scene,
    swim,
    tap,
    reset,
    get depth() {
      return waterLevel - sandHeight(journey.p.x, journey.p.z);
    },
  };
}
