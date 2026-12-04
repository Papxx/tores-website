import { ACHIEVEMENTS } from './list.js';

// Reine Logik ohne DOM. storage = { get(key), set(key, value) } (Strings).
const KEY = 'achievements';
const IDS = ACHIEVEMENTS.map((a) => a.id);
const NON_META = IDS.filter((id) => id !== 'completionist');

export function createAchievements(storage, onUnlock) {
  const load = () => {
    try {
      const arr = JSON.parse(storage.get(KEY));
      return Array.isArray(arr) ? arr.filter((id) => IDS.includes(id)) : [];
    } catch { return []; }
  };
  const save = (arr) => { try { storage.set(KEY, JSON.stringify(arr)); } catch {} };

  // Falls der Speicher kaputt ist, merken wir uns den Stand im RAM
  let mem = load();
  const state = () => {
    const fromStore = load();
    return fromStore.length >= mem.length ? (mem = fromStore) : mem;
  };

  function unlock(id) {
    if (!IDS.includes(id)) return false;
    const cur = state();
    if (cur.includes(id)) return false;
    mem = [...cur, id];
    save(mem);
    onUnlock(ACHIEVEMENTS.find((a) => a.id === id));
    if (id !== 'completionist' && NON_META.every((x) => mem.includes(x))) unlock('completionist');
    return true;
  }

  return {
    unlock,
    has: (id) => state().includes(id),
    unlocked: () => [...state()],
    reset() { mem = []; save([]); },
  };
}
