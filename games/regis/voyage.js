import { biome, cell } from "./ocean.mjs";
import * as T from "../candy-tail-3d/vendor/three.module.min.js";
import { sky } from "./daylight.js";

export function createBoat({
  journey,
  girl,
  feet,
  structures,
  palms,
  sunlight,
  tiles,
  box,
  ball,
  cyl,
  tube,
  group,
  pack,
}) {
  const scene = new T.Scene();
  sky(scene, sunlight);
  scene.fog = new T.FogExp2(0xc1e7f6, 0.014);
  const sun = new T.DirectionalLight(0xffeed9, 2.85);
  sun.position.copy(sunlight);
  scene.add(sun, new T.HemisphereLight(0xe3f6ff, 0xffece1, 2.15));
  const { sin, cos, PI } = Math;
  const depths = new T.DataTexture(new Uint8Array(13 * 13 * 4), 13, 13);
  depths.magFilter = depths.minFilter = T.LinearFilter;
  const chartOffset = new T.Vector2();
  const clock = { value: 0 },
    offset = { value: new T.Vector2() },
    wake = { value: new T.Vector2() },
    stride = { value: 0 };
  const sea = new T.Mesh(
    new T.PlaneGeometry(380, 380, 160, 160).rotateX(-PI / 2),
    new T.ShaderMaterial({
      uniforms: {
        clock,
        offset,
        wake,
        stride,
        depths: { value: depths },
        chartOffset: { value: chartOffset },
        sunlight: { value: sunlight },
        tiles: { value: tiles },
      },
      vertexShader: `uniform float clock;uniform vec2 offset; varying vec3 world;
   void main(){
     world=position;
     vec2 a=(world.xz+offset)*.09817477;
     world.y=.088*sin(a.x*3.+a.y*4.+clock*1.27)+.066*cos(a.x*5.-a.y*2.-clock*1.5);
     gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
      fragmentShader: `uniform float clock,stride; uniform sampler2D tiles,depths;uniform vec2 chartOffset;
   uniform vec2 offset,wake;uniform vec3 sunlight; varying vec3 world;
   void main(){
    vec3 eye=normalize(cameraPosition-world);
    float d=distance(cameraPosition,world);
    vec2 uv=(world.xz+offset)/64.;
    float t=clock;
    vec2 ripple=vec2(sin(6.28318*dot(uv,vec2(7.,13.))+t),cos(6.28318*dot(uv,vec2(-8.,9.))-t));
    vec3 a=texture2D(tiles,uv*vec2(2.,8.)+.023*ripple+t*vec2(.012,-.037)).rgb;
    vec3 b=texture2D(tiles,uv.yx*vec2(4.,3.)-.035*ripple-t*.016).rgb;
    vec2 slope=(.046*ripple+.23*(a.gb-b.bg))*(1.-smoothstep(12.,84.,d));
    vec3 n=normalize(vec3(slope.x,1.,slope.y));
    float fres=pow(1.-max(0.,dot(n,eye)),3.);
    float sheen=max(dot(reflect(-sunlight,n),eye),0.);
    float reef=texture2D(depths,.5+(world.xz+chartOffset+ripple*1.26)/416.).r;
    vec3 col=mix(vec3(.005,.114,.315),vec3(.018,.72,.62),smoothstep(.03,.96,reef));
    col+=.034*ripple.x;
    col+=vec3(.035,.12,.11)*(a.r+b.r);
    col=mix(col,vec3(.51,.82,.96),fres*.8);
    col+=vec3(1.,.96,.79)*(.21*pow(sheen,10.)+2.*pow(sheen,170.)+.29*smoothstep(.72,.93,a.r));
    float back=dot(world.xz,wake),side=abs(dot(world.xz,vec2(-wake.y,wake.x)));
    float foam=1.-smoothstep(0.,.31,abs(side-.82-.23*back+.19*b.r));
    col*=.62+.38*smoothstep(.25,1.1,length(vec2(side,back*.57)));
    col=mix(col,vec3(.8,1.,1.),foam*stride*smoothstep(-1.3,.3,back)*(1.-smoothstep(1.,7.,back))*(.46+.54*a.r));
    col=mix(col,vec3(.54,.82,.93),1.-exp(-.00019*d*d));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`,
    }),
  );
  scene.add(sea);
  const boat = group(scene),
    body = group(boat);
  // Sweep the painted hull from the transom to a raised, tapered bow.
  const verts = [],
    colours = [];
  function edge(z, y, w) {
    const q = z / 2.05;
    return [
      w * Math.sqrt(Math.max(0, 1 - q * q)) * (1 - 0.14 * q),
      y + 0.26 * q * q,
      z,
    ];
  }
  for (const s of [-1, 1]) {
    for (const [y, w, v, r, c] of [
      [-0.38, 0.52, 0.23, 0.92, 0x098b9c],
      [0.23, 0.92, 0.32, 0.96, 0xffcb51],
      [0.32, 0.96, 0.51, 1, 0xfffaf0],
      [0.51, 1, 0.51, 0.88, 0xb76232],
      [0.51, 0.88, 0.17, 0.72, 0xde9156],
    ]) {
      const rgb = new T.Color(c).toArray();
      for (let i = 0; i < 48; i++) {
        const z = 2.05 * sin((i / 48 - 0.5) * PI),
          q = 2.05 * sin(((i + 1) / 48 - 0.5) * PI);
        const a = edge(z, y, w * s),
          b = edge(q, y, w * s),
          p = edge(z, v, r * s),
          d = edge(q, v, r * s);
        for (const pt of [a, b, d, d, p, a]) {
          verts.push(...pt);
          colours.push(...rgb);
        }
      }
    }
  }
  const hull = new T.BufferGeometry();
  hull.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  hull.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  hull.computeVertexNormals();
  body.add(
    new T.Mesh(
      hull,
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
  for (let i = -8; i <= 8; i++)
    box(
      body,
      i % 2 ? 0xbf7745 : 0xd98d56,
      0,
      0.18,
      i * 0.22,
      1.5 * Math.sqrt(1 - (i / 9) ** 2),
      0.08,
      0.215,
    );
  for (const z of [-1.2, 0, 1.18])
    box(body, 0x904824, 0, 0.44, z, z ? 1.4 : 1.86, 0.11, 0.34);
  for (const s of [-1, 1]) {
    tube(
      body,
      0xfff6de,
      [-1.48, -0.82, 0, 0.85, 1.48].map((z) => edge(z, 0.55, s * 0.95)),
      0.037,
    );
    ball(body, 0xffbf45, s * 0.95, 0.57, 0, 0.11);
  }
  for (const side of [-1, 1]) {
    cyl(body, 0xb76232, 0, 0.355, side * 2.04, 0.064, 0.9);
    ball(body, 0xffcc59, 0, 0.819, side * 2.04, 0.078);
  }
  pack(body);
  const guest = girl.clone();
  guest.visible = true;
  guest.position.set(0, 0.05, 0);
  guest.rotation.set(0, PI, 0);
  for (const f of feet)
    guest.children[girl.children.indexOf(f)].rotation.x = -1.49;
  const arms = guest.children.filter(
    (o) => o.userData.animated && Math.abs(o.position.y - 0.97) < 0.01,
  );
  boat.add(guest);
  const oars = [-1, 1].map((s) => {
    const p = group(boat, s * 0.87, 0.62, 0);
    const pole = cyl(p, 0x804420, s * 0.2, 0, 0, 0.052, 1.74);
    pole.rotation.z = PI / 2;
    ball(p, 0xfda443, s * 1.23, 0, 0, 0.44, 0.145, 0.058);
    ball(p, 0xffedbb, s * 1.4, 0, 0, 0.065, 0.14, 0.06);
    pack(p);
    return p;
  });
  // Reuse a fixed pool of island meshes. Only the address and scale change.
  const templates = [];
  for (let k = 0; k < 4; k++) {
    const island = new T.Group();
    ball(island, 0xffdf99, 0, -0.05, 0, 1, 0.155, 1);
    ball(island, 0x7eba4e, 0, 0.04, 0, 0.85, 0.166, 0.83);
    if (k === 1 || k === 2)
      for (let i = 0; i < 5; i++) {
        ball(
          island,
          k === 1 ? 0x4a9361 : 0x607580,
          0.37 * cos(i * 2.4),
          0.11,
          0.32 * sin(i * 2.4),
          0.36,
          0.24 + i * 0.115,
          0.37,
        );
      }
    if (k === 2) {
      cyl(island, 0xfff3da, 0, 1.04, 0, 0.13, 0.67, 0.09);
      cyl(island, 0xf6553e, 0, 1.12, 0, 0.13, 0.17, 0.12);
      cyl(island, 0xffdc77, 0, 1.43, 0, 0.09, 0.13);
      cyl(island, 0xe54337, 0, 1.55, 0, 0.16, 0.14, 0.01);
    }
    pack(island);
    for (let j = 0; j < (k === 3 ? 6 : 3); j++) {
      const palm = palms[j].clone();
      palm.visible = true;
      palm.position.set(0.63 * cos(j * 2.4), 0.12, 0.62 * sin(j * 2.4));
      palm.scale.setScalar(k === 3 ? 0.065 : 0.12 + j * 0.014);
      island.add(palm);
    }
    if (k === 3) {
      const hotel = structures[0][0].clone();
      hotel.visible = true;
      hotel.position.set(0, 0.17, 0);
      hotel.rotation.y = PI;
      hotel.scale.setScalar(0.05);
      island.add(hotel);
    }
    templates.push(island);
  }
  const pool = templates.map(() => []);
  let previous = null,
    active = [];
  function coast() {
    const { p } = journey;
    const u = Math.round(p.x / cell),
      v = Math.round(p.z / cell);
    chartOffset.set(p.x - cell * u, p.z - cell * v);
    if (previous !== p.lands) {
      for (let i = 0; i < 169; i++)
        depths.image.data[4 * i] = [6, 83, 161, 250][
          biome(u + (i % 13) - 6, v + Math.floor(i / 13) - 6)
        ];
      depths.needsUpdate = true;
      previous = p.lands;
      for (const o of active) o.visible = false;
      const counts = [0, 0, 0, 0];
      active = p.lands.map((land) => {
        const k = land.home ? 3 : land.kind,
          i = counts[k]++;
        if (!pool[k][i]) {
          pool[k][i] = templates[k].clone();
          scene.add(pool[k][i]);
        }
        const m = pool[k][i];
        m.visible = true;
        m.scale.setScalar(land.r);
        m.rotation.y = land.home ? 0 : land.x * 0.65;
        return m;
      });
    }
    active.forEach((o, i) => {
      const land = p.lands[i];
      o.position.set(land.x - p.x, 0, land.z - p.z);
      o.visible = o.position.lengthSq() < 145 * 145;
    });
  }
  let heading = 0,
    speed = 0,
    stroke = 0;
  function stop(resetHeading) {
    if (resetHeading) heading = 0;
    speed = 0;
  }
  function update(camera, dt, input, yaw, pitch, first) {
    const t = (clock.value += dt);
    if (first) heading -= dt * 1.95 * (input?.x || 0);
    else if (input) {
      const angle = Math.atan2(-input.x, -input.z) - heading;
      heading += Math.atan2(sin(angle), cos(angle)) * (1 - Math.exp(-8 * dt));
    }
    speed = T.MathUtils.damp(
      speed,
      input ? (first ? -input.z : Math.hypot(input.x, input.z)) : 0,
      input ? 4 : 3,
      dt,
    );
    stroke += dt * speed * 4.9;
    const step = speed * (7.4 + 1.6 * cos(stroke)) * dt;
    journey.move(-step * sin(heading), -step * cos(heading));
    const { x, z } = journey.p;
    offset.value.set(x % 64, z % 64);
    wake.value.set(sin(heading), cos(heading));
    stride.value = Math.abs(speed);
    coast();
    boat.rotation.set(
      0.026 * cos(t * 1.4) + 0.035 * speed * sin(stroke),
      heading,
      0.043 * sin(t * 1.7),
      "YXZ",
    );
    boat.position.y = 0.043 * sin(t * 1.6);
    oars.forEach((o, i) => {
      const s = i ? 1 : -1;
      o.rotation.set(
        0,
        s * 0.48 * speed * sin(stroke),
        -s * (0.29 + 0.28 * speed * cos(stroke)),
        "YZX",
      );
    });
    arms.forEach((arm, i) => {
      arm.rotation.x = -0.82 + 0.34 * speed * sin(stroke);
      arm.rotation.z = (i ? 1 : -1) * 0.61;
    });
    guest.visible = !first;
    if (first) {
      camera.position.set(0, 1.72 + boat.position.y, 0);
      camera.rotation.set(pitch - 0.23, heading + yaw, 0, "YXZ");
    } else {
      const radius = camera.aspect < 1 ? 8.6 : 6.6;
      const tilt = T.MathUtils.clamp(0.46 - pitch, 0.22, 1.23);
      camera.position.set(
        radius * sin(yaw) * cos(tilt),
        0.8 + radius * sin(tilt),
        radius * cos(yaw) * cos(tilt),
      );
      camera.lookAt(0, 1.35, 0);
    }
    camera.updateMatrixWorld();
  }
  return {
    scene,
    update,
    stop,
    get heading() {
      return heading;
    },
  };
}
