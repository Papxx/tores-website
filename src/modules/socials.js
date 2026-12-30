import CONFIG from '../config.js';
import { $, esc, safeUrl } from '../util.js';
import { t } from '../i18n.js';
import { relayout } from './wall.js';

// =================================================================
// KONTAKT
// =================================================================
export function renderSocials() {
  const tr = t();
  $('socials-list').innerHTML = CONFIG.socials.map((s) => {
    const url = safeUrl(s.url);
    return `
    <div class="social sign">
      <p><b>${esc(s.platform)}</b><span>${esc(s.handle)}</span></p>
      <button class="key copy-btn" type="button" data-copy="${esc(s.copy || s.handle)}" aria-label="${esc(`${s.platform}: ${tr.copy}`)}">${url ? tr.copy : tr.copyName}</button>
      ${url && `<a class="key" href="${esc(url)}" target="_blank" rel="noopener" aria-label="${esc(`${s.platform}: ${tr.open}`)}">${tr.open}</a>`}
    </div>`;
  }).join('');
  relayout();
}
