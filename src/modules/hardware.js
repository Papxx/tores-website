import CONFIG from '../config.js';
import { $, esc } from '../util.js';

// =================================================================
// HARDWARE
// =================================================================

// neofetch-Farbpalette unter jedem Block
const PALETTE = ['#1f2b25', '#ff5f56', '#3ddc84', '#ffbd2e', '#4aa3ff', '#c678dd', '#56d4dd', '#d7e5dd'];

function specBlock(user, host, rows) {
  const title = `${user}@${host}`;
  return `
    <div class="spec-block">
      <div class="spec-title">${esc(user)}<span class="at">@</span>${esc(host)}</div>
      <div class="spec-rule" aria-hidden="true">${'-'.repeat(title.length)}</div>
      <dl class="spec-list">
        ${rows.map(r => `<div class="row"><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}
      </dl>
      <div class="palette" aria-hidden="true">${PALETTE.map(c => `<span style="background:${c}"></span>`).join('')}</div>
    </div>
  `;
}

export function renderHardware() {
  $('specs-grid').innerHTML = CONFIG.hardware.map(h => specBlock('max', h.title, h.specs)).join('');
}
