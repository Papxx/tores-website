// Live-Ordner des virtuellen Dateibaums (rein, ohne DOM und ohne DOM-Module, damit es in Node testbar bleibt).
// Alles kommt als Argument herein; Texte gibt es in beiden Sprachen: jede Datei ist { de, en }.

const TXT = {
  de: {
    loading: 'Projekte werden noch von GitHub geladen. Gleich nochmal schauen.',
    error: 'GitHub ist gerade nicht erreichbar. Probier es später nochmal.',
    noDesc: 'keine Beschreibung',
    online: 'online', offline: 'offline', checking: 'prüfe…',
    status: 'Status', players: 'Spieler', address: 'Adresse', desc: 'Beschreibung', lang: 'Sprache',
    stars: 'Sterne', push: 'Letzter Push', platform: 'Plattform',
  },
  en: {
    loading: 'Projects are still loading from GitHub. Check back in a moment.',
    error: 'GitHub is unreachable right now. Try again later.',
    noDesc: 'no description',
    online: 'online', offline: 'offline', checking: 'checking…',
    status: 'Status', players: 'Players', address: 'Address', desc: 'Description', lang: 'Language',
    stars: 'Stars', push: 'Last push', platform: 'Platform',
  },
};

// Dateinamen ohne Leerzeichen und Schrägstriche, damit sie sich in der Shell tippen lassen
const fileName = (name) => `${String(name).trim().replace(/[\s/]+/g, '-')}.txt`;

// Eine Datei: fn bekommt die Texte und das Kürzel der jeweiligen Sprache
const file = (fn) => ({ de: fn(TXT.de, 'de'), en: fn(TXT.en, 'en') });

// Ein Ordner: pro Eintrag eine Datei
const dir = (items, nameOf, textOf) =>
  Object.fromEntries(items.map((item, i) => [fileName(nameOf(item)), file((tx, lang) => textOf(item, tx, lang, i))]));

// [Name, Wert]-Paare als ausgerichtete Zeilen, leere Werte fallen weg
function table(rows) {
  const shown = rows.filter(([, v]) => v !== undefined && v !== null && v !== '');
  const w = Math.max(0, ...shown.map(([k]) => k.length)) + 2;
  return shown.map(([k, v]) => `${`${k}:`.padEnd(w)}${v}`).join('\n');
}

const serviceText = (s, st, tx, lang) => table([
  ['Name', s.name],
  [tx.desc, lang === 'de' ? s.descDe : s.descEn],
  [tx.status, st.ms != null ? `${tx[st.status]} (${st.ms} ms)` : tx[st.status]],
  ['URL', s.url],
]);

function minecraftText(s, st, tx) {
  const p = st.data?.players;
  const { cpu, ramMB, ramMaxMB } = s.stats ?? {};
  const ram = [ramMB, ramMaxMB].filter((mb) => mb != null).map(Math.round).join(' / ');
  return table([
    ['Name', s.name],
    [tx.status, tx[st.status]],
    [tx.players, st.status === 'online' ? `${p?.online ?? 0}/${p?.max ?? 0}` : ''],
    [tx.address, `${s.host}:${s.port}`],
    ['CPU', cpu != null ? `${Math.round(cpu)} %` : ''],
    ['RAM', ramMB != null ? `${ram} MB` : ''],
  ]);
}

// Datum in der Zeitzone des Besuchers, das schwedische Format ist JJJJ-MM-TT
const localDay = (iso) => (iso ? new Date(iso).toLocaleDateString('sv-SE') : '');

const repoText = (r, tx) => table([
  ['Repo', r.name],
  [tx.desc, r.description || tx.noDesc],
  [tx.lang, r.language],
  [tx.stars, r.stargazers_count],
  [tx.push, localDay(r.pushed_at)],
  ['URL', r.html_url],
]);

// shownRepos = die gerade angezeigten Repos (Auswahl macht der Aufrufer), tagline = { de, en }
// Rückgabe: { about, projects, services, minecraft, hardware, socials } mit je { 'name.txt': { de, en } }
export function buildLiveDirs({
  user, tagline = {}, ghState, shownRepos = [], services = [], svcState = [],
  minecraftServers = [], mcState = [], hardware = [], socials = [],
}) {
  const checking = { status: 'checking' };
  return {
    about: { 'whoami.txt': file((_, lang) => `${user}\n${tagline[lang] || ''}`.trimEnd()) },
    projects: ghState.status === 'ok'
      ? dir(shownRepos, (r) => r.name, repoText)
      : { 'README.txt': file((tx) => tx[ghState.status]) },
    services: dir(services, (s) => s.name, (s, tx, lang, i) => serviceText(s, svcState[i] ?? checking, tx, lang)),
    minecraft: dir(minecraftServers, (s) => s.name, (s, tx, _, i) => minecraftText(s, mcState[i] ?? checking, tx)),
    hardware: dir(hardware, (h) => h.title, (h) => `${user}@${h.title}\n${table((h.specs ?? []).map((x) => [x.label, x.value]))}`),
    socials: dir(socials, (s) => s.platform, (s, tx) => table([[tx.platform, s.platform], ['Name', s.handle], ['URL', s.url]])),
  };
}
