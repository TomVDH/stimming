// Beer pour: the beer previews for the shared Bar v3 tray (shared/signal-tray.js).
// Each preview is a webp flipbook of the full glass turning; it plays under the pointer or in focus.
// A bake tool made the frames from the toy itself; it went with the Classic page.

/**
 * Fetches a picture once the page has loaded and is idle, so the tray shows it at once (Tom, 2026-11-30).
 * A visitor who asks the browser to save data keeps the lazy fetch.
 * @param {string} url
 */
function preload(url) {
  if (/** @type {any} */ (navigator).connection?.saveData) return;
  const fetchIt = () => { const img = new Image(); img.src = url; };
  const whenIdle = () => ('requestIdleCallback' in window ? requestIdleCallback(fetchIt, { timeout: 4000 }) : setTimeout(fetchIt, 800));
  if (document.readyState === 'complete') whenIdle();
  else addEventListener('load', whenIdle, { once: true });
}

/**
 * A flipbook preview for one beer.
 * @param {string} id
 */
export function beerPreview(id) {
  if (!document.querySelector('link[data-beer-tray]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = new URL('tray.css', import.meta.url).href;
    style.dataset.beerTray = '';
    document.head.append(style);
  }
  const glass = document.createElement('span');
  glass.className = 'beer-preview';
  const picture = new URL(`previews/${id}.webp`, import.meta.url).href;
  glass.style.backgroundImage = `url(${picture})`;
  preload(picture);
  glass.setAttribute('aria-hidden', 'true');
  return glass;
}
