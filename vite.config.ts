import { defineConfig, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { processTideData } from './src/lib/tides-processor';
import type { MeteoGaliciaResponse } from './src/lib/tides-processor';

const METEOGALICIA_URL =
  'https://abertos.xunta.gal/catalogo/medio-abiente/-/dataset/0108/predicion-mareas/001/descarga-directa-ficheiro.json';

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
const tidesProxyPlugin = (): PluginOption => ({
  name: 'tides-proxy',
  configureServer(server) {
    server.middlewares.use('/api/tides', async (req, res, next) => {
      const url = new URL(req.url || '', `http://localhost${req.url || ''}`);
      const lat = url.searchParams.get('lat');
      const lon = url.searchParams.get('lon');
      const date = url.searchParams.get('date') || new Date().toISOString().slice(0, 10);

      if (!lat || !lon) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'lat y lon son requeridos' }));
        return;
      }

      try {
        const response = await fetch(METEOGALICIA_URL, {
          headers: { Accept: 'application/json' },
        });

        if (!response.ok) {
          res.statusCode = response.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: `MeteoGalicia error: ${response.status}` }));
          return;
        }

        const data: MeteoGaliciaResponse = await response.json();
        const result = processTideData(data, parseFloat(lat), parseFloat(lon));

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

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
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
            src: '/pwa-icon.svg',
            sizes: '192x192 512x512',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: '/pwa-icon.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
        ],
      },
    }),
    tidesProxyPlugin(),
  ],
  // Proxy de mareas como middleware de Vite para evitar CORS y redirects de MeteoGalicia
  server: {
    middlewareMode: 'html',
  },
});
