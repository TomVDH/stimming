// Fruit: the fruit previews for the shared Bar v3 tray (shared/signal-tray.js).
// Each preview is a webp flipbook of the fruit turning; it plays under the pointer or in focus.

/**
 * A flipbook preview for one fruit.
 * @param {string} id
 */
export function fruitPreview(id) {
  if (!document.querySelector('link[data-fruit-tray]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = new URL('tray.css', import.meta.url).href;
    style.dataset.fruitTray = '';
    document.head.append(style);
  }
  const portrait = document.createElement('span');
  portrait.className = 'fruit-portrait';
  portrait.style.backgroundImage = `url(${new URL(`previews/${id}.webp`, import.meta.url).href})`;
  portrait.setAttribute('aria-hidden', 'true');
  return portrait;
}
