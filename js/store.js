(() => {
  const storageKey = 'wordpuzz_store_state';
  const tabButtons = Array.from(document.querySelectorAll('[data-tab-target]'));
  const tabPanels = Array.from(document.querySelectorAll('[data-tab-panel]'));
  const cosmeticFilterButtons = Array.from(document.querySelectorAll('[data-cosmetic-filter]'));
  const inventoryFilterButtons = Array.from(document.querySelectorAll('[data-inventory-filter]'));
  const packButtons = Array.from(document.querySelectorAll('[data-buy-pack]'));
  const cosmeticCards = Array.from(document.querySelectorAll('[data-cosmetic-id]'));
  const statusEl = document.getElementById('store-status');
  const inventoryList = document.getElementById('inventory-list');
  const inventoryOverview = document.getElementById('inventory-overview');
  const inventoryFilterTabs = document.getElementById('inventory-filter-tabs');
  const balanceEls = Array.from(document.querySelectorAll('.token-balance-value'));

  if (!statusEl || !inventoryList || !inventoryOverview || !inventoryFilterTabs) return;

  const cosmeticsCatalog = cosmeticCards.map((card) => {
    const id = card.getAttribute('data-cosmetic-id') || '';
    const cost = Number(card.getAttribute('data-cosmetic-cost') || '0');
    const kind = card.getAttribute('data-cosmetic-kind') || 'profile';
    const name = card.querySelector('.store-card-title')?.textContent?.trim() || id;
    const description = card.querySelector('.store-card-copy')?.textContent?.trim() || '';
    const swatchClass = Array.from(card.querySelector('.cosmetic-swatch')?.classList || []).find((namePart) => namePart.startsWith('swatch-')) || '';
    return { id, cost, kind, name, description, swatchClass };
  }).filter((item) => item.id);

  const kindLabelMap = {
    all: 'All',
    bubbles: 'Bubbles',
    profile: 'Profile',
    interface: 'Interface',
    effects: 'Effects'
  };

  const defaultInventory = cosmeticsCatalog.reduce((result, item) => {
    result[item.id] = { owned: false, enabled: false };
    return result;
  }, {});

  function enforceSingleActivePerKind(inventory) {
    const activeKindSet = new Set();
    let changed = false;

    cosmeticsCatalog.forEach((item) => {
      const entry = inventory[item.id];
      if (!entry?.owned || !entry?.enabled) return;

      if (activeKindSet.has(item.kind)) {
        entry.enabled = false;
        changed = true;
        return;
      }

      activeKindSet.add(item.kind);
    });

    return changed;
  }

  function readState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) || '{}');
      const tokens = Number.isFinite(parsed.tokens) ? Math.max(0, parsed.tokens) : 0;
      const inventory = { ...defaultInventory, ...(parsed.inventory || {}) };

      Object.keys(inventory).forEach((id) => {
        inventory[id] = {
          owned: Boolean(inventory[id]?.owned),
          enabled: Boolean(inventory[id]?.enabled) && Boolean(inventory[id]?.owned)
        };
      });

      return { tokens, inventory };
    } catch {
      return { tokens: 0, inventory: { ...defaultInventory } };
    }
  }

  function saveState() {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }

  function setStatus(message) {
    statusEl.textContent = message;
    statusEl.classList.add('has-update');
    window.setTimeout(() => {
      statusEl.classList.remove('has-update');
    }, 1200);
  }

  function renderBalance() {
    balanceEls.forEach((el) => {
      el.textContent = String(state.tokens);
    });
  }

  function renderShopButtons() {
    cosmeticCards.forEach((card) => {
      const id = card.getAttribute('data-cosmetic-id') || '';
      const cost = Number(card.getAttribute('data-cosmetic-cost') || '0');
      const btn = card.querySelector('[data-buy-cosmetic]');
      if (!id || !btn) return;

      const item = state.inventory[id];
      if (item?.owned) {
        btn.textContent = 'Owned';
        btn.disabled = true;
      } else if (state.tokens < cost) {
        btn.textContent = `Need ${cost - state.tokens} more`;
        btn.disabled = true;
      } else {
        btn.textContent = `Buy for ${cost}`;
        btn.disabled = false;
      }
    });
  }

  function renderInventory() {
    const ownedCosmetics = cosmeticsCatalog.filter((item) => state.inventory[item.id]?.owned);

    if (ownedCosmetics.length > 0) {
      inventoryFilterTabs.hidden = false;
    }

    if (ownedCosmetics.length === 0) {
      inventoryOverview.textContent = 'You have 0 cosmetics. Buy one from the Cosmetics tab to see it here.';
      inventoryFilterTabs.hidden = true;
      inventoryList.innerHTML = '<div class="inventory-empty">You do not own cosmetics yet. Buy one from the Cosmetics tab.</div>';
      return;
    }

    const countsByKind = ownedCosmetics.reduce((result, item) => {
      result[item.kind] = (result[item.kind] || 0) + 1;
      return result;
    }, {});

    const enabledCount = ownedCosmetics.reduce((total, item) => {
      return total + (state.inventory[item.id]?.enabled ? 1 : 0);
    }, 0);

    inventoryOverview.textContent = `Owned ${ownedCosmetics.length} cosmetics • Enabled ${enabledCount} • Filter by category`;

    inventoryFilterButtons.forEach((button) => {
      const filterName = button.getAttribute('data-inventory-filter') || 'all';
      const label = button.getAttribute('data-filter-label') || kindLabelMap[filterName] || filterName;
      const count = filterName === 'all' ? ownedCosmetics.length : (countsByKind[filterName] || 0);
      const shouldShow = filterName === 'all' || count > 0;

      button.hidden = !shouldShow;
      button.textContent = `${label} (${count})`;
    });

    if (activeInventoryFilter !== 'all' && !countsByKind[activeInventoryFilter]) {
      activeInventoryFilter = 'all';
    }

    inventoryFilterButtons.forEach((button) => {
      const active = !button.hidden && button.getAttribute('data-inventory-filter') === activeInventoryFilter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    const visibleOwnedCosmetics = ownedCosmetics.filter((item) => {
      if (activeInventoryFilter === 'all') return true;
      return item.kind === activeInventoryFilter;
    });

    if (visibleOwnedCosmetics.length === 0) {
      inventoryList.innerHTML = '<div class="inventory-empty">No cosmetics in this category yet.</div>';
      return;
    }

    inventoryList.innerHTML = visibleOwnedCosmetics.map((item) => {
      const enabled = state.inventory[item.id]?.enabled;
      const buttonLabel = enabled ? 'Disable' : 'Enable';
      const stateText = enabled ? 'Active' : 'Inactive';
      const kindLabel = kindLabelMap[item.kind] || item.kind;
      return `
        <article class="store-card inventory-item" data-inventory-id="${item.id}" data-inventory-kind="${item.kind}">
          <div class="cosmetic-swatch ${item.swatchClass}" aria-hidden="true"></div>
          <div class="inventory-meta">
            <span class="inventory-kind">${kindLabel}</span>
            <span class="inventory-state ${enabled ? 'is-enabled' : 'is-disabled'}">${stateText}</span>
          </div>
          <h4 class="store-card-title">${item.name}</h4>
          <p class="store-card-copy">${item.description}</p>
          <button class="store-cta inventory-toggle-btn ${enabled ? 'is-danger' : ''}" type="button" data-toggle-cosmetic="${item.id}">${buttonLabel}</button>
        </article>
      `;
    }).join('');
  }

  function render() {
    renderBalance();
    renderShopButtons();
    renderInventory();
    applyCosmeticFilter(activeCosmeticFilter);
  }

  function applyCosmeticFilter(filterName) {
    activeCosmeticFilter = filterName || 'all';

    cosmeticFilterButtons.forEach((button) => {
      const active = button.getAttribute('data-cosmetic-filter') === activeCosmeticFilter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    cosmeticCards.forEach((card) => {
      const category = card.getAttribute('data-cosmetic-kind') || 'all';
      const visible = activeCosmeticFilter === 'all' || category === activeCosmeticFilter;
      card.hidden = !visible;
    });
  }

  function activateTab(tabName) {
    tabButtons.forEach((button) => {
      const active = button.getAttribute('data-tab-target') === tabName;
      button.classList.toggle('is-active', active);
    });

    tabPanels.forEach((panel) => {
      const active = panel.getAttribute('data-tab-panel') === tabName;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });

    if (tabName === 'cosmetics') {
      applyCosmeticFilter(activeCosmeticFilter);
    }
  }

  function buyTokens(tokensToAdd) {
    state.tokens += tokensToAdd;
    saveState();
    render();
    setStatus(`Added ${tokensToAdd} tokens to your balance.`);
  }

  function buyCosmetic(cosmeticId) {
    const item = cosmeticsCatalog.find((entry) => entry.id === cosmeticId);
    if (!item) return;

    if (state.inventory[cosmeticId]?.owned) {
      setStatus(`${item.name} is already owned.`);
      return;
    }

    if (state.tokens < item.cost) {
      setStatus(`Not enough tokens for ${item.name}.`);
      return;
    }

    state.tokens -= item.cost;
    state.inventory[cosmeticId] = { owned: true, enabled: false };
    saveState();
    render();
    setStatus(`Purchased ${item.name}.`);
  }

  function toggleCosmetic(cosmeticId) {
    const item = cosmeticsCatalog.find((entry) => entry.id === cosmeticId);
    const inventoryEntry = state.inventory[cosmeticId];
    if (!item || !inventoryEntry?.owned) return;

    if (inventoryEntry.enabled) {
      inventoryEntry.enabled = false;
    } else {
      cosmeticsCatalog.forEach((catalogItem) => {
        if (catalogItem.kind !== item.kind) return;
        const entry = state.inventory[catalogItem.id];
        if (!entry?.owned) return;
        entry.enabled = false;
      });

      inventoryEntry.enabled = true;
    }

    saveState();
    render();
    setStatus(`${item.name} ${inventoryEntry.enabled ? 'enabled' : 'disabled'}.`);
  }

  packButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const tokensToAdd = Number(button.getAttribute('data-pack-tokens') || '0');
      if (!Number.isFinite(tokensToAdd) || tokensToAdd <= 0) return;
      buyTokens(tokensToAdd);
    });
  });

  cosmeticCards.forEach((card) => {
    const button = card.querySelector('[data-buy-cosmetic]');
    if (!button) return;

    button.addEventListener('click', () => {
      const cosmeticId = button.getAttribute('data-buy-cosmetic') || '';
      if (!cosmeticId) return;
      buyCosmetic(cosmeticId);
    });
  });

  inventoryList.addEventListener('click', (event) => {
    const toggleButton = event.target.closest('[data-toggle-cosmetic]');
    if (!toggleButton) return;
    const cosmeticId = toggleButton.getAttribute('data-toggle-cosmetic') || '';
    if (!cosmeticId) return;
    toggleCosmetic(cosmeticId);
  });

  tabButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const tabName = button.getAttribute('data-tab-target') || 'tokens';
      activateTab(tabName);
    });
  });

  cosmeticFilterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const filterName = button.getAttribute('data-cosmetic-filter') || 'all';
      applyCosmeticFilter(filterName);
    });
  });

  inventoryFilterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const filterName = button.getAttribute('data-inventory-filter') || 'all';
      activeInventoryFilter = filterName;
      renderInventory();
    });
  });

  const state = readState();
  if (enforceSingleActivePerKind(state.inventory)) {
    saveState();
  }
  let activeCosmeticFilter = 'all';
  let activeInventoryFilter = 'all';
  activateTab('tokens');
  render();
})();
