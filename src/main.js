import './styles/base.css';
import './styles/plant.css';
import './styles/works.css';
import './styles/manual.css';
import { store, session, reduceMotion } from './util.js';
import { applyTranslations, onLangChange, initLangToggle, refreshTimes } from './i18n.js';
import { renderHero, greetConsole } from './modules/hero.js';
import { initCopyButtons } from './modules/copy.js';
import { initWall } from './modules/wall.js';
import { initWires } from './modules/wires.js';
import { renderOverview, initOverview } from './modules/overview.js';
import { renderHardware } from './modules/hardware.js';
import { renderServices, refreshServices, SERVICE_REFRESH_MS } from './modules/services.js';
import { renderMinecraft, refreshMinecraft, MC_REFRESH_MS } from './modules/minecraft.js';
import { renderProjects, loadProjects, scheduleRotation } from './modules/projects.js';
import { GH_REFRESH_MS } from './modules/github.js';
import { renderSocials } from './modules/socials.js';
import { renderNowPlaying, updateNowPlaying, NP_REFRESH_MS } from './modules/nowplaying.js';
import { initSectionObserver } from './modules/sections.js';
import { initDrawer } from './modules/drawer.js';
import { initShell } from './modules/shell.js';
import { runBootSequence } from './modules/bootseq.js';
import { bootMode } from './modules/bootlogic.js';
import { initHelpbot } from './helpbot/launcher.js';
import { setTheme } from './modules/theme.js';
import { initKonami } from './modules/konami.js';
import { initFsCommands } from './fs/commands.js';
import { initFun } from './fun/index.js';
import { initAchievements } from './achievements/ui.js';

// =================================================================
// START
// =================================================================
// Gespeichertes Aussehen zuerst (noch bevor jemand auf Ereignisse hört, damit es keinen Erfolg auslöst)
setTheme(store.get('theme'));
document.documentElement.classList.toggle('crt', store.get('crt') === '1');

onLangChange(renderOverview, renderMinecraft, renderServices, renderHardware, renderProjects, renderSocials, renderNowPlaying);

initLangToggle();
initCopyButtons();
initDrawer();
initShell();
initFsCommands();
initFun();
initHelpbot();
initKonami();
initAchievements();
initOverview();
initWires();

renderHero();
greetConsole();
applyTranslations();
initWall();
initSectionObserver();

const firstChecks = Promise.all([refreshServices(), refreshMinecraft()]);
updateNowPlaying();
loadProjects();
scheduleRotation();

// Der Skin-Viewer bringt three.js mit und kommt deshalb erst, wenn die Seite steht
import('./modules/skin.js').then((m) => m.initSkinViewer()).catch((e) => console.warn('Skin-Viewer:', e));

const mode = bootMode({ seen: store.get('bootSeen') === '1', sessionBooted: session.get('booted') === '1', reduceMotion });
runBootSequence(mode, { ready: firstChecks });

// Regelmäßig auffrischen, aber nur solange der Tab sichtbar ist. Beim Zurückkommen sofort nachholen.
function poll(fn, ms) {
  let last = Date.now();
  const run = () => {
    if (document.hidden || Date.now() - last < ms - 500) return;
    last = Date.now();
    fn();
  };
  setInterval(run, ms);
  document.addEventListener('visibilitychange', run);
}
poll(refreshServices, SERVICE_REFRESH_MS);
poll(refreshMinecraft, MC_REFRESH_MS);
poll(updateNowPlaying, NP_REFRESH_MS);
poll(loadProjects, GH_REFRESH_MS);
poll(refreshTimes, 60000);
