import { readFileSync } from 'node:fs';
import {harborMiddleware} from './harbor-server.js';
import { defineConfig } from 'vite';

// builds ship the licences of bundled npm packages (licenses.md) and of adapted code (THIRD_PARTY_NOTICES.md)
export default defineConfig({
  root: 'lantern-cay',
  build: { outDir: '../dist', emptyOutDir: true, license: { fileName: 'licenses.md' } },
  plugins: [{name:'shared-harbor',configureServer(server){server.middlewares.use(harborMiddleware());},configurePreviewServer(server){server.middlewares.use(harborMiddleware());}}, {
    name: 'third-party-notices',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'THIRD_PARTY_NOTICES.md', source: readFileSync('THIRD_PARTY_NOTICES.md', 'utf8') });
    },
  }],
});

