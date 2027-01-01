import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// Periodic value noise. Use a separate seed so scenery never moves when
// the texture resolution changes. No external maps or per-frame noise.
const table = new Float32Array(256 * 256);
let seed = 8191;
for (let i = 0; i < table.length; i++) {
  seed = (seed * 16807) % 2147483647;
  table[i] = seed / 2147483647 - 0.5;
}
function noise(x, y, n) {
  const i = Math.floor(x * n),
    j = Math.floor(y * n);
  const u = x * n - i,
    v = y * n - j;
  const a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  const read = (ix, iy) =>
    table[(((ix + n) % n) & 255) + 256 * (((iy + n) % n) & 255)];
  return (
    (1 - b) * ((1 - a) * read(i, j) + a * read(i + 1, j)) +
    b * ((1 - a) * read(i, j + 1) + a * read(i + 1, j + 1))
  );
}
function tile(size, pixel) {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const [r, g, b] = pixel(
        x / size,
        y / size,
        table[(i * 127 + x * 17 + y) & 65535],
      );
      data.set([r, g, b, 255], i * 4);
    }
  const map = new T.DataTexture(new Uint8Array(data.buffer), size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
export function asphalt() {
  const map = tile(512, (x, y, grain) => {
    const lane = Math.abs(y - 0.5);
    const dust = noise(x, y, 9) * 17 + noise(x, y, 64) * 26 + grain * 74;
    const wear =
      24 * Math.exp(-(((lane - 0.213 + noise(x, y, 4) * 0.012) / 0.049) ** 2));
    const v = 220 + dust - wear;
    return [v, v, v];
  });
  return new T.MeshStandardMaterial({
    vertexColors: true,
    map,
    bumpMap: map,
    bumpScale: 0.32,
    roughness: 0.87,
  });
}
export function sand() {
  const map = tile(512, (x, y, grain) => {
    const wet =
      1 -
      T.MathUtils.smoothstep(
        y + 0.034 * noise(x, y, 5) + 0.012 * noise(x, y, 19),
        0.09,
        0.24,
      );
    const lines = Math.sin(
      2 * Math.PI * (22 * y + noise(x, y, 5) * 0.74 + noise(x, y, 11) * 0.1),
    );
    const value =
      grain * 37 + noise(x, y, 64) * 19 + noise(x, y, 8) * 14 + lines * 4;
    return [
      243 + value - 66 * wet,
      211 + value - 63 * wet,
      155 + value - 40 * wet,
    ];
  });
  map.wrapT = T.ClampToEdgeWrapping;
  map.repeat.x = 12;
  const sheen = tile(128, (x, y) => {
    const roughness = T.MathUtils.smoothstep(
      y + 0.035 * noise(x, y, 5),
      0.07,
      0.23,
    );
    return [255, 52 + 198 * roughness, 255];
  });
  sheen.wrapT = T.ClampToEdgeWrapping;
  sheen.repeat.x = 12;
  sheen.colorSpace = T.NoColorSpace;
  return new T.MeshStandardMaterial({
    map,
    roughnessMap: sheen,
    bumpMap: map,
    bumpScale: 0.24,
  });
}
export function timber() {
  return tile(256, (u, v, grain) => {
    const line = u * 39 + noise(u, v, 4) * 1.2 + noise(u, v, 9) * 0.3;
    const c =
      230 +
      16 * Math.sin(line * Math.PI * 2) +
      grain * 13 +
      noise(u, v, 8) * 16;
    return [c + 4, c, c - 6];
  });
}
export function sky(scene, sunlight) {
  const cloud = tile(256, (x, y) => {
    const v =
      161 +
      noise(x, y, 5) * 154 +
      noise(x, y, 10) * 80 +
      noise(x, y, 20) * 42 +
      noise(x, y, 40) * 24 +
      noise(x, y, 80) * 13;
    return [v, v, v];
  });
  cloud.colorSpace = T.NoColorSpace;
  const dome = new T.Mesh(
    new T.SphereGeometry(175, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { sunlight: { value: sunlight }, cloud: { value: cloud } },
      vertexShader: `
      varying vec3 direction;
      void main(){
        direction=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
      fragmentShader: `
      uniform vec3 sunlight;
      uniform sampler2D cloud;
      varying vec3 direction;
      void main(){
        vec3 ray=normalize(direction);
        float h=max(0.,ray.y);
        float mu=max(0.,dot(ray,sunlight));
        vec3 haze=vec3(.68,.885,.96);
        vec3 blue=mix(haze,vec3(.055,.39,.83),1.-exp(-h*4.5));
        vec2 p=.16*ray.xz/(h+.042);
        float mist=texture2D(cloud,p).r;
        float body=smoothstep(.59,.84,mist)*smoothstep(.015,.16,h);
        blue=mix(blue,mix(vec3(.76,.84,.91),vec3(1.,.996,.945),smoothstep(.63,.9,mist)),body);
        blue+=vec3(1.,.84,.56)*(.26*pow(mu,12.)+.42*pow(mu,150.)+smoothstep(.9995,.9999,mu));
        gl_FragColor=vec4(blue,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = 999;
  scene.add(dome);
}

// Bake a single resort reflection probe. Only glossy finishes sample it.
// This keeps the six extra views out of the animation loop.
export function reflections(renderer, scene, finishes, beach, exclude) {
  if (!renderer.extensions.has("EXT_color_buffer_float")) return;
  const cube = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType });
  const probe = new T.CubeCamera(0.15, 140, cube);
  probe.position.set(-4.5, 2.6, 4.6);
  const visible = exclude.map((o) => o.visible);
  const generator = new T.PMREMGenerator(renderer);
  try {
    exclude.forEach((o) => (o.visible = false));
    probe.update(renderer, scene);
    const env = generator.fromCubemap(cube.texture).texture;
    for (const [key, strength] of Object.entries({
      brass: 1.05,
      paint: 0.74,
      glass: 1.12,
      plastic: 0.32,
    })) {
      const m = finishes.get(key);
      if (!m) continue;
      m.envMap = env;
      m.envMapIntensity = strength;
      m.needsUpdate = true;
    }
    beach.envMap = env;
    beach.envMapIntensity = 0.22;
    beach.needsUpdate = true;
  } finally {
    exclude.forEach((o, i) => (o.visible = visible[i]));
    generator.dispose();
    cube.dispose();
  }
}

// Project moving silhouettes from the sun onto the ground. The much larger
// static shadow atlas stays cached. Only layer 2 is drawn into this small mask.
export function movingShadows(renderer, scene, sunlight, actors, receivers) {
  const target = new T.WebGLRenderTarget(384, 384, { depthBuffer: false });
  const camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 60);
  camera.layers.set(2);
  for (const root of actors)
    root.traverse((m) => {
      if (m.isMesh && !m.material.transparent) m.layers.enable(2);
    });
  const solid = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    depthTest: false,
    depthWrite: false,
    fog: false,
  });
  const matrix = new T.Matrix4();
  const amount = { value: 0 };
  for (const m of receivers) {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.sunProjection = { value: matrix };
      shader.uniforms.movingMask = { value: target.texture };
      shader.uniforms.movingStrength = amount;
      shader.vertexShader =
        "uniform mat4 sunProjection; varying vec2 sunUV;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
        #include <project_vertex>
        sunUV=(sunProjection*modelMatrix*vec4(transformed,1.)).xy*.5+.5;
     `,
        );
      shader.fragmentShader =
        "uniform sampler2D movingMask; uniform float movingStrength; varying vec2 sunUV;\n" +
        shader.fragmentShader.replace(
          "#include <lights_fragment_end>",
          `
        #include <lights_fragment_end>
        vec2 border=abs(sunUV-.5);
        float strength=movingStrength*(1.-smoothstep(.37,.49,max(border.x,border.y)));
        vec2 px=vec2(.68/384.,0.);
        float shadow=.25*(texture2D(movingMask,sunUV+px).r+texture2D(movingMask,sunUV-px).r+
                           texture2D(movingMask,sunUV+px.yx).r+texture2D(movingMask,sunUV-px.yx).r);
        reflectedLight.directDiffuse*=1.-strength*shadow;
        reflectedLight.directSpecular*=1.-strength*shadow;
     `,
        );
    };
    m.needsUpdate = true;
  }
  const center = new T.Vector3();
  return (p, enabled) => {
    amount.value = enabled ? 0.79 : 0;
    if (!enabled) return;
    center.set(p.x, 0, p.z);
    camera.position.copy(center).addScaledVector(sunlight, 30);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const old = renderer.getRenderTarget();
    scene.overrideMaterial = solid;
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(old);
    scene.overrideMaterial = null;
  };
}
