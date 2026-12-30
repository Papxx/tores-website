import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { norm, tokenize, tokenHit, aliasHit, editDistance } from '../src/helpbot/nlp.js';

const SITE = {
  name: 'Max', user: 'max', host: 'homelab',
  about: { de: 'Hi, ich bin Max.', en: 'Hi, I am Max.' },
  minecraftServers: [{ name: 'Survival', host: 'mc.example.com', port: 25565 }, { name: 'Creative', host: 'creative.example.com', port: 25566 }],
  services: [{ name: 'Fotos', descDe: 'Bilder', descEn: 'Pictures', url: 'https://fotos.example.com' }, { name: 'Wiki', url: 'http://wiki.example.com' }],
  socials: [{ platform: 'Github', handle: '@max', url: 'https://example.com/max' }, { platform: 'Chat', handle: 'max' }],
  hardware: [
    { title: 'pc', aliases: ['rechner', 'desktop'], intro: { de: 'Der Rechner für alles.', en: 'The machine for everything.' }, specs: [{ label: 'RAM', value: '32GB' }, { label: 'OS', value: 'Linux' }] },
    { title: 'server', aliases: ['heimserver'], specs: [{ label: 'RAM', value: '16GB' }] },
  ],
  github: { user: 'example' },
  bot: { about: { de: ['Max mag Server.', 'Und Kaffee.'], en: ['Max likes servers.'] }, aboutWords: ['Kaffee'], job: { de: 'Max macht was mit Servern.', en: 'Max works with servers.' } },
};
const REPOS = [
  { name: 'pixelmod', description: 'Ein <b>Mod</b>', html_url: 'https://github.com/example/pixelmod', clone_url: 'https://github.com/example/pixelmod.git', language: 'Java', stargazers_count: 2, pushed_at: '2026-01-02T00:00:00Z', fork: false, topics: ['mod'] },
  { name: 'notes', description: null, html_url: 'https://github.com/example/notes', clone_url: 'https://github.com/example/notes.git', language: 'Go', stargazers_count: 0, pushed_at: '2026-01-01T00:00:00Z', fork: false, topics: [] },
];

// --- Minimaler DOM-Ersatz: genug für setLang(), Starter und Chat ---
class El extends EventTarget {
  constructor() { super(); Object.assign(this, { children: [], attrs: {}, dataset: {}, className: '', html: '', value: '', hidden: true, disabled: true }); }
  get classList() {
    const all = () => this.className.split(' ').filter(Boolean);
    return {
      contains: (c) => all().includes(c),
      add: (c) => { this.className = [...all(), c].join(' '); },
      remove: (c) => { this.className = all().filter((x) => x !== c).join(' '); },
      toggle(c, on = !all().includes(c)) { this[on ? 'add' : 'remove'](c); },
    };
  }
  get innerHTML() { return this.html; }
  set innerHTML(html) { this.html = html; this.children = []; }
  get outerHTML() { return `<div class="${this.className}">${this.html}</div>`; }
  setAttribute(k, v) { this.attrs[k] = v; }
  contains(el) { return el === this || this.children.includes(el); }
  appendChild(el) { el.parent = this; this.children.push(el); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((x) => x !== this); }
  querySelectorAll(sel) { return this.children.filter((x) => x.classList.contains(sel.slice(1))); }
  focus() {}
  scrollIntoView() {}
  fire(type, props = {}) {
    const e = new Event(type, { cancelable: true });
    for (const [k, value] of Object.entries(props)) Object.defineProperty(e, k, { value });
    this.dispatchEvent(e);
  }
}
let els;
const el = (id) => (els[id] ??= new El());

beforeEach(() => {
  vi.resetModules();
  els = {};
  const saved = new Map();
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('sessionStorage', { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} });
  vi.stubGlobal('document', { documentElement: new El(), getElementById: el, createElement: () => new El(), querySelector: () => new El(), querySelectorAll: () => [] });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

// Bot mit eigener Config frisch laden; online = Status aller Server und Services
async function load(config = SITE, { lang = 'de', online = true, github = true } = {}) {
  vi.stubGlobal('SITE_CONFIG', config);
  const engine = await import('../src/helpbot/engine.js');
  const intents = await import('../src/helpbot/intents.js');
  const state = await import('../src/state.js');
  (await import('../src/i18n.js')).setLang(lang);
  if (online) {
    state.svcState.forEach((s) => Object.assign(s, { status: 'online', ms: 12 }));
    state.mcState.forEach((s) => Object.assign(s, { status: 'online', data: { version: '1.21', players: { online: 1, max: 20, list: [{ name: 'Steve' }] } } }));
  }
  if (github) Object.assign(state.ghState, { status: 'ok', repos: REPOS, log: [] });
  return { ...engine, ...intents, state, topic: () => engine.mem.last, ent: () => engine.mem.ent };
}
const text = (res) => res.parts.map((p) => p.s ?? p.items.map((a) => a.label).join(' ')).join('\n');
const actions = (res) => res.parts.flatMap((p) => p.items || []);

describe('nlp', () => {
  it('vereinheitlicht Umlaute, Akzente und Satzzeichen', () => {
    expect(norm('Überrasch Mich, Café, Spaß')).toBe('uberrasch mich, cafe, spass');
    expect(tokenize('  Läuft\'s? ')).toEqual(['lauft', 's']);
  });
  it('bewertet Treffer abgestuft', () => {
    expect(tokenHit('projekt', 'projekt')).toBe(3);
    expect(tokenHit('projekte', 'projekt')).toBe(2.5);
    expect(tokenHit('minecaft', 'minecraft')).toBe(2);
    expect(tokenHit('haus', 'minecraft')).toBe(0);
    expect(editDistance('harwdare', 'hardware')).toBe(1);
  });
  it('kurze Namen zählen nur exakt', () => {
    expect(aliasHit(['pcs'], ' pcs ', 'pc')).toBe(false);
    expect(aliasHit(['mein', 'pc'], ' mein pc ', 'PC')).toBe(true);
    expect(aliasHit(['survivl'], ' survivl ', 'Survival')).toBe(true);
    expect(aliasHit(['x'], ' x ', '???')).toBe(false);
  });
});

describe('Fragen verstehen', () => {
  it('verzeiht Tippfehler', async () => {
    const b = await load();
    b.understand('minecaft');
    expect(b.topic()).toBe('mc');
    b.understand('harware');
    expect(b.topic()).toBe('hw');
  });
  it('nur ein Name reicht, und das Thema bleibt erhalten', async () => {
    const b = await load();
    b.understand('survival?');
    expect([b.topic(), b.ent().index]).toEqual(['mc', 0]);
    b.understand('und der pc?');
    expect([b.topic(), b.ent().type]).toEqual(['hw', 'hw']);
    b.understand('fotos?');
    expect(b.topic()).toBe('services');
    b.understand('pixelmod?');
    expect([b.topic(), b.ent().name]).toEqual(['repos', 'pixelmod']);
    b.understand('wie joine ich?');
    b.understand('und creative?');
    expect([b.topic(), b.ent().index]).toEqual(['join', 1]);
  });
  it('kennt die Begriffe der Schaltwarte', async () => {
    const b = await load();
    const topics = { 'wie funktioniert der handbetrieb': 'secrets', 'welche technik': 'hw', 'was heissen die lampen': 'board', 'wand streichen': 'theme', 'was ist eine schaltwarte': 'site' };
    for (const [question, topic] of Object.entries(topics)) {
      b.understand(question);
      expect(b.topic(), question).toBe(topic);
    }
  });
  it('"und der andere?" wechselt zum anderen Server', async () => {
    const b = await load();
    b.understand('welche version hat survival?');
    expect(text(b.understand('und der andere?'))).toContain('Creative');
    expect([b.topic(), b.ent().name]).toEqual(['version', 'Creative']);
    expect(text(b.understand('und der andere?'))).toContain('Survival');
  });
  it('findet den gemerkten Server wieder, wenn sich die Liste ändert', async () => {
    const b = await load();
    b.understand('survival');
    b.state.minecraftServers.reverse();
    expect(text(b.understand('mehr dazu'))).toContain('Survival');
  });
  it('fragt nach, wenn unklar ist, welcher andere gemeint ist', async () => {
    const b = await load();
    b.understand('hardware');
    expect(b.understand('und der andere?').chips).toEqual(['pc', 'server']);
  });
  it('bietet nach drei Fehlversuchen den Kontakt an', async () => {
    const b = await load();
    const [one, two, three] = ['qqq', 'zzz', 'vvv'].map((q) => b.understand(q));
    expect(actions(one)).toEqual([]);
    expect(actions(two)).toEqual([]);
    expect(actions(three).map((a) => a.value)).toEqual(['@max', 'https://example.com/max', 'max']);
    expect(text(three)).toContain('Max');
    expect(b.mem.strikes).toBe(0);
  });
  it.each(['de', 'en'])('jeder Vorschlag führt zum passenden Thema (%s)', async (lang) => {
    const b = await load(SITE, { lang });
    for (const key of Object.keys(b.CHIP).filter((k) => k !== 'other')) {
      b.setMemory();
      b.understand(b.chips(key)[0]);
      expect(b.topic(), b.chips(key)[0]).toBe(key);
    }
  });
});

describe('Antworten', () => {
  const cases = ['de', 'en'].flatMap((lang) => [
    ['volle Config', lang, SITE, {}],
    ['alles offline', lang, SITE, { online: false, github: false }],
    ['leere Config', lang, { bot: {} }, { github: false }],
    ['gar keine Config', lang, undefined, {}],
  ]);
  it.each(cases)('jedes Thema antwortet: %s (%s)', async (_name, lang, config, opts) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const b = await load(config, { lang, ...opts });
    for (const intent of b.HELP_INTENTS) {
      const res = intent.answer({ tokens: [], qflat: ' ', ents: [], mem: b.mem });
      expect(res.parts.length, intent.id).toBeGreaterThan(0);
      expect(res.parts.every((p) => p.s || p.items?.length), intent.id).toBe(true);
      expect(text(res) + res.chips.join(), intent.id).not.toMatch(/undefined|null|NaN|\[object/);
    }
  });
  it('"Wer ist ...?" antwortet mit den Texten aus der Config', async () => {
    const b = await load();
    const res = b.understand('Wer ist Max?');
    expect(res.parts.slice(0, 2).map((p) => p.s)).toEqual(SITE.bot.about.de);
    expect(actions(res)[0]).toMatchObject({ kind: 'cmd', value: 'ls ~' });
    b.understand('kaffee');
    expect(b.topic()).toBe('about');
  });
  it('ohne bot.about gilt der Über-mich-Text der Seite', async () => {
    const b = await load({ ...SITE, bot: {} });
    expect(b.understand('Wer ist Max?').parts[0].s).toBe('Hi, ich bin Max.');
  });
  it('Links ohne https entfallen, fremde Texte werden maskiert', async () => {
    const b = await load({ ...SITE, minecraftServers: [{ name: '<img src=x>', host: 'h', port: 1 }] });
    expect(actions(b.understand('services')).map((a) => a.value)).toEqual(['https://fotos.example.com']);
    expect(text(b.understand('minecraft'))).toContain('&lt;img src=x&gt;');
    expect(text(b.understand('minecraft'))).not.toContain('<img');
    expect(text(b.understand('pixelmod')).split('\n').slice(1).join()).not.toContain('<b>');
  });
  it('erzählt keinen Witz doppelt', async () => {
    const b = await load();
    const { JOKES } = await import('../src/jokes.js');
    const told = JOKES.map(() => text(b.understand('witz')));
    expect(new Set(told).size).toBe(JOKES.length);
  });
});

describe('Starter und Fenster', () => {
  const CHAT = '../src/helpbot/chat.js', SHELL = '../src/modules/shell.js';
  const shown = () => el('help-msgs').children.map((x) => x.className);
  const start = async () => {
    el('help-fab'); el('help-panel');
    (await import('../src/helpbot/launcher.js')).initHelpbot();
  };
  beforeEach(() => vi.stubGlobal('SITE_CONFIG', SITE));
  afterEach(() => { vi.doUnmock(CHAT); vi.doUnmock(SHELL); });

  it('öffnet sofort und klappt nach einem Ladefehler beim nächsten Klick', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const openHelp = vi.fn();
    let broken = true;
    vi.doMock(CHAT, () => { if (broken) throw new Error('offline'); return { openHelp }; });
    await start();
    el('help-fab').fire('click');
    expect(el('help-panel').hidden).toBe(false);
    await vi.waitFor(() => expect(el('help-panel').hidden).toBe(true));
    expect(el('help-fab').attrs['aria-expanded']).toBe('false');
    broken = false;
    el('help-fab').fire('click');
    await vi.waitFor(() => expect(openHelp).toHaveBeenCalled());
    expect(el('help-panel').hidden).toBe(false);
  });

  it('zeigt den Hinweis einmal pro Sitzung', async () => {
    vi.useFakeTimers();
    await start();
    vi.advanceTimersByTime(7000);
    expect(el('help-teaser').hidden).toBe(false);
    el('help-teaser-close').fire('click');
    expect(el('help-teaser').hidden).toBe(true);
    expect(sessionStorage.getItem('help-teased')).toBe('1');
  });

  it('begrüßt einmal, beantwortet Fragen, merkt sich den Verlauf und schließt mit Taste und Escape', async () => {
    const runCommand = vi.fn();
    vi.doMock(SHELL, () => ({ runCommand, shellInput: new El() }));
    await start();
    await import(CHAT); // vorab laden, sonst läuft auf langsamen Rechnern die Wartezeit unten ab
    const { on } = await import('../src/events.js');
    const asked = vi.fn();
    on('help:ask', asked);
    el('help-fab').fire('click');
    el('help-fab').fire('click'); // dieselbe Taste schließt wieder
    expect([el('help-panel').hidden, el('help-fab').attrs['aria-expanded']]).toEqual([true, 'false']);
    el('help-fab').fire('click');
    expect(el('help-fab').attrs['aria-expanded']).toBe('true');
    await vi.waitFor(() => expect(shown()).toEqual(['msg bot', 'msg bot', 'msg-time bot', 'help-chips']));

    const input = el('help-input');
    input.value = 'Wer ist Max?';
    input.fire('input');
    expect(el('help-send').disabled).toBe(false);
    el('help-form').fire('submit');
    expect(asked).toHaveBeenCalledWith('Wer ist Max?');
    expect(input.value).toBe('');
    expect(shown()).not.toContain('help-chips'); // alte Vorschläge verschwinden sofort
    await vi.waitFor(() => expect(JSON.parse(sessionStorage.getItem('help-chat-v2')).mem.last).toBe('about'));
    expect(shown().filter((c) => c === 'help-chips')).toHaveLength(1);

    input.fire('keydown', { key: 'ArrowUp' });
    expect(input.value).toBe('Wer ist Max?');
    el('help-msgs').fire('click', { target: { closest: () => ({ dataset: { act: 'theme', val: 'amber' } }) } });
    expect(shown().at(-1)).toBe('msg-note');
    el('help-msgs').fire('click', { target: { closest: () => ({ dataset: { act: 'cmd', val: 'ls ~' } }) } });
    expect(runCommand).toHaveBeenCalledWith('ls ~');
    expect(el('shell').classList.contains('open')).toBe(true); // Schublade ist ausgefahren
    expect(el('help-panel').hidden).toBe(true);

    el('help-fab').fire('click');
    el('help-panel').fire('keydown', { key: 'Escape' });
    expect(el('help-fab').attrs['aria-expanded']).toBe('false');
  });

  it('"Neuer Chat" bricht laufende Antworten ab', async () => {
    vi.doMock(SHELL, () => ({ runCommand: vi.fn(), shellInput: new El() }));
    await start();
    await import(CHAT); // vorab laden, sonst läuft auf langsamen Rechnern die Wartezeit unten ab
    el('help-fab').fire('click');
    await vi.waitFor(() => expect(shown()).toContain('msg bot typing'), { interval: 1 });
    el('help-restart').fire('click');
    el('help-restart').fire('click');
    await vi.waitFor(() => expect(shown()).toContain('help-chips'));
    expect(shown()).toEqual(['msg bot', 'msg bot', 'msg-time bot', 'help-chips']);
  });
});
