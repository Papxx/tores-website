import { $, reduceMotion } from '../util.js';
import { on } from '../events.js';
import { wall, onLayout, relayout } from './wall.js';

// =================================================================
// LEITUNGEN — werden aus der Lage der Schilder berechnet, deshalb passen sie bei jeder Breite.
//
// Das HTML sagt, was dranhängt: [data-tap] ist ein Abgang (Server oder Dienst), data-state sein Zustand
// (online, offline, checking), c0 bis c3 die Farbe des Standorts. Gezeichnet wird in #wires, hinter allem.
// =================================================================
const TRUNK_NARROW = 0.5; // Hauptleitung auf schmalen Bildschirmen, in Steinen vom linken Rand
const MAX_DOTS = 12;      // mehr Spieler pro Server wären nur noch Gewimmel

const ways = {};          // Abgang → Weg von "Du" bis dorthin, für Punkte und Aufleuchten
let lit = null;           // Abgang, dessen Weg gerade leuchtet
let booting = null;       // während des Starts: Abgänge, die schon unter Spannung stehen
const drawnState = {};    // damit sich ein Schalter bewegt, statt zu springen

const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const colorOf = (el) => /\bc\d\b/.exec(el?.className)?.[0] ?? 'ink';
const isLive = (el) => el.dataset.state === 'online' && (!booting || booting.has(el.dataset.tap));

export function setBooting(tapIds) {
  booting = tapIds;
  relayout();
}

// --- Geometrie ---
let origin;
function box(el) {
  const r = el.getBoundingClientRect();
  const l = r.left - origin.left, t = r.top - origin.top;
  return { l, t, r: l + r.width, b: t + r.height, x: l + r.width / 2, y: t + r.height / 2 };
}
const mid = (v) => (Math.floor(v / wall.tile) + 0.5) * wall.tile; // Mitte des Steins, in dem v liegt
const midY = (v) => (wall.narrow ? v : mid(v));

// Elemente nach Zeilen gruppieren: [{ top, items: [{ el, box }] }]
function rowsOf(els) {
  const rows = [];
  for (const el of els) {
    const item = { el, box: box(el) };
    const row = rows.find((r) => Math.abs(r.top - item.box.t) < 4);
    if (row) row.items.push(item); else rows.push({ top: item.box.t, items: [item] });
  }
  return rows.sort((a, b) => a.top - b.top);
}

// --- Zeichenblatt: erst Leitungen, dann Knoten, zuletzt die Schalter ---
let lines, nodes, switches;
function line(d, color = 'ink', live = true) {
  lines.push(`<path class="casing" d="${d}"/>${color === 'ink' ? '' : `<path class="wire ${live ? color : 'dead'}" d="${d}"/>`}`);
}
const node = (x, y) => nodes.push(`<circle class="node" cx="${x}" cy="${y}" r="8"/>`);

// Trenner: Schaltmesser zwischen zwei Kontakten, offen heißt aus
const switchClass = (state, kind) => `switch${state === 'offline' ? ' open' : ''}${state === 'offline' && kind === 'svc' ? ' fault' : ''}`;
function breaker(x, y, upright, el, color) {
  const n = Math.min(wall.tile * 1.5, 46);
  const { tap, kind, state } = el.dataset;
  const key = `${tap} ${switches.length}`;
  const cls = `${color}${isLive(el) ? '' : ' cold'}`;
  switches.push(`<g class="${switchClass(drawnState[key] ?? state, kind)} ${cls}" data-key="${key}" data-next="${switchClass(state, kind)} ${cls}" transform="translate(${x} ${y})${upright ? ' rotate(90)' : ''}">
    <rect class="gap" y="-7" width="${n}" height="14"/><g class="blade"><path class="casing" d="M0 0H${n}"/><path class="wire" d="M0 0H${n}"/></g><circle r="6.5"/><circle cx="${n}" r="6.5"/></g>`);
  drawnState[key] = state;
}

// --- Übersicht: jeder Standort ist ein Strang, seine Abgänge hängen an einer Sammelschiene ---
function drawStrand(strand, trunk, you) {
  const { tile, narrow } = wall;
  const color = colorOf(strand);
  const source = box(strand.querySelector('.source'));
  const y = midY(source.y);
  const first = !narrow && source.t < you.b; // steht "Du" in derselben Zeile, geht es direkt nach rechts
  line(first ? `M${you.r - 2} ${y}H${source.l}` : `M${trunk} ${y}H${source.l}`);
  if (!first) node(trunk, y);
  const start = first ? `M${you.r} ${y}` : `M${trunk} ${you.b}V${y}`;
  const taps = all('.tap', strand);
  if (!taps.length) return;
  const hangs = strand.classList.contains('hangs');

  if (narrow) {
    const riser = tile * 2;
    line(`M${riser} ${source.b}V${box(taps.at(-1)).y}`, color);
    for (const el of taps) {
      const tap = box(el), device = !el.dataset.tap;
      line(`M${riser} ${tap.y}H${tap.l}`, color, device || isLive(el));
      node(riser, tap.y);
      if (device) continue;
      breaker(riser + tile * 0.35, tap.y, false, el, color);
      ways[el.dataset.tap] = `${start}H${riser}V${tap.y}H${tap.l}`;
    }
    return;
  }

  // Breit: pro Zeile eine Sammelschiene, weitere Zeilen speist eine Steigleitung neben dem Schild
  const riser = mid(source.r + tile / 2);
  let above = y;
  rowsOf(taps).forEach(({ top, items }, k) => {
    const bus = k === 0 ? y : mid(hangs ? top - tile * 2.5 : items[0].box.y);
    const end = items.at(-1).box;
    const stop = hangs ? mid(end.x) : end.l;
    line(k === 0 ? `M${source.r} ${y}H${stop}` : `M${riser} ${above}V${bus}H${stop}`, color);
    if (k > 0) node(riser, above);
    above = bus;
    if (!hangs) return;
    for (const { el, box: tap } of items) {
      const x = mid(tap.x), device = !el.dataset.tap;
      line(`M${x} ${bus}V${tap.t}`, color, device || isLive(el));
      node(x, bus);
      if (device) continue;
      breaker(x, bus + tile * 0.5, true, el, color);
      ways[el.dataset.tap] = `${start}H${k ? `${riser}V${bus}H${x}` : x}V${tap.t}`;
    }
  });
}

// --- Bereiche ---
function drawMinecraft(trunk) {
  const { tile, narrow } = wall;
  const feeder = $('minecraft-feeder'), tag = box(feeder), color = colorOf(feeder), y = midY(tag.y);
  line(`M${trunk} ${y}H${tag.l}`);
  node(trunk, y);
  const rows = all('.mc-server').map((el) => ({ el, name: box(el.querySelector('.mc-name')) }));
  if (!rows.length) return;
  const riser = narrow ? tile * 1.75 : mid(tag.x);
  line(`M${riser} ${tag.b - 2}V${Math.max(...rows.map((r) => midY(r.name.y)))}`, color);
  for (const { el, name } of rows) {
    const at = midY(name.y);
    line(`M${riser} ${at}H${name.l - 12}`, color, isLive(el));
    node(riser, at);
    breaker(riser + tile * (narrow ? 0.35 : 0.5), at, false, el, color);
  }
}

function drawServices(trunk) {
  const { tile, narrow } = wall;
  const feeder = $('services-feeder'), tag = box(feeder), color = colorOf(feeder), y = midY(tag.y);
  line(`M${trunk} ${y}H${tag.l}`);
  node(trunk, y);
  const meters = all('.meter');
  const faces = rowsOf(meters.map((el) => el.querySelector('svg')));
  const riser = narrow ? tile * 1.75 : mid(tag.r + tile / 2);
  let above = narrow ? tag.b - 2 : y;
  faces.forEach(({ top, items }, k) => {
    const bus = narrow ? top - tile * 0.55 : k ? mid(top - tile * 1.5) : y;
    const x = (item) => (narrow ? item.box.x : mid(item.box.x));
    line(!narrow && k === 0 ? `M${tag.r - 2} ${y}H${x(items.at(-1))}` : `M${riser} ${above}V${bus}H${x(items.at(-1))}`, color);
    if (k > 0) node(riser, above);
    above = bus;
    for (const item of items) {
      const meter = item.el.closest('.meter');
      const own = color === 'ink' ? colorOf(meter) : color;
      line(`M${x(item)} ${bus}V${item.box.t + 2}`, own, isLive(meter));
      node(x(item), bus);
      if (item.box.t - bus > tile * 1.9) breaker(x(item), bus + tile * 0.25, true, meter, own);
    }
  });
}

// Geräte: das Standortschild steht über dem ersten Gerät, die anderen hängen an derselben Leitung
function drawHardware(trunk) {
  if (wall.narrow) return;
  for (const { items } of rowsOf(all('.machine'))) {
    const tags = items.filter(({ el }) => el.querySelector('.feeder')).map(({ el }) => box(el.querySelector('.feeder')));
    if (!tags.length) continue;
    const y = mid(tags[0].y);
    line(`M${trunk} ${y}H${tags.at(-1).l}`);
    node(trunk, y);
    let tag = null;
    for (const { el } of items) {
      if (el.querySelector('.feeder')) tag = box(el.querySelector('.feeder'));
      const svg = el.querySelector('.drawing svg'), art = box(svg);
      const [inX, inY] = svg.dataset.inlet.split(',').map(Number);
      const scale = (art.r - art.l) / svg.viewBox.baseVal.width;
      const x = mid(art.l + inX * scale), end = art.t + inY * scale;
      line(x < tag.r ? `M${x} ${tag.b - 2}V${end}` : `M${tag.r - 2} ${y}H${x}V${end}`, colorOf(el));
    }
  }
}

function drawProjects(trunk) {
  for (const track of all('.track')) {
    const t = box(track);
    line(`M${trunk} ${midY(t.y)}H${t.r + 13}`);
    node(trunk, midY(t.y));
  }
}

function drawSocials(trunk) {
  for (const { items } of rowsOf(all('.social'))) {
    const y = midY(items[0].box.y);
    line(`M${trunk} ${y}H${items.at(-1).box.l}`);
    node(trunk, y);
  }
}

// Hauptleitung von "Du" bis zur Erdung in der Fußzeile
function drawTrunk(trunk, you) {
  const end = box($('ground')).y;
  line(`M${trunk} ${you.b - 2}V${end}`);
  lines.push(`<path class="earth" d="M${trunk - 14} ${end}h28M${trunk - 9} ${end + 9}h18M${trunk - 4} ${end + 18}h8"/>`);
}

function draw() {
  const youEl = $('you');
  if (!youEl) return;
  origin = $('wall').getBoundingClientRect();
  lines = []; nodes = []; switches = [];
  const you = box(youEl);
  const trunk = wall.narrow ? wall.tile * TRUNK_NARROW : mid(you.x);
  drawTrunk(trunk, you);
  all('.strand').forEach((strand) => drawStrand(strand, trunk, you));
  drawMinecraft(trunk);
  drawServices(trunk);
  drawHardware(trunk);
  drawProjects(trunk);
  drawSocials(trunk);
  const paths = Object.entries(ways).map(([tap, d]) => `<path class="way${tap === lit ? ' lit' : ''}" data-way="${tap}" pathLength="1" d="${d}"/>`);
  $('wires').innerHTML = [...lines, ...nodes, ...switches, ...paths].join('');
  // Erst den alten Stand zeichnen, dann umlegen: so sieht man den Schalter kippen
  requestAnimationFrame(() => all('#wires [data-next]').forEach((g) => { g.setAttribute('class', g.dataset.next); }));
  drawDots();
}

// --- Fahrende Punkte: einer pro Spieler, bei Diensten bestimmt die Antwortzeit das Tempo ---
let dots = '';
function drawDots() {
  if (reduceMotion) return;
  const html = all('.tap[data-tap]').filter((el) => isLive(el) && ways[el.dataset.tap]).map((el) => {
    const { tap, kind, value } = el.dataset;
    const count = kind === 'mc' ? Math.min(MAX_DOTS, Number(value)) : 1;
    const seconds = kind === 'mc' ? 6 : Math.min(9, 0.9 + Number(value) * 0.03);
    return Array.from({ length: count }, (_, i) =>
      `<i style="offset-path:path('${ways[tap]}');animation-duration:${seconds.toFixed(1)}s;animation-delay:${(-seconds * i / count - tap.charCodeAt(1) % 7).toFixed(1)}s"></i>`).join('');
  }).join('');
  if (html !== dots) $('dots').innerHTML = dots = html;
}

// --- Aufleuchten: beim Zeigen, Ansteuern mit der Tastatur und Kopieren ---
function light(tap) {
  if (tap === lit) return;
  lit = tap;
  all('#wires .way').forEach((path) => path.classList.toggle('lit', path.dataset.way === tap));
}
const liveTap = (target) => {
  const el = target?.closest?.('[data-tap]');
  return el && isLive(el) ? el.dataset.tap : null;
};

export function initWires() {
  onLayout(draw);
  document.addEventListener('pointerover', (e) => light(liveTap(e.target)));
  document.addEventListener('focusin', (e) => light(liveTap(e.target)));
  on('copied', (button) => { const tap = liveTap(button); light(null); requestAnimationFrame(() => light(tap)); });
  // Außer Sicht stehen die Punkte still
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => $('dots').classList.toggle('paused', !entries.at(-1).isIntersecting)).observe($('plan'));
  }
}
