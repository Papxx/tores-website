import { describe, it, expect, vi } from 'vitest';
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
  it('survives corrupt and throwing storage', () => {
    const bad = { get: () => '{bad', set: () => {} };
    expect(createAchievements(bad, () => {}).unlocked()).toEqual([]);
    const thrower = { get: () => { throw new Error('x'); }, set: () => { throw new Error('y'); } };
    const a = createAchievements(thrower, () => {});
    expect(a.unlock('sudo')).toBe(true);
  });
  it('unlocks completionist with all 12', () => {
    const onUnlock = vi.fn();
    const a = createAchievements(mem(), onUnlock);
    expect(NON_META).toHaveLength(12);
    NON_META.forEach((id) => a.unlock(id));
    expect(a.has('completionist')).toBe(true);
    expect(onUnlock).toHaveBeenCalledTimes(13);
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
    expect(ACHIEVEMENTS).toHaveLength(13);
    for (const a of ACHIEVEMENTS) {
      for (const l of ['de', 'en']) {
        expect(a[l].title).toBeTruthy();
        expect(a[l].desc).toBeTruthy();
        if (a.hidden) expect(a[l].hint).toBeTruthy();
      }
    }
  });
});
