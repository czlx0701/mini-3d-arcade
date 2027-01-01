export function buildCoast({
  sunlight,
  T,
  scene,
  group,
  put,
  nav,
  box,
  mesh,
  ball,
  cyl,
  ring,
  tube,
  land,
  pi,
  cos,
  sin,
  white,
  red,
  gold,
  teal,
  ink,
  wood,
  pink,
  road,
  steam,
}) {
  // A single looping cell texture supplies refracted sunlight to pool and sea.
  // Sampled twice in counter-motion so the caustics keep changing shape.
  const surfClock = { value: 0 };
  function causticTile() {
    const size = 256,
      cells = 11,
      bytes = new Uint8Array(size * size * 4);
    const hash = (i, j) => {
      let q =
        sin(((i + cells) % cells) * 157.1 + ((j + cells) % cells) * 71.88) *
        45812;
      return q - Math.floor(q);
    };
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        let a = (x * cells) / size,
          b = (y * cells) / size,
          first = 9,
          next = 9;
        for (let u = -1; u <= 1; u++)
          for (let v = -1; v <= 1; v++) {
            let i = Math.floor(a) + u,
              j = Math.floor(b) + v;
            let d =
              (i + 0.15 + 0.7 * hash(i, j) - a) ** 2 +
              (j + 0.15 + 0.7 * hash(j, i + 4) - b) ** 2;
            if (d < first) {
              next = first;
              first = d;
            } else if (d < next) next = d;
          }
        let k = (y * size + x) * 4;
        bytes[k] = 255 * Math.exp(-11 * (Math.sqrt(next) - Math.sqrt(first)));
        bytes[k + 1] = 255 * Math.min(1, Math.sqrt(first));
        bytes[k + 2] =
          255 *
          (0.5 +
            0.25 * cos((2 * pi * (x + 2 * y)) / size) +
            0.25 * sin((2 * pi * (3 * x - y)) / size));
        bytes[k + 3] = 255;
      }
    const t = new T.DataTexture(bytes, size, size);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.minFilter = T.LinearMipMapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }
  const refracted = causticTile();
  function lagoon(pool) {
    let m = new T.ShaderMaterial({
      uniforms: {
        sunlight: { value: sunlight },
        clock: surfClock,
        tiles: { value: refracted },
      },
      defines: pool ? { POOL: 1 } : {},
      vertexShader: `
 varying vec3 world;
 void main(){
   world=(modelMatrix*vec4(position,1.)).xyz;
   #ifndef POOL
    world.y-=.263*smoothstep(24.46,25.12,-world.z);
   #endif
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
      fragmentShader: `
 varying vec3 world;
 uniform vec3 sunlight;
 uniform float clock;
 uniform sampler2D tiles;
 void main(){
   float t=clock;
   vec2 p=world.xz;
   float d=length(world-cameraPosition);
   vec2 drift=vec2(sin(.65*p.y+.47*t)+cos(.41*p.x+.23*t),sin(.49*p.x+.41*t)+cos(.72*p.y-.18*t));
   vec2 uv=p*vec2(.077,.105)+drift*.024;
   vec2 wobble=.012*vec2(sin(p.y*2.7+t)+cos(p.x*1.6-t*.6),sin(p.x*2.3+t*.65)+sin(p.y*3.2-t));
   vec3 a=texture2D(tiles,uv+wobble+vec2(.012,-.006)*t).rgb;
   vec3 b=texture2D(tiles,uv.yx-wobble+vec2(.01,.003)*t).rgb;
   float light=pow(min(1.,.68*(a.r+b.r)),1.8);
   vec3 col;
   #ifdef POOL
   vec2 edge=vec2(6.5,4.)-abs(p-vec2(13.,-5.));
   float rim=min(edge.x,edge.y);
   vec2 grout=abs(fract(p*3.+wobble*3.)-.5);
   float grid=smoothstep(.451,.5,max(grout.x,grout.y));
   col=mix(vec3(.027,.79,.86),vec3(.006,.39,.72),smoothstep(.05,2.7,rim)*.8);
   col*=.69+.31*smoothstep(.0,.29,rim);
   col+=.046*grid+.038*a.b;
   col+=.14*exp(-65.*abs(rim-.17-.03*b.b));
   #else
   float coast=-p.y-24.09+.23*sin(p.x*1.3)+.19*sin(.63*p.x+1.4*t)+.138*cos(2.7*p.x-.7*t)+.22*sin(t);
   if(coast<0.)discard;
   col=mix(vec3(.046,.79,.69),vec3(.004,.39,.6),smoothstep(.15,9.,coast));
   col=mix(col,vec3(.009,.16,.39),smoothstep(8.,28.,coast));
   col=mix(col,vec3(.59,.98,.88),1.-smoothstep(.1,1.68,coast));
   float foam=1.-smoothstep(.05,.23,coast-.21*b.g);
   float breaker=abs(coast-1.83-.4*sin(t+p.x*.5)-.54*a.g);
   foam+=.88*(1.-smoothstep(.015,.18,breaker))*(.18+.8*a.b);
   col=mix(col,vec3(.95,1.,1.),clamp(foam,0.,1.));
   light*=1.-smoothstep(3.,11.,coast);
   #endif
   float sparkle=texture2D(tiles,p*vec2(.049,.51)+wobble+drift*.067+vec2(.029,.043)*t).g;
   col+=light*vec3(.26,.31,.32)+.018*(a.g+b.g);
   vec2 slope=drift*.035+(a.gb-b.bg)*.19+wobble*4.;
   slope*=1.-.83*smoothstep(9.,52.,d);
   vec3 normal=normalize(vec3(slope.x,1.,slope.y));
   vec3 eye=normalize(cameraPosition-world);
   float alignment=max(dot(reflect(-sunlight,normal),eye),0.);
   float glint=pow(alignment,18.);
   col+=vec3(1.,.87,.59)*(.16*glint+1.4*pow(alignment,150.));
   col+=vec3(1.,.94,.81)*(.075+glint)*smoothstep(.53,.84,sparkle+.11*a.b);
   float fresnel=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
   vec3 sky=mix(vec3(.68,.885,.96),vec3(.055,.39,.83),1.-exp(-max(0.,reflect(-eye,normal).y)*4.5));
   col=mix(col,sky,.41*fresnel);
   col=mix(col,vec3(.545,.91,1.),1.-exp(-.00027*d*d));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`,
    });
    const geo = pool
      ? new T.PlaneGeometry(13, 8)
      : new T.PlaneGeometry(400, 176, 1, 256);
    const o = put(
      scene,
      new T.Mesh(geo, m),
      pool ? 13 : 0,
      pool ? 0.048 : -0.023,
      pool ? -5 : -111,
    );
    o.rotation.x = -pi / 2;
  }
  lagoon(false);
  lagoon(true);
  // Scalloped two-tone canvas, turned brass caps and teak reclining chairs.
  function canopyGore() {
    const points = [],
      indexes = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6,
        theta = (t * pi) / 5;
      for (let j = 0; j <= 6; j++) {
        const f = Math.min(1, j / 5),
          r = (0.02 + 1.65 * f) * (1 - 0.033 * sin(pi * t));
        points.push(
          r * sin(theta),
          0.69 * (1 - f * f * 0.62 - 0.38 * f) +
            0.05 * sin(pi * t) * f -
            (j === 6 ? 0.105 + 0.126 * sin(pi * t) : 0),
          r * cos(theta),
        );
        let k = i * 7 + j;
        if (i && j) indexes.push(k - 8, k - 1, k, k - 8, k, k - 7);
      }
    }
    const g = new T.BufferGeometry();
    g.setIndex(indexes);
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.computeVertexNormals();
    return g;
  }
  const gore = canopyGore();
  const loungers = [],
    parasols = [];
  function umbrella(x, z, c) {
    nav.block(x, z + 0.49, 2.63, 2.87);
    const p = group(land, x, 0, z);
    const canopy = group(scene, x, 0, z);
    cyl(canopy, wood, 0, 1.31, 0, 0.058, 2.69);
    cyl(canopy, 0xc08745, 0, 0.178, 0, 0.236, 0.34, 0.17);
    parasols.push(canopy);
    for (let i = 0; i < 10; i++) {
      const s = mesh(canopy, gore, i % 2 ? 0xfff8dd : c, 0, 2.21, 0);
      s.rotation.y = (i * pi) / 5;
      s.material.side = T.DoubleSide;
    }
    ball(canopy, 0xc6873c, 0, 2.92, 0, 0.101, 0.138, 0.101);
    for (let side of [-1, 1]) {
      const bed = group(p, side * 0.789, 0, 0.784);
      // Picking volumes stay independent of the instanced chair meshes.
      const chair = new T.Mesh(new T.BoxGeometry(1.16, 0.88, 2.32));
      chair.position.set(x + bed.position.x, 0.51, z + bed.position.z);
      chair.userData.side = side;
      chair.updateMatrixWorld();
      loungers.push(chair);
      for (const j of [-1, 1]) {
        box(bed, 0xa16038, j * 0.44, 0.275, 0, 0.069, 0.129, 2.22);
        for (let t of [-1, 1])
          box(
            bed,
            0x834a29,
            j * 0.44,
            0.122,
            t * 0.85,
            0.083,
            0.31,
            0.1,
          ).rotation.x = t * 0.19;
      }
      const back = group(bed, 0, 0.34, -0.153);
      back.rotation.x = 0.551;
      for (const [part, len, s] of [
        [back, 1, -1],
        [bed, 1.255, 1],
      ]) {
        const y = s > 0 ? 0.368 : 0.028,
          q = s > 0 ? 0.475 : -0.5;
        box(part, 0xe9d4ac, 0, y, q, 0.978, 0.117, len);
        box(part, 0xfff8e7, 0, y + 0.074, q, 0.946, 0.058, len);
        for (const i of [-1, 0, 1])
          box(part, c, i * 0.272, y + 0.11, q, 0.139, 0.018, len);
      }
      cyl(back, 0xfff8e7, 0, 0.219, -0.772, 0.125, 0.762).rotation.z = pi / 2;
      for (const j of [-1, 1])
        cyl(back, c, j * 0.289, 0.219, -0.772, 0.128, 0.045).rotation.z =
          pi / 2;
    }
  }
  for (let x of [-26, -14, -5, 5, 14, 26])
    umbrella(x, -19, x % 2 ? 0xfa6458 : 0x009d9e);
  umbrella(16, -11.8, 0xee6894);
  // Starfish and cowrie shells on the strand.
  for (let i = 0; i < 52; i++) {
    const x = 37 * sin(i * 11.615),
      z = -21.35 - 1.89 * cos(i * 5.86);
    if (i % 3) {
      ball(
        land,
        i % 2 ? 0xfff2d3 : 0xefaf9a,
        x,
        -0.012,
        z,
        0.118,
        0.073,
        0.079,
      ).rotation.y = i;
    } else
      for (let j = 0; j < 5; j++) {
        const r = j * pi * 0.4 + i;
        ball(
          land,
          0xfc8051,
          x + 0.111 * sin(r),
          0.002,
          z + 0.111 * cos(r),
          0.061,
          0.042,
          0.168,
        ).rotation.y = r;
        ball(
          land,
          0xffdf94,
          x + 0.087 * sin(r),
          0.04,
          z + 0.087 * cos(r),
          0.02,
        );
      }
  }
  // Porcelain coping around a sapphire mosaic border.
  road(13, -5, 14, 9, 0x95cfdf, 0.028);
  for (let s of [-1, 1]) {
    for (let i = 0; i < 28; i++) {
      box(
        land,
        0xfff3d5,
        6.25 + i * 0.5,
        0.046,
        -5 + s * 4.28,
        0.486,
        0.095,
        0.436,
      );
      box(
        land,
        i % 2 ? 0x1badb9 : 0x107aa0,
        6.25 + i * 0.5,
        0.046,
        -5 + s * 4.04,
        0.486,
        0.078,
        0.071,
      );
    }
    for (let i = 0; i < 16; i++) {
      box(
        land,
        0xfff3d5,
        13 + s * 6.78,
        0.046,
        -8.75 + i * 0.5,
        0.436,
        0.095,
        0.486,
      );
      box(
        land,
        i % 2 ? 0x1badb9 : 0x107aa0,
        13 + s * 6.54,
        0.046,
        -8.75 + i * 0.5,
        0.071,
        0.078,
        0.486,
      );
    }
  }
  const slide = group();
  for (const x of [13, 17]) nav.block(x, -3, 1.43, 1.43);
  nav.block(12, -8.7, 1.65, 3.1);
  nav.block(11, -5.73, 2.4, 2.91);
  for (let s of [-1, 1]) {
    const a = 12 + s * 0.743;
    tube(
      slide,
      white,
      [
        [a, 0.18, -10.91],
        [a, 1.24, -10.87],
        [a, 4.32, -8.14],
        [a, 3.85, -7.53],
        [a, 3.38, -7.45],
      ],
      0.074,
    );
    tube(
      slide,
      0x039eac,
      [
        [a, 0.076, -10.88],
        [a, 3.34, -8.01],
      ],
      0.096,
    );
    cyl(slide, teal, a, 1.71, -8, 0.124, 3.42);
    cyl(slide, 0x107da0, a, 0.23, -8, 0.205, 0.45);
    for (let j = 0; j < 3; j++)
      cyl(slide, white, a, 0.938 + j * 0.96, -10.63 + j * 0.838, 0.049, 1.14);
  }
  for (let i = 0; i < 10; i++) {
    box(
      slide,
      0x078a96,
      12,
      0.151 + i * 0.349,
      -10.843 + i * 0.306,
      1.48,
      0.167,
      0.36,
    );
    box(
      slide,
      0x55d3cd,
      12,
      0.243 + i * 0.349,
      -10.843 + i * 0.306,
      1.45,
      0.026,
      0.341,
    );
  }
  function flume() {
    const line = new T.CatmullRomCurve3(
      [
        [12, 3.317, -8.15],
        [12, 3.102, -7],
        [11, 0.79, -5],
        [10, 0.465, -4],
        [9.77, 0.425, -3.71],
      ].map((v) => new T.Vector3(...v)),
    );
    const pts = [],
      idx = [],
      rails = [[], []],
      seams = [[], []];
    for (let i = 0; i <= 40; i++) {
      const v = line.getPointAt(i / 40),
        dir = line.getTangentAt(i / 40);
      const width = new T.Vector3(dir.z, 0, -dir.x).normalize();
      for (let j = 0; j <= 20; j++) {
        let theta = (j / 20 - 0.5) * pi;
        let q = v.clone().addScaledVector(width, 0.706 * sin(theta));
        q.y += 0.51 * (1 - cos(theta));
        if (j === 0 || j === 20) rails[j === 0 ? 0 : 1].push(q.toArray());
        if (j === 4 || j === 16) seams[j === 4 ? 0 : 1].push(q.toArray());
        pts.push(...q.toArray());
        const k = i * 21 + j;
        if (i && j) idx.push(k - 22, k - 1, k, k - 22, k, k - 21);
      }
    }
    const g = new T.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    g.computeVertexNormals();
    const m = mesh(slide, g, 0xff8130, 0, 0, 0);
    m.material.side = T.DoubleSide;
    m.material.roughness = 0.31;
    for (const rail of rails) tube(slide, 0xffc238, rail, 0.102);
    for (const seam of seams) tube(slide, 0xffdb74, seam, 0.025);
  }
  flume();
  function swimRing(color) {
    const g = group();
    ring(g, color, 0, 0, 0, 0.606, 0.158);
    const seg = new T.TorusGeometry(0.606, 0.161, 12, 6, 0.348);
    for (let i = 0; i < 6; i++) {
      const stripe = mesh(g, seg, 0xfffcf2, 0, 0, 0);
      stripe.rotation.set(pi / 2, 0, (i * pi) / 3);
    }
    g.traverse((o) => (o.castShadow = false));
    return g;
  }
  const float = swimRing(gold),
    lifeBelt = [swimRing(0xff5b85), swimRing(0xffbc1b)];
  steam.forEach((m) => (m.castShadow = false));
  const sea = [],
    fins = [];
  for (let i = 0; i < 12; i++) {
    const p = group(),
      t = i === 0,
      c = t
        ? 0x4eca95
        : i % 3 === 1
          ? 0x2896f3
          : i % 3 === 2
            ? 0xffaf31
            : 0xff673c;
    if (t) {
      ball(p, 0x147862, -0.078, 0.068, 0, 0.8, 0.424, 0.618);
      ball(p, 0xf3d890, -0.079, -0.07, 0, 0.8, 0.209, 0.629);
      ball(p, 0x58b761, -0.078, 0.404, 0, 0.35, 0.131, 0.272);
      ball(p, c, 0.754, 0.165, 0, 0.373, 0.356, 0.359);
      ball(p, 0xffefb3, 0.821, 0.025, 0, 0.331, 0.191, 0.307);
      for (let s of [-1, 1]) {
        for (let j = 0; j < 3; j++)
          ball(
            p,
            0x60b36f,
            -0.077 + (j - 1) * 0.371,
            0.314 - (j === 1 ? 0 : 0.079),
            s * 0.293,
            0.182,
            0.117,
            0.149,
          );
        for (let x of [-0.476, 0.366]) {
          const f = group(p, x, 0.044, s * 0.451);
          f.userData.animated = true;
          ball(f, c, -0.087, 0, s * 0.24, 0.203, 0.092, 0.374).rotation.y =
            -s * 0.463;
          fins.push([f, s, x]);
        }
      }
    } else {
      ball(p, c, 0, 0, 0, 0.593, 0.362, 0.299);
      ball(p, 0xfff4cd, 0.026, -0.092, 0, 0.469, 0.285, 0.267);
      ball(
        p,
        i % 3 === 1 ? gold : c,
        -0.108,
        0.307,
        0,
        0.19,
        0.174,
        0.063,
      ).rotation.z = 0.47;
      const tail = group(p, -0.474, 0, 0);
      tail.userData.animated = true;
      fins.push([tail, 0, i]);
      for (let s of [-1, 1]) {
        ball(
          tail,
          i % 3 === 1 ? gold : c,
          -0.192,
          0.119 * s,
          0,
          0.222,
          0.119,
          0.091,
        ).rotation.z = -s * 0.622;
        ball(p, c, -0.111, 0.018, 0.261 * s, 0.18, 0.093, 0.065).rotation.z =
          0.323;
      }
      if (i % 3 !== 1)
        for (let j of [-0.267, 0.098]) {
          const k = Math.sqrt(1 - (j / 0.593) ** 2);
          ball(p, white, j, 0, 0, 0.11, 0.371 * k, 0.312 * k);
        }
    }
    for (let s of [-1, 1]) {
      const a = t ? 0.918 : 0.326,
        b = t ? 0.258 : 0.127,
        d = s * (t ? 0.302 : 0.224);
      ball(p, white, a, b, d, 0.086, 0.101, 0.066);
      ball(p, ink, a + 0.024, b, d + s * 0.042, 0.068, 0.083, 0.051);
      ball(p, white, a + 0.046, b + 0.036, d + s * 0.083, 0.021);
    }
    p.traverse((m) => (m.castShadow = false));
    sea.push(p);
  }
  function animateWater(time) {
    surfClock.value = time;
    lifeBelt.forEach((p, i) => {
      p.position.set(13 + i * 4, 0.181 + 0.028 * sin(time * 2 + i), -3);
      p.rotation.set(
        0.072 * sin(time * 1.6 + i),
        time * 0.126,
        0.058 * cos(time * 1.52 + i),
      );
    });
    for (let [p, s, x] of fins) {
      if (s) p.rotation.x = s * 0.419 * sin(time * 3 + x);
      else p.rotation.y = 0.47 * sin(time * 6 + x);
    }
  }

  return {
    refracted,
    loungers,
    parasols,
    float,
    sea,
    lifeBelt,
    slide,
    animateWater,
  };
}
