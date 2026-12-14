import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const apiProxy = {
  '/api/steam': {
    target: 'https://store.steampowered.com/api',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/steam/, ''),
  },
  '/api/rawg': {
    target: 'https://api.rawg.io/api',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/rawg/, ''),
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: apiProxy,
  },
  preview: {
    port: 4173,
    proxy: apiProxy,
  },
});
