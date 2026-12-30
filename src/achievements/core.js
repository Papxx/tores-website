import { ACHIEVEMENTS } from './list.js';

// Reine Logik ohne DOM. storage = { get(key), set(key, value) } (Strings).
const KEY = 'achievements';
const IDS = ACHIEVEMENTS.map((a) => a.id);
const NON_META = IDS.filter((id) => id !== 'completionist');

// Der Handbuch-Erfolg hieß früher "man" plus Name, alte Spielstände zählen weiter
const migrate = (id) => (/^man[A-Z]/.test(id) ? 'manual' : id);

export function createAchievements(storage, onUnlock) {
  const load = () => {
    try {
      const saved = JSON.parse(storage.get(KEY));
      return Array.isArray(saved) ? [...new Set(saved.map(migrate))].filter((id) => IDS.includes(id)) : [];
    } catch { return []; }
  };
  const save = (ids) => { try { storage.set(KEY, JSON.stringify(ids)); } catch {} };

  // Falls der Speicher kaputt ist, merken wir uns den Stand im RAM
  let mem = load();
  const state = () => {
    const stored = load();
    return stored.length >= mem.length ? (mem = stored) : mem;
  };

  function unlock(id) {
    const cur = state();
    if (!IDS.includes(id) || cur.includes(id)) return false;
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
