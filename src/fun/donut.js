import { reduceMotion } from '../util.js';
import { L } from '../i18n.js';
import { openStage } from './stage.js';
import { lampField } from './lamps.js';

// =================================================================
// DONUT — ein Torus aus Zeichen, live berechnet (Idee: donut.c von Andy Sloane).
// Auf der Bühne wird aus jedem Zeichen eine Lampe: je dichter das Zeichen, desto heller.
// =================================================================
const SHADES = '.,-~:;=!*#$@';
const TUBE = 1, RING = 2, CAMERA = 5;

// a, b = Drehwinkel. Jeder Punkt der Oberfläche wird gedreht, projiziert und nach Lichteinfall schattiert.
export function donutFrame(a, b, cols = 44, rows = 22) {
  const out = Array(cols * rows).fill(' ');
  const depth = new Float32Array(cols * rows);
  const [sinA, cosA, sinB, cosB] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b)];
  const scale = (cols * CAMERA * 3) / (8 * (TUBE + RING));
  for (let theta = 0; theta < 2 * Math.PI; theta += 0.07) {
    const sinT = Math.sin(theta), cosT = Math.cos(theta);
    const circle = RING + TUBE * cosT, height = TUBE * sinT;
    for (let phi = 0; phi < 2 * Math.PI; phi += 0.03) {
      const sinP = Math.sin(phi), cosP = Math.cos(phi);
      const near = 1 / (CAMERA + cosA * circle * sinP + height * sinA);
      const x = Math.floor(cols / 2 + scale * near * (circle * (cosB * cosP + sinA * sinB * sinP) - height * cosA * sinB));
      const y = Math.floor(rows / 2 - (scale / 2) * near * (circle * (sinB * cosP - sinA * cosB * sinP) + height * cosA * cosB));
      if (x < 0 || y < 0 || x >= cols || y >= rows || near <= depth[y * cols + x]) continue;
      const light = cosP * cosT * sinB - cosA * cosT * sinP - sinA * sinT + cosB * (cosA * sinT - cosT * sinA * sinP);
      depth[y * cols + x] = near;
      out[y * cols + x] = SHADES[Math.max(0, Math.floor(light * 8))];
    }
  }
  return Array.from({ length: rows }, (_, y) => out.slice(y * cols, (y + 1) * cols).join('')).join('\n');
}

const FIELD_COLS = 48, SIZE = 28;
const GLOW = [...SHADES].map((_, i) => `hsl(44 100% ${22 + i * 5}%)`);

export function startDonut() {
  const stage = openStage({
    label: 'Donut', button: L('Aufessen', 'Eat it'), kind: 'canvas',
    onKey: (key) => ['Escape', 'q', ' ', 'Enter'].includes(key) && (stage.close(), true),
  });
  const show = lampField(stage.board, FIELD_COLS, SIZE);
  const left = (FIELD_COLS - SIZE) / 2;
  let a = 1, b = 0.6;
  const draw = () => {
    // Zeichen sind halb so breit wie hoch, Lampen rund: doppelt so breit rechnen und jede zweite Spalte nehmen
    const rows = donutFrame(a, b, SIZE * 2, SIZE).split('\n');
    show((x, y) => GLOW[SHADES.indexOf(rows[y][(x - left) * 2])]);
  };
  draw();
  if (!reduceMotion) stage.every(60, () => { a += 0.07; b += 0.03; draw(); });
}
