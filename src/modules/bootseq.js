// =================================================================
// START — die Anlage fährt hoch: Meldungen laufen durch die Anzeige oben, ein Abgang nach dem anderen
// bekommt Spannung. Reine Teile liegen in bootlogic.js (auch in Node testbar).
// =================================================================
import CONFIG from '../config.js';
import { $, store, session, esc } from '../util.js';
import { t } from '../i18n.js';
import { emit } from '../events.js';
import { services, svcState, minecraftServers, mcState } from '../state.js';
import { biosLines, BIOS_STEP_MS, TIMING, TAG_TEXT, bootLines, bootCounts } from './bootlogic.js';
import { setBooting } from './wires.js';
import { announce } from './overview.js';
import { print } from './shell.js';

const SKIP_EVENTS = ['keydown', 'click', 'touchstart'];
const currentLines = () => bootLines(services, svcState, minecraftServers, mcState);
// Abgang zur Zeile: erst die Dienste, dann die Server (Reihenfolge wie in bootLines)
const tapId = (i) => (i < services.length ? `s${i}` : `m${i - services.length}`);

// mode: 'full' | 'short' | 'none'; ready: Promise der ersten Prüfrunde (optional)
export async function runBootSequence(mode, { ready } = {}) {
  session.set('booted', '1');
  if (mode === 'none') return;

  const root = document.documentElement;
  const timing = TIMING[mode];
  const live = new Set();
  // Anzeige oben für alle, Drucker zum Nachlesen
  const show = (text, html = esc(text)) => { $('alarm-text').innerHTML = html; print(html, 'boot'); };

  // Taste, Klick oder Tippen überspringt den Rest und beendet die laufende Pause sofort
  let skipped = false;
  let wake = () => {};
  const sleep = (ms) => new Promise((res) => { setTimeout(res, ms); wake = res; });
  const onSkip = () => { skipped = true; wake(); };
  SKIP_EVENTS.forEach((e) => document.addEventListener(e, onSkip, { passive: true }));

  root.classList.add('bootseq');
  $('alarm-lamp').className = 'lamp wait';
  setBooting(live);
  announce(t().bootStarting);

  try {
    if (mode === 'full') {
      store.set('bootSeen', '1');
      for (const text of biosLines(CONFIG.brand, new Date().getFullYear())) {
        if (skipped) break;
        show(text);
        await sleep(BIOS_STEP_MS);
      }
    }
    if (!skipped && ready) await Promise.race([Promise.resolve(ready).catch(() => {}), sleep(timing.wait)]);
    const rows = currentLines();
    for (const [i, { text, tag }] of rows.entries()) {
      if (skipped) break;
      show(text, `[<span class="bt-${tag.toLowerCase()}">${TAG_TEXT[tag].replace(/ /g, '&nbsp;')}</span>] ${esc(text)}`);
      live.add(tapId(i));
      setBooting(live);
      await sleep(Math.min(timing.step, timing.steps / rows.length));
    }
    if (!skipped) await sleep(timing.end);

    const { on, all } = bootCounts(currentLines());
    announce(t().bootSummary(on, all));
    if (mode === 'full' && !skipped) emit('boot:full');
  } finally {
    SKIP_EVENTS.forEach((e) => document.removeEventListener(e, onSkip));
    root.classList.remove('bootseq');
    setBooting(null);
    emit('status'); // Anzeige und Lampen auf den echten Stand
  }
}
