import { $, session, hasKeyboard } from '../util.js';

// =================================================================
// AUSKUNFT, STARTER — die Taste am Pult und der Hinweis darüber
// Der Chat selbst (chat.js) wird erst beim ersten Öffnen nachgeladen.
// =================================================================
export const HELP_STORE = 'help-chat-v2';
const TEASER_AFTER_MS = 7000;

// Fenster zeigen oder verstecken (die Taste leuchtet über aria-expanded)
export function setPanel(open) {
  $('help-panel').hidden = !open;
  $('help-fab').setAttribute('aria-expanded', String(open));
}

const hideTeaser = () => { $('help-teaser').hidden = true; };

let chat = null;
function loadChat() {
  chat ??= import('./chat.js').catch((e) => { chat = null; throw e; }); // nach einem Fehler neu versuchen
  return chat;
}
const preload = () => loadChat().catch(() => {});

// Das Fenster geht sofort auf, der Inhalt folgt, sobald der Chat geladen ist
async function open() {
  hideTeaser();
  setPanel(true);
  if (hasKeyboard()) $('help-input').focus();
  try {
    (await loadChat()).openHelp();
  } catch (e) {
    console.warn('Hilfe-Bot:', e);
    setPanel(false);
    $('help-fab').focus();
  }
}

export function initHelpbot() {
  const fab = $('help-fab');
  fab.addEventListener('pointerenter', preload, { once: true });
  fab.addEventListener('focus', preload, { once: true });
  fab.addEventListener('click', () => { if ($('help-panel').hidden) open(); else setPanel(false); });
  $('help-teaser-open').addEventListener('click', open);
  $('help-teaser-close').addEventListener('click', hideTeaser);

  // Kurzer Hinweis über der Taste, einmal pro Sitzung
  setTimeout(() => {
    if (session.get('help-teased') === '1' || session.get(HELP_STORE) || !$('help-panel').hidden) return;
    session.set('help-teased', '1');
    $('help-teaser').hidden = false;
  }, TEASER_AFTER_MS);
}
