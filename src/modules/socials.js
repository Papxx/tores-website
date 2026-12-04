import CONFIG from '../config.js';
import { $, esc } from '../util.js';
import { t } from '../i18n.js';

// =================================================================
// SOCIALS
// =================================================================
export const socials = CONFIG.socials;

export function renderSocials() {
  const tr = t();
  $('socials-list').innerHTML = socials.map(s => `
    <div class="social-row">
      <span class="social-platform">${esc(s.platform)}</span>
      <span class="social-handle">${esc(s.handle)}</span>
      <span class="social-actions">
        ${s.url ? `<a class="link-btn" href="${esc(s.url)}" target="_blank" rel="noopener">${tr.open} ↗</a>` : ''}
        <button class="copy-btn" type="button" data-copy="${esc(s.copy || s.handle)}">${tr.copy}</button>
      </span>
    </div>
  `).join('');
}
