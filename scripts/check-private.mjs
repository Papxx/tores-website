// Sucht persönliche Daten in allem, was Git veröffentlichen würde.
//   npm run check:private                 Dateien im Arbeitsordner
//   npm run check:private -- --history    zusätzlich alle Commits
// Fundstellen werden maskiert, weil die Ausgabe in öffentlichen CI-Logs landen kann.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const MIN_LENGTH = 4;
const MIN_SPEC_LENGTH = 8;
const GENERIC_TITLES = new Set(['pc', 'server', 'laptop', 'nas', 'proxmox', 'homelab', 'zuhause', 'daheim', 'home', 'cloud', 'rechenzentrum', 'data centre', 'data center']);
const SKIP_FILES = /(^|\/)package-lock\.json$/;

// Bekannte Plattformen verraten nichts über den Besitzer
const PUBLIC_HOSTS = ['github.com', 'githubusercontent.com', 'gitlab.com', 'youtube.com', 'youtu.be', 'twitch.tv', 'discord.com',
  'discord.gg', 'steamcommunity.com', 'spotify.com', 'instagram.com', 'x.com', 'twitter.com', 'reddit.com', 'tiktok.com',
  'linkedin.com', 'bsky.app', 'namemc.com', 'minotar.net', 'mc-heads.net', 'mcsrvstat.us', 'jsdelivr.net'];

// ---------- Allgemeine Regeln ----------
const ALLOWED_MAIL = /^(noreply@.*|git@.*|.*@(.*\.)?example\.(com|org|net)|.*@users\.noreply\.github\.com)$/i;
const ASSET_NAME = /\.(png|jpe?g|gif|svg|webp|ico|css|m?js)$/i; // icon@2x.png ist keine Adresse
// Loopback, Netzmasken, Doku-Bereiche und öffentliche DNS-Server
const ALLOWED_IP = /^(127\.|0\.0\.0\.0$|255\.|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.|1\.1\.1\.1$|1\.0\.0\.1$|8\.8\.8\.8$|8\.8\.4\.4$|9\.9\.9\.9$)/;
const OCTET = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';

const RULES = [
  { kind: 'E-Mail-Adresse', re: /(?<![\w.%+-])[\w.%+-]{1,64}@(?:[a-z\d-]+\.)+[a-z]{2,}(?![a-z\d-])/gi,
    allow: (m) => ALLOWED_MAIL.test(m) || ASSET_NAME.test(m) },
  { kind: 'IP-Adresse', re: new RegExp(`(?<![\\w.])(?:${OCTET}\\.){3}${OCTET}(?!\\.?\\w)`, 'g'), allow: (m) => ALLOWED_IP.test(m) },
  { kind: 'UUID', re: /(?<![\w-])[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}(?![\w-])/gi, allow: (m) => /^[0-]+$/.test(m) },
  { kind: 'Privater Schlüssel', re: /-----BEGIN [A-Z ]*PRIVATE KEY/g },
  { kind: 'Zugangstoken', re: /(?<![a-z\d])(?:gh[opsur]_[a-z\d]{30,}|github_pat_\w{20,}|glpat-[\w-]{20,}|xox[abprs]-[\w-]{10,}|(?:AKIA|ASIA)[A-Z\d]{16}(?![a-z\d]))/gi },
];

// ---------- Persönliche Begriffe ----------
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Nur ganze Wörter: "anna" soll in "Savannah" nicht anschlagen
const wordRegExp = (values) => new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${[...values].sort((a, b) => b.length - a.length).map(escapeRegExp).join('|')})(?![\\p{L}\\p{N}])`, 'giu');

function* strings(value) {
  if (typeof value === 'string') yield value;
  else if (value && typeof value === 'object') for (const v of Object.values(value)) yield* strings(v);
}

const isPublicHost = (host) => PUBLIC_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));

function skinVariants(skin) {
  const hex = String(skin ?? '').replaceAll('-', '');
  if (!/^[\da-f]{32}$/i.test(hex)) return [skin];
  return [hex, hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')];
}

/** Leitet aus der privaten Config ab, wonach gesucht wird: [{ kind, value }] */
function termsFromConfig(config) {
  const list = [];
  const add = (kind, ...values) => values.forEach((value) => list.push({ kind, value }));

  add('Name', config.name, ...String(config.name ?? '').split(/\s+/));
  add('Benutzer', config.user);
  add('Host', config.host);
  add('Domain', config.domain);
  add('Marke', config.brand);
  add('Skin', ...skinVariants(config.skin));
  add('GitHub-Nutzer', config.github?.user);
  for (const s of config.minecraftServers ?? []) {
    add('Minecraft-Adresse', s.host);
    add('Minecraft-Server', s.name);
  }
  for (const s of config.socials ?? []) add('Social-Media-Name', String(s.handle ?? '').replace(/^@/, ''));
  for (const text of strings(config)) {
    for (const [, host] of text.matchAll(/https?:\/\/(?:[^\s/@]*@)?([^\s/"'<>?#:]+)/gi)) {
      if (!isPublicHost(host.toLowerCase())) add('Adresse aus einer URL', host);
    }
  }
  // Standorte: der Name eines Hosters verrät, wo die Server stehen
  for (const p of config.places ?? []) {
    for (const name of strings(p.name)) if (!GENERIC_TITLES.has(name.trim().toLowerCase())) add('Standort', name);
    for (const text of strings(p.desc)) if (text.trim().length >= MIN_SPEC_LENGTH) add('Standort', text);
  }
  for (const h of config.hardware ?? []) {
    for (const name of [h.title, h.name]) if (!GENERIC_TITLES.has(String(name ?? '').trim().toLowerCase())) add('Gerätename', name);
    for (const spec of h.specs ?? []) if (String(spec.value ?? '').trim().length >= MIN_SPEC_LENGTH) add('Hardware', spec.value);
  }
  return list;
}

/**
 * Suchbegriffe aus Config und private-terms.txt.
 * skipped: Begriffe, die auch in der Vorlage stehen und deshalb nicht geprüft werden können.
 * Zeilen aus private-terms.txt gelten immer, auch wenn sie kurz sind oder in der Vorlage stehen.
 */
export function collectTerms(config, exampleText = '', extraText = '') {
  const terms = new Map(), skipped = new Map();
  for (const line of extraText.split(/\r?\n/)) {
    const value = line.trim();
    if (value && !value.startsWith('#')) terms.set(value.toLowerCase(), { kind: 'Eigener Begriff', value });
  }
  for (const { kind, value: raw } of termsFromConfig(config ?? {})) {
    const value = String(raw ?? '').trim(), key = value.toLowerCase();
    if (value.length < MIN_LENGTH || terms.has(key)) continue;
    const target = wordRegExp([value]).test(exampleText) ? skipped : terms;
    if (!target.has(key)) target.set(key, { kind, value });
  }
  return { terms: [...terms.values()], skipped: [...skipped.values()] };
}

/** Führt config.local.js aus und gibt window.SITE_CONFIG zurück. */
export function loadConfig(source) {
  const window = {};
  vm.runInNewContext(source, { window }, { timeout: 1000 });
  if (!window.SITE_CONFIG) throw new Error('window.SITE_CONFIG fehlt');
  return window.SITE_CONFIG;
}

// ---------- Suche ----------
export const mask = (value) => `${[...value].slice(0, 2).join('')}***`;

/** Baut die Suchfunktion einmal, damit der Begriffs-Ausdruck nicht pro Datei neu entsteht. */
export function createScanner(terms = []) {
  const kinds = new Map(terms.map((t) => [t.value.toLowerCase(), t.kind]));
  const termRe = terms.length ? wordRegExp(terms.map((t) => t.value)) : null;

  return (text) => text.split('\n').flatMap((line, i) => {
    const found = [];
    for (const { kind, re, allow } of RULES) {
      for (const [m] of line.matchAll(re)) if (!allow?.(m)) found.push({ line: i + 1, kind, masked: mask(m) });
    }
    if (termRe) {
      for (const [m] of line.matchAll(termRe)) found.push({ line: i + 1, kind: kinds.get(m.toLowerCase()) ?? 'Begriff', masked: mask(m) });
    }
    return found;
  });
}

/** Alle Treffer eines Textes: [{ line, kind, masked }] */
export const scanText = (text, terms = []) => createScanner(terms)(text);

/** Zerlegt "git log -p" in hinzugefügte Zeilen: [{ file, line, text }] */
export function addedLines(patch) {
  const result = [];
  let file = '', line = 0, inHunk = false;
  for (const row of patch.split('\n')) {
    const hunk = /^@@+ .*\+(\d+)(?:,\d+)? @@+/.exec(row);
    if (row.startsWith('diff --')) inHunk = false;
    else if (hunk) { inHunk = true; line = Number(hunk[1]); }
    else if (!inHunk && row.startsWith('+++ ')) file = row.slice(4).replace(/^"?b\//, '').replace(/["\t]+$/, '');
    else if (inHunk && row.startsWith('+')) result.push({ file, line: line++, text: row.slice(1) });
    else if (inHunk && row.startsWith(' ')) line++;
  }
  return result;
}

// ---------- Kommandozeile ----------
const root = fileURLToPath(new URL('..', import.meta.url));
const git = (...args) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], { cwd: root, encoding: 'utf8', maxBuffer: Infinity });
const readIfExists = (name) => (existsSync(join(root, name)) ? readFileSync(join(root, name), 'utf8') : '');

// Gleiche Treffer an derselben Stelle zusammenfassen
function createReport() {
  const counts = new Map();
  return {
    add(where, { kind, masked }) {
      const key = `${where}  ${kind} (${masked})`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    },
    lines: () => [...counts].map(([key, n]) => (n > 1 ? `${key} x${n}` : key)),
  };
}

function checkFiles(scan, report) {
  const files = new Set(git('ls-files', '-co', '--exclude-standard', '-z').split('\0').filter(Boolean));
  for (const file of files) {
    const path = join(root, file);
    if (!existsSync(path) || !statSync(path).isFile()) continue;
    scan(file).forEach((f) => report.add(`${file} (Dateiname)`, f));
    if (SKIP_FILES.test(file)) continue;
    const data = readFileSync(path);
    if (data.subarray(0, 8000).includes(0)) continue; // Binärdatei, gleiche Regel wie Git
    scan(data.toString('utf8')).forEach((f) => report.add(`${file}:${f.line}`, f));
  }
}

function checkHistory(scan, report) {
  // NUL trennt die Felder: Hash, Autor-Mail, Committer-Mail, Nachricht, Patch
  const fields = git('log', '--exclude=refs/stash', '--all', '-p', '--cc', '--unified=0', '--no-color', '--no-ext-diff', '--no-textconv',
    '--src-prefix=a/', '--dst-prefix=b/', '--format=%x00%h%x00%ae%x00%ce%x00%B%x00').split('\0').slice(1);
  const scanMail = createScanner(); // Mail-Adressen nur gegen die allgemeinen Regeln prüfen
  for (let i = 0; i + 4 < fields.length; i += 5) {
    const [hash, author, committer, message, patch] = fields.slice(i, i + 5);
    for (const mail of new Set([author, committer])) scanMail(mail).forEach((f) => report.add(`${hash} Autor/Committer`, f));
    scan(message).forEach((f) => report.add(`${hash} Commit-Nachricht`, f));
    const added = addedLines(patch);
    for (const file of new Set(added.map((a) => a.file))) scan(file).forEach((f) => report.add(`${hash} ${file} (Dateiname)`, f));
    for (const { file, text } of added) if (!SKIP_FILES.test(file)) scan(text).forEach((f) => report.add(`${hash} ${file}`, f));
  }
}

function main() {
  const source = readIfExists('config.local.js');
  let config = null;
  if (source) {
    try { config = loadConfig(source); } catch (e) {
      console.error(`config.local.js lässt sich nicht auswerten: ${e.message}`);
      return 2;
    }
  }
  const { terms, skipped } = collectTerms(config, readIfExists('config.example.js'), readIfExists('private-terms.txt'));

  if (config) console.log(`Geprüft werden allgemeine Regeln und ${terms.length} persönliche Begriffe.`);
  else console.log(`config.local.js fehlt: Es laufen nur die allgemeinen Regeln${terms.length ? ' und die Begriffe aus private-terms.txt' : ''}.`);
  if (skipped.length) {
    console.log(`Nicht prüfbar, weil auch in config.example.js: ${skipped.map((s) => `${s.kind} (${mask(s.value)})`).join(', ')}`);
  }

  const scan = createScanner(terms);
  const report = createReport();
  checkFiles(scan, report);
  if (process.argv.includes('--history')) checkHistory(scan, report);

  const lines = report.lines();
  lines.forEach((l) => console.log(l));
  console.log(lines.length ? `\n${lines.length} Fundstellen, bitte vor dem Push entfernen.` : 'Keine persönlichen Daten gefunden.');
  return lines.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main();
