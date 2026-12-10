import { readdir, readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { join, extname, basename, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { gzip, brotliCompress } from 'node:zlib';
import { parse, serialize } from 'parse5';
import sharp from 'sharp';

const gzipAsync = promisify(gzip);
const brotliAsync = promisify(brotliCompress);
async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory()
    ? files(join(directory, entry.name)) : join(directory, entry.name)))).flat();
}
export default function optimizeSite() {
  let base = '/';
  const withBase = value => value?.startsWith('/') && !value.startsWith('//') && !value.startsWith(base)
    ? base.slice(0, -1) + value : value;
  return {
    name: 'portfolio-static-optimization',
    hooks: {
      'astro:config:done': ({ config }) => { base = config.base.replace(/\/?$/, '/'); },
      'astro:build:done': async ({ dir, logger }) => {
        const output = fileURLToPath(dir);
        const cache = resolve('.astro/image-cache');
        await mkdir(cache, { recursive: true });
        await mkdir(join(output, 'media/optimized'), { recursive: true });
        const images = new Map();
        let originalBytes = 0;
        let optimizedBytes = 0;
        async function imageVariants(src) {
          if (images.has(src)) return images.get(src);
          const input = resolve(output, '.' + src);
          if (!input.startsWith(resolve(output) + sep)) throw new Error('Invalid media path');
          const bytes = await readFile(input);
          const metadata = await sharp(bytes).metadata();
          // Animated images keep their original behavior.
          if (metadata.pages > 1) return null;
          const hash = createHash('sha256').update(bytes).update('webp-82-v1').digest('hex').slice(0, 16);
          const widths = [...new Set([480, 960, 1600, Math.min(metadata.width, 1920)]
            .filter(width => width <= metadata.width))].sort((a,b) => a-b);
          const variants = [];
          for (const width of widths) {
            const name = `${basename(src, extname(src))}-${hash}-${width}.webp`;
            const cached = join(cache, name);
            let data;
            try { data = await readFile(cached); }
            catch (error) {
              if (error.code !== 'ENOENT') throw error;
              data = await sharp(bytes).resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
              await writeFile(cached, data);
            }
            await copyFile(cached, join(output, 'media/optimized', name));
            variants.push({ width, src: `/media/optimized/${name}`, bytes: data.length });
          }
          const result = { width: metadata.width, height: metadata.height, variants };
          originalBytes += bytes.length;
          optimizedBytes += variants.at(-1).bytes;
          images.set(src, result);
          return result;
        }
        for (const file of (await files(output)).filter(file => file.endsWith('.html'))) {
          const document = parse(await readFile(file, 'utf8'));
          let imageIndex = 0;
          async function visit(node) {
            const get = name => node.attrs?.find(attr => attr.name === name)?.value;
            const set = (name, value) => {
              const existing = node.attrs.find(attr => attr.name === name);
              if (existing) existing.value = String(value);
              else node.attrs.push({ name, value: String(value) });
            };
            if (node.tagName === 'img') {
              const src = get('src');
              set('decoding', 'async');
              set('loading', imageIndex++ === 0 ? 'eager' : 'lazy');
              if (src?.startsWith('/media/') && /\.(png|jpe?g)$/i.test(src)) {
                const image = await imageVariants(src);
                if (image) {
                  set('width', image.width); set('height', image.height);
                  set('src', image.variants.at(-1).src);
                  set('srcset', image.variants.map(item => `${item.src} ${item.width}w`).join(', '));
                  const small = /image-left|image-small|stack/.test(get('class') || '');
                  set('sizes', /card-cover/.test(get('class') || '') ? '(max-width: 600px) 90vw, (max-width: 1000px) 50vw, 33vw' : small ? '(max-width: 768px) 45vw, 40vw' : '(max-width: 768px) 90vw, 80vw');
                }
              }
            }
            if (node.tagName === 'iframe' && /^https?:/.test(get('src') || '')) set('loading', 'lazy');
            if (node.tagName === 'video') set('preload', 'none');
            // Prefix authored root-relative URLs, including raw HTML in Markdown.
            for (const name of ['href', 'src', 'poster', 'action']) {
              if (get(name)) set(name, withBase(get(name)));
            }
            if (get('srcset')) set('srcset', get('srcset').split(',').map(candidate => {
              const [url, ...descriptor] = candidate.trim().split(/\s+/);
              return [withBase(url), ...descriptor].join(' ');
            }).join(', '));
            for (const child of node.childNodes || []) await visit(child);
          }
          await visit(document);
          await writeFile(file, serialize(document));
        }
        // Optional static compression for NGINX/CDNs; the regular assets remain available.
        for (const file of await files(output)) {
          if (!/\.(html|css|js|svg|json|xml|txt)$/.test(file)) continue;
          const data = await readFile(file);
          if (data.length < 1024) continue;
          const [gz, br] = await Promise.all([gzipAsync(data, { level: 9 }), brotliAsync(data)]);
          if (gz.length < data.length) await writeFile(file + '.gz', gz);
          if (br.length < data.length) await writeFile(file + '.br', br);
        }
        logger.info(`Article images: ${originalBytes.toLocaleString()} → ${optimizedBytes.toLocaleString()} bytes at largest generated sizes; smaller responsive variants also generated.`);
        logger.info('Static gzip/Brotli assets generated.');
      },
    },
  };
}
