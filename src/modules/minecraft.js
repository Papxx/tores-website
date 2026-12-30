import CONFIG from '../config.js';
import { $, esc, store } from '../util.js';
import { t, loc, num, timeStr } from '../i18n.js';
import { emit } from '../events.js';
import { minecraftServers, mcState, checkedAt, mcAddress, mcPlayers } from '../state.js';
import { minecraftPlace } from './places.js';
import { loadServerList } from './mcsource.js';
import { motdHtml } from './motd.js';
import { relayout } from './wall.js';

// =================================================================
// MINECRAFT-SERVER: jeder laufende Server ist ein Abgang mit Anzeige, Platzlampen und Instrumenten,
// ein ausgeschalteter nur eine schmale Zeile ganz unten.
// =================================================================
export const MC_REFRESH_MS = 120000;
const MAX_HEADS = 12;
const MAX_LAMPS = 50; // darüber wird aus den Lampen ein Balken
const ICON = /^data:image\/[a-z+.-]+;base64,[a-z0-9+/=]+$/i;

// Echte Server-Icons. Ein Server, der schläft oder aus ist, schickt keins: dann gilt das zuletzt
// gesehene, sonst das aus der Config (minecraftIcons), sonst zeigt das CSS einen Grasblock.
const seenIcons = { ...store.getJson('mc-icons') };
export function rememberIcon(address, icon) {
  if (!ICON.test(icon) || seenIcons[address] === icon) return;
  seenIcons[address] = icon;
  store.setJson('mc-icons', seenIcons);
}
export const serverIcon = (address) => [seenIcons[address], CONFIG.minecraftIcons[address]].find((icon) => ICON.test(icon)) ?? '';

const percent = (value, max) => Math.max(0, Math.min(100, Math.round((value / max) * 100) || 0));

// Eine Lampe pro Spielerplatz
export function slots(online, max) {
  if (!max) return '';
  if (max > MAX_LAMPS) return `<div class="mc-bar" aria-hidden="true"><i style="width:${percent(online, max)}%"></i></div>`;
  const lamps = Array.from({ length: max }, (_, i) => `<i${i < online ? ' class="on"' : ''}></i>`).join('');
  return `<div class="mc-lamps" aria-hidden="true">${lamps}</div>`;
}

function playerHead(player) {
  const name = player?.name ?? '';
  const id = encodeURIComponent(player?.uuid || name);
  return `<li><img src="https://mc-heads.net/avatar/${id}/48" alt="" loading="lazy" width="24" height="24">${esc(name)}</li>`;
}

// Instrumente aus den Werten vom AMP-Proxy, fehlende Werte fallen weg.
// fill = Höhe der Säule in Prozent, state: 'bad' = im roten Bereich, 'free' = ohne Höchstwert keine Säule
export function gauges(stats) {
  if (!stats) return [];
  const { cpu, ramMB, ramMaxMB, tps } = stats;
  const gb = (mb) => num(mb / 1024, mb % 1024 ? 1 : 0);
  const load = (fill) => (fill > 90 ? 'bad' : '');
  const list = [];
  if (cpu != null) list.push({ label: 'CPU', text: `${Math.round(cpu)} %`, fill: percent(cpu, 100), state: load(cpu) });
  if (ramMB != null && ramMaxMB) {
    const fill = percent(ramMB, ramMaxMB);
    list.push({ label: 'RAM', text: `${gb(ramMB)}/${gb(ramMaxMB)} GB`, fill, state: load(fill) });
  } else if (ramMB != null) list.push({ label: 'RAM', text: `${gb(ramMB)} GB`, fill: 0, state: 'free' });
  // Volle 20 TPS sind gut, unter 15 ruckelt es
  if (tps != null) list.push({ label: 'TPS', text: num(Math.min(20, tps)), fill: percent(tps, 20), state: tps < 15 ? 'bad' : '' });
  return list;
}

const gaugeClass = (g) => `mc-gauge ${g.label.toLowerCase()} ${g.state}`.trim();
const gaugeHtml = (g) => `<div class="${gaugeClass(g)}" data-label="${g.label}" style="--v:${g.fill}"><span class="scale"><i></i></span>${g.label}<b>${g.text}</b></div>`;
const gaugesHtml = (list) => `<div class="mc-gauges">${list.map(gaugeHtml).join('')}</div>`;

// Gleiche Instrumente bleiben stehen und bekommen nur neue Werte, so fahren die Säulen weich
function updateGauges(box, list) {
  if ([...box.children].map((el) => el.dataset.label).join() !== list.map((g) => g.label).join()) {
    box.outerHTML = gaugesHtml(list);
    return;
  }
  list.forEach((g, i) => {
    const el = box.children[i];
    el.className = gaugeClass(g);
    el.style.setProperty('--v', g.fill);
    el.querySelector('b').textContent = g.text;
  });
}

// Zeilen der MOTD, mit Farben wenn der Server welche schickt
function motdLines(motd) {
  const lines = [motd?.raw, motd?.clean].find((x) => Array.isArray(x) && x.length) ?? [];
  return lines.map((line) => motdHtml(String(line).trim())).filter(Boolean).join('\n');
}

function faceHtml(server, data) {
  const icon = serverIcon(mcAddress(server));
  const motd = motdLines(data.motd);
  return `<div class="mc-icon"${icon ? ` style="background-image:url(${icon})"` : ''} aria-hidden="true"></div>
    ${motd && `<div class="mc-motd display">${motd}</div>`}<p class="mc-version label">${esc(data.version)}</p>`;
}

function crowdHtml(i) {
  const { online, max, list } = mcPlayers(i);
  const heads = list.slice(0, MAX_HEADS).map(playerHead);
  if (list.length > MAX_HEADS) heads.push(`<li>+${list.length - MAX_HEADS}</li>`);
  return `<p>${t().mcSlots(online, max)}</p>${slots(online, max)}${heads.length ? `<ul class="mc-heads">${heads.join('')}</ul>` : ''}`;
}

// Eine Karte als Liste ihrer Teile, damit später nur geänderte Teile getauscht werden.
// Leere Teile blendet das CSS aus, so bleibt bei einem ausgeschalteten Server nur eine Zeile übrig.
const GAUGES = 4; // Stelle der Instrumente, die werden nicht getauscht, sondern nachgeführt
const gaugesOf = (i) => (mcState[i].data ? gauges(minecraftServers[i].stats) : []);

function cardRows(i) {
  const tr = t();
  const server = minecraftServers[i];
  const { status, data } = mcState[i];
  const address = esc(mcAddress(server));
  const copy = (look, label) => `<button class="${look} copy-btn" type="button" data-copy="${address}">${label}</button>`;
  return [
    `<h3 class="big mc-name">${esc(server.name)}</h3>`,
    `<p class="mc-state">${{ online: '', offline: tr.mcOff }[status] ?? tr.checking}</p>`,
    `<div class="mc-face">${data ? faceHtml(server, data) : ''}</div>`,
    `<div class="mc-crowd">${data ? crowdHtml(i) : ''}</div>`,
    gaugesHtml(gaugesOf(i)),
    `<div class="mc-join"><code>${address}</code>${data ? `${copy('key blue', tr.copyAddress)}<p class="label">${tr.mcHowTo}</p>` : copy('key', tr.copy)}</div>`,
  ];
}

const cardClass = (i) => `mc-server raster ${mcState[i].status}`;
let painted = []; // pro Karte die zuletzt gezeichneten Teile

export function renderMinecraft() {
  const place = minecraftPlace();
  Object.assign($('minecraft-feeder'), { className: `feeder ${place.color}`, textContent: loc(place.name) });
  painted = minecraftServers.map((_, i) => cardRows(i));
  const none = checkedAt.mc ? `<p class="mc-none">${esc(t().mcNone)}</p>` : '';
  $('minecraft-list').innerHTML = painted.map((rows, i) =>
    `<article class="${cardClass(i)}" id="mc-${i}" data-tap="m${i}" data-kind="mc" data-state="${mcState[i].status}">${rows.join('')}</article>`).join('') || none;
  paintSummary();
  relayout();
}

// Gleiche Teile bleiben stehen: kein Flackern, die Spielerköpfe laden nicht neu
function paintMinecraft(i) {
  const card = $('minecraft-list').children[i];
  const rows = cardRows(i);
  card.className = cardClass(i);
  card.dataset.state = mcState[i].status;
  rows.forEach((html, k) => {
    if (k === GAUGES) updateGauges(card.children[k], gaugesOf(i));
    else if (html !== painted[i][k]) card.children[k].outerHTML = html;
  });
  painted[i] = rows;
}

function summaryText() {
  if (!checkedAt.mc || mcState.some((s) => s.status === 'checking')) return t().checking;
  const checked = t().checkedAt(timeStr(checkedAt.mc));
  if (!minecraftServers.length) return checked;
  const online = mcState.filter((s) => s.status === 'online').length;
  const players = mcState.reduce((sum, _, i) => sum + mcPlayers(i).online, 0);
  return `${t().mcSummary(minecraftServers.length, online, players)} ${checked}`;
}
const paintSummary = () => { $('minecraft-summary').textContent = summaryText(); };

export async function checkMinecraft(i) {
  const server = minecraftServers[i];
  let data = null;
  try {
    const res = await fetch(`https://api.mcsrvstat.us/3/${mcAddress(server)}`, { signal: AbortSignal.timeout(8000) });
    data = await res.json();
  } catch {}
  if (minecraftServers[i] !== server) return; // Liste wurde inzwischen ersetzt
  if (!data?.online) data = null;
  rememberIcon(mcAddress(server), data?.icon);
  if (server.stats && (data || server.stats.ramMB !== 0)) {
    // AMP meldet nur laufende Server, mcsrvstat liefert dazu MOTD, Icon, Version und Köpfe.
    // Antwortet einer nicht und belegt keinen RAM, läuft er in Wahrheit nicht.
    const { players, maxPlayers } = server.stats;
    data = { ...data, players: { ...data?.players, online: players ?? data?.players?.online, max: maxPlayers ?? data?.players?.max } };
  }
  mcState[i] = { status: data ? 'online' : 'offline', data };
  paintMinecraft(i);
  paintSummary();
  emit('status');
}

const listKey = (list) => JSON.stringify(list.map(({ name, host, port }) => [name, host, port]));

export async function refreshMinecraft() {
  const { servers } = await loadServerList({ url: CONFIG.ampProxyUrl, fallback: CONFIG.minecraftServers });
  const changed = listKey(servers) !== listKey(minecraftServers);
  minecraftServers.splice(0, Infinity, ...servers);
  if (changed) {
    mcState.splice(0, Infinity, ...servers.map(() => ({ status: 'checking', data: null })));
    renderMinecraft();
    emit('servers');
  } else {
    servers.forEach((_, i) => paintMinecraft(i)); // neue CPU- und RAM-Werte sofort zeigen
  }
  await Promise.all(servers.map((_, i) => checkMinecraft(i)));
  checkedAt.mc = new Date();
  if (minecraftServers.length) paintSummary();
  else renderMinecraft();
}
