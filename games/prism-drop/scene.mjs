import * as T from "../candy-tail-3d/vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../candy-tail-3d/vendor/RoundedBoxGeometry.js";
import { cells, landing } from "./engine.mjs";

const palettes = [
  [0xff627d, 0x24d7b5, 0xffb82f, 0x529bff, 0xb476ff],
  [0xf485bf, 0xff9665, 0xffd354, 0x83d254, 0x37c4df],
  [0x805eed, 0x5469fe, 0x10a6dd, 0x1acea3, 0xf86baa],
];

function decal(outline) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  g.lineWidth = 6;
  g.strokeStyle = outline ? "white" : "#412955";
  g.lineCap = "round";
  if (outline) {
    g.setLineDash([14, 10]);
    g.beginPath();
    g.roundRect(6, 6, 116, 116, 21);
    g.stroke();
  } else {
    for (const x of [39, 89]) {
      g.fillStyle = "#422754";
      g.beginPath();
      g.ellipse(x, 64, 6, 9, 0, 0, 7);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(x - 2, 60, 2, 0, 7);
      g.fill();
      g.fillStyle = "#ff537590";
      g.beginPath();
      g.ellipse(x + (x - 64) * 0.3, 79, 10, 6, 0, 0, 7);
      g.fill();
    }
    g.beginPath();
    g.arc(64, 70, 9, 0.3, Math.PI - 0.3);
    g.stroke();
    g.strokeStyle = "#ffffffc9";
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(20, 33);
    g.quadraticCurveTo(22, 19, 37, 20);
    g.stroke();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
}

export function createScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-0.5, 5.5, 7.5, -0.5, 0.1, 50);
  camera.position.set(-0.585, 2.52, 15);
  // Oblique projection keeps all six columns aligned while exposing top faces.
  camera.projectionMatrix.elements[9] = -0.042;
  camera.projectionMatrix.elements[8] = 0.013;
  const light = new T.DirectionalLight(0xfff4ef, 2.3);
  light.position.set(-4, 8, 6);
  scene.add(light, new T.HemisphereLight(0xffffff, 0xf0dcff, 1.85));
  const box = new RoundedBoxGeometry(0.944, 0.83, 0.68, 4, 0.15);
  const plane = new T.PlaneGeometry(0.88, 0.83);
  const mats = palettes.map((colors) =>
    colors.map((color) => new T.MeshStandardMaterial({ color, roughness: 0.31 })),
  );
  const face = decal(false),
    dashed = decal(true);
  const shadow = new T.MeshBasicMaterial({ color: 0x392666, transparent: true, opacity: 0.25 });
  const ghost = new T.MeshBasicMaterial({ transparent: true, opacity: 0.37 });
  const hint = new T.MeshBasicMaterial({ color: 0xffee42, transparent: true, opacity: 0.7 });
  const pool = [];
  let used = 0;
  function mesh(geometry, material, x, y, z) {
    if (!pool[used]) {
      pool.push(new T.Mesh(geometry, material));
      scene.add(pool[used]);
    }
    const m = pool[used++];
    m.visible = true;
    m.geometry = geometry;
    m.material = material;
    m.position.set(x, y, z);
  }
  const render = () => renderer.render(scene, camera);
  new ResizeObserver(() => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    render();
  }).observe(canvas);
  return (game, skin, tip, fall = 0) => {
    used = 0;
    const { board, p } = game;
    const draw = (x, y, c) => {
      mesh(box, shadow, x + 0.01, y - 0.13, -0.42);
      mesh(box, mats[skin][c - 1], x, y + 0.075, 0);
      mesh(plane, face, x, y + 0.075, 0.35);
    };
    board.forEach((row, y) =>
      row.forEach((c, x) => {
        if (c) draw(x, y, c);
      }),
    );
    const target = landing(board, p);
    if (target >= 0 && !fall) {
      ghost.color.copy(mats[skin][p.color - 1].color);
      for (const [dx, dy] of cells(p)) {
        mesh(box, ghost, p.x + dx, target + dy + 0.06, 0);
        mesh(plane, dashed, p.x + dx, target + dy + 0.06, 0.36);
      }
    }
    if (tip) {
      hint.opacity = 0.63 + 0.25 * Math.sin(performance.now() / 310);
      for (const [dx, dy] of cells(tip)) {
        mesh(box, hint, tip.x + dx, landing(board, tip) + dy + 0.06, 0.06);
        mesh(plane, dashed, tip.x + dx, landing(board, tip) + dy + 0.06, 0.42);
      }
    }
    const y = p.y + (target - p.y) * fall;
    for (const [dx, dy] of cells(p)) draw(p.x + dx, y + dy, p.color);
    for (let i = used; i < pool.length; i++) pool[i].visible = false;
    render();
  };
}

export function celebrate(canvas, rows) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rect = canvas.getBoundingClientRect();
  for (const row of rows)
    for (let i = 0; i < 3; i++) {
      const star = document.createElement("i");
      star.style.cssText = `position:fixed;pointer-events:none;left:${rect.left + (rect.width * (i + 0.5)) / 3}px;top:${rect.bottom - ((row + 0.5) * rect.height) / 8}px;width:19px;height:19px;background:${["#fff", "#ffe446", "#ff709b", "#43ffc8"][i % 4]};clip-path:polygon(50% 0,63% 33%,100% 40%,73% 65%,79% 100%,50% 82%,20% 100%,27% 65%,0 40%,37% 33%)`;
      document.body.append(star);
      star.animate(
        [
          { transform: "scale(0)" },
          { transform: "scale(1)", offset: 0.2 },
          {
            transform: `translate(${Math.random() * 18 - 9}px,-${20 + Math.random() * 8}px) rotate(30deg)`,
            opacity: 0,
          },
        ],
        { duration: 420, easing: "ease-out" },
      ).onfinish = () => star.remove();
    }
}
