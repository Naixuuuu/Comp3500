/**
 * Vite configuration for the Vue 3 client (`src/client/`).
 *
 * It lives under the server package so that Vite and the Vue plugin resolve from the *one* installed
 * dependency tree (`src/server/node_modules`); the client has no package of its own and no second
 * install step. The client remains a build output served as static files: Express stays the only
 * runtime dependency.
 */

import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SERVER_ROOT = fileURLToPath(new URL('..', import.meta.url));
const CLIENT_ROOT = fileURLToPath(new URL('../../client/', import.meta.url));

/** The build version is the server package's version (VERSIONS.md: one number for both banners). */
const SERVER_VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

export default defineConfig({
  root: CLIENT_ROOT,
  plugins: [vue()],
  define: {
    __APP_VERSION__: JSON.stringify(SERVER_VERSION),
  },
  // The client has no dependency tree of its own: Vue resolves from the server package's single
  // installed tree, which is also where Vite and the plugin live.
  resolve: {
    alias: {
      'vue': fileURLToPath(new URL('../node_modules/vue/dist/vue.runtime.esm-bundler.js', import.meta.url)),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
  cacheDir: fileURLToPath(new URL('../node_modules/.vite-cache', import.meta.url)),
});
