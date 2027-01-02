import { cruise, fitSwimmer } from "./natural-history.js";
import { oceanLife } from "./pelagic.js";
import {
  patrolPose,
  createPatrols,
  visitors,
  createEncounters,
  crossingGoal,
} from "./encounters.js";
import { createSwimMotion } from "./swim-motion.js";
import { createSeabed, offshore, profileDepth } from "./seabed.js";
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
import {
  separateTurtle,
  steerShoal,
  populate,
  schools,
  schoolGoal,
  swimHull,
} from "./wildlife.js";
import { reefPatch } from "./ocean.mjs";
import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// The reef has its own camera space. Surface navigation stays parked at
// the entry point so leaving the reef cannot strand a swimmer behind props.
export function createReef(tiles, sunlight, journey) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x1096b0);
  const lagoon = scene.background.clone(),
    blueWater = new T.Color(0x0765a0);
  scene.fog = new T.FogExp2(0x1096b0, 0.092);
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
  const swimMotion = createSwimMotion();
  const bottom = new T.MeshStandardMaterial({ color: 0x9a8d7c, roughness: 1 });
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
   vec2 uvBed=(submergedPoint.xz-patchShift)/40.+.5;
   float contact=texture2D(occlusion,uvBed).r;
   #ifdef USE_MAP
     vec3 shore=texture2D(sand,vMapUv).rgb*diffuse;
     // Lock ripples to the 8 m rolling UV period. Break up gravel and
     // light sand along the same ridges that carry the colonies.
     vec2 uv=vMapUv*3.14159265;
     float swell=sin(uv.x+sin(uv.y*2.));
     float r=uv.y*34.+2.6*swell+sin(uv.x*4.+uv.y);
     float ripples=.067*sin(r)+.026*sin(2.*r+.8);
     float sandMix=clamp(.79+.14*swell-.64*contact-.14*sin(uv.y*3.+swell),.04,1.);
     diffuseColor.rgb=mix(diffuseColor.rgb*1.37,shore*1.52*(1.+ripples),sandMix);
   #endif
   diffuseColor.rgb*=1.-.46*contact;
`,
      );
  };
  immerse(bottom, uniforms, "sand");
  const floor = new T.Mesh(bed, bottom);

  scene.add(floor);
  uniforms.tide = tide;
  // Open-bottom photogrammetry needs a continuous substrate under each colony.
  const base = new T.SphereGeometry(1, 14, 9);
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
  const rock = new T.MeshStandardMaterial({ color: 0xdad2b9, roughness: 0.89 });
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
          bottom.color.setHex(0xffe5be);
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
      // Reserve fixed addresses. A slow leaf scan cannot delay the first
      // branches or reshuffle colonies when it arrives.
      return loadCorals(uniforms, undefined, (mesh, index, total) => {
        if (!scans) {
          scans = Array(total).fill(null);
          foundations.count = 0;
          patchGroup.add(foundations);
        }
        scans[index] = mesh;
        patchGroup.add(mesh);
        cx = Infinity;
      });
    })
    .catch(console.warn);
  const ceiling = new T.Mesh(
    new T.PlaneGeometry(100, 100),
    new T.ShaderMaterial({
      uniforms: {
        ...uniforms,
        bedMask: { value: contacts.map },
        bedShift: { value: shift },
        shelfDepth: { value: 4 },
      },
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
  const round = new T.SphereGeometry(1, 9, 6),
    dummy = new T.Object3D(),
    patchGroup = new T.Group();
  // Low broken limestone fringes connect adjacent outcrops. The rubble
  // shares the rock texture and one instanced draw, never a collider per chip.
  const rubble = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    rock,
    64 * 8,
  );
  rubble.frustumCulled = false;
  patchGroup.add(rubble);
  const grass = seaGrass(uniforms);
  patchGroup.add(grass);
  scene.add(patchGroup, plankton(uniforms));
  const scanBatches = reefBatches();
  scene.onBeforeRender = (_renderer, _scene, camera) =>
    scanBatches.select(camera, patchGroup);
  let cx = Infinity,
    cz = Infinity;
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
    rubble.count = 0;
    contacts.clear();
    crowns.length = 0;
    for (const m of shells) m.count = 0;

    if (scans) {
      foundations.count = 0;
      for (const m of scans) if (m) m.count = 0;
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
        const cover = 1 - T.MathUtils.smoothstep(depth, 7, 14);
        const ridge = T.MathUtils.smoothstep(
          profileDepth(u + 2.5, v + 2.5) - depth,
          -0.72,
          0.55,
        );
        const k =
          Math.min(1.03, (0.48 + 0.61 * ridge) * Math.max(0.7, density)) *
          cover;
        clusters[index] = [px, pz, k];
        if (depth < 23 && ridge > 0.23 && px * px + pz * pz < 15 * 15) {
          const count = 3 + Math.floor(5 * ridge);
          for (let h = 0; h < count; h++) {
            const angle = rot + h * 2.4,
              rad = 0.65 + 1.45 * Math.abs(sin(13 * angle));
            const rx = px + rad * cos(angle),
              rz = pz + rad * sin(angle);
            const w =
              0.055 + 0.26 * (0.5 + 0.5 * sin(h * 12.2 + rot * 31)) * ridge;
            dummy.position.set(
              rx,
              sandHeight(rx + a * 5, rz + b * 5) - 0.018,
              rz,
            );
            dummy.scale.set(w, w * 0.38, w * 0.63);
            dummy.rotation.set(0.12 * sin(angle), angle, 0);
            dummy.updateMatrix();
            rubble.setMatrixAt(rubble.count++, dummy.matrix);
            contacts.stamp(rx, rz, w * 1.16);
          }
        }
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
          // Each island favours a different pair of scans along its fringe.
          // Address by world patch, never by distance to the moving swimmer.
          const coast = journey.p.lands.find(
            (l) =>
              !l.home && Math.hypot(u + 2.5 - l.x, v + 2.5 - l.z) < l.r + 12,
          );
          const species =
            coast && ridge > 0.29
              ? (Math.floor((coast.phase + PI) * 13) +
                  coast.kind +
                  Number(rot > 0)) %
                scans.length
              : (index + Math.floor(12 + rot * 3)) % scans.length;
          // Dense shelves flank a sandy channel, with branches rising
          // from the lower colonies rather than equally spaced rock piles.
          const bank = Math.abs(u + 2.5) > 1.25 && k > 0.69;
          const count = bank ? 4 : ridge < 0.2 ? 1 : 2;
          for (let n = 0; n < count; n++) {
            const model = scans[(species + n) % scans.length];
            if (!model) continue;
            const angle = rot + n * 2.4 + 0.38 * sin(i * 7 + j * 3 + n);
            const radius = n === 0 ? 0 : (1.15 + 0.23 * n) * k;
            const branch = model.name === "branch";
            const width =
              k *
              (n === 0 ? 3.25 : 1.55 + 0.8 * Math.abs(cos(angle))) *
              (branch ? 0.66 : 1);
            const lift = bank ? (n === 0 ? 0.27 : 0.13) * k : 0;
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
            if (waterLevel - ground > 14) continue;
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
            dummy.rotation.set(0, angle + 0.72 * cos(n + rot), 0);
            dummy.rotateZ(0.085 * sin(angle * 3));
            dummy.updateMatrix();
            model.setMatrixAt(model.count, dummy.matrix);
            const tint =
              model.name === "branch"
                ? [0xff9058, 0xffb7cd, 0xffed98, 0x85ffdd]
                : [0xffe5bd, 0xa5edff, 0xff96ae, 0xe6ffaf];
            model.setColorAt(model.count++, new T.Color(tint[(index + n) % 4]));
            dummy.rotateZ(-0.085 * sin(angle * 3));
            dummy.position.y = ground - 0.093 - skirt;
            dummy.scale.set(
              width * (0.64 + 0.11 * ridge),
              lift + width * 0.108 + skirt,
              width * (0.43 + 0.075 * cos(angle)),
            );
            dummy.updateMatrix();
            contacts.stamp(sx, sz, width * 0.77);
            foundations.setMatrixAt(foundations.count++, dummy.matrix);
          }
        }
      }
    grass.instanceMatrix.needsUpdate = true;
    rubble.instanceMatrix.needsUpdate = true;
    for (const m of shells) {
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
    if (scans) scanBatches.rebuild([...scans.filter(Boolean), foundations]);
    physics?.rebuild(crowns);
    seedBottom(bottomLife, crowns, cx, cz, sandHeight);
  }
  // Thin, overlapping shafts fan out along the same refracted sun direction.
  const shafts = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 1, 4),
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
       p.xz+=sunRay.xz*p.y/sunRay.y+crest*(.1+.17*(1.-uv.y));
       // Drift with the refracting crest. Avoid discontinuity at a 32 m wrap.
       p.xz+=.21*sin(clock*.23+instanceMatrix[3].zx);
       p.xz+=instanceMatrix[0].xz*position.x*(.62-uv.y)*.78;
       vec3 dir=p.xyz-cameraPosition;
       float dist=length(dir);
       float facing=dot(dir/max(.01,dist),sunRay);
       fade=(1.-smoothstep(6.,13.,dist))*smoothstep(.65,2.2,dist)*(.36+.64*facing*facing);
       fade*=1.-smoothstep(11.,15.,length(center));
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
        float depth=7.6*(1.-v.y);
        float pulse=.5+.5*sin(12.*x+t+1.8*sin(6.*x-t));
        pulse*=.66+.34*sin(pulsePhase*3.+clock*.67);
        float opacity=feather*feather*smoothstep(.0,.86,v.y)*(1.-smoothstep(.88,1.,v.y))*fade;
        gl_FragColor=vec4(.56,.96,1.,opacity*exp(-.13*depth)*(.012+.077*pulse));
      }`,
    }),
    36,
  );
  for (let i = 0; i < 36; i++) {
    dummy.position.set(
      i === 0 ? -1 : rand() * 30 - 15,
      waterLevel - 3.8,
      i === 0 ? -5 : rand() * 30 - 15,
    );
    dummy.rotation.set(0, rand() * PI, 0);
    dummy.scale.set(1.4 + rand() * 3.1, 7.6, 1);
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
    ...patrol.lanes.flatMap(({ spec, cycle }) =>
      [...new Set(cycle ?? [spec.key])].map((key) => [key, spec.count]),
    ),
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
      const lane = patrol.lanes.find(
        (l) => l.spec.key === key || l.cycle?.includes(key),
      );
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
        space: key === "turtle" ? 0.94 : key === "lion" ? 0.59 : 0.4,
        previous: new T.Vector3(),
        delta: new T.Vector3(),
        velocity: new T.Vector3(),
      });
    }
  const offshoreModels = animals.filter((a) => cruise[a.key]);
  let loading = false;
  async function prepareOffshore() {
    loading = true;
    for (const animal of offshoreModels) {
      const { mesh, key, phase } = animal;
      try {
        await fitSwimmer(mesh, key, phase, oceanLife[key][1], uniforms);
      } catch (error) {
        console.warn(error);
      }
    }
  }
  const shoal = animals.filter((a) => !a.rare);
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
  let entryYaw = 0;
  function reset() {
    putBack();
    swimMotion.reset();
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
    if (t <= dt) entryYaw = yaw;
    const { x, z } = journey.p;
    swimMotion.advance(input, dt, journey);
    refresh(journey.p.x, journey.p.z);

    ceiling.material.uniforms.shelfDepth.value =
      waterLevel - sandHeight(journey.p.x, journey.p.z);
    const openWater = offshore(journey.p.x, journey.p.z);
    scene.background.lerpColors(lagoon, blueWater, openWater);
    scene.fog.color.copy(scene.background);
    // Bottom depth changes the distant water colour, never the sun or
    // exposure at the swimmer's eyes. Sand albedo stays independent of biome.
    const dx = journey.p.x - x,
      dz = journey.p.z - z;
    for (const { mesh } of animals) {
      mesh.position.x -= dx;
      mesh.position.z -= dz;
    }
    eye.y = 2.68 + 0.023 * sin(t * 1.55);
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
      dt > 0 ? Math.max(0, (-dx * sin(yaw) - dz * cos(yaw)) / dt) : 0;
    if (!loading && openWater > 0.22) prepareOffshore();
    patrol.update(t, yaw, journey.p, approach);
    const visit = encounters.update(t, yaw, journey.p, approach);
    for (const a of shoal) a.previous.copy(a.mesh.position);
    animals.forEach(
      ({ mesh, key, member, phase, delta, velocity, rare, lane }, i) => {
        if (lane) {
          mesh.visible = lane.active?.key === key;
          if (mesh.visible) {
            patrolPose(mesh, lane.active, member, t, journey.p);
            phase.value = t + member * 0.81;
            const pass = lane.active;
            if (pass.label && !pass.announced && t > labelUntil) {
              towardEye.subVectors(mesh.position, eye);
              const d = towardEye.length();
              if (d < 14 && towardEye.dot(forward) > 0.75 * d) {
                identify(mesh.name);
                pass.announced = true;
              }
            }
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
        phase.value =
          key === "horse" ? t : t * (1 + 0.062 * sin(i * 7.1)) + i * 1.38;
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
        delta.subVectors(goal, mesh.position);
        if (t > dt && key !== "horse")
          steerShoal(
            animals[i],
            shoal,
            eye,
            delta,
            visitor === mesh && t - visitTime < 4,
          );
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
          mesh.rotation.y +=
            angle *
            (1 - Math.exp(-dt * (turtle ? 2.3 : 4.8 + 0.76 * sin(i * 2.8))));
          alignment = Math.max(0.12, cos(angle));
        }
        delta
          .multiplyScalar(2.3)
          .clampLength(0, speed * (1 + 0.064 * sin(i * 4.61)));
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
        if (turtle) {
          separateTurtle(mesh.position, velocity, eye, yaw);
          local.copy(mesh.position).sub(patchGroup.position);
          mesh.position.y = Math.max(
            mesh.position.y,
            clearance(local, radius, pad),
          );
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
      if (i < 7 && t < 1.1) {
        const lift = t / 1.1;
        const across = 0.91 * sin(i * 7.4) + 0.05 * sin(i + 8 * t);
        const along = 1.14 + 0.24 * cos(i);
        dummy.position.set(
          across * cos(entryYaw) - along * sin(entryYaw),
          1.5 + lift * 2.1 + 0.15 * sin(i),
          -along * cos(entryYaw) - across * sin(entryYaw),
        );
        dummy.scale.setScalar(0.036 * (1 - lift));
        dummy.updateMatrix();
        bubbles.setMatrixAt(i, dummy.matrix);
        continue;
      }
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
      dummy.scale.setScalar(0.01 + (0.028 * (i % 5)) / 5);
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
