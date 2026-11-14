# Portfolio and Hollow Thoughts

## Performance

Production builds automatically produce responsive WebP article images, preserve image dimensions, defer below-the-fold images and external players, and disable video preloading. Originals remain available. Generated image variants are cached locally in `.astro/image-cache` for faster repeat builds. The development server uses original media; use `npm run build` and `npm run preview` to inspect production performance.

Fonts are self-hosted, icons are inline SVG, and Astro bundles/minifies shared CSS with content hashes. Article CSS is loaded only by article pages. Text assets also receive `.gz` and `.br` copies during builds. These require static-compression support on the host; merely uploading them does not enable compression.

The optional [NGINX performance configuration](./deploy/nginx-performance.conf) documents compression and caching. It is not deployed automatically. Keep hashed assets from the previous deployment available while clients may still have older pages open.

Astro builds this site into static HTML. The original colors, typography, navigation, articles, and terminal are retained.

## Run locally

Install Node.js 24 or newer (or use `nvm use`), then:

```sh
npm ci
npm run dev
```

## Write an article

```sh
npm run new-post -- "My article title"
```

Edit the generated Markdown in [articles](./articles). Metadata controls the title, publication date, permanent URL (`slug`), description, tags, and draft status. Keep slugs unique and stable. Drafts are excluded from the blog list and production builds. During `npm run dev`, preview a draft directly at `/writing/<slug>/`; set `draft: false` to publish. The list sorts newest first. The unfinished Paperclips article remains a draft.

The Paperclips draft at `/writing/universal-paperclips/` embeds an autoplay demo below its text. The [demo endpoint](./src/pages/demos/paperclips.html.ts) packages the existing game source into a standalone, sandboxed iframe with no persistent saves or analytics. The [automatic player](./src/scripts/paperclips-demo.js) produces 10,000 clips per second using demo-supplied wire during the human economy; manual controls remain available. Pause stops only autoplay, and Restart resets the demo. No automatic money or upgrade purchases are added. The demo endpoint itself is also available in production at `/demos/paperclips.html`.

Put images in [public/media](./public/media), then reference them as `![Description](/media/example.jpg)`. Existing HTML and video embeds work in Markdown. Use `class="image-left"` or `class="image-small"` on an HTML image for the existing smaller layouts, instead of embedding CSS in articles.

## Edit the website

- [Page content](./src/pages) contains the home, about, links, and terminal pages.
- [Shared layout](./src/layouts/Layout.astro) contains navigation and document metadata.
- [Links data](./src/data/links.json) holds the curated links.
- [Styles](./public/styles) retain the original visual design.
- [Terminal](./public/terminal) is the original standalone experiment.

The old root index.html is replaced by [src/pages/index.astro](./src/pages/index.astro); the build generates dist/index.html. Original section bookmarks such as /#blog redirect to their new pages.

## Build and host

```sh
npm run build
npm run preview
```

Run `npm test` to verify draft exclusion, protection against overwriting articles, and generated local links and assets. This also builds the site.

Serve the generated `dist/` directory through NGINX. Configure `index index.html;` and `try_files $uri $uri/ =404;` in your site configuration. Deploy the contents of `dist/`, not the source repository. Astro and Node are needed only when building.

[GitHub Actions](./.github/workflows/build.yml) builds on pushes and pull requests and saves a downloadable `static-site` artifact. Live VPS deployment is not connected: it needs your target directory and SSH/deployment configuration. No production server is changed by this migration.
