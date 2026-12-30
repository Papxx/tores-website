import CONFIG from '../config.js';
import { esc } from '../util.js';
import { t, loc, getLang } from '../i18n.js';
import { emit } from '../events.js';
import { services, svcState, minecraftServers, mcState, ghState } from '../state.js';
import { pickRepos } from '../modules/projects.js';
import { sectionIds, goTo } from '../modules/sections.js';
import { print, registerCommand, setPrompt, setCompleter, defaultCompleter } from '../modules/shell.js';
import { getNode, resolve, listDir, readFile, formatPath, complete, isFile, staticFilePaths } from './vfs.js';
import { buildLiveDirs } from './live.js';
import { initExtras, completePing } from './extras.js';

// =================================================================
// DATEISYSTEM IN DER SHELL — ls, cd, cat, pwd, tree, man, htop
// =================================================================
let cwd = [];

// Wird bei jedem Befehl neu gebaut, damit Live-Daten (Server, Repos) stimmen
const fullTree = () => ({
  ...CONFIG.files,
  ...buildLiveDirs({
    user: CONFIG.user, tagline: CONFIG.tagline, hardware: CONFIG.hardware, socials: CONFIG.socials,
    ghState, shownRepos: ghState.status === 'ok' ? pickRepos(ghState.repos) : [],
    services, svcState, minecraftServers, mcState,
  }),
});

// Pfad aus der Eingabe nachschlagen; node ist undefined, wenn es ihn nicht gibt
function lookup(arg = '.') {
  const root = fullTree();
  const segs = resolve(root, cwd, arg);
  return { root, segs, node: getNode(root, segs) };
}

const fail = (text) => print(esc(text), 'err');

// Zum passenden Bereich der Seite springen ("~" = über mich). false, wenn der Ordner keiner ist.
const goToDir = (segs) => segs.length < 2 && goTo(segs[0] ?? 'about');

function ls(arg) {
  const { root, segs, node } = lookup(arg);
  if (!node) { fail(t().fsNoEntry(arg)); return; }
  if (isFile(node)) { print(esc(segs.at(-1))); return; }
  const items = listDir(root, segs);
  if (!items.length && segs[0] === 'minecraft') { print(esc(t().mcNone)); return; }
  print(items.map((e) => {
    const label = esc(e.name + (e.dir ? '/' : ''));
    return !segs.length && sectionIds.includes(e.name) ? `<a href="#${e.name}">${label}</a>` : label;
  }).join('  '));
}

function cd(arg = '~') {
  const { segs, node } = lookup(arg);
  if (!node) { fail(t().noDir(arg)); return; }
  if (isFile(node)) { fail(t().fsNotDir(arg)); return; }
  cwd = segs;
  goToDir(segs);
  setPrompt(formatPath(cwd));
}

function pwd() { print(esc(['/home', CONFIG.user, ...cwd].join('/'))); }

function cat(arg) {
  if (arg === undefined) {
    const [example = '~/about/whoami.txt'] = staticFilePaths(CONFIG.files);
    fail(t().fsCatUsage(example.slice(2)));
    return;
  }
  const { root, segs, node } = lookup(arg);
  if (isFile(node)) {
    print(esc(readFile(root, segs, getLang())), 'log-block');
    emit('fs:read', formatPath(segs));
  } else if (node) {
    if (!goToDir(segs)) fail(t().fsIsDir(arg));
  } else {
    // "cat hardware.txt" ohne echte Datei springt zum Bereich (auch aus Unterordnern)
    const section = /^(.+)\.txt$/.exec(segs.at(-1))?.[1];
    if (!goTo(section)) fail(t().fsNoFile(arg));
  }
}

function tree(arg) {
  const { root, segs, node } = lookup(arg);
  if (!node) { fail(t().fsNoEntry(arg)); return; }
  const lines = [formatPath(segs)];
  const walk = (path, prefix) => listDir(root, path).forEach((e, i, all) => {
    const last = i === all.length - 1;
    lines.push(`${prefix}${last ? '└── ' : '├── '}${e.name}${e.dir ? '/' : ''}`);
    if (e.dir) walk([...path, e.name], prefix + (last ? '    ' : '│   '));
  });
  walk(segs, '');
  print(esc(lines.join('\n')), 'log-block');
}

function man(arg) {
  if (arg === undefined) { fail(t().fsManWhat); return; }
  if (arg.toLowerCase() !== CONFIG.user.toLowerCase()) { fail(t().fsManNone(arg)); return; }
  print(esc(loc(CONFIG.man)), 'log-block');
  emit('man:read');
}

function htop() {
  const secs = Math.floor(performance.now() / 1000);
  const up = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  const w = Math.max(0, ...CONFIG.skills.map((s) => s.name.length)) + 2;
  const rows = CONFIG.skills.map((s) => {
    const level = Math.max(0, Math.min(100, Number(s.level) || 0));
    return `${s.name.padEnd(w)}[${'|'.repeat(Math.round(level / 5)).padEnd(20)}] ${level}%`;
  });
  print(esc([t().fsHtopHead(up, '0.42 0.37 0.31'), ...rows].join('\n')), 'log-block');
}

// Pfade für die Dateibefehle, Namen für ping, sonst die Standard-Vervollständigung
function completer(input) {
  const [cmd, ...args] = input.split(/\s+/);
  const name = cmd.toLowerCase();
  if (args.length && ['cd', 'ls', 'cat', 'tree'].includes(name)) return complete(fullTree(), cwd, args.at(-1));
  if (args.length && name === 'ping') return completePing(args);
  return defaultCompleter(input);
}

export function initFsCommands() {
  Object.entries({ ls, cd, pwd, cat, tree, man, htop }).forEach(([name, fn]) => registerCommand(name, fn));
  initExtras(fullTree);
  setCompleter(completer);
}
