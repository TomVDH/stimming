// The header and footer for pages that are not toys: Attributions now, About later (Tom, 2026-11-30).
// A page loads this module and names itself: <html data-page="Attributions">.
// The footer is the menu dial's own footer, with a straight glow in place of its cloud.
// It imports only the site's own files, so a page with a strict script policy can run it.
import { markLetters } from './mark.js';
import { motionToggle } from './motion.js';

const root = document.documentElement;
const here = root.dataset.page || document.title.split('·')[0].trim();
const home = new URL('../', import.meta.url).href;
const css = (/** @type {string} */ file) => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL(file, import.meta.url).href;
  document.head.append(link);
};
css('menu/dial.css');
css('pagechrome.css');

/* ---------- header ---------- */
// The wordmark on the gutter, a link home; the page's name held at the right (Tom, 2026-11-30).
const head = document.createElement('header');
head.className = 'pc-head';
const brand = document.createElement('a');
brand.className = 'brand pc-brand';
brand.href = home;
brand.setAttribute('aria-label', 'Stimmings: the main menu');
brand.innerHTML = `<span class="mark" aria-hidden="true">${markLetters()}</span>`;
const name = document.createElement('span');
name.className = 'pc-here';
name.textContent = here;
head.append(brand, name);
document.body.prepend(head);

/* ---------- footer ---------- */
// The menu dial's own footer, its markup and its styles (shared/menu/dial.css), so the two stay one.
// The chip stands over the copyleft and Attributions line; Motion sits at the right.
const onnoName = [...'onnøzelaer'].map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join('');
const foot = document.createElement('footer');
foot.className = 'sm-foot pc-foot';
foot.innerHTML = `
  <div class="sm-foot-left">
    <span class="sm-sig" tabindex="0" aria-label="yet another onnøzelaer concoction">
      <span class="sm-sig-mark"></span>
      <span class="sm-sig-label" aria-hidden="true">
        <span class="sm-sig-pre">yet another...</span>
        <span class="sm-sig-main">${onnoName}</span>
        <span class="sm-sig-post">concoction.</span>
      </span>
    </span>
    <div class="bar sm-foot-meta">
      <span class="sm-ai-note" aria-label="Copyleft 2026, GPL-3.0"><svg class="sm-cl" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.3"/><path d="M6.4 5.7a3.1 3.1 0 1 1 0 4.6"/></svg>2026 · GPL-3.0</span>
      <span class="sl">/</span>
      <a class="w sm-attr" href="${new URL('credits/', home).href}">Attributions</a>
    </div>
  </div>
  <div class="bar sm-foot-meta sm-foot-motion"><button class="w sm-attr" type="button" data-motion>Reduced motion</button></div>`;
document.body.append(foot);
motionToggle(/** @type {HTMLButtonElement} */ (foot.querySelector('[data-motion]')));
// The maker's mark comes from the menu page itself, as on the dial.
fetch(home).then(r => r.text()).then(html => {
  const mark = new DOMParser().parseFromString(html, 'text/html').querySelector('.credit .onno');
  if (mark) foot.querySelector('.sm-sig-mark')?.append(document.importNode(mark, true));
}).catch(() => {});
