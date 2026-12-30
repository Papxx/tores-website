import CONFIG from '../config.js';
import { esc, pickOne, safeUrl, parseGB } from '../util.js';
import { t, L, loc, getLang, setLang, timeStr, relTime } from '../i18n.js';
import { services, svcState, minecraftServers, mcState, ghState, npState, checkedAt, mcAddress, mcPlayers } from '../state.js';
import { JOKES } from '../jokes.js';
import { THEMES } from '../modules/theme.js';
import { GH, ownRepos } from '../modules/github.js';
import { langColor, pickRepos, recentLog, repoLangs, cloneCmd } from '../modules/projects.js';
import { norm, tokenize } from './nlp.js';

// =================================================================
// THEMEN DER AUSKUNFT — Stichwörter und Antworten
// Neues Thema: unten in HELP_INTENTS einen Eintrag ergänzen.
// =================================================================
const NAME = CONFIG.name;
const BOT = CONFIG.bot || {};

// --- Bausteine für Antworten ---
const T = (s) => ({ t: 'text', s });
const H = (s) => ({ t: 'html', s });
export const say = (de, en) => T(L(de, en));
const sayOne = (...pairs) => say(...pickOne(pairs));
// Knöpfe: fehlende (z. B. Link ohne Adresse) fallen weg, ohne Knöpfe entfällt die ganze Zeile
export const acts = (...items) => {
  const list = items.flat().filter(Boolean);
  return list.length ? { t: 'actions', items: list } : null;
};
const act = (label, kind, value) => ({ label, kind, value });
const link = (label, url) => safeUrl(url) && act(label, 'link', url);
// Fertige Antwort: leere Teile fallen weg. ent = worum es ging, für Nachfragen wie "und der andere?"
export const reply = (parts, chips = [], ent = null) => ({ parts: parts.filter(Boolean), chips, ent });

// --- Vorschläge (kurz und so formuliert, wie man selbst tippen würde) ---
export const CHIP = {
  mc: ['Minecraft-Server zeigen', 'Show Minecraft servers'],
  status: ['Ist alles online?', 'Is everything online?'],
  hw: ['Was für Technik?', 'What hardware?'],
  work: [`Woran arbeitet ${NAME}?`, `What's ${NAME} working on?`],
  contact: [`Wie erreiche ich ${NAME}?`, `How do I reach ${NAME}?`],
  surprise: ['Überrasch mich', 'Surprise me'],
  players: ['Wer spielt gerade?', 'Who\'s playing?'],
  join: ['Wie joine ich?', 'How do I join?'],
  repos: ['Projekte zeigen', 'Show projects'],
  langs: ['Welche Sprachen nutzt er?', 'Which languages?'],
  about: [`Wer ist ${NAME}?`, `Who is ${NAME}?`],
  services: ['Welche Dienste gibt es?', 'Which services?'],
  joke: ['Noch ein Witz', 'Another joke'],
  ram: ['Wer hat am meisten RAM?', 'Which has the most RAM?'],
  theme: ['Wandfarbe ändern', 'Repaint the wall'],
  site: ['Wie ist die Seite gebaut?', 'How was this built?'],
  board: ['Was zeigen die Lampen?', 'What do the lamps mean?'],
  secrets: ['Gibt es Geheimnisse?', 'Any secrets?'],
  other: ['Und der andere?', 'And the other one?'],
};
export const chips = (...keys) => keys.map((k) => L(...CHIP[k]));
export const TOPICS = () => chips('mc', 'status', 'hw', 'work', 'contact', 'surprise');
const otherChip = (list) => (list.length > 1 ? chips('other') : []);

// --- Live-Daten ---
// Listen, aus denen die Frage einen Eintrag nennen kann (Minecraft-Server, Maschinen, Services)
export const LISTS = { server: minecraftServers, hw: CONFIG.hardware, service: services };
export const nameOf = (x) => x.name ?? x.title;
const names = (list) => list.map(nameOf).join(', ') || L('keine', 'none');

// ent/item = der genannte Eintrag (sonst null), idx = um welche Einträge es geht: nur dieser oder alle
function scope(c, type) {
  const list = LISTS[type];
  const ent = c.ents.find((e) => e.type === type && list[e.index]) || null;
  return { ent, item: ent && list[ent.index], idx: ent ? [ent.index] : [...list.keys()] };
}

const mcStatus = (i) => mcState[i]?.status ?? 'checking';
const mcOnline = (i) => mcStatus(i) === 'online';
const mcCount = (i) => { const p = mcPlayers(i); return t().players(p.online, p.max); };
const svcMs = (i) => svcState[i].ms != null && `${svcState[i].ms} ms`;
const svcDesc = (s) => L(s.descDe, s.descEn);

// Alles mit Online-Check in einer Liste
const checks = () => [
  ...services.map((s, i) => ({ name: s.name, status: svcState[i].status, extra: svcMs(i) })),
  ...minecraftServers.map((s, i) => ({ name: s.name, status: mcStatus(i), extra: mcOnline(i) && mcCount(i) })),
];
const isChecking = (rows) => rows.some((r) => r.status === 'checking');

const sayState = (name, status) => (status === 'online' ? sayOne([`${name} läuft gerade.`, `${name} is up right now.`], [`${name} ist online.`, `${name} is online.`])
  : status === 'checking' ? say(`${name} wird gerade noch geprüft.`, `${name} is still being checked.`)
  : say(`${name} ist gerade offline.`, `${name} is offline right now.`));

const hwSpec = (h, label) => h.specs?.find((x) => x.label.toLowerCase() === label.toLowerCase())?.value;

// --- Karten ---
const card = (html) => H(`<div class="help-card">${html}</div>`);
const dot = (status) => `<i class="lamp${{ online: ' on', checking: ' wait' }[status] ?? ''}"></i>`;
const meta = (...parts) => `<span class="hc-meta">${esc(parts.filter(Boolean).join(', '))}</span>`;
const statusWord = (status) => t()[status] || status;

function serverRow(i) {
  const s = minecraftServers[i], addr = mcAddress(s), players = mcPlayers(i).names;
  const info = mcOnline(i) && [mcCount(i), mcState[i].data?.version].filter(Boolean).join(', ');
  const more = players.length > 6 ? ` +${players.length - 6}` : '';
  return `
    <div class="hc-row">
      <div class="hc-top">${dot(mcStatus(i))}<strong>${esc(s.name)}</strong>${meta(statusWord(mcStatus(i)))}</div>
      ${info ? `<div class="hc-sub">${esc(info)}</div>` : ''}
      ${players.length ? `<div class="hc-sub hc-players">${esc(players.slice(0, 6).join(', '))}${more}</div>` : ''}
      <div class="hc-addr"><code>${esc(addr)}</code><button class="key copy-btn help-act" type="button" data-copy="${esc(addr)}">${esc(t().copy)}</button></div>
    </div>`;
}
const serversCard = (idx) => card(idx.map(serverRow).join(''));

// Eine Zeile pro Eintrag { status, name, info: [...] }
const linesCard = (rows) => card(rows.map((r) => `
  <div class="hc-top hc-line">${dot(r.status)}<strong>${esc(r.name)}</strong>${meta(...r.info)}</div>`).join(''));

const hwCard = (h) => card(`
  <div class="hc-title">${esc(`${CONFIG.user}@${h.title}`)}</div>
  <dl class="hc-kv">${(h.specs || []).map((x) => `<div><dt>${esc(x.label)}</dt><dd>${esc(x.value)}</dd></div>`).join('')}</dl>`);

const repoCard = (r) => `<a class="help-card" href="${esc(safeUrl(r.html_url))}" target="_blank" rel="noopener">
    <div class="hc-top"><strong>${esc(r.name)}</strong>${r.stargazers_count ? meta(`★ ${r.stargazers_count}`) : ''}</div>
    <div class="hc-sub">${esc(r.description || t().projNoDesc)}</div>
    <div class="hc-top hc-foot">${r.language ? `<span class="proj-lang"><i style="background:${esc(langColor(r.language))}"></i>${esc(r.language)}</span>` : '<span></span>'}${meta(relTime(r.pushed_at))}</div>
  </a>`;

// --- Antworten, die mehrere Themen brauchen ---
const wallColor = (theme) => ({ green: L('Reseda', 'Reseda green'), amber: 'Sand', ice: L('Eisblau', 'Ice blue'), mono: L('Nachtschicht', 'Night shift') }[theme] ?? theme);
export const socialActs = () => CONFIG.socials.flatMap((s) => [
  act(`${s.platform} ${t().copy}`, 'copy', s.copy || s.handle),
  link(L(`${s.platform} öffnen`, `Open ${s.platform}`), s.url),
]);
const profileLink = (label) => GH.user && link(label, `https://github.com/${encodeURIComponent(GH.user)}`);
const goMinecraft = () => acts(act(L('Zu Minecraft springen', 'Go to Minecraft'), 'scroll', 'minecraft'));
const goHardware = () => acts(act(L('Zur Technik springen', 'Go to hardware'), 'scroll', 'hardware'));

const noServers = () => reply([say('Gerade läuft kein Minecraft-Server.', 'No Minecraft server is running right now.')], chips('status', 'services'));
const noGithub = () => reply([
  GH.user ? say('GitHub antwortet gerade nicht. Schau direkt auf seinem Profil vorbei.', 'GitHub isn\'t answering right now. Check his profile directly.')
    : say('Ein GitHub-Profil ist hier nicht hinterlegt.', 'There\'s no GitHub profile set up here.'),
  acts(profileLink(L('GitHub öffnen', 'Open GitHub'))),
], chips('contact', 'about'));

// --- Stichwörter mit dem Namen aus der Config ('%' steht für den Namen) ---
const nameWords = tokenize(`${NAME} ${CONFIG.user}`);
const spellings = [...new Set([tokenize(NAME).join(' '), ...nameWords])].filter(Boolean);
const withName = (...phrases) => spellings.flatMap((n) => phrases.map((p) => p.replace('%', n)));

// Jede Absicht: words (einzelne Wörter, Wortanfänge zählen), weak (halbes Gewicht), phrases (ganze Wortgruppen),
// boost (Entity-Typen, die passen), answer(c) -> reply(...) mit c = { tokens, qflat, ents, mem }
export const HELP_INTENTS = [
  { id: 'greet', words: ['hallo', 'hi', 'hey', 'moin', 'servus', 'huhu', 'hello', 'yo', 'hallihallo', 'tach', 'gruss'],
    phrases: ['guten morgen', 'guten abend', 'guten tag', 'good morning', 'good evening'],
    answer: () => {
      const h = new Date().getHours();
      const hello = h < 5 ? L('Noch wach?', 'Still up?') : h < 11 ? L('Guten Morgen!', 'Good morning!') : h < 18 ? 'Hi!' : L('Guten Abend!', 'Good evening!');
      return reply([
        say(`${hello} Hier ist die Auskunft.`, `${hello} This is the help desk.`),
        say('Ich kenne die Live-Daten hier: Minecraft-Server, Dienste, Technik, Projekte und mehr. Frag einfach oder tipp auf ein Thema.',
          'I know the live data here: Minecraft servers, services, hardware, projects and more. Just ask, or tap a topic.'),
      ], TOPICS());
    } },

  { id: 'capabilities', words: ['hilfe', 'help', 'befehle', 'commands', 'optionen', 'themen', 'topics'],
    phrases: ['was kannst du', 'was weisst du', 'wobei hilfst', 'what can you', 'how can you help', 'was kann ich fragen'],
    answer: () => {
      const hw = CONFIG.hardware.length ? `**${L('Technik', 'Hardware')}:** ${names(CONFIG.hardware)}\n` : '';
      return reply([
        say('Ich helfe dir bei allem, was auf dieser Seite steht:', 'I can help with everything on this page:'),
        say(`**Minecraft:** Status, Spieler, Adressen\n${hw}**Projekte:** Repos und letzte Commits\n**Sonst:** Dienste, Musik, Kontakt, Wandfarben, Spiele`,
          `**Minecraft:** status, players, addresses\n${hw}**Projects:** repos and latest commits\n**Other:** services, music, contact, wall colors, games`),
      ], TOPICS());
    } },

  { id: 'bot', words: ['chatgpt', 'gpt', 'llm', 'ki', 'ai', 'bot', 'kunstliche', 'artificial', 'claude', 'auskunft'],
    phrases: ['bist du echt', 'bist du ein mensch', 'are you real', 'are you human', 'wer bist du', 'was bist du', 'who are you', 'what are you', 'wie funktionierst du', 'how do you work'],
    answer: () => reply([
      say('Ehrliche Antwort: Ich bin keine echte KI.', 'Honest answer: I\'m not a real AI.'),
      say('Ich bin ein paar hundert Zeilen JavaScript. Ich erkenne Stichwörter (auch mit Tippfehlern), merke mir, worüber wir gerade reden, und lese die Live-Daten dieser Seite. Kein Sprachmodell, keine Cloud, nichts verlässt deinen Browser.',
        'I\'m a few hundred lines of JavaScript. I match keywords (typos included), remember what we\'re talking about, and read this page\'s live data. No language model, no cloud, nothing leaves your browser.'),
    ], chips('mc', 'work', 'surprise')) },

  { id: 'players', words: ['spieler', 'players', 'spielt', 'playing'],
    phrases: ['wer spielt', 'wer ist online', 'wie viele spieler', 'who is playing', 'whos playing', 'who s online', 'who is online', 'jemand online', 'anyone online'],
    boost: ['server'],
    answer: (c) => {
      const { ent, item, idx } = scope(c, 'server');
      const online = idx.filter(mcOnline);
      if (!online.length) return reply([say(`${item ? `${item.name} ist gerade nicht` : 'Gerade ist kein Server'} online, also spielt auch niemand.`,
        `${item ? `${item.name} is not` : 'No server is'} online right now, so nobody is playing.`)], chips('status', 'mc'), ent);
      const busy = online.map((i) => ({ name: minecraftServers[i].name, ...mcPlayers(i) })).filter((p) => p.online);
      if (!busy.length) return reply([sayOne(
        ['Gerade ist niemand online. Perfekter Moment, um als Erster draufzugehen.', 'Nobody is online right now. Perfect moment to be the first one on.'],
        ['Leer gerade. Die Creeper haben den Server für sich.', 'Empty right now. The creepers have the server to themselves.'],
      )], chips('join', 'mc'), ent);
      // Läuft nur ein Server, geht es ab jetzt um diesen
      const only = ent || (online.length === 1 ? { type: 'server', index: online[0] } : null);
      return reply([
        say('Gerade online:', 'Online right now:'),
        T(busy.map((p) => `**${p.name}:** ${p.names.join(', ') || L(`${p.online} Spieler`, `${p.online} players`)}`).join('\n')),
      ], [...chips('join', 'status'), ...(only ? otherChip(minecraftServers) : [])], only);
    } },

  { id: 'join', words: ['joinen', 'join', 'beitreten', 'verbinden', 'connect', 'drauf', 'mitspielen'],
    phrases: ['wie komme ich', 'how to join', 'how do i join', 'wie spiele ich mit', 'can i play', 'can i join', 'kann ich mitspielen', 'kann ich spielen', 'kann ich auch spielen', 'wie kann ich spielen'],
    boost: ['server'],
    answer: (c) => {
      const { ent, idx } = scope(c, 'server');
      if (!idx.length) return noServers();
      return reply([
        say('So kommst du drauf:', 'Here\'s how to join:'),
        say('1. Adresse unten kopieren\n2. Minecraft starten, **Mehrspieler** → **Server hinzufügen**\n3. Adresse einfügen, fertig',
          '1. Copy the address below\n2. Start Minecraft, **Multiplayer** → **Add Server**\n3. Paste the address, done'),
        serversCard(idx),
        say('Gerade bei Modpacks: Die Version oben in der Karte muss zu deinem Client passen.', 'Especially with modpacks: the version shown on the card has to match your client.'),
      ], chips('players', 'status'), ent);
    } },

  { id: 'version', words: ['version', 'versionen', 'versions'], phrases: ['welche version', 'which version', 'what version'], boost: ['server'],
    answer: (c) => {
      const { ent, idx } = scope(c, 'server');
      if (!idx.length) return noServers();
      const version = (i) => (mcOnline(i) ? mcState[i].data?.version || L('unbekannt', 'unknown') : L('offline, Version gerade nicht abrufbar', 'offline, version unavailable right now'));
      return reply([T(idx.map((i) => `**${minecraftServers[i].name}:** ${version(i)}`).join('\n'))], chips('join', 'players'), ent);
    } },

  { id: 'servers', phrases: ['welche server', 'which servers', 'what servers', 'deine server', 'seine server', 'server hast', 'server hat', 'wie viele server', 'how many servers'],
    answer: () => reply([
      say('Kommt drauf an, welche du meinst:', 'Depends which ones you mean:'),
      T(`**Minecraft:** ${names(minecraftServers)}\n**${L('Maschinen', 'Machines')}:** ${names(CONFIG.hardware)}`),
    ], chips('mc', 'hw', 'status')) },

  { id: 'mc', words: ['minecraft', 'mc', 'smp', 'modpack', 'ip'], weak: ['server', 'adresse', 'address', 'zocken', 'spielen', 'spiel'],
    phrases: ['server ip', 'server adresse'], boost: ['server'],
    answer: (c) => {
      const { ent, item, idx } = scope(c, 'server');
      if (item) return reply([sayState(item.name, mcStatus(ent.index)), serversCard(idx), goMinecraft()], [...chips('join', 'players'), ...otherChip(minecraftServers)], ent);
      const n = idx.length, on = idx.filter(mcOnline).length;
      if (!n) return noServers();
      const [de, en] = on === n ? [n === 1 ? 'er ist gerade online' : 'alle sind gerade online', n === 1 ? 'online right now' : 'all of them online right now']
        : on === 0 ? ['gerade ist aber keiner online', 'but none is online right now']
        : [`${on} davon ${on === 1 ? 'ist' : 'sind'} gerade online`, `${on} of them online right now`];
      return reply([say(`${NAME} hat ${n} Minecraft-Server, ${de}.`, `${NAME} runs ${n} Minecraft server${n === 1 ? '' : 's'}, ${en}.`), serversCard(idx), goMinecraft()],
        chips('join', 'players', 'status'));
    } },

  { id: 'status', words: ['online', 'offline', 'status', 'down', 'erreichbar', 'kaputt', 'lauft', 'up', 'ausfall', 'storung'], weak: ['geht', 'funktioniert', 'works'],
    phrases: ['ist alles online', 'is everything online', 'alles online', 'is it down', 'ist was kaputt'], boost: ['server', 'service'],
    answer: (c) => {
      if (scope(c, 'server').ent) return intentById('mc').answer(c);
      if (scope(c, 'service').ent) return intentById('services').answer(c);
      const rows = checks(), n = rows.length;
      if (!n) return reply([say('Hier gibt es gerade nichts zu prüfen.', 'There\'s nothing to check here right now.')], chips('hw', 'about'));
      if (isChecking(rows)) return reply([say('Ich prüfe gerade noch alles. Frag in ein paar Sekunden nochmal.', 'Still checking everything. Ask again in a few seconds.')], chips('status'));
      const off = rows.filter((r) => r.status === 'offline');
      const checked = [checkedAt.svc, checkedAt.mc].filter(Boolean).sort((a, b) => b - a)[0];
      return reply([
        off.length ? say(`${n - off.length} von ${n} laufen. Offline: ${names(off)}.`, `${n - off.length} of ${n} are up. Offline: ${names(off)}.`)
          : sayOne([`Alles grün: ${n} von ${n} online.`, `All green: ${n} of ${n} online.`], ['Alles läuft. Seltener Moment, genieß ihn.', 'Everything is up. Rare moment, enjoy it.']),
        linesCard(rows.map((r) => ({ ...r, info: [statusWord(r.status), r.extra] }))),
        checked && say(`Zuletzt geprüft um ${timeStr(checked)}. Ich prüfe automatisch alle paar Minuten.`, `Last checked at ${timeStr(checked)}. I re-check automatically every few minutes.`),
      ], chips('mc', 'services'));
    } },

  { id: 'ram', words: ['meisten', 'starkste', 'grosste', 'vergleich', 'compare', 'most', 'biggest', 'strongest'],
    phrases: ['mehr ram', 'am meisten ram', 'most ram', 'more ram', 'welcher hat mehr', 'which has more'],
    answer: () => {
      const rows = CONFIG.hardware.map((h) => ({ title: h.title, ram: hwSpec(h, 'RAM'), gb: parseGB(hwSpec(h, 'RAM')) })).filter((x) => x.gb).sort((a, b) => b.gb - a.gb);
      if (!rows.length) return reply([say('Dazu habe ich keine RAM-Angaben.', 'I have no RAM numbers for that.')]);
      const total = Math.round(rows.reduce((n, x) => n + x.gb, 0));
      return reply([
        say(`Am meisten RAM hat **${rows[0].title}** mit ${rows[0].ram}.`, `**${rows[0].title}** has the most RAM with ${rows[0].ram}.`),
        T(rows.map((x) => `${x.title}: ${x.ram}`).join('\n')),
        say(`Zusammen sind das rund ${total} GB.`, `That's roughly ${total} GB combined.`),
      ], chips('hw', 'status'));
    } },

  { id: 'hw', words: ['hardware', 'technik', 'gerate', 'specs', 'spezifikationen', 'cpu', 'gpu', 'ram', 'prozessor', 'grafikkarte', 'speicher', 'storage', 'setup', 'maschine', 'maschinen', 'rechner', 'betriebssystem', 'os'],
    weak: ['server', 'pc'], boost: ['hw'],
    answer: (c) => {
      const { ent, item } = scope(c, 'hw');
      if (item) return reply([loc(item.intro) && T(loc(item.intro)), hwCard(item), goHardware()], [...otherChip(CONFIG.hardware), ...chips('ram', 'status')], ent);
      const n = CONFIG.hardware.length;
      if (!n) return reply([say('Zur Technik ist hier nichts eingetragen.', 'There\'s no hardware listed here.')], chips('mc', 'status'));
      return reply([
        say(`${NAME} hat ${n} ${n === 1 ? 'Maschine' : 'Maschinen'}:`, `${NAME} runs ${n} ${n === 1 ? 'machine' : 'machines'}:`),
        T(CONFIG.hardware.map((h) => `**${h.title}:** ${['CPU', 'RAM', 'OS'].map((l) => hwSpec(h, l)).filter(Boolean).join(', ')}`).join('\n')),
        goHardware(),
      ], [...CONFIG.hardware.map((h) => L(`Mehr zu ${h.title}`, `More about ${h.title}`)), ...chips('ram')].slice(0, 4));
    } },

  { id: 'services', words: ['service', 'services', 'dienste', 'dienst', 'selfhosted', 'selfhost', 'docker', 'container', 'hosted'], boost: ['service'],
    answer: (c) => {
      const { ent, item, idx } = scope(c, 'service');
      if (!idx.length) return reply([say('Öffentliche Dienste sind hier gerade nicht eingetragen.', 'There are no public services listed here right now.')], chips('mc', 'hw'));
      const label = item && (svcDesc(item) ? `${item.name} (${svcDesc(item)})` : item.name);
      return reply([
        item ? sayState(label, svcState[ent.index].status)
          : say(`Öffentlich erreichbar sind ${idx.length} selbst gehostete Dienste:`, `There are ${idx.length} public self-hosted services:`),
        linesCard(idx.map((i) => ({ name: services[i].name, status: svcState[i].status, info: [svcDesc(services[i]), svcMs(i)] }))),
        acts(idx.map((i) => link(L(`${services[i].name} öffnen`, `Open ${services[i].name}`), services[i].url))),
      ], chips('status', 'hw'), ent);
    } },

  { id: 'work', words: ['commit', 'commits', 'neuestes', 'latest', 'zuletzt', 'arbeitet', 'arbeitest'],
    phrases: ['woran arbeit', 'working on', 'letzter commit', 'last commit', ...withName('was macht %', 'what is % doing', 'what s % working')],
    answer: () => {
      if (ghState.status !== 'ok') return noGithub();
      const log = recentLog().slice(0, 3);
      if (!log.length) return reply([say('Gerade sehe ich keine öffentliche Aktivität.', 'No public activity to see right now.')], chips('repos', 'langs'));
      const [{ repo, at }] = log;
      const own = ownRepos(ghState.repos).find((r) => r.name === repo);
      return reply([
        say(`Zuletzt aktiv war er an **${repo}** (${relTime(at)}).`, `Most recently he worked on **${repo}** (${relTime(at)}).`),
        own && H(repoCard(own)),
        say('Die letzten Commits:', 'Latest commits:'),
        T(log.map((l) => `\`${l.sha}\` ${l.msg} (${l.repo}, ${relTime(l.at)})`).join('\n')),
      ], chips('repos', 'langs'), own && { type: 'repo', name: own.name });
    } },

  { id: 'langs', words: ['programmiersprache', 'programmiersprachen', 'languages', 'java', 'python', 'javascript', 'glsl', 'kotlin'],
    phrases: ['welche sprachen', 'welche sprache', 'which languages', 'what languages', 'programmiert in'],
    answer: () => {
      if (ghState.status !== 'ok') return noGithub();
      const langs = repoLangs(ghState.repos);
      if (!langs.length) return reply([say('GitHub verrät bei seinen Repos keine Sprachen.', 'GitHub shows no languages for his repos.')]);
      return reply([
        say(`Am häufigsten: **${langs[0][0]}**.`, `Most used: **${langs[0][0]}**.`),
        T(langs.map(([l, n]) => `${l}: ${n} ${n === 1 ? 'Repo' : 'Repos'}`).join('\n')),
        say('Gezählt nach Anzahl der Repos, nicht nach Codezeilen.', 'Counted by number of repos, not lines of code.'),
      ], chips('repos', 'work'));
    } },

  { id: 'repos', words: ['projekt', 'projekte', 'project', 'projects', 'github', 'repo', 'repos', 'repository', 'code', 'programmier', 'mods', 'addons', 'entwickelt', 'coding', 'baut', 'bastelt'],
    weak: ['mod', 'addon'], boost: ['repo'],
    answer: (c) => {
      if (ghState.status !== 'ok') return noGithub();
      const ent = c.ents.find((e) => e.type === 'repo');
      const r = ent && ghState.repos.find((x) => x.name === ent.name);
      if (r) return reply([
        r.description ? T(`**${r.name}:** ${r.description}`) : say(`Zu **${r.name}** gibt es keine Beschreibung, aber hier ist die Karte:`, `**${r.name}** has no description, but here's the card:`),
        H(repoCard(r)),
        r.topics?.length && T(`${L('Themen', 'Topics')}: ${r.topics.map((x) => `#${x}`).join(' ')}`),
        acts(link(L('Auf GitHub öffnen', 'Open on GitHub'), r.html_url), act('git clone', 'copy', cloneCmd(r))),
      ], chips('work', 'repos'), ent);
      const total = ownRepos(ghState.repos).length;
      if (!total) return reply([T(t().projEmpty), acts(profileLink(L('GitHub öffnen', 'Open GitHub')))], chips('mc', 'services'));
      return reply([
        say(`${NAME} hat ${total} öffentliche ${total === 1 ? 'Repo' : 'Repos'}. Gerade auf der Seite:`, `${NAME} has ${total} public ${total === 1 ? 'repo' : 'repos'}. Currently on the page:`),
        H(pickRepos(ghState.repos).slice(0, 4).map(repoCard).join('')),
        acts(act(L('Zu den Projekten', 'Go to projects'), 'scroll', 'projects'), profileLink(L('Alle auf GitHub', 'All on GitHub'))),
      ], chips('work', 'langs'));
    } },

  { id: 'music', words: ['musik', 'music', 'spotify', 'song', 'lied', 'hort', 'listening', 'track', 'playlist'],
    phrases: ['was lauft gerade', 'was hort', 'now playing', 'what s playing', 'whats playing'],
    answer: () => {
      const d = npState.status === 'playing' && npState.data;
      return reply(d ? [say(`Gerade läuft **${d.title}** von ${d.artist}.`, `Now playing: **${d.title}** by ${d.artist}.`), acts(link(L('Auf Spotify öffnen', 'Open on Spotify'), d.songUrl))]
        : [npState.status === 'error' ? say('Den Spotify-Status kann ich gerade nicht abrufen.', 'I can\'t reach the Spotify status right now.')
          : sayOne(['Gerade läuft nichts. Stille im Serverraum.', 'Nothing playing right now. Silence in the server room.'], ['Gerade ist Pause, kein Song aktiv.', 'Quiet right now, no song playing.'])],
      chips('surprise', 'about'));
    } },

  { id: 'work_job', words: ['praktikum', 'praktikant', 'azubi', 'werkstudent', 'internship', 'intern', 'job', 'bewerbung', 'bewerben', 'hire', 'hiring', 'einstellen', 'ausbildungsplatz', 'apprentice', 'lebenslauf', 'cv', 'recruiter'],
    answer: () => reply([
      loc(BOT.job) && T(loc(BOT.job)),
      say('Für alles Berufliche schreibst du ihn am besten direkt an:', 'For anything work-related, best contact him directly:'),
      acts(socialActs()),
    ], chips('work', 'hw')) },

  { id: 'contact', words: ['kontakt', 'contact', 'discord', 'erreich', 'reach', 'schreib', 'nachricht', 'message', 'email', 'mail', 'melden', 'anschreiben', 'dm', 'social', 'socials'],
    answer: () => reply(CONFIG.socials.length ? [
      sayOne([`So erreichst du ${NAME}:`, `Here's how to reach ${NAME}:`], ['Am schnellsten geht\'s hier:', 'Fastest way:']),
      T(CONFIG.socials.map((s) => `**${s.platform}:** ${s.handle}`).join('\n')),
      acts(socialActs()),
    ] : [say('Kontaktdaten sind hier leider nicht eingetragen.', 'Sorry, there are no contact details listed here.')], chips('about', 'work')) },

  { id: 'private', words: ['alt', 'alter', 'age', 'wohnt', 'wohnort', 'telefon', 'handynummer', 'nummer', 'phone', 'freundin', 'girlfriend', 'gehalt'],
    phrases: ['wie alt', 'how old', 'wo wohnt', 'where does he live'],
    answer: () => reply([say('Private Sachen gebe ich nicht raus. Wenn du ihn kennenlernen willst, schreib ihm einfach.', 'I don\'t share private stuff. If you want to get to know him, just message him.')],
      chips('contact', 'about')) },

  { id: 'about', weak: nameWords, words: ['ausbildung', 'beruf', 'about', 'hobby', 'hobbys', 'person', 'interessen', ...(BOT.aboutWords || []).map(norm)],
    phrases: ['wer ist', 'who is', 'erzahl was uber', 'tell me about', 'about you', 'uber dich', ...withName('uber %', 'about %')],
    answer: () => {
      const own = [loc(BOT.about)].flat().filter(Boolean);
      return reply([
        ...(own.length ? own : [loc(CONFIG.about)]).map((s) => s && T(s)),
        say('Am meisten Spaß macht ihm das Ausprobieren. Im Handbetrieb kannst du dich auch selbst umsehen.', 'What he enjoys most is trying things out. You can also look around yourself in manual mode.'),
        acts(act(L('Dateien zeigen: ls ~', 'List files: ls ~'), 'cmd', 'ls ~')),
      ], chips('work', 'hw', 'contact'));
    } },

  { id: 'site', words: ['schaltwarte', 'framework', 'stack', 'quellcode', 'sourcecode', 'gebaut', 'built', 'webseite', 'website', 'homepage'], weak: ['seite', 'site'],
    phrases: ['wie ist die seite', 'wer hat die seite', 'how was this', 'tech stack', 'source code'],
    answer: () => reply([
      say('Die Seite sieht aus wie die Schaltwarte in einem alten Kraftwerk: Mosaikwand, Leitungen, Lampen und unten das Pult. Dahinter stecken schlichte JavaScript-Module ohne Framework, gebaut mit Vite.',
        'The site looks like the control room of an old power station: mosaic wall, wires, lamps and a desk at the bottom. Behind it are plain JavaScript modules, no framework, built with Vite.'),
      say('**Live-Daten:** mcsrvstat.us für Minecraft, die GitHub-API für Projekte und ein eigener Proxy für Spotify\n**3D-Skin:** skinview3d\n**Schriften:** DINish und Courier Prime',
        '**Live data:** mcsrvstat.us for Minecraft, the GitHub API for projects and a custom proxy for Spotify\n**3D skin:** skinview3d\n**Fonts:** DINish and Courier Prime'),
    ], chips('board', 'secrets', 'theme')) },

  { id: 'board', words: ['lampe', 'lampen', 'lamp', 'lamps', 'leitung', 'leitungen', 'wires', 'schaltbild', 'legende', 'legend'],
    phrases: ['was bedeuten', 'what do the', 'weisse punkte', 'white dots'],
    answer: () => reply([
      say('Grüne Lampe: läuft. Blinkt sie rot, antwortet ein Dienst nicht. Bleibt sie dunkel, ist der Minecraft-Server ausgeschaltet.',
        'Green lamp: running. Blinking red means a service isn\'t answering. Dark means the Minecraft server is switched off.'),
      T(t().legendDots),
      acts(act(L('Zur Übersicht', 'Go to overview'), 'scroll', 'about')),
    ], chips('status', 'mc', 'site')) },

  { id: 'theme', words: ['theme', 'themes', 'farbe', 'farben', 'color', 'colors', 'colour', 'wand', 'wandfarbe', 'wall', 'paint', 'repaint', 'streichen', 'amber', 'crt', 'design', 'aussehen'],
    phrases: ['dark mode', 'light mode', 'night mode', 'andere farbe'],
    answer: () => reply([
      say('Klar, such dir eine Wandfarbe aus:', 'Sure, pick a color for the wall:'),
      acts(THEMES.map((n) => act(wallColor(n), 'theme', n)), act(L('Röhrenmonitor an/aus', 'CRT on/off'), 'crt', '')),
      say('Im Handbetrieb geht das auch, zum Beispiel mit `theme amber`.', 'Works in manual mode too, for example with `theme amber`.'),
    ], chips('surprise')) },

  { id: 'secrets', words: ['geheim', 'geheimnis', 'geheimnisse', 'easter', 'secret', 'secrets', 'versteckt', 'konami', 'cheat', 'shell', 'terminal', 'befehl', 'handbetrieb', 'schalter', 'drehschalter', 'drucker', 'schublade'],
    answer: () => reply([
      say('Psst. Ein paar Dinge:', 'Psst. A few things:'),
      say('1. Dreh den Schalter auf „Hand“, dann fährt ein Drucker mit einer echten Shell aus. Tipp `help`, oder probier `find`, `fortune` und `cowsay`.\n2. Die Taste `/` macht dasselbe, egal wo du gerade bist.\n3. Kennst du den Konami-Code? ↑↑↓↓←→←→ B A\n4. Vertipp dich mal bei `ls`. Und lass die Finger von `vim`.',
        '1. Turn the switch to manual and a printer with a real shell slides out. Type `help`, or try `find`, `fortune` and `cowsay`.\n2. The `/` key does the same, wherever you are.\n3. Know the Konami code? ↑↑↓↓←→←→ B A\n4. Try mistyping `ls`. And stay away from `vim`.'),
      acts(act(L('Auf Hand schalten', 'Switch to manual'), 'shell', ''), act(L('Snake starten', 'Start snake'), 'cmd', 'snake')),
    ], chips('theme', 'joke')) },

  { id: 'game', words: ['snake', '2048', 'game', 'minispiel', 'langweilig', 'bored', 'zeitvertreib'], weak: ['spiel'],
    answer: () => reply([
      say('Neben dem Drucker hängt ein Lampenfeld, darauf laufen Snake und 2048. Steuerung mit Pfeiltasten, auf dem Handy wischen.', 'There\'s a lamp field next to the printer that runs snake and 2048. Arrow keys, or swipe on mobile.'),
      acts(act(L('Snake starten', 'Start snake'), 'cmd', 'snake'), act(L('2048 starten', 'Start 2048'), 'cmd', '2048')),
    ], chips('joke', 'theme')) },

  { id: 'time', words: ['uhrzeit', 'spat', 'time', 'datum', 'date', 'heute', 'wochentag'], phrases: ['wie spat', 'what time', 'welcher tag'],
    answer: () => {
      const now = new Date().toLocaleString(t().locale, { weekday: 'long', hour: '2-digit', minute: '2-digit' });
      return reply([say(`Bei dir ist es ${now} Uhr.`, `It's ${now} where you are.`)]);
    } },

  { id: 'lang', words: ['englisch', 'english', 'deutsch', 'german'], phrases: ['sprache wechseln', 'switch language', 'speak english', 'auf deutsch', 'in english'],
    answer: (c) => {
      const asks = (...words) => c.tokens.some((tk) => words.includes(tk));
      setLang(asks('englisch', 'english') || (!asks('deutsch', 'german') && getLang() === 'de') ? 'en' : 'de');
      return reply([say('Alles klar, ab jetzt auf Deutsch.', 'Alright, English from now on.')], TOPICS());
    } },

  { id: 'joke', words: ['witz', 'witze', 'joke', 'jokes', 'lustig', 'funny', 'flachwitz'],
    answer: ({ mem }) => {
      // Kein Witz doppelt, bis alle einmal dran waren
      if (mem.jokes.length >= JOKES.length) mem.jokes = [];
      const i = pickOne([...JOKES.keys()].filter((n) => !mem.jokes.includes(n)));
      mem.jokes.push(i);
      return reply([say(...JOKES[i])], chips('joke', 'surprise'));
    } },

  { id: 'surprise', words: ['uberrasch', 'surprise', 'random', 'zufall', 'irgendwas'], phrases: ['fun fact', 'fakt'],
    answer: (c) => {
      const id = pickOne(['joke', 'ram', 'secrets', 'theme', 'fact']);
      if (id !== 'fact') return intentById(id).answer(c);
      return reply([say('Fun Fact: Diese Seite fragt beim Laden live bei Minecraft, GitHub und Spotify nach. Alles, was ich dir sage, ist also aktuell.',
        'Fun fact: this page asks Minecraft, GitHub and Spotify for live data on load. Everything I tell you is current.')], chips('status', 'surprise'));
    } },

  { id: 'thanks', words: ['danke', 'dankeschon', 'thx', 'thanks', 'thank', 'merci', 'dank', 'ty'],
    answer: () => reply([sayOne(['Gern! Sonst noch was?', 'You\'re welcome! Anything else?'], ['Immer gern. Frag ruhig weiter.', 'Anytime. Ask away.'])], TOPICS().slice(0, 4)) },

  { id: 'bye', words: ['tschuss', 'ciao', 'bye', 'goodbye', 'tschau', 'cya'], phrases: ['bis dann', 'bis spater', 'see you', 'bis bald'],
    answer: () => reply([sayOne(['Bis dann! Du findest mich unten am Pult.', 'See you! You\'ll find me down at the desk.'], ['Ciao! Die Server laufen weiter.', 'Bye! The servers keep running.'])]) },

  { id: 'howareyou', phrases: ['wie gehts', 'wie geht s', 'wie geht es', 'how are you', 'alles gut bei dir', 'how s it going', 'hows it going'],
    answer: () => {
      const rows = checks(), off = rows.filter((r) => r.status === 'offline').length;
      if (isChecking(rows)) return reply([say('Gut, danke! Ich prüfe gerade noch die Server.', 'Good, thanks! Still checking the servers.')], TOPICS().slice(0, 4));
      return reply([off ? say(`Geht so: ${off} ${off === 1 ? 'Dienst ist' : 'Dienste sind'} gerade offline. Sonst alles gut.`, `Okay-ish: ${off} ${off === 1 ? 'service is' : 'services are'} offline right now. Otherwise fine.`)
        : say('Bestens. Alle Server sind online, also läuft auch bei mir alles.', 'Great. All servers are online, so I\'m fine too.')], chips('status', 'surprise'));
    } },

  { id: 'compliment', words: ['cool', 'nice', 'geil', 'krass', 'stark', 'toll', 'super', 'awesome', 'great', 'sick', 'nett', 'beautiful', 'mega'],
    answer: () => reply([sayOne([`Danke! Sag das ${NAME}, er freut sich.`, `Thanks! Tell ${NAME}, he'll be happy.`], ['Freut mich! Und das alles ohne Framework.', 'Glad you like it! And all of it without a framework.'])],
      chips('site', 'contact')) },

  { id: 'insult', words: ['dumm', 'doof', 'blod', 'scheisse', 'nutzlos', 'useless', 'stupid', 'dumb', 'kacke', 'mist', 'bescheuert'],
    answer: () => reply([say('Autsch. Ich bin halt nur ein Bot mit Stichwortliste. Vielleicht klappt\'s mit einer davon:', 'Ouch. I\'m just a bot with a keyword list. Maybe one of these works:')], TOPICS()) },

  { id: 'laugh', words: ['haha', 'hahaha', 'hehe', 'lol', 'xd', 'lmao', 'rofl'],
    answer: () => reply([sayOne(['Freut mich, dass ich unterhalte.', 'Glad I\'m entertaining.'], ['Ich bin auch witziger als ich aussehe.', 'I\'m funnier than I look.'])], chips('joke', 'surprise')) },

  { id: 'meaning', phrases: ['sinn des lebens', 'meaning of life', 'antwort auf alles'],
    answer: () => reply([T('42.'), say('Die Frage dazu suchen wir noch.', 'We\'re still looking for the question.')], chips('joke')) },
];
export const intentById = (id) => HELP_INTENTS.find((i) => i.id === id);
