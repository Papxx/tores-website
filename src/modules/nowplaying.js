import CONFIG from '../config.js';
import { $, esc, safeUrl } from '../util.js';
import { t } from '../i18n.js';
import { npState } from '../state.js';

// =================================================================
// NOW PLAYING (Spotify) — URL auf deine echte Proxy-Subdomain setzen
// =================================================================
const SPOTIFY_PROXY_URL = CONFIG.spotifyProxyUrl;

export async function updateNowPlaying() {
  try {
    const res = await fetch(SPOTIFY_PROXY_URL, { cache: 'no-store' });
    const data = await res.json();
    Object.assign(npState, { status: data.isPlaying ? 'playing' : 'idle', data });
  } catch (e) {
    Object.assign(npState, { status: 'error', data: null });
  }
  renderNowPlaying();
}

export function renderNowPlaying() {
  const old = $('now-playing');
  if (!old) return;
  const tr = t();
  const d = npState.data;
  const songUrl = safeUrl(d?.songUrl);
  const el = document.createElement(npState.status === 'playing' && songUrl ? 'a' : 'div');
  el.id = 'now-playing';

  if (npState.status === 'playing') {
    el.className = 'now-playing';
    if (songUrl) { el.href = songUrl; el.target = '_blank'; el.rel = 'noopener'; }
    const art = safeUrl(d.albumArt);
    el.innerHTML = `
      ${art ? `<img src="${esc(art)}" alt="">` : ''}
      <div class="np-info">
        <div class="np-title">${esc(d.title)}</div>
        <div class="np-artist">${esc(d.artist)}</div>
      </div>
      <div class="np-bars" aria-hidden="true"><span></span><span></span><span></span></div>
    `;
  } else {
    el.className = 'now-playing is-empty';
    el.textContent = npState.status === 'idle' ? tr.npNothing : npState.status === 'error' ? tr.npUnavailable : '—';
  }
  old.replaceWith(el);
}
