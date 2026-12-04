import CONFIG from '../config.js';
import { $, esc, safeUrl, reduceMotion, timeStr } from '../util.js';
import { t, getLang, setLang } from '../i18n.js';
import { emit } from '../events.js';
import { svcState, mcState, ghState, npState, getSvcCheckedAt, getMcCheckedAt } from '../state.js';
import { services } from './services.js';
import { minecraftServers } from './minecraft.js';
import { GH, langColor, relTime, ownRepos, pickRepos, buildLog } from './projects.js';
import { socials } from './socials.js';
import { setTheme } from './theme.js';
import { commands, runCommand, shellInput } from './shell.js';

// =================================================================
// HILFE-FENSTER — Bot mit den Live-Daten der Seite.
// Ehrlich gesagt keine echte KI: Stichwörter, Tippfehler-Toleranz, Gesprächskontext und Live-Daten.
// Neue Themen: unten in HELP_INTENTS einen Eintrag ergänzen (words = Stichwörter, phrases = ganze Wortgruppen).
// =================================================================
const L = (de, en) => (getLang() === 'de' ? de : en);
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
const norm = (str) => String(str).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
const flat = (str) => ` ${norm(str).replace(/[^a-z0-9]+/g, ' ').trim()} `;
const tokenize = (str) => flat(str).trim().split(' ').filter(Boolean);

// Damerau-Levenshtein mit Abbruch, für Tippfehler wie "minecaft" oder "harware"
function editDistance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

// 3 = exakt, 2.5 = Wortanfang ("projekte" -> "projekt"), 2 = Tippfehler, 0 = kein Treffer
function tokenHit(tk, word) {
  if (tk === word) return 3;
  if (word.length >= 4 && tk.length > word.length && tk.startsWith(word)) return 2.5;
  if (word.length >= 5 && tk.length >= 4) {
    const max = word.length >= 8 ? 2 : 1;
    if (editDistance(tk, word, max) <= max) return 2;
  }
  return 0;
}
const wordHit = (tokens, word) => Math.max(0, ...tokens.map(tk => tokenHit(tk, word)));

// --- Namen aus den Live-Daten erkennen (Server, Maschinen, Services, Repos) ---
const GENERIC = new Set(['server', 'minecraft', 'mc', 'mod', 'addon', 'for', 'the', 'client', 'plugin', 'fabric', 'forge', 'tools', 'tool', 'app']);
const HW_ALIASES = {
  pc: ['pc', 'rechner', 'computer', 'gaming', 'desktop'],
  cloud: ['cloud', 'gemietet', 'gemieteten', 'rented', 'root'],
  zuhause: ['zuhause', 'homelab', 'heimserver', 'home'],
};
const HW_INTRO = {
  pc: ['Sein Rechner für Gaming und alles andere.', 'His machine for gaming and everything else.'],
  cloud: ['Ein gemieteter Server.', 'A rented server.'],
  zuhause: ['Der Server zuhause.', 'The server at home.'],
};

function aliasHit(tokens, qflat, alias) {
  const a = flat(alias).trim();
  if (!a) return false;
  if (a.includes(' ')) return qflat.includes(` ${a} `);
  if (a.length <= 3) return tokens.includes(a);
  return tokens.some(tk => tk === a || (tk.startsWith(a) && a.length >= 5) || (a.length >= 5 && editDistance(tk, a, 1) <= 1));
}

function findEntities(tokens, qflat) {
  const ents = [];
  minecraftServers.forEach((s, i) => {
    const aliases = [s.name, s.name.replace(/([a-z])([A-Z])/g, '$1 $2'), s.host.split('.')[0], ...tokenize(s.name).filter(w => w.length >= 3 && !GENERIC.has(w))];
    if (aliases.some(a => aliasHit(tokens, qflat, a))) ents.push({ type: 'server', index: i });
  });
  CONFIG.hardware.forEach((h, i) => {
    const aliases = [h.title, ...(HW_ALIASES[h.title] || [])];
    if (aliases.some(a => aliasHit(tokens, qflat, a))) ents.push({ type: 'hw', index: i });
  });
  services.forEach((s, i) => {
    const aliases = [s.name, ...tokenize(s.name).filter(w => w.length >= 4 && !GENERIC.has(w))];
    if (aliases.some(a => aliasHit(tokens, qflat, a))) ents.push({ type: 'service', index: i });
  });
  if (ghState.status === 'ok') {
    ownRepos(ghState.repos).forEach(r => {
      const parts = tokenize(r.name).filter(w => w.length >= 5 && !GENERIC.has(w));
      if (aliasHit(tokens, qflat, r.name) || parts.some(p => aliasHit(tokens, qflat, p))) ents.push({ type: 'repo', name: r.name });
    });
  }
  return ents;
}
const firstEnt = (ents, type) => ents.find(e => e.type === type);

// --- Bausteine für Antworten ---
const T = (s) => ({ t: 'text', s });
const H = (s) => ({ t: 'html', s });
const A = (items) => ({ t: 'actions', items });
const act = (label, kind, value) => ({ label, kind, value });
const statusWord = (st) => t()[st] || st;

function serverCard(i) {
  const s = minecraftServers[i], st = mcState[i];
  if (!s || !st) return '';
  const d = st.data;
  const addr = `${s.host}:${s.port}`;
  const players = d?.players?.list?.map(p => p.name).filter(Boolean) || [];
  const info = st.status === 'online'
    ? `${t().players(d?.players?.online ?? 0, d?.players?.max ?? 0)}${d?.version ? `, ${esc(d.version)}` : ''}`
    : '';
  return `
    <div class="hc-row">
      <div class="hc-top"><span class="status-dot ${st.status}"></span><strong>${esc(s.name)}</strong><span class="hc-meta">${esc(statusWord(st.status))}</span></div>
      ${info ? `<div class="hc-sub">${info}</div>` : ''}
      ${players.length ? `<div class="hc-sub hc-players">${players.slice(0, 6).map(esc).join(', ')}${players.length > 6 ? ` +${players.length - 6}` : ''}</div>` : ''}
      <div class="hc-addr"><code>${esc(addr)}</code><button class="copy-btn help-act" type="button" data-copy="${esc(addr)}">${t().copy}</button></div>
    </div>`;
}
const serversCard = (idx) => `<div class="help-card">${idx.map(serverCard).join('')}</div>`;

function kvCard(title, rows, sub) {
  return `<div class="help-card">
    <div class="hc-title">${esc(title)}</div>${sub ? `<div class="hc-sub">${esc(sub)}</div>` : ''}
    <dl class="hc-kv">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  </div>`;
}

function repoCard(r) {
  return `<a class="help-card hc-repo" href="${esc(safeUrl(r.html_url))}" target="_blank" rel="noopener">
    <div class="hc-top"><strong>${esc(r.name)}</strong>${r.stargazers_count ? `<span class="hc-meta">★ ${r.stargazers_count}</span>` : ''}</div>
    <div class="hc-sub">${esc(r.description || t().projNoDesc)}</div>
    <div class="hc-top hc-foot">${r.language ? `<span class="proj-lang"><i style="background:${langColor(r.language)}"></i>${esc(r.language)}</span>` : '<span></span>'}<span class="hc-meta">${esc(relTime(r.pushed_at))}</span></div>
  </a>`;
}

function statusCard() {
  const rows = [
    ...services.map((s, i) => [s.name, svcState[i].status, svcState[i].ms != null ? `${svcState[i].ms} ms` : '']),
    ...minecraftServers.map((s, i) => [s.name, mcState[i].status, mcState[i].status === 'online' ? t().players(mcState[i].data?.players?.online ?? 0, mcState[i].data?.players?.max ?? 0) : '']),
  ];
  return `<div class="help-card">${rows.map(([n, st, extra]) => `
    <div class="hc-top hc-line"><span class="status-dot ${st}"></span><strong>${esc(n)}</strong><span class="hc-meta">${esc(statusWord(st))}${extra ? `, ${esc(extra)}` : ''}</span></div>`).join('')}
  </div>`;
}

const parseGB = (v) => {
  const m = String(v || '').replace(',', '.').match(/([\d.]+)\s*(TB|GB)/i);
  return m ? parseFloat(m[1]) * (m[2].toUpperCase() === 'TB' ? 1024 : 1) : null;
};
const hwSpec = (h, label) => h.specs.find(x => x.label.toLowerCase() === label.toLowerCase())?.value;
const onlineCount = () => mcState.filter(s => s.status === 'online').length + svcState.filter(s => s.status === 'online').length;
const totalChecks = () => mcState.length + svcState.length;
const stillChecking = () => [...mcState, ...svcState].some(s => s.status === 'checking');

// --- Vorschläge (kurz und so formuliert, wie man selbst tippen würde) ---
const CHIP = {
  mc: () => L('Minecraft-Server zeigen', 'Show Minecraft servers'),
  status: () => L('Ist alles online?', 'Is everything online?'),
  hw: () => L('Was für Hardware?', 'What hardware?'),
  work: () => L('Woran arbeitet Max?', 'What\'s Max working on?'),
  contact: () => L('Wie erreiche ich Max?', 'How do I reach Max?'),
  surprise: () => L('Überrasch mich', 'Surprise me'),
  players: () => L('Wer spielt gerade?', 'Who\'s playing?'),
  join: () => L('Wie joine ich?', 'How do I join?'),
  repos: () => L('Projekte zeigen', 'Show projects'),
  langs: () => L('Welche Sprachen nutzt er?', 'Which languages?'),
  about: () => L('Wer ist Max?', 'Who is Max?'),
  services: () => L('Welche Services gibt es?', 'Which services?'),
  joke: () => L('Noch ein Witz', 'Another joke'),
  ram: () => L('Wer hat am meisten RAM?', 'Which has the most RAM?'),
  theme: () => L('Farben ändern', 'Change colors'),
};
const TOPICS = () => [CHIP.mc(), CHIP.status(), CHIP.hw(), CHIP.work(), CHIP.contact(), CHIP.surprise()];

const JOKES = [
  ['Warum sind Admins so entspannt? Sie packen alle Probleme in Container.', 'Why are sysadmins so calm? They put all their problems in containers.'],
  ['Es gibt 10 Arten von Menschen: die, die Binär verstehen, und die anderen.', 'There are 10 kinds of people: those who understand binary and those who don\'t.'],
  ['Uptime-Rekord? Hält bis zum nächsten „nur kurz ein Update machen“.', 'Uptime record? Lasts until the next "just a quick update".'],
  ['Es ist nicht DNS. Es ist nie DNS. … Es war DNS.', 'It\'s not DNS. It\'s never DNS. … It was DNS.'],
  ['Ein Creeper betritt den Serverraum. Backup? Welches Backup?', 'A creeper walks into the server room. Backup? What backup?'],
  ['Ich hab einen UDP-Witz, aber ich weiß nicht, ob er ankommt.', 'I have a UDP joke, but I\'m not sure you\'ll get it.'],
  ['Auf meinem Rechner läuft\'s. Dann deployen wir halt deinen Rechner.', 'Works on my machine. Then we ship your machine.'],
];

// --- Gesprächsgedächtnis ---
let mem = { last: null, ent: null, strikes: 0, jokes: [] };

// Jede Absicht: words (einzelne Wörter, Wortanfänge zählen), weak (halbes Gewicht), phrases (ganze Wortgruppen),
// boost (Entity-Typen, die passen), answer(ctx) -> { parts, chips, ent }
const HELP_INTENTS = [
  { id: 'greet', words: ['hallo', 'hi', 'hey', 'moin', 'servus', 'huhu', 'hello', 'yo', 'hallihallo', 'tach', 'gruss'],
    phrases: ['guten morgen', 'guten abend', 'guten tag', 'good morning', 'good evening'],
    answer: () => {
      const h = new Date().getHours();
      const hello = h < 5 ? L('Noch wach?', 'Still up?') : h < 11 ? L('Guten Morgen!', 'Good morning!') : h < 18 ? L('Hi!', 'Hi!') : L('Guten Abend!', 'Good evening!');
      return { parts: [
        T(`${hello} ${L('Ich bin der Hilfe-Bot dieser Seite.', 'I\'m the help bot for this site.')}`),
        T(L('Ich kenne die Live-Daten hier: Minecraft-Server, Hardware, Projekte und mehr. Frag einfach oder tipp auf ein Thema.',
          'I know the live data here: Minecraft servers, hardware, projects and more. Just ask, or tap a topic.')),
      ], chips: TOPICS() };
    } },

  { id: 'capabilities', words: ['hilfe', 'help', 'befehle', 'commands', 'optionen', 'themen', 'topics'],
    phrases: ['was kannst du', 'was weisst du', 'wobei hilfst', 'what can you', 'how can you help', 'was kann ich fragen'],
    answer: () => ({ parts: [
      T(L('Ich helfe dir bei allem, was auf dieser Seite steht:', 'I can help with everything on this page:')),
      T(L('**Minecraft:** Status, Spieler, Adressen\n**Hardware:** PC, Cloud, Zuhause\n**Projekte:** Repos und letzte Commits\n**Sonst:** Services, Musik, Kontakt, Farben, ein Spiel',
        '**Minecraft:** status, players, addresses\n**Hardware:** PC, Cloud, Zuhause\n**Projects:** repos and latest commits\n**Other:** services, music, contact, colors, a game')),
    ], chips: TOPICS() }) },

  { id: 'bot', words: ['chatgpt', 'gpt', 'llm', 'ki', 'ai', 'bot', 'kunstliche', 'artificial', 'claude'],
    phrases: ['bist du echt', 'bist du ein mensch', 'are you real', 'are you human', 'wer bist du', 'was bist du', 'who are you', 'what are you', 'wie funktionierst du', 'how do you work'],
    answer: () => ({ parts: [
      T(L('Ehrliche Antwort: Ich bin keine echte KI.', 'Honest answer: I\'m not a real AI.')),
      T(L('Ich bin ein paar hundert Zeilen JavaScript. Ich erkenne Stichwörter (auch mit Tippfehlern), merke mir, worüber wir gerade reden, und lese die Live-Daten dieser Seite. Kein Sprachmodell, keine Cloud, nichts verlässt deinen Browser.',
        'I\'m a few hundred lines of JavaScript. I match keywords (typos included), remember what we\'re talking about, and read this page\'s live data. No language model, no cloud, nothing leaves your browser.')),
    ], chips: [CHIP.mc(), CHIP.work(), CHIP.surprise()] }) },

  { id: 'players', words: ['spieler', 'players', 'spielt', 'playing'],
    phrases: ['wer spielt', 'wer ist online', 'wie viele spieler', 'who is playing', 'whos playing', 'who s online', 'who is online', 'jemand online', 'anyone online'],
    boost: ['server'],
    answer: (c) => {
      const srv = firstEnt(c.ents, 'server');
      const idx = srv ? [srv.index] : minecraftServers.map((_, i) => i);
      const online = idx.filter(i => mcState[i].status === 'online');
      const lines = online.map(i => {
        const d = mcState[i].data, names = d?.players?.list?.map(p => p.name).filter(Boolean) || [];
        const n = d?.players?.online ?? 0;
        return n ? `**${minecraftServers[i].name}:** ${names.length ? names.join(', ') : L(`${n} Spieler`, `${n} players`)}` : null;
      }).filter(Boolean);
      if (!online.length) return { parts: [T(L(`${srv ? minecraftServers[srv.index].name + ' ist gerade nicht' : 'Gerade ist kein Server'} online, also spielt auch niemand.`,
        `${srv ? minecraftServers[srv.index].name + ' is not' : 'No server is'} online right now, so nobody is playing.`))], chips: [CHIP.status(), CHIP.mc()], ent: srv };
      if (!lines.length) return { parts: [T(pickOne([
        L('Gerade ist niemand online. Perfekter Moment, um als Erster draufzugehen.', 'Nobody is online right now. Perfect moment to be the first one on.'),
        L('Leer gerade. Die Creeper haben den Server für sich.', 'Empty right now. The creepers have the server to themselves.'),
      ]))], chips: [CHIP.join(), CHIP.mc()], ent: srv };
      const only = !srv && online.length === 1 ? { type: 'server', index: online[0] } : srv;
      return { parts: [T(L('Gerade online:', 'Online right now:')), T(lines.join('\n'))], chips: [CHIP.join(), CHIP.status(), ...(only && minecraftServers.length > 1 ? [L('Und der andere?', 'And the other one?')] : [])], ent: only };
    } },

  { id: 'join', words: ['joinen', 'join', 'beitreten', 'verbinden', 'connect', 'drauf', 'mitspielen'],
    phrases: ['wie komme ich', 'how to join', 'how do i join', 'wie spiele ich mit', 'can i play', 'can i join', 'kann ich mitspielen', 'kann ich spielen', 'kann ich auch spielen', 'wie kann ich spielen'],
    boost: ['server'],
    answer: (c) => {
      const srv = firstEnt(c.ents, 'server');
      const idx = srv ? [srv.index] : minecraftServers.map((_, i) => i);
      return { parts: [
        T(L('So kommst du drauf:', 'Here\'s how to join:')),
        T(L('1. Adresse unten kopieren\n2. Minecraft starten, **Mehrspieler** → **Server hinzufügen**\n3. Adresse einfügen, fertig',
          '1. Copy the address below\n2. Start Minecraft, **Multiplayer** → **Add Server**\n3. Paste the address, done')),
        H(serversCard(idx)),
        T(L('Gerade bei Modpacks: Die Version oben in der Karte muss zu deinem Client passen.', 'Especially with modpacks: the version shown on the card has to match your client.')),
      ], chips: [CHIP.players(), CHIP.status()], ent: srv };
    } },

  { id: 'version', words: ['version', 'versionen', 'versions'], phrases: ['welche version', 'which version', 'what version'], boost: ['server'],
    answer: (c) => {
      const srv = firstEnt(c.ents, 'server');
      const idx = srv ? [srv.index] : minecraftServers.map((_, i) => i);
      const lines = idx.map(i => `**${minecraftServers[i].name}:** ${mcState[i].status === 'online' ? (mcState[i].data?.version || L('unbekannt', 'unknown')) : L('offline, Version gerade nicht abrufbar', 'offline, version unavailable right now')}`);
      return { parts: [T(lines.join('\n'))], chips: [CHIP.join(), CHIP.players()], ent: srv };
    } },

  { id: 'servers', phrases: ['welche server', 'which servers', 'what servers', 'deine server', 'seine server', 'server hast', 'server hat', 'wie viele server', 'how many servers'],
    answer: () => ({ parts: [
      T(L('Kommt drauf an, welche du meinst:', 'Depends which ones you mean:')),
      T(L(`**Minecraft:** ${minecraftServers.map(s => s.name).join(', ')}\n**Maschinen:** ${CONFIG.hardware.map(h => h.title).join(', ')}`,
        `**Minecraft:** ${minecraftServers.map(s => s.name).join(', ')}\n**Machines:** ${CONFIG.hardware.map(h => h.title).join(', ')}`)),
    ], chips: [CHIP.mc(), CHIP.hw(), CHIP.status()] }) },

  { id: 'mc', words: ['minecraft', 'mc', 'smp', 'modpack', 'ip'], weak: ['server', 'adresse', 'address', 'zocken', 'spielen', 'spiel'],
    phrases: ['server ip', 'server adresse'], boost: ['server'],
    answer: (c) => {
      const srv = firstEnt(c.ents, 'server');
      if (srv) {
        const st = mcState[srv.index], s = minecraftServers[srv.index];
        const lead = st.status === 'online'
          ? pickOne([L(`${s.name} läuft gerade.`, `${s.name} is up right now.`), L(`${s.name} ist online.`, `${s.name} is online.`)])
          : st.status === 'checking' ? L(`${s.name} wird gerade noch geprüft.`, `${s.name} is still being checked.`)
          : L(`${s.name} ist gerade offline.`, `${s.name} is offline right now.`);
        return { parts: [T(lead), H(serversCard([srv.index]))], chips: [CHIP.join(), CHIP.players(), L('Und der andere?', 'And the other one?')], ent: srv,
          actions: [act(L('Zu Minecraft springen', 'Go to Minecraft'), 'scroll', 'minecraft')] };
      }
      const on = mcState.filter(x => x.status === 'online').length, n = minecraftServers.length;
      const lead = n === 0 ? L('Gerade läuft kein Minecraft-Server.', 'No Minecraft server is running right now.')
        : on === n ? L(`Max hat ${n} Minecraft-Server, alle sind gerade online.`, `Max runs ${n} Minecraft servers, all of them online right now.`)
        : on === 0 ? L(`Max hat ${n} Minecraft-Server, gerade ist aber keiner online.`, `Max runs ${n} Minecraft servers, but none is online right now.`)
        : L(`Max hat ${n} Minecraft-Server, ${on} davon ist gerade online.`, `Max runs ${n} Minecraft servers, ${on} of them online right now.`);
      return { parts: [T(lead), H(serversCard(minecraftServers.map((_, i) => i))), A([act(L('Zu Minecraft springen', 'Go to Minecraft'), 'scroll', 'minecraft')])],
        chips: [CHIP.join(), CHIP.players(), CHIP.status()] };
    } },

  { id: 'status', words: ['online', 'offline', 'status', 'down', 'erreichbar', 'kaputt', 'lauft', 'up', 'ausfall', 'storung'], weak: ['geht', 'funktioniert', 'works'],
    phrases: ['ist alles online', 'is everything online', 'alles online', 'is it down', 'ist was kaputt'], boost: ['server', 'service'],
    answer: (c) => {
      const srv = firstEnt(c.ents, 'server'), svc = firstEnt(c.ents, 'service');
      if (srv) return HELP_INTENTS.find(i => i.id === 'mc').answer(c);
      if (svc) return HELP_INTENTS.find(i => i.id === 'services').answer(c);
      if (stillChecking()) return { parts: [T(L('Ich prüfe gerade noch alles. Frag in ein paar Sekunden nochmal.', 'Still checking everything. Ask again in a few seconds.'))], chips: [CHIP.status()] };
      const off = [...services.filter((_, i) => svcState[i].status === 'offline').map(s => s.name), ...minecraftServers.filter((_, i) => mcState[i].status === 'offline').map(s => s.name)];
      const lead = !off.length
        ? pickOne([L(`Alles grün: ${totalChecks()} von ${totalChecks()} online.`, `All green: ${totalChecks()} of ${totalChecks()} online.`), L('Alles läuft. Seltener Moment, genieß ihn.', 'Everything is up. Rare moment, enjoy it.')])
        : L(`${onlineCount()} von ${totalChecks()} laufen. Offline: ${off.join(', ')}.`, `${onlineCount()} of ${totalChecks()} are up. Offline: ${off.join(', ')}.`);
      const checked = [getSvcCheckedAt(), getMcCheckedAt()].filter(Boolean).sort((a, b) => b - a)[0];
      return { parts: [T(lead), H(statusCard()), ...(checked ? [T(L(`Zuletzt geprüft um ${timeStr(checked)}. Ich prüfe automatisch alle paar Minuten.`, `Last checked at ${timeStr(checked)}. I re-check automatically every few minutes.`))] : [])],
        chips: [CHIP.mc(), CHIP.services()] };
    } },

  { id: 'ram', words: ['meisten', 'starkste', 'grosste', 'vergleich', 'compare', 'most', 'biggest', 'strongest'],
    phrases: ['mehr ram', 'am meisten ram', 'most ram', 'more ram', 'welcher hat mehr', 'which has more'],
    answer: () => {
      const withRam = CONFIG.hardware.map(h => ({ h, gb: parseGB(hwSpec(h, 'RAM')) })).filter(x => x.gb);
      if (!withRam.length) return { parts: [T(L('Dazu habe ich keine RAM-Angaben.', 'I have no RAM numbers for that.'))] };
      withRam.sort((a, b) => b.gb - a.gb);
      const total = Math.round(withRam.reduce((n, x) => n + x.gb, 0));
      return { parts: [
        T(L(`Am meisten RAM hat **${withRam[0].h.title}** mit ${hwSpec(withRam[0].h, 'RAM')}.`, `**${withRam[0].h.title}** has the most RAM with ${hwSpec(withRam[0].h, 'RAM')}.`)),
        T(withRam.map(x => `${x.h.title}: ${hwSpec(x.h, 'RAM')}`).join('\n')),
        T(L(`Zusammen sind das rund ${total} GB.`, `That's roughly ${total} GB combined.`)),
      ], chips: [CHIP.hw(), CHIP.status()] };
    } },

  { id: 'hw', words: ['hardware', 'specs', 'spezifikationen', 'cpu', 'gpu', 'ram', 'prozessor', 'grafikkarte', 'speicher', 'storage', 'setup', 'maschine', 'maschinen', 'rechner', 'betriebssystem', 'os'],
    weak: ['server', 'pc'], boost: ['hw'],
    answer: (c) => {
      const hwEnt = firstEnt(c.ents, 'hw');
      if (hwEnt) {
        const h = CONFIG.hardware[hwEnt.index];
        const intro = HW_INTRO[h.title];
        return { parts: [
          ...(intro ? [T(L(intro[0], intro[1]))] : []),
          H(kvCard(`max@${h.title}`, h.specs.map(x => [x.label, x.value]))),
        ], chips: [L('Und der andere?', 'And the other one?'), CHIP.ram(), CHIP.status()], ent: hwEnt,
          actions: [act(L('Zur Hardware springen', 'Go to hardware'), 'scroll', 'hardware')] };
      }
      const lines = CONFIG.hardware.map(h => `**${h.title}:** ${[hwSpec(h, 'CPU'), hwSpec(h, 'RAM'), hwSpec(h, 'OS')].filter(Boolean).join(', ')}`);
      return { parts: [
        T(L(`Max hat ${CONFIG.hardware.length} Maschinen:`, `Max runs ${CONFIG.hardware.length} machines:`)),
        T(lines.join('\n')),
        A([act(L('Zur Hardware springen', 'Go to hardware'), 'scroll', 'hardware')]),
      ], chips: CONFIG.hardware.map(h => L(`Mehr zu ${h.title}`, `More about ${h.title}`)).concat(CHIP.ram()).slice(0, 4) };
    } },

  { id: 'services', words: ['service', 'services', 'dienste', 'dienst', 'selfhosted', 'selfhost', 'docker', 'container', 'hosted'], boost: ['service'],
    answer: (c) => {
      const svc = firstEnt(c.ents, 'service');
      const idx = svc ? [svc.index] : services.map((_, i) => i);
      const lead = svc
        ? L(`${services[svc.index].name} (${services[svc.index].descDe}) ist gerade ${statusWord(svcState[svc.index].status)}.`, `${services[svc.index].name} (${services[svc.index].descEn}) is ${statusWord(svcState[svc.index].status)} right now.`)
        : L(`Öffentlich erreichbar sind ${services.length} selbstgehostete Services:`, `There are ${services.length} public self-hosted services:`);
      const card = `<div class="help-card">${idx.map(i => `
        <div class="hc-top hc-line"><span class="status-dot ${svcState[i].status}"></span><strong>${esc(services[i].name)}</strong><span class="hc-meta">${esc(getLang() === 'de' ? services[i].descDe : services[i].descEn)}${svcState[i].ms != null ? `, ${svcState[i].ms} ms` : ''}</span></div>`).join('')}</div>`;
      return { parts: [T(lead), H(card), A(idx.map(i => act(L(`${services[i].name} öffnen`, `Open ${services[i].name}`), 'link', services[i].url)))],
        chips: [CHIP.status(), CHIP.hw()], ent: svc };
    } },

  { id: 'work', words: ['commit', 'commits', 'neuestes', 'latest', 'zuletzt', 'arbeitet', 'arbeitest'],
    phrases: ['woran arbeit', 'working on', 'letzter commit', 'last commit', 'was macht max', 'what is max doing', 'what s max working'],
    answer: () => {
      if (ghState.status !== 'ok') return { parts: [T(L('GitHub antwortet gerade nicht, deshalb sehe ich keine Aktivität.', 'GitHub isn\'t answering right now, so I can\'t see any activity.'))],
        actions: [act(L('GitHub öffnen', 'Open GitHub'), 'link', `https://github.com/${GH.user}`)] };
      const log = ghState.events ? buildLog(ghState.events).slice(0, 3) : [];
      const newest = [...ownRepos(ghState.repos)].sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))[0];
      const parts = [];
      if (newest) parts.push(T(L(`Zuletzt aktiv war er an **${newest.name}** (${relTime(newest.pushed_at)}).`, `Most recently he worked on **${newest.name}** (${relTime(newest.pushed_at)}).`)), H(repoCard(newest)));
      if (log.length) parts.push(T(L('Die letzten Commits:', 'Latest commits:')), T(log.map(l => `\`${l.sha}\` ${l.msg} (${l.repo}, ${relTime(l.at)})`).join('\n')));
      if (!parts.length) parts.push(T(L('Gerade sehe ich keine öffentliche Aktivität.', 'No public activity to see right now.')));
      return { parts, chips: [CHIP.repos(), CHIP.langs()], ent: newest ? { type: 'repo', name: newest.name } : null };
    } },

  { id: 'langs', words: ['programmiersprache', 'programmiersprachen', 'languages', 'java', 'python', 'javascript', 'glsl', 'kotlin'],
    phrases: ['welche sprachen', 'welche sprache', 'which languages', 'what languages', 'programmiert in'],
    answer: () => {
      if (ghState.status !== 'ok') return { parts: [T(L('GitHub antwortet gerade nicht.', 'GitHub isn\'t answering right now.'))] };
      const counts = {};
      ownRepos(ghState.repos).forEach(r => { if (r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
      const langs = Object.entries(counts).sort((a, b) => b[1] - a[1]);
      if (!langs.length) return { parts: [T(L('GitHub verrät bei seinen Repos keine Sprachen.', 'GitHub shows no languages for his repos.'))] };
      return { parts: [
        T(L(`Am häufigsten: **${langs[0][0]}**.`, `Most used: **${langs[0][0]}**.`)),
        T(langs.map(([l, n]) => `${l}: ${n} ${n === 1 ? 'Repo' : 'Repos'}`).join('\n')),
        T(L('Gezählt nach Anzahl der Repos, nicht nach Codezeilen.', 'Counted by number of repos, not lines of code.')),
      ], chips: [CHIP.repos(), CHIP.work()] };
    } },

  { id: 'repos', words: ['projekt', 'projekte', 'project', 'projects', 'github', 'repo', 'repos', 'repository', 'code', 'programmier', 'mods', 'addons', 'entwickelt', 'coding', 'baut', 'bastelt'],
    weak: ['mod', 'addon'], boost: ['repo'],
    answer: (c) => {
      if (ghState.status !== 'ok') return { parts: [T(L('GitHub antwortet gerade nicht. Schau direkt auf seinem Profil vorbei.', 'GitHub isn\'t answering right now. Check his profile directly.'))],
        actions: [act(L('GitHub öffnen', 'Open GitHub'), 'link', `https://github.com/${GH.user}`)] };
      const repoEnt = firstEnt(c.ents, 'repo');
      if (repoEnt) {
        const r = ghState.repos.find(x => x.name === repoEnt.name);
        const clone = `git clone ${safeUrl(r.clone_url) || safeUrl(r.html_url) + '.git'}`;
        return { parts: [
          T(r.description ? `**${r.name}:** ${r.description}` : L(`Zu **${r.name}** gibt es keine Beschreibung, aber hier ist die Karte:`, `**${r.name}** has no description, but here's the card:`)),
          H(repoCard(r)),
          ...(r.topics?.length ? [T(L('Themen: ', 'Topics: ') + r.topics.map(x => `#${x}`).join(' '))] : []),
          A([act(L('Auf GitHub öffnen', 'Open on GitHub'), 'link', r.html_url), act('git clone', 'copy', clone)]),
        ], chips: [CHIP.work(), CHIP.repos()], ent: repoEnt };
      }
      const shown = pickRepos(ghState.repos), total = ownRepos(ghState.repos).length;
      return { parts: [
        T(L(`Max hat ${total} öffentliche Repos. Gerade auf der Seite:`, `Max has ${total} public repos. Currently on the page:`)),
        H(shown.slice(0, 4).map(repoCard).join('')),
        A([act(L('Zu den Projekten', 'Go to projects'), 'scroll', 'projects'), act(L('Alle auf GitHub', 'All on GitHub'), 'link', `https://github.com/${GH.user}`)]),
      ], chips: [CHIP.work(), CHIP.langs()] };
    } },

  { id: 'music', words: ['musik', 'music', 'spotify', 'song', 'lied', 'hort', 'listening', 'track', 'playlist'],
    phrases: ['was lauft gerade', 'was hort', 'now playing', 'what s playing', 'whats playing'],
    answer: () => {
      if (npState.status === 'playing') {
        const d = npState.data;
        return { parts: [T(L(`Gerade läuft **${d.title}** von ${d.artist}.`, `Now playing: **${d.title}** by ${d.artist}.`))],
          actions: safeUrl(d.songUrl) ? [act(L('Auf Spotify öffnen', 'Open on Spotify'), 'link', d.songUrl)] : [], chips: [CHIP.surprise(), CHIP.about()] };
      }
      return { parts: [T(npState.status === 'error'
        ? L('Den Spotify-Status kann ich gerade nicht abrufen.', 'I can\'t reach the Spotify status right now.')
        : pickOne([L('Gerade läuft nichts. Stille im Serverraum.', 'Nothing playing right now. Silence in the server room.'), L('Gerade ist Pause, kein Song aktiv.', 'Quiet right now, no song playing.')]))],
        chips: [CHIP.surprise(), CHIP.about()] };
    } },

  { id: 'work_job', words: ['praktikum', 'praktikant', 'werkstudent', 'internship', 'intern', 'job', 'bewerbung', 'bewerben', 'hire', 'hiring', 'einstellen', 'azubi', 'lebenslauf', 'cv', 'recruiter'],
    answer: () => ({ parts: [
      T(L('Max bastelt gern an Servern.', 'Max likes to tinker with servers.')),
      T(L('Für alles Berufliche schreibst du ihn am besten direkt an:', 'For anything work-related, best contact him directly:')),
      A(socials.map(s => s.url ? act(s.platform, 'link', s.url) : act(`${s.platform} ${t().copy}`, 'copy', s.copy || s.handle))),
    ], chips: [CHIP.work(), CHIP.hw()] }) },

  { id: 'contact', words: ['kontakt', 'contact', 'discord', 'erreich', 'reach', 'schreib', 'nachricht', 'message', 'email', 'mail', 'melden', 'anschreiben', 'dm', 'social', 'socials'],
    answer: () => ({ parts: [
      T(pickOne([L('So erreichst du Max:', 'Here\'s how to reach Max:'), L('Am schnellsten geht\'s hier:', 'Fastest way:')])),
      T(socials.map(s => `**${s.platform}:** ${s.handle}`).join('\n')),
      A(socials.flatMap(s => [act(`${s.platform} ${t().copy}`, 'copy', s.copy || s.handle), ...(s.url ? [act(L(`${s.platform} öffnen`, `Open ${s.platform}`), 'link', s.url)] : [])])),
    ], chips: [CHIP.about(), CHIP.work()] }) },

  { id: 'private', words: ['alt', 'alter', 'age', 'wohnt', 'wohnort', 'telefon', 'handynummer', 'nummer', 'phone', 'freundin', 'girlfriend', 'gehalt'],
    phrases: ['wie alt', 'how old', 'wo wohnt', 'where does he live'],
    answer: () => ({ parts: [T(L('Private Sachen gebe ich nicht raus. Wenn du ihn kennenlernen willst, schreib ihm einfach.', 'I don\'t share private stuff. If you want to get to know him, just message him.'))],
      chips: [CHIP.contact(), CHIP.about()] }) },

  { id: 'about', weak: ['max'], words: ['ausbildung', 'beruf', 'about', 'hobby', 'hobbys', 'person', 'interessen'],
    phrases: ['wer ist', 'who is', 'erzahl was uber', 'tell me about', 'uber max', 'about max', 'about you', 'uber dich'],
    answer: () => ({ parts: [
      T(L('Max bastelt gern an Servern.', 'Max likes to tinker with servers.')),
      T(L('Das hier ist ein Beispieltext.', 'This is sample text.')),
      T(L('Am meisten Spaß macht ihm das Ausprobieren. In der Shell kannst du dich auch selbst umsehen.', 'What he enjoys most is trying things out. You can also look around yourself in the shell.')),
      A([act(L('Shell: ls ~', 'Shell: ls ~'), 'cmd', 'ls ~')]),
    ], chips: [CHIP.work(), CHIP.hw(), CHIP.contact()] }) },

  { id: 'site', words: ['framework', 'stack', 'quellcode', 'sourcecode', 'gebaut', 'built', 'webseite', 'website', 'homepage'], weak: ['seite', 'site'],
    phrases: ['wie ist die seite', 'wer hat die seite', 'how was this', 'tech stack', 'source code'],
    answer: () => ({ parts: [
      T(L('Die ganze Seite ist eine einzige HTML-Datei, ohne Framework.', 'The whole site is a single HTML file, no framework.')),
      T(L('**Live-Daten:** mcsrvstat.us für Minecraft, die GitHub-API für Projekte und ein eigener Proxy für Spotify\n**3D-Skin:** skinview3d\n**Schrift:** JetBrains Mono',
        '**Live data:** mcsrvstat.us for Minecraft, the GitHub API for projects and a custom proxy for Spotify\n**3D skin:** skinview3d\n**Font:** JetBrains Mono')),
    ], chips: [L('Gibt es Geheimnisse?', 'Any secrets?'), CHIP.theme()] }) },

  { id: 'theme', words: ['theme', 'themes', 'farbe', 'farben', 'color', 'colors', 'colour', 'amber', 'crt', 'design', 'aussehen'],
    phrases: ['dark mode', 'light mode', 'andere farbe'],
    answer: () => ({ parts: [
      T(L('Klar, such dir eine Farbe aus:', 'Sure, pick a color:')),
      A([act('green', 'theme', 'green'), act('amber', 'theme', 'amber'), act('ice', 'theme', 'ice'), act('mono', 'theme', 'mono'), act(L('CRT an/aus', 'CRT on/off'), 'crt', '1')]),
      T(L('Geht auch unten in der Shell mit `theme amber`.', 'Also works in the shell below with `theme amber`.')),
    ], chips: [CHIP.surprise()] }) },

  { id: 'secrets', words: ['geheim', 'geheimnis', 'geheimnisse', 'easter', 'secret', 'secrets', 'versteckt', 'konami', 'cheat', 'shell', 'terminal', 'befehl'],
    answer: () => ({ parts: [
      T(L('Psst. Ein paar Dinge:', 'Psst. A few things:')),
      T(L('1. Unten auf der Seite ist eine echte Shell. Tipp `help`.\n2. Drück irgendwo `/`, dann landest du direkt dort.\n3. Kennst du den Konami-Code? ↑↑↓↓←→←→ B A',
        '1. There\'s a real shell at the bottom of the page. Type `help`.\n2. Press `/` anywhere to jump right there.\n3. Know the Konami code? ↑↑↓↓←→←→ B A')),
      A([act(L('Zur Shell', 'Go to shell'), 'shell', ''), act(L('Snake starten', 'Start snake'), 'cmd', 'snake')]),
    ], chips: [CHIP.theme(), CHIP.joke()] }) },

  { id: 'game', words: ['snake', 'game', 'minispiel', 'langweilig', 'bored', 'zeitvertreib'], weak: ['spiel'],
    answer: () => ({ parts: [T(L('Unten in der Shell wohnt ein Snake. Steuerung mit Pfeiltasten, auf dem Handy wischen.', 'There\'s a snake game in the shell below. Arrow keys, or swipe on mobile.')),
      A([act(L('Snake starten', 'Start snake'), 'cmd', 'snake')])], chips: [CHIP.joke(), CHIP.theme()] }) },

  { id: 'time', words: ['uhrzeit', 'spat', 'time', 'datum', 'date', 'heute', 'wochentag'], phrases: ['wie spat', 'what time', 'welcher tag'],
    answer: () => ({ parts: [T(L(`Bei dir ist es ${new Date().toLocaleString('de-DE', { weekday: 'long', hour: '2-digit', minute: '2-digit' })} Uhr.`,
      `It's ${new Date().toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' })} where you are.`))] }) },

  { id: 'lang', words: ['englisch', 'english', 'deutsch', 'german'], phrases: ['sprache wechseln', 'switch language', 'speak english', 'auf deutsch', 'in english'],
    answer: (c) => {
      const toEn = c.tokens.some(tk => ['englisch', 'english'].includes(tk)) || (!c.tokens.some(tk => ['deutsch', 'german'].includes(tk)) && getLang() === 'de');
      setLang(toEn ? 'en' : 'de');
      return { parts: [T(L('Alles klar, ab jetzt auf Deutsch.', 'Alright, English from now on.'))], chips: TOPICS() };
    } },

  { id: 'joke', words: ['witz', 'witze', 'joke', 'jokes', 'lustig', 'funny', 'flachwitz'],
    answer: () => {
      let pool = JOKES.map((_, i) => i).filter(i => !mem.jokes.includes(i));
      if (!pool.length) { mem.jokes = []; pool = JOKES.map((_, i) => i); }
      const i = pickOne(pool);
      mem.jokes.push(i);
      return { parts: [T(L(JOKES[i][0], JOKES[i][1]))], chips: [CHIP.joke(), CHIP.surprise()] };
    } },

  { id: 'surprise', words: ['uberrasch', 'surprise', 'random', 'zufall', 'irgendwas'], phrases: ['fun fact', 'fakt'],
    answer: (c) => {
      const options = [
        () => HELP_INTENTS.find(i => i.id === 'joke').answer(c),
        () => HELP_INTENTS.find(i => i.id === 'ram').answer(c),
        () => HELP_INTENTS.find(i => i.id === 'secrets').answer(c),
        () => HELP_INTENTS.find(i => i.id === 'theme').answer(c),
        () => ({ parts: [T(L('Fun Fact: Diese Seite fragt beim Laden live bei Minecraft, GitHub und Spotify nach. Alles, was ich dir sage, ist also aktuell.',
          'Fun fact: this page asks Minecraft, GitHub and Spotify for live data on load. Everything I tell you is current.'))], chips: [CHIP.status(), CHIP.surprise()] }),
      ];
      return pickOne(options)();
    } },

  { id: 'thanks', words: ['danke', 'dankeschon', 'thx', 'thanks', 'thank', 'merci', 'dank', 'ty'],
    answer: () => ({ parts: [T(pickOne([L('Gern! Sonst noch was?', 'You\'re welcome! Anything else?'), L('Immer gern. Frag ruhig weiter.', 'Anytime. Ask away.')]))], chips: TOPICS().slice(0, 4) }) },

  { id: 'bye', words: ['tschuss', 'ciao', 'bye', 'goodbye', 'tschau', 'cya'], phrases: ['bis dann', 'bis spater', 'see you', 'bis bald'],
    answer: () => ({ parts: [T(pickOne([L('Bis dann! Ich bleib hier unten rechts.', 'See you! I\'ll be down here in the corner.'), L('Ciao! Die Server laufen weiter.', 'Bye! The servers keep running.')]))] }) },

  { id: 'howareyou', phrases: ['wie gehts', 'wie geht es', 'how are you', 'alles gut bei dir', 'how s it going', 'hows it going'],
    answer: () => {
      if (stillChecking()) return { parts: [T(L('Gut, danke! Ich prüfe gerade noch die Server.', 'Good, thanks! Still checking the servers.'))], chips: TOPICS().slice(0, 4) };
      const off = totalChecks() - onlineCount();
      return { parts: [T(off === 0 ? L('Bestens. Alle Server sind online, also läuft auch bei mir alles.', 'Great. All servers are online, so I\'m fine too.')
        : L(`Geht so: ${off} ${off === 1 ? 'Dienst ist' : 'Dienste sind'} gerade offline. Sonst alles gut.`, `Okay-ish: ${off} ${off === 1 ? 'service is' : 'services are'} offline right now. Otherwise fine.`))],
        chips: [CHIP.status(), CHIP.surprise()] };
    } },

  { id: 'compliment', words: ['cool', 'nice', 'geil', 'krass', 'stark', 'toll', 'super', 'awesome', 'great', 'sick', 'nett', 'beautiful', 'mega'],
    answer: () => ({ parts: [T(pickOne([L('Danke! Sag das Max, er freut sich.', 'Thanks! Tell Max, he\'ll be happy.'), L('Freut mich! Alles aus einer einzigen HTML-Datei.', 'Glad you like it! All from a single HTML file.')]))],
      chips: [L('Wie ist die Seite gebaut?', 'How was this built?'), CHIP.contact()] }) },

  { id: 'insult', words: ['dumm', 'doof', 'blod', 'scheisse', 'nutzlos', 'useless', 'stupid', 'dumb', 'kacke', 'mist', 'bescheuert'],
    answer: () => ({ parts: [T(L('Autsch. Ich bin halt nur ein Bot mit Stichwortliste. Vielleicht klappt\'s mit einer davon:', 'Ouch. I\'m just a bot with a keyword list. Maybe one of these works:'))], chips: TOPICS() }) },

  { id: 'laugh', words: ['haha', 'hahaha', 'hehe', 'lol', 'xd', 'lmao', 'rofl'],
    answer: () => ({ parts: [T(pickOne([L('Freut mich, dass ich unterhalte.', 'Glad I\'m entertaining.'), L('Ich bin auch witziger als ich aussehe.', 'I\'m funnier than I look.')]))], chips: [CHIP.joke(), CHIP.surprise()] }) },

  { id: 'meaning', phrases: ['sinn des lebens', 'meaning of life', 'antwort auf alles'],
    answer: () => ({ parts: [T('42.'), T(L('Die Frage dazu suchen wir noch.', 'We\'re still looking for the question.'))], chips: [CHIP.joke()] }) },
];
const intentById = (id) => HELP_INTENTS.find(i => i.id === id);

// Welche Absicht passt bei welchem Entity-Typ, wenn nur ein Name genannt wird ("und zuhause?")
const ENT_DEFAULT = { server: 'mc', hw: 'hw', service: 'services', repo: 'repos' };
const SAME_DOMAIN = { server: ['mc', 'status', 'players', 'join', 'version'], hw: ['hw'], service: ['services', 'status'], repo: ['repos'] };
const MORE_WORDS = ['mehr', 'details', 'detail', 'genauer', 'ausfuhrlicher', 'more', 'weiter', 'erzahl', 'tell'];
const OTHER_WORDS = ['andere', 'anderen', 'anderer', 'other', 'zweite', 'second', 'naechste', 'nachste', 'next'];

function scoreIntent(intent, c) {
  let score = 0;
  // jedes Wort der Frage zählt pro Thema nur einmal (Synonyme werden nicht doppelt gewertet)
  for (const tk of c.tokens) {
    let best = 0;
    for (const w of intent.words || []) best = Math.max(best, tokenHit(tk, w));
    for (const w of intent.weak || []) best = Math.max(best, tokenHit(tk, w) / 2);
    score += best;
  }
  for (const p of intent.phrases || []) if (c.qflat.includes(` ${flat(p).trim()} `) || c.qflat.includes(flat(p).trim() + ' ')) score += 4;
  if (intent.boost && c.ents.some(e => intent.boost.includes(e.type))) score += 2;
  return score;
}

// Die Serverliste ist dynamisch (AMP): der Index in mem.ent kann veralten. Server per Name neu auflösen.
function refreshMemEnt() {
  if (mem.ent?.type !== 'server') return;
  const i = mem.ent.name != null ? minecraftServers.findIndex(s => s.name === mem.ent.name) : -1;
  mem.ent = i < 0 ? null : { ...mem.ent, index: i };
}

function understand(raw) {
  refreshMemEnt();
  const c = { raw, tokens: tokenize(raw), qflat: flat(raw) };
  c.ents = findEntities(c.tokens, c.qflat);
  const scored = HELP_INTENTS.map(intent => ({ intent, score: scoreIntent(intent, c) })).sort((a, b) => b.score - a.score);
  const best = scored[0];

  // Nachfragen: "und der andere?"
  if (mem.ent && c.tokens.some(tk => OTHER_WORDS.includes(tk)) && !c.ents.length) {
    const list = mem.ent.type === 'server' ? minecraftServers : mem.ent.type === 'hw' ? CONFIG.hardware : mem.ent.type === 'service' ? services : null;
    if (list && list.length > 1) {
      c.ents = [{ type: mem.ent.type, index: (mem.ent.index + 1) % list.length }];
      return run(intentById(mem.last) || intentById(ENT_DEFAULT[mem.ent.type]), c);
    }
  }
  if (!mem.ent && mem.last && c.tokens.some(tk => OTHER_WORDS.includes(tk)) && !c.ents.length) {
    const type = Object.keys(SAME_DOMAIN).find(k => SAME_DOMAIN[k].includes(mem.last));
    const names = type === 'server' ? minecraftServers.map(s => s.name) : type === 'hw' ? CONFIG.hardware.map(h => h.title) : type === 'service' ? services.map(s => s.name) : null;
    if (names) return { parts: [T(L('Welchen meinst du?', 'Which one do you mean?'))], chips: names };
  }
  // Nur ein Name genannt ("und zuhause?", "smp?")
  if (c.ents.length && best.score < 3) {
    const e = c.ents[0];
    const keep = mem.last && SAME_DOMAIN[e.type]?.includes(mem.last) ? mem.last : ENT_DEFAULT[e.type];
    return run(intentById(keep), c);
  }
  // Nachfragen: "mehr dazu" / "details"
  if (mem.last && c.tokens.length <= 4 && c.tokens.some(tk => MORE_WORDS.includes(tk)) && best.score < 4) {
    if (mem.ent && !c.ents.length) c.ents = [mem.ent];
    return run(intentById(mem.last), c);
  }
  if (best.score >= 2) return run(best.intent, c);
  return fallback(c, scored);
}

function run(intent, c) {
  const res = intent.answer(c) || { parts: [] };
  mem.last = intent.id;
  mem.ent = res.ent || (c.ents[0] && SAME_DOMAIN[c.ents[0].type]?.includes(intent.id) ? c.ents[0] : null);
  if (mem.ent?.type === 'server') mem.ent = { ...mem.ent, name: minecraftServers[mem.ent.index]?.name };
  mem.strikes = 0;
  if (res.actions?.length) res.parts.push(A(res.actions));
  return res;
}

// Gestufte Antwort, wenn nichts passt: nicht beim Nutzer die Schuld suchen, Alternativen zeigen, nach 3x an Max verweisen
function fallback(c, scored) {
  mem.strikes++;
  const near = scored.find(s => s.score > 0 && s.intent.words?.length);
  if (mem.strikes >= 3) {
    mem.strikes = 0;
    return { parts: [
      T(L('Da komme ich nicht weiter, sorry. Ich kann nur, was mir beigebracht wurde.', 'I\'m stuck on that one, sorry. I only know what I was taught.')),
      T(L('Frag Max am besten direkt:', 'Best ask Max directly:')),
      A(socials.flatMap(s => [act(`${s.platform} ${t().copy}`, 'copy', s.copy || s.handle), ...(s.url ? [act(L(`${s.platform} öffnen`, `Open ${s.platform}`), 'link', s.url)] : [])])),
    ], chips: TOPICS().slice(0, 3) };
  }
  const intro = mem.strikes === 1
    ? pickOne([L('Hm, darauf habe ich keine Antwort.', 'Hmm, I don\'t have an answer for that.'), L('Das kann ich leider nicht beantworten.', 'Sorry, I can\'t answer that one.')])
    : pickOne([L('Auch dazu weiß ich nichts, ich bin eher der Server-Typ.', 'No luck there either, I\'m more of a server guy.'), L('Das ist mir zu hoch. Bei diesen Themen kenne ich mich aus:', 'That\'s beyond me. These are the topics I know:')]);
  const suggestion = near ? (near.intent.id in CHIP ? CHIP[near.intent.id]() : null) : null;
  return { parts: [
    T(intro),
    ...(suggestion ? [T(L(`Meinst du vielleicht: „${suggestion}“?`, `Did you mean: "${suggestion}"?`))] : [T(L('Frag mich zu Minecraft, Hardware, Projekten oder Kontakt, oder tipp unten auf ein Thema.', 'Ask me about Minecraft, hardware, projects or contact, or tap a topic below.'))]),
  ], chips: suggestion ? [suggestion, ...TOPICS().filter(x => x !== suggestion).slice(0, 3)] : TOPICS() };
}

// --- Darstellung ---
const helpPanel = $('help-panel'), helpFab = $('help-fab'), helpMsgs = $('help-msgs');
const helpInput = $('help-input'), helpForm = $('help-form'), helpTeaser = $('help-teaser');
const HELP_STORE = 'help-chat-v2';
let helpQueue = Promise.resolve();
let lastQuestion = '';

function mdLite(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function helpSave() {
  try {
    const html = [...helpMsgs.children].filter(el => !el.classList.contains('typing')).slice(-80).map(el => el.outerHTML).join('');
    sessionStorage.setItem(HELP_STORE, JSON.stringify({ html, mem: { last: mem.last, ent: mem.ent, strikes: mem.strikes, jokes: mem.jokes } }));
  } catch {}
}
function helpRestore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(HELP_STORE) || 'null');
    if (!saved?.html) return false;
    helpMsgs.innerHTML = saved.html;
    mem = { ...mem, ...saved.mem };
    return true;
  } catch { return false; }
}

const helpScroll = () => { helpMsgs.scrollTop = helpMsgs.scrollHeight; };
const nowTime = () => new Date().toLocaleTimeString(t().locale, { hour: '2-digit', minute: '2-digit' });

function addEl(cls, html) {
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  helpMsgs.appendChild(el);
  helpScroll();
  return el;
}

function chipsHtml(list) {
  return list.map(q => `<button class="help-chip" type="button" data-ask="${esc(q)}">${esc(q)}</button>`).join('');
}

function actionsHtml(items) {
  return items.map(a => {
    if (a.kind === 'link') return `<a class="help-act" href="${esc(safeUrl(a.value))}" target="_blank" rel="noopener">${esc(a.label)} ↗</a>`;
    if (a.kind === 'copy') return `<button class="help-act copy-btn" type="button" data-copy="${esc(a.value)}">${esc(a.label)}</button>`;
    return `<button class="help-act" type="button" data-act="${esc(a.kind)}" data-val="${esc(a.value)}">${esc(a.label)}${a.kind === 'scroll' ? ' ↓' : ''}</button>`;
  }).join('');
}

function showAnswer(res) {
  helpQueue = helpQueue.then(async () => {
    const wait = (ms) => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms));
    for (const part of res.parts) {
      if (part.t === 'actions') { if (part.items.length) addEl('help-acts', actionsHtml(part.items)); continue; }
      const typing = addEl('msg bot typing', '<span></span><span></span><span></span>');
      typing.setAttribute('aria-hidden', 'true');
      const len = part.t === 'text' ? part.s.length : 120;
      await wait(Math.min(1100, 320 + len * 9));
      typing.remove();
      if (part.t === 'text') addEl('msg bot', mdLite(part.s));
      else addEl('msg bot msg-card', part.s);
      await wait(120);
    }
    addEl('msg-time bot', nowTime());
    if (res.chips?.length) addEl('help-chips', chipsHtml(res.chips));
    helpSave();
  });
  return helpQueue;
}

export function askHelp(question, { silent = false } = {}) {
  const q = String(question || '').trim().slice(0, 200);
  if (!q) return;
  helpMsgs.querySelectorAll('.help-chips').forEach(el => el.remove());
  if (!silent) {
    lastQuestion = q;
    addEl('msg user', esc(q));
    addEl('msg-time user', nowTime());
  }
  if (!silent) emit('help:ask', q);
  showAnswer(understand(q));
}

function greet() {
  showAnswer(run(intentById('greet'), { tokens: [], qflat: ' ', ents: [] }));
}

function openHelp() {
  hideTeaser();
  helpPanel.hidden = false;
  helpFab.setAttribute('aria-expanded', 'true');
  if (!helpMsgs.children.length && !helpRestore()) greet();
  helpScroll();
  helpInput.focus();
}
function closeHelp() {
  helpPanel.hidden = true;
  helpFab.setAttribute('aria-expanded', 'false');
  helpFab.focus();
}
function restartHelp() {
  mem = { last: null, ent: null, strikes: 0, jokes: [] };
  helpMsgs.innerHTML = '';
  try { sessionStorage.removeItem(HELP_STORE); } catch {}
  greet();
  helpInput.focus();
}

// Kurzer Hinweis am Button, einmal pro Sitzung
function hideTeaser() {
  helpTeaser.hidden = true;
  helpFab.classList.remove('has-badge');
}

export function initHelpbot() {
  setTimeout(() => {
    let seen = false;
    try { seen = sessionStorage.getItem('help-teased') === '1' || !!sessionStorage.getItem(HELP_STORE); } catch {}
    if (seen || !helpPanel.hidden) return;
    try { sessionStorage.setItem('help-teased', '1'); } catch {}
    helpTeaser.hidden = false;
    helpFab.classList.add('has-badge');
  }, 7000);

  helpFab.addEventListener('click', openHelp);
  $('help-teaser-open').addEventListener('click', openHelp);
  $('help-teaser-close').addEventListener('click', hideTeaser);
  $('help-close').addEventListener('click', closeHelp);
  $('help-restart').addEventListener('click', restartHelp);
  helpPanel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeHelp(); } });

  helpInput.addEventListener('input', () => { $('help-send').disabled = !helpInput.value.trim(); });
  helpInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && !helpInput.value && lastQuestion) { e.preventDefault(); helpInput.value = lastQuestion; $('help-send').disabled = false; }
  });
  helpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = helpInput.value;
    helpInput.value = '';
    $('help-send').disabled = true;
    askHelp(q);
  });

  helpMsgs.addEventListener('click', (e) => {
    const chip = e.target.closest('.help-chip');
    if (chip) { askHelp(chip.dataset.ask); return; }
    const btn = e.target.closest('.help-act[data-act]');
    if (!btn) return;
    const { act: kind, val } = btn.dataset;
    const closeOnMobile = () => { if (matchMedia('(max-width: 520px)').matches) closeHelp(); };
    if (kind === 'scroll') { closeOnMobile(); $(val)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
    else if (kind === 'theme') { setTheme(val); addEl('msg-note', esc(t().themeSet(val))); helpSave(); }
    else if (kind === 'crt') { commands.crt(); addEl('msg-note', esc(document.documentElement.classList.contains('crt') ? t().crtOn.split('.')[0] : t().crtOff)); helpSave(); }
    else if (kind === 'shell') { closeOnMobile(); $('shell').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); shellInput.focus({ preventScroll: true }); }
    else if (kind === 'cmd') {
      closeHelp();
      if (val !== 'snake' && val !== 'matrix') $('shell').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      runCommand(val);
    }
  });
}
