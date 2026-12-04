import { esc, store, reduceMotion } from '../util.js';
import { t } from '../i18n.js';
import { emit } from '../events.js';
import { print, shellLog, shellInput } from './shell.js';

// =================================================================
// SNAKE — läuft direkt in der Shell
// =================================================================
let snakeRunning = false;
export const isSnakeRunning = () => snakeRunning;

export function startSnake() {
  if (snakeRunning) { print(esc(t().snakeRunning)); return; }
  snakeRunning = true;
  const W = 24, H = 12;
  const best = () => parseInt(store.get('snakeBest') || '0', 10);

  const wrap = document.createElement('div');
  wrap.className = 'log-line';
  wrap.innerHTML = `
    <div class="snake-status"></div>
    <pre class="snake-board" tabindex="0" aria-label="Snake"></pre>
    <div class="snake-pad">
      <span></span><button type="button" data-d="0,-1" aria-label="hoch">▲</button><span></span>
      <button type="button" data-d="-1,0" aria-label="links">◀</button><button type="button" data-d="pause" aria-label="Pause">⏸</button><button type="button" data-d="1,0" aria-label="rechts">▶</button>
      <span></span><button type="button" data-d="0,1" aria-label="runter">▼</button><span></span>
    </div>
    <div class="snake-status">${esc(t().snakeHelp)}</div>`;
  shellLog.appendChild(wrap);
  const board = wrap.querySelector('.snake-board');
  const scoreEl = wrap.querySelector('.snake-status');
  shellInput.blur();
  board.focus({ preventScroll: true });
  board.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });

  let snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
  let dir = { x: 1, y: 0 }, queued = [];
  let food, gold = null, eaten = 0, score = 0, speed = 130, timer, paused = false, over = false;
  const level = () => 1 + Math.floor(eaten / 5);

  const freeCell = () => {
    let c;
    do { c = { x: Math.floor(Math.random() * W), y: Math.floor(Math.random() * H) }; }
    while (snake.some(p => p.x === c.x && p.y === c.y) || (food && food.x === c.x && food.y === c.y) || (gold && gold.x === c.x && gold.y === c.y));
    return c;
  };
  const draw = () => {
    let out = '';
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = snake.findIndex(p => p.x === x && p.y === y);
        if (i === 0) out += '<span class="h">█</span>';
        else if (i > 0) out += '<span class="b">▓</span>';
        else if (gold && gold.x === x && gold.y === y) out += '<span class="g">◆</span>';
        else if (food.x === x && food.y === y) out += '<span class="f">●</span>';
        else out += '·';
      }
      if (y < H - 1) out += '\n';
    }
    board.innerHTML = out;
    scoreEl.textContent = t().snakeScore(score, level(), Math.max(best(), score)) + (paused ? `  ${t().snakePaused}` : '');
  };
  const turn = (x, y) => {
    if (paused) return;
    const last = queued.length ? queued[queued.length - 1] : dir;
    if (last.x === -x && last.y === -y) return; // keine 180°-Wende
    if (last.x === x && last.y === y) return;
    if (queued.length < 3) queued.push({ x, y });
  };
  const togglePause = () => {
    if (over) return;
    paused = !paused;
    clearTimeout(timer);
    if (!paused) timer = setTimeout(step, speed);
    draw();
  };
  const end = () => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    removeEventListener('keydown', onKey, true);
    wrap.querySelector('.snake-pad').remove();
    snakeRunning = false;
    const record = score > best();
    if (record) store.set('snakeBest', String(score));
    print(esc(t().snakeOver(score, best(), record && score > 0)));
    emit('snake:score', score);
    shellInput.focus({ preventScroll: true });
  };
  const step = () => {
    if (queued.length) dir = queued.shift();
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    const hitWall = head.x < 0 || head.y < 0 || head.x >= W || head.y >= H;
    const hitSelf = snake.slice(0, -1).some(p => p.x === head.x && p.y === head.y);
    if (hitWall || hitSelf) { end(); return; }
    snake.unshift(head);
    let grow = false;
    if (head.x === food.x && head.y === food.y) {
      score++; eaten++; grow = true;
      speed = Math.max(60, speed - 4);
      food = freeCell();
      if (eaten % 5 === 0) gold = { ...freeCell(), ttl: 45 };
    }
    if (gold && head.x === gold.x && head.y === gold.y) { score += 3; grow = true; gold = null; }
    if (!grow) snake.pop();
    if (gold && --gold.ttl <= 0) gold = null;
    draw();
    timer = setTimeout(step, speed);
  };
  const keys = {
    ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
    ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
  };
  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'q') { e.preventDefault(); e.stopPropagation(); end(); return; }
    if (e.key === ' ' || e.key === 'p') { e.preventDefault(); e.stopPropagation(); togglePause(); return; }
    const k = keys[e.key];
    if (!k) return;
    e.preventDefault();
    e.stopPropagation();
    turn(k[0], k[1]);
  }
  addEventListener('keydown', onKey, true);

  // Steuerkreuz (Handy) und Wischen
  wrap.querySelector('.snake-pad').addEventListener('click', (e) => {
    const d = e.target.closest('button')?.dataset.d;
    if (!d) return;
    if (d === 'pause') { togglePause(); return; }
    const [x, y] = d.split(',').map(Number);
    turn(x, y);
  });
  let touch = null;
  board.addEventListener('touchstart', (e) => { touch = e.touches[0]; }, { passive: true });
  board.addEventListener('touchend', (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX, dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0); else turn(0, Math.sign(dy));
  });

  food = freeCell();
  draw();
  timer = setTimeout(step, 400);
}
