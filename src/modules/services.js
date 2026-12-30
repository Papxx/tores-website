import { $, esc, safeUrl, session } from '../util.js';
import { t, loc, timeStr } from '../i18n.js';
import { emit } from '../events.js';
import { services, svcState, checkedAt } from '../state.js';
import { placeOf } from './places.js';
import { lampClass } from './overview.js';
import { onLayout, relayout } from './wall.js';

// =================================================================
// DIENSTE: ein Zeigerinstrument pro Dienst, dazu ein Schreiber mit den letzten Messungen
// =================================================================
export const SERVICE_REFRESH_MS = 60000;

// --- Verlauf der Antwortzeiten (pro Dienst, bis der Tab geschlossen wird). null = keine Antwort ---
const HISTORY_KEY = 'svc-history';
const HISTORY_MAX = 40;
const trends = session.getJson(HISTORY_KEY, {});
const historyOf = (service) => trends[service.name] ?? [];

export const pushHistory = (list, value, max) => [...list, value].slice(-max);

// Eine Skala für alles, damit sich Instrumente und Schreiber vergleichen lassen. Sie wächst in Stufen.
const SCALES = [240, 480, 960, 2400];
export const scaleMax = (values) => SCALES.find((max) => max >= Math.max(0, ...values)) ?? SCALES.at(-1);
const currentScale = () => scaleMax(services.flatMap(historyOf));

// --- Zeigerinstrument: Viertelkreis um die Ecke unten rechts, das letzte Sechstel ist rot ---
const HUB = 178, RADIUS = 140, TICKS = 12, RED_FROM = 10;
const onArc = (share, radius) => {
  const angle = Math.PI * (1 - share / 2);
  return `${(HUB + radius * Math.cos(angle)).toFixed(1)} ${(HUB - radius * Math.sin(angle)).toFixed(1)}`;
};
const arc = (from, to) => `M${onArc(from, RADIUS)}A${RADIUS} ${RADIUS} 0 0 1 ${onArc(to, RADIUS)}`;
const tick = (i, length) => `M${onArc(i / TICKS, RADIUS)}L${onArc(i / TICKS, RADIUS - length)}`;
const TICK_PATHS = Array.from({ length: TICKS + 1 }, (_, i) => (i % 3 ? `<path class="tick" d="${tick(i, 8)}"/>` : `<path class="tick main" d="${tick(i, 14)}"/>`)).join('');

const scaleLabels = (max) => [0, 0.25, 0.5, 0.75, 1].map((share) => {
  const [x, y] = onArc(share, RADIUS - 32).split(' ');
  return `<text x="${x}" y="${Number(y) + 6}">${max * share}</text>`;
}).join('');

const dial = (name) => `
  <svg viewBox="0 0 224 224" role="img" aria-label="${esc(t().svcMeter(name))}">
    <rect class="case" x="1" y="1" width="222" height="222" rx="3"/><rect class="plate" x="14" y="14" width="196" height="196"/>
    <path class="arc" d="${arc(0, 1)}"/><path class="limit" d="${arc(RED_FROM / TICKS, 1)}"/>${TICK_PATHS}
    <g class="scale-labels"></g><text class="unit" x="42" y="46">ms</text>
    <path class="needle" d="M190 181L44 178.8V177.2L190 175Z"/><path class="cover" d="M210 146V210H146A64 64 0 0 1 210 146Z"/><circle class="hub" cx="${HUB}" cy="${HUB}" r="7"/>
  </svg>`;

const meterHtml = (s, i) => {
  const url = safeUrl(s.url);
  return `
  <div class="meter raster ${placeOf(s).color}" data-tap="s${i}" data-kind="svc">
    ${dial(s.name)}
    <h3>${esc(s.name)}</h3>
    <p class="label">${esc(loc({ de: s.descDe, en: s.descEn }))}</p>
    <p class="meter-state"><i class="lamp"></i><span></span></p>
    ${url && `<a class="key" href="${esc(url)}" target="_blank" rel="noopener" aria-label="${esc(`${s.name}: ${t().open}`)}">${t().open}</a>`}
  </div>`;
};

export function renderServices() {
  // Alle am selben Standort: dessen Schild und Farbe, sonst stehen alle Namen drauf
  const used = [...new Set((services.length ? services : [{}]).map(placeOf))];
  Object.assign($('services-feeder'), {
    className: used.length === 1 ? `feeder ${used[0].color}` : 'feeder',
    textContent: used.map((place) => loc(place.name)).join(' + '),
  });
  const grid = $('services-grid');
  grid.classList.toggle('few', services.length <= 2);
  grid.style.setProperty('--n', services.length);
  grid.innerHTML = services.length
    ? `${services.map(meterHtml).join('')}<figure class="recorder"><div class="paper" id="recorder"></div><figcaption class="label" id="recorder-caption"></figcaption></figure>` : '';
  paintMeters();
  paintSummary();
  relayout(); // zeichnet auch den Schreiber
}

function paintMeters() {
  const max = currentScale();
  services.forEach((s, i) => {
    const { status, ms } = svcState[i];
    const el = $('services-grid').children[i];
    el.dataset.state = status;
    el.querySelector('.lamp').className = lampClass(status, true);
    el.querySelector('.meter-state span').textContent = { online: `${t().online}, ${ms} ms`, offline: t().noAnswer }[status] ?? t().checking;
    // Ohne Antwort liegt der Zeiger knapp unter null am Anschlag
    el.querySelector('.needle').style.transform = `rotate(${status === 'offline' ? -4 : Math.min(1, (ms ?? 0) / max) * 90}deg)`;
    const labels = el.querySelector('.scale-labels');
    if (labels.dataset.max !== String(max)) { labels.innerHTML = scaleLabels(max); labels.dataset.max = max; }
  });
  if (services.length) $('recorder-caption').textContent = caption();
}

function summaryText() {
  if (!services.length) return '';
  if (!checkedAt.svc) return t().checking;
  const online = svcState.filter((s) => s.status === 'online').length;
  return `${t().svcSummary(services.length, online)} ${t().checkedAt(timeStr(checkedAt.svc))}`;
}
const paintSummary = () => { $('services-summary').textContent = summaryText(); };

// --- Schreiber ---
// Linie durch die Messwerte. Ausfälle (null) unterbrechen sie, h0 zeichnet einzelne Punkte.
export const tracePath = (values, x, y) => values.map((value, i) => {
  if (value == null) return '';
  const point = `${+x(i).toFixed(1)} ${+y(value).toFixed(1)}`;
  return values[i - 1] == null ? `M${point}h0` : `L${point}`;
}).join('');

// Beschriftungen auf mindestens gap Abstand schieben, keine tiefer als max. Reihenfolge der Liste bleibt.
export function spread(positions, gap, max) {
  const out = [...positions];
  const order = out.map((_, i) => i).sort((a, b) => out[a] - out[b]);
  order.forEach((i, k) => { if (k) out[i] = Math.max(out[i], out[order[k - 1]] + gap); });
  let limit = max;
  for (const i of order.reverse()) { out[i] = Math.min(out[i], limit); limit = out[i] - gap; }
  return out;
}

const PENS = 4; // so viele Stiftfarben kennt das CSS
const LABEL_GAP = 18;

function recorderSvg(width, height) {
  const left = 42, top = 26, bottom = height - 26;
  const right = width - Math.min(width * 0.35, 24 + 8 * Math.max(...services.map((s) => s.name.length)));
  const max = currentScale();
  const step = (right - left) / (HISTORY_MAX - 1);
  const y = (ms) => bottom - (bottom - top) * Math.min(1, ms / max);

  let paper = '';
  for (let i = 0; i <= TICKS; i++) {
    const at = y((max / TICKS) * i), main = i % 4 === 0;
    paper += `<path class="rule${main ? ' main' : ''}" d="M${left} ${at}H${right}"/>${main ? `<text class="ms" x="${left - 7}" y="${at + 5}">${(max / TICKS) * i}</text>` : ''}`;
  }
  for (let i = 0; i < HISTORY_MAX; i += 3) paper += `<path class="rule" d="M${left + step * i} ${top}V${bottom}"/>`;
  for (let x = 12; x < width; x += 18) paper += `<circle class="hole" cx="${x}" cy="8" r="3.2"/><circle class="hole" cx="${x}" cy="${height - 8}" r="3.2"/>`;

  const labels = spread(services.map((s) => y(historyOf(s).at(-1) ?? 0)), LABEL_GAP, bottom);
  const pens = services.map((s, n) => {
    const values = historyOf(s), last = values.at(-1);
    const x = (i) => right - step * (values.length - 1 - i); // die neueste Messung steht immer rechts
    const gaps = values.map((v, i) => (v == null ? `M${x(i).toFixed(1)} ${bottom}v-8` : '')).join('');
    return `<g class="pen${n % PENS}"><path class="gap" d="${gaps}"/><path class="trace" d="${tracePath(values, x, y)}"/>
      ${last == null ? '' : `<circle cx="${right}" cy="${y(last).toFixed(1)}" r="4.5"/>`}<text x="${right + 12}" y="${labels[n] + 5}">${esc(s.name)}</text></g>`;
  });
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(t().svcHistory)}">${paper}${pens.join('')}</svg>`;
}

function caption() {
  const count = Math.max(...services.map((s) => historyOf(s).length));
  if (!count) return '';
  const averages = services.map((s) => {
    const measured = historyOf(s).filter((v) => v != null);
    return `${s.name} ${measured.length ? `${Math.round(measured.reduce((a, b) => a + b) / measured.length)} ms` : '–'}`;
  });
  return t().svcCaption(count, averages.join(', '));
}

// Braucht die echte Breite, deshalb läuft das mit jedem Ausmessen der Wand.
// Die Höhe steht im CSS, damit sich dabei nichts darunter verschiebt.
function paintRecorder() {
  const el = $('recorder');
  if (el) el.innerHTML = recorderSvg(Math.max(240, el.clientWidth), el.clientHeight);
}
onLayout(paintRecorder);

// --- Prüfen ---
export async function checkService(i) {
  const { name, url } = services[i];
  const start = performance.now();
  try {
    await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(4000) });
    svcState[i] = { status: 'online', ms: Math.round(performance.now() - start) };
  } catch {
    svcState[i] = { status: 'offline', ms: null };
  }
  trends[name] = pushHistory(trends[name] ?? [], svcState[i].ms, HISTORY_MAX);
  session.setJson(HISTORY_KEY, trends);
  paintMeters();
  paintSummary();
  emit('status');
}

export async function refreshServices() {
  await Promise.all(services.map((_, i) => checkService(i)));
  checkedAt.svc = new Date();
  paintSummary();
  emit('status');
}
