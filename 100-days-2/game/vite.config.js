import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds everything into one dist/index.html that Caspar can double-click.
// The packages (vite, three...) come from game 1's node_modules, two folders up.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { cssMinify: false, chunkSizeWarningLimit: 20000 },
  // the browser tests drive dist/index.html in headless Chrome: each file is on its own, three at a time
  test: { include: ['tests/**/*.test.js'], environment: 'node', testTimeout: 300000, hookTimeout: 300000, maxWorkers: 3 }
});
