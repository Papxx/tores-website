import { describe, it, expect } from 'vitest';
import { bootMode, bootLines } from '../src/modules/bootseq.js';

describe('bootMode', () => {
  it('full on first visit', () => expect(bootMode({ seen: false, reduceMotion: false })).toBe('full'));
  it('short when seen', () => expect(bootMode({ seen: true, reduceMotion: false })).toBe('short'));
  it('none with reduced motion', () => {
    expect(bootMode({ seen: false, reduceMotion: true })).toBe('none');
    expect(bootMode({ seen: true, reduceMotion: true })).toBe('none');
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
