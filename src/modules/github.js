import CONFIG from '../config.js';
import { store } from '../util.js';
import { ghState } from '../state.js';

// =================================================================
// GITHUB — Repos und letzte Commits laden, sortieren und zwischenspeichern
//
// Woher die Commits kommen:
// 1. Commit-Suche: alle öffentlichen Repos, auch fremde, aber nur Haupt-Branches und keine Forks
// 2. Push-Ereignisse: zeigen, auf welchen Branches gerade gearbeitet wird. Commit-Texte stehen dort
//    nicht drin, deshalb werden die neuesten Branches direkt aus dem Repo nachgeladen.
// =================================================================
export const GH = CONFIG.github;
export const GH_REFRESH_MS = 5 * 60000; // 2 Anfragen pro Runde plus neue Branches, erlaubt sind 60 pro Stunde
const LOG_MAX = 6;
export const HISTORY_DAYS = 30; // so weit reichen die Zeitlinien der Projekte zurück
const DIRECT_MAX = 3; // so viele Branches pro Runde direkt nachladen
const THROWAWAY = /^refs\/heads\/te?mp\//; // Wegwerf-Branches wie tmp/test

// GitHub unterscheidet bei Namen keine Groß- und Kleinschreibung
export const lower = (s) => String(s ?? '').toLowerCase();
const USER = lower(GH.user);
const HIDE = (GH.hide ?? []).map(lower);
const visible = (name) => !HIDE.includes(lower(name));
const byDate = (key) => (a, b) => new Date(b[key]) - new Date(a[key]);

// Ohne Forks, versteckte Repos und das Profil-Repo (heißt wie der Benutzer)
export const ownRepos = (all) => all.filter((r) => (GH.showForks || !r.fork) && visible(r.name) && lower(r.name) !== USER);

// --- Antworten auf die Felder kürzen, die wir brauchen (landen auch im Zwischenspeicher) ---
const slimRepo = ({ name, description, html_url, clone_url, language, stargazers_count, pushed_at, created_at, fork, topics }) => (
  { name, description, html_url, clone_url, language, stargazers_count, pushed_at, created_at, fork, topics: (topics ?? []).slice(0, 4) });

const slimCommit = (repo) => (c) => ({
  sha: c.sha, repo: repo ?? c.repository.full_name, msg: c.commit.message.split('\n')[0], url: c.html_url,
  at: c.commit.committer.date, written: c.commit.author.date,
});

// Pushes, neuester zuerst (GitHub liefert sie nicht zuverlässig sortiert), pro Branch nur der letzte
export function slimPushes(events) {
  const seen = new Set();
  return events
    .filter((e) => e.type === 'PushEvent' && !THROWAWAY.test(e.payload.ref))
    .map((e) => ({ repo: e.repo.name, ref: e.payload.ref, sha: e.payload.head, at: e.created_at }))
    .filter((p) => visible(p.repo.split('/')[1]))
    .sort(byDate('at'))
    .filter(({ repo, ref }) => !seen.has(repo + ref) && seen.add(repo + ref));
}

// Was könnte neuer sein als das, was die Suche kennt? Branches aus den Pushes, dazu eigene Repos,
// deren letzter Push dort noch nicht oder nicht mehr auftaucht (dann ohne sha = Haupt-Branch).
export function freshBranches(repos, pushes, commits) {
  const limit = new Date(commits[LOG_MAX - 1]?.at ?? 0);
  const known = new Set(commits.map((c) => c.sha));
  const covered = (r) => pushes.some((p) => lower(p.repo) === lower(r.repo) && new Date(r.at) - new Date(p.at) < 60000);
  const own = repos.filter((r) => visible(r.name) && lower(r.name) !== USER).map((r) => ({ repo: `${GH.user}/${r.name}`, at: r.pushed_at }));
  return [...pushes.filter((p) => !known.has(p.sha)), ...own.filter((r) => !covered(r))]
    .filter((b) => new Date(b.at) > limit)
    .sort(byDate('at'))
    .slice(0, DIRECT_MAX);
}

// Jeder Commit nur einmal: Forks teilen sich Commits, und nach einem Rebase ändert sich der Hash,
// aber nicht, wann er geschrieben wurde.
const unique = (commits) => [...new Map([...commits].reverse().map((c) => [`${c.written} ${c.msg}`, c])).values()];

// Commits und neu angelegte Repos zu einer Liste, neueste zuerst
export function mergeLog(commits, repos) {
  const created = ownRepos(repos).filter((r) => !r.fork)
    .map((r) => ({ sha: 'new', repo: `${GH.user}/${r.name}`, url: r.html_url, at: r.created_at, created: true }));
  return [...unique(commits), ...created].sort(byDate('at')).slice(0, LOG_MAX);
}

// Alle bekannten Commits für die Zeitlinien, neueste zuerst
export function recentHistory(commits) {
  const oldest = Date.now() - HISTORY_DAYS * 86400000;
  return unique(commits).filter((c) => new Date(c.at) >= oldest).sort(byDate('at')).map(({ sha, repo, at }) => ({ sha, repo, at }));
}

// --- Laden ---
async function api(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(8000),
  });
  if (res.status === 409) return []; // Repo ohne Commits
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  return res.json();
}

const user = encodeURIComponent(GH.user ?? '');
const fetchRepos = async () => (await api(`/users/${user}/repos?sort=pushed&per_page=100`)).map(slimRepo);
const fetchSearch = async () => (await api(`/search/commits?q=author:${user}+merge:false&sort=committer-date&order=desc&per_page=100`)).items.map(slimCommit());

const fetchPushes = async () => slimPushes(await api(`/users/${user}/events/public?per_page=100`));

async function fetchBranch({ repo, sha }) {
  const from = sha ? `&sha=${encodeURIComponent(sha)}` : '';
  const list = await api(`/repos/${repo}/commits?author=${user}&per_page=15${from}`);
  return list.filter((c) => c.parents.length < 2).map(slimCommit(repo));
}

const KEY = `gh-cache-v3-${GH.user}`;

async function fetchAll(old) {
  const [repos, found, pushes] = await Promise.all([fetchRepos(), fetchSearch(), fetchPushes().catch(() => [])]);
  const commits = found.filter((c) => visible(c.repo.split('/')[1]));
  const loaded = await Promise.all(freshBranches(repos, pushes, commits).map(async (b) => {
    const key = `${b.repo}@${b.sha ?? b.at}`; // ohne neuen Push reicht der gespeicherte Stand
    return [key, old?.branches?.[key] ?? await fetchBranch(b).catch(() => null)]; // ein Ausfall reißt den Rest nicht mit
  }));
  const branches = Object.fromEntries(loaded.filter(([, list]) => list));
  const known = [...commits, ...Object.values(branches).flat()];
  const log = mergeLog(known, repos);
  // Zuletzt aktiv: auch ein Merge zählt, der im Log nicht auftaucht
  const [last] = [log[0], pushes[0]].filter(Boolean).sort(byDate('at'));
  const active = last?.at ?? [...ownRepos(repos)].sort(byDate('pushed_at'))[0]?.pushed_at ?? null;
  return { at: Date.now(), repos, log, history: recentHistory(known), active, branches };
}

// Füllt ghState. Fällt GitHub aus, bleibt der letzte bekannte Stand sichtbar (stale = true).
export async function refreshGithub() {
  if (!USER) { Object.assign(ghState, { status: 'ok', repos: [], log: [], history: [], active: null, at: null, stale: false }); return; }
  let data = store.getJson(KEY);
  let stale = false;
  if (!data?.repos || !(Date.now() - data.at < GH_REFRESH_MS - 1000)) {
    try {
      data = await fetchAll(data);
      store.setJson(KEY, data);
    } catch (e) {
      console.warn('GitHub:', e.message);
      stale = true;
    }
  }
  if (data?.repos) Object.assign(ghState, { status: 'ok', repos: data.repos, log: data.log, history: data.history, active: data.active, at: data.at, stale });
  else Object.assign(ghState, { status: 'error', repos: [], log: [], history: [], active: null, at: null, stale });
}
