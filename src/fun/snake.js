import { esc, store, onSwipe } from '../util.js';
import { t, L } from '../i18n.js';
import { emit } from '../events.js';
import { print } from '../modules/shell.js';
import { openStage } from './stage.js';
import { lampField, COLS, ROWS, LAMP } from './lamps.js';

// =================================================================
// SNAKE — auf dem Lampenfeld. Rot ist Futter, eine goldene Lampe zählt dreifach und erlischt bald wieder.
// =================================================================
const KEYS = {
  Up: [0, -1], w: [0, -1], Down: [0, 1], s: [0, 1], Left: [-1, 0], a: [-1, 0], Right: [1, 0], d: [1, 0],
};
const GOLD_STEPS = 45, GOLD_BLINKS = 15;
const best = () => Number(store.get('snakeBest')) || 0;
const same = (a, b) => a?.x === b.x && a?.y === b.y;

// Steuerkreuz fürs Handy
function addPad(board, turn, togglePause) {
  const names = t().snakePad;
  const button = (key, name, icon) => `<button class="key" type="button" data-key="${key}" aria-label="${esc(name)}">${icon}</button>`;
  const pad = document.createElement('div');
  pad.className = 'pad';
  pad.innerHTML = `
    <span></span>${button('Up', names.up, '▲')}<span></span>
    ${button('Left', names.left, '◀')}${button('pause', names.pause, '⏸')}${button('Right', names.right, '▶')}
    <span></span>${button('Down', names.down, '▼')}<span></span>`;
  pad.addEventListener('click', (e) => {
    const key = e.target.closest('button')?.dataset.key;
    if (key === 'pause') togglePause();
    else if (key) turn(...KEYS[key]);
  });
  board.after(pad);
  return pad;
}

export function startSnake() {
  let snake = [{ x: 8, y: 7 }, { x: 7, y: 7 }, { x: 6, y: 7 }];
  let dir = { x: 1, y: 0 }, queued = [];
  let food, gold = null, eaten = 0, score = 0, speed = 130, timer, paused = false;

  const freeCell = () => {
    let cell;
    do { cell = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }; }
    while ([...snake, food, gold].some((p) => same(p, cell)));
    return cell;
  };
  const turn = (x, y) => {
    if (paused) return;
    const last = queued.at(-1) ?? dir;
    if (Math.abs(last.x) === Math.abs(x)) return; // gleiche Richtung oder 180°-Wende
    if (queued.length < 3) queued.push({ x, y });
  };
  const togglePause = () => {
    paused = !paused;
    clearTimeout(timer);
    if (!paused) timer = setTimeout(step, speed);
    draw();
  };

  const stage = openStage({
    label: 'Snake', button: L('Beenden', 'Quit'), kind: 'canvas',
    onKey(pressed) {
      const key = pressed.length === 1 ? pressed.toLowerCase() : pressed;
      if (key === 'Escape' || key === 'q') stage.close();
      else if (key === ' ' || key === 'p') togglePause();
      else if (KEYS[key]) turn(...KEYS[key]);
      else return false;
      return true;
    },
    onClose() {
      clearTimeout(timer);
      pad.remove();
      const record = score > best();
      if (record) store.set('snakeBest', score);
      print(esc(t().snakeOver(score, best(), record)));
      emit('snake:score', score);
    },
  });
  const show = lampField(stage.board);
  const pad = addPad(stage.board, turn, togglePause);
  onSwipe(stage.board, turn);

  function draw() {
    const goldLit = gold && (gold.ttl > GOLD_BLINKS || gold.ttl % 2);
    show((x, y) => {
      const cell = { x, y };
      const part = snake.findIndex((p) => same(p, cell));
      if (part >= 0) return part ? LAMP.green : LAMP.white;
      if (goldLit && same(gold, cell)) return LAMP.amber;
      return same(food, cell) ? LAMP.red : '';
    });
    const level = 1 + Math.floor(eaten / 5);
    stage.say(t().snakeScore(score, level, Math.max(best(), score)) + (paused ? `  ${t().snakePaused}` : ''));
  }

  function step() {
    if (queued.length) dir = queued.shift();
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    const hitWall = head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS;
    if (hitWall || snake.slice(0, -1).some((p) => same(p, head))) { stage.close(); return; }
    snake.unshift(head);
    let grow = false;
    if (same(food, head)) {
      score++; eaten++; grow = true;
      speed = Math.max(60, speed - 4);
      food = freeCell();
      if (eaten % 5 === 0) gold = { ...freeCell(), ttl: GOLD_STEPS };
    }
    if (same(gold, head)) { score += 3; grow = true; gold = null; }
    if (!grow) snake.pop();
    if (gold && --gold.ttl <= 0) gold = null;
    draw();
    timer = setTimeout(step, speed);
  }

  print(esc(t().snakeHelp));
  food = freeCell();
  draw();
  timer = setTimeout(step, 400);
}
