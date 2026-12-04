// =================================================================
// BOOT-SEQUENZ — systemd-artige Startmeldungen im #about-Bereich
// Reine Teile (bootMode, bootLines) laufen auch in Node; DOM-Module
// werden erst in runBootSequence geladen.
// =================================================================
export const BIOS_LINES = [
  'homelab BIOS v2.6  (c) 2026',
  'Memory test: 16384 MB OK',
  'Detecting boot device... done',
  'Loading kernel 6.8.0-homelab',
  'Mounting root filesystem... done',
  'Starting services...',
];
const WAIT_CAP_MS = 1500;
const BIOS_STEP_MS = 160;

export function bootMode({ seen, reduceMotion }) {
  if (reduceMotion) return 'none';
  return seen ? 'short' : 'full';
}

export function bootLines(services, svcState, mcServers, mcState) {
  const tagOf = (st) => (st?.status === 'online' ? 'OK' : st?.status === 'offline' ? 'FAILED' : 'WAIT');
  return [
    ...services.map((s, i) => ({ text: `Started ${s.name}`, tag: tagOf(svcState[i]) })),
    ...mcServers.map((s, i) => ({ text: `Started ${s.name}`, tag: tagOf(mcState[i]) })),
  ];
}

const TAG_TEXT = { OK: '  OK  ', FAILED: 'FAILED', WAIT: ' WAIT ' };

// mode: 'full' | 'short' | 'none'; ready: Promise der ersten Prüfrunde (optional)
export async function runBootSequence(mode, { ready } = {}) {
  const [{ $, store, esc }, { t }, { emit }, { svcState, mcState }, { services }, { minecraftServers }] = await Promise.all([
    import('../util.js'), import('../i18n.js'), import('../events.js'), import('../state.js'),
    import('./services.js'), import('./minecraft.js'),
  ]);
  const log = $('boot-log');
  if (!log) return;
  if (mode === 'none') { log.remove(); return; }

  const root = document.documentElement;
  let skipped = false;
  let wake = null;
  const sleep = (ms) => new Promise((res) => {
    const id = setTimeout(() => { wake = null; res(); }, ms);
    wake = () => { clearTimeout(id); wake = null; res(); };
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
      if (!skipped && ready) {
        await Promise.race([Promise.resolve(ready).catch(() => {}), sleep(WAIT_CAP_MS)]);
      }
    }
    if (!skipped) {
      const lines = bootLines(services, svcState, minecraftServers, mcState);
      const step = mode === 'full' ? Math.min(70, 600 / Math.max(lines.length, 1)) : Math.min(50, 500 / Math.max(lines.length, 1));
      for (const l of lines) {
        if (skipped) break;
        add(`[<span class="bt-${l.tag.toLowerCase()}">${TAG_TEXT[l.tag].replace(/ /g, '&nbsp;')}</span>] ${esc(l.text)}`);
        await sleep(step);
      }
      if (!skipped) await sleep(mode === 'full' ? 300 : 150);
    }
    const all = services.length + minecraftServers.length;
    const on = svcState.filter((s, i) => i < services.length && s.status === 'online').length
      + mcState.filter((s, i) => i < minecraftServers.length && s?.status === 'online').length;
    const sr = $('boot-sr');
    if (sr) sr.textContent = t().bootSummary(on, all);
    if (mode === 'full' && !skipped) emit('boot:full');
  } finally {
    evts.forEach(e => document.removeEventListener(e, onSkip));
    root.classList.remove('bootseq');
    log.remove();
  }
}

