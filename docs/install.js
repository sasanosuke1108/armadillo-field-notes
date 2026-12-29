'use strict';
(() => {
  const dialog = document.getElementById('install-guide');
  const install = document.getElementById('install-now');
  const standalone = window.matchMedia('(display-mode: standalone)');
  let pending = null;
  function sync() {
    document.documentElement.classList.toggle('installed', standalone.matches || navigator.standalone === true);
    install.hidden = !pending;
  }
  sync();
  standalone.addEventListener?.('change', sync);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    pending = event;
    sync();
  });
  window.addEventListener('appinstalled', () => {
    pending = null;
    document.documentElement.classList.add('installed');
    install.hidden = true;
    if (dialog.open) dialog.close();
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-show-install]')) return;
    const apple = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    document.getElementById('install-apple').open = apple;
    document.getElementById('install-android').open = /Android/i.test(navigator.userAgent);
    dialog.showModal();
  });
  install.addEventListener('click', async () => {
    if (!pending) return;
    const prompt = pending;
    pending = null;
    sync();
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === 'accepted' && dialog.open) dialog.close();
    } catch {
      // The browser's menu instructions remain visible when the native prompt is unavailable.
    }
  });
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', {scope:'./'}).catch(() => {});
  }
})();
