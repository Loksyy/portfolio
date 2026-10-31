import { defineConfig } from 'astro/config';
import optimizeSite from './scripts/optimize-site.mjs';

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  integrations: [optimizeSite()],
  build: { inlineStylesheets: 'never' },
});
