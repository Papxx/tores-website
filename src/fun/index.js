import { esc } from '../util.js';
import { t, L } from '../i18n.js';
import { emit } from '../events.js';
import { print, registerCommand } from '../modules/shell.js';
import { initStage } from './stage.js';

// =================================================================
// SPIELEREIEN — Lampenfeld und Zusatzbefehle. Alles Größere wird erst beim ersten Aufruf geladen
// Zusätzliche Befehle, die nicht in "help" stehen, sind Absicht.
// =================================================================
const lazy = (name, load) => (...args) => load(args).catch((e) => console.warn(`${name}:`, e));

const vim = lazy('vim', () => import('./vim.js').then((m) => m.startVim()));

// rm -rf / (auch ~, *, .): Löschen mit Ansage. Alles andere wird abgelehnt.
export function isWipe(args) {
  const flags = args.filter((a) => a.startsWith('-')).join('').toLowerCase();
  return flags.includes('r') && flags.includes('f') && args.some((a) => /^(~?\/?\*?|\.)$/.test(a));
}

function rm(...args) {
  emit('cmd:rm');
  if (!isWipe(args)) { print(esc(t().rm), 'err'); return; }
  import('./panic.js').then((m) => m.startPanic()).catch((e) => console.warn('rm:', e));
}

const SANDWICH = 'make me a sandwich';
function make(...args) {
  if (`make ${args.join(' ')}`.toLowerCase() === SANDWICH) print(esc(L('Was? Mach dir selber eins.', 'What? Make it yourself.')));
  else print(esc(L('make: *** Keine Ziele angegeben. Schluss.', 'make: *** No targets specified. Stop.')), 'err');
}

function sudo(...args) {
  emit('cmd:sudo');
  if (args.join(' ').toLowerCase() === SANDWICH) print('Okay.');
  else if (args[0]?.toLowerCase() === 'rm' && isWipe(args.slice(1))) rm(...args.slice(1));
  else print(esc(t().sudo), 'err');
}

export function initFun() {
  initStage();
  Object.entries({
    snake: lazy('snake', () => import('./snake.js').then((m) => m.startSnake())),
    sl: lazy('sl', () => import('./train.js').then((m) => m.startTrain())),
    donut: lazy('donut', () => import('./donut.js').then((m) => m.startDonut())),
    2048: lazy('2048', () => import('./game2048.js').then((m) => m.start2048())),
    vim, vi: vim, nvim: vim,
    emacs() { print(esc(L('emacs: Tolles Betriebssystem, nur ein guter Editor fehlt. Probier vim.', 'emacs: great operating system, just lacks a good editor. Try vim.'))); },
    rm, sudo, make,
  }).forEach(([name, fn]) => registerCommand(name, fn));
}
