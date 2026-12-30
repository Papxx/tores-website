import { esc } from '../util.js';

// =================================================================
// MOTD — Minecraft-Farbcodes (§a, §l, §x§r§r§g§g§b§b) in HTML umwandeln
// Die Farben sind etwas heller als im Spiel, damit sie auf dunklem Grund lesbar bleiben.
// =================================================================
const COLORS = {
  0: '#7b8580', 1: '#6b7fe8', 2: '#46b060', 3: '#43b9b9', 4: '#e0605a', 5: '#bd72d8', 6: '#ffaa00', 7: '#aaaaaa',
  8: '#8d8d8d', 9: '#8595ff', a: '#55ff55', b: '#55ffff', c: '#ff6b6b', d: '#ff77ff', e: '#ffff55', f: '#ffffff',
};
const STYLES = { l: 'font-weight:700', o: 'font-style:italic', n: 'text-decoration:underline', m: 'text-decoration:line-through' };
const CODE = /§x((?:§[0-9a-f]){6})|§([0-9a-z])/gi;

export function motdHtml(line) {
  let color = '', styles = [], pos = 0, html = '';
  const add = (text) => {
    const css = [color && `color:${color}`, ...styles].filter(Boolean).join(';');
    if (text) html += css ? `<span style="${css}">${esc(text)}</span>` : esc(text);
  };
  for (const match of line.matchAll(CODE)) {
    add(line.slice(pos, match.index));
    pos = match.index + match[0].length;
    const code = match[2]?.toLowerCase();
    if (STYLES[code]) { styles.push(STYLES[code]); continue; }
    if (code === 'k') continue; // Zeichensalat gibt es hier nicht
    // Eine neue Farbe setzt wie im Spiel auch Fett, Kursiv usw. zurück, §r alles
    color = match[1] ? `#${match[1].replaceAll('§', '')}` : COLORS[code] ?? '';
    styles = [];
  }
  add(line.slice(pos));
  return html;
}
