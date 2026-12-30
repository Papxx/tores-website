import { esc, pickOne } from '../util.js';
import { t, L, getLang } from '../i18n.js';
import { JOKES } from '../jokes.js';
import { services, svcState, minecraftServers, mcState } from '../state.js';
import { checkService } from '../modules/services.js';
import { checkMinecraft } from '../modules/minecraft.js';
import { print, registerCommand, shellHistory } from '../modules/shell.js';
import { listFiles } from './vfs.js';

// =================================================================
// EXTRAS IN DER SHELL — find, ping, fortune, cowsay, history
// =================================================================

// --- find: Dateinamen und Inhalte durchsuchen (rein, ohne DOM) ---
// Rückgabe: Treffer { path, line }. Passt nur der Dateiname, ist line leer.
const MAX_HITS = 20;
export function searchTree(tree, query, lang) {
  const q = query.toLowerCase();
  const has = (text) => text.toLowerCase().includes(q);
  return listFiles(tree).flatMap(({ name, path, node }) => {
    const hits = node[lang].split('\n').filter(has).map((line) => ({ path, line: line.trim() }));
    return !hits.length && has(name) ? [{ path, line: '' }] : hits;
  }).slice(0, MAX_HITS);
}

function find(tree, query) {
  if (!query) { print(esc(t().findUsage), 'err'); return; }
  const hits = searchTree(tree, query, getLang());
  if (!hits.length) { print(esc(t().findNone(query))); return; }
  print(hits.map(({ path, line }) => `<span class="k">${esc(path)}</span>${line && `: ${esc(line)}`}`).join('\n'), 'log-block');
}

// --- ping: einen Service oder Minecraft-Server neu prüfen ---
// Bei Minecraft gibt es keine Zeit, weil die Prüfung über eine fremde API läuft
const pingTargets = () => [
  ...services.map(({ name }, i) => ({ name, check: () => checkService(i).then(() => svcState[i]) })),
  ...minecraftServers.map(({ name }, i) => ({ name, check: () => checkMinecraft(i).then(() => mcState[i]) })),
];

async function ping(...args) {
  const targets = pingTargets();
  const wanted = args.join(' ').toLowerCase();
  if (!wanted) { print(esc(t().pingUsage(targets.map((x) => x.name).join(', '))), 'err'); return; }
  const target = targets.find((x) => x.name.toLowerCase() === wanted)
    ?? targets.find((x) => x.name.toLowerCase().startsWith(wanted));
  if (!target) { print(esc(t().pingNone(args.join(' '))), 'err'); return; }
  const state = await target.check();
  if (state?.status === 'online') print(esc(t().pingReply(target.name, state.ms)));
  else print(esc(t().pingTimeout(target.name)), 'err');
}

// Namen können Leerzeichen enthalten, ergänzt wird aber nur das letzte Wort: schon Getipptes abschneiden
export function completePing(words) {
  const typed = words.join(' ').toLowerCase();
  const done = typed.length - words.at(-1).length;
  return pingTargets().filter((x) => x.name.toLowerCase().startsWith(typed)).map((x) => x.name.slice(done));
}

// --- fortune und cowsay ---
const fortune = () => L(...pickOne(JOKES));

const BUBBLE_WIDTH = 36;
const COW = String.raw`
        \   ^__^
         \  (oo)\_______
            (__)\       )\/\
                ||----w |
                ||     ||`;

// Umbruch nach Wörtern, zu lange Wörter werden zerteilt
function wrapText(text) {
  const words = text.split(/\s+/).flatMap((word) => word.match(new RegExp(`.{1,${BUBBLE_WIDTH}}`, 'gu')) ?? []);
  const lines = [''];
  for (const word of words) {
    const joined = `${lines.at(-1)} ${word}`.trim();
    if (!lines.at(-1) || joined.length <= BUBBLE_WIDTH) lines[lines.length - 1] = joined;
    else lines.push(word);
  }
  return lines;
}

export function cowsay(text) {
  const lines = wrapText(text);
  const w = Math.max(...lines.map((l) => l.length));
  const edges = (i) => {
    if (lines.length === 1) return '<>';
    if (i === 0) return '/\\';
    return i === lines.length - 1 ? '\\/' : '||';
  };
  const bubble = lines.map((line, i) => `${edges(i)[0]} ${line.padEnd(w)} ${edges(i)[1]}`);
  return [` ${'_'.repeat(w + 2)}`, ...bubble, ` ${'-'.repeat(w + 2)}`].join('\n') + COW;
}

// getTree liefert den aktuellen Dateibaum samt Live-Ordnern
export function initExtras(getTree) {
  registerCommand('find', (...words) => find(getTree(), words.join(' ')));
  registerCommand('ping', ping);
  registerCommand('fortune', () => print(esc(fortune())));
  registerCommand('cowsay', (...words) => print(esc(cowsay(words.join(' ') || fortune())), 'log-block'));
  registerCommand('history', () => {
    print(esc(shellHistory.map((line, i) => `${String(i + 1).padStart(4)}  ${line}`).join('\n')), 'log-block');
  });
}
