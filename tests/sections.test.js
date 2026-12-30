import { describe, it, expect, vi } from 'vitest';

vi.hoisted(() => {
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.SITE_CONFIG = { user: 'max' };
});
const { motdHtml } = await import('../src/modules/motd.js');
const { machine } = await import('../src/modules/hardware.js');
const { kindOf, numberParts, drawing } = await import('../src/modules/drawings.js');
const { parseGB } = await import('../src/util.js');

describe('motdHtml', () => {
  it('wandelt Farben und Stile um, eine neue Farbe setzt die Stile zurück', () => {
    expect(motdHtml('Hi §a§lgrün§crot§r normal')).toBe('Hi <span style="color:#55ff55;font-weight:700">grün</span><span style="color:#ff6b6b">rot</span> normal');
  });
  it('versteht Hex-Farben und wirft unbekannte Codes weg', () => {
    expect(motdHtml('§x§1§2§a§b§C§Dbunt')).toBe('<span style="color:#12abCD">bunt</span>');
    expect(motdHtml('§kgeheim§z!')).toBe('geheim!');
  });
  it('lässt kein HTML durch', () => {
    expect(motdHtml('§a<img src=x onerror=alert(1)>')).toBe('<span style="color:#55ff55">&lt;img src=x onerror=alert(1)&gt;</span>');
  });
});

const specs = (...list) => list.map(([label, value]) => ({ label, value }));

describe('kindOf', () => {
  it('nimmt die Angabe aus der Config, sonst das Betriebssystem', () => {
    expect(kindOf({ kind: 'mini', specs: specs(['OS', 'Windows 11']) })).toBe('mini');
    expect(kindOf({ kind: 'toaster', specs: specs(['OS', 'Windows 11']) })).toBe('tower');
    expect(kindOf({ specs: specs(['OS', 'Proxmox']) })).toBe('mini');
    expect(kindOf({ specs: specs(['OS', 'Linux']) })).toBe('server');
    expect(kindOf({})).toBe('server');
  });
});

describe('numberParts', () => {
  it('nummeriert gezeichnete Teile in der Reihenfolge der Angaben', () => {
    expect(numberParts(specs(['RAM', '16GB'], ['CPU', '8 Kerne'], ['OS', 'Linux'], ['Board', 'X1']), 'tower'))
      .toEqual({ numbers: [1, 2, null, 3], callouts: [[1, 'ram'], [2, 'cpu'], [3, 'board']] });
    expect(numberParts([], 'server')).toEqual({ numbers: [], callouts: [] });
  });
  it('gibt der Grafik im Prozessor die Nummer der CPU, einer echten Karte die eigene', () => {
    expect(numberParts(specs(['CPU', 'A'], ['GPU', 'iGPU']), 'tower').numbers).toEqual([1, 1]);
    expect(numberParts(specs(['CPU', 'A'], ['GPU', 'Karte']), 'tower').numbers).toEqual([1, 2]);
    expect(numberParts(specs(['CPU', 'A'], ['GPU', 'Karte']), 'server')).toEqual({ numbers: [1, 1], callouts: [[1, 'cpu']] });
  });
  it('stellt die externe Platte nur bei Bedarf daneben', () => {
    expect(numberParts(specs(['Storage', '1TB SSD']), 'mini').callouts).toEqual([[1, 'storage']]);
    expect(numberParts(specs(['Storage', '1TB SSD / 2TB USB-HDD']), 'mini').callouts).toEqual([[1, 'storage'], [1, 'external']]);
    expect(numberParts(specs(['Storage', '1TB USB'], ['Extern', '2TB']), 'mini')).toEqual({ numbers: [1, 2], callouts: [[1, 'storage'], [2, 'external']] });
    expect(numberParts(specs(['Extern', '2TB']), 'server')).toEqual({ numbers: [null], callouts: [] });
  });
});

describe('drawing', () => {
  it('macht Platz für die externe Platte und kennt den Einspeisepunkt', () => {
    expect(drawing('mini', [])).toMatch(/^<svg width="144" .*data-inlet="48,56"/);
    expect(drawing('mini', [[1, 'external']])).toMatch(/^<svg width="336" .*cable/s);
    expect(drawing('tower', [])).toContain('viewBox="0 -16 336 304" data-inlet="240,34"');
  });
  it('färbt nichts fest ein, sonst passt das dunkle Theme nicht', () => {
    for (const kind of ['server', 'mini', 'tower']) expect(drawing(kind, [])).not.toMatch(/fill=|stroke=|#[0-9a-f]{3,6}/i);
  });
});

describe('machine', () => {
  it('zeigt jede Angabe genau einmal und maskiert sie', () => {
    const html = machine({ title: 'kiste', name: 'Kiste', desc: { de: 'Steht im Keller.' }, intro: { de: 'Fürs Gespräch.' },
      specs: specs(['CPU', 'Kern <N1>'], ['Storage', '512GB SSD / 2TB HDD'], ['OS', 'Linux']) });
    for (const text of ['>Kiste<', 'Steht im Keller.', 'Kern &lt;N1&gt;', '512GB SSD', '2TB HDD', 'Linux', '>Speicher<']) expect(html.split(text), text).toHaveLength(2);
    expect(html.match(/class="disk"/g)).toHaveLength(2);
    expect(html).not.toContain('Fürs Gespräch.');
    expect(html).toContain('<td class="pos" aria-hidden="true"><b>1</b></td><th scope="row">CPU</th>');
  });
  it('zeigt jeden Gast mit seiner Art', () => {
    const html = machine({ title: 'x', specs: specs(['Guests', 'Docker (VM), Pi-hole (LXC), Test']) });
    expect(html.match(/<span class="guest">.*?<\/span>/g)).toEqual([
      '<span class="guest"><i>VM</i> Docker</span>', '<span class="guest"><i>LXC</i> Pi-hole</span>', '<span class="guest">Test</span>',
    ]);
    expect(html).toContain('>Gäste<');
  });
  it('kommt ohne Angaben aus und trägt das Schild des Standorts nur, wenn es eins bekommt', () => {
    expect(machine({ title: 'leer', intro: { de: 'Nur ein Satz.' } })).toMatch(/<div class="place"><\/div>[\s\S]*leer[\s\S]*Nur ein Satz\./);
    expect(machine({ title: 'leer' }, '<b>Hier</b>')).toContain('<div class="place"><b>Hier</b></div>');
  });
});

describe('parseGB', () => {
  it('rechnet in GB um', () => {
    expect([parseGB('32GB'), parseGB('~62.5GB'), parseGB('1,5 TB'), parseGB('viel'), parseGB()]).toEqual([32, 62.5, 1536, null, null]);
  });
});
