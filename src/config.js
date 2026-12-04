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

  // Spotify-Proxy für "Now Playing"
  spotifyProxyUrl: "https://example.com/now-playing",
};
export default CONFIG;
// #################################################################
//  Ab hier nichts mehr ändern nötig
// #################################################################
