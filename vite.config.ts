import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // Proxy de mareas: reenvía peticiones a MeteoGalicia desde el servidor de Vite
      // para evitar problemas de CORS desde el navegador.
      '/api/tides': {
        target:
          'https://abertos.xunta.gal/catalogo/medio-abiente/-/dataset/0108/predicion-mareas/001/descarga-directa-ficheiro.json',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/tides/, ''),
      },
    },
  },
});
