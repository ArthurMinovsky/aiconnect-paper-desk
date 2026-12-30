import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const PAGES = { main: 'index.html', callback: 'callback.html' };

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: PAGES,
    },
  },
  server: {
    proxy: {
      '/api/mcp': 'http://127.0.0.1:4711',
      '/mcp/server-card': 'http://127.0.0.1:4711',
      '/.well-known/ai-catalog.json': 'http://127.0.0.1:4711',
    },
  },
});
