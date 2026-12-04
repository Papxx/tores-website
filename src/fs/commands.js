import CONFIG from '../config.js';
import { esc } from '../util.js';
import { t, getLang, translations } from '../i18n.js';
import { emit } from '../events.js';
import { svcState, mcState, ghState } from '../state.js';
import { services } from '../modules/services.js';
import { minecraftServers } from '../modules/minecraft.js';
import { socials } from '../modules/socials.js';
import { pickRepos } from '../modules/projects.js';
import { sectionIds, goTo } from '../modules/sections.js';
import { print, registerCommand, setPrompt, setCompleter, defaultCompleter } from '../modules/shell.js';
import { getNode, resolve, listDir, readFile, formatPath, complete, isFile } from './vfs.js';
import { buildLiveDirs } from './live.js';

// =================================================================
// DATEISYSTEM IN DER SHELL — ls, cd, cat, pwd, tree, man, htop
// =================================================================
let cwd = [];

// Wird bei jedem Befehl neu gebaut, damit Live-Daten (Server, Repos) stimmen
export function fullTree() {
  const live = buildLiveDirs({
    ghState,
    shownRepos: ghState.status === 'ok' ? pickRepos(ghState.repos) : [],
    svcState, services, minecraftServers, mcState,
    hardware: CONFIG.hardware, socials,
    tagline: { de: translations.de.tagline, en: translations.en.tagline },
  });
  return { ...CONFIG.files, ...live };
}

const isSectionDir = (tree, segs) => segs.length === 1 && sectionIds.includes(segs[0]) && !isFile(tree[segs[0]]) && !!tree[segs[0]];
const pathArg = (arg) => (arg === undefined || arg === '' ? '.' : arg);

function ls(arg) {
  const tree = fullTree();
  const segs = resolve(tree, cwd, pathArg(arg));
  const node = getNode(tree, segs);
  if (node === undefined) { print(esc(t().fsNoEntry(arg)), 'err'); return; }
  if (isFile(node)) { print(esc(segs[segs.length - 1])); return; }
  const items = listDir(tree, segs);
  if (!items.length && segs[0] === 'minecraft') { print(esc(t().mcNone)); return; }
  print(items.map((e) => {
    const label = esc(e.name + (e.dir ? '/' : ''));
    return segs.length === 0 && sectionIds.includes(e.name) ? `<a href="#${e.name}">${label}</a>` : label;
  }).join('  '));
}

function cd(arg) {
  const tree = fullTree();
  if (arg === undefined || arg === '~') { cwd = []; goTo('about'); setPrompt(formatPath(cwd)); return; }
  const segs = resolve(tree, cwd, arg);
  const node = getNode(tree, segs);
  if (node === undefined) { print(esc(t().noDir(arg)), 'err'); return; }
  if (isFile(node)) { print(esc(t().fsNotDir(arg)), 'err'); return; }
  cwd = segs;
  if (!segs.length) goTo('about');
  else if (isSectionDir(tree, segs)) goTo(segs[0]);
  setPrompt(formatPath(cwd));
}

function pwd() { print(esc('/home/max' + (cwd.length ? '/' + cwd.join('/') : ''))); }

function cat(arg) {
  if (arg === undefined) { print(esc(t().fsCatUsage), 'err'); return; }
  const tree = fullTree();
  const segs = resolve(tree, cwd, arg);
  const node = getNode(tree, segs);
  if (isFile(node)) {
    print(esc(readFile(tree, segs, getLang())), 'log-block');
    emit('fs:read', formatPath(segs));
    return;
  }
  if (!segs.length) { goTo('about'); return; }
  if (node === undefined) {
    // "cat hardware.txt" ohne echte Datei: wie früher zum Bereich springen (auch aus Unterordnern)
    const m = segs.length >= 1 && /^(.+)\.txt$/.exec(segs[segs.length - 1]);
    if (m && sectionIds.includes(m[1])) { goTo(m[1]); return; }
    print(esc(t().fsNoFile(arg)), 'err');
    return;
  }
  if (isSectionDir(tree, segs)) { goTo(segs[0]); return; }
  print(esc(t().fsIsDir(arg)), 'err');
}

function tree(arg) {
  const root = fullTree();
  const segs = resolve(root, cwd, pathArg(arg));
  const node = getNode(root, segs);
  if (node === undefined) { print(esc(t().fsNoEntry(arg)), 'err'); return; }
  const lines = [formatPath(segs)];
  const walk = (s, prefix) => {
    const items = listDir(root, s);
    items.forEach((e, i) => {
      const last = i === items.length - 1;
      lines.push(`${prefix}${last ? '└── ' : '├── '}${e.name}${e.dir ? '/' : ''}`);
      if (e.dir) walk([...s, e.name], prefix + (last ? '    ' : '│   '));
    });
  };
  if (!isFile(node)) walk(segs, '');
  print(esc(lines.join('\n')), 'log-block');
}

function man(arg) {
  if (arg === undefined) { print(esc(t().fsManWhat), 'err'); return; }
  if (arg.toLowerCase() !== 'max') { print(esc(t().fsManNone(arg)), 'err'); return; }
  print(esc(CONFIG.man[getLang()]), 'log-block');
  emit('man:page');
}

function htop() {
  const secs = Math.floor((typeof performance !== 'undefined' ? performance.now() : 0) / 1000);
  const up = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  const w = Math.max(0, ...CONFIG.skills.map((s) => s.name.length)) + 2;
  const rows = CONFIG.skills.map((s) => {
    const lvl = Math.max(0, Math.min(100, Number(s.level) || 0));
    const n = Math.round((lvl / 100) * 20);
    return `${s.name.padEnd(w)}[${'|'.repeat(n)}${' '.repeat(20 - n)}] ${lvl}%`;
  });
  print(esc([t().fsHtopHead(up, '0.42 0.37 0.31'), ...rows].join('\n')), 'log-block');
}

const FS_COMPLETE = new Set(['cd', 'ls', 'cat', 'tree']);

export function initFsCommands() {
  registerCommand('ls', ls);
  registerCommand('cd', cd);
  registerCommand('pwd', pwd);
  registerCommand('cat', cat);
  registerCommand('tree', tree);
  registerCommand('man', man);
  registerCommand('htop', htop);
  setCompleter((input) => {
    const parts = input.split(/\s+/);
    if (parts.length === 1 || !FS_COMPLETE.has(parts[0].toLowerCase())) return defaultCompleter(input);
    return complete(fullTree(), cwd, parts[parts.length - 1]);
  });
}
