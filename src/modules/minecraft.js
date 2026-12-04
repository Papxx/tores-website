import CONFIG from '../config.js';
import { $, esc, timeStr } from '../util.js';
import { t } from '../i18n.js';
import { mcState, getMcCheckedAt, setMcCheckedAt } from '../state.js';
import { loadServerList } from './mcsource.js';

// =================================================================
// MINECRAFT SERVER
// =================================================================
// Wird an Ort und Stelle befüllt (splice), andere Module halten dieselbe Array-Referenz.
// Startwert: die Config-Server (Fallback), bis die erste Aktualisierung durch ist.
export const minecraftServers = CONFIG.minecraftServers.map(s => ({ name: s.name, host: s.host, port: s.port, stats: null }));
// source: 'amp' | 'config' — bei 'amp' und leerer Liste zeigt die Seite "kein Server läuft".
export const mcSource = { source: 'config' };
const freshState = () => ({ status: 'checking', data: null });
mcState.splice(0, mcState.length, ...minecraftServers.map(freshState));

export const MC_REFRESH_MS = 120000;
const MAX_HEADS = 8;

export function renderMinecraft() {
  const tr = t();
  if (mcSource.source === 'amp' && !minecraftServers.length) {
    $('minecraft-list').innerHTML = `<p class="summary">${esc(tr.mcNone)}</p>`;
    paintMinecraftSummary();
    return;
  }
  $('minecraft-list').innerHTML = minecraftServers.map((s, i) => `
    <article class="mc-card">
      <div class="mc-head">
        <div class="mc-title">
          <span class="mc-icon" id="mc-icon-${i}" aria-hidden="true"></span>
          <span class="mc-name">${esc(s.name)}</span>
        </div>
        <span class="status"><span class="status-dot" id="mc-dot-${i}"></span><span id="mc-label-${i}"></span></span>
      </div>
      <div class="mc-row">
        <span class="mc-host">${esc(s.host)}:${s.port}</span>
        <button class="copy-btn" type="button" data-copy="${esc(s.host)}:${s.port}">${tr.copy}</button>
        <span class="mc-version" id="mc-version-${i}"></span>
      </div>
      <div class="mc-row">
        <span class="mc-bar" id="mc-bar-${i}"></span>
        <span class="mc-players" id="mc-players-${i}"></span>
      </div>
      <div class="mc-stats" id="mc-stats-${i}"></div>
      <div class="mc-heads" id="mc-heads-${i}"></div>
      <div class="mc-motd" id="mc-motd-${i}"></div>
    </article>
  `).join('');
  minecraftServers.forEach((_, i) => paintMinecraft(i));
  paintMinecraftSummary();
}

function barString(online, max) {
  const width = 14;
  if (!max) return '░'.repeat(width);
  const filled = Math.min(width, Math.round((online / max) * width));
  return `<span class="filled">${'█'.repeat(filled)}</span>${'░'.repeat(width - filled)}`;
}

// "CPU 12 % · RAM 2.1 / 6.0 GB · TPS 19.8" — leere Teile weglassen
function statsLine(stats) {
  if (!stats) return '';
  const gb = (mb) => (mb / 1024).toFixed(1);
  const parts = [];
  if (stats.cpu != null) parts.push(`CPU ${Math.round(stats.cpu)} %`);
  if (stats.ramMB != null && stats.ramMaxMB != null) parts.push(`RAM ${gb(stats.ramMB)} / ${gb(stats.ramMaxMB)} GB`);
  else if (stats.ramMB != null) parts.push(`RAM ${gb(stats.ramMB)} GB`);
  if (stats.tps != null) parts.push(`TPS ${Math.min(20, stats.tps).toFixed(1)}`);
  return parts.join(' · ');
}

function paintMinecraft(i) {
  const tr = t();
  const st = mcState[i];
  const dot = $(`mc-dot-${i}`);
  if (!dot || !st) return;
  dot.className = `status-dot ${st.status}`;
  $(`mc-label-${i}`).textContent = tr[st.status];

  const data = st.data;
  const icon = $(`mc-icon-${i}`);
  const versionEl = $(`mc-version-${i}`);
  const barEl = $(`mc-bar-${i}`);
  const playersEl = $(`mc-players-${i}`);
  const headsEl = $(`mc-heads-${i}`);
  const motdEl = $(`mc-motd-${i}`);
  const statsEl = $(`mc-stats-${i}`);
  statsEl.textContent = statsLine(minecraftServers[i]?.stats);

  if (st.status === 'online' && data) {
    const online = data.players?.online ?? 0;
    const max = data.players?.max ?? 0;
    barEl.innerHTML = barString(online, max);
    playersEl.textContent = online ? tr.players(online, max) : `${tr.players(online, max)}, ${tr.nobody}`;
    versionEl.textContent = data.version || '';
    icon.style.backgroundImage = (typeof data.icon === 'string' && data.icon.startsWith('data:image/')) ? `url("${data.icon}")` : '';
    const lines = Array.isArray(data.motd?.clean) ? data.motd.clean.map(l => String(l).trim()).filter(Boolean) : [];
    motdEl.textContent = lines.join('\n');

    const list = Array.isArray(data.players?.list) ? data.players.list : [];
    const shown = list.slice(0, MAX_HEADS);
    headsEl.innerHTML = shown.map(p => {
      const name = p?.name ?? '';
      const id = encodeURIComponent(p?.uuid || name);
      return `<span class="mc-player"><img src="https://mc-heads.net/avatar/${id}/16" alt="" loading="lazy" width="16" height="16">${esc(name)}</span>`;
    }).join('') + (list.length > MAX_HEADS ? `<span class="mc-player more">+${list.length - MAX_HEADS}</span>` : '');
  } else {
    barEl.innerHTML = barString(0, 0);
    playersEl.textContent = '';
    versionEl.textContent = '';
    icon.style.backgroundImage = '';
    motdEl.textContent = '';
    headsEl.innerHTML = '';
  }
}

function paintMinecraftSummary() {
  const el = $('minecraft-summary');
  const mcCheckedAt = getMcCheckedAt();
  if (!mcCheckedAt) { el.textContent = t().checking; return; }
  const onlineServers = mcState.filter(s => s.status === 'online');
  const players = onlineServers.reduce((sum, s) => sum + (s.data?.players?.online ?? 0), 0);
  el.innerHTML = `${t().mcSummary(minecraftServers.length, onlineServers.length, players)}, ${t().checkedAt(timeStr(mcCheckedAt))}`;
}

function checkMinecraft(i) {
  const s = minecraftServers[i];
  const fromAmp = !!s.stats;
  return fetch(`https://api.mcsrvstat.us/3/${s.host}:${s.port}`)
    .then(res => res.json())
    .catch(() => null)
    .then(data => {
      if (minecraftServers[i] !== s) return; // Liste wurde inzwischen ersetzt
      const ok = !!(data && data.online);
      if (!fromAmp) { mcState[i] = ok ? { status: 'online', data } : { status: 'offline', data: null }; return; }
      // AMP-Server laufen per Definition; mcsrvstat liefert nur MOTD, Icon, Version, Köpfe
      const base = ok ? data : {};
      const st = s.stats;
      const players = { ...(base.players || {}) };
      if (st.players != null) players.online = st.players;
      if (st.maxPlayers != null) players.max = st.maxPlayers;
      mcState[i] = { status: 'online', data: { ...base, players } };
    })
    .finally(() => paintMinecraft(i));
}

const sameList = (a, b) => a.length === b.length && a.every((s, i) => s.name === b[i].name && s.host === b[i].host && s.port === b[i].port);

export async function refreshMinecraft() {
  const { source, servers } = await loadServerList({ url: CONFIG.ampProxyUrl, fallback: CONFIG.minecraftServers });
  const changed = !sameList(minecraftServers, servers) || source !== mcSource.source;
  minecraftServers.splice(0, minecraftServers.length, ...servers);
  mcSource.source = source;
  if (changed) mcState.splice(0, mcState.length, ...servers.map(freshState));
  else mcState.length = servers.length;
  if (changed) renderMinecraft();
  else servers.forEach((_, i) => paintMinecraft(i));
  await Promise.all(minecraftServers.map((_, i) => checkMinecraft(i)));
  setMcCheckedAt(new Date());
  paintMinecraftSummary();
}
