import { t } from './i18n.js';

// =================================================================
// HELFER
// =================================================================
export const $ = (id) => document.getElementById(id);
export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const safeUrl = (u) => (typeof u === 'string' && /^https:\/\//.test(u)) ? u : '';
export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};

export const timeStr = (d) => d.toLocaleTimeString(t().locale, { hour: '2-digit', minute: '2-digit' });

// =================================================================
// COPY — funktioniert für Minecraft-IPs, Socials und die Shell
// =================================================================
export function copyText(val) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(val);
  return new Promise((resolve, reject) => {
    const ta = document.createElement('textarea');
    ta.value = val;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
    finally { ta.remove(); }
  });
}

// Kopier-Buttons (.copy-btn mit data-copy) überall auf der Seite
export function initCopyButtons() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.copy-btn');
    if (!btn) return;
    if (!btn.classList.contains('is-copied')) btn._label = btn.textContent;
    copyText(btn.getAttribute('data-copy')).then(() => {
      btn.textContent = t().copied;
      btn.classList.add('is-copied');
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(() => {
        btn.textContent = btn._label || t().copy;
        btn.classList.remove('is-copied');
      }, 1500);
    }).catch(() => {});
  });
}
