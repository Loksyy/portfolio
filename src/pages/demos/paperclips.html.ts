import gameHtml from '../../paperclips-master/docs/index2.html?raw';
import gameCss from '../../paperclips-master/docs/interface.css?raw';
import combat from '../../paperclips-master/docs/combat.js?raw';
import globals from '../../paperclips-master/docs/globals.js?raw';
import projects from '../../paperclips-master/docs/projects.js?raw';
import main from '../../paperclips-master/docs/main.js?raw';
import demo from '../../scripts/paperclips-demo.js?raw';
import demoCss from '../../styles/paperclips-demo.css?raw';

export function GET() {
  // Keep the original classic-script order and isolate saves from real games.
  const scripts = [combat, globals, projects, main]
    .map(source => source.replaceAll('localStorage', 'demoStorage'));
  const bootstrap = `
    const demoStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
    const originalInterval = window.setInterval.bind(window);
    const originalClearInterval = window.clearInterval.bind(window);
    const intervals = new Map();
    let nextInterval = 0;
    const start = entry => { entry.timer = originalInterval(entry.callback, entry.delay, ...entry.args); };
    window.setInterval = (callback, delay, ...args) => {
      const id = ++nextInterval;
      const entry = { callback, delay, args, timer: undefined };
      intervals.set(id, entry);
      if (!document.hidden) start(entry);
      return id;
    };
    window.clearInterval = id => {
      const entry = intervals.get(id);
      if (entry) originalClearInterval(entry.timer);
      intervals.delete(id);
    };
    document.addEventListener('visibilitychange', () => {
      for (const entry of intervals.values()) {
        originalClearInterval(entry.timer);
        if (!document.hidden) start(entry);
      }
    });
  `;
  const scriptTag = (source: string) => `<script>${source.replace(/<\/script/gi, '<\\/script')}</script>`;
  const html = gameHtml
    .replace('<html>', '<!doctype html><html lang="en">')
    .replace('<head>', '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Universal Paperclips demo</title>')
    .replace(/<link[^>]+href="interface\.css"[^>]*>/, `<style>${gameCss}\n${demoCss}</style>`)
    .replace('<body>', '<body><div class="demo-controls"><strong>Autoplay demo</strong><button id="demo-toggle" type="button">Pause autoplay</button><button id="demo-restart" type="button">Restart</button><span id="demo-status" role="status">10,000 clips per second · demo wire supplied</span></div>')
    .replace(/<script\b[^>]*src="[^"]+"[^>]*><\/script>/g, '')
    .replace(/<button\b[^>]*onclick="(?:save[12]|load[12]|reset|resetPrestige|cheat\w*|setB|zeroMatter)\([^"\n]*"[^>]*>[^<]*<\/button>(?:<br\s*\/?>)?/g, '')
    .replace('</body>', [bootstrap, ...scripts, demo].map(scriptTag).join('\n') + '</body>');
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
