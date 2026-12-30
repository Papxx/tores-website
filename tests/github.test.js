import { describe, it, expect, vi, afterEach } from 'vitest';

// Frisch laden, weil github.js die Config beim Import liest
async function load({ github = {}, routes = {}, saved = {} } = {}) {
  vi.resetModules();
  const storage = { ...saved };
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('localStorage', { getItem: (k) => storage[k] ?? null, setItem: (k, v) => { storage[k] = String(v); } });
  vi.stubGlobal('SITE_CONFIG', { github: { user: 'octocat', ...github } });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  // routes: Teil der Adresse -> Antwort oder Statuscode
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    const hit = Object.keys(routes).find((k) => url.includes(k));
    const body = routes[hit];
    if (hit === undefined || typeof body === 'number') return { ok: false, status: body ?? 404 };
    return { ok: true, status: 200, json: async () => body };
  }));
  const [mod, { ghState }] = await Promise.all([import('../src/modules/github.js'), import('../src/state.js')]);
  return { ...mod, ghState, storage };
}
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const day = (n) => `2026-01-${String(n).padStart(2, '0')}T12:00:00Z`;
const commit = (sha, d, repo = 'example/tool', msg = `Commit ${sha}\n\nDetails`) => ({
  sha, html_url: `https://github.com/${repo}/commit/${sha}`, parents: [{}], commit: { message: msg, author: { date: day(d) }, committer: { date: day(d) } }, repository: { full_name: repo },
});
const repo = (name, d, over = {}) => ({ name, fork: false, html_url: `https://github.com/octocat/${name}`, pushed_at: day(d), created_at: day(1), ...over });
const push = (repo, ref, head, d) => ({ type: 'PushEvent', repo: { name: repo }, payload: { ref: `refs/heads/${ref}`, head }, created_at: day(d) });
const search = (...items) => ({ items });
const shas = (log) => log.map((l) => l.sha);

describe('refreshGithub', () => {
  it('zeigt echte Commits, neueste zuerst, mit der ersten Zeile der Nachricht', async () => {
    const { refreshGithub, ghState } = await load({ routes: {
      '/users/octocat/repos': [repo('hello', 2)],
      '/search/commits': search(commit('a', 5), commit('b', 9, 'octocat/hello')),
    } });
    await refreshGithub();
    expect(ghState).toMatchObject({ status: 'ok', stale: false, active: day(9) });
    expect(shas(ghState.log)).toEqual(['b', 'a', 'new']);
    expect(ghState.log[0]).toEqual({ sha: 'b', repo: 'octocat/hello', msg: 'Commit b', url: 'https://github.com/octocat/hello/commit/b', at: day(9), written: day(9) });
  });

  it('lädt Forks direkt nach, weil die Suche sie nicht kennt, ohne Merges und doppelte Commits', async () => {
    const { refreshGithub, ghState } = await load({ routes: {
      '/users/octocat/repos': [repo('forked', 20, { fork: true })],
      '/search/commits': search(commit('a', 5)),
      '/repos/octocat/forked/commits': [{ ...commit('m', 19), parents: [{}, {}] }, commit('f', 18), commit('a', 5)],
    } });
    await refreshGithub();
    expect(shas(ghState.log)).toEqual(['f', 'a']);
    expect(ghState.log.map((l) => l.repo)).toEqual(['octocat/forked', 'example/tool']);
  });

  it('findet Commits auf Neben-Branches über die Pushes und zählt Merges als Aktivität', async () => {
    const { refreshGithub, ghState } = await load({ routes: {
      '/users/octocat/repos': [], '/search/commits': search(commit('a', 5)),
      '/events/public': [push('example/tool', 'main', 'a', 5), push('example/tool', 'dev', 'm', 9)],
      '/repos/example/tool/commits?author=octocat&per_page=15&sha=m': [{ ...commit('m', 9), parents: [{}, {}] }, commit('b', 8), commit('a', 5)],
    } });
    await refreshGithub();
    expect(shas(ghState.log)).toEqual(['b', 'a']);
    expect(ghState.active).toBe(day(9));
  });

  it('lässt versteckte Repos überall weg', async () => {
    const { refreshGithub, ghState } = await load({ github: { hide: ['Secret'] }, routes: {
      '/users/octocat/repos': [repo('secret', 20)],
      '/search/commits': search(commit('s', 9, 'octocat/Secret'), commit('a', 5)),
      '/events/public': [push('octocat/Secret', 'main', 's2', 10)],
    } });
    await refreshGithub();
    expect(shas(ghState.log)).toEqual(['a']);
    expect(ghState.active).toBe(day(5));
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('fragt innerhalb von 5 Minuten nicht erneut', async () => {
    const { refreshGithub, GH_REFRESH_MS } = await load({ routes: { '/users/octocat/repos': [], '/search/commits': search() } });
    vi.useFakeTimers({ now: Date.UTC(2026, 0, 10) });
    await refreshGithub();
    await refreshGithub();
    expect(fetch).toHaveBeenCalledTimes(3);
    vi.setSystemTime(Date.now() + GH_REFRESH_MS);
    await refreshGithub();
    expect(fetch).toHaveBeenCalledTimes(6);
  });

  it('lädt ein Repo erst nach dem nächsten Push wieder direkt', async () => {
    const routes = { '/users/octocat/repos': [repo('forked', 20, { fork: true })], '/search/commits': search(), '/repos/octocat/forked/commits': [commit('f', 18)] };
    const { refreshGithub, ghState, GH_REFRESH_MS } = await load({ routes });
    const direct = () => fetch.mock.calls.filter(([url]) => url.includes('/repos/octocat/forked/')).length;
    vi.useFakeTimers({ now: Date.UTC(2026, 0, 21) });
    await refreshGithub();
    vi.setSystemTime(Date.now() + GH_REFRESH_MS);
    await refreshGithub();
    expect(direct()).toBe(1);
    expect(shas(ghState.log)).toEqual(['f']);
    routes['/users/octocat/repos'] = [repo('forked', 22, { fork: true })];
    vi.setSystemTime(Date.now() + GH_REFRESH_MS);
    await refreshGithub();
    expect(direct()).toBe(2);
  });

  it('behält den letzten Stand, wenn GitHub blockt', async () => {
    const routes = { '/users/octocat/repos': [repo('hello', 2)], '/search/commits': search(commit('a', 5)) };
    const { refreshGithub, ghState, GH_REFRESH_MS } = await load({ routes });
    vi.useFakeTimers({ now: Date.UTC(2026, 0, 10) });
    await refreshGithub();
    const { at } = ghState;
    routes['/search/commits'] = 403;
    vi.setSystemTime(Date.now() + GH_REFRESH_MS);
    await refreshGithub();
    expect(ghState).toMatchObject({ status: 'ok', stale: true, at });
    expect(shas(ghState.log)).toEqual(['a', 'new']);
  });

  it('meldet einen Fehler nur, wenn es noch keinen Stand gibt', async () => {
    const { refreshGithub, ghState } = await load({ routes: { '/users/octocat/repos': 403, '/search/commits': 403 } });
    await refreshGithub();
    expect(ghState).toMatchObject({ status: 'error', repos: [], log: [] });
  });

  it('kommt mit einem kaputten Zwischenspeicher und einem ausgefallenen Fork zurecht', async () => {
    const { refreshGithub, ghState } = await load({ saved: { 'gh-cache-v3-octocat': '{kaputt' }, routes: {
      '/users/octocat/repos': [repo('forked', 20, { fork: true })], '/search/commits': search(commit('a', 5)), '/repos/octocat/forked/commits': 500,
    } });
    await refreshGithub();
    expect(ghState.status).toBe('ok');
    expect(shas(ghState.log)).toEqual(['a']);
  });
});

describe('slimPushes', () => {
  it('sortiert, behält pro Branch den letzten Push und lässt Wegwerf-Branches weg', async () => {
    const { slimPushes } = await load();
    const list = slimPushes([push('x/y', 'main', 'alt', 3), push('x/y', 'tmp/test', 't', 9), push('x/y', 'dev', 'd', 4), push('x/y', 'main', 'neu', 7), { type: 'WatchEvent' }]);
    expect(shas(list)).toEqual(['neu', 'd']);
  });
});

describe('freshBranches', () => {
  it('nimmt nur, was neuer ist als alles Bekannte, höchstens 3', async () => {
    const { freshBranches, slimPushes } = await load();
    const pushes = slimPushes([push('example/tool', 'main', 'x', 20), push('octocat/a', 'dev', 'y', 19)]);
    const repos = [repo('a', 19), repo('b', 11), repo('c', 12), repo('d', 13), repo('octocat', 30)];
    const names = (list) => list.map((b) => `${b.repo}@${b.sha ?? ''}`);
    // x kennt die Suche schon, a ist über den Push abgedeckt, das Profil-Repo zählt nie
    expect(names(freshBranches(repos, pushes, [{ sha: 'x', at: day(20) }]))).toEqual(['octocat/a@y', 'octocat/d@', 'octocat/c@']);
    const full = Array.from({ length: 6 }, (_, i) => ({ sha: `${i}`, at: day(12) }));
    expect(names(freshBranches(repos, [], full))).toEqual(['octocat/a@', 'octocat/d@']);
  });
});

describe('mergeLog', () => {
  it('hört nach 6 Einträgen auf', async () => {
    const { mergeLog } = await load();
    const commits = Array.from({ length: 9 }, (_, i) => ({ sha: `${i}`, repo: 'example/tool', msg: 'x', at: day(i + 1), written: day(i + 1) }));
    expect(shas(mergeLog(commits, []))).toEqual(['8', '7', '6', '5', '4', '3']);
  });
  it('zeigt einen Commit nach einem Rebase nur einmal', async () => {
    const { mergeLog } = await load();
    const line = { repo: 'example/tool', msg: 'Gleich', written: day(1) };
    expect(mergeLog([{ ...line, sha: 'neu', at: day(3) }, { ...line, sha: 'alt', at: day(2) }], [])).toHaveLength(1);
  });
});

describe('recentHistory', () => {
  it('behält die Commits der letzten 30 Tage, jeden einmal, neueste zuerst', async () => {
    const { recentHistory } = await load();
    vi.useFakeTimers({ now: Date.UTC(2026, 1, 5, 12) });
    const line = (sha, d, over = {}) => ({ sha, repo: 'octocat/a', msg: `Commit ${sha}`, url: 'u', at: day(d), written: day(d), ...over });
    expect(recentHistory([line('alt', 5), line('b', 20), line('neu', 30, { msg: 'Gleich', written: day(9) }), line('vorher', 9, { msg: 'Gleich' })]))
      .toEqual([{ sha: 'neu', repo: 'octocat/a', at: day(30) }, { sha: 'b', repo: 'octocat/a', at: day(20) }]);
  });
  it('kommt ohne zusätzliche Anfragen aus und überlebt den Zwischenspeicher', async () => {
    const { refreshGithub, ghState } = await load({ routes: { '/users/octocat/repos': [], '/search/commits': search(...Array.from({ length: 9 }, (_, i) => commit(`${i}`, i + 1))) } });
    vi.useFakeTimers({ now: Date.UTC(2026, 0, 10) });
    await refreshGithub();
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(ghState.log).toHaveLength(6);
    expect(ghState.history).toHaveLength(9);
    ghState.history = [];
    await refreshGithub();
    expect(ghState.history).toHaveLength(9);
  });
});

describe('relTime', () => {
  it('rundet ab und zählt ab 24 Stunden Kalendertage', async () => {
    await load();
    const { relTime } = await import('../src/i18n.js');
    const now = new Date(2026, 0, 30, 10, 0);
    vi.useFakeTimers({ now });
    const rtf = new Intl.RelativeTimeFormat('de-DE', { numeric: 'auto' });
    const ago = (...args) => relTime(new Date(...args));
    expect(ago(2026, 0, 30, 9, 59, 30)).toBe(rtf.format(0, 'minute'));
    expect(ago(2026, 0, 30, 8, 1)).toBe(rtf.format(-1, 'hour'));
    expect(ago(2026, 0, 29, 9, 0)).toBe(rtf.format(-1, 'day'));
    expect(ago(2026, 0, 28, 23, 0)).toBe(rtf.format(-2, 'day'));
    expect(ago(2026, 0, 4, 9, 0)).toBe(rtf.format(-26, 'day'));
    expect(ago(2025, 10, 1)).toBe(rtf.format(-2, 'month'));
    expect(ago(2024, 0, 1)).toBe(rtf.format(-2, 'year'));
    expect(relTime(new Date(now.getTime() + 60000))).toBe(rtf.format(0, 'minute')); // Uhr geht nach
  });
});
