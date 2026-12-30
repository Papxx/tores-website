import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';

// Liefert /config.js aus: config.local.js (privat, nicht im Repo), sonst die Vorlage.
// Auf dem Server wird die Datei durch die gemountete config.js ersetzt.
const file = (name) => join(import.meta.dirname, name);
const readSiteConfig = () => readFileSync(file(existsSync(file('config.local.js')) ? 'config.local.js' : 'config.example.js'), 'utf8');

const siteConfig = {
  name: 'site-config',
  configureServer(server) {
    server.middlewares.use('/config.js', (_req, res) => {
      res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(readSiteConfig());
    });
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'config.js', source: readSiteConfig() });
  },
};

export default defineConfig({
  plugins: [siteConfig],
  build: { chunkSizeWarningLimit: 700 }, // three.js (Skin-Viewer) liegt in einem eigenen, nachgeladenen Chunk
  test: { include: ['tests/**/*.test.js'] },
});
