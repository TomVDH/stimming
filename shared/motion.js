// The site's reduced motion setting.
// The system's setting always counts. This adds a visitor's own choice, kept in storage.
// A page reads motion in three ways: matchMedia, CSS media queries and the shell's reduced().
// With the choice on, this module makes all three say "reduce". With it off, it changes nothing.
const KEY = 'stimming.motion';
const QUERY = /prefers-reduced-motion:\s*reduce/;
const real = window.matchMedia.bind(window);

/** True when the visitor chose reduced motion on this site. */
export const motionChosen = () => { try { return localStorage.getItem(KEY) === 'reduce'; } catch { return false; } };
/** True when the system asks for reduced motion. */
export const motionSystem = () => real('(prefers-reduced-motion: reduce)').matches;

if (motionChosen() && !motionSystem()) {
  // Scripts that ask the browser hear "reduce".
  window.matchMedia = q => {
    const m = real(q);
    if (!QUERY.test(q)) return m;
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
}

/**
 * Stores the choice and loads the page again, so every part reads it from the start.
 * @param {boolean} reduce
 */
export function setMotion(reduce) {
  try { if (reduce) localStorage.setItem(KEY, 'reduce'); else localStorage.removeItem(KEY); } catch { return; }
  location.reload();
}

/**
 * Makes a button the site's reduced motion toggle.
 * The system's setting wins: the button then shows On and cannot be changed.
 * @param {HTMLButtonElement} btn
 */
export function motionToggle(btn) {
  const sys = motionSystem(), on = sys || motionChosen();
  btn.setAttribute('aria-pressed', String(on));
  btn.textContent = `Reduced motion: ${on ? 'on' : 'off'}`;
  if (sys) { btn.disabled = true; btn.title = 'Your system asks for reduced motion.'; return; }
  btn.addEventListener('click', () => setMotion(!on));
}
