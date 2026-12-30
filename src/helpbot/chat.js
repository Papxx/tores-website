import { $, esc, safeUrl, session, reduceMotion, hasKeyboard } from '../util.js';
import { t, timeStr } from '../i18n.js';
import { emit } from '../events.js';
import { setTheme, setCrt, isCrt } from '../modules/theme.js';
import { runCommand } from '../modules/shell.js';
import { openDrawer } from '../modules/drawer.js';
import { goTo } from '../modules/sections.js';
import { focusShell } from '../fun/stage.js';
import { HELP_STORE, setPanel } from './launcher.js';
import { mem, setMemory, understand, greeting } from './engine.js';

// =================================================================
// AUSKUNFT, FENSTER — Nachrichten, Vorschläge und Knöpfe
// =================================================================
const panel = $('help-panel'), msgs = $('help-msgs');
const input = $('help-input'), sendBtn = $('help-send');
let queue = Promise.resolve();
let chatId = 0; // zählt bei "Neuer Chat" hoch, damit alte Antworten nicht weiterlaufen
let started = false;
let lastQuestion = '';

function save() {
  const html = [...msgs.children].filter((el) => !el.classList.contains('typing')).slice(-80).map((el) => el.outerHTML).join('');
  session.setJson(HELP_STORE, { html, mem });
}
function restore() {
  const saved = session.getJson(HELP_STORE);
  if (!saved?.html) return false;
  msgs.innerHTML = saved.html;
  setMemory(saved.mem);
  return true;
}

// --- Darstellung ---
const scrollDown = () => { msgs.scrollTop = msgs.scrollHeight; };

function addEl(cls, html) {
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  msgs.appendChild(el);
  scrollDown();
  return el;
}
const addTime = (who) => addEl(`msg-time ${who}`, timeStr(new Date()));
const addNote = (text) => { addEl('msg-note', esc(text)); save(); };

const mdLite = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/`([^`]+)`/g, '<code>$1</code>');

const chipHtml = (q) => `<button class="key help-chip" type="button" data-ask="${esc(q)}">${esc(q)}</button>`;

function actionHtml({ label, kind, value }) {
  if (kind === 'link') return `<a class="key help-act" href="${esc(safeUrl(value))}" target="_blank" rel="noopener">${esc(label)} ↗</a>`;
  if (kind === 'copy') return `<button class="key copy-btn help-act" type="button" data-copy="${esc(value)}">${esc(label)}</button>`;
  return `<button class="key help-act" type="button" data-act="${esc(kind)}" data-val="${esc(value)}">${esc(label)}${kind === 'scroll' ? ' ↓' : ''}</button>`;
}

// Antwort Stück für Stück zeigen, mit Tipp-Punkten vor jeder Sprechblase
const wait = (ms) => new Promise((done) => setTimeout(done, reduceMotion ? 0 : ms));

async function play(res, id) {
  for (const part of res.parts) {
    if (id !== chatId) return;
    if (part.t === 'actions') { addEl('help-acts', part.items.map(actionHtml).join('')); continue; }
    const typing = addEl('msg bot typing', '<span></span><span></span><span></span>');
    typing.setAttribute('aria-hidden', 'true');
    await wait(Math.min(1100, 320 + (part.t === 'text' ? part.s.length : 120) * 9));
    typing.remove();
    if (id !== chatId) return;
    if (part.t === 'text') addEl('msg bot', mdLite(part.s));
    else addEl('msg bot msg-card', part.s);
    await wait(120);
  }
  if (id !== chatId) return;
  addTime('bot');
  if (res.chips.length) addEl('help-chips', res.chips.map(chipHtml).join(''));
  save();
}
function showAnswer(res) {
  const id = chatId;
  queue = queue.then(() => play(res, id)).catch((e) => console.error('Hilfe-Bot:', e));
}

function ask(question) {
  const q = question.trim().slice(0, 200);
  if (!q) return;
  msgs.querySelectorAll('.help-chips').forEach((el) => el.remove());
  lastQuestion = q;
  addEl('msg user', esc(q));
  addTime('user');
  emit('help:ask', q);
  showAnswer(understand(q));
}

// --- Öffnen, Schließen, Neuer Chat ---
// Das Fenster zeigt schon der Starter, hier kommt der Inhalt dazu
export function openHelp() {
  setInput(input.value);
  if (!started) {
    started = true;
    if (!restore()) showAnswer(greeting());
  }
  scrollDown();
}
function closeHelp() {
  setPanel(false);
  $('help-fab').focus();
}
function restart() {
  chatId++;
  setMemory();
  msgs.innerHTML = '';
  session.remove(HELP_STORE);
  showAnswer(greeting());
  if (hasKeyboard()) input.focus();
}

// --- Knöpfe in Antworten (data-act, data-val) ---
// Auf dem Handy verdeckt die Auskunft fast alles
const closeOnPhone = () => { if (matchMedia('(max-width: 559px)').matches) closeHelp(); };
const ACTIONS = {
  scroll(id) { closeOnPhone(); goTo(id); },
  theme(name) { setTheme(name); addNote(t().themeSet(name)); },
  crt() { setCrt(!isCrt()); addNote(isCrt() ? t().crtOn.split('.')[0] : t().crtOff); },
  shell() { closeOnPhone(); openDrawer(); focusShell(); },
  cmd(line) { closeHelp(); openDrawer(); runCommand(line); },
};

// --- Ereignisse ---
function setInput(value) {
  input.value = value;
  sendBtn.disabled = !value.trim();
}

$('help-close').addEventListener('click', closeHelp);
$('help-restart').addEventListener('click', restart);
panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeHelp(); } });

input.addEventListener('input', () => { sendBtn.disabled = !input.value.trim(); });
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' && !input.value && lastQuestion) { e.preventDefault(); setInput(lastQuestion); }
});
$('help-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = input.value;
  setInput('');
  ask(q);
});
msgs.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-ask], [data-act]');
  if (!btn) return;
  if (btn.dataset.ask) ask(btn.dataset.ask);
  else ACTIONS[btn.dataset.act]?.(btn.dataset.val);
});
