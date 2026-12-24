import * as T from "../candy-tail-3d/vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../candy-tail-3d/vendor/RoundedBoxGeometry.js";
import { shapes } from "./free.mjs";

export const colors = [
  "#ffffff",
  "#ff5878",
  "#27dbb5",
  "#ffb725",
  "#409bff",
  "#ac71ff",
  "#fd83ce",
  "#ff7841",
];
// One canvas across the board and the tray, with one world unit per CSS pixel.
export function jewels(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(0, 1, 1, 0, 1, 2000);
  camera.position.z = 1000;
  const sun = new T.DirectionalLight(0xfffaff, 2.1);
  sun.position.set(-3, 6, 5);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xb4b9ff, 1.95));
  const geo = new RoundedBoxGeometry(0.963, 0.86, 0.53, 4, 0.146);
  // Shear the rounded mesh to expose a small lower edge without shifting the grid.
  geo.applyMatrix4(new T.Matrix4().makeShear(0, 0, 0, 0, -0.035, 0.19));
  const mats = colors.map((color) => new T.MeshStandardMaterial({ color, roughness: 0.27 }));
  const glow = mats.map((m) => m.clone());
  const ghosts = colors.map(
    (color) =>
      new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false }),
  );
  const texture = document.createElement("canvas");
  texture.width = texture.height = 96;
  const ctx = texture.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 85);
  g.addColorStop(0, "#ffffff72");
  g.addColorStop(0.55, "#ffffff05");
  g.addColorStop(1, "#ffffff22");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(4, 4, 88, 80, 16);
  ctx.fill();
  ctx.lineCap = "round";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#ffffffbd";
  ctx.beginPath();
  ctx.moveTo(12, 24);
  ctx.quadraticCurveTo(11, 12, 25, 12);
  ctx.stroke();
  const gloss = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(texture),
    transparent: true,
    depthWrite: false,
  });
  const plane = new T.PlaneGeometry(0.92, 0.9);
  const pool = [];
  let used = 0;
  function mesh(geometry, material, x, y, size, z) {
    if (!pool[used]) {
      const m = new T.Mesh(geometry, material);
      scene.add(m);
      pool.push(m);
    }
    const m = pool[used++];
    m.visible = true;
    m.geometry = geometry;
    m.material = material;
    m.scale.setScalar(size);
    m.position.set(x, camera.top - y, z);
  }
  function block(color, x, y, size, z = 0, style = mats) {
    mesh(geo, style[color], x, y, size, z);
    if (style !== ghosts) mesh(plane, gloss, x, y - size * 0.012, size, z + size * 0.28);
  }
  function piece(p, x, y, size, z) {
    const { w, h, offsets } = shapes[p.id];
    for (const i of offsets)
      block(
        p.color,
        x + ((i % 8) - (w - 1) / 2) * size,
        y + ((i >> 3) - (h - 1) / 2) * size,
        size,
        z,
      );
  }
  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.right = width;
    camera.top = height;
    camera.updateProjectionMatrix();
  }
  resize();
  function draw(game, layout, drag, preview, effect, t) {
    used = 0;
    const { grid, slots, cell } = layout;
    const xy = (i) => [grid.x + ((i % 8) + 0.5) * cell, grid.y + ((i >> 3) + 0.5) * cell];
    const highlighted = new Set(preview?.removed.map((c) => c.i));
    const phase = effect ? Math.min(1, (t - effect.time) / 320) : 1;
    const intensity = effect
      ? Math.max(0, Math.sin(Math.min(phase * 1.65, 1) * Math.PI)) * 0.5
      : 0.29;
    for (const m of glow) m.emissive.setRGB(intensity, intensity * 0.86, intensity * 0.55);
    game.board.forEach((c, i) => {
      if (!c) return;
      const bump = effect?.added.includes(i)
        ? 0.075 * Math.sin(Math.min(1, phase * 2) * Math.PI)
        : 0;
      block(c, ...xy(i), cell * (1 + bump), 0, highlighted.has(i) ? glow : mats);
    });
    if (effect && phase < 1) {
      const shrink = 1 - Math.pow(Math.max(0, (phase - 0.32) / 0.68), 2);
      for (const { i, color } of effect.removed) block(color, ...xy(i), cell * shrink, 0, glow);
    }
    game.rack.forEach((p, i) => {
      if (!p || i === drag?.slot) return;
      const s = slots[i],
        shape = shapes[p.id];
      const size = Math.min(cell * 0.68, (s.width * 0.83) / shape.w, (s.height * 0.8) / shape.h);
      piece(p, s.x + s.width / 2, s.y + s.height / 2, size, 0);
    });
    if (preview) {
      const p = game.rack[preview.slot];
      for (const i of preview.added) block(p.color, ...xy(i), cell, 60, ghosts);
    }
    if (drag) piece(game.rack[drag.slot], drag.x, drag.y, cell, 150);
    for (let i = used; i < pool.length; i++) pool[i].visible = false;
    renderer.render(scene, camera);
  }
  return { resize, draw };
}
