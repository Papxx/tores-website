import CONFIG from '../config.js';
import { $, esc, pickOne, reduceMotion } from '../util.js';
import { t } from '../i18n.js';
import { emit } from '../events.js';
import { print } from './shell.js';

// =================================================================
// MATRIX — Zeichenregen, Klick oder Taste beendet (wird erst bei Bedarf geladen)
// =================================================================
const SIZE = 16;
const GLYPHS = `アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789${CONFIG.host.toUpperCase()}<>/$#`;

export function startMatrix() {
  if (reduceMotion) { print(esc(t().matrixReduced)); return; }
  if ($('matrix')) return;
  emit('matrix');
  const canvas = document.createElement('canvas');
  canvas.id = 'matrix';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const color = getComputedStyle(document.documentElement).getPropertyValue('--phosphor').trim() || '#3ddc84';
  let drops;
  const resize = () => {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    ctx.font = `${SIZE}px monospace`; // die neue Größe setzt den Canvas zurück
    drops = Array.from({ length: Math.ceil(canvas.width / SIZE) }, () => Math.floor(Math.random() * -40));
  };
  resize();
  addEventListener('resize', resize);

  const timer = setInterval(() => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drops.forEach((row, i) => {
      ctx.fillStyle = Math.random() > 0.97 ? '#ffffff' : color;
      ctx.fillText(pickOne(GLYPHS), i * SIZE, row * SIZE);
      drops[i] = row * SIZE > canvas.height && Math.random() > 0.975 ? 1 : row + 1;
    });
  }, 50);
  const stop = (e) => {
    e?.stopPropagation(); // die Taste soll nur den Regen beenden, nicht auch die Schublade schließen
    clearInterval(timer);
    clearTimeout(auto);
    removeEventListener('resize', resize);
    removeEventListener('keydown', stop, true);
    canvas.remove();
  };
  const auto = setTimeout(stop, 12000);
  canvas.addEventListener('click', stop);
  addEventListener('keydown', stop, true);
}
