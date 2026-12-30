import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';

let pushHistory, scaleMax, tracePath, spread;
beforeAll(async () => {
  vi.resetModules();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('SITE_CONFIG', { services: [{ name: 'Demo', url: 'https://example.com' }] });
  ({ pushHistory, scaleMax, tracePath, spread } = await import('../src/modules/services.js'));
});
afterAll(() => vi.unstubAllGlobals());

describe('pushHistory', () => {
  it('hängt an, ohne die alte Liste zu ändern', () => {
    const list = [1, 2];
    expect(pushHistory(list, null, 5)).toEqual([1, 2, null]);
    expect(list).toEqual([1, 2]);
  });
  it('behält nur die letzten Werte', () => {
    expect(pushHistory([1, 2, 3], 4, 3)).toEqual([2, 3, 4]);
  });
});

describe('scaleMax', () => {
  it('nimmt die kleinste Stufe, in die alles passt', () => {
    expect([[], [null], [80, 240], [80, 241], [700, null], [1200], [9999]].map(scaleMax)).toEqual([240, 240, 240, 480, 960, 2400, 2400]);
  });
});

describe('tracePath', () => {
  const trace = (values) => tracePath(values, (i) => i * 10, (ms) => 100 - ms);

  it('verbindet die Messwerte der Reihe nach', () => {
    expect(trace([50, 100, 0])).toBe('M0 50h0L10 0L20 100');
  });
  it('unterbricht die Linie bei Ausfällen', () => {
    expect(trace([10, null, 10, 10])).toBe('M0 90h0M20 90h0L30 90');
  });
  it('kommt mit lauter Ausfällen, einem Wert und gar keinem Wert klar', () => {
    expect([[null, null], [5], []].map(trace)).toEqual(['', 'M0 95h0', '']);
  });
});

describe('spread', () => {
  it('lässt passende Beschriftungen stehen und schiebt überlappende auseinander', () => {
    expect(spread([100, 20], 18, 200)).toEqual([100, 20]);
    expect(spread([50, 45, 47], 18, 200)).toEqual([81, 45, 63]);
  });
  it('bleibt über dem unteren Rand', () => {
    expect(spread([198, 200, 199], 18, 200)).toEqual([164, 200, 182]);
    expect(spread([], 18, 200)).toEqual([]);
  });
});
