import { $ } from '../util.js';

// =================================================================
// WAND — das Mosaikraster. Alles sitzt auf ganzen Steinen, damit Schrift und Leitungen auf den Fugen liegen.
// Breit: 38 Steine zu 32 px. Schmaler: so viele, wie passen. Handy: immer 12, dafür werden die Steine kleiner.
// =================================================================
const TILE = 32, COLS = 38, PHONE_COLS = 12, PHONE_BELOW = 560;

export const wall = { tile: TILE, narrow: false };

// Wer nach jeder Änderung der Maße etwas zeichnen muss (Leitungen, Schreiber, Zeitlinien)
const painters = [];
export const onLayout = (...fns) => painters.push(...fns);

function measure() {
  const root = document.documentElement, width = root.clientWidth;
  const phone = width < PHONE_BELOW;
  wall.narrow = width < TILE * COLS;
  wall.tile = phone ? width / PHONE_COLS : TILE;
  const cols = phone ? PHONE_COLS : wall.narrow ? Math.floor(width / TILE) : COLS;
  root.classList.toggle('narrow', wall.narrow);
  root.style.setProperty('--t', `${wall.tile}px`);
  root.style.setProperty('--cols', cols);
  root.style.setProperty('--ox', `${((width - cols * wall.tile) / 2) % wall.tile}px`);
}

// Gemalte Schrift, die nicht in ihre Zeile passt, wird kleiner
function fitText() {
  const texts = [...document.querySelectorAll('.big')];
  texts.forEach((el) => el.style.removeProperty('--fit'));
  texts.map((el) => el.clientWidth / el.scrollWidth).forEach((fit, i) => { if (fit < 1) texts[i].style.setProperty('--fit', fit); });
}

// Höhen auf ganze Steine aufrunden, von innen nach außen
function snap() {
  const blocks = [...document.querySelectorAll('.raster')].reverse();
  blocks.forEach((el) => { el.style.minHeight = ''; });
  if (wall.narrow) return;
  for (const el of blocks) {
    const height = el.getBoundingClientRect().height;
    const whole = Math.ceil((height - 0.5) / wall.tile) * wall.tile;
    if (whole - height > 0.5) el.style.minHeight = `${whole}px`;
  }
}

let height = 0;
function layout() {
  measure();
  fitText();
  snap();
  painters.forEach((fn) => fn());
  height = $('wall').offsetHeight;
}

// Nach Änderungen am Inhalt: höchstens einmal pro Bild neu ausmessen
let frame = 0;
export function relayout() {
  frame ||= globalThis.requestAnimationFrame?.(() => { frame = 0; layout(); }) ?? 0;
}

export function initWall() {
  layout();
  addEventListener('resize', relayout);
  document.fonts?.ready.then(relayout);
  // Fängt alles ab, was die Höhe sonst noch ändert, zum Beispiel später geladene Schrift
  new ResizeObserver(() => { if (Math.abs($('wall').offsetHeight - height) > 1) relayout(); }).observe($('wall'));
}
