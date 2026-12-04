import { $, esc, store, reduceMotion } from '../util.js';
import { t, getLang, setLang } from '../i18n.js';
import { emit } from '../events.js';
import { svcState, mcState } from '../state.js';
import { services } from './services.js';
import { minecraftServers } from './minecraft.js';
import { sectionIds, goTo } from './sections.js';
import { THEMES, setTheme } from './theme.js';
import { startMatrix } from './matrix.js';
import { startSnake } from './snake.js';

// =================================================================
// SHELL — die Eingabe unten auf der Seite funktioniert wirklich
// =================================================================
export const shellLog = $('shell-log');
export const shellInput = $('shell-input');
const shellHistory = [];
let historyIndex = 0;

// Prompt der Eingabezeile ("~" ergibt "~$")
let promptPath = '~';
export function setPrompt(path) {
  promptPath = String(path);
  $('shell-form').querySelector('.cmd').textContent = `${promptPath}$`;
}

export function print(html, cls = '') {
  const line = document.createElement('div');
  line.className = `log-line ${cls}`;
  line.innerHTML = html;
  shellLog.appendChild(line);
  while (shellLog.children.length > 60) shellLog.firstChild.remove();
}

function dotHtml(status) {
  const color = status === 'online' ? 'var(--accent)' : status === 'offline' ? 'var(--red)' : 'var(--text-faint)';
  return `<span style="color:${color}">●</span>`;
}

export const commands = {
  help() {
    const rows = t().shellHelp;
    const w = Math.max(...rows.filter(r => r[1]).map(r => r[0].length)) + 2;
    print(rows.map(([c, d]) => d ? `<span class="k">${esc(c.padEnd(w))}</span>${esc(d)}` : `<span class="k">${esc(c)}</span>`).join('\n'), 'log-block');
  },
  ls() {
    print(sectionIds.map(id => `<a href="#${id}">${id}/</a>`).join('  '));
  },
  cd(arg) { if (!goTo(arg)) print(esc(t().noDir(arg)), 'err'); },
  cat(arg) { if (!goTo(arg)) print(esc(t().noDir(arg)), 'err'); },
  whoami() { print(`max\n${esc(t().tagline)}`); },
  neofetch() { goTo('hardware'); },
  date() { print(esc(new Date().toLocaleString(t().locale, { dateStyle: 'full', timeStyle: 'medium' }))); },
  echo(...args) { print(esc(args.join(' '))); },
  status() {
    const tr = t();
    const lines = [
      ...services.map((s, i) => `${dotHtml(svcState[i].status)} ${esc(s.name.padEnd(16))}${tr[svcState[i].status]}${svcState[i].ms != null ? `  ${svcState[i].ms} ms` : ''}`),
      ...minecraftServers.map((s, i) => {
        const st = mcState[i];
        const extra = st.status === 'online' ? `  ${tr.players(st.data?.players?.online ?? 0, st.data?.players?.max ?? 0)}` : '';
        return `${dotHtml(st.status)} ${esc(s.name.padEnd(16))}${tr[st.status]}${extra}`;
      }),
    ];
    print(lines.join('\n'), 'log-block');
  },
  mc() {
    minecraftServers.forEach(s => {
      const addr = `${s.host}:${s.port}`;
      print(`${esc(s.name.padEnd(16))}<span class="k">${esc(addr)}</span><button class="copy-btn" type="button" data-copy="${esc(addr)}">${t().copy}</button>`);
    });
  },
  lang(arg) {
    const next = arg === 'de' || arg === 'en' ? arg : (getLang() === 'de' ? 'en' : 'de');
    setLang(next);
    print(esc(t().langSet));
  },
  clear() { shellLog.innerHTML = ''; },
  sudo() { print(esc(t().sudo), 'err'); emit('cmd:sudo'); },
  rm() { print(esc(t().rm), 'err'); emit('cmd:rm'); },
  exit() { print(esc(t().exit)); },
  theme(arg) {
    if (!arg) { print(esc(t().themeList(store.get('theme') || 'green'))); return; }
    if (!THEMES.includes(arg)) { print(esc(t().themeUsage), 'err'); return; }
    setTheme(arg);
    print(esc(t().themeSet(arg)));
  },
  crt() {
    const on = !document.documentElement.classList.contains('crt');
    document.documentElement.classList.toggle('crt', on);
    store.set('crt', on ? '1' : '0');
    print(esc(on ? t().crtOn : t().crtOff));
    if (on) emit('crt:on');
  },
  matrix() { startMatrix(); },
  snake() { startSnake(); },
};
commands.ip = commands.mc;
commands.logout = commands.exit;
sectionIds.forEach(id => { commands[id] = () => goTo(id); });

// Befehle, die bei der Tab-Vervollständigung nicht angeboten werden
const hiddenCommands = new Set();

// Neuen Befehl anmelden. Ein Befehl mit gleichem Namen wird ersetzt.
export function registerCommand(name, fn, { hidden = false } = {}) {
  const key = String(name).toLowerCase();
  commands[key] = fn;
  if (hidden) hiddenCommands.add(key); else hiddenCommands.delete(key);
}

// Standard: erstes Wort = Befehle, danach = Bereiche
export const defaultCompleter = (input) => {
  const parts = input.split(/\s+/);
  const last = parts[parts.length - 1].toLowerCase();
  const pool = parts.length === 1 ? Object.keys(commands).filter(c => !hiddenCommands.has(c)) : sectionIds;
  return pool.filter(c => c.startsWith(last));
};
let completer = defaultCompleter;

// Tab-Vervollständigung ersetzen: fn(eingabe) gibt die passenden Kandidaten für das letzte Wort zurück
export function setCompleter(fn) { completer = typeof fn === 'function' ? fn : defaultCompleter; }

export function runCommand(input) {
  const line = input.trim();
  print(`<span class="user">max@homelab</span> <span class="cmd">${esc(promptPath)}$ ${esc(line)}</span>`);
  if (!line) return;
  const [cmd, ...args] = line.split(/\s+/);
  const fn = commands[cmd.toLowerCase()];
  if (fn) fn(...args);
  else print(esc(t().notFound(cmd)), 'err');
}

export function initShell() {
  $('shell-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const value = shellInput.value;
    if (value.trim()) shellHistory.push(value.trim());
    historyIndex = shellHistory.length;
    shellInput.value = '';
    runCommand(value);
  });

  shellInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && shellHistory.length) {
      e.preventDefault();
      historyIndex = Math.max(0, historyIndex - 1);
      shellInput.value = shellHistory[historyIndex];
    } else if (e.key === 'ArrowDown' && shellHistory.length) {
      e.preventDefault();
      historyIndex = Math.min(shellHistory.length, historyIndex + 1);
      shellInput.value = shellHistory[historyIndex] ?? '';
    } else if (e.key === 'Tab' && shellInput.value) {
      // Tab-Vervollständigung für Befehle und Bereiche
      const parts = shellInput.value.split(/\s+/);
      const matches = completer(shellInput.value);
      if (matches.length === 1) {
        e.preventDefault();
        parts[parts.length - 1] = matches[0];
        // Ordner enden auf "/": ohne Leerzeichen, damit man weitertippen kann
        shellInput.value = parts.join(' ') + (matches[0].endsWith('/') ? '' : ' ');
      } else if (matches.length > 1) {
        e.preventDefault();
        print(matches.join('  '));
      }
    } else if (e.key === 'Escape') {
      shellInput.blur();
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      commands.clear();
    }
  });

  // "/" springt von überall zur Shell
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || document.activeElement?.isContentEditable) return;
    e.preventDefault();
    shellInput.focus({ preventScroll: true });
    $('shell').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  });
}

// =================================================================
// BOOT — "whoami" wird beim ersten Besuch pro Sitzung getippt
// =================================================================
export function boot() {
  let seen = false;
  try { seen = sessionStorage.getItem('booted') === '1'; } catch {}
  if (reduceMotion || seen) return;
  try { sessionStorage.setItem('booted', '1'); } catch {}

  const root = document.documentElement;
  const cmdEl = $('boot-cmd');
  const word = 'whoami';
  let n = 0;
  root.classList.add('booting');
  cmdEl.textContent = '~$ ';

  let revealed = false;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    cmdEl.textContent = `~$ ${word}`;
    root.classList.add('printing');
    root.classList.remove('booting');
    // Banner Zeile für Zeile ausgeben, danach den Rest
    const steps = [...document.querySelectorAll('.banner .row'), ...document.querySelectorAll('.after-banner')];
    steps.forEach((el, i) => setTimeout(() => {
      el.classList.add('shown');
      if (i === steps.length - 1) root.classList.remove('printing');
    }, i * 50));
  };
  const safety = setTimeout(reveal, 2500); // falls etwas hängt, nie leer bleiben

  setTimeout(function type() {
    if (n < word.length) {
      cmdEl.textContent = `~$ ${word.slice(0, ++n)}`;
      setTimeout(type, 55 + Math.random() * 45);
    } else {
      setTimeout(() => { clearTimeout(safety); reveal(); }, 180);
    }
  }, 250);
}
