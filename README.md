# Homelab-Website

Einseitige Website (Vite, Vanilla JS) mit Live-Daten zu Minecraft-Server, GitHub und Spotify.

## Lokal entwickeln

```bash
npm i
npm run dev      # Dev-Server
npm test         # Tests (vitest)
npm run build    # Produktions-Build nach dist/
```

Inhalte (Texte, Links, Projekte) werden in `src/config.js` gepflegt.

## Docker und Deployment

Bei jedem Push auf `main` baut GitHub Actions (`.github/workflows/docker.yml`) das Image
und laedt es nach `ghcr.io/octocat/homelab-website` hoch (Tags `latest` und `sha-<kurz>`).
Das Image fuehrt beim Bauen die Tests aus; ein fehlgeschlagener Test bricht den Build ab.
Ausgeliefert wird die gebaute Seite von Nginx (`docker/nginx.conf`).

### Einmalige Einrichtung auf dem Server

1. Ordner anlegen und Vorlage kopieren:
   ```bash
   mkdir -p /opt/website && cd /opt/website
   # docker-compose.yml aus dem Repo hierher kopieren
   ```
2. Netzwerk von Nginx Proxy Manager herausfinden und in der `docker-compose.yml`
   (Abschnitt `networks`) eintragen:
   ```bash
   docker network ls
   docker inspect <npm-container> --format '{{json .NetworkSettings.Networks}}'
   ```
3. Nur wenn das Paket **privat** ist: bei ghcr.io anmelden mit einem Personal Access
   Token, das nur `read:packages` hat:
   ```bash
   docker login ghcr.io -u octocat
   ```
   Hinweis: Pakete eines oeffentlichen Repos lassen sich auf GitHub (Package settings)
   auf "public" stellen, dann ist kein Login noetig.
4. Starten:
   ```bash
   docker compose pull && docker compose up -d
   ```

### Proxy Host in Nginx Proxy Manager

- Domain: deine Domain
- Scheme `http`, Forward Hostname `website`, Forward Port `80`
- Reiter SSL: neues Zertifikat per Let's Encrypt, "Force SSL" aktivieren

### Update

```bash
cd /opt/website
docker compose pull && docker compose up -d
```

Optional macht das der auskommentierte Watchtower-Dienst in der `docker-compose.yml`
automatisch (nur fuer diesen Container).

### Zurueckrollen

Im `docker-compose.yml` den Tag auf einen frueheren Commit festlegen, z. B.
`image: ghcr.io/octocat/homelab-website:sha-abc1234`, dann
`docker compose up -d`. Die verfuegbaren Tags stehen auf GitHub unter "Packages".
