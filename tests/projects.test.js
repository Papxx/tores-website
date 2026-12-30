import { describe, it, expect, vi, afterEach } from 'vitest';

// projects.js liest die Config beim Laden, deshalb pro Config frisch importieren
async function load(github = {}) {
  vi.resetModules();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('SITE_CONFIG', { github: { user: 'octocat', rotateMinutes: 0, ...github } });
  return import('../src/modules/projects.js');
}
async function loadGithub(github) { await load(github); return import('../src/modules/github.js'); }
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

// Je später im Alphabet, desto älter der letzte Push
const repo = (name, over = {}) => ({
  name, fork: false, language: null, html_url: `https://github.com/octocat/${name}`,
  pushed_at: new Date(Date.UTC(2026, 0, 31 - (name.charCodeAt(0) - 97))).toISOString(), ...over,
});
const names = (repos) => repos.map((r) => r.name);

describe('ownRepos', () => {
  it('lässt Forks, versteckte Repos und das Profil-Repo weg', async () => {
    const { ownRepos } = await loadGithub({ hide: ['Secret'] });
    expect(names(ownRepos([repo('a'), repo('b', { fork: true }), repo('SECRET'), repo('Octocat')]))).toEqual(['a']);
  });
  it('zeigt Forks auf Wunsch', async () => {
    const { ownRepos } = await loadGithub({ showForks: true });
    expect(names(ownRepos([repo('a'), repo('b', { fork: true })]))).toEqual(['a', 'b']);
  });
});

describe('pickRepos', () => {
  const all = ['g', 'c', 'a', 'f', 'b', 'e', 'd'].map((n) => repo(n));

  it('zeigt ohne Rotation die zuletzt aktiven Repos', async () => {
    const { pickRepos } = await load({ max: 3 });
    expect(names(pickRepos(all))).toEqual(['a', 'b', 'c']);
  });
  it('stellt gepinnte Repos in der Reihenfolge der Config nach vorne', async () => {
    const { pickRepos } = await load({ max: 4, pin: ['F', 'd'] });
    expect(names(pickRepos(all))).toEqual(['f', 'd', 'a', 'b']);
  });
  it('rotiert durch alle übrigen Repos, gepinnte bleiben stehen', async () => {
    const { pickRepos } = await load({ max: 3, pin: ['d'], rotateMinutes: 5 });
    vi.useFakeTimers();
    const seen = new Set();
    for (let round = 0; round < 6; round++) {
      vi.setSystemTime(round * 5 * 60000);
      const picked = names(pickRepos(all));
      expect(picked[0]).toBe('d');
      expect(new Set(picked).size).toBe(3);
      picked.forEach((n) => seen.add(n));
    }
    expect([...seen].sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
  });
  it('rotiert nicht, wenn alles auf die Seite passt', async () => {
    const { pickRepos } = await load({ max: 10, rotateMinutes: 5 });
    expect(names(pickRepos(all))).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
  });
});

describe('recentLog', () => {
  it('kürzt den Hash, nennt nur fremde Besitzer und beschriftet neue Repos', async () => {
    const { recentLog } = await load();
    const { ghState } = await import('../src/state.js');
    ghState.log = [
      { sha: 'abcdef1234', repo: 'Octocat/hello', msg: 'Eins', url: 'u', at: 'x' },
      { sha: '1234567890', repo: 'example/tool', msg: 'Zwei', url: 'u', at: 'x' },
      { sha: 'new', repo: 'octocat/fresh', url: 'u', at: 'x', created: true },
    ];
    expect(recentLog().map((l) => [l.sha, l.repo, l.msg])).toEqual([
      ['abcdef1', 'hello', 'Eins'], ['1234567', 'example/tool', 'Zwei'], ['new', 'fresh', 'neues Repo erstellt'],
    ]);
  });
});

describe('trackMarks', () => {
  const now = Date.UTC(2026, 0, 31);
  const ago = (days) => new Date(now - days * 86400000).toISOString();

  it('setzt jeden Commit des Repos auf die Zeitlinie, die aus dem Buch mit Nummer', async () => {
    const { trackMarks } = await load();
    const { ghState } = await import('../src/state.js');
    ghState.log = [
      { sha: 'a', repo: 'octocat/Hello', at: ago(0) }, { sha: 'b', repo: 'octocat/other', at: ago(1) },
      { sha: 'new', repo: 'octocat/hello', at: ago(15), created: true },
    ];
    ghState.history = [{ sha: 'a', repo: 'octocat/Hello', at: ago(0) }, { sha: 'b', repo: 'octocat/other', at: ago(1) },
      { sha: 'c', repo: 'octocat/hello', at: ago(6) }, { sha: 'd', repo: 'octocat/hello', at: ago(40) }];
    expect(trackMarks('octocat/hello', now).map((m) => [Math.round(m.x), m.nr, m.created])).toEqual([[100, 1, false], [80, null, false], [50, 3, true]]);
    expect(trackMarks('octocat/leer', now)).toEqual([]);
  });
});

describe('foreignRepos', () => {
  it('nennt fremde Repos mit eigenen Commits, zuletzt bearbeitete zuerst', async () => {
    const { foreignRepos } = await load();
    const { ghState } = await import('../src/state.js');
    const at = (day) => new Date(Date.UTC(2026, 0, day)).toISOString();
    ghState.history = [['example/b', 9], ['Octocat/hello', 8], ['example/a', 7], ['example/b', 6], ['example/c', 5]].map(([repo, day]) => ({ sha: repo + day, repo, at: at(day) }));
    expect(foreignRepos().map((r) => [r.name, r.pushed_at, r.html_url])).toEqual([
      ['example/b', at(9), 'https://github.com/example/b'], ['example/a', at(7), 'https://github.com/example/a']]);
  });
});

describe('spread', () => {
  const at = (...xs) => xs.map((x) => ({ x, w: 10 }));
  it('lässt Platz, wo welcher ist, und rückt Überdecktes nach links', async () => {
    const { spread } = await load();
    expect(spread(at(100, 60, 20), 100)).toEqual([100, 60, 20]);
    expect(spread(at(100, 98, 97), 100)).toEqual([100, 90, 80]);
  });
  it('bleibt links im Rand', async () => {
    const { spread } = await load();
    expect(spread(at(8, 6, 4), 100)).toEqual([25, 15, 5]);
  });
  it('überlappt gleichmäßig, wenn der Platz nicht reicht', async () => {
    const { spread } = await load();
    const placed = spread(at(...Array(20).fill(100)), 100);
    expect(placed.every((x, i) => x >= 0 && x <= 100 && (i === 0 || x < placed[i - 1]))).toBe(true);
  });
  it('kommt ohne Marken aus', async () => {
    const { spread } = await load();
    expect(spread([], 100)).toEqual([]);
  });
});

describe('renderProjects', () => {
  it('zeigt alles zu einem Repo und maskiert fremde Texte', async () => {
    const { renderProjects } = await load();
    const { ghState } = await import('../src/state.js');
    const at = new Date().toISOString();
    Object.assign(ghState, { status: 'ok', at: Date.now(), active: at,
      repos: [repo('hello', { description: '<b>Hi</b>', language: 'Go', stargazers_count: 3, topics: ['web'], pushed_at: at })],
      log: [{ sha: 'abcdef1234', repo: 'octocat/hello', msg: 'Eins <i>', url: 'https://example.com/c', at }], history: [{ sha: 'abcdef1234', repo: 'octocat/hello', at }] });
    const els = { 'projects-summary': {}, 'projects-body': {} };
    vi.stubGlobal('document', { getElementById: (id) => els[id] });
    renderProjects();
    const html = els['projects-body'].innerHTML;
    for (const text of ['https://github.com/octocat/hello"', '&lt;b&gt;Hi&lt;/b&gt;', 'Go', '★ 3', '#web', 'git clone https://github.com/octocat/hello.git', 'Eins &lt;i&gt;', 'abcdef1', 'class="mark nr" data-x="100.00"', 'https://github.com/octocat"']) expect(html, text).toContain(text);
    expect(els['projects-summary'].textContent).toMatch(/^1 Repos.*Geprüft/);
  });
});

describe('repoLangs', () => {
  it('zählt Sprachen der eigenen Repos, häufigste zuerst', async () => {
    const { repoLangs } = await load();
    const repos = [repo('a', { language: 'Go' }), repo('b', { language: 'Java' }), repo('c', { language: 'Java' }), repo('d'),
      repo('e', { language: 'Rust', fork: true })];
    expect(repoLangs(repos)).toEqual([['Java', 2], ['Go', 1]]);
    expect(repoLangs([])).toEqual([]);
  });
});

describe('cloneCmd', () => {
  it('nimmt clone_url, sonst html_url mit .git', async () => {
    const { cloneCmd } = await load();
    const html_url = 'https://github.com/octocat/hello';
    expect(cloneCmd({ html_url, clone_url: 'https://example.com/hello.git' })).toBe('git clone https://example.com/hello.git');
    expect(cloneCmd({ html_url })).toBe(`git clone ${html_url}.git`);
    expect(cloneCmd({ html_url, clone_url: 'file:///x; rm -rf /' })).toBe(`git clone ${html_url}.git`);
  });
});

describe('ohne GitHub-Benutzer', () => {
  it('fragt nichts ab und zeigt den Hinweis ohne Link', async () => {
    const { loadProjects } = await load({ user: '' });
    const els = { 'projects-summary': {}, 'projects-body': {} };
    vi.stubGlobal('document', { getElementById: (id) => els[id] });
    vi.stubGlobal('fetch', vi.fn());
    await loadProjects();
    expect(fetch).not.toHaveBeenCalled();
    expect(els['projects-body'].innerHTML).toContain('proj-note');
    expect(els['projects-body'].innerHTML).not.toContain('href');
  });
});
