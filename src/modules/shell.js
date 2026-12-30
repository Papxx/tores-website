import CONFIG from '../config.js';
import { $, esc, store, session, hasKeyboard } from '../util.js';
import { t, L, setLang } from '../i18n.js';
import { services, svcState, minecraftServers, mcState, mcAddress, mcPlayers } from '../state.js';
import { sectionIds, goTo } from './sections.js';
import { THEMES, setTheme, setCrt, isCrt } from './theme.js';
import { on } from '../events.js';
import { openDrawer, closeDrawer } from './drawer.js';

// =================================================================
// SHELL — der Drucker in der Schublade nimmt echte Befehle an (Taste / oder Schalter auf "Hand")
// ls, cd, cat und Co. kommen aus fs/commands.js, die Spielereien aus fs/extras.js und fun/
// =================================================================
const shellLog = $('shell-log');
export const shellInput = $('shell-input');

const MAX_LINES = 80;

// Prompt der Eingabezeile ("~" ergibt "~$")
let promptPath = '~';
export function setPrompt(path) {
  promptPath = path;
  $('shell-form').querySelector('.cmd').textContent = `${promptPath}$`;
}

export function print(html, cls = '') {
  const line = document.createElement('div');
  line.className = `log-line ${cls}`;
  line.innerHTML = html;
  shellLog.appendChild(line);
  while (shellLog.children.length > MAX_LINES) shellLog.firstChild.remove();
  shellLog.scrollTop = shellLog.scrollHeight;
}

// --- Verlauf: überlebt einen Reload, ohne direkte Wiederholungen ---
const HISTORY_KEY = 'shell-history';
const HISTORY_MAX = 50;
const savedHistory = session.getJson(HISTORY_KEY);
export const shellHistory = Array.isArray(savedHistory) ? savedHistory.map(String) : [];
let historyIndex = shellHistory.length;

function remember(line) {
  if (line && line !== shellHistory.at(-1)) {
    shellHistory.push(line);
    if (shellHistory.length > HISTORY_MAX) shellHistory.shift();
    session.setJson(HISTORY_KEY, shellHistory);
  }
  historyIndex = shellHistory.length;
}

// --- Befehle ---
const statusRow = (name, { status }, extra) =>
  `<span class="dot ${status}">●</span> ${esc(name.padEnd(16))}${t()[status]}${extra ? `  ${esc(extra)}` : ''}`;

export const commands = {
  help() {
    const rows = t().shellHelp;
    const w = Math.max(...rows.filter(([, desc]) => desc).map(([cmd]) => cmd.length)) + 2;
    print(rows.map(([cmd, desc]) => `<span class="k">${esc(desc ? cmd.padEnd(w) : cmd)}</span>${esc(desc)}`).join('\n'), 'log-block');
  },
  whoami() { print(`${esc(CONFIG.user)}\n${esc(t().tagline)}`); },
  neofetch() { goTo('hardware'); },
  date() { print(esc(new Date().toLocaleString(t().locale, { dateStyle: 'full', timeStyle: 'medium' }))); },
  echo(...args) { print(esc(args.join(' '))); },
  status() {
    print([
      ...services.map((s, i) => statusRow(s.name, svcState[i], svcState[i].ms != null && `${svcState[i].ms} ms`)),
      ...minecraftServers.map((s, i) => {
        const { online, max } = mcPlayers(i);
        return statusRow(s.name, mcState[i], mcState[i].status === 'online' && t().players(online, max));
      }),
    ].join('\n'), 'log-block');
  },
  mc() {
    if (!minecraftServers.length) { print(esc(t().mcNone)); return; }
    minecraftServers.forEach((s) => {
      const addr = esc(mcAddress(s));
      print(`${esc(s.name.padEnd(16))}<span class="k">${addr}</span><button class="copy-btn" type="button" data-copy="${addr}">${t().copy}</button>`);
    });
  },
  lang(arg) {
    setLang(['de', 'en'].includes(arg) ? arg : L('en', 'de'));
    print(esc(t().langSet));
  },
  clear() { shellLog.innerHTML = ''; },
  exit() { print(esc(t().exit)); closeDrawer(); },
  theme(arg) {
    if (!arg) { print(esc(t().themeList(store.get('theme') || 'green'))); return; }
    if (!THEMES.includes(arg)) { print(esc(t().themeUsage), 'err'); return; }
    setTheme(arg);
    print(esc(t().themeSet(arg)));
  },
  crt() {
    setCrt(!isCrt());
    print(esc(isCrt() ? t().crtOn : t().crtOff));
  },
  // Wird erst beim ersten Aufruf geladen
  matrix() { import('./matrix.js').then((m) => m.startMatrix()).catch((e) => console.warn('Matrix:', e)); },
};
commands.ip = commands.mc;
commands.logout = commands.exit;
sectionIds.forEach((id) => { commands[id] = () => goTo(id); });

// Neuen Befehl anmelden. Ein Befehl mit gleichem Namen wird ersetzt.
export function registerCommand(name, fn) { commands[name] = fn; }

// --- Tab-Vervollständigung ---
// Standard: erstes Wort = Befehle, danach = Bereiche
export function defaultCompleter(input) {
  const parts = input.split(/\s+/);
  const last = parts.at(-1).toLowerCase();
  return (parts.length === 1 ? Object.keys(commands) : sectionIds).filter((c) => c.startsWith(last));
}
let completer = defaultCompleter;

// Tab-Vervollständigung ersetzen: fn(eingabe) gibt die passenden Kandidaten für das letzte Wort zurück
export function setCompleter(fn) { completer = fn; }

function completeInput() {
  const matches = completer(shellInput.value);
  if (matches.length > 1) print(esc(matches.join('  ')));
  if (matches.length === 1) {
    const words = [...shellInput.value.split(/\s+/).slice(0, -1), matches[0]];
    // Ordner enden auf "/": ohne Leerzeichen, damit man weitertippen kann
    shellInput.value = words.join(' ') + (matches[0].endsWith('/') ? '' : ' ');
  }
  return matches.length > 0;
}

export function runCommand(input) {
  const line = input.trim();
  print(`<span class="user">${esc(CONFIG.prompt)}</span> <span class="cmd">${esc(promptPath)}$ ${esc(line)}</span>`);
  if (!line) return;
  const [cmd, ...args] = line.split(/\s+/);
  const name = cmd.toLowerCase();
  if (Object.hasOwn(commands, name)) commands[name](...args);
  else print(esc(t().notFound(cmd)), 'err');
}

// Beim ersten Öffnen steht oben auf dem Papier das Banner aus der Config
let greeted = false;
function greet() {
  if (greeted) return;
  greeted = true;
  if (CONFIG.banner.length) print(esc(CONFIG.banner.join('\n')), 'banner');
  print(esc(t().handHello));
}

// Auf Touchgeräten nicht von selbst ins Feld springen, sonst verdeckt die Tastatur die Schublade
const focusInput = () => { if (hasKeyboard()) shellInput.focus({ preventScroll: true }); };

export function initShell() {
  on('drawer:open', () => { greet(); focusInput(); });
  document.addEventListener('click', (e) => {
    const cmd = e.target.closest('[data-cmd]')?.dataset.cmd;
    if (cmd) runCommand(cmd);
  });

  $('shell-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const { value } = shellInput;
    remember(value.trim());
    shellInput.value = '';
    runCommand(value);
  });

  shellInput.addEventListener('keydown', (e) => {
    if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && shellHistory.length) {
      e.preventDefault();
      const next = historyIndex + (e.key === 'ArrowUp' ? -1 : 1);
      historyIndex = Math.min(shellHistory.length, Math.max(0, next));
      shellInput.value = shellHistory[historyIndex] ?? '';
    } else if (e.key === 'Tab' && shellInput.value) {
      // ohne Treffer springt Tab wie gewohnt zum nächsten Element
      if (completeInput()) e.preventDefault();
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      commands.clear();
    }
  });

  // "/" öffnet die Schublade von überall
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = document.activeElement;
    if (el?.matches('input, textarea') || el?.isContentEditable) return;
    e.preventDefault();
    openDrawer();
    shellInput.focus({ preventScroll: true });
  });
}
