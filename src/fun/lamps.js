// =================================================================
// LAMPENFELD — runde Lampen auf einem Canvas. Darauf laufen Snake, der Donut und in den Pausen die Uhr.
// Das Gehäuse ist in jedem Theme dunkel, deshalb feste Farben.
// =================================================================
export const COLS = 24, ROWS = 14;
export const LAMP = { off: '#33413d', white: '#fffbe8', amber: '#ffcf3d', green: '#3ddc84', red: '#ff5a45' };
const WIDTH = 816;

// Gibt eine Funktion zurück, die alle Lampen zeichnet: colorAt(x, y) liefert die Farbe oder nichts (= aus)
export function lampField(canvas, cols = COLS, rows = ROWS) {
  const cell = WIDTH / cols;
  Object.assign(canvas, { width: WIDTH, height: cell * rows });
  const ctx = canvas.getContext('2d');
  return (colorAt) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const color = colorAt(x, y);
        ctx.fillStyle = color || LAMP.off;
        ctx.beginPath();
        ctx.arc((x + 0.5) * cell, (y + 0.5) * cell, cell * (color ? 0.38 : 0.27), 0, 7);
        ctx.fill();
      }
    }
  };
}

// --- Uhr: vier Ziffern zu 4 x 7 Lampen, darunter die Sekunden als Reihe ---
// Pro Ziffer sieben Zeilen, jede Hexziffer steht für vier Lampen
const DIGITS = ['6999996', '2622227', '691248f', 'e11611e', '1359f11', 'f8e1196', '688e996', 'f122444', '6996996', '6997116'];
const DIGIT_X = [1, 6, 14, 19];
const TOP = 2, SECONDS_Y = 11;

export function clockLamps(date) {
  const digits = [date.getHours(), date.getMinutes()].map((n) => String(n).padStart(2, '0')).join('');
  const lit = new Set();
  [...digits].forEach((digit, i) => [...DIGITS[digit]].forEach((row, y) => {
    for (let x = 0; x < 4; x++) if (parseInt(row, 16) & (8 >> x)) lit.add(`${DIGIT_X[i] + x},${TOP + y}`);
  }));
  for (const y of [1, 2, 4, 5]) for (const x of [11, 12]) lit.add(`${x},${TOP + y}`);
  const seconds = Math.floor((date.getSeconds() * COLS) / 60);
  return (x, y) => {
    if (y === SECONDS_Y) return x < seconds ? LAMP.green : '';
    return lit.has(`${x},${y}`) ? LAMP.amber : '';
  };
}
