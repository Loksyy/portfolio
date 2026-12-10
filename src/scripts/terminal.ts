import links from '../data/links.json';

document.addEventListener('astro:page-load', () => {
  const shell = document.querySelector<HTMLElement>('.site-terminal');
  if (!shell || shell.dataset.initialized) return;
  shell.dataset.initialized = 'true';
  const pageCache = new Map<string, string>();
  const requests = new AbortController();
  document.addEventListener('astro:before-swap', () => requests.abort(), { once: true });
  const output = shell.querySelector<HTMLElement>('.shell-output')!;
  const input = shell.querySelector<HTMLInputElement>('input')!;
  const screen = shell.querySelector<HTMLElement>('.shell-screen')!;
  const label = shell.querySelector<HTMLLabelElement>('label')!;
  const pathLabel = shell.querySelector<HTMLElement>('.shell-path')!;
  const articles: { name: string; url: string }[] = JSON.parse(shell.dataset.articles || '[]');
  const home = '/portfolio';
  type File = { url: string } | { text: string };
  const directories = new Set(['/', home, `${home}/blog`]);
  const files = new Map<string, File>([
    [`${home}/website.txt`, { url: '/' }],
    [`${home}/about.txt`, { url: '/about/' }],
    [`${home}/links.txt`, { text: links.map(link => `${link.name}\n${link.url}`).join('\n\n') }],
    [`${home}/projects.txt`, { text: 'https://github.com/Loksyy?tab=repositories' }],
  ]);
  for (const article of articles) {
    const slug = article.url.split('/').filter(Boolean).pop()!;
    files.set(`${home}/blog/${slug}.txt`, { url: article.url });
  }
  let cwd = home, previous = home, busy = false;
  const history: string[] = [];
  let cursor = 0, pending = '';
  function displayPath() { return cwd === home ? '~' : cwd.startsWith(`${home}/`) ? `~${cwd.slice(home.length)}` : cwd; }
  function updatePrompt() {
    label.textContent = `loksy@portfolio:${displayPath()}$`;
    pathLabel.textContent = displayPath();
  }
  function resolve(path: string) {
    const expanded = path === '~' ? home : path.startsWith('~/') ? home + path.slice(1) : path;
    const parts: string[] = [];
    for (const part of (expanded.startsWith('/') ? expanded : `${cwd}/${expanded}`).split('/')) {
      if (part === '..') parts.pop();
      else if (part && part !== '.') parts.push(part);
    }
    return '/' + parts.join('/');
  }
  function print(text: string, className = '') {
    const p = document.createElement('p');
    p.textContent = text; p.className = className; output.append(p);
  }
  function list(path: string) {
    if (files.has(path)) { print(path.split('/').pop()!); return; }
    if (!directories.has(path)) { print(`ls: ${path}: No such file or directory`); return; }
    const prefix = path === '/' ? '/' : `${path}/`;
    const entries = [...directories, ...files.keys()]
      .filter(entry => entry.startsWith(prefix) && entry !== path && !entry.slice(prefix.length).includes('/'))
      .sort().map(entry => entry.slice(prefix.length) + (directories.has(entry) ? '/' : ''));
    if (entries.length) print(entries.join('\n'));
  }
  async function pageText(url: string) {
    const cached = pageCache.get(url);
    if (cached !== undefined) return cached;
    const response = await fetch(import.meta.env.BASE_URL.replace(/\/$/, '') + url, { signal: AbortSignal.any([requests.signal, AbortSignal.timeout(10000)]) });
    if (!response.ok) throw new Error('Could not load content. Try again.');
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const content = doc.querySelector('article.markdown') || doc.querySelector('main .home-copy') || doc.querySelector('main');
    if (!content) throw new Error('No readable content found.');
    content.querySelectorAll('script, style, [aria-hidden="true"]').forEach(node => node.remove());
    const walk = (node: Node): string => {
      if (node.nodeType === Node.TEXT_NODE) return (node.textContent || '').replace(/\s+/g, ' ');
      if (!(node instanceof Element)) return '';
      if (node.tagName === 'PRE') return `\n\n${node.textContent || ''}\n\n`;
      if (node.tagName === 'BR') return '\n';
      const text = Array.from(node.childNodes).map(walk).join('');
      return /^(H[1-6]|P|LI|UL|OL|DIV|BLOCKQUOTE|FIGCAPTION|TR)$/.test(node.tagName) ? `\n\n${text.trim()}\n\n` : text;
    };
    const text = walk(content).replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    pageCache.set(url, text);
    return text;
  }
  async function run(raw: string) {
    const command = raw.trim();
    if (!command || busy) return;
    busy = true; input.readOnly = true;
    history.push(command);
    if (history.length > 100) history.shift();
    cursor = history.length; pending = ''; input.value = '';
    print(`${label.textContent} ${command}`, 'command-echo');
    const [verb, ...args] = command.split(/\s+/);
    try {
      switch (verb) {
        case 'help':
          if (args.length) { print('Usage: help'); break; }
          print('ls [path]     List files and directories\ncd [path]     Change directory (default: ~)\npwd           Print current directory\ncat <file>    Display file text\nwhoami        Print current username\nclear         Clear the screen\nhelp          Show commands\n\nExamples:\n  cat about.txt\n  cd blog\n  ls\n  cat <filename shown by ls>\n  cd ..\n\nPaths support /, ~, . and ..; cd - returns to the previous directory.\nThis is a read-only portfolio terminal, not a system shell.');
          break;
        case 'pwd': print(args.length ? 'Usage: pwd' : cwd); break;
        case 'whoami': print(args.length ? 'Usage: whoami' : 'loksy'); break;
        case 'ls':
          if (args.length > 1) print('Usage: ls [path]');
          else list(resolve(args[0] || '.'));
          break;
        case 'cd': {
          if (args.length > 1) { print('Usage: cd [path]'); break; }
          const target = args[0] === '-' ? previous : resolve(args[0] || '~');
          if (files.has(target)) print(`cd: ${args[0]}: Not a directory`);
          else if (!directories.has(target)) print(`cd: ${args[0]}: No such directory`);
          else { previous = cwd; cwd = target; updatePrompt(); if (args[0] === '-') print(cwd); }
          break;
        }
        case 'cat':
          if (!args.length) { print('Usage: cat <file> [file ...]'); break; }
          for (const arg of args) {
            const path = resolve(arg), file = files.get(path);
            if (directories.has(path)) print(`cat: ${arg}: Is a directory`);
            else if (!file) print(`cat: ${arg}: No such file`);
            else print('text' in file ? file.text : await pageText(file.url));
          }
          break;
        case 'clear':
          if (args.length) print('Usage: clear');
          else { output.replaceChildren(); shell.querySelector('.shell-hint')?.remove(); }
          break;
        default: print(`${verb}: command not found. Type help for available commands.`);
      }
    } catch (error) {
      if (!requests.signal.aborted) print(error instanceof Error ? error.message : 'Could not load content. Try again.');
    } finally {
      busy = false; input.readOnly = false;
      while (output.children.length > 150) output.firstElementChild?.remove();
      if (shell.isConnected && !requests.signal.aborted) {
        input.focus({ preventScroll: true }); screen.scrollTop = screen.scrollHeight;
      }
    }
  }
  function complete(): boolean {
    const caret = input.selectionStart ?? input.value.length;
    if (caret !== input.selectionEnd) return false;
    const before = input.value.slice(0, caret);
    const match = before.match(/\S*$/)!;
    const token = match[0];
    const start = caret - token.length;
    const prefix = before.slice(0, start);
    const verb = before.trimStart().split(/\s+/)[0];
    let options: string[];
    if (!prefix.trim()) {
      options = ['help', 'ls', 'cd', 'pwd', 'cat', 'whoami', 'clear'].filter(name => name.startsWith(token));
    } else {
      if (!['cd', 'ls', 'cat'].includes(verb)) return false;
      const slash = token.lastIndexOf('/');
      const base = token.slice(0, slash + 1);
      const fragment = token.slice(slash + 1);
      const parent = resolve(base || '.');
      const pathPrefix = parent === '/' ? '/' : `${parent}/`;
      options = [...directories, ...(verb === 'cd' ? [] : files.keys())]
        .filter(path => path !== parent && path.startsWith(pathPrefix) && !path.slice(pathPrefix.length).includes('/'))
        .map(path => base + path.slice(pathPrefix.length) + (directories.has(path) ? '/' : ''))
        .filter(path => path.slice(base.length).startsWith(fragment)).sort();
      if (token === '~') options = ['~/'];
    }
    if (!options.length) return false;
    let completion = options[0];
    for (const option of options.slice(1)) {
      while (!option.startsWith(completion)) completion = completion.slice(0, -1);
    }
    // Replace the complete token, even when the caret is in its middle.
    const remainder = input.value.slice(caret);
    const suffix = remainder.replace(/^\S*/, '');
    if (options.length === 1 && !completion.endsWith('/') && !/^\s/.test(suffix)) completion += ' ';
    input.value = prefix + completion + suffix;
    input.setSelectionRange(prefix.length + completion.length, prefix.length + completion.length);
    if (options.length > 1) {
      print(options.join('  '));
      while (output.children.length > 150) output.firstElementChild?.remove();
      screen.scrollTop = screen.scrollHeight;
    }
    return true;
  }
  shell.querySelector('form')!.addEventListener('submit', event => { event.preventDefault(); void run(input.value); });
  shell.querySelectorAll<HTMLButtonElement>('[data-command]').forEach(button => button.addEventListener('click', () => void run(button.dataset.command!)));
  input.addEventListener('keydown', event => {
    if (busy) return;
    if (event.key === 'Tab' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
      if (complete()) event.preventDefault();
      return;
    }
    if (event.ctrlKey && event.key.toLowerCase() === 'l') { event.preventDefault(); void run('clear'); return; }
    if (event.key === 'Escape') { input.value = ''; return; }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (cursor === history.length) pending = input.value;
    cursor = Math.max(0, Math.min(history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[cursor] ?? pending;
    input.setSelectionRange(input.value.length, input.value.length);
  });
  updatePrompt(); input.focus({ preventScroll: true });
});
