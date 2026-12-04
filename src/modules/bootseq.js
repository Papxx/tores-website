// =================================================================
// BOOT-SEQUENZ — systemd-artige Startmeldungen im #about-Bereich
// Reine Teile liegen in bootlogic.js (auch in Node testbar).
// =================================================================
import { $, store, esc } from '../util.js';
import { t } from '../i18n.js';
import { emit } from '../events.js';
import { svcState, mcState } from '../state.js';
import { services } from './services.js';
import { minecraftServers } from './minecraft.js';
import { BIOS_LINES, WAIT_CAP_MS, SHORT_WAIT_CAP_MS, BIOS_STEP_MS, TAG_TEXT, bootLines, bootCounts } from './bootlogic.js';

// mode: 'full' | 'short' | 'none'; ready: Promise der ersten Prüfrunde (optional)
export async function runBootSequence(mode, { ready } = {}) {
  const log = $('boot-log');
  if (!log) return;
  if (mode === 'none') { log.remove(); return; }

  const root = document.documentElement;
  let skipped = false;
  let wake = null;
  const sleep = (ms) => new Promise((res) => {
    const me = () => { clearTimeout(id); if (wake === me) wake = null; res(); };
    const id = setTimeout(me, ms);
    wake = me;
  });
  const onSkip = () => { skipped = true; if (wake) wake(); };
  const evts = ['keydown', 'click', 'touchstart'];
  evts.forEach(e => document.addEventListener(e, onSkip, { passive: true }));

  root.classList.add('bootseq');
  const srEl = $('boot-sr');
  if (srEl) srEl.textContent = t().bootStarting;
  const add = (html) => {
    const row = document.createElement('div');
    row.innerHTML = html;
    log.appendChild(row);
  };

  try {
    if (mode === 'full') {
      store.set('bootSeen', '1');
      for (const line of BIOS_LINES) {
        if (skipped) break;
        add(esc(line));
        await sleep(BIOS_STEP_MS);
      }
    }
    if (!skipped && ready) {
      await Promise.race([Promise.resolve(ready).catch(() => {}), sleep(mode === 'full' ? WAIT_CAP_MS : SHORT_WAIT_CAP_MS)]);
    }
    if (!skipped) {
      const lines = bootLines(services, svcState, minecraftServers, mcState);
      const step = mode === 'full' ? Math.min(70, 600 / Math.max(lines.length, 1)) : Math.min(30, 250 / Math.max(lines.length, 1));
      for (const l of lines) {
        if (skipped) break;
        add(`[<span class="bt-${l.tag.toLowerCase()}">${TAG_TEXT[l.tag].replace(/ /g, '&nbsp;')}</span>] ${esc(l.text)}`);
        await sleep(step);
      }
      if (!skipped) await sleep(mode === 'full' ? 300 : 100);
    }
    const { on, all } = bootCounts(bootLines(services, svcState, minecraftServers, mcState));
    const sr = $('boot-sr');
    if (sr) sr.textContent = t().bootSummary(on, all);
    if (mode === 'full' && !skipped) emit('boot:full');
  } finally {
    evts.forEach(e => document.removeEventListener(e, onSkip));
    root.classList.remove('bootseq');
    log.remove();
  }
}

