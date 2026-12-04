import { store, esc, reduceMotion } from '../util.js';
import { on } from '../events.js';
import { t, getLang } from '../i18n.js';
import { print, registerCommand } from '../modules/shell.js';
import { THEMES } from '../modules/theme.js';
import { staticFilePaths } from '../fs/vfs.js';
import config from '../config.js';
import { ACHIEVEMENTS } from './list.js';
import { createAchievements } from './core.js';

const TOAST_MS = 4000;
let box = null;

function readList(key) {
  try {
    const arr = JSON.parse(store.get(key));
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}
function addToList(key, value) {
  const arr = readList(key);
  if (!arr.includes(value)) { arr.push(value); store.set(key, JSON.stringify(arr)); }
  return arr;
}

export function showToast(a) {
  if (!box) {
    box = document.createElement('div');
    box.id = 'toasts';
    document.body.appendChild(box);
  }
  const L = a[getLang()];
  const el = document.createElement('div');
  el.className = 'toast' + (reduceMotion ? ' no-anim' : '');
  el.setAttribute('role', 'status');
  el.innerHTML = `<span class="toast-head">${esc(t().achToast)}</span><span class="toast-title">${esc(L.title)}</span><span class="toast-desc">${esc(L.desc)}</span>`;
  box.appendChild(el);
  setTimeout(() => el.remove(), TOAST_MS);
}

export function initAchievements() {
  const ach = createAchievements(store, showToast);

  const map = {
    'cmd:sudo': 'sudo', 'cmd:rm': 'rm', konami: 'konami', matrix: 'matrix',
    'skin:wave': 'wave', 'crt:on': 'crt', 'man:page': 'manPage',
    'help:ask': 'helpBot', 'boot:full': 'bootWatched',
  };
  for (const [ev, id] of Object.entries(map)) on(ev, () => ach.unlock(id));

  on('snake:score', (score) => { if (score >= 20) ach.unlock('snake20'); });
  // Das beim Start aktive Theme zählt als ausprobiert (sonst bliebe Standard-Grün ewig offen)
  const startTheme = store.get('theme');
  addToList('themesTried', THEMES.includes(startTheme) ? startTheme : 'green');
  on('theme', (name) => {
    const tried = addToList('themesTried', name);
    if (THEMES.every((x) => tried.includes(x))) ach.unlock('allThemes');
  });
  on('fs:read', (path) => {
    const read = addToList('fsRead', path);
    if (staticFilePaths(config.files).every((p) => read.includes(p))) ach.unlock('readAll');
  });

  registerCommand('achievements', (arg) => {
    if (arg === 'reset') {
      ach.reset();
      store.set('fsRead', '[]');
      store.set('themesTried', '[]');
      print(esc(t().achReset));
      return;
    }
    const lang = getLang();
    print(esc(t().achHeader(ach.unlocked().length, ACHIEVEMENTS.length)), 'log-block');
    for (const a of ACHIEVEMENTS) {
      const L = a[lang];
      const got = ach.has(a.id);
      if (got) print(esc(`[x] ${L.title} — ${L.desc}`));
      else if (a.hidden) print(esc(`[ ] ??? — ${L.hint}`));
      else print(esc(`[ ] ${L.title} — ${L.desc}`));
    }
  });
}
