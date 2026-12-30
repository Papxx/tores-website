# Homelab-Website

Persönliche Einseiten-Website als Schaltwarte, gebaut mit Vite und Vanilla JS. Alle Inhalte kommen zur Laufzeit
aus einer `config.js`, im Repo liegen nur Beispieldaten.

- Übersicht als Schaltplan: jeder Server und Dienst hängt an einer Leitung, Schalter und Lampen zeigen den echten Zustand
- Live-Daten: Minecraft-Server mit Icon, MOTD und Auslastung, Service-Status mit Verlauf, GitHub-Projekte, Spotify "Now Playing"
- Handbetrieb (Taste `/`): Shell mit eigenem Dateisystem, `help` zeigt die Befehle, aber nicht alle
- Lampenfeld mit Snake, 2048 und Donut
- Erfolge zum Freischalten und eine Auskunft, die Fragen zur Seite beantwortet
- Vier Wandfarben (`theme`), Deutsch und Englisch
- `curl https://<domain>` liefert eine Text-Version

## Lokal entwickeln

```bash
npm i
cp config.example.js config.local.js   # eigene Daten eintragen
npm run dev      # Dev-Server
npm test         # Tests
npm run build    # Produktions-Build nach dist/
```

Ohne `config.local.js` zeigt die Seite die Beispieldaten. Was sich einstellen lässt, steht als Kommentar in der
`config.example.js`, zum Beispiel Standorte (`places`) und eigene Server-Icons (`minecraftIcons`).
Achtung: Ein lokaler Build enthält deine `config.local.js` als `dist/config.js`.

## Private Daten

| Datei | Wo | Inhalt |
| --- | --- | --- |
| `config.example.js` | Repo | Vorlage mit Beispieldaten |
| `config.local.js` | nur lokal | deine echten Inhalte |
| `config.js` | nur auf dem Server | Kopie der `config.local.js` |
| `.env` | nur auf dem Server | Image, Titel und Beschreibung für die Link-Vorschau, Netzwerk |
| `private-terms.txt` | nur lokal, optional | weitere Suchbegriffe für die Prüfung, einer pro Zeile |

Bis auf die Vorlage stehen alle in der `.gitignore`. Was in der `config.js` steht, ist auf der Website trotzdem
öffentlich abrufbar: keine Passwörter oder Tokens eintragen.

Vor jedem Push prüfen:

```bash
npm run check:private                 # alle Dateien, die Git veröffentlichen würde
npm run check:private -- --history    # zusätzlich alle bisherigen Commits
```

Die Prüfung sucht nach E-Mail-Adressen, IPs, UUIDs und Tokens sowie nach Namen, Domains und Geräten aus deiner
`config.local.js`. In GitHub Actions laufen nur die allgemeinen Regeln, weil die private Datei dort fehlt.

## Docker auf dem Server

Bei jedem Push auf `main` testet und baut GitHub Actions das Image und lädt es nach `ghcr.io/<owner>/<repo>` hoch
(Tags `latest` und `sha-<commit>`). Darin stecken nur die Beispieldaten.

1. Ordner anlegen, zum Beispiel `/opt/website`, und diese Dateien hineinlegen:
   - `docker-compose.yml` aus dem Repo
   - `.env`: Kopie der `.env.example`, Werte anpassen
   - `config.js`: Kopie deiner `config.local.js`
2. Die `config.js` für nginx lesbar machen: `chmod 644 config.js`
3. Netzwerk von Nginx Proxy Manager herausfinden und als `NPM_NETWORK` in die `.env` eintragen:
   ```bash
   docker network ls
   docker inspect <npm-container> --format '{{json .NetworkSettings.Networks}}'
   ```
4. Nur bei privatem Paket: mit einem Token anmelden, das ausschließlich `read:packages` darf:
   ```bash
   docker login ghcr.io -u <owner>
   ```
5. Prüfen und starten:
   ```bash
   docker compose config
   docker compose pull && docker compose up -d
   ```

### Proxy Host in Nginx Proxy Manager

- Domain: deine Domain
- Scheme `http`, Forward Hostname `website`, Forward Port `80`
- Reiter SSL: Zertifikat per Let's Encrypt, "Force SSL" aktivieren

### Inhalte ändern

`config.js` auf dem Server bearbeiten, danach:

```bash
docker compose up -d --force-recreate
```

Das ist nötig, weil manche Editoren die Datei beim Speichern ersetzen und der Container dann noch die alte sieht.
Nach Änderungen an der `.env` reicht `docker compose up -d`.

### Update

```bash
docker compose pull && docker compose up -d
```

Automatisch geht es mit dem auskommentierten Watchtower-Dienst in der `docker-compose.yml`.

### Zurückrollen

In der `.env` den Tag auf einen früheren Commit setzen, dann `docker compose up -d`:

```bash
WEBSITE_IMAGE=ghcr.io/<owner>/<repo>:sha-<commit>
```

Die verfügbaren Tags stehen auf GitHub unter "Packages".

## Umstieg von der alten Version

Früher waren die Inhalte fest ins Image eingebaut. Das neue Image enthält nur Beispieldaten, deshalb zählt die
Reihenfolge: **erst den Server vorbereiten, dann das neue Image holen.** Sonst zeigt die Seite die Beispieldaten.
Läuft Watchtower, holt es neue Images von selbst: vorher anhalten oder den Server vor dem Push vorbereiten.

1. Alte Datei sichern: `cp docker-compose.yml docker-compose.yml.alt`
2. Neue `docker-compose.yml`, `.env` und `config.js` anlegen (Schritte 1 bis 3 oben). Eigene Anpassungen aus der
   alten Datei übernehmen, zum Beispiel Ports. Der Netzwerkname steht jetzt in der `.env`.
3. `docker compose config` muss ohne Fehler durchlaufen.
4. `docker compose pull && docker compose up -d`
5. Kontrolle: Die Seite zeigt deine Daten, und `https://<domain>/config.js` liefert deine Datei.
