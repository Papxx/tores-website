// =================================================================
// MC-QUELLE — Serverliste vom AMP-Proxy, mit Config als Fallback
// =================================================================
const STATS = ['players', 'maxPlayers', 'cpu', 'ramMB', 'ramMaxMB', 'tps'];
const DEFAULT_PORT = 25565;

const isText = (v) => typeof v === 'string' && v !== '';

// Antwort des Proxys in { name, host, port, stats } umwandeln, null = unbrauchbare Antwort
export function parseProxyResponse(json) {
  if (!Array.isArray(json?.servers)) return null;
  return json.servers.filter((e) => isText(e?.name) && isText(e.address)).map((e) => {
    const [, host = e.address, port = DEFAULT_PORT] = e.address.match(/^(.*):(\d+)$/) ?? [];
    const stats = Object.fromEntries(STATS.map((key) => [key, Number.isFinite(e[key]) ? e[key] : null]));
    return { name: e.name, host, port: Number(port), stats };
  });
}

// source: 'amp' | 'config'. Eine leere Liste vom Proxy ist gültig: gerade läuft kein Server.
export async function loadServerList({ url, fallback, fetchImpl = fetch, timeoutMs = 4000 }) {
  const config = { source: 'config', servers: fallback.map((s) => ({ ...s, stats: null })) };
  if (!url) return config;

  const signal = AbortSignal.timeout(timeoutMs);
  const timeout = new Promise((_, reject) => { signal.onabort = () => reject(signal.reason); });
  const load = async () => {
    const res = await fetchImpl(url, { signal });
    return res.ok ? parseProxyResponse(await res.json()) : null;
  };
  try {
    const servers = await Promise.race([load(), timeout]);
    return servers ? { source: 'amp', servers } : config;
  } catch {
    return config;
  }
}
