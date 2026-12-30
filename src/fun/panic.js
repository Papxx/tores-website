import CONFIG from '../config.js';
import { esc, reduceMotion } from '../util.js';
import { L } from '../i18n.js';
import { emit } from '../events.js';
import { print } from '../modules/shell.js';
import { focusShell } from './stage.js';

// =================================================================
// RM -RF / — löscht natürlich nichts: ein paar Zeilen, eine Kernel-Panic, "Neustart"
// =================================================================
const VICTIMS = ['/bin', '/boot', '/etc/passwd', `/home/${CONFIG.user}/backups`, '/lib', '/usr', '/var/log', '/dev/kaffeemaschine'];
const PANIC = [
  'Kernel panic - not syncing: Attempted to kill init! exitcode=0x0000000b',
  `CPU: 0 PID: 1 Comm: init Not tainted 6.8.0-${CONFIG.host}`,
  'Call Trace:',
  ' <TASK>',
  '  dump_stack_lvl+0x48/0x70',
  '  do_exit+0x8a9/0xae0',
  '  who_types_rm_rf_slash+0x2a/0x40',
  '  curiosity_killed_the_cat+0x1b/0x30',
  ' </TASK>',
  '---[ end Kernel panic - not syncing: Attempted to kill init! ]---',
];
const LINE_MS = reduceMotion ? 0 : 110;
const PANIC_MS = 5000;

let running = false;

export function startPanic() {
  if (running) return;
  running = true;
  VICTIMS.forEach((path, i) => setTimeout(() => print(esc(L(`'${path}' gelöscht`, `removed '${path}'`)), 'err'), i * LINE_MS));
  setTimeout(showPanic, VICTIMS.length * LINE_MS + 400);
}

function showPanic() {
  const el = document.createElement('div');
  el.id = 'panic';
  el.setAttribute('role', 'alert');
  el.innerHTML = `<pre>${esc(PANIC.join('\n'))}</pre><p>${esc(L('Klick oder Taste: Neustart', 'Click or press a key to reboot'))}</p>`;
  const reboot = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    clearTimeout(auto);
    removeEventListener('keydown', reboot, true);
    el.remove();
    running = false;
    print(esc(L('Neustart. Backup von heute Nacht eingespielt, nichts passiert.', 'Rebooted. Restored last night\'s backup, no harm done.')));
    focusShell();
    emit('panic');
  };
  const auto = setTimeout(reboot, PANIC_MS);
  el.addEventListener('click', reboot);
  addEventListener('keydown', reboot, true);
  document.body.appendChild(el);
}
