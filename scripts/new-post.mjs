import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const title = process.argv.slice(2).join(' ').trim();
if (!title) {
  console.error('Usage: npm run new-post -- "My article title"');
  process.exit(1);
}
const slug = title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
if (!slug) {
  console.error('Include at least one Latin letter or number in the title.');
  process.exit(1);
}
const directory = new URL('../articles/', import.meta.url);
await mkdir(directory, { recursive: true });
const destination = new URL(`${slug}.md`, directory);
const content = `---\ntitle: ${JSON.stringify(title)}\ndate: ${new Date().toISOString().slice(0, 10)}\nslug: ${slug}\ndescription: ""\ntags: []\ndraft: true\n---\n\nWrite your article here.\n`;
try {
  await writeFile(destination, content, { flag: 'wx' });
  console.log(`Created ${fileURLToPath(destination)}\nSet draft: false when ready to preview and publish.`);
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.error('An article with that filename already exists; it was not changed.');
  process.exit(1);
}
