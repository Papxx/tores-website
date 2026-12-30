import CONFIG from '../config.js';
import { $, esc, safeUrl } from '../util.js';
import { t } from '../i18n.js';
import { npState } from '../state.js';
import { relayout } from './wall.js';

// =================================================================
// NOW PLAYING (Spotify) — ein Empfänger, dessen Zeiger ausschlägt, solange etwas läuft.
// Ohne spotifyProxyUrl in der Config ausgeblendet.
// =================================================================
export const NP_REFRESH_MS = 15000;
const PROXY_URL = CONFIG.spotifyProxyUrl;
if (!PROXY_URL) npState.status = 'idle';

let painted = ''; // zuletzt gezeichnetes HTML

export async function updateNowPlaying() {
  if (!PROXY_URL) return;
  try {
    const res = await fetch(PROXY_URL, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    const data = await res.json();
    Object.assign(npState, { status: data.isPlaying ? 'playing' : 'idle', data });
  } catch {
    Object.assign(npState, { status: 'error', data: null });
  }
  renderNowPlaying();
}

const METER = `<svg viewBox="0 0 128 96"><rect class="face" x="6" y="10" width="116" height="76"/><path class="scale" d="M22 52A60 60 0 0 1 106 52"/><path class="limit" d="M88 39A60 60 0 0 1 106 52"/><path class="needle" d="M64 84V34"/><rect class="cover" x="6" y="76" width="116" height="10"/></svg>`;

function radioHtml() {
  const { status, data } = npState;
  if (!PROXY_URL) return '<div id="now-playing" hidden></div>';
  const playing = status === 'playing';
  const url = playing ? safeUrl(data.songUrl) : '', art = playing ? safeUrl(data.albumArt) : '';
  const tag = url ? 'a' : 'div';
  const text = playing
    ? `<span class="label">${t().npNow}</span><b>${esc(data.title)}</b><span>${esc(data.artist)}</span>`
    : `<span class="label">${t().npSpotify}</span><b>${{ idle: t().npNothing, error: t().npUnavailable }[status] ?? t().checking}</b>`;
  return `
    <${tag}${url ? ` href="${esc(url)}" target="_blank" rel="noopener"` : ''} id="now-playing" class="radio${playing ? ' playing' : ''}">
      <span class="receiver" aria-hidden="true">${art ? `<img src="${esc(art)}" alt="">` : '<i class="speaker"></i>'}${METER}</span>
      <span class="track-title">${text}</span>
    </${tag}>`.trim();
}

// Fasst die Seite nur an, wenn sich Lied, Status oder Sprache geändert haben
export function renderNowPlaying() {
  const html = radioHtml();
  if (html === painted) return;
  $('now-playing').outerHTML = html;
  painted = html;
  relayout();
}
