import { $, esc, safeUrl } from '../util.js';
import { t, L, loc, timeStr } from '../i18n.js';
import { on } from '../events.js';
import { services, svcState, minecraftServers, mcState, mcAddress, mcPlayers, checkedAt } from '../state.js';
import { places, placeOf, minecraftPlace, devices } from './places.js';
import { relayout } from './wall.js';

// =================================================================
// ÜBERSICHT — der Plan mit allen Standorten und die Störungsmeldung oben
// =================================================================

// Zustand eines Abgangs. value: Spielerzahl oder Antwortzeit, bestimmt die Punkte auf der Leitung
const mcTap = (i) => {
  const { status } = mcState[i], { online, max } = mcPlayers(i);
  return { status, value: online, text: { online: t().players(online, max), offline: t().off }[status] ?? t().checking };
};
const svcTap = (i) => {
  const { status, ms } = svcState[i];
  return { status, value: ms ?? 0, text: { online: `${ms} ms`, offline: t().noAnswer }[status] ?? t().checking };
};
const read = (id) => (id[0] === 'm' ? mcTap : svcTap)(Number(id.slice(1)));

const tapHtml = (id, kind, name, href, button) => `
  <div class="tap sign" data-tap="${id}" data-kind="${kind}">
    <a class="name" href="${href}">${esc(name)}</a>
    <span class="value"><i class="lamp"></i><span></span></span>
    ${button}
  </div>`;

const serverTap = (s, i) => tapHtml(`m${i}`, 'mc', s.name, `#mc-${i}`,
  `<button class="key blue copy-btn" type="button" data-copy="${esc(mcAddress(s))}">${t().copyAddress}</button>`);
const serviceTap = (s, i) => tapHtml(`s${i}`, 'svc', s.name, '#services',
  safeUrl(s.url) && `<a class="key" href="${esc(s.url)}" target="_blank" rel="noopener">${t().open}</a>`);

// Kurzer Text zu einem Gerät: was darauf läuft, sonst das Betriebssystem
function deviceText({ specs = [] }) {
  const value = (label) => specs.find((s) => s.label.toLowerCase() === label)?.value ?? '';
  return value('guests').replace(/\s*\([^)]*\)/g, '') || value('os');
}
const deviceTap = (d) => `<a class="tap device sign" href="#hardware"><b>${esc(d.name ?? d.title)}</b><span>${esc(deviceText(d))}</span></a>`;

function strandHtml(place, i) {
  const running = [
    ...(place === minecraftPlace() ? minecraftServers.map(serverTap) : []),
    ...services.map((s, k) => (placeOf(s) === place ? serviceTap(s, k) : '')).filter(Boolean),
  ];
  // Ein Gerät, das so heißt wie der Standort, ist der Standort selbst
  const name = loc(place.name);
  const machines = devices.filter((d) => placeOf(d) === place && String(d.name ?? d.title).toLowerCase() !== name.toLowerCase());
  return `
    <div class="strand ${place.color} ${running.length ? 'hangs' : 'inline'}">
      ${i === 0 ? `<div class="you" id="you">${t().you}</div>` : ''}
      <div class="source sign"><b>${esc(name)}</b><span>${esc(loc(place.desc))}</span></div>
      <div class="taps">${[...running, ...machines.map(deviceTap)].join('')}</div>
    </div>`;
}

const legendHtml = () => `
  <div class="legend">
    <svg viewBox="0 0 44 20" aria-hidden="true"><path class="casing" d="M0 10H44"/><path class="wire c0" d="M0 10H44"/><circle cx="8" cy="10" r="4"/><circle cx="36" cy="10" r="4"/></svg><span>${t().legendOn}</span>
    <svg viewBox="0 0 44 20" aria-hidden="true"><path class="casing" d="M8 14L34 0"/><path class="wire dead" d="M8 14L34 0"/><circle cx="8" cy="14" r="4"/><circle cx="36" cy="14" r="4"/></svg><span>${t().legendOff}</span>
    <p>${t().legendDots}</p>
  </div>`;

export function renderOverview() {
  $('plan').innerHTML = places.map(strandHtml).join('') + legendHtml();
  paintOverview();
}

export const lampClass = (status, fault) => `lamp${status === 'online' ? ' on' : ''}${fault && status === 'offline' ? ' fault' : ''}${status === 'checking' ? ' wait' : ''}`;

// Nur Werte tauschen, die Schilder bleiben stehen (sonst ginge der Tastaturfokus verloren)
function paintOverview() {
  for (const el of document.querySelectorAll('.tap[data-tap]')) {
    const { status, value, text } = read(el.dataset.tap);
    Object.assign(el.dataset, { state: status, value });
    el.querySelector('.lamp').className = lampClass(status, el.dataset.kind === 'svc');
    el.querySelector('.value span').textContent = text;
  }
  paintAlarm();
  relayout();
}

// --- Meldung oben: läuft alles, oder antwortet ein Dienst nicht? Ausgeschaltete Server sind keine Störung. ---
let faults = '';
function paintAlarm() {
  const root = document.documentElement;
  if (root.classList.contains('bootseq')) return;
  const down = services.filter((_, i) => svcState[i].status === 'offline').map((s) => s.name).join(L(' und ', ' and '));
  const states = [...svcState, ...mcState];
  const running = states.filter((s) => s.status === 'online').length;
  const checking = !checkedAt.svc || states.some((s) => s.status === 'checking');
  root.classList.toggle('fault', !!down);
  if (down !== faults) {
    root.classList.remove('acknowledged'); // eine neue Störung blinkt wieder
    if (down || !checking) announce(down ? `${t().alarmFault(down)}.` : t().alarmClear);
    faults = down;
  }
  $('alarm-lamp').className = down ? 'lamp fault' : checking ? 'lamp wait' : 'lamp on';
  $('alarm-text').innerHTML = down ? esc(t().alarmFault(down)) : checking ? t().checking
    : `${t().alarmOk(running, states.length)}<span class="time">, ${t().checkedAt(timeStr(checkedAt.svc)).toLowerCase().replace(/\.$/, '')}</span>`;
}

export const announce = (text) => { $('announcer').textContent = text; };

export function initOverview() {
  on('servers', renderOverview); // andere Serverliste
  on('status', paintOverview);
  $('alarm-ack').addEventListener('click', () => document.documentElement.classList.add('acknowledged'));
}
