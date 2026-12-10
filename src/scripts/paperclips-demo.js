// This classic script runs only inside the standalone game iframe.
(() => {
  // The sandbox has an opaque origin: communicate dimensions without granting
  // the game access to the article document or its storage.
  let resizeQueued = false;
  let lastHeight = 0;
  const reportHeight = () => {
    if (resizeQueued || window.parent === window) return;
    resizeQueued = true;
    setTimeout(() => {
      resizeQueued = false;
      const height = Math.ceil(document.body.getBoundingClientRect().height + 24);
      if (height === lastHeight) return;
      lastHeight = height;
      window.parent.postMessage({ type: 'paperclips:resize', height }, '*');
    }, 0);
  };
  new ResizeObserver(reportHeight).observe(document.body);
  window.addEventListener('message', event => {
    if (event.source === window.parent && event.data?.type === 'paperclips:measure') {
      lastHeight = 0;
      reportHeight();
    }
  });
  reportHeight();
  let paused = false;
  const toggle = document.getElementById('demo-toggle');
  const status = document.getElementById('demo-status');
  const batchSize = 10000;
  const manualProjects = new Set(['projectButton2', 'projectButton35', 'projectButton219']);
  // Use enabled, visible game controls so purchases pay the normal costs and
  // respect unlocks. Refresh after each purchase to avoid stale affordability.
  const clickAvailable = id => {
    buttonUpdate();
    const button = document.getElementById(id);
    if (!button || button.disabled || !button.getClientRects().length) return false;
    button.click();
    return true;
  };
  const upgrade = () => {
    // Keep the demo in the opening economy. These are bankruptcy/reset or
    // phase-transition actions, not upgrades; visitors can choose them manually.
    const project = activeProjects.find(project => !manualProjects.has(project.id)
      && (creativityOn || project.id === 'projectButton3') && project.cost());
    if (project) clickAvailable(project.id);

    if (compFlag === 1 && trust > processors + memory) {
      // Fill the initial memory bank to unlock Creativity before expanding it;
      // otherwise a constantly rising capacity delays that entire research tree.
      if (processors < 2) clickAvailable('btnAddProc');
      else if (creativityOn) clickAvailable(memory < processors * 3 ? 'btnAddMem' : 'btnAddProc');
    }
    // Move gradually toward stronger demand while inventory is accumulating.
    // The game's lower-price control enforces the $0.01 minimum.
    if (unsoldClips > batchSize && demand < 100) clickAvailable('btnLowerPrice');
    // Marketing gets first claim on revenue; production only spends a fraction
    // of the remaining balance so it cannot continually starve the next ad.
    clickAvailable('btnExpandMarketing');
    if (clipmakerLevel === 0) clickAvailable('btnMakeClipper');
    for (let count = 0; count < 5 && clipperCost <= funds * 0.1; count++) {
      if (!clickAvailable('btnMakeClipper')) break;
    }
    if (megaClipperCost <= funds * 0.1) clickAvailable('btnMakeMegaClipper');
    // Quantum computations can be negative: only use a positive chip cycle.
    if (qFlag === 1 && qChips.reduce((sum, chip) => sum + chip.value, 0) > 0) {
      clickAvailable('btnQcompute');
    }
    // Leave operations for research before spending them on tournaments.
    if (!project && creativity >= 100 && operations >= memory * 1000) clickAvailable('btnNewTournament');
    clickAvailable('btnRunTournament');
    if (!project) clickAvailable('btnImproveInvestments');
  };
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
      : paused ? 'Autoplay paused — you can keep playing' : '+10,000 clips/sec · automatic upgrades & research · opening economy';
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
    upgrade();
  }, 1000);
})();
