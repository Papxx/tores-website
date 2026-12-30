// =================================================================
// SPRACHE — Text vereinheitlichen und Wörter trotz Tippfehlern erkennen (reine Funktionen)
// =================================================================
export const norm = (str) => String(str ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
// Nur Buchstaben und Ziffern, mit Leerzeichen am Rand: so lassen sich ganze Wörter per includes() suchen
export const flat = (str) => ` ${norm(str).replace(/[^a-z0-9]+/g, ' ').trim()} `;
export const tokenize = (str) => flat(str).split(' ').filter(Boolean);

// Damerau-Levenshtein mit Abbruch, für Tippfehler wie "minecaft" oder "harware"
export function editDistance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    if (Math.min(...d[i]) > max) return max + 1;
  }
  return d[a.length][b.length];
}

// 3 = exakt, 2.5 = Wortanfang ("projekte" -> "projekt"), 2 = Tippfehler, 0 = kein Treffer
export function tokenHit(tk, word) {
  if (tk === word) return 3;
  if (word.length >= 4 && tk.length > word.length && tk.startsWith(word)) return 2.5;
  if (word.length >= 5 && tk.length >= 4) {
    const max = word.length >= 8 ? 2 : 1;
    if (editDistance(tk, word, max) <= max) return 2;
  }
  return 0;
}

// Kommt ein Name (Server, Maschine, Service, Repo) in der Frage vor?
export function aliasHit(tokens, qflat, alias) {
  const a = flat(alias).trim();
  if (!a) return false;
  if (a.includes(' ')) return qflat.includes(` ${a} `);
  return tokens.some((tk) => tk === a || (a.length >= 5 && (tk.startsWith(a) || editDistance(tk, a, 1) <= 1)));
}
