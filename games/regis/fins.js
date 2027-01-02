import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// A travelling wave runs along the dorsal fin. Two smaller fans just
// behind the gill covers provide steering. Roots follow the scanned spine.
export function addSeahorseFins(body, phase) {
  const positions = [],
    uv = [],
    index = [],
    kind = [];
  for (const side of [0, -1, 1]) {
    const start = positions.length / 3;
    for (let i = 0; i <= 20; i++)
      for (let j = 0; j <= 5; j++) {
        const u = i / 20,
          v = j / 5;
        const width = v * (0.34 + 0.66 * Math.sin(Math.PI * u) ** 0.72);
        if (!side)
          positions.push(
            -0.104 - 0.034 * u - 0.132 * width,
            0.002 + 0.187 * u + 0.012 * width,
            0.055,
          );
        else
          positions.push(
            -0.093 - 0.041 * u - 0.067 * width,
            0.253 + 0.065 * u - 0.032 * width,
            0.038 + side * (0.048 + 0.092 * width),
          );
        uv.push(u, v);
        kind.push(side);
        const a = start + 6 * i + j;
        if (i && j) index.push(a - 7, a - 1, a, a - 7, a, a - 6);
      }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("sideId", new T.Float32BufferAttribute(kind, 1));
  geo.setIndex(index);
  const mat = new T.ShaderMaterial({
    uniforms: { phase },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      uniform float phase; attribute float sideId; varying vec2 st; varying float wave;
      void main(){
        vec3 p=position; st=uv;
        float fan=sin(3.14159*uv.x)*uv.y;
        // Accelerate the fin wave on the ascent.
        float beat=phase*49.+6.*sin(phase*1.73)-uv.x*9.+sideId;
        float flap=sin(beat);
        wave=flap;
        if(sideId==0.)p.z+=.051*flap*fan;
        else {p.y+=.043*flap*fan;p.x+=.025*cos(beat)*fan;}
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec2 st; varying float wave;
      void main(){
        float ray=pow(.5+.5*cos(st.x*62.83185),5.);
        float edge=smoothstep(.85,1.,st.y);
        vec3 col=mix(vec3(.75,.33,.045),vec3(1.,.90,.47),st.y);
        gl_FragColor=vec4(col*(.91+.09*wave),.34+.35*ray+.22*edge);
        #include <colorspace_fragment>
      }`,
  });
  const fins = new T.Mesh(geo, mat);
  body.add(fins);
}
