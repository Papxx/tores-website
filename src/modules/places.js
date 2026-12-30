import CONFIG from '../config.js';

// =================================================================
// STANDORTE — wo etwas läuft. Jeder Standort bekommt in der Übersicht seine eigene Leitung.
// Ohne "places" in der Config gibt es genau einen Standort, der wie der Host heißt.
// =================================================================
const COLORS = 4; // so viele Leitungsfarben kennt das CSS (c0 bis c3)

export const places = (CONFIG.places.length ? CONFIG.places : [{ id: 'main', name: CONFIG.host }])
  .map((place, i) => ({ ...place, color: `c${i % COLORS}` }));

const byId = (id) => places.find((p) => p.id === id) ?? places[0];
export const placeOf = (item) => byId(item.place);
export const minecraftPlace = () => byId(CONFIG.minecraftPlace);

// Geräte nach Standort sortiert, sonst in der Reihenfolge der Config
export const devices = [...CONFIG.hardware].sort((a, b) => places.indexOf(placeOf(a)) - places.indexOf(placeOf(b)));
