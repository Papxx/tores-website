import CONFIG from './config.js';
import { $, store } from './util.js';
import { THEMES } from './modules/theme.js';

const { user: USER } = CONFIG;
const themeNames = (cur) => THEMES.map((n) => (n === cur ? `[${n}]` : n)).join('  ');

// =================================================================
// TRANSLATIONS
// =================================================================
const translations = {
  de: {
    skip: "Zum Inhalt springen",
    navLabel: "Bereiche", navAbout: "Übersicht", navMinecraft: "Minecraft", navServices: "Dienste", navHardware: "Technik", navProjects: "Projekte", navSocials: "Kontakt",
    headMinecraft: "Minecraft-Server", headServices: "Dienste", headHardware: "Technik", headProjects: "Projekte", headSocials: "Kontakt", headAwards: "Erfolge",
    tagline: CONFIG.tagline.de,
    aboutBody: CONFIG.about.de,
    skinHint: "Ziehen dreht, Klicken winkt",
    online: "online", offline: "offline", checking: "prüfe…",
    alarmAck: "Quittieren",
    alarmOk: (on, n) => `${on} von ${n} laufen`,
    alarmFault: (names) => `Störung: ${names} ${names.includes(' und ') ? 'antworten' : 'antwortet'} nicht`,
    alarmClear: "Alle Dienste antworten wieder.",
    you: "Du", off: "aus", noAnswer: "antwortet nicht",
    copyAddress: "Adresse kopieren", copyName: "Name kopieren", copyClone: "Clone kopieren",
    legendOn: "Schalter zu: läuft", legendOff: "Schalter offen: aus",
    legendDots: "Jeder weiße Punkt auf dem Weg zu einem Minecraft-Server ist ein Spieler. Bei den Diensten gilt: je schneller der Punkt, desto kürzer die Antwortzeit.",
    bootStarting: "Server startet…",
    bootSummary: (on, n) => `Server gestartet: ${on} von ${n} Diensten online.`,
    players: (o, m) => `${o}/${m} Spieler`,
    mcSlots: (o, m) => `<b>${o}</b> von ${m} Plätzen belegt`,
    mcOff: "Ausgeschaltet.",
    mcHowTo: "In Minecraft: Mehrspieler, Server hinzufügen, einfügen.",
    mcNone: "Gerade läuft kein Server.",
    copy: "Kopieren", copied: "Kopiert", open: "Öffnen",
    svcSummary: (n, on) => (n === on ? 'Alle erreichbar.' : `${on} von ${n} erreichbar.`),
    svcMeter: (name) => `Antwortzeit von ${name}`,
    svcHistory: "Verlauf der Antwortzeiten",
    svcCaption: (n, averages) => `Antwortzeit in ms, letzte ${n} Messungen. Im Schnitt ${averages}.`,
    mcSummary: (n, on, p) => `${on} von ${n} laufen, ${p} Spieler online.`,
    checkedAt: (time) => `Geprüft ${time}.`,
    npNow: "Läuft gerade bei Spotify", npSpotify: "Spotify",
    npNothing: "Gerade läuft nichts.",
    npUnavailable: "Nicht erreichbar.",
    handAuto: "Automatik", handManual: "Hand", handCommands: "Befehle", handClose: "Schließen",
    handHint: "Auf „Hand“ fährt ein Drucker mit einer echten Befehlszeile und den Spielen aus. Die Taste <kbd>/</kbd> macht dasselbe.",
    handHello: "Handbetrieb. „help“ zeigt die Befehle.",
    lampClock: "Uhrzeit auf dem Lampenfeld",
    shellPlaceholder: "help eingeben",
    shellHelp: [
      ["help", "diese Hilfe"],
      ["ls [pfad]", "Ordner auflisten"],
      ["cd <pfad>", "Ordner wechseln (springt zum Bereich)"],
      ["cat <pfad>", "Datei lesen"],
      ["tree [pfad]", "Ordnerbaum zeigen"],
      ["pwd", "aktueller Ordner"],
      [`man ${USER}`, "Handbuch"],
      ["htop", "Skills als Balken"],
      ["status", "Status aller Services und Server"],
      ["mc", "Minecraft-Adressen zum Kopieren"],
      ["lang de|en", "Sprache wechseln"],
      ["theme [name]", "Wandfarbe wechseln (green, amber, ice, mono)"],
      ["crt", "Röhrenmonitor an/aus"],
      ["find <text>", "Dateien nach Text durchsuchen"],
      ["ping <name>", "Service oder Server neu prüfen"],
      ["snake, 2048", "Spiele auf dem Lampenfeld"],
      ["donut", "ein Donut, live berechnet"],
      ["fortune", "ein Spruch aus dem Serverraum"],
      ["cowsay <text>", "eine Kuh sagt was"],
      ["history", "deine letzten Befehle"],
      ["achievements", "Erfolge anzeigen (reset: zurücksetzen)"],
      ["matrix", "na, probier halt"],
      ["whoami, date, neofetch", ""],
      ["clear", "Ausgabe leeren"],
      ["exit", "zurück auf Automatik"],
      ["???", "ein paar Befehle stehen hier nicht"],
    ],
    projSummary: (shown, total, when, mins) => `${shown === total ? `${total} Repos` : `${shown} von ${total} Repos`}, zuletzt aktiv ${when}${mins ? `, wechselt alle ${mins} min` : ''}.`,
    projNoDesc: "keine Beschreibung",
    projForeign: "Nicht mein Repo, aber ich arbeite mit.",
    projError: "GitHub ist gerade nicht erreichbar. Probier es später nochmal oder schau direkt vorbei:",
    projEmpty: "Noch keine öffentlichen Repos.",
    projAll: "Alle auf GitHub",
    projLatest: "Letzte Commits", projAgo: ["vor 30 Tagen", "vor 15 Tagen", "heute"],
    projTrack: (n) => (n ? `${n} Commits in den letzten 30 Tagen` : "Keine Commits in den letzten 30 Tagen"),
    themeSet: (n) => `Theme: ${n}`,
    achHeader: (n, total) => `Erfolge ${n}/${total}`,
    achToast: "Erfolg freigeschaltet",
    achSummary: (n, total) => `${n} von ${total} Meldungen leuchten.`, achSecret: "Geheim", achTest: "Lampentest",
    achReset: "Erfolge zurückgesetzt.",
    matrixReduced: "matrix: ist aus, weil dein System \"Bewegung reduzieren\" eingestellt hat.",
    snakeOver: (s, h, rec) => `Game over. ${s} Punkte${rec ? ', neuer Rekord!' : `, Rekord: ${h}`}`,
    helpFab: "Auskunft", helpTitle: "Auskunft", helpSend: "Senden", helpClose: "Schließen", helpRestart: "Neuer Chat", helpTeaserClose: "Hinweis schließen",
    helpSub: "Antwortet sofort, mit Live-Daten",
    helpTeaser: "Fragen zu Servern oder Projekten? Frag mich einfach.",
    helpFoot: "Bot ohne echte KI. Nichts verlässt deinen Browser.",
    helpPlaceholder: "Stell eine Frage …",
    langBarLabel: "Sprachen nach Anzahl Repos",
    gitlogEmpty: "Keine öffentliche Aktivität in letzter Zeit.",
    gitCreate: "neues Repo erstellt",
    ghStale: (when) => `GitHub antwortet gerade nicht, Stand: ${when}.`,
    themeList: (cur) => `Themes: ${themeNames(cur)}\nNutzung: theme <name>`,
    themeUsage: "theme: green, amber, ice oder mono",
    crtOn: "CRT-Modus an. Nochmal crt zum Ausschalten.",
    crtOff: "CRT-Modus aus.",
    snakeHelp: "Pfeiltasten/WASD, Leertaste = Pause, Esc beendet. Goldene Lampe = 3 Punkte",
    snakeScore: (s, l, h) => `Punkte: ${s}  Level: ${l}  Rekord: ${h}`,
    snakePaused: "PAUSE",
    notFound: (c) => `${c}: Befehl nicht gefunden. Tippe help.`,
    noDir: (d) => `cd: ${d}: Verzeichnis nicht gefunden`,
    fsNotDir: (d) => `cd: ${d}: kein Verzeichnis`,
    fsIsDir: (d) => `cat: ${d}: ist ein Verzeichnis`,
    fsNoFile: (d) => `cat: ${d}: Datei nicht gefunden`,
    fsNoEntry: (d) => `${d}: Datei oder Verzeichnis nicht gefunden`,
    fsCatUsage: (f) => `cat: Datei angeben, z. B. cat ${f}`,
    fsManNone: (d) => `Kein Handbucheintrag für ${d}`,
    fsManWhat: `Welche Handbuchseite? Probier: man ${USER}`,
    fsHtopHead: (up, load) => `up ${up}, load average: ${load}`,
    sudo: `${USER} ist nicht in der sudoers-Datei. Dieser Vorfall wird gemeldet.`,
    rm: "rm: Zugriff verweigert",
    exit: "Zurück auf Automatik.",
    findUsage: "find: Suchtext angeben, z. B. find docker",
    findNone: (q) => `find: nichts gefunden zu "${q}"`,
    pingUsage: (names) => `ping: Namen angeben: ${names}`,
    pingNone: (n) => `ping: ${n}: unbekannter Host`,
    pingReply: (n, ms) => `Antwort von ${n}${ms != null ? `: Zeit=${ms} ms` : ''}`,
    pingTimeout: (n) => `${n}: Zeitüberschreitung`,
    snakePad: { up: "hoch", down: "runter", left: "links", right: "rechts", pause: "Pause" },
    langSet: "Sprache: Deutsch",
    locale: "de-DE",
  },
  en: {
    skip: "Skip to content",
    navLabel: "Sections", navAbout: "Overview", navMinecraft: "Minecraft", navServices: "Services", navHardware: "Hardware", navProjects: "Projects", navSocials: "Contact",
    headMinecraft: "Minecraft servers", headServices: "Services", headHardware: "Hardware", headProjects: "Projects", headSocials: "Contact", headAwards: "Achievements",
    tagline: CONFIG.tagline.en,
    aboutBody: CONFIG.about.en,
    skinHint: "Drag to turn, click to wave",
    online: "online", offline: "offline", checking: "checking…",
    alarmAck: "Acknowledge",
    alarmOk: (on, n) => `${on} of ${n} running`,
    alarmFault: (names) => `Outage: ${names} ${names.includes(' and ') ? 'are' : 'is'} not responding`,
    alarmClear: "All services are responding again.",
    you: "You", off: "off", noAnswer: "no response",
    copyAddress: "Copy address", copyName: "Copy name", copyClone: "Copy clone",
    legendOn: "Switch closed: running", legendOff: "Switch open: off",
    legendDots: "Every white dot heading for a Minecraft server is a player. For services, a faster dot means a faster response.",
    bootStarting: "Server starting…",
    bootSummary: (on, n) => `Server started: ${on} of ${n} services online.`,
    players: (o, m) => `${o}/${m} players`,
    mcSlots: (o, m) => `<b>${o}</b> of ${m} slots taken`,
    mcOff: "Switched off.",
    mcHowTo: "In Minecraft: Multiplayer, Add Server, paste.",
    mcNone: "No server is running right now.",
    copy: "Copy", copied: "Copied", open: "Open",
    svcSummary: (n, on) => (n === on ? 'All reachable.' : `${on} of ${n} reachable.`),
    svcMeter: (name) => `Response time of ${name}`,
    svcHistory: "Response time history",
    svcCaption: (n, averages) => `Response time in ms, last ${n} checks. Average ${averages}.`,
    mcSummary: (n, on, p) => `${on} of ${n} running, ${p} players online.`,
    checkedAt: (time) => `Checked ${time}.`,
    npNow: "Playing on Spotify right now", npSpotify: "Spotify",
    npNothing: "Nothing playing right now.",
    npUnavailable: "Unavailable.",
    handAuto: "Auto", handManual: "Manual", handCommands: "Commands", handClose: "Close",
    handHint: "On manual, a printer with a real command line and the games slides out. The <kbd>/</kbd> key does the same.",
    handHello: "Manual mode. \"help\" lists the commands.",
    lampClock: "Time on the lamp field",
    shellPlaceholder: "type help",
    shellHelp: [
      ["help", "show this help"],
      ["ls [path]", "list a directory"],
      ["cd <path>", "change directory (jumps to the section)"],
      ["cat <path>", "read a file"],
      ["tree [path]", "show the directory tree"],
      ["pwd", "current directory"],
      [`man ${USER}`, "manual page"],
      ["htop", "skills as bars"],
      ["status", "status of all services and servers"],
      ["mc", "Minecraft addresses to copy"],
      ["lang de|en", "switch language"],
      ["theme [name]", "repaint the wall (green, amber, ice, mono)"],
      ["crt", "CRT monitor on/off"],
      ["find <text>", "search files for text"],
      ["ping <name>", "re-check a service or server"],
      ["snake, 2048", "games on the lamp field"],
      ["donut", "a donut, computed live"],
      ["fortune", "wisdom from the server room"],
      ["cowsay <text>", "a cow says something"],
      ["history", "your recent commands"],
      ["achievements", "show achievements (reset: start over)"],
      ["matrix", "just try it"],
      ["whoami, date, neofetch", ""],
      ["clear", "clear output"],
      ["exit", "back to auto"],
      ["???", "some commands are not listed here"],
    ],
    projSummary: (shown, total, when, mins) => `${shown === total ? `${total} repos` : `${shown} of ${total} repos`}, last active ${when}${mins ? `, rotating every ${mins} min` : ''}.`,
    projNoDesc: "no description",
    projForeign: "Not my repo, but I contribute.",
    projError: "GitHub is unreachable right now. Try again later or check it out directly:",
    projEmpty: "No public repos yet.",
    projAll: "All on GitHub",
    projLatest: "Latest commits", projAgo: ["30 days ago", "15 days ago", "today"],
    projTrack: (n) => (n ? `${n} commits in the last 30 days` : "No commits in the last 30 days"),
    achHeader: (n, total) => `Achievements ${n}/${total}`,
    achToast: "Achievement unlocked",
    achSummary: (n, total) => `${n} of ${total} windows are lit.`, achSecret: "Secret", achTest: "Lamp test",
    achReset: "Achievements reset.",
    themeSet: (n) => `Theme: ${n}`,
    matrixReduced: "matrix: off, because your system has \"reduce motion\" enabled.",
    snakeOver: (s, h, rec) => `Game over. ${s} points${rec ? ', new record!' : `, best: ${h}`}`,
    helpFab: "Ask", helpTitle: "Ask away", helpSend: "Send", helpClose: "Close", helpRestart: "New chat", helpTeaserClose: "Dismiss hint",
    helpSub: "Instant replies, live data",
    helpTeaser: "Questions about servers or projects? Just ask.",
    helpFoot: "Bot without real AI. Nothing leaves your browser.",
    helpPlaceholder: "Ask a question …",
    langBarLabel: "Languages by number of repos",
    gitlogEmpty: "No public activity lately.",
    gitCreate: "created repository",
    ghStale: (when) => `GitHub is not answering right now, as of ${when}.`,
    themeList: (cur) => `Themes: ${themeNames(cur)}\nUsage: theme <name>`,
    themeUsage: "theme: green, amber, ice or mono",
    crtOn: "CRT mode on. Type crt again to turn it off.",
    crtOff: "CRT mode off.",
    snakeHelp: "arrow keys/WASD, space = pause, Esc quits. Golden lamp = 3 points",
    snakeScore: (s, l, h) => `Score: ${s}  Level: ${l}  Best: ${h}`,
    snakePaused: "PAUSED",
    notFound: (c) => `${c}: command not found. Type help.`,
    noDir: (d) => `cd: ${d}: no such directory`,
    fsNotDir: (d) => `cd: ${d}: not a directory`,
    fsIsDir: (d) => `cat: ${d}: is a directory`,
    fsNoFile: (d) => `cat: ${d}: no such file`,
    fsNoEntry: (d) => `${d}: no such file or directory`,
    fsCatUsage: (f) => `cat: give a file, e.g. cat ${f}`,
    fsManNone: (d) => `No manual entry for ${d}`,
    fsManWhat: `Which manual page? Try: man ${USER}`,
    fsHtopHead: (up, load) => `up ${up}, load average: ${load}`,
    sudo: `${USER} is not in the sudoers file. This incident will be reported.`,
    rm: "rm: permission denied",
    exit: "Back to auto.",
    findUsage: "find: give a search text, e.g. find docker",
    findNone: (q) => `find: nothing found for "${q}"`,
    pingUsage: (names) => `ping: give a name: ${names}`,
    pingNone: (n) => `ping: ${n}: unknown host`,
    pingReply: (n, ms) => `Reply from ${n}${ms != null ? `: time=${ms} ms` : ''}`,
    pingTimeout: (n) => `${n}: request timed out`,
    snakePad: { up: "up", down: "down", left: "left", right: "right", pause: "pause" },
    langSet: "Language: English",
    locale: "en-GB",
  }
};

let currentLang = store.get('lang') === 'en' ? 'en' : 'de';
export const getLang = () => currentLang;
export const t = () => translations[currentLang];
export const L = (de, en) => (currentLang === 'de' ? de : en);
// Text aus der Config: { de, en } oder ein einfacher Text für beide Sprachen (fehlt eine Sprache, gilt die andere)
export const loc = (o) => (typeof o === 'string' ? o : o?.[currentLang] ?? o?.de ?? o?.en ?? '');
export const num = (n, digits = 1) => n.toLocaleString(t().locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const timeStr = (d) => d.toLocaleTimeString(t().locale, { hour: '2-digit', minute: '2-digit' });

// "vor 3 Stunden", "gestern", "vor 12 Tagen". Ab 24 Stunden zählen Kalendertage, abgerundet statt aufgerundet.
export function relTime(date) {
  const then = new Date(date), now = new Date();
  const say = (n, unit) => new Intl.RelativeTimeFormat(t().locale, { numeric: 'auto' }).format(-n, unit);
  const minutes = Math.max(0, Math.floor((now - then) / 60000));
  if (minutes < 60) return say(minutes, 'minute');
  if (minutes < 24 * 60) return say(Math.floor(minutes / 60), 'hour');
  const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((midnight(now) - midnight(then)) / 86400000);
  if (days < 31) return say(days, 'day');
  if (days < 365) return say(Math.floor(days / 30.44), 'month');
  return say(Math.floor(days / 365.25) || 1, 'year');
}

// Relative Zeit mit genauem Zeitpunkt als Tooltip; refreshTimes() hält sie aktuell, solange die Seite offen ist
export const timeTag = (date) => {
  const d = new Date(date);
  return `<time datetime="${d.toISOString()}" title="${d.toLocaleString(t().locale, { dateStyle: 'medium', timeStyle: 'short' })}">${relTime(d)}</time>`;
};
export function refreshTimes() {
  document.querySelectorAll('time[datetime]').forEach((el) => { el.textContent = relTime(el.dateTime); });
}

// Module, die nach einem Sprachwechsel neu zeichnen (in Reihenfolge der Anmeldung)
const langListeners = [];
export const onLangChange = (...fns) => langListeners.push(...fns);

// data-i18n = Inhalt, data-i18n-label = Tooltip und Name für Screenreader, data-i18n-aria = nur Name, data-i18n-ph = Platzhalter
export function applyTranslations() {
  const tr = t();
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = tr[el.dataset.i18n] ?? ''; });
  document.querySelectorAll('[data-i18n-label]').forEach((el) => {
    el.title = tr[el.dataset.i18nLabel];
    el.setAttribute('aria-label', el.title);
  });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = tr[el.dataset.i18nPh]; });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', tr[el.dataset.i18nAria]));
  $('lang-toggle').setAttribute('aria-label', L('Switch to English', 'Auf Deutsch umschalten'));
  // Neu zeichnen aus dem gespeicherten Zustand, ohne erneut alles abzufragen
  langListeners.forEach((fn) => fn());
}

export function setLang(lang) {
  currentLang = lang;
  store.set('lang', lang);
  applyTranslations();
}

export const initLangToggle = () => $('lang-toggle').addEventListener('click', () => setLang(L('en', 'de')));
