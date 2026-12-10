import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { parse } from 'parse5';

const title = `Verification draft ${Date.now()}`;
const slug = title.toLowerCase().replaceAll(' ', '-');
const file = `articles/${slug}.md`;
const base = (process.env.SITE_BASE || '/').replace(/\/?$/, '/');
const localPath = url => {
  assert.ok(url.startsWith(base), `URL outside deployment base ${base}: ${url}`);
  return join('dist', decodeURIComponent(url.slice(base.length)));
};
try {
  execFileSync(process.execPath, ['scripts/new-post.mjs', title]);
  const original = readFileSync(file, 'utf8');
  assert.match(original, /draft: true/);
  const duplicate = spawnSync(process.execPath, ['scripts/new-post.mjs', title]);
  assert.equal(duplicate.status, 1);
  assert.equal(readFileSync(file, 'utf8'), original);
  execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], { stdio: 'inherit' });
  assert.ok(!existsSync(`dist/writing/${slug}/index.html`));
  assert.ok(!readFileSync('dist/blog/index.html', 'utf8').includes(title));
  const walk = path => readdirSync(path, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? walk(join(path, entry.name)) : [join(path, entry.name)]);
  let count = 0;
  for (const page of walk('dist').filter(path => path.endsWith('.html'))) {
    const html = readFileSync(page, 'utf8');
    assert.ok(!/kit\.fontawesome\.com|fonts\.googleapis\.com/.test(html), `${page}: third-party rendering dependency`);
    const inspect = node => {
      const attr = name => node.attrs?.find(item => item.name === name)?.value;
      if (node.tagName === 'img' && attr('src')?.startsWith(`${base}media/optimized/`)) {
        assert.ok(Number(attr('width')) > 0 && Number(attr('height')) > 0);
        for (const candidate of attr('srcset').split(',')) {
          assert.ok(existsSync(localPath(candidate.trim().split(' ')[0])), 'Missing responsive image');
        }
      }
      if (node.tagName === 'iframe' && /^https?:/.test(attr('src'))) assert.equal(attr('loading'), 'lazy');
      if (node.tagName === 'video') assert.equal(attr('preload'), 'none');
      for (const child of node.childNodes || []) inspect(child);
    };
    inspect(parse(html));
    for (const match of readFileSync(page, 'utf8').matchAll(/(?:src|href)="(\/[^"#?]*)/g)) {
      assert.ok(existsSync(localPath(match[1])), `${page}: missing ${match[1]}`);
      count++;
    }
  }
  console.log(`Verified draft exclusion, overwrite protection, responsive images, deferred media, no external font/icon dependencies, and ${count} local links/assets.`);
} finally {
  if (existsSync(file)) unlinkSync(file);
}
