// The visitor's reduced motion choice, applied before any script reads motion.
// This file has no import or export, so it runs both as a plain script and as a module.
// The menu page loads it as a plain script, ahead of its own inline script.
// Toy pages get it through shared/motion.js, the first import of the shell.
(() => {
  const w = /** @type {any} */ (window);
  if (w.__stimMotionReal) return;
  const real = window.matchMedia.bind(window);
  // shared/motion.js asks the system through this, past the override.
  w.__stimMotionReal = real;
  let chosen = false;
  try { chosen = localStorage.getItem('stimming.motion') === 'reduce'; } catch { /* storage is optional */ }
  if (!chosen || real('(prefers-reduced-motion: reduce)').matches) return;
  // Scripts that ask the browser hear "reduce".
  window.matchMedia = q => {
    const m = real(q);
    if (!/prefers-reduced-motion:\s*reduce/.test(q)) return m;
    return new Proxy(m, {
      get(t, k) {
        if (k === 'matches') return true;
        const v = Reflect.get(t, k);
        return typeof v === 'function' ? v.bind(t) : v;
      },
    });
  };
  // CSS cannot be told, so every animation and transition ends at once.
  document.documentElement.classList.add('stim-rm');
  const css = document.createElement('style');
  css.textContent = '.stim-rm *, .stim-rm *::before, .stim-rm *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }';
  document.head.append(css);
})();
