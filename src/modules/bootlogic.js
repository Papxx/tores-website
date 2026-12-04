// =================================================================
// BOOT-LOGIK — reine Teile der Boot-Sequenz (kein DOM, läuft in Node)
// =================================================================
export const BIOS_LINES = [
  'homelab BIOS v2.6  (c) 2026',
  'Memory test: 16384 MB OK',
  'Detecting boot device... done',
  'Loading kernel 6.8.0-homelab',
  'Mounting root filesystem... done',
  'Starting services...',
];
export const WAIT_CAP_MS = 1500;
export const SHORT_WAIT_CAP_MS = 350;
export const BIOS_STEP_MS = 160;
export const TAG_TEXT = { OK: '  OK  ', FAILED: 'FAILED', WAIT: ' WAIT ' };

// full: erster Besuch auf diesem Gerät; short: neue Sitzung auf bekanntem Gerät;
// none: Reduced Motion oder Reload in derselben Sitzung
export function bootMode({ seen, sessionBooted, reduceMotion }) {
  if (reduceMotion || sessionBooted) return 'none';
  return seen ? 'short' : 'full';
}

export function bootLines(services, svcState, mcServers, mcState) {
  const tagOf = (st) => (st?.status === 'online' ? 'OK' : st?.status === 'offline' ? 'FAILED' : 'WAIT');
  return [
    ...services.map((s, i) => ({ text: `Started ${s.name}`, tag: tagOf(svcState[i]) })),
    ...mcServers.map((s, i) => ({ text: `Started ${s.name}`, tag: tagOf(mcState[i]) })),
  ];
}

export const bootCounts = (lines) => ({ on: lines.filter(l => l.tag === 'OK').length, all: lines.length });
