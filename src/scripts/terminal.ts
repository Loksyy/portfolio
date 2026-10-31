import links from '../data/links.json';
import { navigate } from 'astro:transitions/client';

document.addEventListener('astro:page-load', () => {
const shell = document.querySelector<HTMLElement>('.site-terminal');
if (!shell || shell.dataset.initialized) return;
shell.dataset.initialized = 'true';
const output = shell.querySelector<HTMLElement>('.shell-output')!;
const input = shell.querySelector<HTMLInputElement>('input')!;
input.focus({ preventScroll: true });
const screen = shell.querySelector<HTMLElement>('.shell-screen')!;
const articles: { name: string; url: string }[] = JSON.parse(shell.dataset.articles || '[]');
const routes: Record<string, string> = {
  home: '/', about: '/about/', blog: '/blog/', links: '/links/', terminal: '/terminal/',
  cv: '/media/CV/cv.pdf', projects: 'https://github.com/Loksyy?tab=repositories',
};
const files: Record<string, string> = {
  'website.txt': 'A personal portfolio and Hollow Thoughts, built with Astro. This terminal is another way to explore it. Try articles, links, or cd about.',
  'about.txt': 'Yacine EL MAHDI — IT engineer, programmer, and curious explorer. Type cd about for my full introduction.',
};
const history: string[] = [];
let cursor = 0;
let pending = '';
function print(text: string, className = '') {
  const p = document.createElement('p');
  p.textContent = text;
  p.className = className;
  output.append(p);
}
function list(items: { name: string; url: string }[]) {
  const ul = document.createElement('ul');
  for (const item of items) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.textContent = item.name;
    a.href = item.url;
    if (item.url.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    li.append(a); ul.append(li);
  }
  output.append(ul);
}
function run(raw: string) {
  const command = raw.trim();
  if (!command) return;
  history.push(command);
  if (history.length > 100) history.shift();
  cursor = history.length; pending = ''; input.value = '';
  print(`loksy@portfolio:~$ ${command}`, 'command-echo');
  const [verb, ...args] = command.toLowerCase().split(/\s+/);
  if (verb === 'clear' && !args.length) output.replaceChildren();
  else if (verb === 'help' && !args.length) print('help          Available commands\nls            Site pages and text files\ncd <page>     Navigate to a page\ncat <file>    Read website.txt or about.txt\narticles      Published writing\nlinks         Curated links\nwhoami        A brief introduction\npwd           Current location\nclear         Clear the screen');
  else if (verb === 'ls' && !args.length) {
    list(Object.entries(routes).map(([name, url]) => ({ name: `${name}/`, url })));
    print(Object.keys(files).join('  '));
  } else if (verb === 'articles' && !args.length) list(articles);
  else if (verb === 'links' && !args.length) list(links);
  else if (verb === 'whoami' && !args.length) print(files['about.txt']);
  else if (verb === 'pwd' && !args.length) print('/portfolio/terminal');
  else if (verb === 'cat' && args.length === 1) {
    const file = args[0].endsWith('.txt') ? args[0] : `${args[0]}.txt`;
    print(Object.hasOwn(files, file) ? files[file] : `cat: ${args[0]}: no such file`);
  } else if (verb === 'cd' && args.length <= 1) {
    const name = (args[0] || 'home').replace(/\/$/, '');
    const target = name === '..' || name === '~' ? '/' : Object.hasOwn(routes, name) ? routes[name] : null;
    if (!target) print(`cd: ${name}: no such page. Type ls for destinations.`);
    else if (target.startsWith('http')) list([{ name: 'Open projects on GitHub', url: target }]);
    else if (target.endsWith('.pdf')) window.location.assign(target);
    else void navigate(target);
  } else print(`Unknown command or arguments: ${command}\nType help for available commands.`);
  while (output.children.length > 150) output.firstElementChild?.remove();
  input.focus({ preventScroll: true });
  screen.scrollTop = screen.scrollHeight;
}
shell.querySelector('form')!.addEventListener('submit', event => { event.preventDefault(); run(input.value); });
shell.querySelectorAll<HTMLButtonElement>('[data-command]').forEach(button => button.addEventListener('click', () => run(button.dataset.command!)));
input.addEventListener('keydown', event => {
  if (event.key === 'Escape') { input.value = ''; return; }
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
  event.preventDefault();
  if (cursor === history.length) pending = input.value;
  cursor = Math.max(0, Math.min(history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
  input.value = history[cursor] ?? pending;
  input.setSelectionRange(input.value.length, input.value.length);
});
});
