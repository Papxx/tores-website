// #################################################################
//  KONFIGURATION (Vorlage mit Beispieldaten)
//
//  Deine echten Daten gehören NICHT in diese Datei, denn sie liegt im Repo:
//    lokal:   nach config.local.js kopieren und dort anpassen (steht in .gitignore)
//    Server:  als config.js neben die docker-compose.yml legen
//
//  Einträge hinzufügen: Zeile kopieren, Werte anpassen, Komma nicht vergessen.
//  Einträge entfernen: ganze Zeile löschen. Fehlende Felder gelten als leer.
//  Texte gibt es immer auf Deutsch (de) und Englisch (en).
// #################################################################
window.SITE_CONFIG = {

  // --- Wer du bist ---
  name: "Max",             // Anzeigename in Texten und im Hilfe-Bot
  user: "max",             // Prompt: user@host, außerdem "man <user>" und /home/<user>
  host: "homelab",         // Prompt: user@host
  domain: "example.com",   // Fußzeile und Browser-Tab
  brand: "homelab",        // Name in der Boot-Sequenz ("HOMELAB BIOS")

  tagline: { de: "Bastelt gern an Servern.", en: "Likes to tinker with servers." },
  about: {
    de: "Hi, ich bin Max. Das hier ist ein Beispieltext: Trag deinen eigenen in der config.js ein.",
    en: "Hi, I'm Max. This is sample text: put your own into config.js.",
  },

  // ASCII-Banner, eine Zeile pro Eintrag: steht oben auf dem Papier der Shell. Leer lassen = kein Banner.
  // Generator: "ANSI Shadow" auf patorjk.com/software/taag
  banner: [
    "███╗   ███╗ █████╗ ██╗  ██╗",
    "████╗ ████║██╔══██╗╚██╗██╔╝",
    "██╔████╔██║███████║ ╚███╔╝ ",
    "██║╚██╔╝██║██╔══██║ ██╔██╗ ",
    "██║ ╚═╝ ██║██║  ██║██╔╝ ██╗",
    "╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝",
  ],

  // Minecraft-Skin: Spielername ODER UUID (mit oder ohne Bindestriche)
  skin: "MHF_Steve",

  // --- Standorte ---
  // Wo deine Sachen laufen. Jeder Standort bekommt in der Übersicht eine eigene Leitung in eigener Farbe.
  // name und desc dürfen { de, en } oder ein einfacher Text sein. Ohne places gibt es einen Standort mit dem Namen des Hosts.
  // Services und Geräte nennen ihren Standort mit place: "id", ohne Angabe gilt der erste.
  places: [
    { id: "cloud", name: { de: "Rechenzentrum", en: "Data centre" }, desc: { de: "gemieteter Server", en: "rented server" } },
    { id: "home", name: { de: "Zuhause", en: "Home" }, desc: { de: "Heimnetz", en: "home network" } },
  ],
  minecraftPlace: "cloud", // Standort der Minecraft-Server

  // --- Live-Daten ---
  // URL des AMP-Proxys: liefert die gerade laufenden Minecraft-Server samt CPU/RAM.
  // Leer = aus. Ist der Proxy nicht erreichbar, gilt die Liste darunter.
  ampProxyUrl: "",

  // Minecraft-Server (Fallback ohne AMP-Proxy): name = Anzeigename, host = Adresse, port = Port
  minecraftServers: [
    { name: "Survival", host: "mc.example.com", port: 25565 },
  ],
  // Optional: Icons für Server, die gerade aus sind (laufende schicken ihr eigenes). "host:port": Bild als Data-URL, erzeugen mit
  //   echo "data:image/png;base64,$(base64 -w0 server-icon.png)"
  minecraftIcons: {},

  // Spotify-Proxy für "Now Playing". Leer = aus.
  spotifyProxyUrl: "",

  // GitHub-Projekte: werden automatisch von GitHub geladen
  //   max: wie viele Repos angezeigt werden
  //   pin: diese Repos immer zuerst zeigen (Repo-Namen)
  //   hide: diese Repos nie zeigen (Repo-Namen)
  //   showForks: geforkte Repos mit anzeigen
  //   rotateMinutes: alle X Minuten die nächsten Repos zeigen (0 = aus, gepinnte bleiben immer stehen)
  github: {
    user: "octocat",
    max: 6,
    rotateMinutes: 5,
    pin: [],
    hide: [],
    showForks: false,
  },

  // Services mit Online-Check
  services: [
    { name: "Beispiel", descDe: "Beispieldienst", descEn: "Sample service", url: "https://example.com", place: "cloud" },
  ],

  // Socials: url optional (Button "öffnen"), copy optional (was kopiert wird, sonst der handle)
  socials: [
    { platform: "Github", handle: "@octocat", url: "https://github.com/octocat", copy: "https://github.com/octocat" },
  ],

  // --- Hardware ---
  // title = Kurzname (Shell, Hilfe-Bot), name = Überschrift auf der Seite (sonst title), specs = Zeilen
  // place = Standort. Heißt ein Gerät wie sein Standort, ist es in der Übersicht der Standort selbst.
  // kind = Zeichnung: "server", "mini" (kleiner PC) oder "tower" (ohne Angabe wird nach dem OS geraten)
  // desc (optional) = Satz unter der Überschrift, sonst gilt intro
  // Besondere specs: "Storage" wird an "/" getrennt, "Guests" an "," ("Docker (VM), Pi-hole (LXC)")
  // aliases / intro sind optional: Stichwörter und Einleitungssatz für den Hilfe-Bot
  hardware: [
    { title: "pc", name: "PC", place: "home", kind: "tower",
      aliases: ["rechner", "computer", "gaming", "desktop"],
      intro: { de: "Der Rechner für alles.", en: "The machine for everything." },
      specs: [
        { label: "CPU", value: "8 Kerne" },
        { label: "RAM", value: "32GB" },
        { label: "OS",  value: "Linux" },
      ] },
    { title: "server", name: "Heimserver", place: "home", kind: "mini",
      aliases: ["homelab", "zuhause", "heimserver", "home"],
      intro: { de: "Der kleine Server zuhause.", en: "The small server at home." },
      specs: [
        { label: "CPU", value: "4 Kerne" },
        { label: "RAM", value: "16GB" },
        { label: "OS",  value: "Debian" },
      ] },
  ],

  // --- Terminal ---
  // Dateien für ls / cd / cat / tree. Eine Datei ist ein Objekt mit de und en, alles andere ist ein Ordner.
  files: {
    docs: {
      "log.txt": {
        de: "commit 0000001  (HEAD -> main)\n    Hier steht deine Zeitleiste.",
        en: "commit 0000001  (HEAD -> main)\n    Your timeline goes here.",
      },
    },
    "funfacts.txt": {
      de: "- Fun Fact 1\n- Fun Fact 2",
      en: "- fun fact 1\n- fun fact 2",
    },
  },

  // Skills für htop: level von 0 bis 100
  skills: [
    { name: "linux",  level: 70 },
    { name: "docker", level: 60 },
  ],

  // Man-Page (Befehl man <user>)
  man: {
    de: "NAME\n    max - bastelt an Servern\n\nSYNOPSIS\n    max [--hilfe]",
    en: "NAME\n    max - tinkers with servers\n\nSYNOPSIS\n    max [--help]",
  },

  // --- Hilfe-Bot ---
  bot: {
    // Antwort auf "Wer ist ...?", ein Eintrag pro Sprechblase
    about: {
      de: ["Max bastelt gern an Servern."],
      en: ["Max likes to tinker with servers."],
    },
    // Zusätzliche Stichwörter für diese Antwort
    aboutWords: ["hobby", "hobbys"],
    // Antwort auf Fragen nach Job, Praktikum oder Lebenslauf
    job: { de: "Beruflich macht Max etwas mit Servern.", en: "Max works with servers." },
  },
};
