const ticker = document.querySelector<HTMLElement>('.news-ticker');
if (ticker) {
  const track = ticker.querySelector<HTMLElement>('.news-track')!;
  const endpoint = 'https://hacker-news.firebaseio.com/v0/';
  const ttl = 300_000;
  const key = 'hn-ticker-v2';
  type Story = { id: number; title: string; url?: string };
  function destination(story: Story) {
    try {
      const url = new URL(story.url || '');
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch { /* Text posts may not have an external URL. */ }
    return `https://news.ycombinator.com/item?id=${story.id}`;
  }
  let lastAttempt = 0;
  let busy = false;
  let showing = false;
  const valid = (items: unknown): items is Story[] => Array.isArray(items) && items.length > 0 && items.length <= 10 && items.every(s => Number.isSafeInteger(s?.id) && s.id > 0 && typeof s.title === 'string');
  const decode = (text: string) => new DOMParser().parseFromString(text, 'text/html').body.textContent || text;
  function render(stories: Story[], time: number) {
    // Avoid replacing a headline while someone is interacting with it.
    if (showing && (ticker!.matches(':hover') || ticker!.contains(document.activeElement))) return;
    const group = document.createElement('div');
    group.className = 'news-group';
    for (const story of stories) {
      const a = document.createElement('a');
      a.textContent = decode(story.title);
      a.setAttribute('aria-label', `${a.textContent} (opens in a new tab)`);
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('viewBox', '0 0 24 24');
      icon.setAttribute('width', '14');
      icon.setAttribute('height', '14');
      icon.setAttribute('fill', 'none');
      icon.setAttribute('stroke', 'currentColor');
      icon.setAttribute('stroke-width', '1.7');
      icon.setAttribute('stroke-linecap', 'round');
      icon.setAttribute('stroke-linejoin', 'round');
      icon.setAttribute('aria-hidden', 'true');
      icon.setAttribute('focusable', 'false');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M15 3h6v6m0-6L10 14M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5');
      icon.append(path);
      a.append(icon);
      a.href = destination(story);
      a.target = '_blank'; a.rel = 'noopener noreferrer';
      group.append(a);
    }
    const copy = group.cloneNode(true) as HTMLElement;
    copy.classList.add('news-copy'); copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('a').forEach(a => { a.tabIndex = -1; });
    track.replaceChildren(group, copy);
    track.dataset.ready = 'true';
    track.style.setProperty('--ticker-duration', `${Math.max(60, group.scrollWidth / 35)}s`);
    ticker!.title = `Hacker News top stories · refreshed ${new Date(time).toLocaleTimeString()} · checks every 5 minutes`;
    showing = true;
  }
  async function json(path: string) {
    const response = await fetch(endpoint + path, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Feed unavailable');
    return response.json();
  }
  async function refresh() {
    if (busy || document.hidden || !document.body.classList.contains('has-news-ticker') || Date.now() - lastAttempt < ttl) return;
    busy = true; lastAttempt = Date.now();
    try {
      try {
        const cached = JSON.parse(sessionStorage.getItem(key) || 'null');
        if (cached && valid(cached.stories) && Date.now() - cached.time < ttl) {
          render(cached.stories, cached.time); lastAttempt = cached.time; return;
        }
      } catch {}
      const ids = await json('topstories.json');
      if (!Array.isArray(ids)) throw new Error('Invalid feed');
      const results = await Promise.allSettled(ids.filter(Number.isSafeInteger).slice(0, 10).map(id => json(`item/${id}.json`)));
      const stories = results.flatMap(result => result.status === 'fulfilled' && result.value?.type === 'story' && !result.value.dead && !result.value.deleted ? [{ id: result.value.id, title: result.value.title, url: typeof result.value.url === 'string' ? result.value.url : undefined }] : []);
      if (!valid(stories)) throw new Error('Empty feed');
      render(stories, lastAttempt);
      try { sessionStorage.setItem(key, JSON.stringify({ time: lastAttempt, stories })); } catch {}
    } catch {
      if (!showing) track.textContent = 'Feed unavailable — visit Hacker News ↗';
      else ticker!.title = 'Showing earlier headlines; feed refresh unavailable.';
    } finally { busy = false; }
  }
  void refresh();
  // The same DOM node survives Astro navigation. Restore its animation timeline
  // after reparenting so browser animation restarts cannot jump the headlines.
  let animationTime: CSSNumberish | null = null;
  document.addEventListener('astro:before-swap', () => {
    animationTime = track.getAnimations()[0]?.currentTime ?? null;
  });
  document.addEventListener('astro:page-load', () => {
    ticker.inert = !document.body.classList.contains('has-news-ticker');
    const animation = track.getAnimations()[0];
    if (animation && animationTime !== null) animation.currentTime = animationTime;
    animationTime = null;
    void refresh();
  });
  setInterval(() => void refresh(), 60_000);
  document.addEventListener('visibilitychange', () => {
    ticker.dataset.hidden = String(document.hidden);
    if (!document.hidden) void refresh();
  });
}
