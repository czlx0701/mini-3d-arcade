import "./vendor/nipplejs.js";

export function createStick(zone) {
  const stick = window.nipplejs.create({
    zone,
    mode: "static",
    position: { left: "50%", top: "50%" },
    size: 100,
    color: "white",
    restOpacity: 0.82,
    fadeTime: 100,
    dynamicPage: true,
  });
  let finger = null;
  const keys = new Set();
  const directions = new Set([
    "ArrowLeft",
    "ArrowRight",
    "ArrowDown",
    "ArrowUp",
    "KeyA",
    "KeyD",
    "KeyS",
    "KeyW",
  ]);
  stick.on("move", (_, data) => {
    if (!zone.hidden) finger = data.vector;
  });
  stick.on("end", () => (finger = null));
  window.addEventListener("keydown", (e) => {
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      zone.hidden ||
      document.querySelector("dialog[open]") ||
      !directions.has(e.code)
    )
      return;
    e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  function reset() {
    finger = null;
    keys.clear();
  }
  window.addEventListener("blur", reset);
  document.addEventListener("visibilitychange", reset);
  zone.addEventListener("pointercancel", reset);
  function direction(yaw) {
    if (zone.hidden) return null;
    const pressed = (a, b) => Number(keys.has(a) || keys.has(b));
    const right =
      finger?.x ?? pressed("KeyD", "ArrowRight") - pressed("KeyA", "ArrowLeft");
    const up =
      finger?.y ?? pressed("KeyW", "ArrowUp") - pressed("KeyS", "ArrowDown");
    const r = Math.hypot(right, up);
    if (r < 0.13) return null;
    const gain = Math.min(1, (r - 0.13) / 0.87) / r;
    const s = Math.sin(yaw),
      c = Math.cos(yaw);
    return { x: (right * c - up * s) * gain, z: (-right * s - up * c) * gain };
  }
  return { reset, direction };
}
