// Tray previews: turning strips for objects, still pictures for looks and views.
// They load after the village stands.
// The bundle runs from dist/, so the art is one folder up.
const ART = new URL('../assets/tray/', import.meta.url);
const waiting: [HTMLElement, string][] = [];

function art(name: string, cls: string) {
  const el = Object.assign(document.createElement('span'), { className: cls });
  waiting.push([el, new URL(`${name}.webp`, ART).href]);
  return el;
}
export const strip = (id: string) => art(id, 'tray-strip');
export const picture = (name: string) => art(name, 'tray-picture');
// Sets every picture once; the browser then fetches what a tray shows.
export function loadArt() { for (const [el, url] of waiting.splice(0)) el.style.backgroundImage = `url("${url}")`; }
