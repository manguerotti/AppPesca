import { defineConfig, type PluginOption } from 'vite';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import {
  buildMeteoGaliciaTidesRangeUrl,
  buildMeteoGaliciaTidesUrl,
  processTideData,
  processTideDataRange,
  type MeteoGaliciaResponse,
} from './src/lib/tides-processor.js';

/**
 * Proxy de mareas como middleware de Vite.
 *
 * Hace fetch a MeteoGalicia desde Node.js (sin CORS), procesa los datos
 * con processTideData y devuelve el JSON limpio al navegador.
 *
 * Esto evita el problema de que MeteoGalicia devuelva un redirect 302
 * a servizos.meteogalicia.gal, que el proxy genérico de Vite pasa al
 * navegador y provoca un error de CORS.
 */
export const tidesProxyPlugin = (): PluginOption => ({
  name: 'tides-proxy',
  configureServer(server) {
    server.middlewares.use('/api/tides', async (req, res, next) => {
      const url = new URL(req.url || '', `http://localhost${req.url || ''}`);
      const lat = url.searchParams.get('lat');
      const lon = url.searchParams.get('lon');
      const startDate = url.searchParams.get('startDate');
      const date = url.searchParams.get('date') || new Date().toISOString().slice(0, 10);

      if (!lat || !lon) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'lat y lon son requeridos' }));
        return;
      }

      if (startDate) {
        const days = Number(url.searchParams.get('days') || '3');
        const startMs = Date.parse(`${startDate}T00:00:00Z`);
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
          !Number.isFinite(startMs) ||
          new Date(startMs).toISOString().slice(0, 10) !== startDate ||
          days !== 3
        ) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'startDate válido y days=3 son requeridos' }));
          return;
        }
      }

      try {
        let result: ReturnType<typeof processTideData>;
        if (startDate) {
          const endDate = new Date(Date.parse(`${startDate}T00:00:00Z`));
          endDate.setUTCDate(endDate.getUTCDate() + 2);
          const response = await fetch(
            buildMeteoGaliciaTidesRangeUrl(startDate, endDate.toISOString().slice(0, 10)),
            { headers: { Accept: 'application/json' } }
          );
          if (!response.ok) throw new Error(`MeteoGalicia error: ${response.status}`);
          const data: MeteoGaliciaResponse = await response.json();
          result = processTideDataRange([data], parseFloat(lat), parseFloat(lon), startDate);
        } else {
          const response = await fetch(buildMeteoGaliciaTidesUrl(date), {
            headers: { Accept: 'application/json' },
          });
          if (!response.ok) {
            res.statusCode = response.status;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: `MeteoGalicia error: ${response.status}` }));
            return;
          }

          const data: MeteoGaliciaResponse = await response.json();
          result = processTideData(data, parseFloat(lat), parseFloat(lon), date);
        }

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.end(JSON.stringify(result));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Error interno del proxy de mareas' }));
      }
    });
  },
});

const logoAssetsPlugin = (): PluginOption => ({
  name: 'logo-assets',
  generateBundle() {
    for (const name of ['pwa-icon.png', 'pwa-icon-192.png', 'apple-touch-icon.png', 'favicon.png', 'header-logo.png', 'marker-pesca.png']) {
      const encoded = readFileSync(new URL(`./src/assets/logo/${name}.b64`, import.meta.url), 'utf8');
      this.emitFile({ type: 'asset', fileName: name, source: Buffer.from(encoded, 'base64') });
    }
    for (const name of ['choco.png', 'caballa.png', 'pulpo.png', 'congrio.png', 'mujol.png', 'dorada.png', 'pez-generico.png', 'sargo.png', 'lubina.png', 'jurel.png', 'bogavante.png', 'calamar.png', 'faneca.png', 'pintarroja.png', 'pez-aguja.png', 'gobio-negro.png', 'fula-negra.png', 'necora.png', 'salmonete-real.png', 'cabracho.png']) { const encoded = readFileSync(new URL(`./src/assets/aquarium/${name}.b64`, import.meta.url), 'utf8'); this.emitFile({ type: 'asset', fileName: `aquarium/${name}`, source: Buffer.from(encoded, 'base64') }); }
    for (const name of ['pecera.png', 'peixedex.png']) { const encoded = readFileSync(new URL(`./src/assets/${name}.b64`, import.meta.url), 'utf8'); this.emitFile({ type: 'asset', fileName: name, source: Buffer.from(encoded, 'base64') }); }
    for (const name of ['fondo-pecera.jpg', 'fondo-pecera-noche.jpg']) { const encoded = readFileSync(new URL(`./src/assets/aquarium/${name}.b64`, import.meta.url), 'utf8'); this.emitFile({ type: 'asset', fileName: `aquarium/${name}`, source: Buffer.from(encoded, 'base64') }); }
    const video = readFileSync(new URL('./src/assets/easter/fish-easter-egg.webm.b64', import.meta.url), 'utf8');
    this.emitFile({ type: 'asset', fileName: 'fish-easter-egg.webm', source: Buffer.from(video, 'base64') });
  },
});

export default defineConfig({
  plugins: [
    logoAssetsPlugin(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024, // 10 MB para aceptar iconos grandes
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/sign\/.*/,
            handler: 'CacheFirst',
            method: 'GET',
            options: {
              cacheName: 'supabase-images-cache',
              expiration: { maxEntries: 100, maxAgeSeconds: 7 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [0, 200] },
              plugins: [{ cacheKeyWillBeUsed: async ({ request }: { request: Request }) => { const url = new URL(request.url); url.search = ''; return url.toString(); } }],
            },
          },
          {
            urlPattern: /^https:\/\/abertos\.xunta\.gal\/.*/,
            handler: 'NetworkFirst',
            method: 'GET',
            options: {
              cacheName: 'mareas-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 4 * 60 * 60, // 4 horas
              },
            },
          },
          {
            urlPattern: /^https:\/\/api\.open-meteo\.com\/.*/,
            handler: 'NetworkFirst',
            method: 'GET',
            options: {
              cacheName: 'meteo-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 30 * 60, // 30 minutos
              },
            },
          },
        ],
      },
      manifest: {
        name: 'Marea & Caña',
        short_name: 'Marea&Caña',
        description: 'Predicción de pesca desde costa en las Rías Baixas',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: '/pwa-icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-icon.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-icon.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
    tidesProxyPlugin(),
  ],
});
