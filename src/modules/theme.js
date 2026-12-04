import { store } from '../util.js';
import { emit } from '../events.js';

// =================================================================
// THEME — green (Standard) oder amber, wird gespeichert
// =================================================================
export const THEMES = ['green', 'amber', 'ice', 'mono'];
const THEME_BG = { green: '#090c0a', amber: '#0c0a07', ice: '#070a0d', mono: '#0a0a0a' };

export function setTheme(name) {
  if (!THEMES.includes(name)) name = 'green';
  if (name === 'green') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = name;
  store.set('theme', name);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = THEME_BG[name];
  emit('theme', name);
}
