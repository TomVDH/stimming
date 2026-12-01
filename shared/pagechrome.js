// The header and footer for pages that are not toys: Attributions now, About later (Tom, 2026-11-30).
// A page loads this module and names itself: <html data-page="Attributions">.
// The footer is the menu dial's own footer, with a straight glow in place of its cloud.
// It imports only the site's own files, so a page with a strict script policy can run it.
import { markLetters } from './mark.js';
import { pageFoot } from './pagefoot.js';

const root = document.documentElement;
const here = root.dataset.page || document.title.split('·')[0].trim();
const home = new URL('../', import.meta.url).href;
const css = (/** @type {string} */ file) => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL(file, import.meta.url).href;
  document.head.append(link);
};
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
// The dial's own footer, shared with the toy pages' annex (shared/pagefoot.js).
document.body.append(pageFoot({ home }));
