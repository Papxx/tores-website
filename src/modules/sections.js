import { $, scrollToEl } from '../util.js';
import { emit } from '../events.js';

// =================================================================
// NAVIGATION — die Tasten am Pult, die Taste des sichtbaren Bereichs leuchtet
// =================================================================
export const sectionIds = ['about', 'minecraft', 'services', 'hardware', 'projects', 'socials'];

function setActiveSection(id) {
  document.querySelectorAll('nav a[data-section]').forEach((a) => {
    if (a.dataset.section === id) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
}

export function initSectionObserver() {
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) setActiveSection(entry.target.id === 'awards' ? 'socials' : entry.target.id); });
  }, { rootMargin: '-35% 0px -60% 0px' });
  // Die Erfolge haben keine eigene Taste, sie zählen zum Kontakt
  [...sectionIds, 'awards'].forEach((id) => observer.observe($(id)));
}

// Springt zu einem Bereich. Gibt false zurück (ohne Ausgabe), wenn es ihn nicht gibt.
export function goTo(id) {
  if (!sectionIds.includes(id)) return false;
  emit('goto', id);
  scrollToEl($(id));
  return true;
}
