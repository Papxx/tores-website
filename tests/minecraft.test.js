import { describe, it, expect, vi } from 'vitest';

vi.hoisted(() => {
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.SITE_CONFIG = { minecraftIcons: { 'a.x:1': 'data:image/png;base64,AAAA' } };
});
const { gauges, slots, rememberIcon, serverIcon } = await import('../src/modules/minecraft.js');

describe('gauges', () => {
  it('liefert Text, Füllung und Zustand pro Instrument', () => {
    expect(gauges({ cpu: 12.4, ramMB: 5939, ramMaxMB: 6144, tps: 16 })).toEqual([
      { label: 'CPU', text: '12 %', fill: 12, state: '' },
      { label: 'RAM', text: '5,8/6 GB', fill: 97, state: 'bad' },
      { label: 'TPS', text: '16,0', fill: 80, state: '' },
    ]);
  });
  it('lässt fehlende Werte weg, ohne Höchstwert gibt es keine Säule', () => {
    expect(gauges({ cpu: null, ramMB: 1024, ramMaxMB: null, tps: null })).toEqual([{ label: 'RAM', text: '1 GB', fill: 0, state: 'free' }]);
    expect(gauges({})).toEqual([]);
    expect(gauges(null)).toEqual([]);
  });
  it('bleibt auf der Skala und warnt, wenn es eng wird', () => {
    expect(gauges({ cpu: 140, tps: 23 }).map(({ text, fill, state }) => [text, fill, state])).toEqual([['140 %', 100, 'bad'], ['20,0', 100, '']]);
    expect(gauges({ tps: 9.5 })[0]).toMatchObject({ fill: 48, state: 'bad' });
  });
});

describe('slots', () => {
  const lamps = (html) => [html.match(/<i/g)?.length ?? 0, html.match(/class="on"/g)?.length ?? 0];
  it('zeigt eine Lampe pro Platz, belegte leuchten', () => {
    expect(lamps(slots(3, 20))).toEqual([20, 3]);
    expect(lamps(slots(0, 5))).toEqual([5, 0]);
    expect(slots(0, 0)).toBe('');
  });
  it('wird bei vielen Plätzen zum Balken', () => {
    expect(slots(25, 100)).toContain('width:25%');
    expect(lamps(slots(25, 100))).toEqual([1, 0]);
  });
});

describe('serverIcon', () => {
  it('nimmt das zuletzt gesehene Icon, sonst das aus der Config', () => {
    expect(serverIcon('a.x:1')).toBe('data:image/png;base64,AAAA');
    rememberIcon('a.x:1', 'data:image/png;base64,BBBB');
    rememberIcon('a.x:1', undefined); // Server ist wieder aus
    expect(serverIcon('a.x:1')).toBe('data:image/png;base64,BBBB');
  });
  it('nimmt nur echte Bilddaten an', () => {
    rememberIcon('b.x:2', 'data:image/png;base64,AA)"><script>');
    expect(serverIcon('b.x:2')).toBe('');
  });
});
