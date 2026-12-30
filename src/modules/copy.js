import { copyText } from '../util.js';
import { t } from '../i18n.js';
import { emit } from '../events.js';

// =================================================================
// KOPIEREN — jeder Button mit .copy-btn und data-copy, überall auf der Seite
// =================================================================
export function initCopyButtons() {
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('.copy-btn');
    if (!btn) return;
    if (!btn.classList.contains('is-copied')) {
      btn._label = btn.textContent;
      btn.style.minWidth = `${btn.offsetWidth}px`; // die Taste springt nicht, wenn der Text kürzer wird
    }
    try { await copyText(btn.dataset.copy); } catch { return; }
    btn.textContent = t().copied;
    btn.classList.add('is-copied');
    emit('copied', btn);
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(() => {
      btn.textContent = btn._label || t().copy;
      btn.classList.remove('is-copied');
      btn.style.minWidth = '';
    }, 1500);
  });
}
