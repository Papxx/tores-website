// #################################################################
//  KONFIGURATION — nur hier musst du etwas ändern
//  Einträge hinzufügen: Zeile kopieren, Werte anpassen, Komma nicht vergessen.
//  Einträge entfernen: ganze Zeile löschen.
// #################################################################
const CONFIG = {

  // Dein Minecraft-Skin: Spielername ODER UUID (mit oder ohne Bindestriche)
  skin: "MHF_Steve",

  // URL des AMP-Proxys: liefert die gerade laufenden Minecraft-Server samt CPU/RAM.
  // Leerer String = aus. Ist der Proxy nicht erreichbar, gilt die Liste darunter (minecraftServers).
  ampProxyUrl: "https://example.com/servers",

  // Minecraft-Server (Fallback, wenn der AMP-Proxy nicht erreichbar ist):
  // name = Anzeigename, host = Adresse, port = Port
  minecraftServers: [
    { name: "Survival", host: "mc.example.com", port: 25565 },
    { name: "Creative", host: "mc.example.org", port: 25565 },
  ],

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
    { name: "Beispiel 1", descDe: "Beispieldienst", descEn: "Sample service", url: "https://example.com" },
    { name: "Beispiel 2", descDe: "Beispieldienst", descEn: "Sample service", url: "https://example.org" },
  ],

  // Socials — url: optional (Button "öffnen"), copy: optional (was kopiert wird, sonst der handle)
  socials: [
    { platform: "Discord", handle: "max" },
    { platform: "Github",  handle: "@octocat", url: "https://github.com/octocat", copy: "https://github.com/octocat" },
  ],

  // Hardware-Blöcke: title = Überschrift (wird zu max@title), specs = Zeilen
  hardware: [
    { title: "pc", specs: [
      { label: "CPU",   value: "4 Kerne" },
      { label: "GPU",   value: "Grafikkarte" },
      { label: "RAM",   value: "16GB" },
      { label: "Board", value: "Mainboard" },
      { label: "OS",    value: "Linux" },
    ]},
    { title: "cloud", specs: [
      { label: "CPU",     value: "4 Kerne" },
      { label: "GPU",     value: "Grafikkarte" },
      { label: "RAM",     value: "16GB" },
      { label: "Storage", value: "1TB" },
      { label: "OS",      value: "Linux" },
    ]},
    { title: "zuhause", specs: [
      { label: "Host",    value: "Mini-PC" },
      { label: "CPU",     value: "4 Kerne" },
      { label: "RAM",     value: "16GB" },
      { label: "Storage", value: "1TB" },
      { label: "OS",      value: "Linux" },
      { label: "Guests",  value: "Docker" },
    ]},
  ],

  // Dateien für das Terminal (Befehle ls / cd / cat / tree).
  // Eine Datei ist ein Objekt mit Text auf Deutsch (de) und Englisch (en).
  // Alles andere ist ein Ordner: ein Objekt, das Namen auf Dateien oder weitere Ordner abbildet.
  // Neue Datei: Zeile kopieren, Namen und Texte anpassen. Neuer Ordner: { "name": { ... } }.
  // Texte mit "TODO:" sind Platzhalter, die du noch ersetzen solltest.
  files: {
    unterlagen: {
      "log.txt": {
        de: [
          "TODO: Zeitleiste, im Stil von git log",
          "",
          "commit 0000001  (HEAD -> main)",
          "Date:   TODO: JJJJ-MM-TT",
          "    TODO: Ende",
          "",
          "commit 0000002",
          "Date:   TODO: JJJJ-MM-TT",
          "    TODO: Mitte",
          "",
          "commit 0000003",
          "Date:   TODO: JJJJ-MM-TT",
          "    TODO: Start",
        ].join("\n"),
        en: [
          "TODO: timeline, git log style",
          "",
          "commit 0000001  (HEAD -> main)",
          "Date:   TODO: YYYY-MM-DD",
          "    TODO: end",
          "",
          "commit 0000002",
          "Date:   TODO: YYYY-MM-DD",
          "    TODO: middle",
          "",
          "commit 0000003",
          "Date:   TODO: YYYY-MM-DD",
          "    TODO: start",
        ].join("\n"),
      },
    },
    "funfacts.txt": {
      de: "TODO: Ein paar lustige Fakten über dich.\n- TODO: Fun Fact 1\n- TODO: Fun Fact 2",
      en: "TODO: A few fun facts about you.\n- TODO: fun fact 1\n- TODO: fun fact 2",
    },
  },

  // Skills für den Skill-Befehl: level von 0 bis 100.
  // TODO: Diese drei Einträge sind Platzhalter, durch deine echten Skills und Level ersetzen.
  skills: [
    { name: "linux",  level: 72 },
    { name: "docker", level: 60 },
    { name: "ahnung", level: 12 },
  ],

  // Man-Page (Befehl man): Text auf Deutsch und Englisch.
  man: {
    de: [
      "NAME",
      "    max - TODO: kurze Beschreibung",
      "",
      "SYNOPSIS",
      "    max [--hilfe] [TODO: Optionen]",
      "",
      "DESCRIPTION",
      "    TODO: Was macht diese Person, woran bastelt sie gerade?",
      "",
      "BUGS",
      "    TODO: Bekannte Macken (z. B. zu viele Projekte gleichzeitig).",
    ].join("\n"),
    en: [
      "NAME",
      "    max - TODO: short description",
      "",
      "SYNOPSIS",
      "    max [--help] [TODO: options]",
      "",
      "DESCRIPTION",
      "    TODO: What does this person do, what are they working on?",
      "",
      "BUGS",
      "    TODO: Known quirks (e.g. too many projects at once).",
    ].join("\n"),
  },

  // Spotify-Proxy für "Now Playing"
  spotifyProxyUrl: "https://example.com/now-playing",
};
export default CONFIG;
// #################################################################
//  Ab hier nichts mehr ändern nötig
// #################################################################
