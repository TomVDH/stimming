// Fruit: the fruit previews for the shared Bar v3 tray (shared/signal-tray.js).
// Each preview is a webp flipbook of the fruit turning; it plays under the pointer or in focus.

/**
 * Fetches a picture once the page has loaded and is idle, so the tray shows it at once (Tom, 2026-11-30).
 * A visitor who asks the browser to save data keeps the lazy fetch.
 * @param {string} url
 */
function preload(url: string): void {
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const fetchIt = () => { const img = new Image(); img.src = url; };
  const whenIdle = () => ('requestIdleCallback' in window ? requestIdleCallback(fetchIt, { timeout: 4000 }) : setTimeout(fetchIt, 800));
  if (document.readyState === 'complete') whenIdle();
  else addEventListener('load', whenIdle, { once: true });
}

/**
 * A flipbook preview for one fruit.
 * @param {string} id
 */
export function fruitPreview(id: string): HTMLSpanElement {
  if (!document.querySelector('link[data-fruit-tray]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = new URL('../tray.css', import.meta.url).href;
    style.dataset.fruitTray = '';
    document.head.append(style);
  }
  const portrait = document.createElement('span');
  portrait.className = 'fruit-portrait';
  const picture = new URL(`../previews/${id}.webp`, import.meta.url).href;
  portrait.style.backgroundImage = `url(${picture})`;
  preload(picture);
  portrait.setAttribute('aria-hidden', 'true');
  return portrait;
}
