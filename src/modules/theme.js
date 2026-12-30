import { store } from '../util.js';
import { emit } from '../events.js';

// =================================================================
// THEME — die Farbe der Wand: green (Reseda) ist der Standard, amber = Sand, ice = Eisblau, mono = Nachtschicht.
// Die Wahl wird gespeichert, die Farben stehen in styles/base.css.
// =================================================================
const THEME_BG = { green: '#c5d3ca', amber: '#dccfb4', ice: '#c1ced8', mono: '#1f2624' };
export const THEMES = Object.keys(THEME_BG);

export function setTheme(name) {
  if (!THEMES.includes(name)) name = 'green';
  document.documentElement.dataset.theme = name;
  document.querySelector('meta[name="theme-color"]').content = THEME_BG[name];
  store.set('theme', name);
  emit('theme', name);
}

export const isCrt = () => document.documentElement.classList.contains('crt');
export function setCrt(on) {
  document.documentElement.classList.toggle('crt', on);
  store.set('crt', on ? '1' : '0');
  if (on) emit('crt:on');
}
