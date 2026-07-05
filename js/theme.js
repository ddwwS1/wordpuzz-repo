(() => {
  const toggle = document.getElementById('theme-toggle');
  const icon = document.getElementById('theme-icon');
  if(!toggle || !icon) return;

  const sun = '<g stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="14" r="5" fill="currentColor"/><line x1="14" y1="1" x2="14" y2="5"/><line x1="14" y1="23" x2="14" y2="27"/><line x1="1" y1="14" x2="5" y2="14"/><line x1="23" y1="14" x2="27" y2="14"/><line x1="4" y1="4" x2="7" y2="7"/><line x1="21" y1="21" x2="24" y2="24"/><line x1="21" y1="7" x2="24" y2="4"/><line x1="4" y1="24" x2="7" y2="21"/></g>';
  const moon = '<path d="M19 14.5a7.5 7.5 0 1 1-8.5-7.3 6 6 0 0 0 8.5 7.3z" fill="currentColor"/>';

  function setIcon(theme){
    icon.setAttribute('viewBox','0 0 28 28');
    icon.innerHTML = theme === 'dark' ? moon : sun;
  }

  function setTheme(theme){
    if(theme === 'dark'){
      document.documentElement.setAttribute('data-theme','dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    setIcon(theme);
    localStorage.setItem('theme', theme);
    toggle.setAttribute('aria-pressed', theme === 'dark');
  }

  const stored = localStorage.getItem('theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initial = stored || (prefersDark ? 'dark' : 'light');
  setTheme(initial);

  toggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    setTheme(current === 'dark' ? 'light' : 'dark');
  });
})();
