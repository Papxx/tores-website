import CONFIG from '../config.js';
import { $, esc, timeStr } from '../util.js';
import { t, getLang } from '../i18n.js';
import { svcState, getSvcCheckedAt, setSvcCheckedAt } from '../state.js';

// =================================================================
// SERVICES
// =================================================================
export const services = CONFIG.services;

export const SERVICE_REFRESH_MS = 60000;

export function renderServices() {
  $('services-grid').innerHTML = services.map((s, i) => `
    <a class="card" href="${esc(s.url)}" target="_blank" rel="noopener">
      <div class="card-head">
        <span class="card-name">${esc(s.name)}</span>
        <span class="status"><span class="status-dot" id="svc-dot-${i}"></span><span id="svc-label-${i}"></span></span>
      </div>
      <div class="card-desc">${esc(getLang() === 'de' ? s.descDe : s.descEn)}</div>
      <div class="card-foot">
        <span class="card-host">${esc(s.url.replace('https://', ''))}</span>
        <span class="card-ms" id="svc-ms-${i}"></span>
      </div>
    </a>
  `).join('');
  services.forEach((_, i) => paintService(i));
  paintServiceSummary();
}

function paintService(i) {
  const st = svcState[i];
  const dot = $(`svc-dot-${i}`), label = $(`svc-label-${i}`), ms = $(`svc-ms-${i}`);
  if (!dot) return;
  dot.className = `status-dot ${st.status}`;
  label.textContent = t()[st.status];
  ms.textContent = st.ms != null ? `${st.ms} ms` : '';
}

function paintServiceSummary() {
  const el = $('services-summary');
  const svcCheckedAt = getSvcCheckedAt();
  if (!svcCheckedAt) { el.textContent = t().checking; return; }
  const on = svcState.filter(s => s.status === 'online').length;
  el.innerHTML = `${t().svcSummary(services.length, on)}, ${t().checkedAt(timeStr(svcCheckedAt))}`;
}

function checkService(i) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  const t0 = performance.now();
  return fetch(services[i].url, { mode: 'no-cors', cache: 'no-store', signal: controller.signal })
    .then(() => { svcState[i] = { status: 'online', ms: Math.round(performance.now() - t0) }; })
    .catch(() => { svcState[i] = { status: 'offline', ms: null }; })
    .finally(() => { clearTimeout(timeout); paintService(i); });
}

export function refreshServices() {
  return Promise.all(services.map((_, i) => checkService(i))).then(() => {
    setSvcCheckedAt(new Date());
    paintServiceSummary();
  });
}
