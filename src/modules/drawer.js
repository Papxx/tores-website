import { $ } from '../util.js';
import { on, emit } from '../events.js';
import { wall } from './wall.js';

// =================================================================
// HANDBETRIEB — die Schublade mit Drucker (Shell) und Lampenfeld (Spiele)
// =================================================================
export const isDrawerOpen = () => $('shell').classList.contains('open');

function setDrawer(open) {
  if (open === isDrawerOpen()) return;
  $('shell').classList.toggle('open', open);
  document.querySelectorAll('[data-drawer]').forEach((b) => b.setAttribute('aria-expanded', String(open)));
  emit(open ? 'drawer:open' : 'drawer:close');
}

export const openDrawer = () => setDrawer(true);
export function closeDrawer() {
  const focused = $('shell').contains(document.activeElement);
  setDrawer(false);
  if (focused) document.querySelector('.desk [data-drawer]').focus({ preventScroll: true });
}

export function initDrawer() {
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-drawer]')) { if (isDrawerOpen()) closeDrawer(); else openDrawer(); }
    // Auf schmalen Bildschirmen verdeckt die Schublade die Seite: wer woanders hin will, schließt sie damit
    else if (wall.narrow && e.target.closest('a[href^="#"]')) closeDrawer();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isDrawerOpen()) closeDrawer(); });
  on('goto', () => { if (wall.narrow) closeDrawer(); });
}
