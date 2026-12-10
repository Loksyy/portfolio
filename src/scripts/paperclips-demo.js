// This classic script runs only inside the standalone game iframe.
(() => {
  let paused = false;
  const toggle = document.getElementById('demo-toggle');
  const status = document.getElementById('demo-status');
  const batchSize = 10000;
  // Initialize visibility before first paint instead of waiting for the game loop.
  buttonUpdate();
  updatePower();
  // Saves are intentionally ephemeral; avoid serializing the entire game state.
  save = () => {};
  let previousStatus = '';
  const updateStatus = () => {
    const state = `${humanFlag}:${paused}`;
    if (state === previousStatus) return;
    previousStatus = state;
    toggle.disabled = humanFlag !== 1;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.textContent = paused ? 'Resume autoplay' : 'Pause autoplay';
    const message = humanFlag !== 1
      ? 'Opening demo complete — continue playing manually'
      : paused ? 'Autoplay paused — you can keep playing' : '10,000 clips per second · demo wire supplied';
    if (status.textContent !== message) status.textContent = message;
  };
  updateStatus();
  // Pause only the automatic player; the game stays live and interactive.
  toggle.addEventListener('click', () => {
    paused = !paused;
    updateStatus();
  });
  document.getElementById('demo-restart').addEventListener('click', () => location.reload());
  window.setInterval(() => {
    updateStatus();
    if (paused || document.hidden) return;
    // This is an accelerated opening demo. Stop supplying wire if the player
    // advances beyond the human economy, where matter is a finite resource.
    if (humanFlag !== 1) {
      return;
    }
    // Supply the demonstration batch and leave wire for manual clicks. Use the
    // original production function to update clips, inventory, and unused clips.
    wire = Math.max(wire, batchSize + 1000);
    clipClick(batchSize);
  }, 1000);
})();
