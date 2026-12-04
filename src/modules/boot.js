import { $, reduceMotion } from '../util.js';

// =================================================================
// BOOT — "whoami" wird beim ersten Besuch pro Sitzung getippt
// =================================================================
export function boot() {
  let seen = false;
  try { seen = sessionStorage.getItem('booted') === '1'; } catch {}
  if (reduceMotion || seen) return;
  try { sessionStorage.setItem('booted', '1'); } catch {}

  const root = document.documentElement;
  const cmdEl = $('boot-cmd');
  const word = 'whoami';
  let n = 0;
  root.classList.add('booting');
  cmdEl.textContent = '~$ ';

  let revealed = false;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    cmdEl.textContent = `~$ ${word}`;
    root.classList.add('printing');
    root.classList.remove('booting');
    // Banner Zeile für Zeile ausgeben, danach den Rest
    const steps = [...document.querySelectorAll('.banner .row'), ...document.querySelectorAll('.after-banner')];
    steps.forEach((el, i) => setTimeout(() => {
      el.classList.add('shown');
      if (i === steps.length - 1) root.classList.remove('printing');
    }, i * 50));
  };
  const safety = setTimeout(reveal, 2500); // falls etwas hängt, nie leer bleiben

  setTimeout(function type() {
    if (n < word.length) {
      cmdEl.textContent = `~$ ${word.slice(0, ++n)}`;
      setTimeout(type, 55 + Math.random() * 45);
    } else {
      setTimeout(() => { clearTimeout(safety); reveal(); }, 180);
    }
  }, 250);
}
