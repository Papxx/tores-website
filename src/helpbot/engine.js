import CONFIG from '../config.js';
import { pickOne } from '../util.js';
import { minecraftServers, ghState } from '../state.js';
import { ownRepos } from '../modules/github.js';
import { norm, flat, tokenize, tokenHit, aliasHit } from './nlp.js';
import { HELP_INTENTS, CHIP, TOPICS, LISTS, intentById, nameOf, chips, say, acts, reply, socialActs } from './intents.js';

// =================================================================
// HILFE-BOT, LOGIK — ehrlich gesagt keine echte KI:
// Stichwörter, Tippfehler-Toleranz, Gesprächskontext und die Live-Daten der Seite. Kein DOM.
// =================================================================

// --- Gesprächsgedächtnis: letztes Thema, letzter Eintrag, Fehlversuche, erzählte Witze ---
const freshMemory = () => ({ last: null, ent: null, strikes: 0, jokes: [] });
export let mem = freshMemory();
// Ohne Argument: alles vergessen
export const setMemory = (saved) => { mem = { ...freshMemory(), ...saved }; };

// --- Namen aus den Live-Daten erkennen (Server, Maschinen, Services, Repos) ---
const GENERIC = new Set(['server', 'minecraft', 'mc', 'mod', 'addon', 'for', 'the', 'client', 'plugin', 'fabric', 'forge', 'tools', 'tool', 'app']);
const nameParts = (name, min) => tokenize(name).filter((w) => w.length >= min && !GENERIC.has(w));

function findEntities(tokens, qflat) {
  const named = (aliases) => aliases.some((a) => aliasHit(tokens, qflat, a));
  const inList = (type, aliases) => LISTS[type].flatMap((x, index) => (named(aliases(x)) ? [{ type, index }] : []));
  return [
    ...inList('server', (s) => {
      const host = String(s.host ?? '').split('.')[0];
      return [s.name, String(s.name).replace(/([a-z])([A-Z])/g, '$1 $2'), ...(GENERIC.has(norm(host)) ? [] : [host]), ...nameParts(s.name, 3)];
    }),
    ...inList('hw', (h) => [h.title, ...(h.aliases || [])]),
    ...inList('service', (s) => [s.name, ...nameParts(s.name, 4)]),
    ...(ghState.status === 'ok' ? ownRepos(ghState.repos) : [])
      .filter((r) => named([r.name, ...nameParts(r.name, 5)])).map((r) => ({ type: 'repo', name: r.name })),
  ];
}

const context = (question) => {
  const tokens = tokenize(question), qflat = flat(question);
  return { tokens, qflat, ents: findEntities(tokens, qflat), mem };
};

// Themen, die zu einem Entity-Typ passen. Das erste gilt, wenn nur ein Name genannt wird ("und survival?")
const DOMAIN = { server: ['mc', 'status', 'players', 'join', 'version'], hw: ['hw'], service: ['services', 'status'], repo: ['repos'] };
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
  for (const p of intent.phrases || []) if (c.qflat.includes(`${flat(p).trim()} `)) score += 4;
  if (c.ents.some((e) => intent.boost?.includes(e.type))) score += 2;
  return score;
}

// Die Serverliste ändert sich im Betrieb, der gemerkte Index kann also veralten: Server per Name neu suchen
function refreshEnt() {
  if (mem.ent?.type !== 'server') return;
  const index = minecraftServers.findIndex((s) => s.name === mem.ent.name);
  mem.ent = index < 0 ? null : { ...mem.ent, index };
}

export function understand(question) {
  refreshEnt();
  const c = context(question);
  const scored = HELP_INTENTS.map((intent) => ({ intent, score: scoreIntent(intent, c) })).sort((a, b) => b.score - a.score);
  const best = scored[0];
  const says = (words) => c.tokens.some((tk) => words.includes(tk));

  // Nachfragen: "und der andere?"
  if (!c.ents.length && says(OTHER_WORDS)) {
    const type = mem.ent?.type ?? Object.keys(DOMAIN).find((k) => DOMAIN[k].includes(mem.last));
    const list = LISTS[type] || [];
    if (mem.ent && list.length > 1) {
      c.ents = [{ type, index: (mem.ent.index + 1) % list.length }];
      return run(intentById(mem.last), c);
    }
    if (!mem.ent && list.length) return reply([say('Welchen meinst du?', 'Which one do you mean?')], list.map(nameOf));
  }
  // Nur ein Name genannt ("und der pc?", "survival?"): beim Thema bleiben, wenn es passt
  if (c.ents.length && best.score < 3) {
    const fitting = DOMAIN[c.ents[0].type];
    return run(intentById(fitting.includes(mem.last) ? mem.last : fitting[0]), c);
  }
  // Nachfragen: "mehr dazu" / "details"
  if (mem.last && c.tokens.length <= 4 && says(MORE_WORDS) && best.score < 4) {
    if (mem.ent && !c.ents.length) c.ents = [mem.ent];
    return run(intentById(mem.last), c);
  }
  return best.score >= 2 ? run(best.intent, c) : fallback(scored);
}

export function run(intent, c) {
  const res = intent.answer(c);
  const named = c.ents[0];
  const ent = res.ent || (DOMAIN[named?.type]?.includes(intent.id) ? named : null);
  mem.last = intent.id;
  mem.ent = ent?.type === 'server' ? { ...ent, name: minecraftServers[ent.index]?.name } : ent;
  mem.strikes = 0;
  return res;
}

export const greeting = () => run(intentById('greet'), context(''));

// Gestufte Antwort, wenn nichts passt: nicht beim Nutzer die Schuld suchen, Alternativen zeigen, nach 3x an den Menschen verweisen
export function fallback(scored) {
  mem.strikes++;
  if (mem.strikes >= 3) {
    mem.strikes = 0;
    const contact = acts(socialActs());
    return reply([
      say('Da komme ich nicht weiter, sorry. Ich kann nur, was mir beigebracht wurde.', 'I\'m stuck on that one, sorry. I only know what I was taught.'),
      contact && say(`Frag ${CONFIG.name} am besten direkt:`, `Best ask ${CONFIG.name} directly:`),
      contact,
    ], TOPICS().slice(0, 3));
  }
  const intro = say(...pickOne(mem.strikes === 1
    ? [['Hm, darauf habe ich keine Antwort.', 'Hmm, I don\'t have an answer for that.'], ['Das kann ich leider nicht beantworten.', 'Sorry, I can\'t answer that one.']]
    : [['Auch dazu weiß ich nichts, ich bin eher der Server-Typ.', 'No luck there either, I\'m more of a server guy.'], ['Das ist mir zu hoch. Bei diesen Themen kenne ich mich aus:', 'That\'s beyond me. These are the topics I know:']]));
  // Knapp daneben? Dann das nächstliegende Thema anbieten
  const near = scored.find((s) => s.score > 0 && s.intent.words)?.intent.id;
  if (!CHIP[near]) return reply([intro, say('Frag mich zu Minecraft, Technik, Projekten oder Kontakt, oder tipp unten auf ein Thema.', 'Ask me about Minecraft, hardware, projects or contact, or tap a topic below.')], TOPICS());
  const [hint] = chips(near);
  return reply([intro, say(`Meinst du vielleicht: „${hint}“?`, `Did you mean: "${hint}"?`)], [hint, ...TOPICS().filter((x) => x !== hint).slice(0, 3)]);
}
