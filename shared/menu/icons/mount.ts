import type { Point, IconInstance, IconLoop } from '../types.js';
interface MountedDefinition { attrs?: Record<string, string>; markup: string; draw(svg: SVGSVGElement): IconInstance; }
// One live menu icon on any page.
// const icon = await mountIcon(svg, 'pool') draws the icon into that svg.
// It returns enter(p), move(p), leave(), play(), rest() and local(event).
// p is a point in viewBox units: pass icon.local(event), or null from the keyboard.
// The page wires its own pointer events; mountIcon wires none.
import { DEFS } from './defs.js';

const GSAP = 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/';
const load = (src: string) => new Promise<Event>((ok, no) => {
  const s = document.createElement('script');
  s.src = src;
  s.onload = ok;
  s.onerror = no;
  document.head.append(s);
});
let ready: Promise<void> | null = null;
// The icons use the cdnjs UMD build of GSAP on window, as the menu does.
const gsapReady = () => (ready ??= (async () => {
  if (!window.gsap) await load(`${GSAP}gsap.min.js`);
  if (!window.MorphSVGPlugin) await load(`${GSAP}MorphSVGPlugin.min.js`);
  window.gsap.registerPlugin(window.MorphSVGPlugin);
})());

// The shared defs go into the page once.
const defsReady = () => {
  if (document.querySelector('svg.defs, svg.icon-defs')) return;
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('class', 'icon-defs');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  s.style.cssText = 'position: absolute; width: 0; height: 0; overflow: hidden;';
  s.innerHTML = DEFS;
  document.body.prepend(s);
};

// The icon is framed to its drawing: the long side fills 110 of 128.
const fit = (svg: SVGSVGElement) => {
  const box = svg.dataset.box?.split(' ').map(Number);
  const b = box ? { x: box[0], y: box[1], width: box[2], height: box[3] } : svg.getBBox();
  const side = Math.max(b.width, b.height);
  if (!side || b.x < -2 || b.y < -2 || b.x + b.width > 130 || b.y + b.height > 130) return;
  const size = (side * 128) / 110, cx = b.x + b.width / 2, cy = b.y + b.height / 2;
  svg.setAttribute('viewBox', `${(cx - size / 2).toFixed(2)} ${(cy - size / 2).toFixed(2)} ${size.toFixed(2)} ${size.toFixed(2)}`);
  svg.style.overflow = 'visible';
};

/**
 * Draws one toy's live menu icon into svg.
 * The svg's parent is the icon's host; give the svg a parent of its own.
 * @param {SVGSVGElement} svg
 * @param {string} id the toy id, as in toys.json
 */
export async function mountIcon(svg: SVGSVGElement, id: string) {
  if (!/^[a-z0-9]+$/.test(id) || ['kit', 'all', 'defs', 'mount'].includes(id)) throw new Error(`no menu icon ${id}`);
  await gsapReady();
  defsReady();
  const m: MountedDefinition = await import(`./${id}.js`);
  for (const [k, v] of Object.entries(m.attrs ?? { viewBox: '0 0 128 128' })) svg.setAttribute(k, v);
  svg.innerHTML = m.markup;
  const t = m.draw(svg);
  fit(svg);
  // Icons with only a play loop run it on enter and rest on leave.
  let tl: IconLoop | null | undefined = null;
  const enter = t.enter ? (p: Point | null) => t.enter?.(p) : () => { if (!tl) tl = t.play?.(); };
  const move = t.move ? (p: Point | null) => t.move?.(p) : () => {};
  const leave = t.leave ? () => t.leave?.() : () => { tl?.kill(); tl = null; t.rest?.(); };
  const local = (e: Pick<MouseEvent, 'clientX' | 'clientY'>): Point => {
    const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
    return [v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height];
  };
  return {
    enter, move, leave, local,
    play: t.play ? () => t.play?.() : () => { enter(null); return { kill() {} }; },
    rest: t.rest ? () => t.rest?.() : leave,
  };
}
