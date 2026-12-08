// The orbit mark for a far world: its own star and its one known orbit.
// The star's disc stands at true scale against the orbit.
import type { FigureMark } from '../../../shared/catalog/types.js';
import { R_SUN_AU, hue, type Star } from '../world/stars.ts';

const S = 96, RO = 36;
const NS = 'http://www.w3.org/2000/svg';

// A linear channel as an sRGB byte.
const byte = (c: number) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
// The star's colour for CSS.
export const starCss = (s: Star) => `rgb(${hue(s.tK).map(byte).join(' ')})`;

// The star's radius in the mark, in px, with the orbit at RO.
export const starPx = (s: Star, au: number) => RO * s.rSun * R_SUN_AU / au;

// au: the world's distance from its star; colour: the world's.
export function farOrbit(star: Star, au: number, colour: string): FigureMark {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', String(S)); svg.setAttribute('height', String(S));
  svg.setAttribute('viewBox', `0 0 ${S} ${S}`);
  const add = (tag: string, attrs: Record<string, string | number>) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    svg.append(e);
  };
  const c = S / 2;
  add('circle', { cx: c, cy: c, r: RO, class: 'pl-orb-case' });
  add('circle', { cx: c, cy: c, r: RO, class: 'pl-orb-lit' });
  // The card's CSS sets no fill here, so the style carries it.
  add('circle', { cx: c, cy: c, r: Math.max(2, starPx(star, au)), style: `fill: ${starCss(star)}; stroke: oklch(0 0 0 / 0.5); stroke-width: 1` });
  // The world stands on its orbit, up and to the right.
  const a = -Math.PI / 5;
  add('circle', { cx: c + RO * Math.cos(a), cy: c + RO * Math.sin(a), r: 3.2, class: 'pl-orb-me', fill: colour });
  return { node: svg, label: `${+au.toPrecision(3)} AU` };
}
