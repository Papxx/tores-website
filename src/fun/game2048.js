import { esc, store, onSwipe } from '../util.js';
import { L } from '../i18n.js';
import { emit } from '../events.js';
import { print } from '../modules/shell.js';
import { openStage } from './stage.js';

// =================================================================
// 2048 — gleiche Zahlen zusammenschieben. Die Farben der Kacheln stehen in styles/manual.css.
// =================================================================
const N = 4;
const BEST = 'best2048';
const range = [...Array(N).keys()];

// Feldnummern pro Reihe, in Schieberichtung gelesen
const rows = range.map((y) => range.map((x) => y * N + x));
const cols = range.map((x) => range.map((y) => y * N + x));
const flip = (lines) => lines.map((line) => [...line].reverse());
const LINES = { Left: rows, Right: flip(rows), Up: cols, Down: flip(cols) };
const KEYS = { a: 'Left', d: 'Right', w: 'Up', s: 'Down' };

// Eine Reihe nach vorne schieben. Jede Zahl verschmilzt pro Zug höchstens einmal.
export function slide(line) {
  const tiles = line.filter(Boolean), out = [];
  let gain = 0;
  while (tiles.length) {
    const tile = tiles.shift();
    if (tile !== tiles[0]) { out.push(tile); continue; }
    out.push(tile + tiles.shift());
    gain += out.at(-1);
  }
  return { line: [...out, ...Array(N - out.length).fill(0)], gain };
}

export function move(grid, dir) {
  const next = [...grid];
  let gain = 0;
  for (const cells of LINES[dir]) {
    const result = slide(cells.map((i) => grid[i]));
    gain += result.gain;
    cells.forEach((cell, i) => { next[cell] = result.line[i]; });
  }
  return { grid: next, gain, moved: next.some((v, i) => v !== grid[i]) };
}

export const isStuck = (grid) => Object.keys(LINES).every((dir) => !move(grid, dir).moved);

function addTile(grid) {
  const free = grid.flatMap((v, i) => (v ? [] : [i]));
  return grid.with(free[Math.floor(Math.random() * free.length)], Math.random() < 0.9 ? 2 : 4);
}

const tileHtml = (v) => `<span class="tile"${v ? ` data-value="${v}"` : ''}>${v || ''}</span>`;

export function start2048() {
  let grid = addTile(addTile(Array(N * N).fill(0))), score = 0;
  let best = Number(store.get(BEST)) || 0;

  const draw = () => {
    stage.board.innerHTML = grid.map(tileHtml).join('');
    const top = Math.max(...grid);
    stage.say(L(`Punkte: ${score}  Höchste Zahl: ${top}  Rekord: ${best}`, `Score: ${score}  Highest tile: ${top}  Best: ${best}`));
  };
  const turn = (dir) => {
    const result = move(grid, dir);
    if (!stage.isOpen() || !result.moved) return;
    grid = addTile(result.grid);
    score += result.gain;
    if (score > best) { best = score; store.set(BEST, best); }
    draw();
    emit('2048:tile', Math.max(...grid));
    if (isStuck(grid)) stage.close();
  };

  const stage = openStage({
    label: '2048', button: L('Beenden', 'Quit'), kind: 'div',
    onKey(key) {
      const dir = KEYS[key.toLowerCase()] ?? key;
      if (key === 'Escape' || key === 'q') stage.close();
      else if (LINES[dir]) turn(dir);
      else return false;
      return true;
    },
    onClose() {
      const top = Math.max(...grid);
      print(esc(L(`Vorbei. ${score} Punkte, höchste Zahl: ${top}`, `Game over. ${score} points, highest tile: ${top}`)));
    },
  });
  stage.board.classList.add('tiles');
  onSwipe(stage.board, (dx, dy) => turn(dx ? (dx > 0 ? 'Right' : 'Left') : (dy > 0 ? 'Down' : 'Up')));
  print(esc(L('Pfeiltasten/WASD oder wischen, Esc beendet.', 'Arrow keys/WASD or swipe, Esc quits.')));
  draw();
}
