# Stufe 1: Seite testen und bauen
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Schlägt ein Test fehl, bricht der Build ab
RUN npm test && npm run build

# Stufe 2: gebaute Seite mit nginx ausliefern
FROM nginx:stable-alpine
# Standardwerte wie in index.html, auf dem Server über die .env ersetzt.
# Der Filter sorgt dafür, dass nur SITE_* in die Vorlage eingesetzt wird.
ENV NGINX_ENVSUBST_FILTER="^SITE_" \
    SITE_TITLE="Homelab" \
    SITE_DESCRIPTION="Homelab, selbstgehostete Services und Minecraft-Server." \
    SITE_URL="https://example.com/"
COPY docker/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY docker/default.conf.template /etc/nginx/templates/default.conf.template
# Enthält nur die Beispieldaten aus config.example.js, die echte config.js wird gemountet
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1
