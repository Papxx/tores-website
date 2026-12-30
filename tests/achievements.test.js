import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { ACHIEVEMENTS } from '../src/achievements/list.js';
import { createAchievements } from '../src/achievements/core.js';

const mem = (init = {}) => {
  const m = { ...init };
  return { get: (k) => (k in m ? m[k] : null), set: (k, v) => { m[k] = v; } };
};
const NON_META = ACHIEVEMENTS.filter((a) => a.id !== 'completionist').map((a) => a.id);

describe('createAchievements', () => {
  it('unlocks once', () => {
    const onUnlock = vi.fn();
    const a = createAchievements(mem(), onUnlock);
    expect(a.unlock('sudo')).toBe(true);
    expect(a.unlock('sudo')).toBe(false);
    expect(a.has('sudo')).toBe(true);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });
  it('rejects unknown ids', () => {
    expect(createAchievements(mem(), () => {}).unlock('nope')).toBe(false);
  });
  it('persists via storage', () => {
    const s = mem();
    createAchievements(s, () => {}).unlock('rm');
    expect(createAchievements(s, () => {}).has('rm')).toBe(true);
  });
  it('migrates the old id of the manual achievement', () => {
    const s = mem({ achievements: '["sudo","manFoo"]' });
    const a = createAchievements(s, () => {});
    expect(a.unlocked()).toEqual(['sudo', 'manual']);
    expect(a.unlock('manual')).toBe(false);
    a.unlock('rm');
    expect(JSON.parse(s.get('achievements'))).toEqual(['sudo', 'manual', 'rm']);
    expect(createAchievements(mem({ achievements: '["manFoo","manual"]' }), () => {}).unlocked()).toEqual(['manual']);
  });
  it('survives corrupt and throwing storage', () => {
    const bad = { get: () => '{bad', set: () => {} };
    expect(createAchievements(bad, () => {}).unlocked()).toEqual([]);
    const thrower = { get: () => { throw new Error('x'); }, set: () => { throw new Error('y'); } };
    const a = createAchievements(thrower, () => {});
    expect(a.unlock('sudo')).toBe(true);
  });
  it('unlocks completionist with all others', () => {
    const onUnlock = vi.fn();
    const a = createAchievements(mem(), onUnlock);
    expect(NON_META).toHaveLength(16);
    NON_META.forEach((id) => a.unlock(id));
    expect(a.has('completionist')).toBe(true);
    expect(onUnlock).toHaveBeenCalledTimes(17);
  });
  it('reset clears', () => {
    const a = createAchievements(mem(), () => {});
    a.unlock('sudo');
    a.reset();
    expect(a.unlocked()).toEqual([]);
  });
});

describe('ACHIEVEMENTS list', () => {
  it('has complete texts', () => {
    expect(ACHIEVEMENTS).toHaveLength(17);
    for (const a of ACHIEVEMENTS) {
      for (const l of ['de', 'en']) {
        expect(a[l].title).toBeTruthy();
        expect(a[l].desc).toBeTruthy();
        if (a.hidden) expect(a[l].hint).toBeTruthy();
      }
    }
  });
});

describe('Leuchtmeldetafel', () => {
  const commands = {}, saved = new Map(), els = {};
  const el = (id) => (els[id] ??= Object.assign(new EventTarget(), { innerHTML: '', textContent: '', dataset: { theme: 'green' }, setAttribute() {}, appendChild() {}, remove() {} }));
  const lit = () => els['awards-board'].innerHTML.match(/class="window on"/g)?.length ?? 0;
  let emit, setLang;

  beforeAll(async () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('localStorage', { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) });
    vi.stubGlobal('document', { getElementById: el, createElement: () => el('new'), documentElement: el('html'), body: el('body'), querySelectorAll: () => [] });
    vi.doMock('../src/modules/shell.js', () => ({ print() {}, registerCommand: (name, fn) => { commands[name] = fn; } }));
    ({ emit } = await import('../src/events.js'));
    ({ setLang } = await import('../src/i18n.js'));
    (await import('../src/achievements/ui.js')).initAchievements();
    setLang('de');
  });
  afterAll(() => { vi.doUnmock('../src/modules/shell.js'); vi.unstubAllGlobals(); vi.useRealTimers(); });

  it('verrät geheime Erfolge erst nach dem Freischalten', () => {
    const board = () => els['awards-board'].innerHTML;
    expect(board().match(/class="window/g)).toHaveLength(17);
    expect(lit()).toBe(0);
    expect(board()).not.toContain('Alter Hase');
    expect(board()).toContain('Schlangenbeschwörer');
    emit('konami');
    expect(lit()).toBe(1);
    expect(board()).toContain('Alter Hase');
    expect(els['awards-summary'].textContent).toContain('1 von 17');
  });
  it('zeichnet nach Sprachwechsel und Reset neu', () => {
    setLang('en');
    expect(els['awards-board'].innerHTML).toContain('Old Hand');
    commands.achievements('reset');
    expect(lit()).toBe(0);
    expect(els['awards-summary'].textContent).toContain('0 of 17');
  });
});
