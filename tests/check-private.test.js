import { describe, expect, it } from 'vitest';
import { addedLines, collectTerms, loadConfig, scanText } from '../scripts/check-private.mjs';

// Auslöser sind zusammengesetzt, damit die Prüfung nicht ihre eigene Testdatei meldet.
const MAIL = ['erika', 'firma-muster.de'].join('@');
const PRIVATE_IP = ['192', '168', '7', '20'].join('.');
const PUBLIC_IP = ['93', '184', '216', '34'].join('.');
const UUID = ['12ab34cd', '56ef', '4a1b', '9c2d', '3e4f5a6b7c8d'].join('-');

const CONFIG = {
  name: 'Erika Muster', user: 'eri', host: 'kistlein', domain: 'kistlein.test', brand: 'homelab',
  skin: UUID.replaceAll('-', ''),
  ampProxyUrl: 'https://amp.anderswo.test/api',
  minecraftServers: [{ name: 'Klotzwelt', host: 'mc.kistlein.test' }, { name: 'Survival', host: '' }],
  socials: [{ handle: '@erimuster', url: 'https://github.com/erimuster' }],
  github: { user: 'erikahub' },
  hardware: [
    { title: 'laptop', specs: [{ value: '16GB' }, { value: 'Rechenwerk 9000' }] },
    { title: 'dachboden', name: 'Rumpelkiste', specs: [] },
    { title: 'nas', name: 'PC' },
  ],
  places: [
    { id: 'a', name: 'Wolkenheim', desc: { de: 'gemietetes Eckregal', en: 'rented' } },
    { id: 'b', name: { de: 'Zuhause', en: 'Home' }, desc: 'daheim' },
  ],
};
const EXAMPLE = 'brand: "homelab", name: "Survival"';

const kinds = (text, terms) => scanText(text, terms).map((f) => f.kind);
const valuesOf = (list) => list.map((t) => t.value);

describe('collectTerms', () => {
  const { terms, skipped } = collectTerms(CONFIG, EXAMPLE);
  const values = valuesOf(terms);

  it('leitet Begriffe aus allen vorgesehenen Feldern ab', () => {
    expect(values).toEqual(expect.arrayContaining(['Erika Muster', 'Erika', 'Muster', 'kistlein', 'kistlein.test', 'amp.anderswo.test',
      'mc.kistlein.test', 'Klotzwelt', 'erimuster', 'erikahub', 'dachboden', 'Rumpelkiste', 'Rechenwerk 9000',
      'Wolkenheim', 'gemietetes Eckregal']));
  });

  it('kennt die Skin-UUID mit und ohne Bindestriche', () => {
    expect(values).toEqual(expect.arrayContaining([UUID, UUID.replaceAll('-', '')]));
  });

  it('lässt kurze und allgemeine Begriffe weg', () => {
    for (const v of ['eri', 'laptop', '16GB', 'github.com', 'PC', 'Zuhause', 'Home', 'rented', 'daheim']) expect(values).not.toContain(v);
  });

  it('meldet Begriffe aus der Vorlage getrennt', () => {
    expect(values).not.toContain('homelab');
    expect(valuesOf(skipped)).toEqual(['homelab', 'Survival']);
  });

  it('nimmt eigene Begriffe immer auf und überspringt Kommentare', () => {
    const own = collectTerms(null, EXAMPLE, '# Kommentar\r\n\r\nxyz\r\nhomelab\n').terms;
    expect(own).toEqual([{ kind: 'Eigener Begriff', value: 'xyz' }, { kind: 'Eigener Begriff', value: 'homelab' }]);
  });

  it('kommt mit einer leeren Config zurecht', () => {
    expect(collectTerms({}).terms).toEqual([]);
  });
});

describe('scanText mit Begriffen', () => {
  const terms = [{ kind: 'Name', value: 'Anna' }, { kind: 'Domain', value: 'anna.test' }];

  it('findet ganze Wörter unabhängig von Groß- und Kleinschreibung', () => {
    expect(scanText('eins\nHallo ANNA!', terms)).toEqual([{ line: 2, kind: 'Name', masked: 'AN***' }]);
    expect(kinds('/home/anna/docs und anna_server', terms)).toEqual(['Name', 'Name']);
  });

  it('ignoriert Begriffe innerhalb anderer Wörter', () => {
    expect(scanText('Savannah, annabell, änna, anna2', terms)).toEqual([]);
  });

  it('bevorzugt den längeren Begriff', () => {
    expect(kinds('https://www.anna.test/', terms)).toEqual(['Domain']);
  });

  it('behandelt Sonderzeichen in Begriffen wörtlich', () => {
    const special = [{ kind: 'Hardware', value: '~1TB (SSD)' }];
    expect(kinds('Platte: ~1TB (SSD)', special)).toEqual(['Hardware']);
    expect(kinds('Platte: ~1TB SSD', special)).toEqual([]);
  });
});

describe('allgemeine Regeln', () => {
  it.each([
    ['E-Mail-Adresse', `Kontakt: ${MAIL}`],
    ['IP-Adresse', `ssh root@${PRIVATE_IP}`],
    ['IP-Adresse', `Server ${PUBLIC_IP}.`],
    ['UUID', `skin: "${UUID}"`],
    ['Privater Schlüssel', ['-----BEGIN OPENSSH', 'PRIVATE KEY-----'].join(' ')],
    ['Zugangstoken', `token=${'gh' + 'p_'}${'a1B2'.repeat(9)}`],
    ['Zugangstoken', `${'github' + '_pat_'}${'a1B2'.repeat(6)}`],
    ['Zugangstoken', `${'AK' + 'IA'}${'ABCD'.repeat(4)}`],
  ])('meldet: %s', (kind, text) => {
    expect(kinds(text)).toEqual([kind]);
  });

  it.each([
    'max@example.com, admin@mail.example.org',
    '12345+octocat@users.noreply.github.com, noreply@github.com, git@github.com:owner/repo.git',
    'gh/JetBrains/JetBrainsMono@v2.304/fonts, actions/checkout@v4, icon@2x.png',
    'http://127.0.0.1:8080, 0.0.0.0, 255.255.255.0, 203.0.113.7',
    'Version 6.8.0, v1.2.3.4, 10.0.26200, 300.1.2.3, 1.2.3.4.5',
    '00000000-0000-0000-0000-000000000000',
  ])('meldet nicht: %s', (text) => {
    expect(scanText(text)).toEqual([]);
  });

  it('gibt nie den ganzen Wert aus', () => {
    expect(scanText(MAIL)[0].masked).toBe('er***');
  });
});

describe('loadConfig', () => {
  it('liest window.SITE_CONFIG', () => {
    expect(loadConfig('window.SITE_CONFIG = { name: "Max", socials: [] };').name).toBe('Max');
  });

  it('meldet fehlende oder kaputte Config als Fehler', () => {
    expect(() => loadConfig('const x = 1;')).toThrow('SITE_CONFIG');
    expect(() => loadConfig('window.SITE_CONFIG = {')).toThrow();
  });
});

describe('addedLines', () => {
  it('ordnet hinzugefügte Zeilen Datei und Zeilennummer zu', () => {
    const patch = [
      'diff --git a/a.js b/a.js', '--- a/a.js', '+++ b/a.js', '@@ -3 +3,2 @@ function x()', '-alt', '+neu', '+++ b/kein-dateiname',
      'diff --git a/mit leer.md b/mit leer.md', 'new file mode 100644', '--- /dev/null', '+++ b/mit leer.md\t', '@@ -0,0 +1 @@', '+Text',
    ].join('\n');
    expect(addedLines(patch)).toEqual([
      { file: 'a.js', line: 3, text: 'neu' },
      { file: 'a.js', line: 4, text: '++ b/kein-dateiname' },
      { file: 'mit leer.md', line: 1, text: 'Text' },
    ]);
  });
});
