import CONFIG from '../config.js';
import { esc, reduceMotion } from '../util.js';
import { L } from '../i18n.js';
import { emit } from '../events.js';
import { services, minecraftServers } from '../state.js';
import { print } from '../modules/shell.js';
import { openStage } from './stage.js';

// =================================================================
// SL — wer sich bei "ls" vertippt, bekommt einen Zug. Die Waggons sind Services und Server.
// =================================================================
const LOCO = [
  '  __          ________',
  ' |  |   __   |  ____  |',
  ' |  |__|  |__| |    | |',
  ' |             |____| |',
  '/|____________________|',
  '   (O)==(O)==(O)  (o)',
];
const LOCO_WIDTH = 23;
const SMOKE = [
  ['     (  ) (@@)   (  )   (@)', '  (@@)  (  )'],
  ['    (@@)   (  ) (@)   (  )', '   (  ) (@)'],
];

function wagon(name) {
  const w = Math.max(name.length + 2, 11);
  const text = name.padStart(Math.floor((w + name.length) / 2)).padEnd(w);
  return [
    `   ${'_'.repeat(w)} `, `  |${' '.repeat(w)}|`, `  |${text}|`, `  |${' '.repeat(w)}|`,
    `==|${'_'.repeat(w)}|`, `    (o)${' '.repeat(w - 8)}(o)  `,
  ];
}

// Lok plus ein Waggon pro Name, alle Zeilen gleich lang
export function buildTrain(names) {
  const wagons = names.map(wagon);
  return LOCO.map((row, i) => row.padEnd(LOCO_WIDTH) + wagons.map((lines) => lines[i]).join(''));
}

// Sichtbarer Ausschnitt, wenn der Zug bei Spalte x beginnt (x darf negativ sein)
export const clip = (rows, x, cols) => rows.map((row) => (x >= 0 ? ' '.repeat(x) + row : row.slice(-x)).slice(0, cols)).join('\n');

export function startTrain() {
  emit('train');
  const names = [CONFIG.host, ...services.map((s) => s.name), ...minecraftServers.map((s) => s.name)].slice(0, 5);
  const train = buildTrain(names);
  if (reduceMotion) { print(esc(train.map((row) => row.slice(0, 80)).join('\n')), 'log-block'); return; }

  const stage = openStage({
    label: L('Ein Zug fährt durch', 'A train passes by'), button: L('Notbremse', 'Emergency brake'),
    onKey: (key) => key === 'Escape' && (stage.close(), true),
  });
  const cols = stage.cols();
  let x = cols, tick = 0;
  stage.every(40, () => {
    stage.board.textContent = clip([...SMOKE[(tick++ >> 3) % 2], ...train], x--, cols);
    if (x >= -train[0].length) return;
    stage.close({ clear: true });
    print(esc(L('Vertippt? Du meintest bestimmt "ls".', 'Typo? You probably meant "ls".')));
  });
}
