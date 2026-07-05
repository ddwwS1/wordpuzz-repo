(() => {
  const splash = document.getElementById('splash-screen');
  if (!splash) return;

  let isClosed = false;

  const closeSplash = () => {
    if (isClosed) return;
    isClosed = true;
    document.body.classList.add('splash-hide');
    window.setTimeout(() => {
      splash.remove();
      document.body.classList.remove('splash-visible', 'splash-hide');
    }, 520);
  };

  // Trigger visible state after the first paint for a smooth reveal.
  window.requestAnimationFrame(() => {
    document.body.classList.remove('splash-hide');
    document.body.classList.add('splash-visible');
  });

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const splashDuration = reducedMotion ? 320 : 1900;

  window.setTimeout(closeSplash, splashDuration);
  window.setTimeout(closeSplash, 4200);
  splash.addEventListener('click', closeSplash, { once: true });
})();
