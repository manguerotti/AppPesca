import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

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
            src: '/pwa-icon.png',
            sizes: '192x192 512x512',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: '/pwa-icon.png',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  // Proxy de mareas como middleware de Vite para evitar CORS y redirects de MeteoGalicia
  server: {
    middlewareMode: 'html',
  },
});
