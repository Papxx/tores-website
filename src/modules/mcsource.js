// =================================================================
// MC-QUELLE — Serverliste vom AMP-Proxy, mit Config als Fallback
// =================================================================
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export function parseProxyResponse(json) {
  if (!json || typeof json !== 'object' || !Array.isArray(json.servers)) return null;
  const out = [];
  for (const e of json.servers) {
    if (!e || typeof e.name !== 'string' || typeof e.address !== 'string' || !e.name || !e.address) continue;
    const m = e.address.match(/^(.*):(\d+)$/);
    out.push({
      name: e.name,
      host: m ? m[1] : e.address,
      port: m ? Number(m[2]) : 25565,
      stats: {
        players: num(e.players), maxPlayers: num(e.maxPlayers),
        cpu: num(e.cpu), ramMB: num(e.ramMB), ramMaxMB: num(e.ramMaxMB), tps: num(e.tps),
      },
    });
  }
  return out;
}

export async function loadServerList({ url, fallback, fetchImpl = fetch, timeoutMs = 4000 }) {
  const config = () => ({ source: 'config', servers: fallback.map(s => ({ name: s.name, host: s.host, port: s.port, stats: null })) });
  if (!url) return config();
  let timer;
  try {
    const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('timeout')), timeoutMs); });
    const work = (async () => {
      const res = await fetchImpl(url);
      if (!res || !res.ok) return null;
      return parseProxyResponse(await res.json());
    })();
    work.catch(() => {});
    const servers = await Promise.race([work, timeout]);
    return servers ? { source: 'amp', servers } : config();
  } catch {
    return config();
  } finally {
    clearTimeout(timer);
  }
}
