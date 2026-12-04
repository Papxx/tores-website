// =================================================================
// STATE — Live-Daten, die mehrere Module lesen (Seite, Shell, Hilfe-Bot)
// Objekte und Arrays werden an Ort und Stelle geändert, nie neu zugewiesen.
// =================================================================
import CONFIG from './config.js';

// Services: pro Eintrag { status: 'checking' | 'online' | 'offline', ms }
export const svcState = CONFIG.services.map(() => ({ status: 'checking', ms: null }));

// Minecraft: pro Server { status: 'checking' | 'online' | 'offline', data }
// Startet leer; minecraft.js passt Länge und Inhalt an die aktuelle Serverliste an.
export const mcState = [];

// GitHub: status 'loading' | 'ok' | 'error'
export const ghState = { status: 'loading', repos: [], events: [] };

// Now Playing: status 'loading' | 'playing' | 'idle' | 'error'
export const npState = { status: 'loading', data: null };

// Zeitpunkt der letzten vollständigen Prüfung (Date oder null)
const checkedAt = { svc: null, mc: null };
export const getSvcCheckedAt = () => checkedAt.svc;
export const setSvcCheckedAt = (d) => { checkedAt.svc = d; };
export const getMcCheckedAt = () => checkedAt.mc;
export const setMcCheckedAt = (d) => { checkedAt.mc = d; };
