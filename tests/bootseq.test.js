import { describe, it, expect } from 'vitest';
import { bootMode, biosLines, bootLines, bootCounts } from '../src/modules/bootlogic.js';

describe('bootMode', () => {
  const m = (o) => bootMode({ seen: false, sessionBooted: false, reduceMotion: false, ...o });
  it('full on first visit', () => expect(m({})).toBe('full'));
  it('short for a new session on a known device', () => expect(m({ seen: true })).toBe('short'));
  it('none on reload in the same session', () => {
    expect(m({ seen: true, sessionBooted: true })).toBe('none');
    expect(m({ seen: false, sessionBooted: true })).toBe('none');
  });
  it('none with reduced motion', () => {
    expect(m({ reduceMotion: true })).toBe('none');
    expect(m({ seen: true, reduceMotion: true })).toBe('none');
  });
});

describe('biosLines', () => {
  it('contains brand and year', () => {
    const lines = biosLines('Homelab', 2030);
    expect(lines).toHaveLength(6);
    expect(lines[0]).toBe('HOMELAB BIOS v2.6  (c) 2030');
    expect(lines).toContain('Loading kernel 6.8.0-homelab');
  });
});

describe('bootCounts', () => {
  it('counts OK lines and total', () => {
    const lines = bootLines([{ name: 'A' }, { name: 'B' }], [{ status: 'online' }, { status: 'offline' }], [{ name: 'S' }], [{ status: 'online' }]);
    expect(bootCounts(lines)).toEqual({ on: 2, all: 3 });
  });
});

describe('bootLines', () => {
  it('maps status to tags', () => {
    const lines = bootLines([{ name: 'A' }, { name: 'B' }], [{ status: 'online' }, { status: 'offline' }], [{ name: 'S' }], [{ status: 'checking' }]);
    expect(lines.map(l => l.tag)).toEqual(['OK', 'FAILED', 'WAIT']);
    expect(lines[0].text).toContain('A');
    expect(lines[1].text).toContain('B');
    expect(lines[2].text).toContain('S');
  });
  it('treats a missing mcState entry as WAIT', () => {
    expect(bootLines([], [], [{ name: 'S' }], []).map(l => l.tag)).toEqual(['WAIT']);
  });
  it('returns [] for empty input', () => expect(bootLines([], [], [], [])).toEqual([]));
});
