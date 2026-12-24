import { shapes, start, place, play, suggest, deal } from "./free.mjs";
import { jewels, colors } from "./jewels.mjs";

const $ = (s) => document.querySelector(s);
const grid = $("#grid"),
  slots = [...$("#rack").children],
  dialog = $("dialog");
const key = "prism-free-v1";
const pets = ["🐰", "🐼", "🐥", "🐱", "🐸", "🦊", "🐳", "🦄", "🐨", "🐯"];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const save = { game: start(), best: 0, history: [], sound: true };
try {
  const old = JSON.parse(localStorage.getItem("prism-drop-v1"));
  save.sound = old?.sound ?? true;
  Object.assign(save, JSON.parse(localStorage.getItem(key)));
} catch {}
let game = save.game,
  layout,
  drag,
  preview,
  effect,
  selected,
  frame,
  timeout,
  ending,
  audio;
let view;
try {
  view = jewels($("canvas"));
} catch (e) {
  grid.textContent = "请使用支持 WebGL 2 的浏览器";
  throw e;
}
for (let i = 0; i < 64; i++) grid.append(document.createElement("div"));
function persist() {
  save.game = game;
  try {
    localStorage.setItem(key, JSON.stringify(save));
  } catch {}
}
function sync() {
  $("#score").textContent = game.score;
  $("#best span").textContent = save.best;
  $("#undo").disabled = !save.undo;
  $("#pet").textContent = pets[Math.floor(game.lines / 5) % pets.length];
  $("#stars").innerHTML = Array.from(
    { length: 5 },
    (_, i) =>
      `<svg viewBox="0 0 24 24" style="opacity:${i < game.lines % 5 ? 1 : 0.25}"><use href="#star"/></svg>`,
  ).join("");
  slots.forEach((s, i) => (s.disabled = !game.rack[i]));
  persist();
}
function sound(name) {
  if (!window.AudioContext || !save.sound) return;
  if (!audio) {
    audio = new AudioContext();
    for (const [k, url] of Object.entries({
      clear: "pop.wav",
      place: "../creature-sort/assets/sound-move.wav",
    }))
      fetch(url)
        .then((r) => r.arrayBuffer())
        .then((b) => audio.decodeAudioData(b))
        .then((b) => (audio[k] = b))
        .catch(() => {});
  }
  if (audio.state === "suspended") audio.resume();
  if (!name || !audio[name]) return;
  const source = audio.createBufferSource(),
    gain = audio.createGain();
  gain.gain.value = name === "clear" ? 0.68 : 0.25;
  source.buffer = audio[name];
  source.connect(gain).connect(audio.destination);
  source.start();
}
document.addEventListener("pointerdown", () => sound());
function paint() {
  if (frame) return;
  frame = requestAnimationFrame((t) => {
    frame = null;
    if (effect && t - effect.time >= 320) effect = null;
    view.draw(game, layout, drag, preview, effect, t);
    if (effect) paint();
  });
}
function show(move) {
  preview = move;
  for (const el of grid.children) el.className = "";
  slots.forEach((s, i) => s.classList.toggle("selected", i === (move?.slot ?? selected)));
  if (move) {
    for (const { i } of move.removed) grid.children[i].classList.add("lit");
    for (const i of move.added) grid.children[i].classList.add("target");
    grid.style.setProperty("--glow", colors[game.rack[move.slot].color]);
  }
  paint();
}
function idle() {
  clearTimeout(timeout);
  timeout = setTimeout(() => {
    if (!document.hidden && !dialog.open && !drag && selected == null) hint();
  }, 10000);
}
function clear() {
  selected = drag = null;
  show(null);
  idle();
}
function resize() {
  view.resize();
  const rect = grid.getBoundingClientRect();
  layout = {
    grid: rect,
    slots: slots.map((el) => el.getBoundingClientRect()),
    cell: rect.width / 8,
  };
  clear();
}
new ResizeObserver(resize).observe(grid);
window.addEventListener("resize", resize);
function hint() {
  if (drag) return;
  const best = suggest(game);
  if (!best) return stuck();
  selected = best.slot;
  game.hints++;
  persist();
  show({ ...best.result, slot: selected });
}
function locate(slot, cx, cy) {
  const { cell, grid } = layout;
  const p = game.rack[slot],
    { w, h } = shapes[p.id];
  if (
    cx < grid.left - cell * 0.28 ||
    cx > grid.right + cell * 0.28 ||
    cy < grid.top - cell * 0.28 ||
    cy > grid.bottom + cell * 0.28
  )
    return;
  const x = Math.min(8 - w, Math.max(0, Math.round((cx - grid.x) / cell - w / 2)));
  const y = Math.min(8 - h, Math.max(0, Math.round((cy - grid.y) / cell - h / 2)));
  const result = place(game.board, p, x, y);
  if (result) return { ...result, x, y, slot };
}
function reward(result, points) {
  const plus = $("#plus");
  plus.textContent = game.combo > 1 ? "×" + game.combo : "+" + points;
  plus.animate(
    [{ opacity: 1 }, { opacity: 0, transform: reduced.matches ? "none" : "translateY(-12px)" }],
    { duration: 540 },
  );
  if (reduced.matches) return;
  const { grid, cell } = layout;
  const list = result.removed;
  const n = Math.min(6, 2 + result.count);
  for (let j = 0; j < n; j++) {
    const i = list[Math.floor(((j + 0.5) * list.length) / n)].i;
    const star = document.createElement("div");
    star.className = "spark";
    star.style.left = grid.x + ((i % 8) + 0.5) * cell + "px";
    star.style.top = grid.y + ((i >> 3) + 0.5) * cell + "px";
    document.body.append(star);
    star.animate(
      [
        { opacity: 0, transform: "scale(.2)" },
        { opacity: 1, offset: 0.35 },
        { opacity: 0, transform: "translateY(-23px) scale(.65)" },
      ],
      { duration: 420 },
    ).onfinish = () => star.remove();
  }
}
function commit({ slot, x, y }) {
  const { next, result, points } = play(game, slot, x, y);
  save.undo = game;
  game = next;
  save.best = Math.max(save.best, game.score);
  save.unlocked = Math.max(save.unlocked || 0, Math.floor(game.lines / 5));
  sound(result.count ? "clear" : "place");
  effect = reduced.matches ? null : { ...result, time: performance.now() };
  if (result.count) reward(result, points);
  if (!reduced.matches && Math.floor(game.lines / 5) > Math.floor(save.undo.lines / 5)) {
    $("#pet").animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.2)" }, { transform: "scale(1)" }],
      { duration: 350 },
    );
  }
  clear();
  sync();
  check();
}
function check() {
  clearTimeout(ending);
  if (!suggest(game)) ending = setTimeout(stuck, 460);
}
function undo() {
  if (!save.undo) return;
  clearTimeout(ending);
  game = { ...save.undo, undos: game.undos + 1, hints: game.hints };
  save.undo = null;
  effect = null;
  clear();
  sync();
}
function newGame() {
  if (game.moves)
    save.history.unshift({
      moves: game.moves,
      score: game.score,
      lines: game.lines,
      date: Date.now(),
    });
  save.history = save.history.slice(0, 30);
  save.undo = null;
  effect = null;
  game = start();
  clear();
  sync();
}
function stuck() {
  if (suggest(game)) return;
  const buttons = [
    ["撤销", undo],
    ["新一局", newGame],
  ];
  if (!game.rescued)
    buttons.push([
      "换一组积木",
      () => {
        game.rack = deal(game);
        game.rescued = true;
        clear();
        sync();
      },
      "primary",
    ]);
  panel("⭐ " + game.score, "这盘消除了 " + game.lines + " 条线", buttons);
}
function panel(title, text, buttons) {
  clear();
  const article = $("article"),
    heading = document.createElement("h2"),
    desc = document.createElement("p");
  heading.textContent = title;
  desc.innerText = text;
  article.replaceChildren(heading, desc);
  buttons.forEach(([label, fn, cls]) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.className = cls || "";
    b.onclick = () => {
      dialog.close();
      idle();
      fn?.();
    };
    article.append(b);
  });
  if (!dialog.open) dialog.showModal();
}
function stats() {
  panel(
    "成长记录",
    `本局放了 ${game.moves} 块 · 消除 ${game.lines} 条线\n提示 ${game.hints} 次 · 撤销 ${game.undos} 次\n最高分 ${save.best}\n` +
      save.history
        .slice(0, 5)
        .map(
          (h) =>
            new Date(h.date).toLocaleDateString("zh-CN") +
            "　" +
            h.score +
            " 分　" +
            h.lines +
            " 条",
        )
        .join("\n"),
    [["继续玩", null, "primary"]],
  );
}
function menu() {
  panel("星星积木 3D", "拖到空位，横竖拼满都能消除", [
    [
      save.sound ? "🔊 音效" : "🔇 静音",
      () => {
        save.sound = !save.sound;
        persist();
        menu();
      },
    ],
    ["成长记录", stats],
    ["拼图与下落", () => (location.href = "classic.html")],
    [
      "新一局",
      () => panel("重新开始？", "最高分和小动物会保留", [["继续玩"], ["新一局", newGame]]),
    ],
    ["继续玩", null, "primary"],
  ]);
}
$("#menu").onclick = menu;
$("#best").onclick = stats;
$("#hint").onclick = hint;
$("#undo").onclick = undo;
// A quick tap after a drag can lose its synthesized click. Undo disables
// itself immediately, so a subsequent click cannot consume a second move.
$("#undo").onpointerup = (e) => {
  if (
    e.pointerType === "touch" &&
    document.elementFromPoint(e.clientX, e.clientY) === e.currentTarget
  )
    undo();
};
$("#album").onclick = () =>
  panel(
    "星星伙伴",
    pets.slice(0, 1 + (save.unlocked || 0)).join(" ") + "\n每消除 5 条线，换一位伙伴",
    [["继续玩", null, "primary"]],
  );
dialog.oncancel = () => {
  idle();
  check();
};
slots.forEach((s, slot) => {
  s.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    clearTimeout(timeout);
    effect = null;
    selected = slot;
    const rect = layout.slots[slot];
    drag = {
      slot,
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: rect.x + rect.width / 2,
      y: rect.y + rect.height / 2,
    };
    s.setPointerCapture(e.pointerId);
    show(null);
  };
  function track(e) {
    if (drag?.id !== e.pointerId) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6) return;
    drag.moved = true;
    const lift =
      e.pointerType === "mouse"
        ? 0
        : Math.min(Math.max(34, layout.cell * 1.18), Math.max(0, (innerHeight - e.clientY) * 0.65));
    drag.x = e.clientX;
    drag.y = e.clientY - lift;
    show(locate(slot, drag.x, drag.y));
  }
  s.onpointermove = track;
  s.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    track(e);
    if (!drag.moved) {
      drag = null;
      show(null);
      return;
    }
    if (preview) return commit(preview);
    clear();
  };
  s.onpointercancel = clear;
});
grid.onpointerdown = (e) => {
  if (selected == null || drag || !e.isPrimary) return;
  const move = locate(selected, e.clientX, e.clientY);
  if (move) commit(move);
  else clear();
};
window.addEventListener("pagehide", () => {
  clear();
  clearTimeout(timeout);
});
window.addEventListener("pageshow", resize);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clearTimeout(timeout);
  else resize();
});
$("canvas").addEventListener("webglcontextrestored", resize);
resize();
sync();
check();
