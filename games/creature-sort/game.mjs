import { LEVELS,isWon,legalMove,applyMove,findHint,freshBoard,boardKey } from './puzzle.mjs';
import { THEMES } from './themes.mjs';
import { createScene,buttonsLayout } from './scene.mjs';
import { loadAsset } from './models.mjs';

const element = id => document.getElementById(id);
const stage = element('stage');
const targets = element('targets');
const message = element('message');
const victory = element('victory');
const themes = element('themes');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const STORAGE = 'wild-gather-v1';

function recall() {
  try { return JSON.parse(localStorage.getItem(STORAGE)) ?? {}; }
  catch { return {}; }
}
const saved = recall();
const save = saved && typeof saved === 'object' ? saved : {};
save.levels = typeof save.levels === 'object' && save.levels ? save.levels : {};
save.boards = typeof save.boards === 'object' && save.boards ? save.boards : {};
let theme = Object.hasOwn(THEMES,save.theme) ? save.theme : 'bird';
let soundEnabled = save.sound === true;
let levelIndex, capacity, board, opening, history, selected, hinted, moves;
let active = false;
let round = 0;
let renderer = null;
let audio = null;
let pendingVisual = false;

function remember() {
  try { localStorage.setItem(STORAGE,JSON.stringify(save)); }
  catch { /* Local storage can be unavailable in restricted browsing modes. */ }
}

try { renderer = createScene(element('scene'),targets,reduced); }
catch {
  stage.classList.add('fallback-mode');
  new ResizeObserver(() => buttonsLayout(targets,stage.getBoundingClientRect(),board?.length || 5)).observe(stage);
}

function levelFor(kind) {
  const index = Number(save.levels[kind]);
  return Number.isInteger(index) && LEVELS[index] ? index : 0;
}

function play(tones) {
  if (!soundEnabled) return;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  audio ||= new Context();
  if (audio.state === 'suspended') void audio.resume().catch(() => {});
  tones.forEach((freq,i) => {
    const t = audio.currentTime + i*.095;
    const wave = audio.createOscillator();
    const volume = audio.createGain();
    wave.type = 'sine';
    wave.frequency.value = freq;
    volume.gain.setValueAtTime(.0001,t);
    volume.gain.exponentialRampToValueAtTime(.095,t+.016);
    volume.gain.exponentialRampToValueAtTime(.0001,t+.19);
    wave.connect(volume).connect(audio.destination);
    wave.start(t);
    wave.stop(t+.20);
  });
}

function refreshVisual() {
  renderer?.setBoard(theme,board,capacity);
  pendingVisual = false;
}

function openLevel(kind, index = levelFor(kind), replay = false) {
  round++;
  active = false;
  theme = kind;
  stage.dataset.habitat = kind;
  levelIndex = index;
  capacity = LEVELS[index].capacity;
  if (!replay) {
    const key = theme + ':' + index;
    opening = freshBoard(LEVELS[index],save.boards[key]);
    save.boards[key] = boardKey(opening);
  }
  board = opening.map(stack => [...stack]);
  history = [];
  moves = 0;
  selected = null;
  hinted = null;
  victory.hidden = true;
  stage.classList.remove('celebrating');
  save.theme = theme;
  save.levels[theme] = index;
  remember();
  for (const tab of themes.querySelectorAll('button')) {
    tab.setAttribute('aria-pressed',String(tab.dataset.theme === theme));
  }
  targets.replaceChildren(...board.map((_,i) => {
    const button = document.createElement('button');
    button.className = 'perch';
    button.type = 'button';
    button.dataset.perch = String(i+1);
    button.onclick = () => void touch(i);
    return button;
  }));
  renderUI();
  refreshVisual();
  if (!renderer) buttonsLayout(targets,stage.getBoundingClientRect(),board.length);
  announce('先点一组动物，再点它要去的地方。');
}

function announce(text) {
  message.textContent = text;
}

const difficulty = element('difficulty');
const waveOptions = element('level-options');
function dots(count, lit) {
  const row = document.createElement('span');
  row.className = 'progress-dots';
  row.ariaHidden = 'true';
  for (let i=0;i<count;i++) {
    const dot = document.createElement('span');
    dot.className = i < lit ? 'progress-dot done' : 'progress-dot';
    row.append(dot);
  }
  return row;
}

function symbol(value) {
  const icon = document.createElement('span');
  icon.className = 'stage-symbol';
  icon.ariaHidden = 'true';
  icon.textContent = value;
  return icon;
}

function renderUI() {
  const info = THEMES[theme];
  const numberOf = stacks => stacks.reduce((count, stack) => count+stack.length,0);
  const total = numberOf(LEVELS[levelIndex].stacks)/capacity;
  const done = total-numberOf(board)/capacity;
  const level = element('level');
  level.replaceChildren(symbol('▥'),dots(LEVELS.length,levelIndex+1));
  level.setAttribute('aria-label',`选择关卡，第 ${levelIndex+1} 关，${total} 种动物，${moves} 步`);
  const meter = element('progress');
  meter.replaceChildren(symbol('✦'),dots(total,done));
  meter.setAttribute('aria-label',`归队进度，${done}/${total}`);
  board.forEach((stack,i) => {
    const button = targets.children[i];
    button.classList.toggle('selected',selected === i);
    button.classList.toggle('legal',selected !== null && !!legalMove(board,selected,i,capacity));
    button.classList.toggle('hint',hinted?.from === i || hinted?.to === i);
    button.classList.toggle('to',hinted?.to === i);
    button.setAttribute('aria-pressed',String(selected === i));
    const contents = stack.length ? stack.map(kind => info.kinds[kind].name).join('、') : '空';
    button.setAttribute('aria-label',`${info.place} ${i+1}，${contents}`);
    button.replaceChildren();
    if (!renderer) {
      const fallback = document.createElement('span');
      fallback.className = 'fallback';
      fallback.ariaHidden = 'true';
      for (const kind of stack) {
        const token = document.createElement('span');
        token.className = 'token';
        token.style.setProperty('--token',info.kinds[kind].color);
        token.style.color = info.kinds[kind].color.startsWith('#4') ? '#fff4dc' : '';
        token.textContent = info.kinds[kind].mark;
        fallback.append(token);
      }
      button.append(fallback);
    }
  });
  element('undo').disabled = !history.length || active;
  element('hint').disabled = active;
}

function markInvalid(index,text) {
  announce(text);
  const button = targets.children[index];
  button.classList.add('invalid');
  setTimeout(() => button.classList.remove('invalid'),240);
}

async function touch(index) {
  if (active || !victory.hidden) return;
  const info = THEMES[theme];
  if (selected === null) {
    if (!board[index].length) {
      markInvalid(index,'先点有动物的地方。');
      return;
    }
    selected = index;
    play([600]);
    renderUI();
    announce(`选中了${info.kinds[board[index].at(-1)].name}。点空${info.place}或同类后面。`);
    return;
  }
  if (selected === index) {
    selected = null;
    hinted = null;
    renderUI();
    announce('点一组动物开始。');
    return;
  }
  const count = legalMove(board,selected,index,capacity);
  if (!count) {
    markInvalid(index,board[index].length === capacity
      ? `这处${info.place}已经满了，试试另一处。`
      : `只能去空${info.place}，或接在同类后面。`);
    return;
  }

  const token = round;
  const from = selected;
  history.push(board);
  const result = applyMove(board,from,index,count,capacity);
  board = result.stacks;
  moves++;
  selected = null;
  hinted = null;
  active = true;
  play([500,690]);
  element('undo').disabled = true;
  element('hint').disabled = true;
  for (const item of targets.children) item.classList.remove('selected','legal','hint','to');
  await renderer?.change(from,index,count);
  if (token !== round) return;
  if (result.complete) {
    play([620,800,1040]);
    await renderer?.release(index);
    if (token !== round) return;
  }

  active = false;
  if (pendingVisual) refreshVisual();
  renderUI();
  announce(result.complete
    ? `这一队${info.departureVerb}了，${info.place}可以继续用。`
    : '继续把同类动物放到一起。');
  if (isWon(board)) {
    const final = levelIndex === LEVELS.length-1;
    element('result').textContent = `用了 ${moves} 步。 ${final ? '这个主题的关卡都完成了。' : ''}`;
    element('next').setAttribute('aria-label',final ? '再玩一轮' : '下一关');
    victory.hidden = false;
    stage.classList.add('celebrating');
    const cast = [...new Set(opening.flat())];
    renderer?.celebrate(cast);
    if (!renderer) element('victory-animals').textContent = info.icon.repeat(3);
    element('next').focus({ preventScroll: true });
  }
}

themes.addEventListener('click',event => {
  const button = event.target.closest('button[data-theme]');
  if (button && button.dataset.theme !== theme) openLevel(button.dataset.theme);
});
element('reset').onclick = () => openLevel(theme,levelIndex,true);
element('next').onclick = () => {
  openLevel(theme,(levelIndex+1)%LEVELS.length);
  targets.firstElementChild.focus({ preventScroll: true });
};
element('undo').onclick = () => {
  if (!history.length || active) return;
  board = history.pop();
  moves--;
  stage.classList.remove('celebrating');
  selected = null;
  hinted = null;
  victory.hidden = true;
  refreshVisual();
  renderUI();
  announce('已撤销一步。');
};
element('hint').onclick = () => {
  if (active || !victory.hidden) return;
  hinted = findHint(board,capacity);
  selected = hinted?.from ?? null;
  renderUI();
  if (!hinted) {
    element('hint').animate([{opacity:1},{opacity:.25},{opacity:1}],{duration:440});
    announce(hinted === undefined ? '暂时找不到提示，试试撤销一步。' : '现在的摆法走不通了，试试撤销一步。');
  }
  else announce(`把第 ${hinted.from+1} 处的动物移到第 ${hinted.to+1} 处虚框。`);
};
element('level').onclick = () => {
  waveOptions.replaceChildren(...LEVELS.map(({stacks},index) => {
    const option = document.createElement('button');
    option.className = 'level-option';
    option.type = 'button';
    option.dataset.level = String(index+1);
    option.setAttribute('aria-pressed',String(levelIndex === index));
    option.setAttribute('aria-label',`第 ${index+1} 关，${stacks.length} 处落脚点`);
    option.append(dots(LEVELS.length,index+1));
    option.onclick = () => {
      difficulty.close();
      openLevel(theme,index);
      element('level').focus({preventScroll:true});
    };
    return option;
  }));
  difficulty.showModal();
};
element('close-levels').onclick = () => difficulty.close();
const sound = element('sound');
sound.hidden = !(window.AudioContext || window.webkitAudioContext);
sound.setAttribute('aria-pressed',String(soundEnabled));
sound.onclick = () => {
  soundEnabled = !soundEnabled;
  save.sound = soundEnabled;
  sound.setAttribute('aria-pressed',String(soundEnabled));
  remember();
  play([700,920]);
};
document.addEventListener('keydown',event => {
  if (event.key !== 'Escape' || active || selected === null) return;
  selected = null;
  hinted = null;
  renderUI();
  announce('已取消选择。');
});

openLevel(theme);
const assetRequests = new Map();

function offerModels() {
  if (!renderer || assetRequests.has(theme)) return;
  const kind = theme;
  const load = async () => {
    const response = await fetch('./assets/models.json',{ cache: 'no-cache' });
    if (!response.ok) return;
    const paths = (await response.json())[kind] || {};
    const results = await Promise.allSettled(Object.entries(paths).map(([index,path]) => loadAsset(kind,index,path)));
    if (theme === kind && results.some(result => result.status === 'fulfilled')) {
      if (active) pendingVisual = true;
      else if (victory.hidden) refreshVisual();
    }
  };
  assetRequests.set(kind,load().catch(() => {}));
}
themes.addEventListener('click',offerModels);
offerModels();
