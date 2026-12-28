import * as T from '../candy-tail-3d/vendor/three.module.min.js';
import { group, ball, bake, PI, sin, cos } from './toys.mjs';
import { coats } from './animals.mjs';

const clamp = T.MathUtils.clamp;
const heights = { rabbit: 1.31, bear: 1.49, squirrel: 1.17, cat: 1.26, duck: 1.09, dog: 1.36 };

// Keep the horizon level. The sky follows the observer, but the ground and
// all interaction rays are in actual island units.
export function animalEyes(scene, canvas, { tap, stop, save }) {
  const camera = new T.PerspectiveCamera(69, 1, 0.045, 74);
  const ray = new T.Raycaster();
  const pad = document.querySelector('#stick'),
    thumb = pad.firstElementChild;
  const viewButton = document.querySelector('#eyes');
  const sky = group(scene);
  sky.visible = false;
  const geometry = new T.SphereGeometry(62, 36, 32);
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { top: { value: new T.Color() }, rim: { value: new T.Color() } },
    vertexShader:
      'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 dir; uniform vec3 top,rim; void main(){
 gl_FragColor=vec4(mix(rim,top,smoothstep(0.,.56,normalize(dir).y)),1.);
 #include <colorspace_fragment>
 }`,
  });
  const dome = new T.Mesh(geometry, mat);
  sky.add(dome);
  dome.renderOrder = -1;
  const clouds = group(sky);
  for (let k = 0; k < 13; k++) {
    const a = (k * 2 * PI) / 13;
    const cloud = group(clouds, 28 * sin(a), 4 + 2.2 * cos(k * 5) + (k % 3), 28 * cos(a));
    cloud.rotation.y = a;
    for (let j = -1; j <= 1; j++) ball(cloud, 0xfffff5, j * 1.86, 0, 0, 2.12, j ? 1 : 1.7, 1.35);
  }
  const fluff = bake(clouds);
  fluff.castShadow = false;
  fluff.material = new T.MeshBasicMaterial({ color: 0xffffff });
  const stars = group(sky);
  for (let k = 0; k < 120; k++)
    ball(
      stars,
      0xffef94,
      sin(13 * k) * 30,
      2 + 19 * (0.5 + 0.5 * sin(k * 2.12)),
      cos(13 * k) * 30,
      0.08 + (k % 3) * 0.03,
    );
  const specks = bake(stars);
  specks.castShadow = false;
  specks.material = new T.MeshBasicMaterial({ color: 0xfff4bf });
  const haze = new T.Fog(0xd2f7ff, 10, 43);
  const paws = group(camera);
  paws.name = 'paws';
  paws.visible = false;
  const hands = [-1, 1].map((s) => {
    const g = group(paws);
    ball(g, 0xffffff, 0, 0, 0, 0.95, 1.22, 1);
    for (let j = -1; j <= 1; j++) ball(g, 0xffffff, j * 0.42, 0.73, -0.4, 0.38, 0.52, 0.48);
    const m = bake(g);
    m.material = new T.MeshStandardMaterial();
    m.castShadow = false;
    return { g, m, s };
  });
  scene.add(camera);
  let active = false,
    yaw = 0,
    pitch = -0.12,
    level = null,
    look = null,
    stick = null,
    dx = 0,
    dz = 0,
    phase = 0;
  const keys = new Set();
  function resetStick() {
    if (stick !== null) save();
    stick = null;
    dx = dz = 0;
    thumb.style.transform = '';
  }
  function cancel() {
    resetStick();
    look = null;
    keys.clear();
  }
  function face(x, z, angle = -0.13) {
    yaw = Math.atan2(x, -z);
    pitch = angle;
    level = null;
  }
  function enable(on) {
    cancel();
    active = on;
    document.body.classList.toggle('eyes', on);
    viewButton.setAttribute('aria-pressed', on);
    viewButton.setAttribute('aria-label', on ? '切回全景操作' : '用小动物的眼睛看');
    sky.visible = paws.visible = on;
    scene.fog = on ? haze : null;
    level = null;
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = clamp(80 - camera.aspect * 10, 57, 77);
    camera.updateProjectionMatrix();
  }
  resize();
  function frame(hero, t, dt, night, room, moving, mode, seated) {
    const height = heights[hero.kind] - (seated && !room ? 0.26 : 0);
    const eyeY = room ? height : height + hero.g.position.y;
    level = level === null ? eyeY : level + (eyeY - level) * (1 - Math.exp(-dt * 9));
    camera.rotation.set(pitch, -yaw, 0, 'YXZ');
    camera.position.set(
      room ? 3.59 + room.x * 0.23 : hero.x,
      level,
      room ? -3.54 + room.z * 0.17 : hero.z,
    );
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    stars.visible = night;
    clouds.visible = !night;
    haze.color.set(night ? 0x746eae : 0xd2f8ff);
    mat.uniforms.rim.value.copy(haze.color);
    mat.uniforms.top.value.set(
      night ? 0x242250 : mode === 'rain' ? 0x738faa : mode === 'snow' ? 0x98c8e8 : 0x50b9fa,
    );
    const v = 0.26 * Math.tan((camera.fov * PI) / 360);
    if (moving) phase += dt * 9;
    for (const { g, m, s } of hands) {
      const size = v * Math.min(0.145, 0.22 * camera.aspect);
      g.scale.setScalar(size);
      g.position.set(
        s * Math.min(v * 0.55, v * camera.aspect * 0.58),
        -v + 0.14 * size + size * s * 0.24 * sin(phase),
        -0.26,
      );
      g.rotation.set(-0.35, 0, s * 0.43);
      m.material.color.set(coats[hero.kind][0]);
    }
  }
  function project(x, y, z) {
    const p = new T.Vector3(x, y, z).project(camera);
    return p.z > 1 || p.z < -1
      ? { x: -10000, y: -10000 }
      : { x: ((1 + p.x) * innerWidth) / 2, y: ((1 - p.y) * innerHeight) / 2 };
  }
  function pick(p, root = scene, cam = camera) {
    ray.setFromCamera({ x: (2 * p.x) / innerWidth - 1, y: 1 - (2 * p.y) / innerHeight }, cam);
    ray.far = 26;
    const targets = [];
    for (const child of root.children) {
      if (child === sky || child === camera) continue;
      child.traverseVisible((o) => {
        if (o.isMesh) targets.push(o);
      });
    }
    return ray.intersectObjects(targets, false)[0];
  }
  function down(e) {
    if (look) return;
    canvas.setPointerCapture(e.pointerId);
    look = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch };
  }
  function move(e) {
    if (look?.id !== e.pointerId) return;
    const x = e.clientX - look.x,
      y = e.clientY - look.y;
    if (!look.moved && Math.hypot(x, y) < 8) return;
    look.moved = true;
    yaw = look.yaw - (x * 2.55) / Math.max(330, innerWidth);
    pitch = clamp(look.pitch + (y * 1.75) / Math.max(360, innerHeight), -1.13, 0.65);
  }
  function up(e, aborted = false) {
    if (look?.id !== e.pointerId) return;
    const p = look;
    look = null;
    if (!aborted && !p.moved) tap(p);
  }
  function steer(e) {
    if (stick !== e.pointerId) return;
    const b = pad.getBoundingClientRect(),
      r = b.width * 0.32;
    dx = (e.clientX - b.x - b.width / 2) / r;
    dz = (e.clientY - b.y - b.height / 2) / r;
    const len = Math.max(1, Math.hypot(dx, dz));
    dx /= len;
    dz /= len;
    thumb.style.transform = 'translate(' + dx * r + 'px,' + dz * r + 'px)';
  }
  pad.onpointerdown = (e) => {
    if (stick !== null) return;
    pad.setPointerCapture(e.pointerId);
    stick = e.pointerId;
    stop();
    steer(e);
  };
  pad.onpointermove = steer;
  pad.onpointerup =
    pad.onpointercancel =
    pad.onlostpointercapture =
      (e) => {
        if (stick === e.pointerId) resetStick();
      };
  addEventListener('blur', cancel);
  addEventListener('visibilitychange', () => {
    if (document.hidden) cancel();
  });
  addEventListener('keydown', (e) => {
    if (
      !active ||
      !['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(
        e.code,
      )
    )
      return;
    e.preventDefault();
    keys.add(e.code);
    stop();
  });
  addEventListener('keyup', (e) => {
    if (keys.delete(e.code)) save();
  });
  function direction(dt) {
    yaw += dt * 1.85 * (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')));
    const x = dx + Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const z =
      dz +
      Number(keys.has('KeyS') || keys.has('ArrowDown')) -
      Number(keys.has('KeyW') || keys.has('ArrowUp'));
    const len = Math.hypot(x, z);
    if (len < 0.1) return null;
    const scale = Math.min(1, len) / len;
    return { x: scale * (x * cos(yaw) - z * sin(yaw)), z: scale * (x * sin(yaw) + z * cos(yaw)) };
  }
  return {
    camera,
    enable,
    face,
    resize,
    frame,
    project,
    pick,
    down,
    move,
    up,
    cancel,
    direction,
    get active() {
      return active;
    },
    get yaw() {
      return yaw;
    },
    get pitch() {
      return pitch;
    },
  };
}
