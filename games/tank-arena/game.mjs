import { sound, soundButton } from '../effects.mjs';
import { createStage, disposeTank, disposeWall, makeBullet, makeShowcase, makeTank, poseTank } from './scene.mjs';
import {
  cellCenter, circleContact, distances, generateMap, indexAt, levels, maxEnemies, moveTank,
  neighbors, speeds, startingLives, tankRadius, turnToward, wallContact,
} from './rules.mjs';

soundButton('tank-arena');

const find = id => document.getElementById(id);
const app = find('app');
const field = find('field');
const joystick = find('joystick');
const knob = find('knob');
const start = find('start');
const overlay = find('overlay');
const continueButton = find('continue');
const speedInput = find('speed');
const demoShot = find('demo-shot');
const fullscreen = find('fullscreen');
const themeButton = find('theme');
const battleStage = find('arena');
const touch = window.matchMedia('(pointer: coarse)');
const keys = new Set();
const pointer = { id: null, x: 0, y: 0, dx: 0, dz: 0 };
const bullets = [];
let preview;
let stage;
let mode = 'menu';
let enemyCount = 1;
let difficulty = levels.easy;
let map;
let tanks = [];
let player;
let lives = startingLives;
let routes;
let routeTimer = 0;
let roundTimer = 0;
let result = '';
let crushed = 0;
let theme = 'dark';

function applyTheme(value) {
  theme = value === 'light' ? 'light' : 'dark';
  app.dataset.theme = theme;
  const nextLabel = theme === 'dark' ? '浅色背景' : '深色背景';
  find('theme-label').textContent = nextLabel;
  themeButton.setAttribute('aria-label', `切换为${nextLabel}`);
  themeButton.title = `切换为${nextLabel}`;
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#182922' : '#e5ebd6';
  stage?.setTheme(theme);
}

function settings(count = enemyCount) {
  enemyCount = Math.max(1, Math.min(maxEnemies, count));
  find('opponents').value = enemyCount;
  find('less').disabled = enemyCount <= 1;
  find('more').disabled = enemyCount >= maxEnemies;
  const [label] = speeds[Number(speedInput.value)];
  find('pace').value = label;
  speedInput.setAttribute('aria-valuetext', label);
  find('battle-pace').textContent = `${difficulty.label} · ${label}`;
}

function clearControls() {
  keys.clear();
  const active = pointer.id;
  pointer.id = null;
  pointer.dx = 0;
  pointer.dz = 0;
  if (active !== null && field.hasPointerCapture(active)) field.releasePointerCapture(active);
  joystick.classList.remove('active');
  joystick.style.left = '';
  joystick.style.top = '';
  knob.style.transform = '';
}

function setView(next) {
  mode = next;
  const menu = next === 'menu';
  app.dataset.view = menu ? 'menu' : 'battle';
  find('lobby').hidden = !menu;
  battleStage.hidden = menu;
  find('pause').hidden = menu;
  find('game-name').hidden = menu;
  find('pause').disabled = next !== 'playing';
  overlay.hidden = menu || next === 'playing';
  if (next !== 'playing') clearControls();
  if (menu) {
    field.inert = false;
    start.focus({ preventScroll: true });
  } else if (next === 'playing') {
    field.inert = false;
    field.focus({ preventScroll: true });
  } else {
    field.inert = true;
    continueButton.focus({ preventScroll: true });
  }
}

function makeActor(ally, index, offset = 0) {
  const heading = ally ? Math.PI : 0;
  const actor = {
    ...cellCenter(map, index), ally, heading, aim: heading, driveTurn: 0,
    alive: true, hp: ally || difficulty === levels.easy ? 1 : 2,
    reload: ally ? .4 : 2 + offset * .25, invulnerable: ally ? 1.6 : 0,
    nextCell: null, stalled: 0, model: makeTank(ally),
  };
  stage.world.add(actor.model.root);
  poseTank(actor.model, actor, 0, 0, 0);
  return actor;
}

function discardBattle() {
  for (const tank of tanks) disposeTank(tank.model);
  for (const bullet of bullets) bullet.mesh.removeFromParent();
  if (map) for (const wall of map.walls.values()) disposeWall(wall.model);
  bullets.length = 0;
  tanks = [];
}

function begin() {
  if (!stage) {
    try {
      stage = createStage(find('board'));
      stage.setTheme(theme);
    } catch {
      find('render-error').hidden = false;
      return;
    }
  }
  discardBattle();
  const portrait = window.innerWidth < window.innerHeight;
  map = generateMap(portrait);
  const positions = enemyCount === 1 ? [0] : Array.from({ length: enemyCount }, (_, index) => (
    Math.round(-4 + index * 8 / (enemyCount - 1))
  ));
  map.enemySpawns = positions.map(offset => map.cols + (map.cols - 1) / 2 + offset);
  stage.placeMap(map);
  player = makeActor(true, map.spawn);
  tanks = [player, ...map.enemySpawns.map((index, offset) => makeActor(false, index, offset))];
  lives = startingLives;
  crushed = 0;
  result = '';
  roundTimer = 0;
  routeTimer = 0;
  clearControls();
  updateScore();
  settings();
  setView('playing');
  find('announce').textContent = `对战开始，${enemyCount} 个敌人，5 条命。`;
  stage.render();
}

function updateScore() {
  find('lives').textContent = Array.from({ length: startingLives }, (_, i) => i < lives ? '♥' : '♡').join(' ');
  find('lives').setAttribute('aria-label', `${lives} 条命`);
  find('remaining').textContent = enemyCount - crushed;
}

function pauseGame() {
  if (mode !== 'playing' || result) return;
  find('outcome').textContent = '已暂停';
  find('outcome-detail').textContent = '继续当前对战，或调整下一局的设置。';
  continueButton.textContent = '继续对战';
  setView('paused');
}

function finish() {
  if (result === 'won') sound('win');
  for (const bullet of bullets) bullet.mesh.removeFromParent();
  bullets.length = 0;
  const won = result === 'won';
  find('outcome').textContent = won ? '战场清空！' : '本局结束';
  find('outcome-detail').textContent = won ? `击败 ${crushed} 辆敌方坦克，剩余 ${lives} 条命。` : `击败 ${crushed} / ${enemyCount} 辆敌方坦克。`;
  continueButton.textContent = '换张地图再战';
  setView('finished');
}

function inputDirection() {
  const x = pointer.dx + (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
  const z = pointer.dz + (keys.has('ArrowDown') || keys.has('s') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('w') ? 1 : 0);
  const scale = Math.max(1, Math.hypot(x, z));
  return [x / scale, z / scale];
}

function drive(tank, dt, x, z, speed, turnRate) {
  let travel = 0;
  if (Math.abs(x) + Math.abs(z) > .035) {
    const old = tank.heading;
    tank.heading = turnToward(old, Math.atan2(x, z), dt * turnRate);
    tank.driveTurn += tank.heading - old;
    travel = moveTank(map, tank, tanks, x * speed * dt, z * speed * dt);
  }
  return travel;
}

function lineClear(tank, target) {
  const dx = target.x - tank.x;
  const dz = target.z - tank.z;
  for (const wall of map.walls.values()) {
    if (wallContact(tank.x, tank.z, dx, dz, wall, .06) !== Infinity) return false;
  }
  return true;
}

function shoot(tank) {
  if (tank.ally) sound('shot');
  const dx = Math.sin(tank.aim);
  const dz = Math.cos(tank.aim);
  const mesh = makeBullet(tank.ally);
  mesh.rotation.y = tank.aim;
  mesh.position.set(tank.x, .765, tank.z);
  stage.world.add(mesh);
  // Start collision checks at the tank center so a muzzle beside a wall can't fire through it.
  bullets.push({ x: tank.x, z: tank.z, dx, dz, ally: tank.ally, mesh });
  stage.fx.flash(tank.x + dx * .98, tank.z + dz * .98, tank.ally ? 'player' : 'enemy');
  tank.model.recoil = 1;
  tank.reload = tank.ally ? .62 : difficulty.reload * (.88 + Math.random() * .24);
}

function playerTick(dt) {
  const [x, z] = inputDirection();
  const travel = drive(player, dt, x, z, 3.45, 13.5);
  const visible = tanks.filter(tank => !tank.ally && tank.alive && lineClear(player, tank));
  let target = null;
  let range = Infinity;
  for (const enemy of visible) {
    const distance = Math.hypot(enemy.x - player.x, enemy.z - player.z);
    if (distance >= range) continue;
    range = distance;
    target = enemy;
  }
  const desired = target ? Math.atan2(target.x - player.x, target.z - player.z) : player.heading;
  player.aim = turnToward(player.aim, desired, dt * 10.5);
  if (player.reload <= 0 && Math.abs(Math.sin((player.aim - desired) / 2)) < (target ? .035 : .10)) shoot(player);
  poseTank(player.model, player, dt, travel, player.driveTurn);
}

function moveEnemy(tank, dt) {
  const current = indexAt(map, tank.x, tank.z);
  const point = tank.nextCell === null ? null : cellCenter(map, tank.nextCell);
  if (!point || Math.hypot(point.x - tank.x, point.z - tank.z) < .055 || tank.stalled > .54) {
    const options = neighbors(current, map.cols, map.rows).filter(index => routes[index] >= 0);
    options.sort((left, right) => routes[left] - routes[right]);
    tank.nextCell = null;
    for (const index of options) {
      const spot = cellCenter(map, index);
      const blocked = tanks.some(other => other !== tank && other.alive && Math.hypot(other.x - spot.x, other.z - spot.z) < tankRadius * 2 + .03);
      if (!blocked && (routes[index] < routes[current] || tank.stalled > .54)) {
        tank.nextCell = index;
        break;
      }
    }
    tank.stalled = 0;
  }
  if (tank.nextCell === null) return 0;
  const goal = cellCenter(map, tank.nextCell);
  const dx = goal.x - tank.x;
  const dz = goal.z - tank.z;
  const norm = Math.max(Math.hypot(dx, dz), dt * difficulty.enemySpeed);
  const moved = drive(tank, dt, dx / norm, dz / norm, difficulty.enemySpeed, difficulty.turn);
  tank.stalled = moved < dt * .15 ? tank.stalled + dt : 0;
  return moved;
}

function enemyTick(tank, dt) {
  const visible = lineClear(tank, player);
  const separation = Math.hypot(tank.x - player.x, tank.z - player.z);
  const travel = visible && separation < 2.5 ? 0 : moveEnemy(tank, dt);
  const desired = visible ? Math.atan2(player.x - tank.x, player.z - tank.z) : tank.heading;
  tank.aim = turnToward(tank.aim, desired, dt * (difficulty.turn - 1));
  if (visible && tank.reload <= 0 && Math.abs(Math.sin((tank.aim - desired) / 2)) < .045) shoot(tank);
  poseTank(tank.model, tank, dt, travel, tank.driveTurn);
}

function respawn() {
  const home = cellCenter(map, map.spawn);
  const enemies = tanks.filter(tank => !tank.ally && tank.alive);
  const candidates = [home];
  for (let col = 1; col < map.cols - 1; col += 2) candidates.push(cellCenter(map, (map.rows - 2) * map.cols + col));
  const safe = point => Math.min(...enemies.map(enemy => Math.hypot(enemy.x - point.x, enemy.z - point.z)));
  const point = safe(home) > 3.5 ? home : candidates.sort((a, b) => safe(b) - safe(a))[0];
  Object.assign(player, point, { heading: Math.PI, aim: Math.PI, invulnerable: 2.45, reload: .35 });
  player.model.flash = .5;
  poseTank(player.model, player, 0, 0, 0);
  routeTimer = 0;
}

function hitTank(tank, x, z) {
  if (tank.invulnerable > 0) {
    stage.fx.burst(x, .66, z, 'barrier');
    return;
  }
  const type = tank.ally ? 'player' : 'enemy';
  tank.model.flash = 1;
  tank.hp -= 1;
  sound('hit');
  stage.fx.burst(x, .69, z, type, !tank.hp);
  if (tank.hp > 0) return;
  if (tank.ally) {
    lives -= 1;
    updateScore();
    if (!lives) {
      tank.alive = false;
      tank.model.root.visible = false;
      result = 'lost';
    } else {
      tank.hp = 1;
      respawn();
      find('announce').textContent = `我方被击中，剩余 ${lives} 条命。`;
    }
  } else {
    tank.alive = false;
    tank.model.root.visible = false;
    crushed += 1;
    updateScore();
    find('announce').textContent = `击败敌方坦克，剩余 ${enemyCount - crushed} 辆。`;
    if (crushed === enemyCount) result = 'won';
  }
}

function hitWall(index, wall, x, z) {
  wall.hp -= 1;
  stage.fx.burst(x, .59, z, wall.barrier ? 'barrier' : 'brick', wall.hp === 0);
  if (wall.hp === 0) {
    map.walls.delete(index);
    disposeWall(wall.model);
    routeTimer = 0;
  } else if (!wall.barrier) {
    wall.model.cap.visible = false;
  }
}

function stepBullets(dt) {
  for (let i = 0; i < bullets.length; i += 1) {
    const bullet = bullets[i];
    const distance = dt * (bullet.ally ? 10.6 : 6.1);
    const dx = bullet.dx * distance;
    const dz = bullet.dz * distance;
    let contact = Infinity;
    let onHit;
    for (const [index, wall] of map.walls) {
      const time = wallContact(bullet.x, bullet.z, dx, dz, wall, .062);
      if (time >= contact) continue;
      contact = time;
      onHit = (x, z) => hitWall(index, wall, x, z);
    }
    for (const tank of tanks) {
      if (!tank.alive || tank.ally === bullet.ally) continue;
      const time = circleContact(bullet.x, bullet.z, dx, dz, tank, tankRadius + .07);
      if (time >= contact) continue;
      contact = time;
      onHit = (x, z) => hitTank(tank, x, z);
    }
    bullet.x += dx * Math.min(1, contact);
    bullet.z += dz * Math.min(1, contact);
    const outside = Math.abs(bullet.x) >= map.width / 2 || Math.abs(bullet.z) >= map.depth / 2;
    if (onHit || outside) {
      if (onHit) onHit(bullet.x, bullet.z);
      else stage.fx.burst(bullet.x, .3, bullet.z, 'barrier');
      bullet.mesh.removeFromParent();
      bullets.splice(i, 1);
      i -= 1;
      if (result) break;
    } else {
      bullet.mesh.position.set(bullet.x, .765, bullet.z);
    }
  }
}

function tick(dt) {
  if (result) {
    roundTimer += dt;
    if (roundTimer > .67) finish();
    stage.fx.tick(dt);
    return;
  }
  const speed = speeds[Number(speedInput.value)][1];
  const delta = dt * speed;
  for (const tank of tanks) {
    tank.reload -= delta;
    tank.invulnerable = Math.max(0, tank.invulnerable - delta);
  }
  routeTimer -= delta;
  if (routeTimer <= 0) {
    routes = distances(map, indexAt(map, player.x, player.z));
    routeTimer = .28;
  }
  playerTick(delta);
  for (const tank of tanks) if (!tank.ally && tank.alive) enemyTick(tank, delta);
  stepBullets(delta);
  stage.fx.tick(dt);
}

field.addEventListener('pointerdown', event => {
  if (mode !== 'playing' || pointer.id !== null || event.button !== 0) return;
  event.preventDefault();
  const rect = field.getBoundingClientRect();
  pointer.id = event.pointerId;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  const radius = joystick.offsetWidth / 2;
  joystick.style.left = `${Math.max(radius, Math.min(rect.width - radius, pointer.x - rect.left))}px`;
  joystick.style.top = `${Math.max(radius, Math.min(rect.height - radius, pointer.y - rect.top))}px`;
  joystick.classList.add('active');
  field.setPointerCapture(event.pointerId);
});
field.addEventListener('pointermove', event => {
  if (event.pointerId !== pointer.id) return;
  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  const length = Math.hypot(dx, dy);
  const power = Math.min(1, Math.max(0, (length - 4) / 39));
  pointer.dx = length ? power * dx / length : 0;
  pointer.dz = length ? power * dy / length : 0;
  knob.style.transform = `translate(${pointer.dx * 28}px, ${pointer.dz * 28}px)`;
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  field.addEventListener(type, event => {
    if (event.pointerId === pointer.id) clearControls();
  });
}
const movementKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'];
window.addEventListener('keydown', event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (mode === 'playing' && movementKeys.includes(key)) {
    event.preventDefault();
    keys.add(key);
  } else if (mode === 'playing' && key === 'Escape') pauseGame();
  else if (mode === 'paused' && key === 'Escape') setView('playing');
  else if (!overlay.hidden && key === 'Tab') {
    event.preventDefault();
    (document.activeElement === continueButton ? find('settings') : continueButton).focus();
  }
});
window.addEventListener('keyup', event => keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key));
window.addEventListener('blur', clearControls);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseGame();
});
for (const input of document.querySelectorAll('[name=level]')) {
  input.addEventListener('change', () => {
    if (!input.checked) return;
    difficulty = levels[input.value];
    speedInput.value = difficulty.speed;
    settings(difficulty.count);
  });
}
find('less').addEventListener('click', () => settings(enemyCount - 1));
find('more').addEventListener('click', () => settings(enemyCount + 1));
speedInput.addEventListener('input', () => settings());
start.addEventListener('click', begin);
themeButton.addEventListener('click', () => {
  applyTheme(theme === 'dark' ? 'light' : 'dark');
  try {
    localStorage.setItem('tank-arena-theme', theme);
  } catch {
    // The current theme still works when storage is disabled.
  }
});
find('pause').addEventListener('click', pauseGame);
find('settings').addEventListener('click', () => setView('menu'));
continueButton.addEventListener('click', () => {
  if (mode === 'paused') setView('playing');
  else begin();
});
if (app.requestFullscreen && document.fullscreenEnabled) {
  fullscreen.hidden = false;
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await app.requestFullscreen();
    } catch {
      find('announce').textContent = '目前无法切换浏览器全屏。';
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const label = document.fullscreenElement ? '退出全屏' : '全屏';
    fullscreen.setAttribute('aria-label', label);
    fullscreen.title = label;
  });
}
find('control-hint').textContent = touch.matches ? '拖动移动 · 自动开火' : '方向键 / WASD 或拖动移动 · 自动开火';
try {
  applyTheme(localStorage.getItem('tank-arena-theme'));
} catch {
  applyTheme('dark');
}
settings();
try {
  preview = makeShowcase(createStage(find('preview'), true));
  demoShot.addEventListener('click', () => { sound('shot'); preview.shoot(); });
  start.disabled = false;
} catch (error) {
  console.error(error);
  demoShot.disabled = true;
  find('render-error').hidden = false;
}
let lastFrame = 0;
function frame(time) {
  const dt = lastFrame ? Math.min((time - lastFrame) / 1000, .033) : 0;
  lastFrame = time;
  if (mode === 'menu') preview?.tick(dt);
  else if (stage) {
    if (mode === 'playing' && dt) tick(dt);
    stage.render();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
