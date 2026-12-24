import { empty, cells, width, generate, landing, place, recommend } from "./engine.mjs";
import { createScene, celebrate } from "./scene.mjs";

const $ = (s) => document.querySelector(s);
const canvas = $("canvas"),
  dialog = $("dialog");
let draw;
try {
  draw = createScene(canvas);
} catch (error) {
  $("main").textContent = "请使用支持 WebGL 2 的浏览器打开游戏";
  throw error;
}
const key = "prism-drop-v1";
const pets = ["🐰", "🐼", "🐥", "🐱", "🐸", "🦊", "🐳", "🦄", "🐨", "🐯", "🐹", "🐵"];
const modes = ["", "积木拼图", "自由消除", "旋转积木", "慢慢想", "小挑战", "慢速下落", "自在下落"];
let save = { wins: 0, skin: 0, sound: true, history: [], help: 0 };
try {
  Object.assign(save, JSON.parse(localStorage.getItem(key)));
} catch {}
let game = save.game,
  busy = false,
  tip,
  drag,
  audio,
  dirty = true;
function persist() {
  save.game = game;
  try {
    localStorage.setItem(key, JSON.stringify(save));
  } catch {}
}
function sound(play) {
  if (!save.sound || !window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    fetch("pop.wav")
      .then((r) => r.arrayBuffer())
      .then((b) => audio.decodeAudioData(b))
      .then((b) => (audio.pop = b))
      .catch(() => {});
  }
  if (audio.state === "suspended") audio.resume();
  if (play && audio.pop) {
    const source = audio.createBufferSource();
    source.buffer = audio.pop;
    source.connect(audio.destination);
    source.start();
  }
}
document.addEventListener("pointerdown", () => sound(false));
function speed() {
  const { level, help } = game;
  return [0, 0, 0, 0, 15, 10 + 2 * help, 4, 3.4 + help * 0.6][level];
}
function update() {
  dirty = true;

  $("#guide").hidden = game.level !== 1 || game.index !== 0 || game.first !== null;
  $("#level").textContent = "第 " + game.level + " 关";
  $("#pet").textContent = pets[save.wins % pets.length];
  $("#meter").max = game.goal;
  $("#meter").value = game.lines;
  $("#count").textContent = game.lines + " / " + game.goal + " 行";
  $("#undo").disabled = !game.undo;
  $("#rotate").hidden = game.level < 3;
  $("#clock").hidden = game.level < 4 || game.level > 5;
  $("#drop").disabled = landing(game.board, game.p) < 0;
  persist();
}
function start(level) {
  game = {
    level,
    ...generate(level, save.help),
    board: empty(),
    index: 0,
    lines: 0,
    onTrack: true,
    help: save.help,
    stats: { moves: 0, undos: 0, hints: 0, errors: 0, seconds: 0, reaction: 0 },
  };
  spawn();
}
function top(p) {
  return 7 - Math.max(...cells(p).map(([, y]) => y));
}
function spawn() {
  tip = drag = null;
  const { plan, index, level } = game;
  // Extra dots let children fill gaps left by free placements.
  if (!plan[index]) plan.push({ id: 0, color: 1 + Math.floor(Math.random() * 5), start: 0 });
  const item = plan[index];
  if (item.board) game.board = item.board;
  const p = (game.p = { id: item.id, r: item.start, color: item.color, x: 2 });
  p.y = top(p);
  game.elapsed = game.idle = game.tick = 0;
  game.first = null;
  game.hinted = false;
  game.corrections = 0;
  if (landing(game.board, p) < 0) {
    const best = recommend({ ...game, onTrack: false });
    if (!best) game.end = "stuck";
    else Object.assign(p, { x: best.x, r: best.r, y: top(best) });
  }
  update();
  if (game.end) resultScreen();
}
function action() {
  $("#guide").hidden = true;
  game.first ??= game.elapsed;
  game.idle = 0;
  tip = null;
  dirty = true;
}
function move(x, rotate = false) {
  if (busy || dialog.open || game.end) return;
  action();
  const p = { ...game.p };
  if (rotate && game.level >= 3) p.r = (p.r + 1) % 4;
  p.x = Math.max(0, Math.min(x, 6 - width(cells(p))));
  p.y = game.level < 6 ? top(p) : Math.min(top(p), p.y);
  const y = landing(game.board, p);
  if (y >= 0 && y <= p.y) game.p = p;
  update();
}
function suggest() {
  if (busy || game.end) return;
  if (!game.hinted) game.stats.hints++;
  game.hinted = true;
  tip = recommend(game);
  persist();
  dirty = true;
}
function undo() {
  if (!game.undo || busy) return;
  Object.assign(game, game.undo);
  game.undo = null;
  game.stats.undos++;
  spawn();
  game.corrections++;
}
function drop() {
  if (busy || dialog.open || game.end) return;
  const { board, p, index, stats, level } = game;
  const result = place(board, p);
  if (!result) return;
  action();
  drag = null;
  busy = true;
  const begin = performance.now();
  function frame(now) {
    const f = Math.min(1, (now - begin) / 240);
    draw(game, save.skin, null, f * f);
    if (f < 1) return requestAnimationFrame(frame);
    busy = false;
    stats.moves++;
    stats.reaction += game.first;
    if (level === 1 && !result.full.length) {
      stats.errors++;
      spawn();
      suggest();
      return;
    }
    game.undo = { board, index, lines: game.lines, onTrack: game.onTrack, help: game.help };
    // Adjust one small step per placement, within the slow falling range.
    if (level === 7) {
      const needsTime = game.hinted || game.first > 6 || game.elapsed > 14 || game.corrections;
      const delta = needsTime ? 0.15 : game.elapsed < 7 && result.full.length ? -0.1 : 0;
      game.help = Math.max(-1, Math.min(1, game.help + delta));
    }
    const ideal = game.plan[index];
    game.onTrack &&= Boolean(
      ideal &&
        ideal.x === p.x &&
        cells(ideal).every(([x, y]) => cells(p).some(([a, b]) => a === x && b === y)),
    );
    game.board = result.board;
    game.lines += result.full.length;
    game.index++;
    if (result.full.length) {
      sound(true);
      celebrate(canvas, result.full);
    }
    if (game.lines >= game.goal) {
      game.end = "won";
      save.wins++;
      record(true);
      update();
      resultScreen();
    } else spawn();
  }
  requestAnimationFrame(frame);
}
function record(won) {
  const s = game.stats;
  save.history.unshift({ ...s, level: game.level, won, date: Date.now() });
  save.history.length = Math.min(100, save.history.length);
  const recent = save.history.slice(0, 10);
  const rate = recent.filter((r) => r.won).length / recent.length;
  const strained =
    s.hints + s.undos + s.errors > 0.35 * s.moves ||
    s.reaction > 6 * s.moves ||
    s.seconds > 13 * s.moves;
  if (rate < 0.8 || strained || !won) save.help = Math.min(1, save.help + 1);
  else if (rate > 0.9 && recent.length >= 3) save.help = Math.max(-1, save.help - 1);
}
function panel(title, text, buttons) {
  drag = null;
  const article = $("article");
  const heading = document.createElement("h2");
  heading.textContent = title;
  const paragraph = document.createElement("p");
  paragraph.innerText = text;
  article.replaceChildren(heading, paragraph);
  for (const [label, fn, style] of buttons) {
    const button = document.createElement("button");
    button.textContent = label;
    button.className = style || "";
    button.onclick = () => {
      dialog.close();
      fn?.();
    };
    article.append(button);
  }
  if (!dialog.open) dialog.showModal();
}
function resultScreen() {
  if (game.end === "won") {
    panel(
      pets[(save.wins - 1) % pets.length] + " 太棒啦！",
      [1, 2].includes(save.wins) ? "新积木颜色解锁啦！" : "⭐ ⭐ ⭐",
      [
        ["再玩一次", () => start(game.level)],
        ["下一关 ▶", () => start(Math.min(7, game.level + 1)), "primary"],
      ],
    );
  } else {
    panel("🌈 休息一下", game.rescued ? "换一盘试试吧" : "让小风吹走积木吧", [
      [
        "重新玩",
        () => {
          record(false);
          start(game.level);
        },
      ],
      ...(game.rescued
        ? []
        : [
            [
              "🍃 继续",
              () => {
                game.rescued = true;
                game.stats.errors++;
                game.board = empty();
                game.end = game.undo = null;
                game.onTrack = false;
                spawn();
              },
              "primary",
            ],
          ]),
    ]);
  }
}
function levels() {
  panel("选一关", "", [
    ...modes
      .slice(1)
      .map((name, i) => [
        i + 1 + " · " + name,
        () => start(i + 1),
        game.level === i + 1 ? "primary" : "",
      ]),
    ["继续玩"],
  ]);
}
function growth() {
  const h = save.history;
  const moves = h.reduce((a, b) => a + b.moves, 0) || 1;
  const avg = (field) => (h.reduce((a, b) => a + b[field], 0) / moves).toFixed(1);
  const rate = Math.round((100 * h.filter((r) => r.won).length) / (h.length || 1));
  panel(
    "成长记录",
    h.length
      ? `最近 ${h.length} 局 · 过关率 ${rate}%\n平均反应 ${avg("reaction")} 秒 · 放置 ${avg("seconds")} 秒\n` +
          h
            .slice(0, 6)
            .map(
              (s) =>
                `${new Date(s.date).toLocaleDateString("zh-CN")} 第${s.level}关 ${s.won ? "⭐" : "🌱"}\n${Math.round(s.seconds)}秒 · 撤销${s.undos} · 提示${s.hints}`,
            )
            .join("\n")
      : "玩完一局就有记录啦",
    [["返回", menu]],
  );
}
function menu() {
  panel(
    "星星积木 3D",
    pets.slice(0, Math.min(pets.length, save.wins)).join("") || "消除整行，收集小动物！",
    [
      ["选关", levels],
      ["自由拼搭", () => location.replace("./")],
      [
        save.sound ? "🔊 音效" : "🔇 静音",
        () => {
          save.sound = !save.sound;
          persist();
          menu();
        },
      ],
      ...["🍬 糖果", "🍊 果园", "🐳 海洋"].slice(0, save.wins + 1).map((name, i) => [
        name,
        () => {
          save.skin = i;
          update();
        },
        save.skin === i ? "primary" : "",
      ]),
      ["成长记录", growth],
      ["继续玩", null, "wide primary"],
    ],
  );
}
dialog.oncancel = (e) => {
  if (game.end) e.preventDefault();
};
for (const [id, fn] of Object.entries({
  undo,
  hint: suggest,
  rotate: () => move(game.p.x, true),
  drop,
  menu,
  level: levels,
  reset: () =>
    panel("换一盘？", "", [["继续玩"], ["重新生成", () => start(game.level), "primary"]]),
})) {
  $("#" + id).onclick = () => {
    if (!busy) fn();
  };
}
canvas.onpointerdown = (e) => {
  if (busy || drag) return;
  action();
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, start: game.p.x, moved: false };
};
canvas.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 8) drag.moved = true;
  const x = drag.start + Math.round((dx * 6) / canvas.clientWidth);
  if (x !== game.p.x) move(x);
};
canvas.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  if (!drag.moved) move(game.p.x, true);
  drag = null;
};
canvas.onpointercancel = () => (drag = null);
document.onkeydown = (e) => {
  if (dialog.open || busy) return;
  const fn = {
    ArrowLeft: () => move(game.p.x - 1),
    ArrowRight: () => move(game.p.x + 1),
    ArrowUp: () => move(game.p.x, true),
    ArrowDown: drop,
    " ": drop,
    z: undo,
  }[e.key];
  if (fn) {
    e.preventDefault();
    if (!e.repeat || (e.key.startsWith("Arrow") && e.key !== "ArrowDown")) fn();
  }
};
if (!game) start(1);
else {
  update();
  if (game.end) resultScreen();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) persist();
});
window.addEventListener("pagehide", persist);
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.2, (now - last) / 1000);
  last = now;
  if (busy || dialog.open || document.hidden) return;
  if (game.end) return;
  game.stats.seconds += dt;
  game.elapsed += dt;
  game.idle += dt;
  if (!tip && game.idle >= Math.min(10, game.level === 5 ? speed() * 0.8 : 10)) suggest();
  if (speed()) {
    game.tick += dt;
    if (game.level < 6)
      $("#clock").style.transform = "scaleX(" + Math.max(0, 1 - game.tick / speed()) + ")";
    if (game.tick >= speed() && !drag) {
      game.tick = 0;
      if (game.level < 6 || game.p.y <= landing(game.board, game.p)) return drop();
      game.p.y--;
      persist();
      dirty = true;
    }
  }
  if (dirty || tip) {
    draw(game, save.skin, tip);
    dirty = false;
  }
}
requestAnimationFrame(loop);
