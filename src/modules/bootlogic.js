// =================================================================
// BOOT-LOGIK — reine Teile der Boot-Sequenz (kein DOM, läuft in Node)
// =================================================================
export const biosLines = (brand, year) => [
  `${brand.toUpperCase()} BIOS v2.6  (c) ${year}`,
  'Memory test: 16384 MB OK',
  'Detecting boot device... done',
  `Loading kernel 6.8.0-${brand.toLowerCase()}`,
  'Mounting root filesystem... done',
  'Starting services...',
];
export const BIOS_STEP_MS = 160;
export const TAG_TEXT = { OK: '  OK  ', FAILED: 'FAILED', WAIT: ' WAIT ' };

// Zeiten in ms. wait: so lange höchstens auf die erste Prüfrunde warten;
// step: Pause pro Dienst, alle zusammen höchstens steps; end: Pause am Schluss
export const TIMING = {
  full: { wait: 1500, step: 70, steps: 600, end: 300 },
  short: { wait: 350, step: 30, steps: 250, end: 100 },
};

// full: erster Besuch auf diesem Gerät; short: neue Sitzung auf bekanntem Gerät;
// none: Reduced Motion oder Reload in derselben Sitzung
export function bootMode({ seen, sessionBooted, reduceMotion }) {
  if (reduceMotion || sessionBooted) return 'none';
  return seen ? 'short' : 'full';
}

const TAGS = { online: 'OK', offline: 'FAILED' };
const startedLines = (list, states) => list.map((s, i) => ({ text: `Started ${s.name}`, tag: TAGS[states[i]?.status] ?? 'WAIT' }));

export const bootLines = (services, svcState, mcServers, mcState) => [
  ...startedLines(services, svcState),
  ...startedLines(mcServers, mcState),
];

export const bootCounts = (lines) => ({ on: lines.filter((l) => l.tag === 'OK').length, all: lines.length });
