// =================================================================
// STATE — Live-Daten, die mehrere Module lesen (Seite, Shell, Hilfe-Bot)
// Objekte und Arrays werden an Ort und Stelle geändert, nie neu zugewiesen.
// =================================================================
import CONFIG from './config.js';

export const services = CONFIG.services;
// pro Service { status: 'checking' | 'online' | 'offline', ms }
export const svcState = services.map(() => ({ status: 'checking', ms: null }));

// Aktuelle Minecraft-Server { name, host, port, stats }. Startwert ist die Config, danach pflegt minecraft.js die Liste.
export const minecraftServers = CONFIG.minecraftServers.map((s) => ({ ...s, stats: null }));
// pro Server { status: 'checking' | 'online' | 'offline', data }
export const mcState = minecraftServers.map(() => ({ status: 'checking', data: null }));

// status 'loading' | 'ok' | 'error'; log = letzte Commits { sha, repo, msg, url, at };
// history = alle bekannten Commits der letzten 30 Tage { sha, repo, at };
// active = letzte Aktivität; at = Stand der Daten; stale = GitHub antwortet nicht
export const ghState = { status: 'loading', repos: [], log: [], history: [], active: null, at: null, stale: false };
// status 'loading' | 'playing' | 'idle' | 'error'
export const npState = { status: 'loading', data: null };

// Zeitpunkt der letzten vollständigen Prüfung (Date oder null)
export const checkedAt = { svc: null, mc: null };

// --- Kleine Abfragen, die mehrere Module brauchen ---
export const mcAddress = (s) => `${s.host}:${s.port}`;

// Spielerzahlen und Namen eines Minecraft-Servers
export function mcPlayers(i) {
  const p = mcState[i]?.data?.players;
  const list = Array.isArray(p?.list) ? p.list : [];
  return { online: p?.online ?? 0, max: p?.max ?? 0, list, names: list.map((x) => x?.name).filter(Boolean) };
}
