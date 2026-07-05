(() => {
  const profileKey = 'wordpuzz_profile_state';
  const storeKey = 'wordpuzz_store_state';
  const sessionKey = 'wordpuzz_session_state';

  const presets = {
    guest: { accountLabel: 'Guest Player', name: 'Player One', initials: 'GP', color: '#64748b' },
    ava: { accountLabel: 'Ava Moore', name: 'Ava Moore', initials: 'AM', color: '#5b6cff' },
    ethan: { accountLabel: 'Ethan Lee', name: 'Ethan Lee', initials: 'EL', color: '#10b981' },
    maya: { accountLabel: 'Maya Patel', name: 'Maya Patel', initials: 'MP', color: '#f59e0b' }
  };

  const cosmeticKinds = {
    bubbles: 'Bubbles',
    profile: 'Profile',
    interface: 'Interface',
    effects: 'Effects'
  };

  const cosmeticMeta = {
    'neon-frame': { name: 'Neon Profile Frame', kind: 'profile' },
    'ember-theme': { name: 'Ember Chat Theme', kind: 'interface' },
    'forest-nameplate': { name: 'Forest Nameplate', kind: 'profile' },
    'royal-ink-trail': { name: 'Royal Ink Trail', kind: 'effects' },
    'lunar-panel-skin': { name: 'Lunar Panel Skin', kind: 'interface' },
    'pixel-avatar-pack': { name: 'Pixel Avatar Pack', kind: 'profile' },
    'prism-badge-set': { name: 'Prism Badge Set', kind: 'effects' },
    'midnight-chat-bubbles': { name: 'Midnight Chat Bubbles', kind: 'bubbles' },
    'sunset-chat-bubbles': { name: 'Sunset Chat Bubbles', kind: 'bubbles' },
    'glacier-chat-bubbles': { name: 'Glacier Chat Bubbles', kind: 'bubbles' },
    'grape-chat-bubbles': { name: 'Grape Chat Bubbles', kind: 'bubbles' },
    'matrix-chat-bubbles': { name: 'Matrix Chat Bubbles', kind: 'bubbles' },
    'aurora-board-skin': { name: 'Aurora Board Skin', kind: 'interface' },
    'golden-victory-flare': { name: 'Golden Victory Flare', kind: 'effects' },
    'vaporwave-frame': { name: 'Vaporwave Frame', kind: 'profile' }
  };

  const avatarEl = document.getElementById('profile-avatar');
  const currentNameEl = document.getElementById('profile-current-name');
  const currentAccountEl = document.getElementById('profile-current-account');
  const nameForm = document.getElementById('change-name-form');
  const nameInput = document.getElementById('profile-name-input');
  const accountForm = document.getElementById('switch-account-form');
  const accountSelect = document.getElementById('profile-account-select');
  const accountPicker = document.getElementById('profile-account-picker');
  const accountTrigger = document.getElementById('profile-account-trigger');
  const accountTriggerText = document.getElementById('profile-account-trigger-text');
  const accountMenu = document.getElementById('profile-account-menu');
  const logoutBtn = document.getElementById('logout-btn');
  const statusEl = document.getElementById('profile-status');
  const inventoryOverviewEl = document.getElementById('profile-inventory-overview');
  const inventoryListEl = document.getElementById('profile-inventory-list');
  const inventoryToggleBtn = document.getElementById('profile-inventory-toggle');

  if (!avatarEl || !currentNameEl || !currentAccountEl || !nameForm || !nameInput || !accountForm || !accountSelect || !accountPicker || !accountTrigger || !accountTriggerText || !accountMenu || !logoutBtn || !statusEl || !inventoryOverviewEl || !inventoryListEl || !inventoryToggleBtn) {
    return;
  }

  let inventoryExpanded = false;
  let firebaseUser = null;
  let accountMenuOpen = false;

  function closeAccountMenu({ restoreFocus = false } = {}) {
    accountMenu.hidden = true;
    accountPicker.classList.remove('is-open');
    accountTrigger.setAttribute('aria-expanded', 'false');
    accountMenuOpen = false;

    if (restoreFocus) {
      accountTrigger.focus();
    }
  }

  function getAccountOptionButtons() {
    return Array.from(accountMenu.querySelectorAll('.profile-select-option'));
  }

  function focusAccountOption(accountId) {
    const optionButton = accountMenu.querySelector(`[data-account-id="${accountId}"]`);
    if (optionButton) {
      optionButton.focus();
    }
  }

  function syncAccountPicker(accountId) {
    const preset = presets[accountId] || presets.guest;
    accountSelect.value = accountId;
    accountTriggerText.textContent = preset.accountLabel;

    getAccountOptionButtons().forEach((button) => {
      const isSelected = button.dataset.accountId === accountId;
      button.classList.toggle('is-selected', isSelected);
      button.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });
  }

  function openAccountMenu() {
    accountMenu.hidden = false;
    accountPicker.classList.add('is-open');
    accountTrigger.setAttribute('aria-expanded', 'true');
    accountMenuOpen = true;
    focusAccountOption(accountSelect.value);
  }

  function toggleAccountMenu() {
    if (accountMenuOpen) {
      closeAccountMenu({ restoreFocus: true });
      return;
    }

    openAccountMenu();
  }

  function moveAccountOptionFocus(step) {
    const optionButtons = getAccountOptionButtons();
    const currentIndex = optionButtons.findIndex((button) => button === document.activeElement);
    const nextIndex = currentIndex >= 0 ? (currentIndex + step + optionButtons.length) % optionButtons.length : 0;
    optionButtons[nextIndex]?.focus();
  }

  function buildAccountMenu() {
    accountMenu.innerHTML = Object.entries(presets).map(([accountId, preset]) => `
      <button class="profile-select-option" type="button" role="option" data-account-id="${accountId}" aria-selected="false">
        <span class="profile-select-option-name">${preset.accountLabel}</span>
        <span class="profile-select-option-meta">${preset.name}</span>
      </button>
    `).join('');

    accountMenu.addEventListener('click', (event) => {
      const optionButton = event.target.closest('.profile-select-option');
      if (!optionButton) {
        return;
      }

      syncAccountPicker(optionButton.dataset.accountId);
      closeAccountMenu({ restoreFocus: true });
    });

    accountMenu.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        moveAccountOptionFocus(1);
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        moveAccountOptionFocus(-1);
        return;
      }

      if (event.key === 'Home') {
        event.preventDefault();
        getAccountOptionButtons()[0]?.focus();
        return;
      }

      if (event.key === 'End') {
        event.preventDefault();
        const optionButtons = getAccountOptionButtons();
        optionButtons[optionButtons.length - 1]?.focus();
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        closeAccountMenu({ restoreFocus: true });
      }
    });
  }

  function getAuthLabel(user) {
    if (!user) {
      return null;
    }

    return user.displayName || user.email || 'Firebase user';
  }

  function updateAuthState(user) {
    firebaseUser = user || null;
    renderProfile();
    logoutBtn.textContent = firebaseUser ? 'Sign out' : 'Logout';
  }

  function bindFirebaseAuth(authApi) {
    if (!authApi || bindFirebaseAuth.bound) {
      return;
    }

    bindFirebaseAuth.bound = true;
    authApi.onAuthStateChanged(authApi.auth, (user) => {
      updateAuthState(user);
    });

    updateAuthState(authApi.auth.currentUser);
  }

  function readProfile() {
    try {
      const parsed = JSON.parse(localStorage.getItem(profileKey) || '{}');
      const accountId = parsed.accountId in presets ? parsed.accountId : 'guest';
      const base = presets[accountId];
      const name = typeof parsed.name === 'string' && parsed.name.trim().length > 0 ? parsed.name.trim().slice(0, 28) : base.name;
      return { accountId, name };
    } catch {
      return { accountId: 'guest', name: presets.guest.name };
    }
  }

  function saveProfile(nextState) {
    localStorage.setItem(profileKey, JSON.stringify(nextState));
  }

  function setStatus(message) {
    statusEl.textContent = message;
    statusEl.classList.add('has-update');
    window.setTimeout(() => {
      statusEl.classList.remove('has-update');
    }, 1300);
  }

  function renderProfile() {
    const profile = readProfile();
    const preset = presets[profile.accountId];
    const authLabel = getAuthLabel(firebaseUser);

    avatarEl.textContent = preset.initials;
    avatarEl.style.background = `linear-gradient(135deg, ${preset.color}, #0f172a)`;
    currentNameEl.textContent = profile.name;
    currentAccountEl.textContent = authLabel ? `Account: ${preset.accountLabel} · Signed in as ${authLabel}` : `Account: ${preset.accountLabel}`;
    nameInput.value = profile.name;
    syncAccountPicker(profile.accountId);
  }

  function renderInventory() {
    try {
      const store = JSON.parse(localStorage.getItem(storeKey) || '{}');
      const inventory = store.inventory || {};
      const ownedIds = Object.keys(inventory)
        .filter((id) => inventory[id]?.owned)
        .sort((a, b) => {
          const aEnabled = Boolean(inventory[a]?.enabled);
          const bEnabled = Boolean(inventory[b]?.enabled);
          if (aEnabled !== bEnabled) return aEnabled ? -1 : 1;
          const aName = cosmeticMeta[a]?.name || a;
          const bName = cosmeticMeta[b]?.name || b;
          return aName.localeCompare(bName);
        });

      if (ownedIds.length === 0) {
        inventoryExpanded = false;
        inventoryToggleBtn.hidden = true;
        inventoryOverviewEl.textContent = 'You have 0 cosmetics in your inventory.';
        inventoryListEl.innerHTML = '<div class="inventory-empty">No cosmetics owned yet. Buy cosmetics from the store to see them here.</div>';
        return;
      }

      const enabledCount = ownedIds.reduce((sum, id) => sum + (inventory[id]?.enabled ? 1 : 0), 0);
      inventoryOverviewEl.textContent = `Owned ${ownedIds.length} cosmetics, ${enabledCount} active.`;

      const visibleIds = inventoryExpanded ? ownedIds : ownedIds.slice(0, 3);

      if (ownedIds.length > 3) {
        inventoryToggleBtn.hidden = false;
        inventoryToggleBtn.textContent = inventoryExpanded ? 'Show less' : `Show all (${ownedIds.length})`;
      } else {
        inventoryToggleBtn.hidden = true;
      }

      inventoryListEl.innerHTML = visibleIds.map((id) => {
        const meta = cosmeticMeta[id] || { name: id, kind: 'profile' };
        const kindLabel = cosmeticKinds[meta.kind] || 'Cosmetic';
        const activeLabel = inventory[id]?.enabled ? 'Active' : 'Inactive';
        const stateClass = inventory[id]?.enabled ? 'is-enabled' : 'is-disabled';
        return `
          <article class="store-card inventory-item">
            <div class="inventory-meta">
              <span class="inventory-kind">${kindLabel}</span>
              <span class="inventory-state ${stateClass}">${activeLabel}</span>
            </div>
            <h4 class="store-card-title">${meta.name}</h4>
          </article>
        `;
      }).join('');
    } catch {
      inventoryOverviewEl.textContent = 'Could not load inventory state.';
      inventoryListEl.innerHTML = '<div class="inventory-empty">There was a problem loading your inventory.</div>';
    }
  }

  nameForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const nextName = nameInput.value.trim();
    if (!nextName) {
      setStatus('Name cannot be empty.');
      return;
    }

    const profile = readProfile();
    saveProfile({ ...profile, name: nextName.slice(0, 28) });
    renderProfile();
    setStatus('Display name updated.');
  });

  accountForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const nextAccountId = accountSelect.value in presets ? accountSelect.value : 'guest';
    const preset = presets[nextAccountId];
    saveProfile({ accountId: nextAccountId, name: preset.name });
    renderProfile();
    setStatus(`Switched to ${preset.accountLabel}.`);
  });

  logoutBtn.addEventListener('click', () => {
    if (firebaseUser && window.wordPuzzFirebaseAuth) {
      window.wordPuzzFirebaseAuth.signOut(window.wordPuzzFirebaseAuth.auth).catch(() => {
        setStatus('Could not sign out.');
      });
      setStatus('Signed out. Redirecting to home...');
      window.setTimeout(() => {
        window.location.href = 'index.html';
      }, 400);
      return;
    }

    localStorage.setItem(sessionKey, JSON.stringify({ loggedIn: false, loggedOutAt: Date.now() }));
    setStatus('Logged out. Redirecting to home...');
    window.setTimeout(() => {
      window.location.href = 'index.html';
    }, 400);
  });

  inventoryToggleBtn.addEventListener('click', () => {
    inventoryExpanded = !inventoryExpanded;
    renderInventory();
  });

  accountTrigger.addEventListener('click', () => {
    toggleAccountMenu();
  });

  accountTrigger.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!accountMenuOpen) {
        openAccountMenu();
        return;
      }
      moveAccountOptionFocus(1);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!accountMenuOpen) {
        openAccountMenu();
      }
      moveAccountOptionFocus(-1);
      return;
    }

    if (event.key === 'Escape' && accountMenuOpen) {
      event.preventDefault();
      closeAccountMenu({ restoreFocus: true });
    }
  });

  document.addEventListener('click', (event) => {
    if (!accountPicker.contains(event.target)) {
      closeAccountMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && accountMenuOpen) {
      closeAccountMenu({ restoreFocus: true });
    }
  });

  buildAccountMenu();

  renderProfile();
  renderInventory();

  window.addEventListener('wordpuzz-auth-ready', () => {
    bindFirebaseAuth(window.wordPuzzFirebaseAuth);
  });

  if (window.wordPuzzFirebaseAuth) {
    bindFirebaseAuth(window.wordPuzzFirebaseAuth);
  }
})();
