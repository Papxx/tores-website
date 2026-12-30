import { $, esc, scrollToEl, hasKeyboard } from '../util.js';
import { t, L, onLangChange } from '../i18n.js';
import { on } from '../events.js';
import { shellInput } from '../modules/shell.js';
import { isDrawerOpen, openDrawer } from '../modules/drawer.js';
import { lampField, clockLamps } from './lamps.js';

// =================================================================
// BÜHNE — das Feld neben dem Drucker. Läuft kein Spiel, zeigt es die Uhrzeit.
//
// openStage({ label, button, onKey, onButton, onClose, kind })
//   kind      'pre' (Text), 'canvas' (Lampen) oder 'div'
//   onKey     bekommt die Taste und gibt true zurück, wenn sie verbraucht ist. Tab bleibt immer frei,
//             damit man mit der Tastatur auch zu den Knöpfen kommt.
//   onClose   läuft genau einmal, egal wodurch die Bühne schließt. Das letzte Bild bleibt stehen.
// =================================================================
let current = null;
let clock = null;

// Zurück in die Befehlszeile, auf Touchgeräten nicht: dort ginge die Tastatur auf
export function focusShell() {
  if (hasKeyboard()) shellInput.focus({ preventScroll: true });
}

function showClock() {
  if (current || !isDrawerOpen()) return;
  $('stage').innerHTML = `
    <div class="stage-head"><span class="stage-status">${L('Lampenfeld', 'Lamp field')}</span></div>
    <canvas class="stage-board" role="img" aria-label="${esc(t().lampClock)}"></canvas>`;
  const show = lampField($('stage').querySelector('canvas'));
  const tick = () => show(clockLamps(new Date()));
  tick();
  clearInterval(clock);
  clock = setInterval(tick, 1000);
}

export function initStage() {
  on('drawer:open', showClock);
  onLangChange(showClock);
  on('drawer:close', () => { current?.close(); clearInterval(clock); });
}

export function openStage({ label, button, onKey, onButton, onClose, kind = 'pre' }) {
  current?.close();
  openDrawer();
  clearInterval(clock);
  $('stage').innerHTML = `
    <div class="stage-head"><span class="stage-status" role="status"></span><button class="key" type="button">${esc(button)}</button></div>
    <${kind} class="stage-board" tabindex="0" role="application" aria-label="${esc(label)}"></${kind}>`;
  const [head, board] = $('stage').children;
  const [status, btn] = head.children;
  let timer = null, open = true;

  const stage = {
    board,
    isOpen: () => open,
    // Statuszeile. Nur bei Änderungen schreiben, sonst liest ein Screenreader sie jedes Mal neu vor
    say(text) { if (status.textContent !== text) status.textContent = text; },
    // Passende Spaltenzahl für die Breite der Bühne (nur bei Text)
    cols() {
      board.innerHTML = `<span>${'0'.repeat(20)}</span>`;
      const { paddingLeft, paddingRight } = getComputedStyle(board);
      const width = board.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
      return Math.floor(width / (board.firstChild.getBoundingClientRect().width / 20));
    },
    every(ms, fn) { timer = setInterval(fn, ms); },
    // clear: letztes Bild wegräumen und wieder die Uhr zeigen
    close({ clear = false } = {}) {
      if (!open) return;
      open = false;
      current = null;
      clearInterval(timer);
      const focused = $('stage').contains(document.activeElement);
      btn.remove();
      board.removeAttribute('tabindex');
      onClose?.();
      if (clear) showClock();
      if (focused) focusShell();
    },
  };

  board.addEventListener('keydown', (e) => {
    if (!open || e.key === 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!onKey(e.key.length === 1 ? e.key : e.key.replace('Arrow', ''))) return;
    e.preventDefault();
    e.stopPropagation();
  });
  btn.addEventListener('click', () => (onButton ? onButton() : stage.close()));

  current = stage;
  board.focus({ preventScroll: true });
  requestAnimationFrame(() => scrollToEl($('stage'), 'nearest')); // auf dem Handy liegt die Bühne unter dem Drucker
  return stage;
}
