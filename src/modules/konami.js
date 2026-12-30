import { emit } from '../events.js';

// =================================================================
// KONAMI — der Konami-Code (↑↑↓↓←→←→ B A) startet die Matrix
// =================================================================
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let pos = 0;

export function initKonami() {
  document.addEventListener('keydown', (e) => {
    // Nicht mitzählen, solange jemand spielt oder tippt
    if (document.activeElement?.matches('input, textarea, .stage-board')) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = key === KONAMI[pos] ? pos + 1 : (key === KONAMI[0] ? 1 : 0);
    if (pos < KONAMI.length) return;
    pos = 0;
    emit('konami');
    import('./matrix.js').then((m) => m.startMatrix()).catch((err) => console.warn('Matrix:', err));
  });
}
