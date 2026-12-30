// =================================================================
// EVENTS — kleiner Ereignis-Bus zwischen den Modulen
// emit(name, detail) ruft alle mit on(name, fn) angemeldeten Funktionen auf.
// =================================================================
const listeners = new Map();

export function on(name, fn) {
  listeners.set(name, [...(listeners.get(name) ?? []), fn]);
}

export function emit(name, detail) {
  for (const fn of listeners.get(name) ?? []) {
    try { fn(detail); } catch (e) { console.error(`event ${name}:`, e); }
  }
}
