import { $, esc } from '../util.js';
import { L, loc } from '../i18n.js';
import { devices, placeOf } from './places.js';
import { kindOf, numberParts, drawing } from './drawings.js';
import { relayout } from './wall.js';

// =================================================================
// TECHNIK — jedes Gerät als Schnittzeichnung mit nummerierter Teileliste
// Besondere Felder: "Storage" trennt Laufwerke mit "/", "Guests" zeigt pro Gast ein Schild
// ("Docker (VM), Pi-hole (LXC)", die Art steht in der Klammer). Alles andere ist normaler Text.
// =================================================================
const PER_ROW = 3; // Geräte pro Zeile, wie im CSS

const LABELS = { storage: ['Speicher', 'Storage'], guests: ['Gäste', 'Guests'], extern: ['Extern', 'External'], external: ['Extern', 'External'] };
const labelOf = (label) => L(...(LABELS[label.toLowerCase()] ?? [label, label]));

function guest(text) {
  const [, name = text.trim(), type] = text.match(/^\s*(.+?)\s*\((.+)\)\s*$/) ?? [];
  return `<span class="guest">${type ? `<i>${esc(type)}</i> ` : ''}${esc(name)}</span>`;
}

function specValue({ label, value }) {
  if (/^storage$/i.test(label)) return value.split('/').map((disk) => `<span class="disk">${esc(disk.trim())}</span>`).join(' ');
  if (/^guests$/i.test(label)) return value.split(',').map(guest).join(' ');
  return esc(value);
}

// tag: Schild des Standorts über der Zeichnung, leer bei den weiteren Geräten desselben Standorts
export function machine(device, tag = '') {
  const { specs = [] } = device, kind = kindOf(device);
  const { numbers, callouts } = numberParts(specs, kind);
  const rows = specs.map((spec, i) => `
        <tr><td class="pos" aria-hidden="true">${numbers[i] ? `<b>${numbers[i]}</b>` : ''}</td><th scope="row">${esc(labelOf(spec.label))}</th><td>${specValue(spec)}</td></tr>`).join('');
  return `
    <article class="machine raster ${placeOf(device).color}">
      <div class="place">${tag}</div>
      <div class="drawing">${drawing(kind, callouts)}</div>
      <div class="machine-text">
        <h3>${esc(device.name ?? device.title)}</h3>
        <p>${esc(loc(device.desc ?? device.intro))}</p>
        <table class="parts"><tbody>${rows}</tbody></table>
      </div>
    </article>`;
}

export function renderHardware() {
  $('hardware-list').innerHTML = devices.map((device, i) => {
    const place = placeOf(device);
    const starts = i % PER_ROW === 0 || placeOf(devices[i - 1]) !== place;
    return machine(device, starts ? `<span class="feeder ${place.color}">${esc(loc(place.name))}</span>` : '');
  }).join('');
  relayout();
}
