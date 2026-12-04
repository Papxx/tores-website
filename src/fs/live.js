// Live-Ordner des virtuellen Dateibaums (rein, ohne DOM und ohne DOM-Module, damit es in Node testbar bleibt).
// Alles kommt als Argument herein; Texte gibt es in beiden Sprachen: jede Datei ist { de, en }.

const TXT = {
  de: {
    loading: 'Projekte werden noch von GitHub geladen. Gleich nochmal schauen.',
    error: 'GitHub ist gerade nicht erreichbar. Probier es später nochmal.',
    noDesc: 'keine Beschreibung',
    online: 'online', offline: 'offline', checking: 'prüfe…',
    status: 'Status', players: 'Spieler', address: 'Adresse', desc: 'Beschreibung', lang: 'Sprache',
    stars: 'Sterne', push: 'Letzter Push', url: 'URL', handle: 'Name', platform: 'Plattform',
  },
  en: {
    loading: 'Projects are still loading from GitHub. Check back in a moment.',
    error: 'GitHub is unreachable right now. Try again later.',
    noDesc: 'no description',
    online: 'online', offline: 'offline', checking: 'checking…',
    status: 'Status', players: 'Players', address: 'Address', desc: 'Description', lang: 'Language',
    stars: 'Stars', push: 'Last push', url: 'URL', handle: 'Name', platform: 'Platform',
  },
};

// Dateinamen ohne Leerzeichen und Schrägstriche, damit sie sich in der Shell tippen lassen
export const fileName = (name) => `${String(name).trim().replace(/[\s/]+/g, '-')}.txt`;

const both = (fn) => ({ de: fn('de'), en: fn('en') });
const kv = (rows) => {
  const shown = rows.filter(([, v]) => v !== undefined && v !== null && v !== '');
  const w = Math.max(0, ...shown.map(([k]) => k.length)) + 2;
  return shown.map(([k, v]) => `${(k + ':').padEnd(w)}${v}`).join('\n');
};
const day = (iso) => (iso ? String(iso).slice(0, 10) : '');

// data: { ghState, shownRepos, svcState, services, minecraftServers, mcState, hardware, socials, tagline? }
//   shownRepos = die gerade angezeigten Repos (Auswahl macht der Aufrufer), tagline = { de, en }
// Rückgabe: { about, projects, services, minecraft, hardware, socials } mit je { 'name.txt': { de, en } }
export function buildLiveDirs(data) {
  const { ghState, shownRepos = [], svcState = [], services = [], minecraftServers = [], mcState = [],
    hardware = [], socials = [], tagline = {} } = data;

  const about = { 'whoami.txt': both((l) => `max\n${tagline[l] || ''}`.trimEnd()) };

  const projects = {};
  if (ghState.status === 'loading') projects['README.txt'] = both((l) => TXT[l].loading);
  else if (ghState.status === 'error') projects['README.txt'] = both((l) => TXT[l].error);
  else {
    for (const r of shownRepos) {
      projects[fileName(r.name)] = both((l) => kv([
        ['Repo', r.name],
        [TXT[l].desc, r.description || TXT[l].noDesc],
        [TXT[l].lang, r.language],
        [TXT[l].stars, r.stargazers_count],
        [TXT[l].push, day(r.pushed_at)],
        [TXT[l].url, r.html_url],
      ]));
    }
  }

  const servicesDir = {};
  services.forEach((s, i) => {
    const st = svcState[i] || { status: 'checking', ms: null };
    servicesDir[fileName(s.name)] = both((l) => kv([
      ['Name', s.name],
      [TXT[l].desc, l === 'de' ? s.descDe : s.descEn],
      [TXT[l].status, st.ms != null ? `${TXT[l][st.status] || st.status} (${st.ms} ms)` : (TXT[l][st.status] || st.status)],
      [TXT[l].url, s.url],
    ]));
  });

  const minecraft = {};
  minecraftServers.forEach((s, i) => {
    const st = mcState[i] || { status: 'checking', data: null };
    const p = st.data?.players;
    minecraft[fileName(s.name)] = both((l) => kv([
      ['Name', s.name],
      [TXT[l].status, TXT[l][st.status] || st.status],
      [TXT[l].players, st.status === 'online' ? `${p?.online ?? 0}/${p?.max ?? 0}` : ''],
      [TXT[l].address, `${s.host}:${s.port}`],
      ['CPU', s.stats?.cpu != null ? `${Math.round(s.stats.cpu)} %` : ''],
      ['RAM', s.stats?.ramMB != null ? `${Math.round(s.stats.ramMB)}${s.stats.ramMaxMB != null ? ' / ' + Math.round(s.stats.ramMaxMB) : ''} MB` : ''],
    ]));
  });

  const hw = {};
  for (const h of hardware) {
    hw[fileName(h.title)] = both(() => `max@${h.title}\n` + kv(h.specs.map((x) => [x.label, x.value])));
  }

  const soc = {};
  for (const s of socials) {
    soc[fileName(s.platform)] = both((l) => kv([
      [TXT[l].platform, s.platform],
      [TXT[l].handle, s.handle],
      [TXT[l].url, s.url],
    ]));
  }

  return { about, projects, services: servicesDir, minecraft, hardware: hw, socials: soc };
}
