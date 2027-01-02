import * as T from "../candy-tail-3d/vendor/three.module.min.js";
import { immerse } from "./submerged.js";

// Gameplay lengths in metres, including flukes. Juvenile sizes keep a whole
// whale readable within the clear-water radius. One indexed mesh per animal.
export const oceanLife = {
  orca: ["虎鲸", 6.6, 0x151e29],
  humpback: ["座头鲸", 10, 0x435566],
  bluewhale: ["蓝鲸", 16, 0x718c9b],
  pilot: ["短肢领航鲸", 5, 0x26313e],
  sperm: ["抹香鲸", 11, 0x56616b],
  hammer: ["路氏双髻鲨", 3.2, 0x807f74],
  tiger: ["虎鲨", 3.7, 0x777774],
  whitetip: ["远洋白鳍鲨", 2.7, 0x807970],
  moon: ["海月水母", 0.48, 0xc0e7fa],
};
const cache = new Map();
function shape(key) {
  const positions = [],
    colors = [],
    index = [];
  const [, length, tint] = oceanLife[key],
    dark = new T.Color(tint),
    white = new T.Color(0xe8eee9);
  const shark = key === "tiger" || key === "hammer" || key === "whitetip",
    orca = key === "orca",
    hump = key === "humpback",
    sperm = key === "sperm",
    pilot = key === "pilot";
  // Join elliptical cross sections swept along each anatomical axis.
  function rings(n, m, point) {
    const base = positions.length / 3;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j < m; j++) {
        const a = (2 * Math.PI * j) / m;
        const [x, y, z, c] = point(i / n, Math.sin(a), Math.cos(a));
        positions.push(x, y, z);
        colors.push(c.r, c.g, c.b);
        if (i < n) {
          const k = base + i * m + j,
            l = base + i * m + ((j + 1) % m);
          index.push(k, l, k + m, l, l + m, k + m);
        }
      }
  }
  function oval(x, y, z, w, h, d, color) {
    rings(6, 9, (u, s, c) => {
      const r = Math.sin(Math.PI * u);
      return [
        x - w * Math.cos(Math.PI * u),
        y + r * h * s,
        z + r * d * c,
        color,
      ];
    });
  }
  if (key === "moon") {
    rings(14, 32, (u, s, c) => {
      const a = u * 1.85,
        r = 0.5 * Math.sin(a);
      return [
        r * c,
        0.34 * Math.cos(a) + 0.012 * Math.cos(16 * Math.atan2(s, c)) * u ** 5,
        r * s,
        dark,
      ];
    });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      rings(16, 6, (u, s, c) => {
        const t = u * 2 * Math.PI;
        return [
          0.15 * Math.cos(a) + 0.089 * Math.cos(t) + 0.017 * c,
          0.28 + 0.017 * s,
          0.15 * Math.sin(a) + 0.089 * Math.sin(t),
          new T.Color(0xd492d4),
        ];
      });
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      rings(10, 5, (u, s, c) => {
        const r = i % 4 ? 0.44 : 0.13,
          w = (i % 4 ? 0.009 : 0.052) * (1 - 0.92 * u);
        return [
          r * Math.cos(a) + w * c + 0.04 * Math.sin(a + 7 * u),
          -0.06 - u * (i % 4 ? 0.45 : 0.86),
          r * Math.sin(a) + w * s,
          dark,
        ];
      });
    }
  } else {
    const width = shark ? 0.064 : pilot ? 0.109 : orca ? 0.1 : 0.087;
    const profile = sperm
      ? [0, 0.18, 0.39, 0.58, 0.73, 0.87, 0.97, 1, 1, 0.99, 0.98, 0.91, 0.01]
      : shark
        ? [
            0, 0.18, 0.21, 0.37, 0.55, 0.74, 0.93, 1, 0.96, 0.8, 0.59, 0.35,
            0.01,
          ]
        : [
            0,
            0.17,
            0.31,
            0.47,
            0.65,
            0.81,
            0.94,
            1,
            1,
            0.92,
            0.76,
            pilot ? 0.71 : 0.49,
            0.01,
          ];
    function radius(x) {
      const t = (x + 0.5) * 12,
        i = Math.min(11, Math.floor(t));
      return width * T.MathUtils.lerp(profile[i], profile[i + 1], t - i);
    }
    rings(52, 36, (u, s, c) => {
      const x = u - 0.5,
        r = radius(x);
      let color = dark.clone();
      const pale = orca
        ? s < -0.56 + 0.32 * Math.sin(17 * x) * (x < 0 ? 1 : 0)
        : s < -0.32;
      if (pale)
        color.lerp(
          white,
          orca ? 1 : pilot || sperm ? 0.13 : shark ? 0.83 : 0.58,
        );
      if (orca && ((x - 0.307) / 0.063) ** 2 + ((s - 0.28) / 0.26) ** 2 < 1)
        color.copy(white);
      if (
        orca &&
        x < -0.034 &&
        x > -0.128 &&
        s > 0.48 + 6 * (x + 0.082) ** 2 * 20
      )
        color.lerp(white, 0.34);
      if (key === "bluewhale")
        color.multiplyScalar(
          1 + 0.16 * Math.sin(86 * x + 5 * c) * Math.sin(17 * s + 73 * x),
        );
      if ((hump || key === "bluewhale") && x > 0.08 && s < -0.32)
        color.multiplyScalar(0.87 + 0.13 * Math.cos(46 * c));
      if (x > (sperm ? 0.17 : 0.326) && Math.abs(s + 0.18) < 0.07)
        color.multiplyScalar(0.16);
      return [x, r * s * (shark ? 1.23 : 1), r * c, color];
    });
    const black = new T.Color(0x080e15);
    for (const side of [-1, 1]) {
      const eye = sperm ? 0.18 : 0.328;
      if (key === "hammer")
        oval(0.414, 0, side * 0.086, 0.045, 0.019, 0.108, dark);
      oval(
        key === "hammer" ? 0.42 : eye,
        -0.009,
        side * (key === "hammer" ? 0.188 : radius(eye)),
        0.012,
        0.009,
        0.008,
        black,
      );
      // Swept pectorals and horizontal flukes; sharks have a vertical caudal fin.
      rings(20, 10, (u, s, c) => {
        const r = Math.sqrt(1 - u * u),
          span = hump ? 0.287 : shark ? 0.176 : 0.14;
        return [
          0.18 -
            u * (hump ? 0.232 : 0.146) +
            (0.043 + (hump ? 0.004 * Math.sin(38 * u) : 0)) * r * c,
          -0.041 - 0.067 * u + 0.013 * r * s,
          side * (0.05 + span * u),
          (hump && u > 0.16) || (key === "whitetip" && u > 0.8) ? white : dark,
        ];
      });
      rings(16, 10, (u, s, c) => {
        const chord = 0.056 * Math.sqrt(1 - u),
          x = -0.415 - 0.085 * u * u + chord * c;
        return shark
          ? [
              x,
              0.15 * u * side * (side > 0 ? 1 : 0.55),
              s * 0.012 * (1 - u),
              dark,
            ]
          : [
              x,
              0.012 * s * (1 - u) + 0.016 * u * u,
              side * u * (hump ? 0.19 : 0.15),
              dark,
            ];
      });
      if (hump)
        for (let j = 0; j < 7; j++) {
          const x = 0.29 + j * 0.026;
          oval(
            x,
            0.67 * radius(x),
            side * 0.74 * radius(x),
            0.009,
            0.008,
            0.008,
            dark,
          );
        }
    }
    rings(16, 10, (u, s, c) => {
      const r = Math.sqrt(1 - u) * (1 - 0.6 * u);
      return [
        (orca || shark ? 0.035 : -0.115) -
          u * (pilot ? 0.13 : 0.072) +
          0.077 * r * c,
        (orca || shark ? 0.05 : 0.028) +
          u * (orca ? 0.222 : shark ? 0.141 : pilot ? 0.128 : 0.076),
        0.016 * r * s,
        key === "whitetip" && u > 0.83 ? white : dark,
      ];
    });
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
export function addPelagic(group, key, phase, size, uniforms) {
  if (!cache.has(key)) cache.set(key, shape(key));
  const [name, length] = oceanLife[key],
    jelly = key === "moon",
    shark = key === "tiger" || key === "hammer" || key === "whitetip";
  group.name = name;
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.48,
    transparent: jelly,
    depthWrite: !jelly,
    opacity: jelly ? 0.11 : 1,
  });
  mat.customProgramCacheKey = () =>
    jelly ? "bell" : shark ? "caudal" : "flukes";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.beat = phase;
    // Let the background show through the bell. Grazing light, the four
    // horseshoe-shaped organs and narrow oral arms catch more light.
    if (jelly && uniforms)
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float rim=1.-abs(dot(normalize(vViewPosition),normal));
      float organ=smoothstep(.02,.3,vColor.r-vColor.g);
      float arms=smoothstep(.04,.12,modelCenterY-submergedPoint.y);
      diffuseColor.a=clamp(.075+.35*rim*rim+.18*lit*caustic+.28*organ+.09*arms,.08,.66);
      diffuseColor.a*=1.-smoothstep(8.,14.,viewPath);
      #include <opaque_fragment>`,
      );

    if (jelly && uniforms) {
      shader.fragmentShader =
        "varying float modelCenterY;\n" + shader.fragmentShader;
      shader.vertexShader =
        "varying float modelCenterY;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "modelCenterY=modelMatrix[3].y;\n#include <project_vertex>",
        );
    }
    shader.vertexShader =
      "uniform float beat;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
   #include <begin_vertex>
   ${
     jelly
       ? `float pulse=sin(beat*3.2);
    transformed.xz*=1.+.12*pulse;
    transformed.y*=1.-.14*pulse;
    transformed.x+=.12*sin(beat*2.+position.y*4.)*smoothstep(.1,.86,-position.y);`
       : `float swing=smoothstep(.02,.55,-position.x);
    transformed.${shark ? "z" : "y"}+=swing*.085*sin(beat*${shark ? "3.9" : "1.95"}+5.*position.x);
    transformed.y+=.017*sin(beat*1.5)*smoothstep(.09,.24,abs(position.z));`
   }
   `,
      );
  };
  if (uniforms) immerse(mat, uniforms, "animal");
  const body = new T.Mesh(cache.get(key), mat);
  body.scale.setScalar(length * size);
  group.add(body);
}
