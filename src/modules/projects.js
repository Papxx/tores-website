import { $, esc, safeUrl } from '../util.js';
import { t, relTime, timeTag, timeStr } from '../i18n.js';
import { ghState } from '../state.js';
import { GH, HISTORY_DAYS, lower, ownRepos, refreshGithub } from './github.js';
import { onLayout, relayout } from './wall.js';

// =================================================================
// PROJEKTE — pro Repo eine Zeitlinie mit den Commits der letzten 30 Tage, daneben das Buch mit den letzten
// Commits. Gleiche Nummer = gleicher Commit. Die Daten holt github.js.
// =================================================================
const LANG_COLORS = {
  Java: '#b07219', JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572a5', GLSL: '#5686a5',
  HTML: '#e34c26', CSS: '#663399', Shell: '#89e051', Kotlin: '#a97bff', 'C#': '#178600', 'C++': '#f34b7d',
  C: '#555555', Go: '#00add8', Rust: '#dea584', Lua: '#000080', Dockerfile: '#384d54', PowerShell: '#012456',
};
export const langColor = (l) => LANG_COLORS[l] || 'var(--glass)';

const PIN = (GH.pin ?? []).map(lower);
const MAX = GH.max || 6;
const FOREIGN_MAX = 2; // so viele fremde Repos bekommen eine eigene Zeitlinie
const ROTATE_MS = Math.max(0, Number(GH.rotateMinutes) || 0) * 60000;

// --- Auswahl der Repos ---
const pinRank = (repo) => PIN.indexOf(lower(repo.name));

// Gepinnte Repos stehen fest vorne, die restlichen Plätze rotieren durch alle anderen Repos.
// Die Runde hängt nur an der Uhrzeit, deshalb sehen alle Besucher gleichzeitig dieselben Repos.
export function pickRepos(all) {
  const own = ownRepos(all);
  const pinned = own.filter((r) => pinRank(r) >= 0).sort((a, b) => pinRank(a) - pinRank(b)).slice(0, MAX);
  const rest = own.filter((r) => pinRank(r) < 0).sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));
  const slots = MAX - pinned.length;
  if (!ROTATE_MS || rest.length <= slots) return [...pinned, ...rest.slice(0, slots)];
  const offset = Math.floor(Date.now() / ROTATE_MS) * slots;
  return [...pinned, ...Array.from({ length: slots }, (_, i) => rest[(offset + i) % rest.length])];
}

// Zum nächsten Wechsel neu zeichnen (läuft im Takt der Uhr, nicht ab Seitenaufruf)
export function scheduleRotation() {
  if (!ROTATE_MS || !GH.user) return;
  setTimeout(() => {
    if (ghState.status === 'ok') renderProjects();
    scheduleRotation();
  }, ROTATE_MS - (Date.now() % ROTATE_MS) + 50);
}

// Sprachen über alle eigenen Repos: [[Sprache, Anzahl Repos], ...], häufigste zuerst
export function repoLangs(repos) {
  const counts = {};
  for (const { language } of ownRepos(repos)) if (language) counts[language] = (counts[language] ?? 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

export const cloneCmd = (repo) => `git clone ${safeUrl(repo.clone_url) || `${safeUrl(repo.html_url)}.git`}`;

// Die letzten Commits, fertig zum Anzeigen: eigene Repos ohne Besitzer davor, neue Repos mit Text
export const recentLog = () => ghState.log.map((l) => {
  const [owner, name] = l.repo.split('/');
  return { ...l, sha: l.sha.slice(0, 7), repo: lower(owner) === lower(GH.user) ? name : l.repo, msg: l.created ? t().gitCreate : l.msg };
});

// Fremde Repos mit eigenen Commits, zuletzt bearbeitete zuerst. So hat jede Nummer im Buch auch ihre Marke.
export function foreignRepos() {
  const latest = new Map();
  for (const { repo, at } of ghState.history) if (lower(repo.split('/')[0]) !== lower(GH.user) && !latest.has(repo)) latest.set(repo, at);
  return [...latest].slice(0, FOREIGN_MAX).map(([full, at]) => (
    { full, name: full, html_url: `https://github.com/${full}`, pushed_at: at, description: t().projForeign }));
}

// Neu laden und nur dann neu zeichnen, wenn sich etwas geändert hat
let drawn = '';
export async function loadProjects() {
  await refreshGithub();
  const next = JSON.stringify([ghState.status, ghState.stale, ghState.repos, ghState.log, ghState.history]);
  if (next === drawn) paintSummary();
  else renderProjects();
  drawn = next;
}

// --- Zeitlinie ---
// Marken eines Repos (besitzer/name), neueste zuerst: { at, x, nr, created }. x = Lage in Prozent (100 = heute), nr = Nummer im Buch oder null.
// Ein neu angelegtes Repo steht nur im Buch, bekommt seine Marke also von dort.
export function trackMarks(full, now = Date.now()) {
  const here = (c) => lower(c.repo) === lower(full);
  const numbers = new Map(ghState.log.map((l, i) => [l.sha, i + 1]));
  const created = ghState.log.flatMap((l, i) => (l.created && here(l) ? [{ at: l.at, nr: i + 1, created: true }] : []));
  return [...ghState.history.filter(here).map(({ sha, at }) => ({ at, nr: numbers.get(sha) ?? null, created: false })), ...created]
    .map((m) => ({ ...m, x: 100 - ((now - new Date(m.at)) / (HISTORY_DAYS * 86400000)) * 100 }))
    .filter(({ x }) => x >= 0)
    .map((m) => ({ ...m, x: Math.min(100, m.x) }))
    .sort((a, b) => b.x - a.x);
}

// Marken, die sich überdecken würden, rücken nach links. marks: [{ x, w }] von rechts nach links, Rückgabe: Mitten in px.
// Passen sie nicht alle nebeneinander, überlappen sie gleichmäßig.
export function spread(marks, width) {
  const tight = Math.min(1, width / marks.reduce((sum, m) => sum + m.w, 0));
  let edge = Infinity;
  const placed = marks.map(({ x, w }) => {
    const half = (w * tight) / 2, center = Math.min(x, edge - half);
    edge = center - half;
    return center;
  });
  // Links über den Rand geschoben? Dann von dort wieder nach rechts
  edge = 0;
  for (let i = marks.length - 1; i >= 0 && placed[i] < edge + (marks[i].w * tight) / 2; i--) {
    placed[i] = edge + (marks[i].w * tight) / 2;
    edge = placed[i] + (marks[i].w * tight) / 2;
  }
  return placed;
}

onLayout(() => document.querySelectorAll('.track').forEach((track) => {
  const marks = [...track.children], width = track.clientWidth;
  spread(marks.map((el) => ({ x: (el.dataset.x / 100) * width, w: el.offsetWidth + 1 })), width)
    .forEach((x, i) => { marks[i].style.left = `${x}px`; });
}));

function trackHtml({ name, full = `${GH.user}/${name}` }) {
  const marks = trackMarks(full);
  const commits = marks.filter((m) => !m.created).length;
  const date = (at) => new Date(at).toLocaleDateString(t().locale, { day: 'numeric', month: 'long' });
  return `<div class="track" role="img" aria-label="${esc(`${name}: ${t().projTrack(commits)}`)}">${marks
    .map(({ at, x, nr }) => `<i class="mark${nr ? ' nr' : ''}" data-x="${x.toFixed(2)}" title="${esc(date(at))}">${nr ?? ''}</i>`).join('')}</div>`;
}

// --- Zeichnen ---
const note = (text) => `<p class="proj-note">${esc(text)}</p>`;
const langDot = (lang) => `<i style="background:${langColor(lang)}"></i>${esc(lang)}`;
const profileLink = () => (GH.user
  ? `<a class="key proj-all" href="https://github.com/${encodeURIComponent(GH.user)}" target="_blank" rel="noopener">${t().projAll}</a>` : '');

function channel(r) {
  const tr = t();
  const clone = esc(cloneCmd(r));
  return `
    <article class="channel raster">
      <div class="channel-text">
        <h3><a href="${esc(safeUrl(r.html_url))}" target="_blank" rel="noopener">${esc(r.name).replace(/[_/]/g, '$&<wbr>')}</a></h3>
        <p class="channel-meta">${r.language ? `<span class="lang">${langDot(r.language)}</span>` : ''}${r.stargazers_count ? `<span>★ ${r.stargazers_count}</span>` : ''}<span>${timeTag(r.pushed_at)}</span></p>
        <p class="channel-desc">${esc(r.description || tr.projNoDesc)}${r.topics?.length ? ` <span class="topics">${r.topics.map((topic) => `#${esc(topic)}`).join(' ')}</span>` : ''}</p>
      </div>
      <button class="key copy-btn" type="button" data-copy="${clone}" title="${clone}" aria-label="${esc(`${tr.copyClone}: ${r.name}`)}">${tr.copyClone}</button>
      ${trackHtml(r)}
    </article>`;
}

// Anteile nach Anzahl Repos, nicht nach Codezeilen
function langBar(repos) {
  const langs = repoLangs(repos);
  if (!langs.length) return '';
  const total = langs.reduce((sum, [, count]) => sum + count, 0);
  const bar = langs.map(([l, n]) => `<span style="width:${(n / total) * 100}%;background:${langColor(l)}" title="${esc(l)}: ${n}"></span>`);
  const legend = langs.map(([l, n]) => `<li class="lang">${langDot(l)} <b>${n}</b></li>`);
  return `
    <div class="langs">
      <h3>${t().langBarLabel}</h3>
      <div class="lang-bar" aria-hidden="true">${bar.join('')}</div>
      <ul>${legend.join('')}</ul>
    </div>`;
}

function book() {
  const lines = recentLog().map((l, i) => `
        <li>
          <b class="mark nr" aria-hidden="true">${i + 1}</b>
          <span><a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.msg)}</a><small>${esc(l.repo)}, ${timeTag(l.at)}${l.created ? '' : `, ${esc(l.sha)}`}</small></span>
        </li>`);
  return `
    <div class="book">
      <h3>${t().projLatest}</h3>
      ${lines.length ? `<ol>${lines.join('')}</ol>` : note(t().gitlogEmpty)}
    </div>`;
}

// "zuletzt aktiv" zählt alle Commits, nicht nur die der gerade gezeigten Repos
function paintSummary() {
  const { repos, stale, at, active } = ghState;
  const shown = pickRepos(repos), total = ownRepos(repos).length;
  if (!shown.length) return;
  const rotates = ROTATE_MS && total > shown.length && shown.some((r) => pinRank(r) < 0);
  const state = stale ? t().ghStale(relTime(at)) : t().checkedAt(timeStr(new Date(at)));
  $('projects-summary').textContent = `${t().projSummary(shown.length, total, relTime(active), rotates ? GH.rotateMinutes : 0)} ${state}`;
}

export function renderProjects() {
  const { status, repos } = ghState;
  const show = (html, summary = '') => {
    $('projects-summary').textContent = summary;
    $('projects-body').innerHTML = html;
    relayout();
  };
  const message = (text) => show(`<div class="raster">${note(text)}${profileLink()}</div>`);
  if (status === 'loading') return show('', t().checking);
  if (status === 'error') return message(t().projError);
  const shown = pickRepos(repos);
  if (!shown.length) return message(t().projEmpty);
  show(`
    <div class="works raster">
      <div>${[...shown, ...foreignRepos()].map(channel).join('')}
        <div class="time-axis" aria-hidden="true">${t().projAgo.map((text) => `<span>${text}</span>`).join('')}</div>
      </div>
      <div class="works-side">${book()}${langBar(repos)}${profileLink()}</div>
    </div>`);
  paintSummary();
}
