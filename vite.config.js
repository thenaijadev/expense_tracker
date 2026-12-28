
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',

  // `npm run dev` forwards the API to a server started with `node server/main.js`.
  server: { proxy: { '/api': 'http://localhost:3000' } },

  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false
  }
});
