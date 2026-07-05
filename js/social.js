(() => {
  let socialLocked = false;

  // Create toggle button
  const toggle = document.createElement('button');
  toggle.className = 'social-toggle';
  toggle.title = 'Friends';
  toggle.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16 11c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3zM6 11c1.66 0 3-1.34 3-3S7.66 5 6 5 3 6.34 3 8s1.34 3 3 3zM6 13c-2.33 0-7 1.17-7 3.5V19h14v-2.5C13 14.17 8.33 13 6 13zM16 13c-.29 0-.62.02-.97.05 1.16.84 1.97 2.02 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-6-3.5z" fill="currentColor"/></svg>';
  document.body.appendChild(toggle);

  // Backdrop and drawer
  const backdrop = document.createElement('div');
  backdrop.className = 'social-backdrop';
  document.body.appendChild(backdrop);

  const drawer = document.createElement('aside');
  drawer.className = 'social-drawer';
  drawer.innerHTML = `
    <div class="social-header">
      <h3>Friends</h3>
      <button class="social-close" aria-label="Close">✕</button>
    </div>
    <div class="social-search">
      <div class="search-shell">
        <span class="search-shell-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.8"/><path d="M16 16L21 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        </span>
        <input id="friend-input" placeholder="Search friends or add a new one" />
      </div>
      <button id="add-friend" class="icon-accent-btn" type="button" aria-label="Add friend" title="Add friend">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 5V19M5 12H19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>
    <div class="friend-filters" id="friend-filters">
      <button class="filter-chip active" data-filter="all" type="button"><span class="chip-icon chip-all"></span>All</button>
      <button class="filter-chip" data-filter="playing" type="button"><span class="chip-icon chip-playing"></span>Playing</button>
      <button class="filter-chip" data-filter="online" type="button"><span class="chip-icon chip-online"></span>Online</button>
      <button class="filter-chip" data-filter="offline" type="button"><span class="chip-icon chip-offline"></span>Offline</button>
      <div class="games-filter-wrap">
        <button class="filter-chip more-chip" id="games-filter-toggle" type="button" aria-expanded="false" aria-haspopup="true"><span class="chip-dots" aria-hidden="true"><span></span><span></span><span></span></span><span class="games-filter-label">Games</span></button>
        <div class="games-filter-menu" id="games-filter-menu" hidden>
          <button class="game-filter active" data-game="all" type="button">All Games</button>
          <button class="game-filter" data-game="Crossword" type="button">Crossword</button>
          <button class="game-filter" data-game="Anagram" type="button">Anagram</button>
          <button class="game-filter" data-game="Word Search" type="button">Word Search</button>
          <button class="game-filter" data-game="Scramble" type="button">Scramble</button>
          <button class="game-filter" data-game="Wordle" type="button">Wordle</button>
          <button class="game-filter" data-game="Chess" type="button">Chess</button>
        </div>
      </div>
    </div>
    <div class="friends-section">
      <div class="section-online">
        <div class="section-title">Online</div>
        <div id="online-list"></div>
      </div>
      <div class="separator" aria-hidden="true"></div>
      <div class="section-offline">
        <div class="section-title">Offline</div>
        <div id="offline-list"></div>
      </div>
      <div class="friends-empty" id="friends-empty" hidden>
        <img src="assets/images/empty-friends.svg" alt="No friends found" class="friends-empty-image">
        <p class="friends-empty-title">No friends here. They all rage-quit.</p>
        <p class="friends-empty-copy">Try another filter, or add a friend and pretend this was the plan.</p>
      </div>
    </div>
    <div class="party-action-row">
      <button id="start-party" class="invite-btn party-toggle-btn" type="button">
        <span class="party-toggle-label">Create Party</span>
        <span class="party-toggle-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 5V19M5 12H19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
      </button>
    </div>
  `;
  document.body.appendChild(drawer);

  const friendInput = drawer.querySelector('#friend-input');
  const onlineList = drawer.querySelector('#online-list');
  const offlineList = drawer.querySelector('#offline-list');
  const onlineSection = drawer.querySelector('.section-online');
  const offlineSection = drawer.querySelector('.section-offline');
  const sectionsSeparator = drawer.querySelector('.separator');
  const emptyState = drawer.querySelector('#friends-empty');
  const filters = drawer.querySelector('#friend-filters');
  const gamesFilterToggle = drawer.querySelector('#games-filter-toggle');
  const gamesFilterMenu = drawer.querySelector('#games-filter-menu');
  const gamesFilterLabel = drawer.querySelector('.games-filter-label');
  const startPartyButton = drawer.querySelector('#start-party');
  let chatReflowFrame = null;
  let activeFilter = 'all';
  let activeGameFilter = 'all';
  const pendingInvites = new Set();

  function setSocialLocked(locked) {
    socialLocked = locked;
    toggle.disabled = locked;
    toggle.classList.toggle('is-locked', locked);
    toggle.title = locked ? 'Log in to open Friends' : 'Friends';

    if (locked) {
      close();
    }
  }

  function scheduleChatReflow(){
    if (chatReflowFrame !== null) {
      cancelAnimationFrame(chatReflowFrame);
    }

    chatReflowFrame = requestAnimationFrame(() => {
      chatReflowFrame = null;
      if (typeof moveChatAwayFromDrawers === 'function') {
        moveChatAwayFromDrawers();
      }
    });
  }

  function updateGamesFilterIndicator(){
    const isActive = activeGameFilter !== 'all';
    gamesFilterToggle.classList.toggle('active', isActive);
    gamesFilterToggle.classList.toggle('filter-on', isActive);
    gamesFilterLabel.textContent = isActive ? `Game: ${activeGameFilter}` : 'Games';
  }

  // Simulated friends data
  const friends = [
    {name:'Ava Moore', status:'playing', game:'Crossword', duration:'12:34', color:'#4f46e5'},
    {name:'Ethan Lee', status:'online', game:null, duration:null, color:'#06b6d4'},
    {name:'Maya Patel', status:'playing', game:'Anagram', duration:'03:12', color:'#f59e0b'},
    {name:'Zoe Park', status:'playing', game:'Wordle', duration:'01:46', color:'#ef4444'},
    {name:'Eli Novak', status:'playing', game:'Chess', duration:'08:41', color:'#6366f1'},
    {name:'Noah Kim', status:'offline', game:null, duration:null, color:'#64748b'},
    {name:'Olivia Chen', status:'online', game:null, duration:null, color:'#10b981'},
    {name:'Liam Smith', status:'offline', game:null, duration:null, color:'#ef4444'}
  ];

  function render(){
    onlineList.innerHTML = '';
    offlineList.innerHTML = '';
    const query = friendInput.value.trim().toLowerCase();
    // sort: online/playing first, then online idle, then offline
    const visibleFriends = friends.filter((friend) => {
      const matchesQuery = query === '' || friend.name.toLowerCase().includes(query);
      const matchesFilter = activeFilter === 'all' || friend.status === activeFilter;
      const matchesGame = activeGameFilter === 'all' || friend.game === activeGameFilter;
      return matchesQuery && matchesFilter && matchesGame;
    });

    const onlinePlaying = visibleFriends.filter(f => f.status === 'playing');
    const onlineIdle = visibleFriends.filter(f => f.status === 'online');
    const offline = visibleFriends.filter(f => f.status === 'offline');
    const onlineVisible = onlinePlaying.length + onlineIdle.length > 0;
    const offlineVisible = offline.length > 0;
    const totalVisible = visibleFriends.length;

    onlinePlaying.concat(onlineIdle).forEach(f => onlineList.appendChild(friendEl(f)));
    offline.forEach(f => offlineList.appendChild(friendEl(f)));

    onlineSection.hidden = !onlineVisible;
    offlineSection.hidden = !offlineVisible;
    sectionsSeparator.hidden = !(onlineVisible && offlineVisible);
    emptyState.hidden = totalVisible > 0;
  }

  function statusLabel(friend){
    if (friend.status === 'playing') return 'In game';
    if (friend.status === 'online') return 'Available';
    return 'Offline';
  }

  function statusClass(friend){
    if (friend.status === 'playing') return 'status-playing';
    if (friend.status === 'online') return 'status-online';
    return 'status-offline';
  }

  function friendEl(friend){
    const el = document.createElement('div');
    el.className = 'friend';
    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.style.background = friend.color;
    avatar.textContent = friend.name.split(' ').map(s=>s[0]).slice(0,2).join('');

    const meta = document.createElement('div');
    meta.className = 'meta';
    const name = document.createElement('div'); name.className='name'; name.textContent = friend.name;
    const sub = document.createElement('div'); sub.className='sub';
    const status = document.createElement('span'); status.className = `status-badge ${statusClass(friend)}`;
    status.innerHTML = `<span class="status-dot ${statusClass(friend)}"></span>${statusLabel(friend)}`;
    if(friend.status === 'playing'){
      const game = document.createElement('span'); game.className='game'; game.textContent = friend.game;
      const dur = document.createElement('span'); dur.className='duration'; dur.textContent = friend.duration;
      sub.appendChild(status);
      sub.appendChild(game); sub.appendChild(dur);
    } else if(friend.status === 'online'){
      sub.appendChild(status);
    } else {
      sub.appendChild(status);
    }
    meta.appendChild(name); meta.appendChild(sub);

    const actions = document.createElement('div'); actions.className='actions';
    const invite = document.createElement('button'); invite.className='invite-btn'; invite.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Invite';
    const msg = document.createElement('button'); msg.className='msg-btn'; msg.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    // disable invite for offline friends
    if(friend.status === 'offline'){
      invite.disabled = true; invite.title = 'Offline — cannot invite';
    } else if (pendingInvites.has(friend.name)) {
      invite.textContent = 'Invited';
      invite.disabled = true;
    } else {
      invite.addEventListener('click', () => {
        // simulate create party and add to pending
        pendingInvites.add(friend.name);
        openPartyDrawer();
        addToPartyPending(friend);
        render();
      });
    }
    msg.addEventListener('click', () => {
      openChat(friend);
    });

    actions.appendChild(invite); actions.appendChild(msg);

    el.appendChild(avatar); el.appendChild(meta); el.appendChild(actions);
    return el;
  }

  // Open/close handlers (linked to party drawer only after party creation)
  function open(){
    if (socialLocked) {
      return;
    }
    drawer.classList.add('open');
    backdrop.classList.add('open');
    if(partyCreated && hasPartyEntries()) party.classList.add('open');
    scheduleChatReflow();
  }
  function close(){
    drawer.classList.remove('open');
    backdrop.classList.remove('open');
    party.classList.remove('open');
    scheduleChatReflow();
  }

  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    open();
  });
  backdrop.addEventListener('click', close);
  drawer.querySelector('.social-close').addEventListener('click', close);

  // add friend
  drawer.querySelector('#add-friend').addEventListener('click', () => {
    const val = friendInput.value.trim();
    if(!val) return;
    friends.push({name: val, status:'online', game:null, duration:null, color:'#7c3aed'});
    friendInput.value=''; render();
  });

  friendInput.addEventListener('input', render);
  filters.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-filter]');
    if (!chip) return;
    activeFilter = chip.getAttribute('data-filter') || 'all';
    filters.querySelectorAll('.filter-chip').forEach((button) => {
      button.classList.toggle('active', button === chip);
    });
    render();
  });

  gamesFilterToggle.addEventListener('click', (event) => {
    event.stopPropagation();
    const isOpen = !gamesFilterMenu.hidden;
    gamesFilterMenu.hidden = isOpen;
    gamesFilterToggle.setAttribute('aria-expanded', String(!isOpen));
  });

  function syncWithAuthState(user) {
    setSocialLocked(!user);
  }

  window.addEventListener('wordpuzz-auth-changed', (event) => {
    syncWithAuthState(event.detail?.user || null);
  });

  if (window.wordPuzzFirebaseAuth?.auth) {
    syncWithAuthState(window.wordPuzzFirebaseAuth.auth.currentUser);
  }

  gamesFilterMenu.addEventListener('click', (event) => {
    const button = event.target.closest('[data-game]');
    if (!button) return;
    activeGameFilter = button.getAttribute('data-game') || 'all';
    gamesFilterMenu.querySelectorAll('.game-filter').forEach((item) => {
      item.classList.toggle('active', item === button);
    });
    gamesFilterMenu.hidden = true;
    gamesFilterToggle.setAttribute('aria-expanded', 'false');
    updateGamesFilterIndicator();
    render();
  });

  document.addEventListener('click', (event) => {
    if (event.target.closest('.games-filter-wrap')) return;
    gamesFilterMenu.hidden = true;
    gamesFilterToggle.setAttribute('aria-expanded', 'false');
  });

  // party drawer element (mini) and handlers
  const party = document.createElement('div');
  party.className = 'party-drawer';
  party.innerHTML = `
    <h4>Party</h4>
    <div class="party-section">
      <div class="party-section-title">Members</div>
      <div class="party-list" id="party-members-list"></div>
      <div class="party-lonely-state" id="party-lonely-state" hidden>
        <img src="assets/images/lonely-party.svg" alt="The party is lonely" class="party-empty-image">
        <p class="party-empty-title">It's so empty. So empty here.</p>
      </div>
    </div>
    <div class="party-divider" id="party-divider" hidden></div>
    <div class="party-section" id="party-pending-section" hidden>
      <div class="party-section-title">Pending</div>
      <div class="party-list" id="party-pending-list"></div>
    </div>`;
  document.body.appendChild(party);

  // party drawer is hidden until a party is explicitly created
  let partyCreated = false;
  let lonelyPartyTimer = null;
  let lonelyPartyVisible = false;

  function updatePartyButton(){
    const label = startPartyButton.querySelector('.party-toggle-label');
    const icon = startPartyButton.querySelector('.party-toggle-icon');
    if (partyCreated) {
      startPartyButton.classList.add('is-danger');
      label.textContent = 'Close Party';
      icon.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 6L18 18M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
      return;
    }

    startPartyButton.classList.remove('is-danger');
    label.textContent = 'Create Party';
    icon.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 5V19M5 12H19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function getPartyMembersList(){
    return party.querySelector('#party-members-list');
  }

  function getPartyPendingList(){
    return party.querySelector('#party-pending-list');
  }

  function hasPartyEntries(){
    return getPartyMembersList().children.length > 0 || getPartyPendingList().children.length > 0;
  }

  function hasOnlyHost(){
    return getPartyMembersList().children.length === 1;
  }

  function partyMemberMarkup(name, subtitle, color, stateClass = '', withCancel = false){
    const initials = name.split(' ').map((segment) => segment[0]).slice(0, 2).join('');
    return `<div class="party-item ${stateClass}" data-party-name="${name}"><div style="width:36px;height:36px;background:${color};border-radius:8px;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:700">${initials}</div><div style="display:flex;flex-direction:column"><strong>${name}</strong><small>${subtitle}</small></div>${withCancel ? `<button class="party-cancel-btn" type="button" aria-label="Cancel invite for ${name}" title="Cancel invite"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 6L18 18M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>` : ''}</div>`;
  }

  function updatePartySections(){
    const pendingSection = party.querySelector('#party-pending-section');
    const divider = party.querySelector('#party-divider');
    const lonelyState = party.querySelector('#party-lonely-state');
    const hasMembers = getPartyMembersList().children.length > 0;
    const hasPending = getPartyPendingList().children.length > 0;
    const showLonelyState = lonelyPartyVisible && hasOnlyHost();

    lonelyState.hidden = !showLonelyState;
    pendingSection.hidden = !hasPending;
    divider.hidden = !(hasMembers && hasPending);
  }

  function clearLonelyPartyTimer(){
    if (lonelyPartyTimer) {
      clearTimeout(lonelyPartyTimer);
      lonelyPartyTimer = null;
    }
  }

  function scheduleLonelyPartyState(){
    clearLonelyPartyTimer();
    lonelyPartyVisible = false;
    updatePartySections();

    if (!partyCreated || !hasOnlyHost()) return;

    lonelyPartyTimer = setTimeout(() => {
      lonelyPartyVisible = true;
      updatePartySections();
    }, 40000);
  }

  function ensurePartyCreated(){
    if (partyCreated) return;
    partyCreated = true;
    getPartyMembersList().insertAdjacentHTML('beforeend', partyMemberMarkup('You', 'Host', '#5b6cff'));
    scheduleLonelyPartyState();
    updatePartySections();
    updatePartyButton();
  }

  function openPartyDrawer(){
    ensurePartyCreated();
    drawer.classList.add('open');
    backdrop.classList.add('open');
    if (hasPartyEntries()) party.classList.add('open');
    scheduleChatReflow();
  }
  function closePartyDrawer(){
    party.classList.remove('open');
    scheduleChatReflow();
  }

  function resetParty(){
    partyCreated = false;
    lonelyPartyVisible = false;
    clearLonelyPartyTimer();
    pendingInvites.clear();
    getPartyMembersList().innerHTML = '';
    getPartyPendingList().innerHTML = '';
    updatePartySections();
    closePartyDrawer();
    updatePartyButton();
    syncChatPartyInviteButton();
    render();
  }

  function addToPartyPending(friend){
    const pendingList = getPartyPendingList();
    const memberList = getPartyMembersList();
    const alreadyAdded = Array.from(pendingList.querySelectorAll('strong')).some((node) => node.textContent === friend.name)
      || Array.from(memberList.querySelectorAll('strong')).some((node) => node.textContent === friend.name);
    if (alreadyAdded) return;
    pendingList.insertAdjacentHTML('beforeend', partyMemberMarkup(friend.name, 'Pending', friend.color, 'pending', true));
    scheduleLonelyPartyState();
    updatePartySections();
  }

  party.addEventListener('click', (event) => {
    const cancelButton = event.target.closest('.party-cancel-btn');
    if (!cancelButton) return;
    const item = cancelButton.closest('.party-item');
    if (!item) return;
    const name = item.getAttribute('data-party-name');
    if (name) pendingInvites.delete(name);
    item.remove();
    scheduleLonelyPartyState();
    updatePartySections();
    syncChatPartyInviteButton();
    render();
  });

  startPartyButton.addEventListener('click', () => {
    if (partyCreated) {
      resetParty();
      return;
    }
    openPartyDrawer();
  });

  // initial render
  updateGamesFilterIndicator();
  updatePartyButton();
  render();
  
  // Chat window (shared)
  const chat = document.createElement('div');
  chat.className = 'chat-window';
  chat.innerHTML = `
    <div class="chat-drag-handle" id="chat-drag-handle" aria-label="Drag chat window" title="Drag chat window"><span class="chat-drag-indicator" aria-hidden="true"></span></div><div class="chat-header"><div class="chat-topbar"><div class="chat-tabs-shell" id="chat-tabs-shell"><button id="chat-tabs-left" class="chat-tabs-nav chat-tabs-nav-left" type="button" aria-label="Scroll chats left"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M15 6L9 12L15 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="chat-tabs" id="chat-tabs"></div><button id="chat-tabs-right" class="chat-tabs-nav chat-tabs-nav-right" type="button" aria-label="Scroll chats right"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M9 6L15 12L9 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><div class="chat-toolbar"><button id="chat-party-invite" class="chat-party-btn" type="button" aria-label="Invite active chat to party"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M12 5V19M5 12H19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Invite to party</span></button><button class="chat-open-drawer" type="button" aria-label="Open friends drawer" title="Open friends drawer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4 7.75C4 6.7835 4.7835 6 5.75 6H18.25C19.2165 6 20 6.7835 20 7.75C20 8.7165 19.2165 9.5 18.25 9.5H5.75C4.7835 9.5 4 8.7165 4 7.75ZM4 16.25C4 15.2835 4.7835 14.5 5.75 14.5H12.25C13.2165 14.5 14 15.2835 14 16.25C14 17.2165 13.2165 18 12.25 18H5.75C4.7835 18 4 17.2165 4 16.25Z" fill="currentColor"/><path d="M16.5 13.5L20 17M20 17L16.5 20.5M20 17H11.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="social-close" type="button" aria-label="Close chat">✕</button></div></div><div class="chat-panel-head"><div id="chat-avatar" class="chat-panel-avatar">C</div><div class="chat-header-main"><strong id="chat-with" class="chat-title">Chat</strong><span id="chat-context" class="chat-header-copy">Open multiple chats from the friends drawer.</span></div></div></div>
    <div class="chat-messages" id="chat-messages"></div>
    <div class="chat-input"><div class="chat-input-inner typing-animated"><input id="chat-input" placeholder="Type a message" /></div><button id="chat-send" class="chat-send-btn" type="button" aria-label="Send message" title="Send message"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M3.8 11.4L19.7 4.5C20.63 4.1 21.55 5.02 21.15 5.95L14.25 21.84C13.82 22.83 12.39 22.74 12.08 21.7L10.3 15.72C10.22 15.43 9.99 15.2 9.7 15.12L3.74 13.33C2.69 13.02 2.61 11.59 3.8 11.4Z" fill="currentColor"/><path d="M10.12 15.13L21.02 4.98" stroke="rgba(255,255,255,0.88)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
    <button class="chat-resize-handle" type="button" data-corner="top-left" aria-label="Resize chat from top left"></button>
    <button class="chat-resize-handle" type="button" data-corner="top-right" aria-label="Resize chat from top right"></button>
    <button class="chat-resize-handle" type="button" data-corner="bottom-left" aria-label="Resize chat from bottom left"></button>
    <button class="chat-resize-handle" type="button" data-corner="bottom-right" aria-label="Resize chat from bottom right"></button>
  `;
  document.body.appendChild(chat);

  const chatTabsShell = chat.querySelector('#chat-tabs-shell');
  const chatDragHandle = chat.querySelector('#chat-drag-handle');
  const chatTabsLeftButton = chat.querySelector('#chat-tabs-left');
  const chatTabsRightButton = chat.querySelector('#chat-tabs-right');
  const chatTabs = chat.querySelector('#chat-tabs');
  const chatMessages = chat.querySelector('#chat-messages');
  const chatAvatarEl = chat.querySelector('#chat-avatar');
  const chatWithEl = chat.querySelector('#chat-with');
  const chatContextEl = chat.querySelector('#chat-context');
  const chatInput = chat.querySelector('#chat-input');
  const chatInputShell = chat.querySelector('.chat-input-inner');
  const chatPartyInviteButton = chat.querySelector('#chat-party-invite');
  const chatSendButton = chat.querySelector('#chat-send');
  const chatMinWidth = 320;
  const chatMinHeight = 300;
  const chatSessions = [];
  let activeChatId = null;

  function friendInitials(name){
    return name.split(' ').map((segment) => segment[0]).slice(0, 2).join('');
  }

  function getActiveChat(){
    return chatSessions.find((session) => session.id === activeChatId) || null;
  }

  function syncChatPartyInviteButton(){
    const activeChat = getActiveChat();
    const inviteLabel = chatPartyInviteButton.querySelector('span');

    if (!activeChat) {
      chatPartyInviteButton.disabled = true;
      inviteLabel.textContent = 'Invite to party';
      return;
    }

    const friendIsUnavailable = activeChat.friend.status === 'offline';
    const friendAlreadyInvited = isFriendAlreadyInParty(activeChat.friend);

    chatPartyInviteButton.disabled = friendIsUnavailable || friendAlreadyInvited;
    inviteLabel.textContent = friendIsUnavailable
      ? 'Offline'
      : friendAlreadyInvited
        ? 'Invited'
        : 'Invite to party';
  }

  function isFriendAlreadyInParty(friend){
    const memberList = getPartyMembersList();
    const pendingList = getPartyPendingList();
    return Array.from(memberList.querySelectorAll('strong')).some((node) => node.textContent === friend.name)
      || Array.from(pendingList.querySelectorAll('strong')).some((node) => node.textContent === friend.name);
  }

  function renderChatTabs(){
    chatTabs.innerHTML = '';

    chatSessions.forEach((session) => {
      const tab = document.createElement('div');
      const isActive = session.id === activeChatId;
      tab.className = `chat-tab${isActive ? ' is-active' : ''}`;

      const selectButton = document.createElement('button');
      selectButton.type = 'button';
      selectButton.style.all = 'unset';
      selectButton.style.display = 'inline-flex';
      selectButton.style.alignItems = 'center';
      selectButton.style.gap = '8px';
      selectButton.style.minWidth = '0';
      selectButton.style.cursor = 'pointer';
      selectButton.setAttribute('aria-label', `Open chat with ${session.friend.name}`);

      const avatar = document.createElement('span');
      avatar.className = 'chat-tab-avatar';
      avatar.style.background = session.friend.color;
      avatar.textContent = friendInitials(session.friend.name);

      const name = document.createElement('span');
      name.className = 'chat-tab-name';
      name.textContent = session.friend.name;

      selectButton.appendChild(avatar);
      selectButton.appendChild(name);
      selectButton.addEventListener('click', () => {
        activeChatId = session.id;
        renderActiveChat();
      });

      const closeTabButton = document.createElement('button');
      closeTabButton.type = 'button';
      closeTabButton.className = 'chat-tab-close';
      closeTabButton.setAttribute('aria-label', `Close chat with ${session.friend.name}`);
      closeTabButton.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
      closeTabButton.addEventListener('click', (event) => {
        event.stopPropagation();
        closeChatTab(session.id);
      });

      tab.appendChild(selectButton);
      tab.appendChild(closeTabButton);
      chatTabs.appendChild(tab);
    });

    requestAnimationFrame(() => {
      updateChatTabFade();
      const activeTab = chatTabs.querySelector('.chat-tab.is-active');
      if (activeTab) activeTab.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    });
  }

  function updateChatTabFade(){
    const maxScrollLeft = Math.max(0, chatTabs.scrollWidth - chatTabs.clientWidth);
    chatTabsShell.classList.toggle('has-left-fade', chatTabs.scrollLeft > 2);
    chatTabsShell.classList.toggle('has-right-fade', chatTabs.scrollLeft < maxScrollLeft - 2);
    chatTabsLeftButton.disabled = chatTabs.scrollLeft <= 2;
    chatTabsRightButton.disabled = chatTabs.scrollLeft >= maxScrollLeft - 2;
  }

  function scrollChatTabs(direction){
    const travel = Math.max(140, Math.floor(chatTabs.clientWidth * 0.65));
    chatTabs.scrollBy({ left: direction * travel, behavior: 'smooth' });
  }

  function bindAnimatedInput(input, shell = null){
    const host = shell || input;
    host.classList.add('typing-animated');

    function syncState(){
      const isTyping = input.value.trim().length > 0;
      input.classList.toggle('is-typing', isTyping);
      host.classList.toggle('is-typing', isTyping);
    }

    input.addEventListener('input', syncState);
    input.addEventListener('focus', syncState);
    input.addEventListener('blur', syncState);
    syncState();
  }

  function formatMessageTime(timestamp){
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit'
    }).format(timestamp);
  }

  function renderActiveChat(revealMessageId = null){
    renderChatTabs();
    const activeChat = getActiveChat();

    if (!activeChat) {
      chatAvatarEl.textContent = 'C';
      chatAvatarEl.style.background = 'var(--accent)';
      chatWithEl.textContent = 'Chat';
      chatContextEl.textContent = 'Open multiple chats from the friends drawer.';
      chatMessages.innerHTML = '<div class="chat-empty">No chat selected.</div>';
      chatInput.value = '';
      chatInput.disabled = true;
      chatSendButton.disabled = true;
      chatPartyInviteButton.disabled = true;
      chatPartyInviteButton.querySelector('span').textContent = 'Invite to party';
      return;
    }

    chatAvatarEl.style.background = activeChat.friend.color;
    chatAvatarEl.textContent = friendInitials(activeChat.friend.name);
    chatWithEl.textContent = activeChat.friend.name;
    chatContextEl.textContent = activeChat.friend.status === 'playing'
      ? `${activeChat.friend.game} • ${activeChat.friend.duration}`
      : activeChat.friend.status === 'online'
        ? 'Available now'
        : 'Offline right now';

    chatMessages.innerHTML = '';
    if (activeChat.messages.length === 0) {
      chatMessages.innerHTML = `<div class="chat-empty">Start the conversation with ${activeChat.friend.name}.</div>`;
    } else {
      activeChat.messages.forEach((message) => {
        const item = document.createElement('div');
        const isSelf = message.author === 'You';
        item.className = `chat-message-row ${isSelf ? 'is-self' : 'is-friend'}`;

        const bubble = document.createElement('div');
        bubble.className = 'chat-message-bubble';
        if (revealMessageId && message.id === revealMessageId) {
          bubble.classList.add('is-incoming-target');
          bubble.classList.add('is-new');
        }
        if (message.id) {
          bubble.dataset.messageId = message.id;
        }
        bubble.innerHTML = `<span class="chat-message-author">${message.author}</span><span class="chat-message-text">${message.text}</span><div class="chat-message-meta"><span class="chat-message-time">${message.time}</span></div>`;

        if (isSelf) {
          item.appendChild(bubble);
        } else {
          const avatar = document.createElement('div');
          avatar.className = 'chat-message-avatar';
          avatar.style.background = activeChat.friend.color;
          avatar.textContent = friendInitials(activeChat.friend.name);
          item.appendChild(avatar);
          item.appendChild(bubble);
        }

        chatMessages.appendChild(item);
      });
    }

    chatInput.disabled = false;
    chatSendButton.disabled = false;
    syncChatPartyInviteButton();

    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function sendActiveChatMessage(){
    const activeChat = getActiveChat();
    const value = chatInput.value.trim();
    if (!activeChat || !value) return;

    const messageId = `message-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    const sourceRect = chatInputShell.getBoundingClientRect();
    activeChat.messages.push({ id: messageId, author: 'You', text: value, time: formatMessageTime(new Date()) });
    chatInput.value = '';
    renderActiveChat(messageId);
    animateSentBubble(messageId, value, sourceRect);
  }

  function animateSentBubble(messageId, text, sourceRect){
    const targetBubble = chatMessages.querySelector(`[data-message-id="${messageId}"]`);
    if (!targetBubble) return;

    const targetRect = targetBubble.getBoundingClientRect();
    const targetStyles = window.getComputedStyle(targetBubble);
    const ghost = document.createElement('div');
    ghost.className = 'chat-send-ghost';
    const ghostContent = targetBubble.cloneNode(true);
    ghostContent.classList.remove('is-incoming-target', 'is-new', 'is-revealed');
    ghostContent.classList.add('chat-send-ghost-content');
    ghost.appendChild(ghostContent);
    ghost.style.left = `${sourceRect.left}px`;
    ghost.style.top = `${sourceRect.top}px`;
    ghost.style.width = `${sourceRect.width}px`;
    ghost.style.height = `${sourceRect.height}px`;
    ghost.style.borderRadius = '16px';
    ghost.style.background = targetStyles.background;
    ghost.style.boxShadow = targetStyles.boxShadow;
    ghost.style.opacity = '0.96';
    document.body.appendChild(ghost);

    const author = ghostContent.querySelector('.chat-message-author');
    const targetAuthor = targetBubble.querySelector('.chat-message-author');
    const ghostText = ghostContent.querySelector('.chat-message-text');
    const targetText = targetBubble.querySelector('.chat-message-text');
    const contentWidth = Math.max(0, targetRect.width - 32);

    ghostContent.style.width = `${targetRect.width}px`;
    ghostContent.style.minHeight = `${targetRect.height}px`;
    ghostContent.style.margin = '0';
    ghostContent.style.boxShadow = 'none';
    ghostContent.style.animation = 'none';

    if (author) author.style.opacity = '0';
    if (ghostText) {
      ghostText.style.width = `${contentWidth}px`;
      ghostText.style.maxWidth = `${contentWidth}px`;
      ghostText.style.flexShrink = '0';
      ghostText.style.fontSize = targetText ? window.getComputedStyle(targetText).fontSize : '';
      ghostText.style.lineHeight = targetText ? window.getComputedStyle(targetText).lineHeight : '';
    }
    if (author && targetAuthor) {
      author.style.width = `${contentWidth}px`;
      author.style.fontSize = window.getComputedStyle(targetAuthor).fontSize;
      author.style.lineHeight = window.getComputedStyle(targetAuthor).lineHeight;
    }
    ghost.style.fontSize = targetStyles.fontSize;
    ghost.style.lineHeight = targetStyles.lineHeight;

    requestAnimationFrame(() => {
      ghost.style.transition = 'left 1.1s cubic-bezier(.16,.84,.2,1), top 1.1s cubic-bezier(.16,.84,.2,1), width 1.1s cubic-bezier(.16,.84,.2,1), height 1.1s cubic-bezier(.16,.84,.2,1), border-radius 1.1s cubic-bezier(.16,.84,.2,1), opacity 1.1s ease';
      ghost.style.left = `${targetRect.left}px`;
      ghost.style.top = `${targetRect.top}px`;
      ghost.style.width = `${targetRect.width}px`;
      ghost.style.height = `${targetRect.height}px`;
      ghost.style.borderRadius = '24px';
      ghost.style.paddingTop = '12px';
      ghost.style.paddingBottom = '12px';
      ghost.style.paddingLeft = '16px';
      ghost.style.paddingRight = '16px';
      ghost.style.opacity = '1';
    });

    window.setTimeout(() => {
      targetBubble.classList.add('is-revealed');
      targetBubble.classList.remove('is-incoming-target');
      const revealedAuthor = targetBubble.querySelector('.chat-message-author');
      if (revealedAuthor) revealedAuthor.style.opacity = '';
      ghost.remove();
    }, 1120);
  }

  function closeChatTab(chatId){
    const index = chatSessions.findIndex((session) => session.id === chatId);
    if (index === -1) return;

    chatSessions.splice(index, 1);
    if (activeChatId === chatId) {
      const fallbackSession = chatSessions[index] || chatSessions[index - 1] || null;
      activeChatId = fallbackSession ? fallbackSession.id : null;
    }

    if (chatSessions.length === 0) {
      closeChat();
      renderActiveChat();
      return;
    }

    renderActiveChat();
  }

  function clampChatToViewport(width, height, left, top){
    const maxWidth = Math.max(chatMinWidth, window.innerWidth - 20);
    const maxHeight = Math.max(chatMinHeight, window.innerHeight - 20);
    const nextWidth = Math.min(Math.max(width, chatMinWidth), maxWidth);
    const nextHeight = Math.min(Math.max(height, chatMinHeight), maxHeight);
    const maxLeft = Math.max(10, window.innerWidth - nextWidth - 10);
    const maxTop = Math.max(10, window.innerHeight - nextHeight - 10);

    return {
      width: nextWidth,
      height: nextHeight,
      left: Math.min(Math.max(left, 10), maxLeft),
      top: Math.min(Math.max(top, 10), maxTop)
    };
  }

  function applyChatBounds(width, height, left, top){
    const bounds = clampChatToViewport(width, height, left, top);
    chat.style.width = `${bounds.width}px`;
    chat.style.height = `${bounds.height}px`;
    chat.style.left = `${bounds.left}px`;
    chat.style.top = `${bounds.top}px`;
  }

  function moveChatAwayFromDrawers(){
    if (!chat.classList.contains('open')) return;

    const chatRect = chat.getBoundingClientRect();
    const panelRects = [];

    if (drawer.classList.contains('open')) {
      panelRects.push(drawer.getBoundingClientRect());
    }

    if (party.classList.contains('open')) {
      panelRects.push(party.getBoundingClientRect());
    }

    if (panelRects.length === 0) {
      const left = Math.max(10, (window.innerWidth - chatRect.width) / 2);
      const top = Math.max(10, (window.innerHeight - chatRect.height) / 2);
      applyChatBounds(chatRect.width, chatRect.height, left, top);
      return;
    }

    const blockedLeftEdge = Math.min(...panelRects.map((rect) => rect.left)) - 16;
    const maxWidth = Math.max(chatMinWidth, blockedLeftEdge - 10);
    const width = Math.min(chatRect.width, maxWidth);
    const targetLeft = Math.max(10, blockedLeftEdge - width);

    applyChatBounds(width, chatRect.height, targetLeft, chatRect.top);
  }

  function centerChatWindow(){
    const width = Math.min(560, window.innerWidth - 40);
    const height = Math.min(500, window.innerHeight - 72);
    const left = (window.innerWidth - width) / 2;
    const top = (window.innerHeight - height) / 2;
    applyChatBounds(width, height, left, top);
  }

  function initializeChatBounds(){
    if (chat.dataset.boundsInitialized === 'true') return;
    centerChatWindow();
    chat.dataset.boundsInitialized = 'true';
  }

  function openChat(friend){
    const existingSession = chatSessions.find((session) => session.friend.name === friend.name);
    if (existingSession) {
      activeChatId = existingSession.id;
    } else {
      const session = {
        id: `chat-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
        friend,
        messages: []
      };
      chatSessions.push(session);
      activeChatId = session.id;
    }
    // close drawer
    close();
    // open chat
    initializeChatBounds();
    renderActiveChat();
    chat.classList.add('open');
    scheduleChatReflow();
    // ensure party drawer stays visible if opened
  }

  function closeChat(){
    chat.classList.remove('open');
  }

  // reopen drawer from chat
  chat.querySelector('.chat-open-drawer').addEventListener('click', () => {
    open();
  });
  // close chat button
  chat.querySelector('.social-close').addEventListener('click', () => closeChat());

  // send message (simulated)
  chatSendButton.addEventListener('click', sendActiveChatMessage);
  chatTabsLeftButton.addEventListener('click', () => scrollChatTabs(-1));
  chatTabsRightButton.addEventListener('click', () => scrollChatTabs(1));

  chatInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();
    sendActiveChatMessage();
  });

  chatPartyInviteButton.addEventListener('click', () => {
    const activeChat = getActiveChat();
    if (!activeChat || activeChat.friend.status === 'offline' || isFriendAlreadyInParty(activeChat.friend)) return;
    pendingInvites.add(activeChat.friend.name);
    openPartyDrawer();
    addToPartyPending(activeChat.friend);
    renderActiveChat();
    render();
  });

  chat.querySelectorAll('.chat-resize-handle').forEach((handle) => {
    handle.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      const corner = handle.getAttribute('data-corner');
      const startRect = chat.getBoundingClientRect();
      const startX = event.clientX;
      const startY = event.clientY;

      function onPointerMove(moveEvent){
        const deltaX = moveEvent.clientX - startX;
        const deltaY = moveEvent.clientY - startY;
        let width = startRect.width;
        let height = startRect.height;
        let left = startRect.left;
        let top = startRect.top;

        if (corner === 'top-left') {
          width = startRect.width - deltaX;
          height = startRect.height - deltaY;
          left = startRect.left + deltaX;
          top = startRect.top + deltaY;
        } else if (corner === 'top-right') {
          width = startRect.width + deltaX;
          height = startRect.height - deltaY;
          top = startRect.top + deltaY;
        } else if (corner === 'bottom-left') {
          width = startRect.width - deltaX;
          height = startRect.height + deltaY;
          left = startRect.left + deltaX;
        } else {
          width = startRect.width + deltaX;
          height = startRect.height + deltaY;
        }

        applyChatBounds(width, height, left, top);
      }

      function onPointerUp(){
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      }

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    });
  });

  chatDragHandle.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const startRect = chat.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;

    function onPointerMove(moveEvent){
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;
      applyChatBounds(startRect.width, startRect.height, startRect.left + deltaX, startRect.top + deltaY);
    }

    function onPointerUp(){
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  });

  window.addEventListener('resize', () => {
    if (chat.dataset.boundsInitialized !== 'true') return;
    const rect = chat.getBoundingClientRect();
    applyChatBounds(rect.width, rect.height, rect.left, rect.top);
    scheduleChatReflow();
    updateChatTabFade();
  });

  drawer.addEventListener('transitionend', scheduleChatReflow);
  party.addEventListener('transitionend', scheduleChatReflow);

  chatTabs.addEventListener('scroll', updateChatTabFade, { passive: true });
  bindAnimatedInput(friendInput, drawer.querySelector('.search-shell'));
  bindAnimatedInput(chatInput, chatInputShell);

  renderActiveChat();
})();
