import { populate, schools, schoolGoal } from "./wildlife.js";
import { reefPatch, biome, cell } from "./ocean.mjs";
import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// The reef has its own camera space. Surface navigation stays parked at
// the entry point so leaving the reef cannot strand a swimmer behind props.
export function createReef(tiles, sunlight, journey, renderer) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x086b9c);
  scene.fog = new T.FogExp2(0x086b9c, 0.092);
  const light = new T.DirectionalLight(0xfff5c9, 2.25);
  light.position.copy(sunlight);
  scene.add(light, new T.HemisphereLight(0xc8ffff, 0x6bb5ba, 2.4));
  const clock = { value: 0 },
    uniforms = {
      clock,
      tiles: { value: tiles },
      sunlight: { value: sunlight },
    };
  const { sin, cos, PI } = Math;
  let seed = 182;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bed = new T.PlaneGeometry(88, 88, 176, 176);
  bed.rotateX(-PI / 2);
  const attr = bed.attributes.position;
  function bedHeight(x, z) {
    return (
      0.04 * sin((x * PI) / 2 + (z * PI) / 4) +
      0.035 * cos((z * PI) / 2 - (PI / 4) * x)
    );
  }
  for (let i = 0; i < attr.count; i++)
    attr.setY(i, bedHeight(attr.getX(i), attr.getZ(i)));
  bed.computeVertexNormals();
  // Project moving sunlight and soft shadows from the coral clusters.
  const occlusion = document.createElement("canvas");
  occlusion.width = occlusion.height = 512;
  const ctx = occlusion.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 512, 512);
  function shadow(x, z, r) {
    const u = 256 + (x + 0.34) * 12,
      v = 256 + (z + 0.4) * 12;
    const shade = ctx.createRadialGradient(u, v, 0, u, v, r * 12);
    shade.addColorStop(0, "#1b464c");
    shade.addColorStop(1, "#1b464c00");
    ctx.fillStyle = shade;
    ctx.fillRect(u - r * 12, v - r * 12, r * 24, r * 24);
  }
  const shift = new T.Vector2();
  const sand = { value: null },
    shadowMap = new T.CanvasTexture(occlusion),
    tide = { value: new T.Vector2() };
  const seafloor = [0x377994, 0x85c6ba, 0xffdfaa, 0xffecbc].map(
    (c) => new T.Color(c),
  );
  const bottom = new T.MeshStandardMaterial({ color: 0xffdfaa, roughness: 1 });
  bottom.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, {
      coralShade: { value: shadowMap },
      sand,
      tide,
      shift: { value: shift },
    });
    shader.vertexShader =
      "varying vec2 sandPos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsandPos=(modelMatrix*vec4(position,1.)).xz;",
      );
    shader.fragmentShader =
      "varying vec2 sandPos; uniform vec2 tide; uniform vec2 shift; uniform sampler2D tiles,coralShade,sand; uniform float clock;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
   #include <color_fragment>
   vec3 shadowTint=texture2D(coralShade,vec2(.5)+(sandPos-shift)*vec2(12.,-12.)/512.).rgb;
   #ifdef USE_MAP
     vec3 shore=texture2D(sand,vMapUv).rgb*diffuse;
     diffuseColor.rgb=mix(diffuseColor.rgb*1.38,shore*1.55,smoothstep(.28,1.,shadowTint.r)*.9);
   #endif
   vec2 p=(sandPos+tide)*.084;
   vec2 warp=.016*vec2(sin(21.*p.y+clock),cos(17.*p.x-.85*clock));
   float sun=texture2D(tiles,p+warp+clock*.011).r+texture2D(tiles,p.yx-warp-clock*.014).r;

   diffuseColor.rgb*=vec3(.89,1.27,1.34)*(.82+.53*sun*sun);
   diffuseColor.rgb*=shadowTint;`,
      );
  };
  const floor = new T.Mesh(bed, bottom);
  floor.receiveShadow = true;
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
  const rock = new T.MeshStandardMaterial({ color: 0x90aba0, roughness: 0.98 });
  const foundations = new T.InstancedMesh(base, rock, 64 * 5);
  foundations.frustumCulled = false;
  foundations.receiveShadow = true;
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
      light.castShadow = true;
      light.shadow.mapSize.set(1024, 1024);
      Object.assign(light.shadow.camera, {
        left: -13,
        right: 13,
        top: 13,
        bottom: -13,
        near: 0.1,
        far: 65,
      });
      light.shadow.camera.updateProjectionMatrix();
      light.shadow.normalBias = 0.028;
      light.shadow.bias = -0.00024;
      scene.add(light.target);
      cx = Infinity;
    })
    .catch(console.warn);
  const ceiling = new T.Mesh(
    new T.PlaneGeometry(100, 100),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 world;
   void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader: `uniform sampler2D tiles;uniform vec3 sunlight;uniform float clock;varying vec3 world;
   void main(){
     vec3 ray=world-cameraPosition;float d=length(ray);ray=normalize(ray);
     vec2 p=world.xz*.085;
     vec2 n=texture2D(tiles,p+.012*clock).gb-texture2D(tiles,p.yx-.018*clock).gb;
     float wave=texture2D(tiles,p+.05*n).r;
     float window=smoothstep(.56,.82,ray.y+n.y*.27);
     vec3 col=mix(vec3(.01,.32,.42),vec3(.49,.93,1.),window);
     col+=wave*vec3(.23,.37,.38)+vec3(1.,.95,.8)*pow(max(0.,dot(ray,sunlight)),21.);
     gl_FragColor=vec4(mix(col,vec3(.00243,.147,.332),smoothstep(3.,16.,d)),1.);
     #include <colorspace_fragment>
   }`,
    }),
  );
  ceiling.rotation.x = PI / 2;
  ceiling.position.y = 3.45;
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
  scene.add(patchGroup);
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
  function clearance(p, pad) {
    const x = p.x - shift.x,
      z = p.z - shift.y;
    let min = 0;
    for (const c of crowns) {
      const d2 = (x - c.x) ** 2 + (z - c.z) ** 2;
      if (d2 > c.outer) continue;
      min = Math.max(
        min,
        (c.top + pad) * (1 - T.MathUtils.smoothstep(d2, c.inner, c.outer)),
      );
    }
    return min;
  }
  function refresh(x, z) {
    const a = Math.round(x / 5),
      b = Math.round(z / 5);
    patchGroup.position.set(a * 5 - x, 0, b * 5 - z);
    shift.set(patchGroup.position.x, patchGroup.position.z);
    tide.value.set(x % (1 / 0.084), z % (1 / 0.084));
    // Whole periods keep the local seabed anchored through origin shifts.
    floor.position.set(-(x % 8), 0, -(z % 8));
    if (scans) {
      light.target.position.copy(patchGroup.position);
      light.position.copy(light.target.position).addScaledVector(sunlight, 30);
    }
    if (cx === a && cz === b) return;
    crowns.length = 0;
    for (const m of shells) m.count = 0;
    if (scans || shells.length) renderer.shadowMap.needsUpdate = true;
    if (scans) {
      foundations.count = 0;
      for (const m of scans) m.count = 0;
    }
    cx = a;
    cz = b;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = a - 4; i < a + 4; i++)
      for (let j = b - 4; j < b + 4; j++) {
        const index = (i & 7) + 8 * (j & 7);
        const [u, v, k, rot] = reefPatch(i, j);
        const px = u + 2.5 - a * 5,
          pz = v + 2.5 - b * 5;
        clusters[index] = [px, pz, k];
        dummy.position.set(px, 0, pz);
        dummy.scale.setScalar(k);
        dummy.rotation.set(0, rot, 0);
        dummy.updateMatrix();
        transforms[index].copy(dummy.matrix);
        shadow(px, pz, 2.7 * k);
        if (
          shells.length &&
          i >= a - 2 &&
          i <= a + 2 &&
          j >= b - 2 &&
          j <= b + 2
        ) {
          // Leave the middle of each reef patch for living coral.
          const sx = (i - a) * 5 + 0.56 * sin(rot * 3),
            sz = (j - b) * 5 + 1.18 + 0.65 * cos(rot * 4);
          const shell = shells[(index + Math.round(4 + rot)) % shells.length];
          dummy.position.set(sx, bedHeight(sx + a * 5, sz + b * 5) - 0.013, sz);
          dummy.rotation.set(0, rot, 0);
          dummy.scale.setScalar(0.54 + 0.11 * cos(rot * 2));
          dummy.updateMatrix();
          shell.setMatrixAt(shell.count++, dummy.matrix);
        }
        if (scans && px * px + pz * pz < 18 * 18) {
          const species = (index + Math.floor(12 + rot * 3)) % scans.length;
          // Dense shelves flank a sandy channel, with branches rising
          // from the lower colonies rather than equally spaced rock piles.
          const bank = Math.abs(u + 2.5) > 1.25 && k > 0.69;
          const count = bank && px * px + pz * pz < 13 * 13 ? 5 : 2;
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
            const height = Math.min(
              width,
              (2.25 - lift) / model.userData.height,
            );
            const sx = px + radius * cos(angle),
              sz = pz + radius * sin(angle);
            dummy.position.set(
              sx,
              lift - 0.065 - height * (branch ? 0.04 : 0.085),
              sz,
            );
            crowns.push({
              x: sx,
              z: sz,
              inner: (width * 0.37) ** 2,
              outer: (width * 0.53 + 0.69) ** 2,
              top: dummy.position.y + height * model.userData.height,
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
            dummy.position.y = -0.07;
            dummy.scale.set(width * 0.48, lift + width * 0.13, width * 0.45);
            dummy.updateMatrix();
            foundations.setMatrixAt(foundations.count++, dummy.matrix);
          }
        }
      }
    for (const m of shells) {
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
    if (scans)
      for (const m of [...scans, foundations]) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    else
      for (const [m, list] of layers) {
        list.forEach(([matrix, , id], i) =>
          m.setMatrixAt(i, result.multiplyMatrices(transforms[id], matrix)),
        );
        m.instanceMatrix.needsUpdate = true;
      }
    shadowMap.needsUpdate = true;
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
      vertexShader: `varying vec2 v; varying float dist; uniform vec3 sunlight;
    void main(){
      v=uv;
      vec4 p=instanceMatrix*vec4(position,1.);
      p.xz+=sunlight.xz*p.y*.76;
      dist=distance(cameraPosition,p.xyz);
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
      fragmentShader: `varying vec2 v; varying float dist; uniform float clock;
    void main(){
      float u=v.x+.023*sin(6.*v.y+clock*.8);
      float fade=smoothstep(0.,.88,v.y)*smoothstep(.7,3.,dist)*(1.-smoothstep(10.,20.,dist));
      float beam=(1.-smoothstep(0.,.5,abs(u-.5)))*(.68+.21*cos(u*33.+clock)+.11*sin(u*64.));
      gl_FragColor=vec4(.43,.95,1.,.105*fade*beam);
    }`,
    }),
    36,
  );
  for (let i = 0; i < 36; i++) {
    dummy.position.set(
      i === 0 ? -1 : rand() * 30 - 15,
      1.725,
      i === 0 ? -5 : rand() * 30 - 15,
    );
    dummy.rotation.set(0, rand() * 0.7, 0);
    dummy.scale.set(0.8 + rand() * 2.3, 3.45, 1);
    dummy.updateMatrix();
    shafts.setMatrixAt(i, dummy.matrix);
  }
  scene.add(shafts);
  const animals = [];
  for (const [key, count] of schools)
    for (let member = 0; member < count; member++) {
      const mesh = new T.Group(),
        phase = { value: 0 };
      scene.add(mesh);
      populate(mesh, key, phase, count > 1 ? 0.88 + 0.23 * rand() : 1).catch(
        console.warn,
      );
      animals.push({ mesh, key, member, phase, delta: new T.Vector3() });
    }
  const bubbles = new T.InstancedMesh(
    round,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 norm; void main(){norm=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 norm;void main(){float edge=pow(1.-abs(norm.z),1.6);gl_FragColor=vec4(.59,.93,1.,.12+.64*edge+.7*smoothstep(.91,1.,dot(norm,normalize(vec3(-.4,.7,.6)))));}`,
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
      animals.map((a) => a.mesh),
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
      scene.add(preview);
      identify(shellNames[source.name] + " · 再点放回");
      return true;
    }
    if (!hit) return false;
    let m = hit.object;
    while (m.parent !== scene) m = m.parent;
    identify(m.name || (animals[0].mesh === m ? "海龟" : "热带鱼"));
    visitor = m.name === "螃蟹" ? null : m;
    visitTime = clock.value;
    return true;
  }
  function reset() {
    putBack();
    eye.set(0, 2.68, 0);
    clock.value = 0;
    visitor = null;
  }
  function swim(cam, dt, input, yaw, pitch) {
    clock.value += dt;
    const t = clock.value;
    const { x, z } = journey.p;
    if (input) journey.move(input.x * dt * 3.65, input.z * dt * 3.65);
    refresh(journey.p.x, journey.p.z);
    const type = biome(Math.round(x / cell), Math.round(z / cell));
    const depth = [0.72, 0.28, 0, 0.05][type];
    bottom.color.lerp(seafloor[type], 1 - Math.exp(-dt * 1.4));
    light.intensity = T.MathUtils.damp(
      light.intensity,
      2.25 - depth * 1.6,
      1.7,
      dt,
    );
    scene.fog.density = T.MathUtils.damp(
      scene.fog.density,
      [0.12, 0.096, 0.082, 0.075][type],
      2,
      dt,
    );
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
    animals.forEach(({ mesh, key, member, phase, delta }, i) => {
      phase.value = t + i * 1.38;
      const a = t * 0.43 + i * 2.4;
      schoolGoal(goal, key, member, t);
      if (key === "crab") {
        // Keep crabs anchored to sand channels. Recycle out of sight.
        const ax = (member % 2) * 10,
          az = Math.floor(member / 2) * 10;
        goal.x += ax + 20 * Math.round((x - ax) / 20) - x;
        goal.z += az + 20 * Math.round((z + 2.56 - az) / 20) - z;
        goal.y = bedHeight(x + goal.x, z + goal.z) + 0.155;
        mesh.position.copy(goal);
        mesh.rotation.y = 0.22 * sin(t * 0.9);
        return;
      }
      if (visitor === mesh && t - visitTime < 4) {
        goal.copy(eye).addScaledVector(forward, i ? 1.6 : 2.65);
        goal.y = T.MathUtils.clamp(goal.y, 1.5, 2.38);
      }
      const pad =
        key === "turtle" || key === "lion" || key === "horse" ? 0.39 : 0.23;
      goal.y = Math.max(goal.y, clearance(goal, pad));
      if (t <= dt) mesh.position.copy(goal);
      // Replenish the school ahead, out of sight in the fog.
      else if (mesh.position.lengthSq() > 20 * 20) {
        mesh.position.set(16 * sin(a), goal.y, 16 * cos(a));
        if (dx || dz) {
          const r = 16 / Math.hypot(dx, dz);
          mesh.position.x = dx * r + 3 * sin(a);
          mesh.position.z = dz * r + 3 * cos(a);
        }
      }
      delta.subVectors(goal, mesh.position);
      const face =
        visitor === mesh && t - visitTime < 4 && delta.length() < 0.3
          ? towardEye.subVectors(eye, mesh.position)
          : delta;
      if (face.lengthSq() > 0.000001) {
        const diff = -Math.atan2(face.z, face.x) - mesh.rotation.y;
        mesh.rotation.y +=
          Math.atan2(sin(diff), cos(diff)) * Math.min(1, dt * 4);
      }
      mesh.position.addScaledVector(
        delta,
        Math.min(1, dt * 2.8, (dt * 2.1) / (delta.length() || 1)),
      );
      if (mesh.position.distanceTo(eye) < (i ? 1.14 : 1.75)) {
        mesh.position.y = T.MathUtils.damp(mesh.position.y, 1.05, 6, dt);
      }
      mesh.position.y = Math.max(
        mesh.position.y,
        clearance(mesh.position, pad),
      );
      if (key === "horse") {
        mesh.rotation.z = 0.09 * sin(t * 1.62);
        if (visitor !== mesh || t - visitTime > 4)
          mesh.rotation.y = 0.46 * sin(t * 0.5);
      }
    });
    for (let i = 0; i < 72; i++) {
      const p = (t * 0.24 + i * 0.618) % 1;
      const origin =
        i < 16 && visitor && t - visitTime < 4 ? visitor.position : null;
      const [x, z] = clusters[Math.floor(i / 8) * 7];
      dummy.position.set(
        (origin?.x ?? x + patchGroup.position.x) + 0.28 * sin(t + i * 5),
        origin ? origin.y + p * 1.6 : 0.36 + p * 3.1,
        (origin?.z ?? z + patchGroup.position.z) + 0.2 * cos(t * 0.8 + i),
      );
      dummy.scale.setScalar(0.02 + (0.046 * (i % 5)) / 5);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
  }
  return { scene, swim, tap, reset };
}
