import CONFIG from '../config.js';
import { $, esc, timeStr } from '../util.js';
import { t } from '../i18n.js';
import { mcState, getMcCheckedAt, setMcCheckedAt } from '../state.js';

// =================================================================
// MINECRAFT SERVER
// =================================================================
export const minecraftServers = CONFIG.minecraftServers;

export const MC_REFRESH_MS = 120000;
const MAX_HEADS = 8;

export function renderMinecraft() {
  const tr = t();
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

function paintMinecraft(i) {
  const tr = t();
  const st = mcState[i];
  const dot = $(`mc-dot-${i}`);
  if (!dot) return;
  dot.className = `status-dot ${st.status}`;
  $(`mc-label-${i}`).textContent = tr[st.status];

  const data = st.data;
  const icon = $(`mc-icon-${i}`);
  const versionEl = $(`mc-version-${i}`);
  const barEl = $(`mc-bar-${i}`);
  const playersEl = $(`mc-players-${i}`);
  const headsEl = $(`mc-heads-${i}`);
  const motdEl = $(`mc-motd-${i}`);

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
  return fetch(`https://api.mcsrvstat.us/3/${s.host}:${s.port}`)
    .then(res => res.json())
    .then(data => { mcState[i] = data.online ? { status: 'online', data } : { status: 'offline', data: null }; })
    .catch(() => { mcState[i] = { status: 'offline', data: null }; })
    .finally(() => paintMinecraft(i));
}

export function refreshMinecraft() {
  return Promise.all(minecraftServers.map((_, i) => checkMinecraft(i))).then(() => {
    setMcCheckedAt(new Date());
    paintMinecraftSummary();
  });
}
