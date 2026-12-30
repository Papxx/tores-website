#!/usr/bin/env bash
# Startet ein gebautes Image und prüft, ob nginx es richtig ausliefert.
# Aufruf im Hauptordner: bash docker/smoke-test.sh <image>
# Der Container bleibt für "docker logs website-smoke" stehen, der nächste Lauf räumt ihn weg.
set -euo pipefail

image=${1:?Aufruf: bash docker/smoke-test.sh <image>}
name=website-smoke
base=http://127.0.0.1:8089

fail() { echo "FEHLER: $1" >&2; exit 1; }
has() { grep -qiF -- "$2" <<< "$1" || fail "$3"; echo "ok: $3"; }

docker rm -f "$name" > /dev/null 2>&1 || true
docker run -d --name "$name" -p 127.0.0.1:8089:80 \
  -e SITE_TITLE="Smoke Titel" \
  -e SITE_DESCRIPTION="Smoke Beschreibung" \
  -e SITE_URL="https://smoke.example.com/" \
  -v "$PWD/config.example.js:/usr/share/nginx/html/config.js:ro" \
  "$image" > /dev/null

# Der HEALTHCHECK läuft spätestens nach 30 Sekunden zum ersten Mal
status=starting
for _ in $(seq 60); do
  status=$(docker inspect -f '{{.State.Health.Status}}' "$name")
  if [ "$status" = healthy ]; then break; fi
  if [ "$(docker inspect -f '{{.State.Running}}' "$name")" != true ]; then fail "Container ist abgestürzt"; fi
  sleep 1
done
[ "$status" = healthy ] || fail "Container wird nicht healthy (Status: $status)"
echo "ok: Container ist healthy"

docker exec "$name" nginx -t

[ "$(curl -fsS "$base/healthz")" = ok ] || fail "/healthz antwortet nicht mit ok"
echo "ok: /healthz"

# Browser bekommen HTML, curl die Text-Version
browser="Mozilla/5.0"
page=$(curl -fsS -A "$browser" "$base/")
has "$page" '<title>Smoke Titel</title>' "Titel ersetzt"
has "$page" 'property="og:title" content="Smoke Titel"' "og:title ersetzt"
has "$page" 'name="description" content="Smoke Beschreibung"' "Beschreibung ersetzt"
has "$page" 'property="og:description" content="Smoke Beschreibung"' "og:description ersetzt"
has "$page" 'property="og:url" content="https://smoke.example.com/"' "og:url ersetzt"

text=$(curl -fsS "$base/")
has "$text" 'Smoke Titel' "curl bekommt die Text-Version mit Titel"
has "$text" 'https://smoke.example.com/' "Text-Version enthält die Adresse"
if grep -qF -e '<html' -e '{{' <<< "$text"; then fail "Text-Version enthält HTML oder Platzhalter"; fi

headers=$(curl -fsS -A "$browser" -o /dev/null -D - "$base/")
has "$headers" "content-type: text/html; charset=utf-8" "Browser bekommen HTML"
has "$headers" "content-security-policy: default-src 'self'" "CSP auf der Startseite"
has "$headers" "cache-control: no-cache" "Startseite wird immer neu geprüft"

asset=$(grep -oE '/assets/[^"]+\.js' <<< "$page" | sed -n 1p) || fail "Kein Script in der Startseite gefunden"
headers=$(curl -fsS -o /dev/null -D - "$base$asset")
has "$headers" "immutable" "Assets werden gecacht"
has "$headers" "content-security-policy:" "CSP auf Assets"

headers=$(curl -fsS -o /dev/null -D - "$base/config.js")
has "$headers" "content-type: text/javascript; charset=utf-8" "config.js kommt als JavaScript"
has "$headers" "content-security-policy:" "CSP auf config.js"
curl -fsS "$base/config.js" | cmp - config.example.js || fail "config.js ist nicht die gemountete Datei"
echo "ok: config.js ist die gemountete Datei"

[ "$(curl -sS -o /dev/null -w '%{http_code}' "$base/gibt-es-nicht")" = 404 ] || fail "Unbekannter Pfad liefert kein 404"
echo "ok: unbekannter Pfad liefert 404"
