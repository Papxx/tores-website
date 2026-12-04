import { $, reduceMotion } from '../util.js';

// =================================================================
// NAVIGATION — aktiver Bereich in Titelleiste und Menü
// =================================================================
export const sectionIds = ['about', 'projects', 'hardware', 'services', 'minecraft', 'socials'];

function setActiveSection(id) {
  $('cwd').textContent = id === 'about' ? '~' : `~/${id}`;
  document.querySelectorAll('nav a[data-section]').forEach(a => {
    if (a.dataset.section === id) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
}

export function initSectionObserver() {
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => { if (entry.isIntersecting) setActiveSection(entry.target.id); });
  }, { rootMargin: '-35% 0px -60% 0px' });
  sectionIds.forEach(id => observer.observe($(id)));
}

// Springt zu einem Bereich. Gibt false zurück (ohne Ausgabe), wenn es ihn nicht gibt.
export function goTo(raw) {
  const target = String(raw || '').toLowerCase().replace(/^~\/?/, '').replace(/^\.\//, '').replace(/\/$/, '').replace(/\.txt$/, '');
  const id = (target === '' || target === '..' || target === '~') ? 'about' : target;
  if (!sectionIds.includes(id)) return false;
  $(id).scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  return true;
}
