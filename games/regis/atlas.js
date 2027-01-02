import * as T from "../candy-tail-3d/vendor/three.module.min.js";

// The map uses the same renderer, geometry and coordinate system as play.
// Gesture transforms and markers are measured in CSS pixels.
export function atlas({
  renderer,
  scene,
  places,
  props,
  position,
  atSea,
  getBoat,
  hideVisit,
  jump,
  sail,
}) {
  const panel = document.querySelector("#atlas"),
    pins = panel.querySelector(".pins"),
    pointer = new Map();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
  camera.rotation.x = -Math.PI / 2;
  let sea = false,
    x,
    z,
    zoom,
    scale,
    start,
    dirty = false,
    lands = [],
    boat;
  const tabs = panel.querySelectorAll("[data-tab]");
  const here = panel.querySelector(".here");
  const marks = places.map(([icon, name, u, v], i) => {
    const b = document.createElement("button");
    b.className = "pin";
    b.setAttribute("aria-label", name);
    b.textContent = icon;
    const text = document.createElement("span");
    text.textContent = name;
    b.append(text);
    b.dataset.id = i;
    pins.append(b);
    return b;
  });
  function center(ocean, locate = false) {
    sea = ocean;
    if (sea) boat ??= getBoat();
    const p = position(sea);
    x = sea || locate ? p.x : -11;
    z = sea || locate ? p.z : 1;
    zoom = locate ? 1.8 : 1;
    tabs.forEach((tab, i) =>
      tab.setAttribute("aria-pressed", String(!!i === sea)),
    );
    dirty = true;
  }
  function adjust() {
    const w = innerWidth,
      h = innerHeight;
    scale = zoom * (sea ? Math.max(w, h) / 265 : Math.min(w / 115, h / 89));
    if (!sea) {
      x = T.MathUtils.clamp(x, -64, 39);
      z = T.MathUtils.clamp(z, -34, 38);
    }
  }
  // Keep the orthographic photographs on the GPU. Panning and zooming
  // only change texture coordinates until the viewport leaves a photograph.
  const sheets = [];
  const screen = new T.Scene();
  screen.background = new T.Color(0x48b8c9);
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 5);
  lens.position.z = 1;
  const photo = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial(),
  );
  screen.add(photo);
  function capture(ocean, a, b, span, slot) {
    const pixels = slot === 0 ? 1792 : 1280;
    const sheet = (sheets[slot] ??= {
      target: new T.WebGLRenderTarget(pixels, pixels, {
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      }),
    });
    const half = span / 2;
    Object.assign(camera, {
      left: -half,
      right: half,
      top: half,
      bottom: -half,
    });
    camera.position.set(ocean ? 0 : a, 115, ocean ? 0 : b);
    camera.updateProjectionMatrix();
    if (ocean) boat ??= getBoat();
    const world = ocean ? boat.scene : scene,
      fog = world.fog;
    const restore = ocean ? [] : props.filter((o) => !o.visible);
    const previous = renderer.getRenderTarget();
    try {
      if (ocean) hideVisit(true);
      const islands = ocean ? boat.chart(a, b) : [];
      world.fog = null;
      restore.forEach((o) => (o.visible = true));
      renderer.setRenderTarget(sheet.target);
      renderer.render(world, camera);
      Object.assign(sheet, { ocean, a, b, span, islands });
    } finally {
      renderer.setRenderTarget(previous);
      world.fog = fog;
      restore.forEach((o) => (o.visible = false));
      if (ocean) {
        boat.resume();
        hideVisit(false);
      }
    }
    return sheet;
  }
  // Schedule just one offscreen pass per idle period, after initial play.
  const idle =
    window.requestIdleCallback?.bind(window) ?? ((fn) => setTimeout(fn, 120));
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    sheets.length = 0;
    dirty = true;
  });
  requestAnimationFrame(() =>
    idle(() => {
      if (!sheets[0]) capture(false, -11, 1, 178, 0);
      idle(() => {
        if (!sheets[1]) capture(true, 0, 0, 330, 1);
      });
    }),
  );
  function draw() {
    if (!dirty) return;
    dirty = false;
    adjust();
    const w = innerWidth,
      h = innerHeight;
    const u = w / scale / 2,
      v = h / scale / 2;
    const slot = zoom > 2.35 ? 2 : Number(sea);
    let sheet = sheets[slot];
    if (
      !sheet ||
      sheet.ocean !== sea ||
      ((sea || slot === 2) &&
        Math.max(Math.abs(x - sheet.a) + u, Math.abs(z - sheet.b) + v) >
          sheet.span / 2)
    ) {
      sheet =
        slot === 2
          ? capture(sea, x, z, Math.max(u, v) * 3.2, 2)
          : sea
            ? capture(true, x, z, 330, 1)
            : capture(false, -11, 1, 178, 0);
    }
    lands = sheet.islands;
    photo.material.map = sheet.target.texture;
    photo.scale.set(sheet.span / (2 * u), sheet.span / (2 * v), 1);
    photo.position.set((sheet.a - x) / u, (z - sheet.b) / v, 0);
    renderer.render(screen, lens);
    function pin(el, a, b) {
      el.style.left = w / 2 + (a - x) * scale + "px";
      el.style.top = h / 2 + (b - z) * scale + "px";
    }
    marks.forEach((b, i) => {
      b.hidden = sea;
      if (!sea) pin(b, places[i][2], places[i][3]);
    });
    const bar = panel.querySelector(".scale");
    const meters = [50, 25, 10, 5, 2, 1].find((n) => n * scale <= 100) || 1;
    bar.style.width = meters * scale + "px";
    bar.textContent = meters + " m";
    // Separate beach and shallows markers at small portrait sizes.
    if (!sea && scale < 5) {
      marks[3].style.marginTop = 7 * scale - 36 + "px";
    } else marks[3].style.marginTop = "";
    pins.classList.toggle("detail", !sea && scale > 9);
    const p = position(sea);
    here.hidden = atSea() !== sea;
    pin(here, p.x, p.z);
    const home = panel.querySelector(".resort");
    home.hidden = !sea;
    pin(home, 0, 32);
    panel.querySelector(".hint").textContent = sea
      ? "点海划船 · 点岛登陆"
      : "拖动或双指缩放 · 点选前往";
  }
  function zoomAt(factor, px, py) {
    const old = scale;
    zoom = T.MathUtils.clamp(zoom * factor, 1, 6);
    adjust();
    x += (px - innerWidth / 2) * (1 / old - 1 / scale);
    z += (py - innerHeight / 2) * (1 / old - 1 / scale);
    dirty = true;
  }
  const zoomCenter = (f) => zoomAt(f, innerWidth / 2, innerHeight / 2);
  panel.onwheel = (e) => {
    e.preventDefault();
    zoomAt(Math.exp(-0.002 * e.deltaY), e.clientX, e.clientY);
  };
  function gesture() {
    const [a, b = a] = [...pointer.values()];
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      d: Math.hypot(a.x - b.x, a.y - b.y),
    };
  }
  panel.onpointerdown = (e) => {
    if (e.target.closest(".tools") || e.button !== 0 || pointer.size >= 2)
      return;
    pointer.set(e.pointerId, { x: e.clientX, y: e.clientY });
    panel.setPointerCapture(e.pointerId);
    start =
      pointer.size === 1
        ? { ...gesture(), button: e.target.closest("button") }
        : null;
  };
  panel.onpointermove = (e) => {
    if (!pointer.has(e.pointerId)) return;
    const prev = gesture();
    pointer.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const next = gesture();
    if (start && Math.hypot(start.x - next.x, start.y - next.y) < 7) return;
    start = null;
    if (prev.d && next.d) zoomAt(next.d / prev.d, prev.x, prev.y);
    x -= (next.x - prev.x) / scale;
    z -= (next.y - prev.y) / scale;
    dirty = true;
  };
  function travel(b, px, py) {
    const a = x + (px - innerWidth / 2) / scale,
      c = z + (py - innerHeight / 2) / scale;
    if (sea) {
      panel.close();
      if (b || lands.some((o) => o.home && Math.hypot(a - o.x, c - o.z) < o.r))
        jump(2);
      else
        sail(
          a,
          c,
          lands.some((o) => !o.home && Math.hypot(a - o.x, c - o.z) < o.r),
        );
    } else if (b) {
      panel.close();
      jump(Number(b.dataset.id));
    } else if (a >= -65 && a <= 40 && c >= -35 && c <= 39) {
      panel.close();
      jump(0, { x: a, z: c });
    }
  }
  panel.onpointerup = (e) => {
    if (!pointer.delete(e.pointerId)) return;
    if (start) travel(start.button, start.x, start.y);
    start = null;
  };
  panel.onlostpointercapture = panel.onpointercancel = (e) => {
    if (pointer.delete(e.pointerId)) start = null;
  };
  pins.onclick = (e) => {
    const b = e.target.closest("button");
    if (b && e.detail === 0) travel(b, 0, 0);
  };
  tabs.forEach((b, i) => (b.onclick = () => center(Boolean(i))));
  panel.querySelector(".plus").onclick = () => zoomCenter(1.5);
  panel.querySelector(".minus").onclick = () => zoomCenter(1 / 1.5);
  panel.querySelector(".locate").onclick = () => center(atSea(), true);
  panel.querySelector(".exit").onclick = () => panel.close();
  panel.onclose = () => {
    pointer.clear();
    start = null;

    document.body.classList.remove("mapping");
  };
  window.addEventListener("resize", () => (dirty = true));
  return {
    open() {
      document.body.classList.add("mapping");
      panel.showModal();
      center(atSea());
      draw();
    },
    draw,
    get active() {
      return panel.open;
    },
  };
}
