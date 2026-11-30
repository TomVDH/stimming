// Beer pour: the beer previews for the shared Bar v3 tray (shared/signal-tray.js).
// Each preview is a webp flipbook of the full glass turning; it plays under the pointer or in focus.
// A bake tool made the frames from the toy itself; it went with the Classic page.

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
  glass.style.backgroundImage = `url(${new URL(`previews/${id}.webp`, import.meta.url).href})`;
  glass.setAttribute('aria-hidden', 'true');
  return glass;
}
