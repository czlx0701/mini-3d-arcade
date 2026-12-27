import * as T from "three";
import { GLTFLoader } from "../animal-push/vendor/examples/jsm/loaders/GLTFLoader.js";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 40);
const pivot = new T.Group();
scene.add(pivot);
scene.add(new T.HemisphereLight(0xfffaff, 0xffdfde, 1.83));
function light(x, y, z, c, i) {
  let l = new T.DirectionalLight(c, i);
  l.position.set(x, y, z);
  scene.add(l);
}
light(-4, 6, 5, 0xfff2d8, 2.02);
light(3, 4, -4, 0xfff6d7, 2.2);
light(4, 2, 3, 0xc1eeff, 0.49);
function disc(radius, y, height, color) {
  let m = new T.Mesh(
    new T.CylinderGeometry(radius, radius, height, 96),
    new T.MeshStandardMaterial({ color }),
  );
  m.position.y = y;
  scene.add(m);
}
disc(1.44, -0.146, 0.136, 0x239c96);
disc(1.445, -0.076, 0.04, 0xffcd5b);
disc(1.46, -0.031, 0.065, 0xfff6df);
const tex = document.createElement("canvas");
tex.width = tex.height = 128;
const ctx = tex.getContext("2d"),
  g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
g.addColorStop(0, "#42203593");
g.addColorStop(0.45, "#38253649");
g.addColorStop(1, "#55343900");
ctx.fillStyle = g;
ctx.fillRect(0, 0, 128, 128);
function shadow(w, h, y) {
  let m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(tex),
      transparent: true,
      depthWrite: false,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  scene.add(m);
}
shadow(1.76, 1.24, 0.007);
shadow(4.64, 3.95, -0.219);
const gestures = {
  Idle: "站立",
  Wave: "挥手",
  Walk: "走路",
  Run: "跑步",
  Dance: "跳舞",
};
const emotions = {
  Neutral: "自然",
  HAPPY: "开心",
  SURPRISE: "惊讶",
  WINK_LEFT: "眨眼",
  PUCKER: "嘟嘴",
  SMILE_WIDE: "大笑",
};
const bodies = [
  "M15 21l-3 7m13-7 3 7M17 29v7m6-7v7",
  "M15 21 9 17 7 9m18 12 4 7M17 29v7m6-7v7",
  "M15 21l-5 6m15-6 6 4M18 29l-4 7m8-7 6 6",
  "M16 21l-7 4m15-4 6-4 4 3M18 29l-6 4-5-3m15-1 7-2 4 6",
  "M15 21 7 13m18 8 8-8M18 29l-5 7m9-7 7 2 4-4",
];
function icon(i, mood) {
  const head =
    '<circle fill="#ffd19a" cx="20" cy="12" r="7"/><path d="M13 12q-4-11 7-10 11 0 7 10l-6-5-8 5" fill="#834331"/><path d="M18 13h.1m4 0h.1"/>';
  const eyes =
    i === 1 || i === 5
      ? "M10 17q3-4 6 0m8 0q3-4 6 0"
      : i === 3
        ? "M11 17h.1m13 0 5-2m-5 2 5 2"
        : "M13 16v2m14-2v2";
  const lips = [
    "M15 24q5 4 10 0",
    "M13 23q7 12 14 0z",
    "M17 26a3 4 0 1 0 6 0 3 4 0 1 0-6 0",
    "M15 24q5 7 10-1",
    "M19 22q7 1 1 3 6 3-1 4",
    "M11 22q9 17 18 0z",
  ];
  return (
    '<svg viewBox="0 0 40 40" style="stroke:#78402d;stroke-width:2">' +
    (mood
      ? '<circle fill="#ffe198" cx="20" cy="20" r="16"/><path d="' +
        eyes +
        '"/><path fill="#ff8970" d="' +
        lips[i] +
        '"/>'
      : '<path stroke-width="3" d="' +
        bodies[i] +
        '"/><path fill="#ff695b" d="M16 19h8l4 11H12z"/>' +
        head) +
    "</svg>"
  );
}
let mixer,
  clips,
  face,
  hat,
  model,
  action = "Idle",
  expression = "HAPPY",
  current,
  isMood = false,
  zoom = 1,
  wanted = 1,
  yaw = 0,
  tilt = 0.055;
function pose(k) {
  if (!clips) return;
  const next = clips[k];
  if (next !== current) {
    current?.fadeOut(0.25);
    next.reset().fadeIn(0.25).play();
    current = next;
  }
  action = k;
}
function tab(mood) {
  if (!clips) return;
  isMood = mood;
  $("#motion").setAttribute("aria-pressed", !mood);
  $("#mood").setAttribute("aria-pressed", mood);
  const list = $("section");
  list.replaceChildren();
  Object.entries(mood ? emotions : gestures).forEach(([name, label], i) => {
    const b = document.createElement("button");
    b.innerHTML = icon(i, mood) + label;
    b.setAttribute("aria-pressed", name === (mood ? expression : action));
    b.onclick = () => {
      if (mood) expression = name;
      else pose(name);
      tab(mood);
    };
    list.append(b);
  });
}
function focus(z) {
  wanted = T.MathUtils.clamp(z, 0.83, 2.35);
  $("#zoom").setAttribute("aria-pressed", wanted > 1.2);
}
$("#zoom").onclick = () => focus(wanted > 1.2 ? 1 : 1.92);
$("#reset").onclick = () => {
  focus(1);
  yaw = 0;
  tilt = 0.055;
};
$("#motion").onclick = () => {
  tab(false);
  focus(1);
};
$("#mood").onclick = () => {
  tab(true);
  focus(innerWidth < innerHeight ? 1.55 : 1.85);
};
const pointers = new Map();
function pinch() {
  const [a, b] = pointers.values();
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, e);
};
canvas.onpointermove = (e) => {
  const prev = pointers.get(e.pointerId);
  if (!prev) return;
  const d = pointers.size === 2 ? pinch() : 0;
  pointers.set(e.pointerId, e);
  if (d > 0) focus((wanted * pinch()) / d);
  else {
    yaw += (e.clientX - prev.clientX) * 0.012;
    tilt = T.MathUtils.clamp(
      tilt + (e.clientY - prev.clientY) * 0.005,
      -0.08,
      0.4,
    );
  }
};
canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId);
canvas.onwheel = (e) => {
  e.preventDefault();
  focus(wanted * Math.exp(-e.deltaY * 0.0015));
};
function resize() {
  renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1.25), 2));
  renderer.setSize(innerWidth, innerHeight);
}
window.onresize = resize;
resize();
let last = 0;
function frame(ms) {
  const dt = Math.min(0.08, (ms - last) / 1000);
  last = ms;
  zoom = T.MathUtils.damp(zoom, wanted, 10, dt);
  const w = innerWidth,
    h = innerHeight,
    top = $("header").getBoundingClientRect().bottom + 12,
    base = $("footer").getBoundingClientRect().top - 12;
  const scale = Math.min((base - top) / 4.06, w / 3.15) * zoom;
  const y = 1.68 + 0.92 * Math.min(1, (zoom - 1) / 0.9);
  const center = y + (top + base - h) / (2 * scale);
  camera.position.set(0, center + 10 * Math.sin(tilt), 10 * Math.cos(tilt));
  camera.lookAt(0, center, 0);
  camera.top = h / (2 * scale);
  camera.bottom = -camera.top;
  camera.right = w / (2 * scale);
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
  pivot.rotation.y = yaw;
  mixer.update(dt);
  const blink = ["WINK_LEFT", "SMILE_WIDE"].includes(expression)
    ? 0
    : Math.max(0, 1 - Math.abs((ms % 3800) - 3550) / 110);
  for (let [k, i] of Object.entries(face.morphTargetDictionary)) {
    const x = k === "Blink" ? blink : k === expression ? 1 - blink : 0;
    face.morphTargetInfluences[i] = T.MathUtils.damp(
      face.morphTargetInfluences[i],
      x,
      27,
      dt,
    );
  }
  renderer.render(scene, camera);
}
new GLTFLoader().load(
  "./Summer.glb",
  (gltf) => {
    model = gltf.scene;
    pivot.add(model);
    face = model.getObjectByName("Expression");
    hat = model.getObjectByName("Sunhat");
    mixer = new T.AnimationMixer(model);
    clips = Object.fromEntries(
      gltf.animations.map((c) => [c.name, mixer.clipAction(c)]),
    );
    $("#hat").onclick = () => {
      $("#hat").setAttribute("aria-pressed", (hat.visible = !hat.visible));
    };
    $("#status").remove();
    pose("Idle");
    face.morphTargetInfluences[face.morphTargetDictionary.HAPPY] = 1;
    tab(false);
    renderer.setAnimationLoop(frame);
  },
  undefined,
  (e) => {
    $("#status").textContent = "加载失败，请刷新重试";
    console.error(e);
  },
);
