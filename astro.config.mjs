import { defineConfig } from 'astro/config';
import optimizeSite from './scripts/optimize-site.mjs';

export default defineConfig({
  devToolbar: { enabled: false },
  output: 'static',
  trailingSlash: 'always',
  integrations: [optimizeSite()],
  build: { inlineStylesheets: 'never' },
});
