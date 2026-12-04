import { $, esc, reduceMotion } from '../util.js';
import { t } from '../i18n.js';
import { emit } from '../events.js';
import { print, shellInput } from './shell.js';
import { isSnakeRunning } from './snake.js';

// =================================================================
// MATRIX — Zeichenregen, Klick oder Taste beendet
// =================================================================

// Konami-Code (↑↑↓↓←→←→ B A) startet die Matrix
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let konamiPos = 0;
export function initKonami() {
  document.addEventListener('keydown', (e) => {
    if (isSnakeRunning()) return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    konamiPos = key === KONAMI[konamiPos] ? konamiPos + 1 : (key === KONAMI[0] ? 1 : 0);
    if (konamiPos === KONAMI.length) { konamiPos = 0; emit('konami'); startMatrix(); }
  });
}

export function startMatrix() {
  if (reduceMotion) { print(esc(t().matrixReduced)); return; }
  if ($('matrix')) return;
  emit('matrix');
  const canvas = document.createElement('canvas');
  canvas.id = 'matrix';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const size = 16;
  const glyphs = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789homelab<>/$#';
  const color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#3ddc84';
  let cols, drops;
  const resize = () => {
    canvas.width = innerWidth; canvas.height = innerHeight;
    cols = Math.ceil(canvas.width / size);
    drops = Array.from({ length: cols }, () => Math.floor(Math.random() * -40));
  };
  resize();
  addEventListener('resize', resize);
  ctx.font = `${size}px "JetBrains Mono", monospace`;
  const timer = setInterval(() => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = `${size}px "JetBrains Mono", monospace`;
    for (let i = 0; i < cols; i++) {
      const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
      ctx.fillStyle = Math.random() > 0.97 ? '#ffffff' : color;
      ctx.fillText(ch, i * size, drops[i] * size);
      if (drops[i] * size > canvas.height && Math.random() > 0.975) drops[i] = 0;
      drops[i]++;
    }
  }, 50);
  const stop = () => {
    clearInterval(timer);
    clearTimeout(auto);
    removeEventListener('resize', resize);
    removeEventListener('keydown', stop, true);
    canvas.remove();
    shellInput.focus({ preventScroll: true });
  };
  const auto = setTimeout(stop, 12000);
  canvas.addEventListener('click', stop);
  addEventListener('keydown', stop, true);
}
