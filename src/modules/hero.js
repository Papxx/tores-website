import CONFIG from '../config.js';
import { $ } from '../util.js';
import { L } from '../i18n.js';

// =================================================================
// NAMEN — Marke, Name, Prompt und Fußzeile aus der Config füllen
// =================================================================
export function renderHero() {
  document.title = CONFIG.domain || document.title;
  document.querySelectorAll('[data-prompt]').forEach((el) => { el.textContent = CONFIG.prompt; });
  $('brand').textContent = CONFIG.brand;
  $('hero-name').textContent = CONFIG.name;
  $('site-domain').textContent = CONFIG.domain;
  $('year').textContent = new Date().getFullYear();
}

// Gruß an alle, die die Entwicklerwerkzeuge öffnen
export function greetConsole() {
  console.log(`%c${CONFIG.banner.join('\n') || CONFIG.name}`, 'color:#1d9a58;font-family:monospace;line-height:1.15');
  console.log(L('Na, auch neugierig? Drück auf der Seite die Taste "/", dann fährt eine Shell aus. Nicht jeder Befehl steht in "help".',
    'Curious too? Press "/" on the page and a shell slides out. Not every command is listed in "help".'));
}
