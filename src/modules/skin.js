import * as skinview3d from 'skinview3d';
import CONFIG from '../config.js';
import { $, reduceMotion } from '../util.js';
import { emit } from '../events.js';

// =================================================================
// SKIN VIEWER — Skin drehbar per Maus/Touch
// =================================================================
const SKIN_IGN = String(CONFIG.skin).trim();

export function initSkinViewer() {
  // Unterschrift unter dem Skin: Name anzeigen, UUIDs nicht
  const isUuid = /^[0-9a-f]{32}$/i.test(SKIN_IGN.replace(/-/g, ''));
  const ign = document.querySelector('.avatar-ign');
  if (isUuid) ign.remove(); else ign.textContent = SKIN_IGN;
  $('skin-canvas').setAttribute('aria-label', `Minecraft-Skin${isUuid ? '' : ' von ' + SKIN_IGN}`);
  try {
    const canvas = $('skin-canvas');
    const skinViewer = new skinview3d.SkinViewer({ canvas, width: 150, height: 210 });
    skinViewer.zoom = 1.00;

    const skinControls = skinViewer.controls || skinview3d.createOrbitControls(skinViewer);
    skinControls.enableRotate = true;
    skinControls.enableZoom = true;
    skinControls.enablePan = false;
    skinControls.autoRotate = !reduceMotion;
    skinControls.autoRotateSpeed = 1.2;

    const idle = () => skinview3d.IdleAnimation ? new skinview3d.IdleAnimation() : null;
    skinViewer.animation = idle();

    // Skin-Quellen der Reihe nach probieren (mc-heads liefert manchmal nur Steve aus)
    const skinId = encodeURIComponent(SKIN_IGN.replace(/-/g, ''));
    const skinSources = [
      `https://minotar.net/skin/${skinId}`,
      `https://mc-heads.net/skin/${skinId}`,
      'https://minotar.net/skin/MHF_Steve',
    ];
    (async () => {
      for (const url of skinSources) {
        try { await skinViewer.loadSkin(url); return; } catch {}
      }
    })();

    // Klick (ohne Ziehen) = winken
    let down = null, waveTimer = null;
    canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointerup', (e) => {
      if (!down || !skinview3d.WaveAnimation) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 5) return;
      skinViewer.animation = new skinview3d.WaveAnimation('right');
      emit('skin:wave');
      clearTimeout(waveTimer);
      waveTimer = setTimeout(() => { skinViewer.animation = idle(); }, 2400);
    });
  } catch (e) {
    console.warn('Skin viewer konnte nicht starten:', e);
  }
}
