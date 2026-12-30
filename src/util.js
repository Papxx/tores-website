// =================================================================
// HELFER (ohne Abhängigkeiten zu anderen Modulen)
// =================================================================
export const $ = (id) => document.getElementById(id);
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const safeUrl = (u) => (typeof u === 'string' && u.startsWith('https://') ? u : '');
export const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

// "32GB" oder "~1.9 TB" in GB umrechnen, null = keine Größe gefunden
export function parseGB(text) {
  const [, size, unit] = String(text ?? '').replace(',', '.').match(/([\d.]+)\s*(TB|GB)/i) ?? [];
  return size ? parseFloat(size) * (unit.toUpperCase() === 'TB' ? 1024 : 1) : null;
}

// Browser-Speicher, der nie wirft (privater Modus, volle Quota, kaputtes JSON)
const wrap = (area) => ({
  get(k) { try { return area().getItem(k); } catch { return null; } },
  set(k, v) { try { area().setItem(k, v); } catch {} },
  remove(k) { try { area().removeItem(k); } catch {} },
  getJson(k, fallback = null) { try { return JSON.parse(area().getItem(k)) ?? fallback; } catch { return fallback; } },
  setJson(k, v) { this.set(k, JSON.stringify(v)); },
});
export const store = wrap(() => localStorage);     // bleibt dauerhaft
export const session = wrap(() => sessionStorage); // bis der Tab geschlossen wird

// Auf Touchgeräten klappt ein Fokus im Textfeld die Bildschirmtastatur auf, deshalb dort nicht von selbst fokussieren
export const hasKeyboard = () => !matchMedia('(pointer: coarse)').matches;

// Weich zu einem Element scrollen, außer der Besucher hat Bewegung abgeschaltet
export const scrollToEl = (el, block = 'start') => el?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block });

// Wischen auf el: fn(dx, dy) mit je -1, 0 oder 1, nur in die stärkere Richtung
export function onSwipe(el, fn) {
  let start = null;
  el.addEventListener('touchstart', (e) => { start = e.touches[0]; }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX, dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) fn(Math.sign(dx), 0); else fn(0, Math.sign(dy));
  });
}

export async function copyText(val) {
  if (navigator.clipboard && isSecureContext) return navigator.clipboard.writeText(val);
  const ta = Object.assign(document.createElement('textarea'), { value: val, readOnly: true });
  ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  if (!ok) throw new Error('copy');
}
