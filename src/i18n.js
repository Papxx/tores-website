import CONFIG from './config.js';
import { $, store } from './util.js';

// =================================================================
// TRANSLATIONS
// =================================================================
export const translations = {
  de: {
    skip: "Zum Inhalt springen",
    navAbout: "über mich", navProjects: "projekte", navHardware: "hardware", navServices: "services", navMinecraft: "minecraft", navSocials: "socials",
    promptProjects: "~$ ls projects/",
    promptHardware: "~$ cat hardware.txt",
    promptServices: "~$ ls services/",
    promptMinecraft: "~$ ls minecraft/",
    promptSocials: "~$ cat socials.txt",
    tagline: "Bastelt gern an Servern.",
    aboutBody: "Hi, ich bin Max. Das hier ist ein Beispieltext.",
    skinHint: "ziehen zum Drehen,<br>klicken zum Winken",
    footerHint: "<kbd>/</kbd> öffnet die Shell",
    online: "online", offline: "offline", checking: "prüfe…",
    bootStarting: "Server startet…",
    bootSummary: (on, n) => `Server gestartet: ${on} von ${n} Diensten online.`,
    players: (o, m) => `${o}/${m} Spieler`,
    nobody: "niemand online",
    mcNone: "Gerade läuft kein Server.",
    copy: "kopieren", copied: "kopiert!", open: "öffnen",
    svcSummary: (n, on) => `insgesamt ${n}, <span class="${on === n ? 'ok' : 'bad'}">${on} online</span>`,
    mcSummary: (n, on, p) => `insgesamt ${n}, <span class="${on ? 'ok' : 'bad'}">${on} online</span>, ${p} Spieler`,
    checkedAt: (time) => `geprüft ${time}`,
    npNothing: "Gerade läuft nichts.",
    npUnavailable: "Nicht erreichbar.",
    shellPlaceholder: "help eingeben",
    shellHelp: [
      ["help", "diese Hilfe"],
      ["ls [pfad]", "Ordner auflisten"],
      ["cd <pfad>", "Ordner wechseln (springt zum Bereich)"],
      ["cat <pfad>", "Datei lesen"],
      ["tree [pfad]", "Ordnerbaum zeigen"],
      ["pwd", "aktueller Ordner"],
      ["man max", "Handbuch"],
      ["htop", "Skills als Balken"],
      ["status", "Status aller Services und Server"],
      ["mc", "Minecraft-Adressen zum Kopieren"],
      ["lang de|en", "Sprache wechseln"],
      ["theme [name]", "Farben wechseln (green, amber, ice, mono)"],
      ["crt", "Röhrenmonitor an/aus"],
      ["snake", "Snake spielen"],
      ["achievements", "Erfolge anzeigen (reset: zurücksetzen)"],
      ["matrix", "na, probier halt"],
      ["whoami, date, neofetch", ""],
      ["clear", "Ausgabe leeren"],
    ],
    projSummary: (shown, total, when, mins) => `${shown === total ? `${total} Repos` : `${shown} von ${total} Repos`}, zuletzt aktiv ${when}${mins ? `, wechselt alle ${mins} min` : ''}`,
    projNoDesc: "keine Beschreibung",
    projError: "GitHub ist gerade nicht erreichbar. Probier es später nochmal oder schau direkt vorbei:",
    projEmpty: "Noch keine öffentlichen Repos.",
    projAll: "alle auf GitHub",
    themeSet: (n) => `Theme: ${n}`,
    achHeader: (n, total) => `Erfolge ${n}/${total}`,
    achToast: "Erfolg freigeschaltet",
    achReset: "Erfolge zurückgesetzt.",
    matrixReduced: "matrix: ist aus, weil dein System \"Bewegung reduzieren\" eingestellt hat.",
    snakeOver: (s, h, rec) => `Game over. ${s} Punkte${rec ? ', neuer Rekord!' : `, Rekord: ${h}`}`,
    snakeRunning: "snake: läuft schon",
    helpFab: "Hilfe", helpTitle: "Hilfe", helpSend: "Senden", helpClose: "Schließen", helpRestart: "Neuer Chat",
    helpSub: "Antwortet sofort, mit <span class=\"live\">Live-Daten</span>",
    helpTeaser: "Fragen zu Servern oder Projekten? Frag mich einfach.",
    helpFoot: "Bot ohne echte KI. Nichts verlässt deinen Browser.",
    helpPlaceholder: () => 'Stell eine Frage …',
    projClone: "clone",
    langBarLabel: "Sprachen nach Anzahl Repos",
    gitlogEmpty: "Keine öffentliche Aktivität in letzter Zeit.",
    gitPush: (ref) => `push nach ${ref}`,
    gitCreate: "neues Repo erstellt",
    themeList: (cur) => `Themes: ${['green', 'amber', 'ice', 'mono'].map(n => n === cur ? `[${n}]` : n).join('  ')}\nNutzung: theme <name>`,
    themeUsage: "theme: green, amber, ice oder mono",
    crtOn: "CRT-Modus an. Nochmal crt zum Ausschalten.",
    crtOff: "CRT-Modus aus.",
    snakeHelp: "Pfeiltasten/WASD, Leertaste = Pause, Esc beendet. Goldene ◆ = 3 Punkte",
    snakeScore: (s, l, h) => `Punkte: ${s}  Level: ${l}  Rekord: ${h}`,
    snakePaused: "PAUSE",
    notFound: (c) => `${c}: Befehl nicht gefunden. Tippe help.`,
    noDir: (d) => `cd: ${d}: Verzeichnis nicht gefunden`,
    fsNotDir: (d) => `cd: ${d}: kein Verzeichnis`,
    fsIsDir: (d) => `cat: ${d}: ist ein Verzeichnis`,
    fsNoFile: (d) => `cat: ${d}: Datei nicht gefunden`,
    fsNoEntry: (d) => `${d}: Datei oder Verzeichnis nicht gefunden`,
    fsCatUsage: "cat: Datei angeben, z. B. cat unterlagen/log.txt",
    fsManNone: (d) => `Kein Handbucheintrag für ${d}`,
    fsManWhat: "Welche Handbuchseite? Probier: man max",
    fsHtopHead: (up, load) => `up ${up}, load average: ${load}`,
    sudo: "max ist nicht in der sudoers-Datei. Dieser Vorfall wird gemeldet.",
    rm: "rm: Zugriff verweigert",
    exit: "logout? Nö. Hier bleibst du.",
    langSet: "Sprache: Deutsch",
    locale: "de-DE",
  },
  en: {
    skip: "Skip to content",
    navAbout: "about", navProjects: "projects", navHardware: "hardware", navServices: "services", navMinecraft: "minecraft", navSocials: "socials",
    promptProjects: "~$ ls projects/",
    promptHardware: "~$ cat hardware.txt",
    promptServices: "~$ ls services/",
    promptMinecraft: "~$ ls minecraft/",
    promptSocials: "~$ cat socials.txt",
    tagline: "Likes to tinker with servers.",
    aboutBody: "Hi, I'm Max. This is sample text.",
    skinHint: "drag to rotate,<br>click to wave",
    footerHint: "<kbd>/</kbd> opens the shell",
    online: "online", offline: "offline", checking: "checking…",
    bootStarting: "Server starting…",
    bootSummary: (on, n) => `Server started: ${on} of ${n} services online.`,
    players: (o, m) => `${o}/${m} players`,
    nobody: "nobody online",
    mcNone: "No server is running right now.",
    copy: "copy", copied: "copied!", open: "open",
    svcSummary: (n, on) => `total ${n}, <span class="${on === n ? 'ok' : 'bad'}">${on} online</span>`,
    mcSummary: (n, on, p) => `total ${n}, <span class="${on ? 'ok' : 'bad'}">${on} online</span>, ${p} players`,
    checkedAt: (time) => `checked ${time}`,
    npNothing: "Nothing playing right now.",
    npUnavailable: "Unavailable.",
    shellPlaceholder: "type help",
    shellHelp: [
      ["help", "show this help"],
      ["ls [path]", "list a directory"],
      ["cd <path>", "change directory (jumps to the section)"],
      ["cat <path>", "read a file"],
      ["tree [path]", "show the directory tree"],
      ["pwd", "current directory"],
      ["man max", "manual page"],
      ["htop", "skills as bars"],
      ["status", "status of all services and servers"],
      ["mc", "Minecraft addresses to copy"],
      ["lang de|en", "switch language"],
      ["theme [name]", "switch colors (green, amber, ice, mono)"],
      ["crt", "CRT monitor on/off"],
      ["snake", "play snake"],
      ["achievements", "show achievements (reset: start over)"],
      ["matrix", "just try it"],
      ["whoami, date, neofetch", ""],
      ["clear", "clear output"],
    ],
    projSummary: (shown, total, when, mins) => `${shown === total ? `${total} repos` : `${shown} of ${total} repos`}, last active ${when}${mins ? `, rotating every ${mins} min` : ''}`,
    projNoDesc: "no description",
    projError: "GitHub is unreachable right now. Try again later or check it out directly:",
    projEmpty: "No public repos yet.",
    projAll: "all on GitHub",
    achHeader: (n, total) => `Achievements ${n}/${total}`,
    achToast: "Achievement unlocked",
    achReset: "Achievements reset.",
    themeSet: (n) => `Theme: ${n}`,
    matrixReduced: "matrix: off, because your system has \"reduce motion\" enabled.",
    snakeOver: (s, h, rec) => `Game over. ${s} points${rec ? ', new record!' : `, best: ${h}`}`,
    snakeRunning: "snake: already running",
    helpFab: "Help", helpTitle: "Help", helpSend: "Send", helpClose: "Close", helpRestart: "New chat",
    helpSub: "Instant replies, <span class=\"live\">live data</span>",
    helpTeaser: "Questions about servers or projects? Just ask.",
    helpFoot: "Bot without real AI. Nothing leaves your browser.",
    helpPlaceholder: () => 'Ask a question …',
    projClone: "clone",
    langBarLabel: "Languages by number of repos",
    gitlogEmpty: "No public activity lately.",
    gitPush: (ref) => `pushed to ${ref}`,
    gitCreate: "created repository",
    themeList: (cur) => `Themes: ${['green', 'amber', 'ice', 'mono'].map(n => n === cur ? `[${n}]` : n).join('  ')}\nUsage: theme <name>`,
    themeUsage: "theme: green, amber, ice or mono",
    crtOn: "CRT mode on. Type crt again to turn it off.",
    crtOff: "CRT mode off.",
    snakeHelp: "arrow keys/WASD, space = pause, Esc quits. Golden ◆ = 3 points",
    snakeScore: (s, l, h) => `Score: ${s}  Level: ${l}  Best: ${h}`,
    snakePaused: "PAUSED",
    notFound: (c) => `${c}: command not found. Type help.`,
    noDir: (d) => `cd: ${d}: no such directory`,
    fsNotDir: (d) => `cd: ${d}: not a directory`,
    fsIsDir: (d) => `cat: ${d}: is a directory`,
    fsNoFile: (d) => `cat: ${d}: no such file`,
    fsNoEntry: (d) => `${d}: no such file or directory`,
    fsCatUsage: "cat: give a file, e.g. cat unterlagen/log.txt",
    fsManNone: (d) => `No manual entry for ${d}`,
    fsManWhat: "Which manual page? Try: man max",
    fsHtopHead: (up, load) => `up ${up}, load average: ${load}`,
    sudo: "max is not in the sudoers file. This incident will be reported.",
    rm: "rm: permission denied",
    exit: "logout? Nope. You're staying.",
    langSet: "Language: English",
    locale: "en-GB",
  }
};

// Sprache wird beim ersten Zugriff aus dem Speicher gelesen (nicht beim Laden des Moduls,
// damit der Import-Kreis i18n <-> util egal ist)
let currentLang = null;
export function getLang() {
  if (currentLang === null) currentLang = store.get('lang') === 'en' ? 'en' : 'de';
  return currentLang;
}

export const t = () => translations[getLang()];

// Module, die nach einem Sprachwechsel neu zeichnen (in Reihenfolge der Anmeldung)
const langListeners = [];
export function onLangChange(fn) { langListeners.push(fn); }

export function applyTranslations() {
  const tr = t();
  const currentLang = getLang();
  document.documentElement.lang = currentLang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (typeof tr[key] === 'string') el.innerHTML = tr[key];
  });
  $('lang-toggle').textContent = currentLang === 'de' ? 'EN' : 'DE';
  $('lang-toggle').setAttribute('aria-label', currentLang === 'de' ? 'Switch to English' : 'Auf Deutsch umschalten');
  $('shell-input').placeholder = tr.shellPlaceholder;
  $('help-input').placeholder = tr.helpPlaceholder(CONFIG.minecraftServers[0]?.name || 'Minecraft');
  for (const [id, key] of [['help-close', 'helpClose'], ['help-restart', 'helpRestart']]) {
    $(id).setAttribute('aria-label', tr[key]);
    $(id).title = tr[key];
  }
  // Neu zeichnen aus dem gespeicherten Zustand, ohne erneut alles abzufragen
  langListeners.forEach(fn => fn());
}

export function setLang(lang) {
  currentLang = lang;
  store.set('lang', currentLang);
  applyTranslations();
}

export function initLangToggle() {
  $('lang-toggle').addEventListener('click', () => setLang(getLang() === 'de' ? 'en' : 'de'));
}
