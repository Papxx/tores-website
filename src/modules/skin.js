import { SkinViewer, IdleAnimation, WaveAnimation } from 'skinview3d';
import CONFIG from '../config.js';
import { $, reduceMotion } from '../util.js';
import { emit } from '../events.js';

// =================================================================
// SKIN VIEWER — Skin drehbar per Maus/Touch
// =================================================================
const SKIN = String(CONFIG.skin).trim();
const STEVE = 'https://minotar.net/skin/MHF_Steve';
const WAVE_MS = 2400;

// Unterschrift unter dem Skin: Name anzeigen, UUIDs nicht
function labelSkin(canvas) {
  const id = SKIN.replace(/-/g, '');
  const name = /^[0-9a-f]{32}$/i.test(id) ? '' : SKIN;
  const ign = document.querySelector('.avatar-ign');
  if (name) ign.textContent = name; else ign?.remove();
  canvas.setAttribute('aria-label', `Minecraft-Skin${name && ` von ${name}`}`);
}

// Skin-Quellen der Reihe nach probieren (mc-heads liefert manchmal nur Steve aus)
async function loadSkin(viewer) {
  const id = encodeURIComponent(SKIN.replace(/-/g, ''));
  const sources = id ? [`https://minotar.net/skin/${id}`, `https://mc-heads.net/skin/${id}`, STEVE] : [STEVE];
  for (const url of sources) {
    try { await viewer.loadSkin(url); return; } catch {}
  }
}

// Klick (ohne Ziehen) = winken
function initWave(viewer, canvas) {
  let down = null, timer;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 5) return;
    viewer.animation = new WaveAnimation('right');
    emit('skin:wave');
    clearTimeout(timer);
    timer = setTimeout(() => { viewer.animation = new IdleAnimation(); }, WAVE_MS);
  });
}

// Nur rechnen, solange man den Skin sieht (spart Akku)
function pauseWhenHidden(viewer, canvas) {
  let onScreen = true;
  const update = () => { viewer.renderPaused = document.hidden || !onScreen; };
  new IntersectionObserver((entries) => { onScreen = entries.at(-1).isIntersecting; update(); }).observe(canvas);
  document.addEventListener('visibilitychange', update);
}

// Wirft, wenn der Browser kein WebGL kann (main.js fängt das ab)
export function initSkinViewer() {
  const canvas = $('skin-canvas');
  labelSkin(canvas);
  const viewer = new SkinViewer({ canvas, width: 160, height: 224, zoom: 1, animation: new IdleAnimation() });
  viewer.controls.autoRotate = !reduceMotion;
  viewer.controls.autoRotateSpeed = 1.2;
  loadSkin(viewer);
  initWave(viewer, canvas);
  pauseWhenHidden(viewer, canvas);
}
