import CONFIG from '../config.js';
import { $, esc, safeUrl } from '../util.js';
import { t } from '../i18n.js';
import { ghState } from '../state.js';

// =================================================================
// PROJEKTE — öffentliche Repos und letzte Aktivität live von GitHub
// =================================================================
export const GH = CONFIG.github || {};
const LANG_COLORS = {
  Java: '#b07219', JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572a5', GLSL: '#5686a5',
  HTML: '#e34c26', CSS: '#663399', Shell: '#89e051', Kotlin: '#a97bff', 'C#': '#178600', 'C++': '#f34b7d',
  C: '#555555', Go: '#00add8', Rust: '#dea584', Lua: '#000080', Dockerfile: '#384d54', PowerShell: '#012456',
};
export const langColor = (l) => LANG_COLORS[l] || 'var(--text-faint)';

export function relTime(iso) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(t().locale, { numeric: 'auto' });
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [unit, sec] of units) if (Math.abs(diff) >= sec) return rtf.format(Math.round(diff / sec), unit);
  return rtf.format(0, 'minute');
}

export function ownRepos(all) {
  const user = String(GH.user || '').toLowerCase();
  const hide = (GH.hide || []).map(n => n.toLowerCase());
  return all.filter(r => (GH.showForks || !r.fork) && !hide.includes(r.name.toLowerCase()) && r.name.toLowerCase() !== user);
}

const rotateMs = () => Math.max(0, Number(GH.rotateMinutes) || 0) * 60 * 1000;

// Gepinnte Repos stehen fest vorne, die restlichen Plätze rotieren durch alle anderen Repos.
// Die Runde hängt nur an der Uhrzeit, deshalb sehen alle Besucher gleichzeitig dieselben Repos.
export function pickRepos(all) {
  const max = GH.max || 6;
  const pin = (GH.pin || []).map(n => n.toLowerCase());
  const own = ownRepos(all);
  const pinned = own.filter(r => pin.includes(r.name.toLowerCase()))
    .sort((a, b) => pin.indexOf(a.name.toLowerCase()) - pin.indexOf(b.name.toLowerCase()))
    .slice(0, max);
  const rest = own.filter(r => !pin.includes(r.name.toLowerCase()))
    .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));
  const slots = max - pinned.length;
  if (!rotateMs() || rest.length <= slots) return [...pinned, ...rest.slice(0, slots)];
  const round = Math.floor(Date.now() / rotateMs());
  const offset = (round * slots) % rest.length;
  const picked = Array.from({ length: slots }, (_, i) => rest[(offset + i) % rest.length]);
  return [...pinned, ...picked];
}

// Zum nächsten Wechsel neu zeichnen (läuft im Takt der Uhr, nicht ab Seitenaufruf)
export function scheduleRotation() {
  const ms = rotateMs();
  if (!ms) return;
  setTimeout(() => {
    if (ghState.status === 'ok') renderProjects();
    scheduleRotation();
  }, ms - (Date.now() % ms) + 50);
}

// Aus den öffentlichen Events eine "git log"-Liste bauen
export function buildLog(events) {
  const tr = t();
  const user = String(GH.user || '').toLowerCase();
  const hide = (GH.hide || []).map(n => n.toLowerCase());
  const lines = [];
  for (const ev of events) {
    const full = ev.repo?.name || '';
    const [owner, name = full] = full.split('/');
    if (hide.includes(name.toLowerCase())) continue;
    const repo = owner.toLowerCase() === user ? name : full;
    const repoUrl = `https://github.com/${full}`;
    if (ev.type === 'PushEvent') {
      const commits = Array.isArray(ev.payload?.commits) ? ev.payload.commits : [];
      if (commits.length) {
        for (const c of [...commits].reverse()) {
          lines.push({ sha: String(c.sha || '').slice(0, 7), repo, msg: String(c.message || '').split('\n')[0],
            url: `${repoUrl}/commit/${c.sha}`, at: ev.created_at });
        }
      } else {
        const ref = String(ev.payload?.ref || '').replace('refs/heads/', '');
        lines.push({ sha: String(ev.payload?.head || '').slice(0, 7) || 'push', repo, msg: tr.gitPush(ref || 'main'),
          url: repoUrl, at: ev.created_at });
      }
    } else if (ev.type === 'CreateEvent' && ev.payload?.ref_type === 'repository') {
      lines.push({ sha: 'new', repo, msg: tr.gitCreate, url: repoUrl, at: ev.created_at });
    }
    if (lines.length >= 6) break;
  }
  return lines.slice(0, 6);
}

async function ghFetch(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  return res.json();
}

export async function loadProjects() {
  if (!GH.user) return;
  const key = `gh-cache-${GH.user}`;
  try {
    const cached = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
      Object.assign(ghState, { status: 'ok', repos: cached.repos, events: cached.events });
      renderProjects();
      return;
    }
  } catch {}
  const user = encodeURIComponent(GH.user);
  const [reposRes, eventsRes] = await Promise.allSettled([
    ghFetch(`/users/${user}/repos?sort=pushed&per_page=100`),
    ghFetch(`/users/${user}/events/public?per_page=50`),
  ]);
  if (reposRes.status !== 'fulfilled') {
    Object.assign(ghState, { status: 'error', repos: [], events: [] });
  } else {
    const repos = reposRes.value.map(r => ({
      name: r.name, description: r.description, html_url: r.html_url, clone_url: r.clone_url, language: r.language,
      stargazers_count: r.stargazers_count, pushed_at: r.pushed_at, fork: r.fork,
      topics: Array.isArray(r.topics) ? r.topics.slice(0, 4) : [],
    }));
    // nur die Felder speichern, die wir brauchen
    const events = eventsRes.status === 'fulfilled'
      ? eventsRes.value.map(e => ({ type: e.type, repo: { name: e.repo?.name }, created_at: e.created_at,
          payload: { ref: e.payload?.ref, ref_type: e.payload?.ref_type, head: e.payload?.head,
            commits: (e.payload?.commits || []).map(c => ({ sha: c.sha, message: c.message })) } }))
      : null;
    Object.assign(ghState, { status: 'ok', repos, events });
    try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), repos, events })); } catch {}
  }
  renderProjects();
}

export function renderProjects() {
  const body = $('projects-body'), summary = $('projects-summary');
  if (!body) return;
  const tr = t();
  const profile = `https://github.com/${encodeURIComponent(GH.user || '')}`;
  const moreLink = `<a class="link-btn proj-more" href="${esc(profile)}" target="_blank" rel="noopener">${tr.projAll} ↗</a>`;

  if (ghState.status === 'loading') { summary.textContent = tr.checking; body.innerHTML = ''; return; }
  if (ghState.status === 'error') {
    summary.textContent = '';
    body.innerHTML = `<p class="proj-note">${esc(tr.projError)}</p>${moreLink}`;
    return;
  }
  const repos = pickRepos(ghState.repos);
  if (!repos.length) { summary.textContent = ''; body.innerHTML = `<p class="proj-note">${esc(tr.projEmpty)}</p>${moreLink}`; return; }

  const newest = repos.reduce((a, r) => (new Date(r.pushed_at) > new Date(a) ? r.pushed_at : a), repos[0].pushed_at);
  const totalRepos = ownRepos(ghState.repos).length;
  const rotating = rotateMs() && totalRepos > repos.length ? GH.rotateMinutes : 0;
  summary.textContent = tr.projSummary(repos.length, totalRepos, relTime(newest), rotating);

  const cards = repos.map(r => {
    const url = safeUrl(r.html_url);
    const clone = `git clone ${safeUrl(r.clone_url) || url + '.git'}`;
    return `
    <article class="card proj-card">
      <div class="card-head">
        <span class="card-name"><a href="${esc(url)}" target="_blank" rel="noopener">${esc(r.name)}</a></span>
        ${r.stargazers_count ? `<span class="proj-stars">★ ${r.stargazers_count}</span>` : ''}
      </div>
      <div class="card-desc">${esc(r.description || tr.projNoDesc)}</div>
      ${r.topics?.length ? `<div class="proj-tags">${r.topics.map(tp => `<span>#${esc(tp)}</span>`).join('')}</div>` : ''}
      <div class="card-foot">
        <span class="proj-lang">${r.language ? `<i style="background:${langColor(r.language)}"></i>${esc(r.language)}` : ''}</span>
        <span class="proj-foot-right">
          <span class="card-ms">${esc(relTime(r.pushed_at))}</span>
          <button class="copy-btn" type="button" data-copy="${esc(clone)}" title="${esc(clone)}">${tr.projClone}</button>
        </span>
      </div>
    </article>`;
  }).join('');

  // Sprachen über alle eigenen Repos (Anzahl Repos, nicht Codezeilen)
  const counts = {};
  ownRepos(ghState.repos).forEach(r => { if (r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
  const langs = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const total = langs.reduce((n, [, c]) => n + c, 0);
  const langHtml = total ? `
    <div class="lang-bar" role="img" aria-label="${esc(tr.langBarLabel)}">${langs.map(([l, c]) => `<span style="width:${(c / total) * 100}%;background:${langColor(l)}" title="${esc(l)}: ${c}"></span>`).join('')}</div>
    <div class="lang-legend">${langs.map(([l, c]) => `<span><i style="background:${langColor(l)}"></i>${esc(l)}<span class="n">${c}</span></span>`).join('')}</div>` : '';

  // git log
  let logHtml = '';
  if (ghState.events) {
    const lines = buildLog(ghState.events);
    logHtml = `
    <div class="gitlog">
      <div class="prompt"><span class="user">max@homelab</span><span class="cmd">~$ git log --oneline -n 6</span></div>
      ${lines.length ? `<ol class="gitlog-list">${lines.map(l => `
        <li>
          <span class="sha">${esc(l.sha)}</span>
          <span class="repo">${esc(l.repo)}</span>
          <span class="msg"><a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.msg)}</a></span>
          <span class="when">${esc(relTime(l.at))}</span>
        </li>`).join('')}</ol>` : `<p class="proj-note">${esc(tr.gitlogEmpty)}</p>`}
    </div>`;
  }

  body.innerHTML = `<div class="grid">${cards}</div>${langHtml}${moreLink}${logHtml}`;
}
