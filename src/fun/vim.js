import { esc } from '../util.js';
import { L } from '../i18n.js';
import { emit } from '../events.js';
import { print } from '../modules/shell.js';
import { openStage } from './stage.js';

// =================================================================
// VIM — öffnen kann jeder. Beenden mit :q (geändert: :q!), :wq, :x oder ZZ
// =================================================================
const ROWS = 9, MAX_CHARS = 400;

// Reine Logik: press(taste) verändert den Zustand, state.quit = beendet
export function createVim() {
  const s = { mode: 'normal', text: '', command: '', message: '', dirty: false, quit: false, last: '' };

  function run(command) {
    if (/^(q!|qa!|wq!?|x|wqa?)$/.test(command)) s.quit = true;
    else if (/^qa?$/.test(command)) {
      if (s.dirty) s.message = L('E37: Nicht gespeicherte Änderungen (mit ! erzwingen)', 'E37: No write since last change (add ! to override)');
      else s.quit = true;
    } else if (command === 'w') { s.dirty = false; s.message = L('"/dev/null" geschrieben', '"/dev/null" written'); }
    else if (command === 'help' || command === 'h') s.message = L('Millionen haben schon gegoogelt, wie man hier rauskommt.', 'Millions have googled how to get out of here.');
    else if (command) s.message = L(`E492: Kein Editorbefehl: ${command}`, `E492: Not an editor command: ${command}`);
  }

  function press(key) {
    const printable = key.length === 1;
    if (!printable && !['Escape', 'Enter', 'Backspace'].includes(key)) return false;
    if (key === 'Escape') { s.mode = 'normal'; s.command = ''; s.message = ''; return true; }
    if (s.mode === 'insert') {
      if (key === 'Backspace') s.text = s.text.slice(0, -1);
      else if (s.text.length < MAX_CHARS) s.text += key === 'Enter' ? '\n' : key;
      s.dirty = true;
    } else if (s.mode === 'command') {
      if (key === 'Enter') { s.mode = 'normal'; run(s.command.trim()); s.command = ''; }
      else if (key !== 'Backspace') s.command += key;
      else if (s.command) s.command = s.command.slice(0, -1);
      else s.mode = 'normal';
    } else {
      s.message = '';
      if (key === ':') s.mode = 'command';
      else if ('iIaAoO'.includes(key)) s.mode = 'insert';
      else if (key === 'Z' && s.last === 'Z') s.quit = true;
    }
    s.last = key;
    return true;
  }
  return { state: s, press };
}

function screen(s) {
  const intro = L('~        VIM, so ungefähr\n~\n~  i      schreiben\n~  Esc    aufhören zu schreiben\n~  :q     schön wär\'s', '~        VIM, more or less\n~\n~  i      start typing\n~  Esc    stop typing\n~  :q     you wish');
  const body = s.dirty || s.mode === 'insert' ? `${s.text}█` : (s.text || intro);
  const lines = body.split('\n').slice(-ROWS);
  while (lines.length < ROWS) lines.push('~');
  const bar = { insert: L('-- EINFÜGEN --', '-- INSERT --'), command: `:${s.command}█` }[s.mode] ?? s.message;
  return `${lines.map(esc).join('\n')}\n<span class="h">${esc(bar || ' ')}</span>`;
}

export function startVim() {
  const vim = createVim();
  const draw = () => { stage.board.innerHTML = screen(vim.state); };
  const stage = openStage({
    label: 'vim', button: L('Aufgeben: PC neu starten', 'Give up: reboot the PC'),
    onButton() {
      stage.close();
      print(esc(L('Auch eine Lösung. Die häufigste sogar.', 'That works too. Most people do it.')));
    },
    onKey(key) {
      if (!vim.press(key)) return false;
      draw();
      if (vim.state.quit) {
        stage.close();
        print(esc(L('Du bist aus vim entkommen. Respekt.', 'You escaped vim. Respect.')));
        emit('vim:quit');
      }
      return true;
    },
  });
  draw();
}
