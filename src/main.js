import './styles/main.css';
import { $, store, initCopyButtons } from './util.js';
import { applyTranslations, onLangChange, initLangToggle } from './i18n.js';
import { renderHardware } from './modules/hardware.js';
import { renderServices, refreshServices, SERVICE_REFRESH_MS } from './modules/services.js';
import { renderMinecraft, refreshMinecraft, MC_REFRESH_MS } from './modules/minecraft.js';
import { renderProjects, loadProjects, scheduleRotation } from './modules/projects.js';
import { renderSocials } from './modules/socials.js';
import { renderNowPlaying, updateNowPlaying } from './modules/nowplaying.js';
import { initSkinViewer } from './modules/skin.js';
import { initSectionObserver } from './modules/sections.js';
import { initShell, boot } from './modules/shell.js';
import { initHelpbot } from './modules/helpbot.js';
import { setTheme } from './modules/theme.js';
import { initKonami } from './modules/matrix.js';
import { initFsCommands } from './fs/commands.js';
import { initAchievements } from './achievements/ui.js';

// =================================================================
// START
// =================================================================
// Nach einem Sprachwechsel neu zeichnen (Reihenfolge wie bisher)
onLangChange(renderProjects);
onLangChange(renderHardware);
onLangChange(renderServices);
onLangChange(renderMinecraft);
onLangChange(renderSocials);
onLangChange(renderNowPlaying);

initLangToggle();
initCopyButtons();
initShell();
initFsCommands();
initHelpbot();
initKonami();
initAchievements();

$('year').textContent = new Date().getFullYear();
if (store.get('theme') && store.get('theme') !== 'green') setTheme(store.get('theme'));
if (store.get('crt') === '1') document.documentElement.classList.add('crt');
boot();
applyTranslations();
initSectionObserver();
initSkinViewer();

refreshServices();
refreshMinecraft();
updateNowPlaying();
loadProjects();
scheduleRotation();

setInterval(() => { if (!document.hidden) refreshServices(); }, SERVICE_REFRESH_MS);
setInterval(() => { if (!document.hidden) refreshMinecraft(); }, MC_REFRESH_MS);
setInterval(updateNowPlaying, 15000);
