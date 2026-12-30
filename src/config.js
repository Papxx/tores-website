// =================================================================
// CONFIG — die Inhalte kommen aus /config.js (window.SITE_CONFIG), nicht aus dem Repo.
// Vorlage: config.example.js. Hier stehen nur Standardwerte für fehlende Felder.
// =================================================================
const DEFAULTS = {
  name: 'Admin', user: 'user', host: 'homelab', domain: '', brand: '',
  tagline: { de: '', en: '' }, about: { de: '', en: '' }, banner: [],
  skin: '', ampProxyUrl: '', spotifyProxyUrl: '',
  minecraftServers: [], minecraftIcons: {}, minecraftPlace: '', places: [], services: [], socials: [], hardware: [], skills: [],
  github: {}, files: {}, man: { de: '', en: '' }, bot: {},
};

const site = globalThis.SITE_CONFIG;
if (!site) console.warn('config.js fehlt oder hat einen Syntaxfehler, es gelten leere Standardwerte.');

const CONFIG = { ...DEFAULTS, ...site };
CONFIG.domain ||= globalThis.location?.hostname || '';
CONFIG.brand ||= CONFIG.host;
CONFIG.prompt = `${CONFIG.user}@${CONFIG.host}`;

export default CONFIG;
