import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// The reef has its own camera space. Surface navigation stays parked at
// the entry point so leaving the reef cannot strand a swimmer behind props.
export function createReef(sea, tiles, sunlight) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x148ea5);
  scene.fog = new T.FogExp2(0x108ca6, 0.092);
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
  const bed = new T.PlaneGeometry(88, 88, 140, 140);
  bed.rotateX(-PI / 2);
  const attr = bed.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      z = attr.getZ(i);
    attr.setY(i, 0.07 * sin(x * 1.4 + z) + 0.05 * cos(z * 2.1 - 0.6 * x));
  }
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
  const bottom = new T.MeshStandardMaterial({ color: 0xffdfaa, roughness: 1 });
  bottom.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, {
      coralShade: { value: new T.CanvasTexture(occlusion) },
    });
    shader.vertexShader =
      "varying vec2 sandPos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsandPos=position.xz;",
      );
    shader.fragmentShader =
      "varying vec2 sandPos; uniform sampler2D tiles,coralShade; uniform float clock;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
   #include <color_fragment>
   vec2 p=sandPos*.084;
   vec2 warp=.016*vec2(sin(21.*p.y+clock),cos(17.*p.x-.85*clock));
   float sun=texture2D(tiles,p+warp+clock*.011).r+texture2D(tiles,p.yx-warp-clock*.014).r;
   float ridge=sin(sandPos.y*16.+2.*sin(sandPos.x*1.7)+2.*sin(sandPos.y*2.));
   diffuseColor.rgb*=vec3(.52,.81,.88)*(.72+.05*ridge+.43*sun*sun);
   diffuseColor.rgb*=texture2D(coralShade,vec2(.5)+sandPos*vec2(12.,-12.)/512.).rgb;`,
      );
  };
  scene.add(new T.Mesh(bed, bottom));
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
     gl_FragColor=vec4(mix(col,vec3(.005,.264,.38),smoothstep(3.,16.,d)),1.);
     #include <colorspace_fragment>
   }`,
    }),
  );
  ceiling.rotation.x = PI / 2;
  ceiling.position.y = 3.45;
  scene.add(ceiling);
  const clusters = [
    [-2.5, -2.6, 1.05],
    [2.4, -3.5, 1.1],
    [0.4, -7.3, 0.95],
    [-4.3, -6, 0.65],
    [4.9, -7.3, 0.8],
  ];
  for (let i = 0; i < 64; i++) {
    const x = rand() * 36 - 18,
      z = rand() * 34 - 17;
    if (
      clusters.every(([a, b]) => Math.hypot(x - a, z - b) > 2.8) &&
      Math.hypot(x, z) > 5
    )
      clusters.push([x, z, 0.52 + rand() * 0.65]);
  }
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
    batches.get(geo).push([dummy.matrix.clone(), new T.Color(color)]);
  }
  for (const [x, z, k] of clusters) {
    shadow(x, z, k * 2.1);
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
  }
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
    scene.add(m);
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
      gl_FragColor=vec4(.43,.95,1.,.23*fade*beam);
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
  const animals = sea.map((model, i) => {
    const mesh = model.clone();
    mesh.scale.setScalar(i === 0 ? 0.83 : 0.52 + rand() * 0.22);
    scene.add(mesh);
    const fins = [];
    mesh.traverse((o) => {
      if (o.userData.animated) fins.push(o);
    });
    return { mesh, fins, delta: new T.Vector3() };
  });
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
  function tap(ray) {
    const hit = ray.intersectObjects(
      animals.map((a) => a.mesh),
      true,
    )[0];
    if (!hit) return false;
    let m = hit.object;
    while (m.parent !== scene) m = m.parent;
    visitor = m;
    visitTime = clock.value;
    return true;
  }
  function reset() {
    eye.set(0, 2.68, 0);
    clock.value = 0;
    visitor = null;
  }
  function swim(cam, dt, input, yaw, pitch) {
    clock.value += dt;
    const t = clock.value;
    if (input) {
      eye.x = T.MathUtils.clamp(eye.x + input.x * dt * 3, -11, 11);
      eye.z = T.MathUtils.clamp(eye.z + input.z * dt * 3, -10, 10);
    }
    eye.y = 2.68 + 0.045 * sin(t * 1.9);
    cam.position.copy(eye);
    cam.rotation.set(pitch, yaw, 0, "YXZ");
    cam.updateMatrixWorld();
    cam.getWorldDirection(forward);
    animals.forEach(({ mesh, fins, delta }, i) => {
      const a = t * (i ? 0.43 : 0.27) + i * 2.4;
      if (!i)
        goal.set(
          4.1 * sin(a),
          1.68 + 0.28 * cos(t * 1.24),
          -4.9 + 1.4 * cos(a),
        );
      else
        goal.set(
          ((i % 4) - 1.5) * 3.9 + cos(a) * 2.35,
          1.53 + 0.49 * sin(a * 2.2),
          -4.1 + Math.floor(i / 4) * 4 + sin(a) * 2.25,
        );
      if (visitor === mesh && t - visitTime < 4) {
        goal.copy(eye).addScaledVector(forward, i ? 1.6 : 2.65);
        goal.y = T.MathUtils.clamp(goal.y, 1.5, 2.38);
      }
      if (t <= dt) mesh.position.copy(goal);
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
      fins.forEach((f, j) => {
        if (i) f.rotation.y = 0.46 * sin(t * 7 + i);
        else f.rotation.x = (j < 2 ? 1 : -1) * 0.51 * cos(t * 3 + (j % 2));
      });
    });
    for (let i = 0; i < 72; i++) {
      const p = (t * 0.24 + i * 0.618) % 1;
      const origin =
        i < 16 && visitor && t - visitTime < 4 ? visitor.position : null;
      const [x, z] = clusters[Math.floor(i / 8)];
      dummy.position.set(
        (origin?.x ?? x) + 0.28 * sin(t + i * 5),
        origin ? origin.y + p * 1.6 : 0.36 + p * 3.1,
        (origin?.z ?? z) + 0.2 * cos(t * 0.8 + i),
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
