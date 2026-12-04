import './styles/main.css';
import * as skinview3d from 'skinview3d';

    // #################################################################
    //  KONFIGURATION — nur hier musst du etwas ändern
    //  Einträge hinzufügen: Zeile kopieren, Werte anpassen, Komma nicht vergessen.
    //  Einträge entfernen: ganze Zeile löschen.
    // #################################################################
    const CONFIG = {

      // Dein Minecraft-Skin: Spielername ODER UUID (mit oder ohne Bindestriche)
      skin: "MHF_Steve",

      // Minecraft-Server: name = Anzeigename, host = Adresse, port = Port
      minecraftServers: [
        { name: "Survival", host: "mc.example.com", port: 25565 },
        { name: "Creative", host: "mc.example.org", port: 25565 },
      ],

      // GitHub-Projekte: werden automatisch von GitHub geladen
      //   max: wie viele Repos angezeigt werden
      //   pin: diese Repos immer zuerst zeigen (Repo-Namen)
      //   hide: diese Repos nie zeigen (Repo-Namen)
      //   showForks: geforkte Repos mit anzeigen
      //   rotateMinutes: alle X Minuten die nächsten Repos zeigen (0 = aus, gepinnte bleiben immer stehen)
      github: {
        user: "octocat",
        max: 6,
        rotateMinutes: 5,
        pin: [],
        hide: [],
        showForks: false,
      },

      // Services mit Online-Check
      services: [
        { name: "Beispiel 1", descDe: "Beispieldienst", descEn: "Sample service", url: "https://example.com" },
        { name: "Beispiel 2", descDe: "Beispieldienst", descEn: "Sample service", url: "https://example.org" },
      ],

      // Socials — url: optional (Button "öffnen"), copy: optional (was kopiert wird, sonst der handle)
      socials: [
        { platform: "Discord", handle: "max" },
        { platform: "Github",  handle: "@octocat", url: "https://github.com/octocat", copy: "https://github.com/octocat" },
      ],

      // Hardware-Blöcke: title = Überschrift (wird zu max@title), specs = Zeilen
      hardware: [
        { title: "pc", specs: [
          { label: "CPU",   value: "4 Kerne" },
          { label: "GPU",   value: "Grafikkarte" },
          { label: "RAM",   value: "16GB" },
          { label: "Board", value: "Mainboard" },
          { label: "OS",    value: "Linux" },
        ]},
        { title: "cloud", specs: [
          { label: "CPU",     value: "4 Kerne" },
          { label: "GPU",     value: "Grafikkarte" },
          { label: "RAM",     value: "16GB" },
          { label: "Storage", value: "1TB" },
          { label: "OS",      value: "Linux" },
        ]},
        { title: "zuhause", specs: [
          { label: "Host",    value: "Mini-PC" },
          { label: "CPU",     value: "4 Kerne" },
          { label: "RAM",     value: "16GB" },
          { label: "Storage", value: "1TB" },
          { label: "OS",      value: "Linux" },
          { label: "Guests",  value: "Docker" },
        ]},
      ],

      // Spotify-Proxy für "Now Playing"
      spotifyProxyUrl: "https://example.com/now-playing",
    };
    // #################################################################
    //  Ab hier nichts mehr ändern nötig
    // #################################################################
    // =================================================================
    // HELFER
    // =================================================================
    const $ = (id) => document.getElementById(id);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const safeUrl = (u) => (typeof u === 'string' && /^https:\/\//.test(u)) ? u : '';
    const store = {
      get(k) { try { return localStorage.getItem(k); } catch { return null; } },
      set(k, v) { try { localStorage.setItem(k, v); } catch {} },
    };

    // =================================================================
    // TRANSLATIONS
    // =================================================================
    const translations = {
      de: {
        skip: "Zum Inhalt springen",
        navAbout: "über mich", navProjects: "projekte", navHardware: "hardware", navServices: "services", navMinecraft: "minecraft", navSocials: "socials",
        promptProjects: "~$ ls projects/",
        promptHardware: "~$ cat hardware.txt",
        promptServices: "~$ ls services/",
        promptMinecraft: "~$ ls minecraft/",
        promptSocials: "~$ cat socials.txt",
        tagline: "Bastelt gern an Servern.",
        aboutBody: "Hi, ich bin Max. Das hier ist ein Beispieltext.",
        skinHint: "ziehen zum Drehen,<br>klicken zum Winken",
        footerHint: "<kbd>/</kbd> öffnet die Shell",
        online: "online", offline: "offline", checking: "prüfe…",
        players: (o, m) => `${o}/${m} Spieler`,
        nobody: "niemand online",
        copy: "kopieren", copied: "kopiert!", open: "öffnen",
        svcSummary: (n, on) => `insgesamt ${n}, <span class="${on === n ? 'ok' : 'bad'}">${on} online</span>`,
        mcSummary: (n, on, p) => `insgesamt ${n}, <span class="${on ? 'ok' : 'bad'}">${on} online</span>, ${p} Spieler`,
        checkedAt: (time) => `geprüft ${time}`,
        npNothing: "Gerade läuft nichts.",
        npUnavailable: "Nicht erreichbar.",
        shellPlaceholder: "help eingeben",
        shellHelp: [
          ["help", "diese Hilfe"],
          ["ls", "Bereiche auflisten"],
          ["cd <ziel>", "zu einem Bereich springen"],
          ["status", "Status aller Services und Server"],
          ["mc", "Minecraft-Adressen zum Kopieren"],
          ["lang de|en", "Sprache wechseln"],
          ["theme [name]", "Farben wechseln (green, amber, ice, mono)"],
          ["crt", "Röhrenmonitor an/aus"],
          ["snake", "Snake spielen"],
          ["matrix", "na, probier halt"],
          ["whoami, date, neofetch", ""],
          ["clear", "Ausgabe leeren"],
        ],
        projSummary: (shown, total, when, mins) => `${shown === total ? `${total} Repos` : `${shown} von ${total} Repos`}, zuletzt aktiv ${when}${mins ? `, wechselt alle ${mins} min` : ''}`,
        projNoDesc: "keine Beschreibung",
        projError: "GitHub ist gerade nicht erreichbar. Probier es später nochmal oder schau direkt vorbei:",
        projEmpty: "Noch keine öffentlichen Repos.",
        projAll: "alle auf GitHub",
        themeSet: (n) => `Theme: ${n}`,
        matrixReduced: "matrix: ist aus, weil dein System \"Bewegung reduzieren\" eingestellt hat.",
        snakeOver: (s, h, rec) => `Game over. ${s} Punkte${rec ? ', neuer Rekord!' : `, Rekord: ${h}`}`,
        snakeRunning: "snake: läuft schon",
        helpFab: "Hilfe", helpTitle: "Hilfe", helpSend: "Senden", helpClose: "Schließen", helpRestart: "Neuer Chat",
        helpSub: "Antwortet sofort, mit <span class=\"live\">Live-Daten</span>",
        helpTeaser: "Fragen zu Servern oder Projekten? Frag mich einfach.",
        helpFoot: "Bot ohne echte KI. Nichts verlässt deinen Browser.",
        helpPlaceholder: () => 'Stell eine Frage …',
        projClone: "clone",
        langBarLabel: "Sprachen nach Anzahl Repos",
        gitlogEmpty: "Keine öffentliche Aktivität in letzter Zeit.",
        gitPush: (ref) => `push nach ${ref}`,
        gitCreate: "neues Repo erstellt",
        themeList: (cur) => `Themes: ${['green', 'amber', 'ice', 'mono'].map(n => n === cur ? `[${n}]` : n).join('  ')}\nNutzung: theme <name>`,
        themeUsage: "theme: green, amber, ice oder mono",
        crtOn: "CRT-Modus an. Nochmal crt zum Ausschalten.",
        crtOff: "CRT-Modus aus.",
        snakeHelp: "Pfeiltasten/WASD, Leertaste = Pause, Esc beendet. Goldene ◆ = 3 Punkte",
        snakeScore: (s, l, h) => `Punkte: ${s}  Level: ${l}  Rekord: ${h}`,
        snakePaused: "PAUSE",
        notFound: (c) => `${c}: Befehl nicht gefunden. Tippe help.`,
        noDir: (d) => `cd: ${d}: Verzeichnis nicht gefunden`,
        sudo: "max ist nicht in der sudoers-Datei. Dieser Vorfall wird gemeldet.",
        rm: "rm: Zugriff verweigert",
        exit: "logout? Nö. Hier bleibst du.",
        langSet: "Sprache: Deutsch",
        locale: "de-DE",
      },
      en: {
        skip: "Skip to content",
        navAbout: "about", navProjects: "projects", navHardware: "hardware", navServices: "services", navMinecraft: "minecraft", navSocials: "socials",
        promptProjects: "~$ ls projects/",
        promptHardware: "~$ cat hardware.txt",
        promptServices: "~$ ls services/",
        promptMinecraft: "~$ ls minecraft/",
        promptSocials: "~$ cat socials.txt",
        tagline: "Likes to tinker with servers.",
        aboutBody: "Hi, I'm Max. This is sample text.",
        skinHint: "drag to rotate,<br>click to wave",
        footerHint: "<kbd>/</kbd> opens the shell",
        online: "online", offline: "offline", checking: "checking…",
        players: (o, m) => `${o}/${m} players`,
        nobody: "nobody online",
        copy: "copy", copied: "copied!", open: "open",
        svcSummary: (n, on) => `total ${n}, <span class="${on === n ? 'ok' : 'bad'}">${on} online</span>`,
        mcSummary: (n, on, p) => `total ${n}, <span class="${on ? 'ok' : 'bad'}">${on} online</span>, ${p} players`,
        checkedAt: (time) => `checked ${time}`,
        npNothing: "Nothing playing right now.",
        npUnavailable: "Unavailable.",
        shellPlaceholder: "type help",
        shellHelp: [
          ["help", "show this help"],
          ["ls", "list sections"],
          ["cd <target>", "jump to a section"],
          ["status", "status of all services and servers"],
          ["mc", "Minecraft addresses to copy"],
          ["lang de|en", "switch language"],
          ["theme [name]", "switch colors (green, amber, ice, mono)"],
          ["crt", "CRT monitor on/off"],
          ["snake", "play snake"],
          ["matrix", "just try it"],
          ["whoami, date, neofetch", ""],
          ["clear", "clear output"],
        ],
        projSummary: (shown, total, when, mins) => `${shown === total ? `${total} repos` : `${shown} of ${total} repos`}, last active ${when}${mins ? `, rotating every ${mins} min` : ''}`,
        projNoDesc: "no description",
        projError: "GitHub is unreachable right now. Try again later or check it out directly:",
        projEmpty: "No public repos yet.",
        projAll: "all on GitHub",
        themeSet: (n) => `Theme: ${n}`,
        matrixReduced: "matrix: off, because your system has \"reduce motion\" enabled.",
        snakeOver: (s, h, rec) => `Game over. ${s} points${rec ? ', new record!' : `, best: ${h}`}`,
        snakeRunning: "snake: already running",
        helpFab: "Help", helpTitle: "Help", helpSend: "Send", helpClose: "Close", helpRestart: "New chat",
        helpSub: "Instant replies, <span class=\"live\">live data</span>",
        helpTeaser: "Questions about servers or projects? Just ask.",
        helpFoot: "Bot without real AI. Nothing leaves your browser.",
        helpPlaceholder: () => 'Ask a question …',
        projClone: "clone",
        langBarLabel: "Languages by number of repos",
        gitlogEmpty: "No public activity lately.",
        gitPush: (ref) => `pushed to ${ref}`,
        gitCreate: "created repository",
        themeList: (cur) => `Themes: ${['green', 'amber', 'ice', 'mono'].map(n => n === cur ? `[${n}]` : n).join('  ')}\nUsage: theme <name>`,
        themeUsage: "theme: green, amber, ice or mono",
        crtOn: "CRT mode on. Type crt again to turn it off.",
        crtOff: "CRT mode off.",
        snakeHelp: "arrow keys/WASD, space = pause, Esc quits. Golden ◆ = 3 points",
        snakeScore: (s, l, h) => `Score: ${s}  Level: ${l}  Best: ${h}`,
        snakePaused: "PAUSED",
        notFound: (c) => `${c}: command not found. Type help.`,
        noDir: (d) => `cd: ${d}: no such directory`,
        sudo: "max is not in the sudoers file. This incident will be reported.",
        rm: "rm: permission denied",
        exit: "logout? Nope. You're staying.",
        langSet: "Language: English",
        locale: "en-GB",
      }
    };

    let currentLang = store.get('lang') === 'en' ? 'en' : 'de';
    const t = () => translations[currentLang];
    const timeStr = (d) => d.toLocaleTimeString(t().locale, { hour: '2-digit', minute: '2-digit' });

    function applyTranslations() {
      const tr = t();
      document.documentElement.lang = currentLang;
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (typeof tr[key] === 'string') el.innerHTML = tr[key];
      });
      $('lang-toggle').textContent = currentLang === 'de' ? 'EN' : 'DE';
      $('lang-toggle').setAttribute('aria-label', currentLang === 'de' ? 'Switch to English' : 'Auf Deutsch umschalten');
      $('shell-input').placeholder = tr.shellPlaceholder;
      $('help-input').placeholder = tr.helpPlaceholder(CONFIG.minecraftServers[0]?.name || 'Minecraft');
      for (const [id, key] of [['help-close', 'helpClose'], ['help-restart', 'helpRestart']]) {
        $(id).setAttribute('aria-label', tr[key]);
        $(id).title = tr[key];
      }
      // Neu zeichnen aus dem gespeicherten Zustand, ohne erneut alles abzufragen
      renderProjects();
      renderHardware();
      renderServices();
      renderMinecraft();
      renderSocials();
      renderNowPlaying();
    }

    function setLang(lang) {
      currentLang = lang;
      store.set('lang', currentLang);
      applyTranslations();
    }

    $('lang-toggle').addEventListener('click', () => setLang(currentLang === 'de' ? 'en' : 'de'));

    // =================================================================
    // HARDWARE
    // =================================================================

    // neofetch-Farbpalette unter jedem Block
    const PALETTE = ['#1f2b25', '#ff5f56', '#3ddc84', '#ffbd2e', '#4aa3ff', '#c678dd', '#56d4dd', '#d7e5dd'];

    function specBlock(user, host, rows) {
      const title = `${user}@${host}`;
      return `
        <div class="spec-block">
          <div class="spec-title">${esc(user)}<span class="at">@</span>${esc(host)}</div>
          <div class="spec-rule" aria-hidden="true">${'-'.repeat(title.length)}</div>
          <dl class="spec-list">
            ${rows.map(r => `<div class="row"><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}
          </dl>
          <div class="palette" aria-hidden="true">${PALETTE.map(c => `<span style="background:${c}"></span>`).join('')}</div>
        </div>
      `;
    }

    function renderHardware() {
      $('specs-grid').innerHTML = CONFIG.hardware.map(h => specBlock('max', h.title, h.specs)).join('');
    }

    // =================================================================
    // SERVICES
    // =================================================================
    const services = CONFIG.services;

    const SERVICE_REFRESH_MS = 60000;
    const svcState = services.map(() => ({ status: 'checking', ms: null }));
    let svcCheckedAt = null;

    function renderServices() {
      $('services-grid').innerHTML = services.map((s, i) => `
        <a class="card" href="${esc(s.url)}" target="_blank" rel="noopener">
          <div class="card-head">
            <span class="card-name">${esc(s.name)}</span>
            <span class="status"><span class="status-dot" id="svc-dot-${i}"></span><span id="svc-label-${i}"></span></span>
          </div>
          <div class="card-desc">${esc(currentLang === 'de' ? s.descDe : s.descEn)}</div>
          <div class="card-foot">
            <span class="card-host">${esc(s.url.replace('https://', ''))}</span>
            <span class="card-ms" id="svc-ms-${i}"></span>
          </div>
        </a>
      `).join('');
      services.forEach((_, i) => paintService(i));
      paintServiceSummary();
    }

    function paintService(i) {
      const st = svcState[i];
      const dot = $(`svc-dot-${i}`), label = $(`svc-label-${i}`), ms = $(`svc-ms-${i}`);
      if (!dot) return;
      dot.className = `status-dot ${st.status}`;
      label.textContent = t()[st.status];
      ms.textContent = st.ms != null ? `${st.ms} ms` : '';
    }

    function paintServiceSummary() {
      const el = $('services-summary');
      if (!svcCheckedAt) { el.textContent = t().checking; return; }
      const on = svcState.filter(s => s.status === 'online').length;
      el.innerHTML = `${t().svcSummary(services.length, on)}, ${t().checkedAt(timeStr(svcCheckedAt))}`;
    }

    function checkService(i) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const t0 = performance.now();
      return fetch(services[i].url, { mode: 'no-cors', cache: 'no-store', signal: controller.signal })
        .then(() => { svcState[i] = { status: 'online', ms: Math.round(performance.now() - t0) }; })
        .catch(() => { svcState[i] = { status: 'offline', ms: null }; })
        .finally(() => { clearTimeout(timeout); paintService(i); });
    }

    function refreshServices() {
      return Promise.all(services.map((_, i) => checkService(i))).then(() => {
        svcCheckedAt = new Date();
        paintServiceSummary();
      });
    }

    // =================================================================
    // MINECRAFT SERVER
    // =================================================================
    const minecraftServers = CONFIG.minecraftServers;

    const MC_REFRESH_MS = 120000;
    const MAX_HEADS = 8;
    const mcState = minecraftServers.map(() => ({ status: 'checking', data: null }));
    let mcCheckedAt = null;

    function renderMinecraft() {
      const tr = t();
      $('minecraft-list').innerHTML = minecraftServers.map((s, i) => `
        <article class="mc-card">
          <div class="mc-head">
            <div class="mc-title">
              <span class="mc-icon" id="mc-icon-${i}" aria-hidden="true"></span>
              <span class="mc-name">${esc(s.name)}</span>
            </div>
            <span class="status"><span class="status-dot" id="mc-dot-${i}"></span><span id="mc-label-${i}"></span></span>
          </div>
          <div class="mc-row">
            <span class="mc-host">${esc(s.host)}:${s.port}</span>
            <button class="copy-btn" type="button" data-copy="${esc(s.host)}:${s.port}">${tr.copy}</button>
            <span class="mc-version" id="mc-version-${i}"></span>
          </div>
          <div class="mc-row">
            <span class="mc-bar" id="mc-bar-${i}"></span>
            <span class="mc-players" id="mc-players-${i}"></span>
          </div>
          <div class="mc-heads" id="mc-heads-${i}"></div>
          <div class="mc-motd" id="mc-motd-${i}"></div>
        </article>
      `).join('');
      minecraftServers.forEach((_, i) => paintMinecraft(i));
      paintMinecraftSummary();
    }

    function barString(online, max) {
      const width = 14;
      if (!max) return '░'.repeat(width);
      const filled = Math.min(width, Math.round((online / max) * width));
      return `<span class="filled">${'█'.repeat(filled)}</span>${'░'.repeat(width - filled)}`;
    }

    function paintMinecraft(i) {
      const tr = t();
      const st = mcState[i];
      const dot = $(`mc-dot-${i}`);
      if (!dot) return;
      dot.className = `status-dot ${st.status}`;
      $(`mc-label-${i}`).textContent = tr[st.status];

      const data = st.data;
      const icon = $(`mc-icon-${i}`);
      const versionEl = $(`mc-version-${i}`);
      const barEl = $(`mc-bar-${i}`);
      const playersEl = $(`mc-players-${i}`);
      const headsEl = $(`mc-heads-${i}`);
      const motdEl = $(`mc-motd-${i}`);

      if (st.status === 'online' && data) {
        const online = data.players?.online ?? 0;
        const max = data.players?.max ?? 0;
        barEl.innerHTML = barString(online, max);
        playersEl.textContent = online ? tr.players(online, max) : `${tr.players(online, max)}, ${tr.nobody}`;
        versionEl.textContent = data.version || '';
        icon.style.backgroundImage = (typeof data.icon === 'string' && data.icon.startsWith('data:image/')) ? `url("${data.icon}")` : '';
        const lines = Array.isArray(data.motd?.clean) ? data.motd.clean.map(l => String(l).trim()).filter(Boolean) : [];
        motdEl.textContent = lines.join('\n');

        const list = Array.isArray(data.players?.list) ? data.players.list : [];
        const shown = list.slice(0, MAX_HEADS);
        headsEl.innerHTML = shown.map(p => {
          const name = p?.name ?? '';
          const id = encodeURIComponent(p?.uuid || name);
          return `<span class="mc-player"><img src="https://mc-heads.net/avatar/${id}/16" alt="" loading="lazy" width="16" height="16">${esc(name)}</span>`;
        }).join('') + (list.length > MAX_HEADS ? `<span class="mc-player more">+${list.length - MAX_HEADS}</span>` : '');
      } else {
        barEl.innerHTML = barString(0, 0);
        playersEl.textContent = '';
        versionEl.textContent = '';
        icon.style.backgroundImage = '';
        motdEl.textContent = '';
        headsEl.innerHTML = '';
      }
    }

    function paintMinecraftSummary() {
      const el = $('minecraft-summary');
      if (!mcCheckedAt) { el.textContent = t().checking; return; }
      const onlineServers = mcState.filter(s => s.status === 'online');
      const players = onlineServers.reduce((sum, s) => sum + (s.data?.players?.online ?? 0), 0);
      el.innerHTML = `${t().mcSummary(minecraftServers.length, onlineServers.length, players)}, ${t().checkedAt(timeStr(mcCheckedAt))}`;
    }

    function checkMinecraft(i) {
      const s = minecraftServers[i];
      return fetch(`https://api.mcsrvstat.us/3/${s.host}:${s.port}`)
        .then(res => res.json())
        .then(data => { mcState[i] = data.online ? { status: 'online', data } : { status: 'offline', data: null }; })
        .catch(() => { mcState[i] = { status: 'offline', data: null }; })
        .finally(() => paintMinecraft(i));
    }

    function refreshMinecraft() {
      return Promise.all(minecraftServers.map((_, i) => checkMinecraft(i))).then(() => {
        mcCheckedAt = new Date();
        paintMinecraftSummary();
      });
    }

    // =================================================================
    // COPY — funktioniert für Minecraft-IPs, Socials und die Shell
    // =================================================================
    function copyText(val) {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(val);
      return new Promise((resolve, reject) => {
        const ta = document.createElement('textarea');
        ta.value = val;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
        finally { ta.remove(); }
      });
    }

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.copy-btn');
      if (!btn) return;
      if (!btn.classList.contains('is-copied')) btn._label = btn.textContent;
      copyText(btn.getAttribute('data-copy')).then(() => {
        btn.textContent = t().copied;
        btn.classList.add('is-copied');
        clearTimeout(btn._copyTimer);
        btn._copyTimer = setTimeout(() => {
          btn.textContent = btn._label || t().copy;
          btn.classList.remove('is-copied');
        }, 1500);
      }).catch(() => {});
    });

    // =================================================================
    // PROJEKTE — öffentliche Repos und letzte Aktivität live von GitHub
    // =================================================================
    const GH = CONFIG.github || {};
    const LANG_COLORS = {
      Java: '#b07219', JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572a5', GLSL: '#5686a5',
      HTML: '#e34c26', CSS: '#663399', Shell: '#89e051', Kotlin: '#a97bff', 'C#': '#178600', 'C++': '#f34b7d',
      C: '#555555', Go: '#00add8', Rust: '#dea584', Lua: '#000080', Dockerfile: '#384d54', PowerShell: '#012456',
    };
    const langColor = (l) => LANG_COLORS[l] || 'var(--text-faint)';
    let ghState = { status: 'loading', repos: [], events: [] };

    function relTime(iso) {
      const diff = (new Date(iso).getTime() - Date.now()) / 1000;
      const rtf = new Intl.RelativeTimeFormat(t().locale, { numeric: 'auto' });
      const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
      for (const [unit, sec] of units) if (Math.abs(diff) >= sec) return rtf.format(Math.round(diff / sec), unit);
      return rtf.format(0, 'minute');
    }

    function ownRepos(all) {
      const user = String(GH.user || '').toLowerCase();
      const hide = (GH.hide || []).map(n => n.toLowerCase());
      return all.filter(r => (GH.showForks || !r.fork) && !hide.includes(r.name.toLowerCase()) && r.name.toLowerCase() !== user);
    }

    const rotateMs = () => Math.max(0, Number(GH.rotateMinutes) || 0) * 60 * 1000;

    // Gepinnte Repos stehen fest vorne, die restlichen Plätze rotieren durch alle anderen Repos.
    // Die Runde hängt nur an der Uhrzeit, deshalb sehen alle Besucher gleichzeitig dieselben Repos.
    function pickRepos(all) {
      const max = GH.max || 6;
      const pin = (GH.pin || []).map(n => n.toLowerCase());
      const own = ownRepos(all);
      const pinned = own.filter(r => pin.includes(r.name.toLowerCase()))
        .sort((a, b) => pin.indexOf(a.name.toLowerCase()) - pin.indexOf(b.name.toLowerCase()))
        .slice(0, max);
      const rest = own.filter(r => !pin.includes(r.name.toLowerCase()))
        .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));
      const slots = max - pinned.length;
      if (!rotateMs() || rest.length <= slots) return [...pinned, ...rest.slice(0, slots)];
      const round = Math.floor(Date.now() / rotateMs());
      const offset = (round * slots) % rest.length;
      const picked = Array.from({ length: slots }, (_, i) => rest[(offset + i) % rest.length]);
      return [...pinned, ...picked];
    }

    // Zum nächsten Wechsel neu zeichnen (läuft im Takt der Uhr, nicht ab Seitenaufruf)
    function scheduleRotation() {
      const ms = rotateMs();
      if (!ms) return;
      setTimeout(() => {
        if (ghState.status === 'ok') renderProjects();
        scheduleRotation();
      }, ms - (Date.now() % ms) + 50);
    }

    // Aus den öffentlichen Events eine "git log"-Liste bauen
    function buildLog(events) {
      const tr = t();
      const user = String(GH.user || '').toLowerCase();
      const hide = (GH.hide || []).map(n => n.toLowerCase());
      const lines = [];
      for (const ev of events) {
        const full = ev.repo?.name || '';
        const [owner, name = full] = full.split('/');
        if (hide.includes(name.toLowerCase())) continue;
        const repo = owner.toLowerCase() === user ? name : full;
        const repoUrl = `https://github.com/${full}`;
        if (ev.type === 'PushEvent') {
          const commits = Array.isArray(ev.payload?.commits) ? ev.payload.commits : [];
          if (commits.length) {
            for (const c of [...commits].reverse()) {
              lines.push({ sha: String(c.sha || '').slice(0, 7), repo, msg: String(c.message || '').split('\n')[0],
                url: `${repoUrl}/commit/${c.sha}`, at: ev.created_at });
            }
          } else {
            const ref = String(ev.payload?.ref || '').replace('refs/heads/', '');
            lines.push({ sha: String(ev.payload?.head || '').slice(0, 7) || 'push', repo, msg: tr.gitPush(ref || 'main'),
              url: repoUrl, at: ev.created_at });
          }
        } else if (ev.type === 'CreateEvent' && ev.payload?.ref_type === 'repository') {
          lines.push({ sha: 'new', repo, msg: tr.gitCreate, url: repoUrl, at: ev.created_at });
        }
        if (lines.length >= 6) break;
      }
      return lines.slice(0, 6);
    }

    async function ghFetch(path) {
      const res = await fetch(`https://api.github.com${path}`, { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error(`GitHub ${res.status}`);
      return res.json();
    }

    async function loadProjects() {
      if (!GH.user) return;
      const key = `gh-cache-${GH.user}`;
      try {
        const cached = JSON.parse(sessionStorage.getItem(key) || 'null');
        if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
          ghState = { status: 'ok', repos: cached.repos, events: cached.events };
          renderProjects();
          return;
        }
      } catch {}
      const user = encodeURIComponent(GH.user);
      const [reposRes, eventsRes] = await Promise.allSettled([
        ghFetch(`/users/${user}/repos?sort=pushed&per_page=100`),
        ghFetch(`/users/${user}/events/public?per_page=50`),
      ]);
      if (reposRes.status !== 'fulfilled') {
        ghState = { status: 'error', repos: [], events: [] };
      } else {
        const repos = reposRes.value.map(r => ({
          name: r.name, description: r.description, html_url: r.html_url, clone_url: r.clone_url, language: r.language,
          stargazers_count: r.stargazers_count, pushed_at: r.pushed_at, fork: r.fork,
          topics: Array.isArray(r.topics) ? r.topics.slice(0, 4) : [],
        }));
        // nur die Felder speichern, die wir brauchen
        const events = eventsRes.status === 'fulfilled'
          ? eventsRes.value.map(e => ({ type: e.type, repo: { name: e.repo?.name }, created_at: e.created_at,
              payload: { ref: e.payload?.ref, ref_type: e.payload?.ref_type, head: e.payload?.head,
                commits: (e.payload?.commits || []).map(c => ({ sha: c.sha, message: c.message })) } }))
          : null;
        ghState = { status: 'ok', repos, events };
        try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), repos, events })); } catch {}
      }
      renderProjects();
    }

    function renderProjects() {
      const body = $('projects-body'), summary = $('projects-summary');
      if (!body) return;
      const tr = t();
      const profile = `https://github.com/${encodeURIComponent(GH.user || '')}`;
      const moreLink = `<a class="link-btn proj-more" href="${esc(profile)}" target="_blank" rel="noopener">${tr.projAll} ↗</a>`;

      if (ghState.status === 'loading') { summary.textContent = tr.checking; body.innerHTML = ''; return; }
      if (ghState.status === 'error') {
        summary.textContent = '';
        body.innerHTML = `<p class="proj-note">${esc(tr.projError)}</p>${moreLink}`;
        return;
      }
      const repos = pickRepos(ghState.repos);
      if (!repos.length) { summary.textContent = ''; body.innerHTML = `<p class="proj-note">${esc(tr.projEmpty)}</p>${moreLink}`; return; }

      const newest = repos.reduce((a, r) => (new Date(r.pushed_at) > new Date(a) ? r.pushed_at : a), repos[0].pushed_at);
      const totalRepos = ownRepos(ghState.repos).length;
      const rotating = rotateMs() && totalRepos > repos.length ? GH.rotateMinutes : 0;
      summary.textContent = tr.projSummary(repos.length, totalRepos, relTime(newest), rotating);

      const cards = repos.map(r => {
        const url = safeUrl(r.html_url);
        const clone = `git clone ${safeUrl(r.clone_url) || url + '.git'}`;
        return `
        <article class="card proj-card">
          <div class="card-head">
            <span class="card-name"><a href="${esc(url)}" target="_blank" rel="noopener">${esc(r.name)}</a></span>
            ${r.stargazers_count ? `<span class="proj-stars">★ ${r.stargazers_count}</span>` : ''}
          </div>
          <div class="card-desc">${esc(r.description || tr.projNoDesc)}</div>
          ${r.topics?.length ? `<div class="proj-tags">${r.topics.map(tp => `<span>#${esc(tp)}</span>`).join('')}</div>` : ''}
          <div class="card-foot">
            <span class="proj-lang">${r.language ? `<i style="background:${langColor(r.language)}"></i>${esc(r.language)}` : ''}</span>
            <span class="proj-foot-right">
              <span class="card-ms">${esc(relTime(r.pushed_at))}</span>
              <button class="copy-btn" type="button" data-copy="${esc(clone)}" title="${esc(clone)}">${tr.projClone}</button>
            </span>
          </div>
        </article>`;
      }).join('');

      // Sprachen über alle eigenen Repos (Anzahl Repos, nicht Codezeilen)
      const counts = {};
      ownRepos(ghState.repos).forEach(r => { if (r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
      const langs = Object.entries(counts).sort((a, b) => b[1] - a[1]);
      const total = langs.reduce((n, [, c]) => n + c, 0);
      const langHtml = total ? `
        <div class="lang-bar" role="img" aria-label="${esc(tr.langBarLabel)}">${langs.map(([l, c]) => `<span style="width:${(c / total) * 100}%;background:${langColor(l)}" title="${esc(l)}: ${c}"></span>`).join('')}</div>
        <div class="lang-legend">${langs.map(([l, c]) => `<span><i style="background:${langColor(l)}"></i>${esc(l)}<span class="n">${c}</span></span>`).join('')}</div>` : '';

      // git log
      let logHtml = '';
      if (ghState.events) {
        const lines = buildLog(ghState.events);
        logHtml = `
        <div class="gitlog">
          <div class="prompt"><span class="user">max@homelab</span><span class="cmd">~$ git log --oneline -n 6</span></div>
          ${lines.length ? `<ol class="gitlog-list">${lines.map(l => `
            <li>
              <span class="sha">${esc(l.sha)}</span>
              <span class="repo">${esc(l.repo)}</span>
              <span class="msg"><a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.msg)}</a></span>
              <span class="when">${esc(relTime(l.at))}</span>
            </li>`).join('')}</ol>` : `<p class="proj-note">${esc(tr.gitlogEmpty)}</p>`}
        </div>`;
      }

      body.innerHTML = `<div class="grid">${cards}</div>${langHtml}${moreLink}${logHtml}`;
    }

    // =================================================================
    // SOCIALS
    // =================================================================
    const socials = CONFIG.socials;

    function renderSocials() {
      const tr = t();
      $('socials-list').innerHTML = socials.map(s => `
        <div class="social-row">
          <span class="social-platform">${esc(s.platform)}</span>
          <span class="social-handle">${esc(s.handle)}</span>
          <span class="social-actions">
            ${s.url ? `<a class="link-btn" href="${esc(s.url)}" target="_blank" rel="noopener">${tr.open} ↗</a>` : ''}
            <button class="copy-btn" type="button" data-copy="${esc(s.copy || s.handle)}">${tr.copy}</button>
          </span>
        </div>
      `).join('');
    }

    // =================================================================
    // NOW PLAYING (Spotify) — URL auf deine echte Proxy-Subdomain setzen
    // =================================================================
    const SPOTIFY_PROXY_URL = CONFIG.spotifyProxyUrl;
    let npState = { status: 'loading', data: null };

    async function updateNowPlaying() {
      try {
        const res = await fetch(SPOTIFY_PROXY_URL, { cache: 'no-store' });
        const data = await res.json();
        npState = { status: data.isPlaying ? 'playing' : 'idle', data };
      } catch (e) {
        npState = { status: 'error', data: null };
      }
      renderNowPlaying();
    }

    function renderNowPlaying() {
      const old = $('now-playing');
      if (!old) return;
      const tr = t();
      const d = npState.data;
      const songUrl = safeUrl(d?.songUrl);
      const el = document.createElement(npState.status === 'playing' && songUrl ? 'a' : 'div');
      el.id = 'now-playing';

      if (npState.status === 'playing') {
        el.className = 'now-playing';
        if (songUrl) { el.href = songUrl; el.target = '_blank'; el.rel = 'noopener'; }
        const art = safeUrl(d.albumArt);
        el.innerHTML = `
          ${art ? `<img src="${esc(art)}" alt="">` : ''}
          <div class="np-info">
            <div class="np-title">${esc(d.title)}</div>
            <div class="np-artist">${esc(d.artist)}</div>
          </div>
          <div class="np-bars" aria-hidden="true"><span></span><span></span><span></span></div>
        `;
      } else {
        el.className = 'now-playing is-empty';
        el.textContent = npState.status === 'idle' ? tr.npNothing : npState.status === 'error' ? tr.npUnavailable : '—';
      }
      old.replaceWith(el);
    }

    // =================================================================
    // SKIN VIEWER — Skin drehbar per Maus/Touch
    // =================================================================
    const SKIN_IGN = String(CONFIG.skin).trim();

    function initSkinViewer() {
      // Unterschrift unter dem Skin: Name anzeigen, UUIDs nicht
      const isUuid = /^[0-9a-f]{32}$/i.test(SKIN_IGN.replace(/-/g, ''));
      const ign = document.querySelector('.avatar-ign');
      if (isUuid) ign.remove(); else ign.textContent = SKIN_IGN;
      $('skin-canvas').setAttribute('aria-label', `Minecraft-Skin${isUuid ? '' : ' von ' + SKIN_IGN}`);
      if (!skinview3d) return; // CDN nicht erreichbar: Rest der Seite läuft trotzdem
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
          clearTimeout(waveTimer);
          waveTimer = setTimeout(() => { skinViewer.animation = idle(); }, 2400);
        });
      } catch (e) {
        console.warn('Skin viewer konnte nicht starten:', e);
      }
    }

    // =================================================================
    // NAVIGATION — aktiver Bereich in Titelleiste und Menü
    // =================================================================
    const sectionIds = ['about', 'projects', 'hardware', 'services', 'minecraft', 'socials'];

    function setActiveSection(id) {
      $('cwd').textContent = id === 'about' ? '~' : `~/${id}`;
      document.querySelectorAll('nav a[data-section]').forEach(a => {
        if (a.dataset.section === id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }

    function initSectionObserver() {
      if (!('IntersectionObserver' in window)) return;
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => { if (entry.isIntersecting) setActiveSection(entry.target.id); });
      }, { rootMargin: '-35% 0px -60% 0px' });
      sectionIds.forEach(id => observer.observe($(id)));
    }

    // =================================================================
    // SHELL — die Eingabe unten auf der Seite funktioniert wirklich
    // =================================================================
    const shellLog = $('shell-log');
    const shellInput = $('shell-input');
    const shellHistory = [];
    let historyIndex = 0;

    function print(html, cls = '') {
      const line = document.createElement('div');
      line.className = `log-line ${cls}`;
      line.innerHTML = html;
      shellLog.appendChild(line);
      while (shellLog.children.length > 60) shellLog.firstChild.remove();
    }

    function goTo(raw) {
      const target = String(raw || '').toLowerCase().replace(/^~\/?/, '').replace(/^\.\//, '').replace(/\/$/, '').replace(/\.txt$/, '');
      const id = (target === '' || target === '..' || target === '~') ? 'about' : target;
      if (!sectionIds.includes(id)) { print(esc(t().noDir(raw)), 'err'); return; }
      $(id).scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }

    function dotHtml(status) {
      const color = status === 'online' ? 'var(--accent)' : status === 'offline' ? 'var(--red)' : 'var(--text-faint)';
      return `<span style="color:${color}">●</span>`;
    }

    const commands = {
      help() {
        const rows = t().shellHelp;
        const w = Math.max(...rows.filter(r => r[1]).map(r => r[0].length)) + 2;
        print(rows.map(([c, d]) => d ? `<span class="k">${esc(c.padEnd(w))}</span>${esc(d)}` : `<span class="k">${esc(c)}</span>`).join('\n'), 'log-block');
      },
      ls() {
        print(sectionIds.map(id => `<a href="#${id}">${id}/</a>`).join('  '));
      },
      cd(arg) { goTo(arg); },
      cat(arg) { goTo(arg); },
      whoami() { print(`max\n${esc(t().tagline)}`); },
      neofetch() { goTo('hardware'); },
      date() { print(esc(new Date().toLocaleString(t().locale, { dateStyle: 'full', timeStyle: 'medium' }))); },
      echo(...args) { print(esc(args.join(' '))); },
      status() {
        const tr = t();
        const lines = [
          ...services.map((s, i) => `${dotHtml(svcState[i].status)} ${esc(s.name.padEnd(16))}${tr[svcState[i].status]}${svcState[i].ms != null ? `  ${svcState[i].ms} ms` : ''}`),
          ...minecraftServers.map((s, i) => {
            const st = mcState[i];
            const extra = st.status === 'online' ? `  ${tr.players(st.data?.players?.online ?? 0, st.data?.players?.max ?? 0)}` : '';
            return `${dotHtml(st.status)} ${esc(s.name.padEnd(16))}${tr[st.status]}${extra}`;
          }),
        ];
        print(lines.join('\n'), 'log-block');
      },
      mc() {
        minecraftServers.forEach(s => {
          const addr = `${s.host}:${s.port}`;
          print(`${esc(s.name.padEnd(16))}<span class="k">${esc(addr)}</span><button class="copy-btn" type="button" data-copy="${esc(addr)}">${t().copy}</button>`);
        });
      },
      lang(arg) {
        const next = arg === 'de' || arg === 'en' ? arg : (currentLang === 'de' ? 'en' : 'de');
        setLang(next);
        print(esc(t().langSet));
      },
      clear() { shellLog.innerHTML = ''; },
      sudo() { print(esc(t().sudo), 'err'); },
      rm() { print(esc(t().rm), 'err'); },
      exit() { print(esc(t().exit)); },
      theme(arg) {
        if (!arg) { print(esc(t().themeList(store.get('theme') || 'green'))); return; }
        if (!THEMES.includes(arg)) { print(esc(t().themeUsage), 'err'); return; }
        setTheme(arg);
        print(esc(t().themeSet(arg)));
      },
      crt() {
        const on = !document.documentElement.classList.contains('crt');
        document.documentElement.classList.toggle('crt', on);
        store.set('crt', on ? '1' : '0');
        print(esc(on ? t().crtOn : t().crtOff));
      },
      matrix() { startMatrix(); },
      snake() { startSnake(); },
    };
    commands.ip = commands.mc;
    commands.logout = commands.exit;
    sectionIds.forEach(id => { commands[id] = () => goTo(id); });

    function runCommand(input) {
      const line = input.trim();
      print(`<span class="user">max@homelab</span> <span class="cmd">~$ ${esc(line)}</span>`);
      if (!line) return;
      const [cmd, ...args] = line.split(/\s+/);
      const fn = commands[cmd.toLowerCase()];
      if (fn) fn(...args);
      else print(esc(t().notFound(cmd)), 'err');
    }

    $('shell-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const value = shellInput.value;
      if (value.trim()) shellHistory.push(value.trim());
      historyIndex = shellHistory.length;
      shellInput.value = '';
      runCommand(value);
    });

    shellInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' && shellHistory.length) {
        e.preventDefault();
        historyIndex = Math.max(0, historyIndex - 1);
        shellInput.value = shellHistory[historyIndex];
      } else if (e.key === 'ArrowDown' && shellHistory.length) {
        e.preventDefault();
        historyIndex = Math.min(shellHistory.length, historyIndex + 1);
        shellInput.value = shellHistory[historyIndex] ?? '';
      } else if (e.key === 'Tab' && shellInput.value) {
        // Tab-Vervollständigung für Befehle und Bereiche
        const parts = shellInput.value.split(/\s+/);
        const last = parts[parts.length - 1].toLowerCase();
        const pool = parts.length === 1 ? Object.keys(commands) : sectionIds;
        const matches = pool.filter(c => c.startsWith(last));
        if (matches.length === 1) {
          e.preventDefault();
          parts[parts.length - 1] = matches[0];
          shellInput.value = parts.join(' ') + ' ';
        } else if (matches.length > 1) {
          e.preventDefault();
          print(matches.join('  '));
        }
      } else if (e.key === 'Escape') {
        shellInput.blur();
      } else if (e.key === 'l' && e.ctrlKey) {
        e.preventDefault();
        commands.clear();
      }
    });

    // "/" springt von überall zur Shell
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || document.activeElement?.isContentEditable) return;
      e.preventDefault();
      shellInput.focus({ preventScroll: true });
      $('shell').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    });

    // =================================================================
    // BOOT — "whoami" wird beim ersten Besuch pro Sitzung getippt
    // =================================================================
    function boot() {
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

    // =================================================================
    // HILFE-FENSTER — Bot mit den Live-Daten der Seite.
    // Ehrlich gesagt keine echte KI: Stichwörter, Tippfehler-Toleranz, Gesprächskontext und Live-Daten.
    // Neue Themen: unten in HELP_INTENTS einen Eintrag ergänzen (words = Stichwörter, phrases = ganze Wortgruppen).
    // =================================================================
    const L = (de, en) => (currentLang === 'de' ? de : en);
    const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const norm = (str) => String(str).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
    const flat = (str) => ` ${norm(str).replace(/[^a-z0-9]+/g, ' ').trim()} `;
    const tokenize = (str) => flat(str).trim().split(' ').filter(Boolean);

    // Damerau-Levenshtein mit Abbruch, für Tippfehler wie "minecaft" oder "harware"
    function editDistance(a, b, max = 2) {
      if (Math.abs(a.length - b.length) > max) return max + 1;
      const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
      for (let j = 1; j <= b.length; j++) d[0][j] = j;
      for (let i = 1; i <= a.length; i++) {
        let rowMin = Infinity;
        for (let j = 1; j <= b.length; j++) {
          const cost = a[i - 1] === b[j - 1] ? 0 : 1;
          d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
          if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
          rowMin = Math.min(rowMin, d[i][j]);
        }
        if (rowMin > max) return max + 1;
      }
      return d[a.length][b.length];
    }

    // 3 = exakt, 2.5 = Wortanfang ("projekte" -> "projekt"), 2 = Tippfehler, 0 = kein Treffer
    function tokenHit(tk, word) {
      if (tk === word) return 3;
      if (word.length >= 4 && tk.length > word.length && tk.startsWith(word)) return 2.5;
      if (word.length >= 5 && tk.length >= 4) {
        const max = word.length >= 8 ? 2 : 1;
        if (editDistance(tk, word, max) <= max) return 2;
      }
      return 0;
    }
    const wordHit = (tokens, word) => Math.max(0, ...tokens.map(tk => tokenHit(tk, word)));

    // --- Namen aus den Live-Daten erkennen (Server, Maschinen, Services, Repos) ---
    const GENERIC = new Set(['server', 'minecraft', 'mc', 'mod', 'addon', 'for', 'the', 'client', 'plugin', 'fabric', 'forge', 'tools', 'tool', 'app']);
    const HW_ALIASES = {
      pc: ['pc', 'rechner', 'computer', 'gaming', 'desktop'],
      cloud: ['cloud', 'gemietet', 'gemieteten', 'rented', 'root'],
      zuhause: ['zuhause', 'homelab', 'heimserver', 'home'],
    };
    const HW_INTRO = {
      pc: ['Sein Rechner für Gaming und alles andere.', 'His machine for gaming and everything else.'],
      cloud: ['Ein gemieteter Server.', 'A rented server.'],
      zuhause: ['Der Server zuhause.', 'The server at home.'],
    };

    function aliasHit(tokens, qflat, alias) {
      const a = flat(alias).trim();
      if (!a) return false;
      if (a.includes(' ')) return qflat.includes(` ${a} `);
      if (a.length <= 3) return tokens.includes(a);
      return tokens.some(tk => tk === a || (tk.startsWith(a) && a.length >= 5) || (a.length >= 5 && editDistance(tk, a, 1) <= 1));
    }

    function findEntities(tokens, qflat) {
      const ents = [];
      minecraftServers.forEach((s, i) => {
        const aliases = [s.name, s.name.replace(/([a-z])([A-Z])/g, '$1 $2'), s.host.split('.')[0], ...tokenize(s.name).filter(w => w.length >= 3 && !GENERIC.has(w))];
        if (aliases.some(a => aliasHit(tokens, qflat, a))) ents.push({ type: 'server', index: i });
      });
      CONFIG.hardware.forEach((h, i) => {
        const aliases = [h.title, ...(HW_ALIASES[h.title] || [])];
        if (aliases.some(a => aliasHit(tokens, qflat, a))) ents.push({ type: 'hw', index: i });
      });
      services.forEach((s, i) => {
        const aliases = [s.name, ...tokenize(s.name).filter(w => w.length >= 4 && !GENERIC.has(w))];
        if (aliases.some(a => aliasHit(tokens, qflat, a))) ents.push({ type: 'service', index: i });
      });
      if (ghState.status === 'ok') {
        ownRepos(ghState.repos).forEach(r => {
          const parts = tokenize(r.name).filter(w => w.length >= 5 && !GENERIC.has(w));
          if (aliasHit(tokens, qflat, r.name) || parts.some(p => aliasHit(tokens, qflat, p))) ents.push({ type: 'repo', name: r.name });
        });
      }
      return ents;
    }
    const firstEnt = (ents, type) => ents.find(e => e.type === type);

    // --- Bausteine für Antworten ---
    const T = (s) => ({ t: 'text', s });
    const H = (s) => ({ t: 'html', s });
    const A = (items) => ({ t: 'actions', items });
    const act = (label, kind, value) => ({ label, kind, value });
    const statusWord = (st) => t()[st] || st;

    function serverCard(i) {
      const s = minecraftServers[i], st = mcState[i], d = st.data;
      const addr = `${s.host}:${s.port}`;
      const players = d?.players?.list?.map(p => p.name).filter(Boolean) || [];
      const info = st.status === 'online'
        ? `${t().players(d?.players?.online ?? 0, d?.players?.max ?? 0)}${d?.version ? `, ${esc(d.version)}` : ''}`
        : '';
      return `
        <div class="hc-row">
          <div class="hc-top"><span class="status-dot ${st.status}"></span><strong>${esc(s.name)}</strong><span class="hc-meta">${esc(statusWord(st.status))}</span></div>
          ${info ? `<div class="hc-sub">${info}</div>` : ''}
          ${players.length ? `<div class="hc-sub hc-players">${players.slice(0, 6).map(esc).join(', ')}${players.length > 6 ? ` +${players.length - 6}` : ''}</div>` : ''}
          <div class="hc-addr"><code>${esc(addr)}</code><button class="copy-btn help-act" type="button" data-copy="${esc(addr)}">${t().copy}</button></div>
        </div>`;
    }
    const serversCard = (idx) => `<div class="help-card">${idx.map(serverCard).join('')}</div>`;

    function kvCard(title, rows, sub) {
      return `<div class="help-card">
        <div class="hc-title">${esc(title)}</div>${sub ? `<div class="hc-sub">${esc(sub)}</div>` : ''}
        <dl class="hc-kv">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      </div>`;
    }

    function repoCard(r) {
      return `<a class="help-card hc-repo" href="${esc(safeUrl(r.html_url))}" target="_blank" rel="noopener">
        <div class="hc-top"><strong>${esc(r.name)}</strong>${r.stargazers_count ? `<span class="hc-meta">★ ${r.stargazers_count}</span>` : ''}</div>
        <div class="hc-sub">${esc(r.description || t().projNoDesc)}</div>
        <div class="hc-top hc-foot">${r.language ? `<span class="proj-lang"><i style="background:${langColor(r.language)}"></i>${esc(r.language)}</span>` : '<span></span>'}<span class="hc-meta">${esc(relTime(r.pushed_at))}</span></div>
      </a>`;
    }

    function statusCard() {
      const rows = [
        ...services.map((s, i) => [s.name, svcState[i].status, svcState[i].ms != null ? `${svcState[i].ms} ms` : '']),
        ...minecraftServers.map((s, i) => [s.name, mcState[i].status, mcState[i].status === 'online' ? t().players(mcState[i].data?.players?.online ?? 0, mcState[i].data?.players?.max ?? 0) : '']),
      ];
      return `<div class="help-card">${rows.map(([n, st, extra]) => `
        <div class="hc-top hc-line"><span class="status-dot ${st}"></span><strong>${esc(n)}</strong><span class="hc-meta">${esc(statusWord(st))}${extra ? `, ${esc(extra)}` : ''}</span></div>`).join('')}
      </div>`;
    }

    const parseGB = (v) => {
      const m = String(v || '').replace(',', '.').match(/([\d.]+)\s*(TB|GB)/i);
      return m ? parseFloat(m[1]) * (m[2].toUpperCase() === 'TB' ? 1024 : 1) : null;
    };
    const hwSpec = (h, label) => h.specs.find(x => x.label.toLowerCase() === label.toLowerCase())?.value;
    const onlineCount = () => mcState.filter(s => s.status === 'online').length + svcState.filter(s => s.status === 'online').length;
    const totalChecks = () => mcState.length + svcState.length;
    const stillChecking = () => [...mcState, ...svcState].some(s => s.status === 'checking');

    // --- Vorschläge (kurz und so formuliert, wie man selbst tippen würde) ---
    const CHIP = {
      mc: () => L('Minecraft-Server zeigen', 'Show Minecraft servers'),
      status: () => L('Ist alles online?', 'Is everything online?'),
      hw: () => L('Was für Hardware?', 'What hardware?'),
      work: () => L('Woran arbeitet Max?', 'What\'s Max working on?'),
      contact: () => L('Wie erreiche ich Max?', 'How do I reach Max?'),
      surprise: () => L('Überrasch mich', 'Surprise me'),
      players: () => L('Wer spielt gerade?', 'Who\'s playing?'),
      join: () => L('Wie joine ich?', 'How do I join?'),
      repos: () => L('Projekte zeigen', 'Show projects'),
      langs: () => L('Welche Sprachen nutzt er?', 'Which languages?'),
      about: () => L('Wer ist Max?', 'Who is Max?'),
      services: () => L('Welche Services gibt es?', 'Which services?'),
      joke: () => L('Noch ein Witz', 'Another joke'),
      ram: () => L('Wer hat am meisten RAM?', 'Which has the most RAM?'),
      theme: () => L('Farben ändern', 'Change colors'),
    };
    const TOPICS = () => [CHIP.mc(), CHIP.status(), CHIP.hw(), CHIP.work(), CHIP.contact(), CHIP.surprise()];

    const JOKES = [
      ['Warum sind Admins so entspannt? Sie packen alle Probleme in Container.', 'Why are sysadmins so calm? They put all their problems in containers.'],
      ['Es gibt 10 Arten von Menschen: die, die Binär verstehen, und die anderen.', 'There are 10 kinds of people: those who understand binary and those who don\'t.'],
      ['Uptime-Rekord? Hält bis zum nächsten „nur kurz ein Update machen“.', 'Uptime record? Lasts until the next "just a quick update".'],
      ['Es ist nicht DNS. Es ist nie DNS. … Es war DNS.', 'It\'s not DNS. It\'s never DNS. … It was DNS.'],
      ['Ein Creeper betritt den Serverraum. Backup? Welches Backup?', 'A creeper walks into the server room. Backup? What backup?'],
      ['Ich hab einen UDP-Witz, aber ich weiß nicht, ob er ankommt.', 'I have a UDP joke, but I\'m not sure you\'ll get it.'],
      ['Auf meinem Rechner läuft\'s. Dann deployen wir halt deinen Rechner.', 'Works on my machine. Then we ship your machine.'],
    ];

    // --- Gesprächsgedächtnis ---
    let mem = { last: null, ent: null, strikes: 0, jokes: [] };

    // Jede Absicht: words (einzelne Wörter, Wortanfänge zählen), weak (halbes Gewicht), phrases (ganze Wortgruppen),
    // boost (Entity-Typen, die passen), answer(ctx) -> { parts, chips, ent }
    const HELP_INTENTS = [
      { id: 'greet', words: ['hallo', 'hi', 'hey', 'moin', 'servus', 'huhu', 'hello', 'yo', 'hallihallo', 'tach', 'gruss'],
        phrases: ['guten morgen', 'guten abend', 'guten tag', 'good morning', 'good evening'],
        answer: () => {
          const h = new Date().getHours();
          const hello = h < 5 ? L('Noch wach?', 'Still up?') : h < 11 ? L('Guten Morgen!', 'Good morning!') : h < 18 ? L('Hi!', 'Hi!') : L('Guten Abend!', 'Good evening!');
          return { parts: [
            T(`${hello} ${L('Ich bin der Hilfe-Bot dieser Seite.', 'I\'m the help bot for this site.')}`),
            T(L('Ich kenne die Live-Daten hier: Minecraft-Server, Hardware, Projekte und mehr. Frag einfach oder tipp auf ein Thema.',
              'I know the live data here: Minecraft servers, hardware, projects and more. Just ask, or tap a topic.')),
          ], chips: TOPICS() };
        } },

      { id: 'capabilities', words: ['hilfe', 'help', 'befehle', 'commands', 'optionen', 'themen', 'topics'],
        phrases: ['was kannst du', 'was weisst du', 'wobei hilfst', 'what can you', 'how can you help', 'was kann ich fragen'],
        answer: () => ({ parts: [
          T(L('Ich helfe dir bei allem, was auf dieser Seite steht:', 'I can help with everything on this page:')),
          T(L('**Minecraft:** Status, Spieler, Adressen\n**Hardware:** PC, Cloud, Zuhause\n**Projekte:** Repos und letzte Commits\n**Sonst:** Services, Musik, Kontakt, Farben, ein Spiel',
            '**Minecraft:** status, players, addresses\n**Hardware:** PC, Cloud, Zuhause\n**Projects:** repos and latest commits\n**Other:** services, music, contact, colors, a game')),
        ], chips: TOPICS() }) },

      { id: 'bot', words: ['chatgpt', 'gpt', 'llm', 'ki', 'ai', 'bot', 'kunstliche', 'artificial', 'claude'],
        phrases: ['bist du echt', 'bist du ein mensch', 'are you real', 'are you human', 'wer bist du', 'was bist du', 'who are you', 'what are you', 'wie funktionierst du', 'how do you work'],
        answer: () => ({ parts: [
          T(L('Ehrliche Antwort: Ich bin keine echte KI.', 'Honest answer: I\'m not a real AI.')),
          T(L('Ich bin ein paar hundert Zeilen JavaScript. Ich erkenne Stichwörter (auch mit Tippfehlern), merke mir, worüber wir gerade reden, und lese die Live-Daten dieser Seite. Kein Sprachmodell, keine Cloud, nichts verlässt deinen Browser.',
            'I\'m a few hundred lines of JavaScript. I match keywords (typos included), remember what we\'re talking about, and read this page\'s live data. No language model, no cloud, nothing leaves your browser.')),
        ], chips: [CHIP.mc(), CHIP.work(), CHIP.surprise()] }) },

      { id: 'players', words: ['spieler', 'players', 'spielt', 'playing'],
        phrases: ['wer spielt', 'wer ist online', 'wie viele spieler', 'who is playing', 'whos playing', 'who s online', 'who is online', 'jemand online', 'anyone online'],
        boost: ['server'],
        answer: (c) => {
          const srv = firstEnt(c.ents, 'server');
          const idx = srv ? [srv.index] : minecraftServers.map((_, i) => i);
          const online = idx.filter(i => mcState[i].status === 'online');
          const lines = online.map(i => {
            const d = mcState[i].data, names = d?.players?.list?.map(p => p.name).filter(Boolean) || [];
            const n = d?.players?.online ?? 0;
            return n ? `**${minecraftServers[i].name}:** ${names.length ? names.join(', ') : L(`${n} Spieler`, `${n} players`)}` : null;
          }).filter(Boolean);
          if (!online.length) return { parts: [T(L(`${srv ? minecraftServers[srv.index].name + ' ist gerade nicht' : 'Gerade ist kein Server'} online, also spielt auch niemand.`,
            `${srv ? minecraftServers[srv.index].name + ' is not' : 'No server is'} online right now, so nobody is playing.`))], chips: [CHIP.status(), CHIP.mc()], ent: srv };
          if (!lines.length) return { parts: [T(pickOne([
            L('Gerade ist niemand online. Perfekter Moment, um als Erster draufzugehen.', 'Nobody is online right now. Perfect moment to be the first one on.'),
            L('Leer gerade. Die Creeper haben den Server für sich.', 'Empty right now. The creepers have the server to themselves.'),
          ]))], chips: [CHIP.join(), CHIP.mc()], ent: srv };
          const only = !srv && online.length === 1 ? { type: 'server', index: online[0] } : srv;
          return { parts: [T(L('Gerade online:', 'Online right now:')), T(lines.join('\n'))], chips: [CHIP.join(), CHIP.status(), ...(only && minecraftServers.length > 1 ? [L('Und der andere?', 'And the other one?')] : [])], ent: only };
        } },

      { id: 'join', words: ['joinen', 'join', 'beitreten', 'verbinden', 'connect', 'drauf', 'mitspielen'],
        phrases: ['wie komme ich', 'how to join', 'how do i join', 'wie spiele ich mit', 'can i play', 'can i join', 'kann ich mitspielen', 'kann ich spielen', 'kann ich auch spielen', 'wie kann ich spielen'],
        boost: ['server'],
        answer: (c) => {
          const srv = firstEnt(c.ents, 'server');
          const idx = srv ? [srv.index] : minecraftServers.map((_, i) => i);
          return { parts: [
            T(L('So kommst du drauf:', 'Here\'s how to join:')),
            T(L('1. Adresse unten kopieren\n2. Minecraft starten, **Mehrspieler** → **Server hinzufügen**\n3. Adresse einfügen, fertig',
              '1. Copy the address below\n2. Start Minecraft, **Multiplayer** → **Add Server**\n3. Paste the address, done')),
            H(serversCard(idx)),
            T(L('Gerade bei Modpacks: Die Version oben in der Karte muss zu deinem Client passen.', 'Especially with modpacks: the version shown on the card has to match your client.')),
          ], chips: [CHIP.players(), CHIP.status()], ent: srv };
        } },

      { id: 'version', words: ['version', 'versionen', 'versions'], phrases: ['welche version', 'which version', 'what version'], boost: ['server'],
        answer: (c) => {
          const srv = firstEnt(c.ents, 'server');
          const idx = srv ? [srv.index] : minecraftServers.map((_, i) => i);
          const lines = idx.map(i => `**${minecraftServers[i].name}:** ${mcState[i].status === 'online' ? (mcState[i].data?.version || L('unbekannt', 'unknown')) : L('offline, Version gerade nicht abrufbar', 'offline, version unavailable right now')}`);
          return { parts: [T(lines.join('\n'))], chips: [CHIP.join(), CHIP.players()], ent: srv };
        } },

      { id: 'servers', phrases: ['welche server', 'which servers', 'what servers', 'deine server', 'seine server', 'server hast', 'server hat', 'wie viele server', 'how many servers'],
        answer: () => ({ parts: [
          T(L('Kommt drauf an, welche du meinst:', 'Depends which ones you mean:')),
          T(L(`**Minecraft:** ${minecraftServers.map(s => s.name).join(', ')}\n**Maschinen:** ${CONFIG.hardware.map(h => h.title).join(', ')}`,
            `**Minecraft:** ${minecraftServers.map(s => s.name).join(', ')}\n**Machines:** ${CONFIG.hardware.map(h => h.title).join(', ')}`)),
        ], chips: [CHIP.mc(), CHIP.hw(), CHIP.status()] }) },

      { id: 'mc', words: ['minecraft', 'mc', 'smp', 'modpack', 'ip'], weak: ['server', 'adresse', 'address', 'zocken', 'spielen', 'spiel'],
        phrases: ['server ip', 'server adresse'], boost: ['server'],
        answer: (c) => {
          const srv = firstEnt(c.ents, 'server');
          if (srv) {
            const st = mcState[srv.index], s = minecraftServers[srv.index];
            const lead = st.status === 'online'
              ? pickOne([L(`${s.name} läuft gerade.`, `${s.name} is up right now.`), L(`${s.name} ist online.`, `${s.name} is online.`)])
              : st.status === 'checking' ? L(`${s.name} wird gerade noch geprüft.`, `${s.name} is still being checked.`)
              : L(`${s.name} ist gerade offline.`, `${s.name} is offline right now.`);
            return { parts: [T(lead), H(serversCard([srv.index]))], chips: [CHIP.join(), CHIP.players(), L('Und der andere?', 'And the other one?')], ent: srv,
              actions: [act(L('Zu Minecraft springen', 'Go to Minecraft'), 'scroll', 'minecraft')] };
          }
          const on = mcState.filter(x => x.status === 'online').length, n = minecraftServers.length;
          const lead = on === n ? L(`Max hat ${n} Minecraft-Server, alle sind gerade online.`, `Max runs ${n} Minecraft servers, all of them online right now.`)
            : on === 0 ? L(`Max hat ${n} Minecraft-Server, gerade ist aber keiner online.`, `Max runs ${n} Minecraft servers, but none is online right now.`)
            : L(`Max hat ${n} Minecraft-Server, ${on} davon ist gerade online.`, `Max runs ${n} Minecraft servers, ${on} of them online right now.`);
          return { parts: [T(lead), H(serversCard(minecraftServers.map((_, i) => i))), A([act(L('Zu Minecraft springen', 'Go to Minecraft'), 'scroll', 'minecraft')])],
            chips: [CHIP.join(), CHIP.players(), CHIP.status()] };
        } },

      { id: 'status', words: ['online', 'offline', 'status', 'down', 'erreichbar', 'kaputt', 'lauft', 'up', 'ausfall', 'storung'], weak: ['geht', 'funktioniert', 'works'],
        phrases: ['ist alles online', 'is everything online', 'alles online', 'is it down', 'ist was kaputt'], boost: ['server', 'service'],
        answer: (c) => {
          const srv = firstEnt(c.ents, 'server'), svc = firstEnt(c.ents, 'service');
          if (srv) return HELP_INTENTS.find(i => i.id === 'mc').answer(c);
          if (svc) return HELP_INTENTS.find(i => i.id === 'services').answer(c);
          if (stillChecking()) return { parts: [T(L('Ich prüfe gerade noch alles. Frag in ein paar Sekunden nochmal.', 'Still checking everything. Ask again in a few seconds.'))], chips: [CHIP.status()] };
          const off = [...services.filter((_, i) => svcState[i].status === 'offline').map(s => s.name), ...minecraftServers.filter((_, i) => mcState[i].status === 'offline').map(s => s.name)];
          const lead = !off.length
            ? pickOne([L(`Alles grün: ${totalChecks()} von ${totalChecks()} online.`, `All green: ${totalChecks()} of ${totalChecks()} online.`), L('Alles läuft. Seltener Moment, genieß ihn.', 'Everything is up. Rare moment, enjoy it.')])
            : L(`${onlineCount()} von ${totalChecks()} laufen. Offline: ${off.join(', ')}.`, `${onlineCount()} of ${totalChecks()} are up. Offline: ${off.join(', ')}.`);
          const checked = [svcCheckedAt, mcCheckedAt].filter(Boolean).sort((a, b) => b - a)[0];
          return { parts: [T(lead), H(statusCard()), ...(checked ? [T(L(`Zuletzt geprüft um ${timeStr(checked)}. Ich prüfe automatisch alle paar Minuten.`, `Last checked at ${timeStr(checked)}. I re-check automatically every few minutes.`))] : [])],
            chips: [CHIP.mc(), CHIP.services()] };
        } },

      { id: 'ram', words: ['meisten', 'starkste', 'grosste', 'vergleich', 'compare', 'most', 'biggest', 'strongest'],
        phrases: ['mehr ram', 'am meisten ram', 'most ram', 'more ram', 'welcher hat mehr', 'which has more'],
        answer: () => {
          const withRam = CONFIG.hardware.map(h => ({ h, gb: parseGB(hwSpec(h, 'RAM')) })).filter(x => x.gb);
          if (!withRam.length) return { parts: [T(L('Dazu habe ich keine RAM-Angaben.', 'I have no RAM numbers for that.'))] };
          withRam.sort((a, b) => b.gb - a.gb);
          const total = Math.round(withRam.reduce((n, x) => n + x.gb, 0));
          return { parts: [
            T(L(`Am meisten RAM hat **${withRam[0].h.title}** mit ${hwSpec(withRam[0].h, 'RAM')}.`, `**${withRam[0].h.title}** has the most RAM with ${hwSpec(withRam[0].h, 'RAM')}.`)),
            T(withRam.map(x => `${x.h.title}: ${hwSpec(x.h, 'RAM')}`).join('\n')),
            T(L(`Zusammen sind das rund ${total} GB.`, `That's roughly ${total} GB combined.`)),
          ], chips: [CHIP.hw(), CHIP.status()] };
        } },

      { id: 'hw', words: ['hardware', 'specs', 'spezifikationen', 'cpu', 'gpu', 'ram', 'prozessor', 'grafikkarte', 'speicher', 'storage', 'setup', 'maschine', 'maschinen', 'rechner', 'betriebssystem', 'os'],
        weak: ['server', 'pc'], boost: ['hw'],
        answer: (c) => {
          const hwEnt = firstEnt(c.ents, 'hw');
          if (hwEnt) {
            const h = CONFIG.hardware[hwEnt.index];
            const intro = HW_INTRO[h.title];
            return { parts: [
              ...(intro ? [T(L(intro[0], intro[1]))] : []),
              H(kvCard(`max@${h.title}`, h.specs.map(x => [x.label, x.value]))),
            ], chips: [L('Und der andere?', 'And the other one?'), CHIP.ram(), CHIP.status()], ent: hwEnt,
              actions: [act(L('Zur Hardware springen', 'Go to hardware'), 'scroll', 'hardware')] };
          }
          const lines = CONFIG.hardware.map(h => `**${h.title}:** ${[hwSpec(h, 'CPU'), hwSpec(h, 'RAM'), hwSpec(h, 'OS')].filter(Boolean).join(', ')}`);
          return { parts: [
            T(L(`Max hat ${CONFIG.hardware.length} Maschinen:`, `Max runs ${CONFIG.hardware.length} machines:`)),
            T(lines.join('\n')),
            A([act(L('Zur Hardware springen', 'Go to hardware'), 'scroll', 'hardware')]),
          ], chips: CONFIG.hardware.map(h => L(`Mehr zu ${h.title}`, `More about ${h.title}`)).concat(CHIP.ram()).slice(0, 4) };
        } },

      { id: 'services', words: ['service', 'services', 'dienste', 'dienst', 'selfhosted', 'selfhost', 'docker', 'container', 'hosted'], boost: ['service'],
        answer: (c) => {
          const svc = firstEnt(c.ents, 'service');
          const idx = svc ? [svc.index] : services.map((_, i) => i);
          const lead = svc
            ? L(`${services[svc.index].name} (${services[svc.index].descDe}) ist gerade ${statusWord(svcState[svc.index].status)}.`, `${services[svc.index].name} (${services[svc.index].descEn}) is ${statusWord(svcState[svc.index].status)} right now.`)
            : L(`Öffentlich erreichbar sind ${services.length} selbstgehostete Services:`, `There are ${services.length} public self-hosted services:`);
          const card = `<div class="help-card">${idx.map(i => `
            <div class="hc-top hc-line"><span class="status-dot ${svcState[i].status}"></span><strong>${esc(services[i].name)}</strong><span class="hc-meta">${esc(currentLang === 'de' ? services[i].descDe : services[i].descEn)}${svcState[i].ms != null ? `, ${svcState[i].ms} ms` : ''}</span></div>`).join('')}</div>`;
          return { parts: [T(lead), H(card), A(idx.map(i => act(L(`${services[i].name} öffnen`, `Open ${services[i].name}`), 'link', services[i].url)))],
            chips: [CHIP.status(), CHIP.hw()], ent: svc };
        } },

      { id: 'work', words: ['commit', 'commits', 'neuestes', 'latest', 'zuletzt', 'arbeitet', 'arbeitest'],
        phrases: ['woran arbeit', 'working on', 'letzter commit', 'last commit', 'was macht max', 'what is max doing', 'what s max working'],
        answer: () => {
          if (ghState.status !== 'ok') return { parts: [T(L('GitHub antwortet gerade nicht, deshalb sehe ich keine Aktivität.', 'GitHub isn\'t answering right now, so I can\'t see any activity.'))],
            actions: [act(L('GitHub öffnen', 'Open GitHub'), 'link', `https://github.com/${GH.user}`)] };
          const log = ghState.events ? buildLog(ghState.events).slice(0, 3) : [];
          const newest = [...ownRepos(ghState.repos)].sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))[0];
          const parts = [];
          if (newest) parts.push(T(L(`Zuletzt aktiv war er an **${newest.name}** (${relTime(newest.pushed_at)}).`, `Most recently he worked on **${newest.name}** (${relTime(newest.pushed_at)}).`)), H(repoCard(newest)));
          if (log.length) parts.push(T(L('Die letzten Commits:', 'Latest commits:')), T(log.map(l => `\`${l.sha}\` ${l.msg} (${l.repo}, ${relTime(l.at)})`).join('\n')));
          if (!parts.length) parts.push(T(L('Gerade sehe ich keine öffentliche Aktivität.', 'No public activity to see right now.')));
          return { parts, chips: [CHIP.repos(), CHIP.langs()], ent: newest ? { type: 'repo', name: newest.name } : null };
        } },

      { id: 'langs', words: ['programmiersprache', 'programmiersprachen', 'languages', 'java', 'python', 'javascript', 'glsl', 'kotlin'],
        phrases: ['welche sprachen', 'welche sprache', 'which languages', 'what languages', 'programmiert in'],
        answer: () => {
          if (ghState.status !== 'ok') return { parts: [T(L('GitHub antwortet gerade nicht.', 'GitHub isn\'t answering right now.'))] };
          const counts = {};
          ownRepos(ghState.repos).forEach(r => { if (r.language) counts[r.language] = (counts[r.language] || 0) + 1; });
          const langs = Object.entries(counts).sort((a, b) => b[1] - a[1]);
          if (!langs.length) return { parts: [T(L('GitHub verrät bei seinen Repos keine Sprachen.', 'GitHub shows no languages for his repos.'))] };
          return { parts: [
            T(L(`Am häufigsten: **${langs[0][0]}**.`, `Most used: **${langs[0][0]}**.`)),
            T(langs.map(([l, n]) => `${l}: ${n} ${n === 1 ? 'Repo' : 'Repos'}`).join('\n')),
            T(L('Gezählt nach Anzahl der Repos, nicht nach Codezeilen.', 'Counted by number of repos, not lines of code.')),
          ], chips: [CHIP.repos(), CHIP.work()] };
        } },

      { id: 'repos', words: ['projekt', 'projekte', 'project', 'projects', 'github', 'repo', 'repos', 'repository', 'code', 'programmier', 'mods', 'addons', 'entwickelt', 'coding', 'baut', 'bastelt'],
        weak: ['mod', 'addon'], boost: ['repo'],
        answer: (c) => {
          if (ghState.status !== 'ok') return { parts: [T(L('GitHub antwortet gerade nicht. Schau direkt auf seinem Profil vorbei.', 'GitHub isn\'t answering right now. Check his profile directly.'))],
            actions: [act(L('GitHub öffnen', 'Open GitHub'), 'link', `https://github.com/${GH.user}`)] };
          const repoEnt = firstEnt(c.ents, 'repo');
          if (repoEnt) {
            const r = ghState.repos.find(x => x.name === repoEnt.name);
            const clone = `git clone ${safeUrl(r.clone_url) || safeUrl(r.html_url) + '.git'}`;
            return { parts: [
              T(r.description ? `**${r.name}:** ${r.description}` : L(`Zu **${r.name}** gibt es keine Beschreibung, aber hier ist die Karte:`, `**${r.name}** has no description, but here's the card:`)),
              H(repoCard(r)),
              ...(r.topics?.length ? [T(L('Themen: ', 'Topics: ') + r.topics.map(x => `#${x}`).join(' '))] : []),
              A([act(L('Auf GitHub öffnen', 'Open on GitHub'), 'link', r.html_url), act('git clone', 'copy', clone)]),
            ], chips: [CHIP.work(), CHIP.repos()], ent: repoEnt };
          }
          const shown = pickRepos(ghState.repos), total = ownRepos(ghState.repos).length;
          return { parts: [
            T(L(`Max hat ${total} öffentliche Repos. Gerade auf der Seite:`, `Max has ${total} public repos. Currently on the page:`)),
            H(shown.slice(0, 4).map(repoCard).join('')),
            A([act(L('Zu den Projekten', 'Go to projects'), 'scroll', 'projects'), act(L('Alle auf GitHub', 'All on GitHub'), 'link', `https://github.com/${GH.user}`)]),
          ], chips: [CHIP.work(), CHIP.langs()] };
        } },

      { id: 'music', words: ['musik', 'music', 'spotify', 'song', 'lied', 'hort', 'listening', 'track', 'playlist'],
        phrases: ['was lauft gerade', 'was hort', 'now playing', 'what s playing', 'whats playing'],
        answer: () => {
          if (npState.status === 'playing') {
            const d = npState.data;
            return { parts: [T(L(`Gerade läuft **${d.title}** von ${d.artist}.`, `Now playing: **${d.title}** by ${d.artist}.`))],
              actions: safeUrl(d.songUrl) ? [act(L('Auf Spotify öffnen', 'Open on Spotify'), 'link', d.songUrl)] : [], chips: [CHIP.surprise(), CHIP.about()] };
          }
          return { parts: [T(npState.status === 'error'
            ? L('Den Spotify-Status kann ich gerade nicht abrufen.', 'I can\'t reach the Spotify status right now.')
            : pickOne([L('Gerade läuft nichts. Stille im Serverraum.', 'Nothing playing right now. Silence in the server room.'), L('Gerade ist Pause, kein Song aktiv.', 'Quiet right now, no song playing.')]))],
            chips: [CHIP.surprise(), CHIP.about()] };
        } },

      { id: 'work_job', words: ['praktikum', 'praktikant', 'werkstudent', 'internship', 'intern', 'job', 'bewerbung', 'bewerben', 'hire', 'hiring', 'einstellen', 'azubi', 'lebenslauf', 'cv', 'recruiter'],
        answer: () => ({ parts: [
          T(L('Max bastelt gern an Servern.', 'Max likes to tinker with servers.')),
          T(L('Für alles Berufliche schreibst du ihn am besten direkt an:', 'For anything work-related, best contact him directly:')),
          A(socials.map(s => s.url ? act(s.platform, 'link', s.url) : act(`${s.platform} ${t().copy}`, 'copy', s.copy || s.handle))),
        ], chips: [CHIP.work(), CHIP.hw()] }) },

      { id: 'contact', words: ['kontakt', 'contact', 'discord', 'erreich', 'reach', 'schreib', 'nachricht', 'message', 'email', 'mail', 'melden', 'anschreiben', 'dm', 'social', 'socials'],
        answer: () => ({ parts: [
          T(pickOne([L('So erreichst du Max:', 'Here\'s how to reach Max:'), L('Am schnellsten geht\'s hier:', 'Fastest way:')])),
          T(socials.map(s => `**${s.platform}:** ${s.handle}`).join('\n')),
          A(socials.flatMap(s => [act(`${s.platform} ${t().copy}`, 'copy', s.copy || s.handle), ...(s.url ? [act(L(`${s.platform} öffnen`, `Open ${s.platform}`), 'link', s.url)] : [])])),
        ], chips: [CHIP.about(), CHIP.work()] }) },

      { id: 'private', words: ['alt', 'alter', 'age', 'wohnt', 'wohnort', 'telefon', 'handynummer', 'nummer', 'phone', 'freundin', 'girlfriend', 'gehalt'],
        phrases: ['wie alt', 'how old', 'wo wohnt', 'where does he live'],
        answer: () => ({ parts: [T(L('Private Sachen gebe ich nicht raus. Wenn du ihn kennenlernen willst, schreib ihm einfach.', 'I don\'t share private stuff. If you want to get to know him, just message him.'))],
          chips: [CHIP.contact(), CHIP.about()] }) },

      { id: 'about', weak: ['max'], words: ['ausbildung', 'beruf', 'about', 'hobby', 'hobbys', 'person', 'interessen'],
        phrases: ['wer ist', 'who is', 'erzahl was uber', 'tell me about', 'uber max', 'about max'],
        answer: () => ({ parts: [
          T(L('Max bastelt gern an Servern.', 'Max likes to tinker with servers.')),
          T(L('Das hier ist ein Beispieltext.', 'This is sample text.')),
          T(L('Am meisten Spaß macht ihm das Ausprobieren.', 'What he enjoys most is trying things out.')),
        ], chips: [CHIP.work(), CHIP.hw(), CHIP.contact()] }) },

      { id: 'site', words: ['framework', 'stack', 'quellcode', 'sourcecode', 'gebaut', 'built', 'webseite', 'website', 'homepage'], weak: ['seite', 'site'],
        phrases: ['wie ist die seite', 'wer hat die seite', 'how was this', 'tech stack', 'source code'],
        answer: () => ({ parts: [
          T(L('Die ganze Seite ist eine einzige HTML-Datei, ohne Framework.', 'The whole site is a single HTML file, no framework.')),
          T(L('**Live-Daten:** mcsrvstat.us für Minecraft, die GitHub-API für Projekte und ein eigener Proxy für Spotify\n**3D-Skin:** skinview3d\n**Schrift:** JetBrains Mono',
            '**Live data:** mcsrvstat.us for Minecraft, the GitHub API for projects and a custom proxy for Spotify\n**3D skin:** skinview3d\n**Font:** JetBrains Mono')),
        ], chips: [L('Gibt es Geheimnisse?', 'Any secrets?'), CHIP.theme()] }) },

      { id: 'theme', words: ['theme', 'themes', 'farbe', 'farben', 'color', 'colors', 'colour', 'amber', 'crt', 'design', 'aussehen'],
        phrases: ['dark mode', 'light mode', 'andere farbe'],
        answer: () => ({ parts: [
          T(L('Klar, such dir eine Farbe aus:', 'Sure, pick a color:')),
          A([act('green', 'theme', 'green'), act('amber', 'theme', 'amber'), act('ice', 'theme', 'ice'), act('mono', 'theme', 'mono'), act(L('CRT an/aus', 'CRT on/off'), 'crt', '1')]),
          T(L('Geht auch unten in der Shell mit `theme amber`.', 'Also works in the shell below with `theme amber`.')),
        ], chips: [CHIP.surprise()] }) },

      { id: 'secrets', words: ['geheim', 'geheimnis', 'geheimnisse', 'easter', 'secret', 'secrets', 'versteckt', 'konami', 'cheat', 'shell', 'terminal', 'befehl'],
        answer: () => ({ parts: [
          T(L('Psst. Ein paar Dinge:', 'Psst. A few things:')),
          T(L('1. Unten auf der Seite ist eine echte Shell. Tipp `help`.\n2. Drück irgendwo `/`, dann landest du direkt dort.\n3. Kennst du den Konami-Code? ↑↑↓↓←→←→ B A',
            '1. There\'s a real shell at the bottom of the page. Type `help`.\n2. Press `/` anywhere to jump right there.\n3. Know the Konami code? ↑↑↓↓←→←→ B A')),
          A([act(L('Zur Shell', 'Go to shell'), 'shell', ''), act(L('Snake starten', 'Start snake'), 'cmd', 'snake')]),
        ], chips: [CHIP.theme(), CHIP.joke()] }) },

      { id: 'game', words: ['snake', 'game', 'minispiel', 'langweilig', 'bored', 'zeitvertreib'], weak: ['spiel'],
        answer: () => ({ parts: [T(L('Unten in der Shell wohnt ein Snake. Steuerung mit Pfeiltasten, auf dem Handy wischen.', 'There\'s a snake game in the shell below. Arrow keys, or swipe on mobile.')),
          A([act(L('Snake starten', 'Start snake'), 'cmd', 'snake')])], chips: [CHIP.joke(), CHIP.theme()] }) },

      { id: 'time', words: ['uhrzeit', 'spat', 'time', 'datum', 'date', 'heute', 'wochentag'], phrases: ['wie spat', 'what time', 'welcher tag'],
        answer: () => ({ parts: [T(L(`Bei dir ist es ${new Date().toLocaleString('de-DE', { weekday: 'long', hour: '2-digit', minute: '2-digit' })} Uhr.`,
          `It's ${new Date().toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' })} where you are.`))] }) },

      { id: 'lang', words: ['englisch', 'english', 'deutsch', 'german'], phrases: ['sprache wechseln', 'switch language', 'speak english', 'auf deutsch', 'in english'],
        answer: (c) => {
          const toEn = c.tokens.some(tk => ['englisch', 'english'].includes(tk)) || (!c.tokens.some(tk => ['deutsch', 'german'].includes(tk)) && currentLang === 'de');
          setLang(toEn ? 'en' : 'de');
          return { parts: [T(L('Alles klar, ab jetzt auf Deutsch.', 'Alright, English from now on.'))], chips: TOPICS() };
        } },

      { id: 'joke', words: ['witz', 'witze', 'joke', 'jokes', 'lustig', 'funny', 'flachwitz'],
        answer: () => {
          let pool = JOKES.map((_, i) => i).filter(i => !mem.jokes.includes(i));
          if (!pool.length) { mem.jokes = []; pool = JOKES.map((_, i) => i); }
          const i = pickOne(pool);
          mem.jokes.push(i);
          return { parts: [T(L(JOKES[i][0], JOKES[i][1]))], chips: [CHIP.joke(), CHIP.surprise()] };
        } },

      { id: 'surprise', words: ['uberrasch', 'surprise', 'random', 'zufall', 'irgendwas'], phrases: ['fun fact', 'fakt'],
        answer: (c) => {
          const options = [
            () => HELP_INTENTS.find(i => i.id === 'joke').answer(c),
            () => HELP_INTENTS.find(i => i.id === 'ram').answer(c),
            () => HELP_INTENTS.find(i => i.id === 'secrets').answer(c),
            () => HELP_INTENTS.find(i => i.id === 'theme').answer(c),
            () => ({ parts: [T(L('Fun Fact: Diese Seite fragt beim Laden live bei Minecraft, GitHub und Spotify nach. Alles, was ich dir sage, ist also aktuell.',
              'Fun fact: this page asks Minecraft, GitHub and Spotify for live data on load. Everything I tell you is current.'))], chips: [CHIP.status(), CHIP.surprise()] }),
          ];
          return pickOne(options)();
        } },

      { id: 'thanks', words: ['danke', 'dankeschon', 'thx', 'thanks', 'thank', 'merci', 'dank', 'ty'],
        answer: () => ({ parts: [T(pickOne([L('Gern! Sonst noch was?', 'You\'re welcome! Anything else?'), L('Immer gern. Frag ruhig weiter.', 'Anytime. Ask away.')]))], chips: TOPICS().slice(0, 4) }) },

      { id: 'bye', words: ['tschuss', 'ciao', 'bye', 'goodbye', 'tschau', 'cya'], phrases: ['bis dann', 'bis spater', 'see you', 'bis bald'],
        answer: () => ({ parts: [T(pickOne([L('Bis dann! Ich bleib hier unten rechts.', 'See you! I\'ll be down here in the corner.'), L('Ciao! Die Server laufen weiter.', 'Bye! The servers keep running.')]))] }) },

      { id: 'howareyou', phrases: ['wie gehts', 'wie geht es', 'how are you', 'alles gut bei dir', 'how s it going', 'hows it going'],
        answer: () => {
          if (stillChecking()) return { parts: [T(L('Gut, danke! Ich prüfe gerade noch die Server.', 'Good, thanks! Still checking the servers.'))], chips: TOPICS().slice(0, 4) };
          const off = totalChecks() - onlineCount();
          return { parts: [T(off === 0 ? L('Bestens. Alle Server sind online, also läuft auch bei mir alles.', 'Great. All servers are online, so I\'m fine too.')
            : L(`Geht so: ${off} ${off === 1 ? 'Dienst ist' : 'Dienste sind'} gerade offline. Sonst alles gut.`, `Okay-ish: ${off} ${off === 1 ? 'service is' : 'services are'} offline right now. Otherwise fine.`))],
            chips: [CHIP.status(), CHIP.surprise()] };
        } },

      { id: 'compliment', words: ['cool', 'nice', 'geil', 'krass', 'stark', 'toll', 'super', 'awesome', 'great', 'sick', 'nett', 'beautiful', 'mega'],
        answer: () => ({ parts: [T(pickOne([L('Danke! Sag das Max, er freut sich.', 'Thanks! Tell Max, he\'ll be happy.'), L('Freut mich! Alles aus einer einzigen HTML-Datei.', 'Glad you like it! All from a single HTML file.')]))],
          chips: [L('Wie ist die Seite gebaut?', 'How was this built?'), CHIP.contact()] }) },

      { id: 'insult', words: ['dumm', 'doof', 'blod', 'scheisse', 'nutzlos', 'useless', 'stupid', 'dumb', 'kacke', 'mist', 'bescheuert'],
        answer: () => ({ parts: [T(L('Autsch. Ich bin halt nur ein Bot mit Stichwortliste. Vielleicht klappt\'s mit einer davon:', 'Ouch. I\'m just a bot with a keyword list. Maybe one of these works:'))], chips: TOPICS() }) },

      { id: 'laugh', words: ['haha', 'hahaha', 'hehe', 'lol', 'xd', 'lmao', 'rofl'],
        answer: () => ({ parts: [T(pickOne([L('Freut mich, dass ich unterhalte.', 'Glad I\'m entertaining.'), L('Ich bin auch witziger als ich aussehe.', 'I\'m funnier than I look.')]))], chips: [CHIP.joke(), CHIP.surprise()] }) },

      { id: 'meaning', phrases: ['sinn des lebens', 'meaning of life', 'antwort auf alles'],
        answer: () => ({ parts: [T('42.'), T(L('Die Frage dazu suchen wir noch.', 'We\'re still looking for the question.'))], chips: [CHIP.joke()] }) },
    ];
    const intentById = (id) => HELP_INTENTS.find(i => i.id === id);

    // Welche Absicht passt bei welchem Entity-Typ, wenn nur ein Name genannt wird ("und zuhause?")
    const ENT_DEFAULT = { server: 'mc', hw: 'hw', service: 'services', repo: 'repos' };
    const SAME_DOMAIN = { server: ['mc', 'status', 'players', 'join', 'version'], hw: ['hw'], service: ['services', 'status'], repo: ['repos'] };
    const MORE_WORDS = ['mehr', 'details', 'detail', 'genauer', 'ausfuhrlicher', 'more', 'weiter', 'erzahl', 'tell'];
    const OTHER_WORDS = ['andere', 'anderen', 'anderer', 'other', 'zweite', 'second', 'naechste', 'nachste', 'next'];

    function scoreIntent(intent, c) {
      let score = 0;
      // jedes Wort der Frage zählt pro Thema nur einmal (Synonyme werden nicht doppelt gewertet)
      for (const tk of c.tokens) {
        let best = 0;
        for (const w of intent.words || []) best = Math.max(best, tokenHit(tk, w));
        for (const w of intent.weak || []) best = Math.max(best, tokenHit(tk, w) / 2);
        score += best;
      }
      for (const p of intent.phrases || []) if (c.qflat.includes(` ${flat(p).trim()} `) || c.qflat.includes(flat(p).trim() + ' ')) score += 4;
      if (intent.boost && c.ents.some(e => intent.boost.includes(e.type))) score += 2;
      return score;
    }

    function understand(raw) {
      const c = { raw, tokens: tokenize(raw), qflat: flat(raw) };
      c.ents = findEntities(c.tokens, c.qflat);
      const scored = HELP_INTENTS.map(intent => ({ intent, score: scoreIntent(intent, c) })).sort((a, b) => b.score - a.score);
      const best = scored[0];

      // Nachfragen: "und der andere?"
      if (mem.ent && c.tokens.some(tk => OTHER_WORDS.includes(tk)) && !c.ents.length) {
        const list = mem.ent.type === 'server' ? minecraftServers : mem.ent.type === 'hw' ? CONFIG.hardware : mem.ent.type === 'service' ? services : null;
        if (list && list.length > 1) {
          c.ents = [{ type: mem.ent.type, index: (mem.ent.index + 1) % list.length }];
          return run(intentById(mem.last) || intentById(ENT_DEFAULT[mem.ent.type]), c);
        }
      }
      if (!mem.ent && mem.last && c.tokens.some(tk => OTHER_WORDS.includes(tk)) && !c.ents.length) {
        const type = Object.keys(SAME_DOMAIN).find(k => SAME_DOMAIN[k].includes(mem.last));
        const names = type === 'server' ? minecraftServers.map(s => s.name) : type === 'hw' ? CONFIG.hardware.map(h => h.title) : type === 'service' ? services.map(s => s.name) : null;
        if (names) return { parts: [T(L('Welchen meinst du?', 'Which one do you mean?'))], chips: names };
      }
      // Nur ein Name genannt ("und zuhause?", "smp?")
      if (c.ents.length && best.score < 3) {
        const e = c.ents[0];
        const keep = mem.last && SAME_DOMAIN[e.type]?.includes(mem.last) ? mem.last : ENT_DEFAULT[e.type];
        return run(intentById(keep), c);
      }
      // Nachfragen: "mehr dazu" / "details"
      if (mem.last && c.tokens.length <= 4 && c.tokens.some(tk => MORE_WORDS.includes(tk)) && best.score < 4) {
        if (mem.ent && !c.ents.length) c.ents = [mem.ent];
        return run(intentById(mem.last), c);
      }
      if (best.score >= 2) return run(best.intent, c);
      return fallback(c, scored);
    }

    function run(intent, c) {
      const res = intent.answer(c) || { parts: [] };
      mem.last = intent.id;
      mem.ent = res.ent || (c.ents[0] && SAME_DOMAIN[c.ents[0].type]?.includes(intent.id) ? c.ents[0] : null);
      mem.strikes = 0;
      if (res.actions?.length) res.parts.push(A(res.actions));
      return res;
    }

    // Gestufte Antwort, wenn nichts passt: nicht beim Nutzer die Schuld suchen, Alternativen zeigen, nach 3x an Max verweisen
    function fallback(c, scored) {
      mem.strikes++;
      const near = scored.find(s => s.score > 0 && s.intent.words?.length);
      if (mem.strikes >= 3) {
        mem.strikes = 0;
        return { parts: [
          T(L('Da komme ich nicht weiter, sorry. Ich kann nur, was mir beigebracht wurde.', 'I\'m stuck on that one, sorry. I only know what I was taught.')),
          T(L('Frag Max am besten direkt:', 'Best ask Max directly:')),
          A(socials.flatMap(s => [act(`${s.platform} ${t().copy}`, 'copy', s.copy || s.handle), ...(s.url ? [act(L(`${s.platform} öffnen`, `Open ${s.platform}`), 'link', s.url)] : [])])),
        ], chips: TOPICS().slice(0, 3) };
      }
      const intro = mem.strikes === 1
        ? pickOne([L('Hm, darauf habe ich keine Antwort.', 'Hmm, I don\'t have an answer for that.'), L('Das kann ich leider nicht beantworten.', 'Sorry, I can\'t answer that one.')])
        : pickOne([L('Auch dazu weiß ich nichts, ich bin eher der Server-Typ.', 'No luck there either, I\'m more of a server guy.'), L('Das ist mir zu hoch. Bei diesen Themen kenne ich mich aus:', 'That\'s beyond me. These are the topics I know:')]);
      const suggestion = near ? (near.intent.id in CHIP ? CHIP[near.intent.id]() : null) : null;
      return { parts: [
        T(intro),
        ...(suggestion ? [T(L(`Meinst du vielleicht: „${suggestion}“?`, `Did you mean: "${suggestion}"?`))] : [T(L('Frag mich zu Minecraft, Hardware, Projekten oder Kontakt, oder tipp unten auf ein Thema.', 'Ask me about Minecraft, hardware, projects or contact, or tap a topic below.'))]),
      ], chips: suggestion ? [suggestion, ...TOPICS().filter(x => x !== suggestion).slice(0, 3)] : TOPICS() };
    }

    // --- Darstellung ---
    const helpPanel = $('help-panel'), helpFab = $('help-fab'), helpMsgs = $('help-msgs');
    const helpInput = $('help-input'), helpForm = $('help-form'), helpTeaser = $('help-teaser');
    const HELP_STORE = 'help-chat-v2';
    let helpQueue = Promise.resolve();
    let lastQuestion = '';

    function mdLite(s) {
      return esc(s)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code>$1</code>');
    }

    function helpSave() {
      try {
        const html = [...helpMsgs.children].filter(el => !el.classList.contains('typing')).slice(-80).map(el => el.outerHTML).join('');
        sessionStorage.setItem(HELP_STORE, JSON.stringify({ html, mem: { last: mem.last, ent: mem.ent, strikes: mem.strikes, jokes: mem.jokes } }));
      } catch {}
    }
    function helpRestore() {
      try {
        const saved = JSON.parse(sessionStorage.getItem(HELP_STORE) || 'null');
        if (!saved?.html) return false;
        helpMsgs.innerHTML = saved.html;
        mem = { ...mem, ...saved.mem };
        return true;
      } catch { return false; }
    }

    const helpScroll = () => { helpMsgs.scrollTop = helpMsgs.scrollHeight; };
    const nowTime = () => new Date().toLocaleTimeString(t().locale, { hour: '2-digit', minute: '2-digit' });

    function addEl(cls, html) {
      const el = document.createElement('div');
      el.className = cls;
      el.innerHTML = html;
      helpMsgs.appendChild(el);
      helpScroll();
      return el;
    }

    function chipsHtml(list) {
      return list.map(q => `<button class="help-chip" type="button" data-ask="${esc(q)}">${esc(q)}</button>`).join('');
    }

    function actionsHtml(items) {
      return items.map(a => {
        if (a.kind === 'link') return `<a class="help-act" href="${esc(safeUrl(a.value))}" target="_blank" rel="noopener">${esc(a.label)} ↗</a>`;
        if (a.kind === 'copy') return `<button class="help-act copy-btn" type="button" data-copy="${esc(a.value)}">${esc(a.label)}</button>`;
        return `<button class="help-act" type="button" data-act="${esc(a.kind)}" data-val="${esc(a.value)}">${esc(a.label)}${a.kind === 'scroll' ? ' ↓' : ''}</button>`;
      }).join('');
    }

    function showAnswer(res) {
      helpQueue = helpQueue.then(async () => {
        const wait = (ms) => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms));
        for (const part of res.parts) {
          if (part.t === 'actions') { if (part.items.length) addEl('help-acts', actionsHtml(part.items)); continue; }
          const typing = addEl('msg bot typing', '<span></span><span></span><span></span>');
          typing.setAttribute('aria-hidden', 'true');
          const len = part.t === 'text' ? part.s.length : 120;
          await wait(Math.min(1100, 320 + len * 9));
          typing.remove();
          if (part.t === 'text') addEl('msg bot', mdLite(part.s));
          else addEl('msg bot msg-card', part.s);
          await wait(120);
        }
        addEl('msg-time bot', nowTime());
        if (res.chips?.length) addEl('help-chips', chipsHtml(res.chips));
        helpSave();
      });
      return helpQueue;
    }

    function askHelp(question, { silent = false } = {}) {
      const q = String(question || '').trim().slice(0, 200);
      if (!q) return;
      helpMsgs.querySelectorAll('.help-chips').forEach(el => el.remove());
      if (!silent) {
        lastQuestion = q;
        addEl('msg user', esc(q));
        addEl('msg-time user', nowTime());
      }
      showAnswer(understand(q));
    }

    function greet() {
      showAnswer(run(intentById('greet'), { tokens: [], qflat: ' ', ents: [] }));
    }

    function openHelp() {
      hideTeaser();
      helpPanel.hidden = false;
      helpFab.setAttribute('aria-expanded', 'true');
      if (!helpMsgs.children.length && !helpRestore()) greet();
      helpScroll();
      helpInput.focus();
    }
    function closeHelp() {
      helpPanel.hidden = true;
      helpFab.setAttribute('aria-expanded', 'false');
      helpFab.focus();
    }
    function restartHelp() {
      mem = { last: null, ent: null, strikes: 0, jokes: [] };
      helpMsgs.innerHTML = '';
      try { sessionStorage.removeItem(HELP_STORE); } catch {}
      greet();
      helpInput.focus();
    }

    // Kurzer Hinweis am Button, einmal pro Sitzung
    function hideTeaser() {
      helpTeaser.hidden = true;
      helpFab.classList.remove('has-badge');
    }
    setTimeout(() => {
      let seen = false;
      try { seen = sessionStorage.getItem('help-teased') === '1' || !!sessionStorage.getItem(HELP_STORE); } catch {}
      if (seen || !helpPanel.hidden) return;
      try { sessionStorage.setItem('help-teased', '1'); } catch {}
      helpTeaser.hidden = false;
      helpFab.classList.add('has-badge');
    }, 7000);

    helpFab.addEventListener('click', openHelp);
    $('help-teaser-open').addEventListener('click', openHelp);
    $('help-teaser-close').addEventListener('click', hideTeaser);
    $('help-close').addEventListener('click', closeHelp);
    $('help-restart').addEventListener('click', restartHelp);
    helpPanel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeHelp(); } });

    helpInput.addEventListener('input', () => { $('help-send').disabled = !helpInput.value.trim(); });
    helpInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' && !helpInput.value && lastQuestion) { e.preventDefault(); helpInput.value = lastQuestion; $('help-send').disabled = false; }
    });
    helpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = helpInput.value;
      helpInput.value = '';
      $('help-send').disabled = true;
      askHelp(q);
    });

    helpMsgs.addEventListener('click', (e) => {
      const chip = e.target.closest('.help-chip');
      if (chip) { askHelp(chip.dataset.ask); return; }
      const btn = e.target.closest('.help-act[data-act]');
      if (!btn) return;
      const { act: kind, val } = btn.dataset;
      const closeOnMobile = () => { if (matchMedia('(max-width: 520px)').matches) closeHelp(); };
      if (kind === 'scroll') { closeOnMobile(); $(val)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
      else if (kind === 'theme') { setTheme(val); addEl('msg-note', esc(t().themeSet(val))); helpSave(); }
      else if (kind === 'crt') { commands.crt(); addEl('msg-note', esc(document.documentElement.classList.contains('crt') ? t().crtOn.split('.')[0] : t().crtOff)); helpSave(); }
      else if (kind === 'shell') { closeOnMobile(); $('shell').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); shellInput.focus({ preventScroll: true }); }
      else if (kind === 'cmd') { closeHelp(); runCommand(val); }
    });

    // =================================================================
    // THEME — green (Standard) oder amber, wird gespeichert
    // =================================================================
    const THEMES = ['green', 'amber', 'ice', 'mono'];
    const THEME_BG = { green: '#090c0a', amber: '#0c0a07', ice: '#070a0d', mono: '#0a0a0a' };

    function setTheme(name) {
      if (!THEMES.includes(name)) name = 'green';
      if (name === 'green') delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme = name;
      store.set('theme', name);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = THEME_BG[name];
    }

    // Konami-Code (↑↑↓↓←→←→ B A) startet die Matrix
    const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let konamiPos = 0;
    document.addEventListener('keydown', (e) => {
      if (snakeRunning) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      konamiPos = key === KONAMI[konamiPos] ? konamiPos + 1 : (key === KONAMI[0] ? 1 : 0);
      if (konamiPos === KONAMI.length) { konamiPos = 0; startMatrix(); }
    });

    // =================================================================
    // MATRIX — Zeichenregen, Klick oder Taste beendet
    // =================================================================
    function startMatrix() {
      if (reduceMotion) { print(esc(t().matrixReduced)); return; }
      if ($('matrix')) return;
      const canvas = document.createElement('canvas');
      canvas.id = 'matrix';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      const size = 16;
      const glyphs = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789homelab<>/$#';
      const color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#3ddc84';
      let cols, drops;
      const resize = () => {
        canvas.width = innerWidth; canvas.height = innerHeight;
        cols = Math.ceil(canvas.width / size);
        drops = Array.from({ length: cols }, () => Math.floor(Math.random() * -40));
      };
      resize();
      addEventListener('resize', resize);
      ctx.font = `${size}px "JetBrains Mono", monospace`;
      const timer = setInterval(() => {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.font = `${size}px "JetBrains Mono", monospace`;
        for (let i = 0; i < cols; i++) {
          const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
          ctx.fillStyle = Math.random() > 0.97 ? '#ffffff' : color;
          ctx.fillText(ch, i * size, drops[i] * size);
          if (drops[i] * size > canvas.height && Math.random() > 0.975) drops[i] = 0;
          drops[i]++;
        }
      }, 50);
      const stop = () => {
        clearInterval(timer);
        clearTimeout(auto);
        removeEventListener('resize', resize);
        removeEventListener('keydown', stop, true);
        canvas.remove();
        shellInput.focus({ preventScroll: true });
      };
      const auto = setTimeout(stop, 12000);
      canvas.addEventListener('click', stop);
      addEventListener('keydown', stop, true);
    }

    // =================================================================
    // SNAKE — läuft direkt in der Shell
    // =================================================================
    let snakeRunning = false;

    function startSnake() {
      if (snakeRunning) { print(esc(t().snakeRunning)); return; }
      snakeRunning = true;
      const W = 24, H = 12;
      const best = () => parseInt(store.get('snakeBest') || '0', 10);

      const wrap = document.createElement('div');
      wrap.className = 'log-line';
      wrap.innerHTML = `
        <div class="snake-status"></div>
        <pre class="snake-board" tabindex="0" aria-label="Snake"></pre>
        <div class="snake-pad">
          <span></span><button type="button" data-d="0,-1" aria-label="hoch">▲</button><span></span>
          <button type="button" data-d="-1,0" aria-label="links">◀</button><button type="button" data-d="pause" aria-label="Pause">⏸</button><button type="button" data-d="1,0" aria-label="rechts">▶</button>
          <span></span><button type="button" data-d="0,1" aria-label="runter">▼</button><span></span>
        </div>
        <div class="snake-status">${esc(t().snakeHelp)}</div>`;
      shellLog.appendChild(wrap);
      const board = wrap.querySelector('.snake-board');
      const scoreEl = wrap.querySelector('.snake-status');
      shellInput.blur();
      board.focus({ preventScroll: true });
      board.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });

      let snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
      let dir = { x: 1, y: 0 }, queued = [];
      let food, gold = null, eaten = 0, score = 0, speed = 130, timer, paused = false, over = false;
      const level = () => 1 + Math.floor(eaten / 5);

      const freeCell = () => {
        let c;
        do { c = { x: Math.floor(Math.random() * W), y: Math.floor(Math.random() * H) }; }
        while (snake.some(p => p.x === c.x && p.y === c.y) || (food && food.x === c.x && food.y === c.y) || (gold && gold.x === c.x && gold.y === c.y));
        return c;
      };
      const draw = () => {
        let out = '';
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const i = snake.findIndex(p => p.x === x && p.y === y);
            if (i === 0) out += '<span class="h">█</span>';
            else if (i > 0) out += '<span class="b">▓</span>';
            else if (gold && gold.x === x && gold.y === y) out += '<span class="g">◆</span>';
            else if (food.x === x && food.y === y) out += '<span class="f">●</span>';
            else out += '·';
          }
          if (y < H - 1) out += '\n';
        }
        board.innerHTML = out;
        scoreEl.textContent = t().snakeScore(score, level(), Math.max(best(), score)) + (paused ? `  ${t().snakePaused}` : '');
      };
      const turn = (x, y) => {
        if (paused) return;
        const last = queued.length ? queued[queued.length - 1] : dir;
        if (last.x === -x && last.y === -y) return; // keine 180°-Wende
        if (last.x === x && last.y === y) return;
        if (queued.length < 3) queued.push({ x, y });
      };
      const togglePause = () => {
        if (over) return;
        paused = !paused;
        clearTimeout(timer);
        if (!paused) timer = setTimeout(step, speed);
        draw();
      };
      const end = () => {
        if (over) return;
        over = true;
        clearTimeout(timer);
        removeEventListener('keydown', onKey, true);
        wrap.querySelector('.snake-pad').remove();
        snakeRunning = false;
        const record = score > best();
        if (record) store.set('snakeBest', String(score));
        print(esc(t().snakeOver(score, best(), record && score > 0)));
        shellInput.focus({ preventScroll: true });
      };
      const step = () => {
        if (queued.length) dir = queued.shift();
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        const hitWall = head.x < 0 || head.y < 0 || head.x >= W || head.y >= H;
        const hitSelf = snake.slice(0, -1).some(p => p.x === head.x && p.y === head.y);
        if (hitWall || hitSelf) { end(); return; }
        snake.unshift(head);
        let grow = false;
        if (head.x === food.x && head.y === food.y) {
          score++; eaten++; grow = true;
          speed = Math.max(60, speed - 4);
          food = freeCell();
          if (eaten % 5 === 0) gold = { ...freeCell(), ttl: 45 };
        }
        if (gold && head.x === gold.x && head.y === gold.y) { score += 3; grow = true; gold = null; }
        if (!grow) snake.pop();
        if (gold && --gold.ttl <= 0) gold = null;
        draw();
        timer = setTimeout(step, speed);
      };
      const keys = {
        ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
        ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
      };
      function onKey(e) {
        if (e.key === 'Escape' || e.key === 'q') { e.preventDefault(); e.stopPropagation(); end(); return; }
        if (e.key === ' ' || e.key === 'p') { e.preventDefault(); e.stopPropagation(); togglePause(); return; }
        const k = keys[e.key];
        if (!k) return;
        e.preventDefault();
        e.stopPropagation();
        turn(k[0], k[1]);
      }
      addEventListener('keydown', onKey, true);

      // Steuerkreuz (Handy) und Wischen
      wrap.querySelector('.snake-pad').addEventListener('click', (e) => {
        const d = e.target.closest('button')?.dataset.d;
        if (!d) return;
        if (d === 'pause') { togglePause(); return; }
        const [x, y] = d.split(',').map(Number);
        turn(x, y);
      });
      let touch = null;
      board.addEventListener('touchstart', (e) => { touch = e.touches[0]; }, { passive: true });
      board.addEventListener('touchend', (e) => {
        if (!touch) return;
        const dx = e.changedTouches[0].clientX - touch.clientX, dy = e.changedTouches[0].clientY - touch.clientY;
        touch = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
        if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0); else turn(0, Math.sign(dy));
      });

      food = freeCell();
      draw();
      timer = setTimeout(step, 400);
    }

    // =================================================================
    // START
    // =================================================================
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
