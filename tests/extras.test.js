import { describe, it, expect, vi, beforeEach } from 'vitest';

// extras.js hängt an der Shell und an den Prüfungen, beides wird hier ersetzt
const { out, registered, history } = vi.hoisted(() => {
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.SITE_CONFIG = {
    services: [{ name: 'Cloud', url: 'u' }, { name: 'Cloud Backup', url: 'u' }],
    minecraftServers: [{ name: 'Sky-Block Zwei', host: 'h', port: 1 }],
  };
  return { out: [], registered: {}, history: [] };
});
vi.mock('../src/modules/shell.js', () => ({
  print: (html, cls = '') => out.push({ html, cls }),
  registerCommand: (name, fn) => { registered[name] = fn; },
  shellHistory: history,
}));
vi.mock('../src/modules/services.js', async () => {
  const { svcState } = await import('../src/state.js');
  return { checkService: async (i) => { svcState[i] = i ? { status: 'offline', ms: null } : { status: 'online', ms: 7 }; } };
});
vi.mock('../src/modules/minecraft.js', async () => {
  const { mcState } = await import('../src/state.js');
  return { checkMinecraft: async (i) => { mcState[i] = { status: 'online', data: null }; } };
});

const { searchTree, cowsay, completePing, initExtras } = await import('../src/fs/extras.js');

const tree = {
  docs: { 'log.txt': { de: 'Erste Zeile\n  Docker <b>gelernt</b>\ndocker nochmal', en: 'first line' } },
  'docker.txt': { de: 'nichts', en: 'nothing' },
};
initExtras(() => tree);
beforeEach(() => { out.length = 0; });

describe('searchTree', () => {
  it('findet Zeilen ohne Rücksicht auf Groß- und Kleinschreibung', () => {
    expect(searchTree(tree, 'DOCKER', 'de')).toEqual([
      { path: '~/docs/log.txt', line: 'Docker <b>gelernt</b>' },
      { path: '~/docs/log.txt', line: 'docker nochmal' },
      { path: '~/docker.txt', line: '' },
    ]);
  });
  it('sucht nur in der gewählten Sprache', () => {
    expect(searchTree(tree, 'first', 'en')).toHaveLength(1);
    expect(searchTree(tree, 'first', 'de')).toEqual([]);
  });
  it('liefert höchstens 20 Treffer', () => {
    const text = 'x\n'.repeat(50);
    expect(searchTree({ 'a.txt': { de: text, en: text } }, 'x', 'de')).toHaveLength(20);
  });
});

describe('cowsay', () => {
  const bubble = (text) => cowsay(text).split('\n').slice(1, -6);
  it('eine Zeile', () => {
    expect(cowsay('muh').split('\n').slice(0, 3)).toEqual([' _____', '< muh >', ' -----']);
    expect(cowsay('muh')).toContain('(oo)');
  });
  it('bricht nach Wörtern um und zerteilt lange Wörter', () => {
    const lines = bubble(`${'wort '.repeat(20)}${'x'.repeat(80)}`);
    expect(lines[0]).toMatch(/^\/ .* \\$/);
    expect(lines[1]).toMatch(/^\| .* \|$/);
    expect(lines.at(-1)).toMatch(/^\\ .* \/$/);
    expect(new Set(lines.map((l) => l.length)).size).toBe(1);
    expect(lines[0].length).toBeLessThanOrEqual(40);
    expect(lines.join('').match(/x/g)).toHaveLength(80);
  });
  it('verträgt leeren Text und Emojis', () => {
    expect(bubble('')).toEqual(['<  >']);
    expect(bubble('🐄'.repeat(40))).toHaveLength(2);
  });
});

describe('ping', () => {
  it('ohne Argument kommen alle Namen', async () => {
    await registered.ping();
    expect(out[0].cls).toBe('err');
    expect(out[0].html).toContain('Cloud, Cloud Backup, Sky-Block Zwei');
  });
  it('genauer Name vor Namensanfang', async () => {
    await registered.ping('cloud');
    await registered.ping('cloud', 'b');
    expect(out[0].html).toContain('Cloud: Zeit=7 ms');
    expect(out[1]).toEqual({ html: 'Cloud Backup: Zeitüberschreitung', cls: 'err' });
  });
  it('Minecraft ohne Zeit', async () => {
    await registered.ping('sky');
    expect(out[0]).toEqual({ html: 'Antwort von Sky-Block Zwei', cls: '' });
  });
  it('unbekannter Name wird maskiert ausgegeben', async () => {
    await registered.ping('<img>');
    expect(out[0]).toEqual({ html: 'ping: &lt;img&gt;: unbekannter Host', cls: 'err' });
  });
  it('ergänzt auch Namen mit Leerzeichen', () => {
    expect(completePing(['sky'])).toEqual(['Sky-Block Zwei']);
    expect(completePing(['cloud', 'ba'])).toEqual(['Backup']);
    expect(completePing([''])).toEqual(['Cloud', 'Cloud Backup', 'Sky-Block Zwei']);
    expect(completePing(['zzz'])).toEqual([]);
  });
});

describe('find, fortune, history', () => {
  it('find hebt den Pfad hervor und maskiert den Inhalt', () => {
    registered.find('docker', '<b>');
    expect(out[0].html).toBe('<span class="k">~/docs/log.txt</span>: Docker &lt;b&gt;gelernt&lt;/b&gt;');
    registered.find();
    expect(out[1].cls).toBe('err');
  });
  it('cowsay ohne Text sagt einen Spruch', () => {
    registered.cowsay();
    registered.fortune();
    expect(out[0].html).toContain('(oo)');
    expect(out[1].html.length).toBeGreaterThan(10);
  });
  it('history ist nummeriert', () => {
    history.push('help', 'echo <x>');
    registered.history();
    expect(out[0].html).toBe('   1  help\n   2  echo &lt;x&gt;');
  });
});
