(() => {
  const storageKey = 'wordpuzz_store_state';
  const cosmeticClassPrefix = 'cosmetic-enabled-';

  const balanceEls = Array.from(document.querySelectorAll('.token-balance-value'));

  function renderWalletState() {
    const { tokens, enabledCosmetics } = readState();
    balanceEls.forEach((el) => {
      el.textContent = String(tokens);
    });

    applyEnabledCosmetics(enabledCosmetics);
  }

  function readState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) || '{}');

      const tokens = Number.isFinite(parsed.tokens) ? Math.max(0, parsed.tokens) : 0;
      const enabledCosmetics = Object.entries(parsed.inventory || {})
        .filter(([, value]) => Boolean(value?.owned) && Boolean(value?.enabled))
        .map(([id]) => id);

      return { tokens, enabledCosmetics };
    } catch {
      return { tokens: 0, enabledCosmetics: [] };
    }
  }

  function applyEnabledCosmetics(enabledCosmetics) {
    const root = document.documentElement;

    Array.from(root.classList)
      .filter((className) => className.startsWith(cosmeticClassPrefix))
      .forEach((className) => {
        root.classList.remove(className);
      });

    enabledCosmetics.forEach((cosmeticId) => {
      root.classList.add(`${cosmeticClassPrefix}${cosmeticId}`);
    });
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey) return;
    renderWalletState();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    renderWalletState();
  });

  window.addEventListener('focus', renderWalletState);

  renderWalletState();
})();
