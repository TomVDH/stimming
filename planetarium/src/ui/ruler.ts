// The orbit chart under the card's Distance row.
import type { FigureMark } from '../../../shared/catalog/types.js';
import { PLANET_AU } from './orbit.ts';

const W = 220, H = 52, TILT = 0.22;
const NS = 'http://www.w3.org/2000/svg';

type Tick = { at: number; lit?: boolean; ghost?: boolean };

// A tilted orrery (Tom, 2026-12-08: 'for distance we use the tilted orrery'): the orbits as ellipses on a log scale,
// the centre body in the middle, this one's orbit and world in its colour. at values share one unit; lo and hi bound the scale.
function draw(ticks: Tick[], lo: number, hi: number, colour: string, centre: string, label: string): FigureMark {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', String(W)); svg.setAttribute('height', String(H));
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('class', 'pl-ruler');
  const add = (tag: string, attrs: Record<string, string | number>) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    svg.append(e);
  };
  // A dark world (TrES-2b) lifts toward white so its orbit and dot read on the card.
  colour = `color-mix(in oklch, ${colour}, white 30%)`;
  const cx = W / 2, cy = H / 2;
  const r = (v: number) => 10 + (W / 2 - 12) * Math.log(v / lo) / Math.log(hi / lo);
  add('circle', { cx, cy, r: 3.4, style: `fill: ${centre}` });
  for (const t of ticks) {
    const rx = r(t.at);
    add('ellipse', { cx, cy, rx, ry: rx * TILT, class: t.lit ? 'pl-ruler-lit' : t.ghost ? 'pl-ruler-ghost' : 'pl-ruler-tick', style: t.lit ? `stroke: ${colour}` : '' });
  }
  const lit = ticks.find(t => t.lit);
  if (lit) { const rx = r(lit.at); add('circle', { cx: cx + rx * 0.7, cy: cy + rx * TILT * 0.71, r: 3.6, style: `fill: ${colour}; stroke: oklch(0 0 0 / 0.6); stroke-width: 1` }); }
  return { node: svg, label };
}

// A planet among the planets, the Sun at the left.
export function worldRuler(au: number, colour: string): FigureMark {
  const lit = PLANET_AU.reduce((b, a, i) => Math.abs(a - au) < Math.abs(PLANET_AU[b] - au) ? i : b, 0);
  return draw(PLANET_AU.map((a, i) => ({ at: a, lit: i === lit })), 0.3, 40.5, colour, 'oklch(0.92 0.12 85)', `${+au.toPrecision(3)} AU from the Sun`);
}

// A moon among its world's moons, the world at the centre; km sorted out from the world.
export function moonRuler(km: number[], lit: number, colour: string, world: string): FigureMark {
  const lo = km[0] * 0.55, hi = km[km.length - 1] * 1.25;
  return draw(km.map((d, i) => ({ at: d, lit: i === lit })), lo, hi, colour, world, `${km[lit].toLocaleString('en')} km`);
}

// A far world from its star, with a faint mark where Mercury would stand.
export function farRuler(au: number, colour: string, star: string): FigureMark {
  return draw([{ at: 0.387, ghost: true }, { at: au, lit: true }], 0.008, 0.6, colour, star, `${+au.toPrecision(3)} AU`);
}
