import * as T from "../candy-tail-3d/vendor/three.module.min.js";
import { immerse } from "./submerged.js";

// One clump of tapered ribbons per patch, with only the tips in motion.
export function seaGrass(uniforms) {
  const pos = [],
    colors = [],
    indices = [];
  for (let blade = 0; blade < 21; blade++) {
    const a = blade * 2.4,
      c = Math.cos(a),
      s = Math.sin(a);
    const h = 0.19 + 0.18 * Math.sin(1.3 * blade) ** 2;
    const r = 0.19 * Math.sqrt(blade / 21);
    for (let row = 0; row <= 4; row++) {
      const t = row / 4,
        m = r + 0.13 * t * t;
      const w = 0.017 * (1 - t ** 3);
      const i = pos.length / 3;
      for (const side of [-1, 1]) {
        pos.push(m * c - side * w * s, t * h, m * s + side * w * c);
        colors.push(0.012 + 0.16 * t * t, 0.09 + 0.32 * t, 0.035 + 0.025 * t);
      }
      if (row) indices.push(i - 2, i - 1, i, i, i - 1, i + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.72,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "uniform float clock;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
   #include <begin_vertex>

   transformed.x+=position.y*position.y*(.32+.58*sin(1.8*clock+position.z*7.+instanceMatrix[0].x*4.));
  `,
      );
  };
  immerse(mat, uniforms, "grass");
  const mesh = new T.InstancedMesh(geo, mat, 64);
  mesh.frustumCulled = false;
  return mesh;
}

export function plankton(uniforms) {
  const geo = new T.BufferGeometry();
  const pos = [];
  for (let i = 0; i < 340; i++)
    pos.push(
      ((i * 0.754877666) % 1) * 16,
      ((i * 0.5698403) % 1) * 3.45,
      ((i * 0.41421356) % 1) * 16,
    );
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  const points = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float clock;uniform vec2 tide;varying float opacity;
  void main(){
   vec3 p=position;
   p.xz=mod(p.xz-tide+.12*sin(clock*.7+p.zx),16.)-8.;
   p.y+=.075*sin(clock+p.x);
   vec4 view=modelViewMatrix*vec4(p,1.);
   float d=length(view.xyz);
   opacity=.31*smoothstep(.32,1.,d)*(1.-smoothstep(2.,6.,d));
   gl_PointSize=clamp(5./max(1.,d),1.,3.);
   gl_Position=projectionMatrix*view;
  }`,
      fragmentShader: `varying float opacity;
  void main(){gl_FragColor=vec4(.85,1.,.96,opacity*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));}`,
    }),
  );
  points.frustumCulled = false;
  return points;
}
