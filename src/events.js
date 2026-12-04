// =================================================================
// EVENTS — kleiner Ereignis-Bus zwischen den Modulen
// emit(name, detail) ruft alle mit on(name, fn) angemeldeten Funktionen auf.
// =================================================================
const listeners = new Map();

export function on(name, fn) {
  if (!listeners.has(name)) listeners.set(name, []);
  listeners.get(name).push(fn);
  return () => {
    const list = listeners.get(name);
    const i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
  };
}

export function emit(name, detail) {
  for (const fn of [...(listeners.get(name) || [])]) {
    try { fn(detail); } catch (e) { console.error(`event ${name}:`, e); }
  }
}
