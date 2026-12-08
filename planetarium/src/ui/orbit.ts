// The orbit mark in the card's figure slot.
// A world: the planets' orbits as hairlines round the Sun, on a log scale, this one lit.
// A moon: its world at the centre, its moons' orbits, this one lit.
import type { FigureMark } from '../../../shared/catalog/types.js';
import type { WorldId } from '../world/bodies.ts';

// The planets' and Pluto's mean distances from the Sun, in AU.
export const PLANET_AU = [0.387, 0.723, 1, 1.524, 5.204, 9.583, 19.19, 30.07, 39.482];
export const SOLAR_IDS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const;

const S = 96, R0 = 7, R1 = 44;
const NS = 'http://www.w3.org/2000/svg';

// The mark's radius for an orbit, in px: the nearest at R0, the farthest at R1.
export function orbitRadius(a: number, near = PLANET_AU[0], far = PLANET_AU[PLANET_AU.length - 1]) {
  if (far <= near) return R1;
  return R0 + (R1 - R0) * Math.log(a / near) / Math.log(far / near);
}

const fmtAU = (a: number) => `${+a.toPrecision(3)} AU`;

function draw(orbits: number[], lit: number, colour: string, centre: 'sun' | 'world', dwarf = -1) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', String(S)); svg.setAttribute('height', String(S));
  svg.setAttribute('viewBox', `0 0 ${S} ${S}`);
  const add = (tag: string, attrs: Record<string, string | number>) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    svg.append(e);
    return e;
  };
  const c = S / 2;
  // A dark casing under each line keeps it clear on a bright disc.
  for (const r of orbits) add('circle', { cx: c, cy: c, r, class: 'pl-orb-case' });
  for (const [i, r] of orbits.entries()) {
    const kind = r === orbits[lit] ? 'pl-orb-lit' : 'pl-orb';
    add('circle', { cx: c, cy: c, r, class: i === dwarf ? `${kind} pl-orb-dwarf` : kind });
  }
  add('circle', { cx: c, cy: c, r: centre === 'sun' ? 3 : 4, class: 'pl-orb-centre' });
  // The body stands on its orbit, up and to the right.
  const a = -Math.PI / 5, r = orbits[lit];
  add('circle', { cx: c + r * Math.cos(a), cy: c + r * Math.sin(a), r: 3.2, class: 'pl-orb-me', fill: colour });
  return svg;
}

// A world's mark: match its id, with AU accepted for existing callers.
export function worldOrbit(id: WorldId, au: number, colour: string): FigureMark;
export function worldOrbit(au: number, colour: string): FigureMark;
export function worldOrbit(...args: [WorldId, number, string] | [number, string]): FigureMark {
  const nearest = (au: number) => PLANET_AU.reduce((best, a, i) => Math.abs(a - au) < Math.abs(PLANET_AU[best] - au) ? i : best, 0);
  const [id, au, colour] = typeof args[0] === 'string' ? args : [SOLAR_IDS[nearest(args[0])], args[0], args[1]];
  const byId = SOLAR_IDS.findIndex(solarId => solarId === id);
  const lit = byId < 0 ? nearest(au) : byId;
  return { node: draw(PLANET_AU.map(a => orbitRadius(a)), lit, colour, 'sun', SOLAR_IDS.indexOf('pluto')), label: fmtAU(au) };
}

// A moon's mark: km lists its world's moons' distances, lit is this one.
export function moonOrbit(km: number[], lit: number, colour: string): FigureMark {
  const radii = km.length > 1 ? km.map(d => orbitRadius(d, km[0], km[km.length - 1])) : [36];
  return { node: draw(radii, lit, colour, 'world'), label: `${km[lit].toLocaleString('en')} km` };
}
