// Tray previews: turning strips for objects, still pictures for looks and views.
// Havoc's tools/previews.mjs bakes the files.
// They load after the village stands.
// The path starts at the bundle, dist/main.js.
const ART = new URL('../assets/tray/', import.meta.url);
const waiting = [];

function art(name, cls) {
  const el = Object.assign(document.createElement('span'), { className: cls });
  waiting.push([el, new URL(`${name}.webp`, ART).href]);
  return el;
}
export const strip = (id) => art(id, 'tray-strip');
export const picture = (name) => art(name, 'tray-picture');
// Sets every picture once; the browser then fetches what a tray shows.
export function loadArt() { for (const [el, url] of waiting.splice(0)) el.style.backgroundImage = `url("${url}")`; }
