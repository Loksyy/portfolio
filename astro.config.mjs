import { defineConfig } from 'astro/config';
import optimizeSite from './scripts/optimize-site.mjs';

export default defineConfig({
  site: 'https://loksyy.github.io',
  base: process.env.SITE_BASE || '/',
  devToolbar: { enabled: false },
  output: 'static',
  trailingSlash: 'always',
  integrations: [optimizeSite()],
  build: { inlineStylesheets: 'never' },
});
