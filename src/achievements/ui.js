import CONFIG from '../config.js';
import { $, store, esc, reduceMotion } from '../util.js';
import { on } from '../events.js';
import { t, getLang, onLangChange } from '../i18n.js';
import { print, registerCommand } from '../modules/shell.js';
import { THEMES } from '../modules/theme.js';
import { relayout } from '../modules/wall.js';
import { staticFilePaths } from '../fs/vfs.js';
import { ACHIEVEMENTS } from './list.js';
import { createAchievements } from './core.js';

// =================================================================
// ERFOLGE — Ereignisse freischalten, Leuchtmeldetafel, Hinweis einblenden, Befehl "achievements"
// =================================================================
const TOAST_MS = 4000;
const TEST_MS = 2200, TEST_STEP_MS = 40;

// Ereignis → Erfolg. Alles, was mehr als ein Ereignis braucht, steht in initAchievements.
const UNLOCKS = {
  'cmd:sudo': 'sudo', 'cmd:rm': 'rm', konami: 'konami', matrix: 'matrix',
  'skin:wave': 'wave', 'crt:on': 'crt', 'man:read': 'manual',
  'help:ask': 'helpBot', 'boot:full': 'bootWatched',
  train: 'train', 'vim:quit': 'vim', panic: 'panic',
};

// Gespeicherte Liste ohne Doppelte erweitern und zurückgeben
function addToList(key, value) {
  const saved = store.getJson(key);
  const list = [...new Set([...(Array.isArray(saved) ? saved : []), value])];
  store.setJson(key, list);
  return list;
}

let box = null;
function showToast(achievement) {
  if (!box) {
    box = document.createElement('div');
    box.id = 'toasts';
    document.body.appendChild(box);
  }
  const { title, desc } = achievement[getLang()];
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span class="toast-head">${esc(t().achToast)}</span><span class="toast-title">${esc(title)}</span><span class="toast-desc">${esc(desc)}</span>`;
  box.appendChild(el);
  setTimeout(() => el.remove(), TOAST_MS);
}

// --- Leuchtmeldetafel: ein Fenster pro Erfolg, freigeschaltete leuchten ---
function windowHtml(a, lit) {
  const { title, desc, hint } = a[getLang()];
  const secret = a.hidden && !lit;
  return `<li class="window${lit ? ' on' : ''}"><b>${esc(secret ? t().achSecret : title)}</b>${esc(secret ? hint : desc)}</li>`;
}

let testTimers = [];
function drawBoard(ach) {
  testTimers.forEach(clearTimeout);
  testTimers = [];
  $('awards-summary').textContent = t().achSummary(ach.unlocked().length, ACHIEVEMENTS.length);
  $('awards-board').innerHTML = `${ACHIEVEMENTS.map((a) => windowHtml(a, ach.has(a.id))).join('')}
    <li class="test"><button class="key" type="button">${t().achTest}</button></li>`;
  relayout();
}

// Lampentest: alle Fenster leuchten nacheinander auf, danach gilt wieder der echte Stand
function lampTest(ach) {
  testTimers.forEach(clearTimeout);
  const windows = [...$('awards-board').querySelectorAll('.window')];
  testTimers = [
    ...windows.map((el, i) => setTimeout(() => el.classList.add('on'), reduceMotion ? 0 : i * TEST_STEP_MS)),
    setTimeout(() => ACHIEVEMENTS.forEach((a, i) => windows[i].classList.toggle('on', ach.has(a.id))), TEST_MS),
  ];
}

function printList(ach) {
  print(esc(t().achHeader(ach.unlocked().length, ACHIEVEMENTS.length)), 'log-block');
  for (const a of ACHIEVEMENTS) {
    const { title, desc, hint } = a[getLang()];
    const got = ach.has(a.id);
    print(esc(`[${got ? 'x' : ' '}] ${a.hidden && !got ? `???: ${hint}` : `${title}: ${desc}`}`));
  }
}

export function initAchievements() {
  const ach = createAchievements(store, (a) => { showToast(a); drawBoard(ach); });
  onLangChange(() => drawBoard(ach)); // zeichnet auch beim Start
  $('awards-board').addEventListener('click', (e) => { if (e.target.closest('.test button')) lampTest(ach); });
  for (const [event, id] of Object.entries(UNLOCKS)) on(event, () => ach.unlock(id));

  on('snake:score', (score) => { if (score >= 20) ach.unlock('snake20'); });
  on('2048:tile', (tile) => { if (tile >= 512) ach.unlock('tile512'); });
  // Das beim Start aktive Theme zählt als ausprobiert (sonst bliebe Standard-Grün ewig offen)
  addToList('themesTried', document.documentElement.dataset.theme);
  on('theme', (name) => {
    const tried = addToList('themesTried', name);
    if (THEMES.every((x) => tried.includes(x))) ach.unlock('allThemes');
  });
  on('fs:read', (path) => {
    const read = addToList('fsRead', path);
    if (staticFilePaths(CONFIG.files).every((p) => read.includes(p))) ach.unlock('readAll');
  });

  registerCommand('achievements', (arg) => {
    if (arg !== 'reset') { printList(ach); return; }
    ach.reset();
    store.remove('fsRead');
    store.remove('themesTried');
    drawBoard(ach);
    print(esc(t().achReset));
  });
}
