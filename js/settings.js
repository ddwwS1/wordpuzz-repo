(() => {
  const settingsKey = 'wordpuzz_settings_state';

  const form = document.getElementById('settings-form');
  const soundEl = document.getElementById('setting-sound');
  const notificationsEl = document.getElementById('setting-notifications');
  const compactChatEl = document.getElementById('setting-compact-chat');
  const statusEl = document.getElementById('settings-status');

  if (!form || !soundEl || !notificationsEl || !compactChatEl || !statusEl) return;

  function readSettings() {
    try {
      const parsed = JSON.parse(localStorage.getItem(settingsKey) || '{}');
      return {
        sound: Boolean(parsed.sound),
        notifications: Boolean(parsed.notifications),
        compactChat: Boolean(parsed.compactChat)
      };
    } catch {
      return { sound: true, notifications: true, compactChat: false };
    }
  }

  function saveSettings(nextState) {
    localStorage.setItem(settingsKey, JSON.stringify(nextState));
  }

  function setStatus(message) {
    statusEl.textContent = message;
    statusEl.classList.add('has-update');
    window.setTimeout(() => {
      statusEl.classList.remove('has-update');
    }, 1200);
  }

  function render() {
    const settings = readSettings();
    soundEl.checked = settings.sound;
    notificationsEl.checked = settings.notifications;
    compactChatEl.checked = settings.compactChat;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    saveSettings({
      sound: soundEl.checked,
      notifications: notificationsEl.checked,
      compactChat: compactChatEl.checked
    });
    setStatus('Settings saved.');
  });

  render();
})();
