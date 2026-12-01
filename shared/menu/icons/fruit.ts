import type { Point, GradientStop, IconInstance } from '../types.js';
interface Fruit {
  id: string; juice: string; dome: GradientStop[];
  grads(): string; face(): string; out?(): string;
}
interface Half { x: number; y: number; r: number; k: number; }

// Menu icon: fruit. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"12 30 104 70"};

export const markup = '';

export function draw(svg: SVGSVGElement): IconInstance {
  const { gsap, d, $, $1, toys, kit } = context(svg, 'fruit');
  // Fruit slice (a@fruit-1): split fruit opened like a book; flips through 9 fruits with matching juice spray.
  {
    const { f, lerp, poly, lg, rg, blur, light, body, hook } = kit;
    const svg = $('fruit').querySelector('svg')!, u = 'fr-';
    const FLESHC: GradientStop[] = [[0, 'oklch(0.86 0.2 128)'], [0.45, 'oklch(0.74 0.22 134)'], [0.85, 'oklch(0.62 0.2 138)'], [1, 'oklch(0.8 0.16 122)']];
    const COREC: GradientStop[] = [[0, 'oklch(0.97 0.05 100)'], [1, 'oklch(0.86 0.09 105)']];
    const ell = (cx: number, cy: number, rx: number, ry: number, a = 0) => {
      const t = (a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
      const P = (x: number, y: number) => `${f(cx + x * c - y * s)} ${f(cy + x * s + y * c)}`;
      return `M${P(rx, 0)}A${f(rx)} ${f(ry)} ${f(a)} 1 1 ${P(-rx, 0)}A${f(rx)} ${f(ry)} ${f(a)} 1 1 ${P(rx, 0)}Z`;
    };
    const seed = (x: number, y: number, th: number, s: number) => {
      const c = Math.cos(th), sn = Math.sin(th);
      const P = (a: number, b: number) => `${f(x + a * c - b * sn)} ${f(y + a * sn + b * c)}`;
      return `M${P(-2.6 * s, 0)}Q${P(-0.6 * s, -1.9 * s)} ${P(2.4 * s, -1.4 * s)}Q${P(3.6 * s, 0)} ${P(2.4 * s, 1.4 * s)}Q${P(-0.6 * s, 1.9 * s)} ${P(-2.6 * s, 0)}Z`;
    };
    const circ = (r: number, x = 0, y = 0) => `M${f(x + r)} ${f(y)}A${f(r)} ${f(r)} 0 1 1 ${f(x - r)} ${f(y)}A${f(r)} ${f(r)} 0 1 1 ${f(x + r)} ${f(y)}Z`;
    const star = (R: number, r: number, x = 0, y = 0) => {
      const p: Point[] = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r : R; p.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); }
      return poly(p);
    };
    const wedge = (a0: number, a1: number, r0: number, r1: number) => {
      const P = (a: number, r: number) => `${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`;
      return `M${P(a0, r0)}L${P(a0, r1)}A${r1} ${r1} 0 0 1 ${P(a1, r1)}L${P(a1, r0)}A${r0} ${r0} 0 0 0 ${P(a0, r0)}Z`;
    };
    const spiral = (n: number, r0: number, r1: number, off = 0) => Array.from({ length: n }, (_, i) => {
      const k = (i + 0.5) / n, rr = Math.sqrt(lerp(r0 * r0, r1 * r1, k)), a = i * 2.39996 + off;
      return [Math.cos(a) * rr, Math.sin(a) * rr, a];
    });
    const g2 = (id: string) => `url(#${u}${id})`;
    const FRUITS: Fruit[] = [
      {
        id: 'kiwi', juice: 'oklch(0.85 0.2 128)',
        dome: [[0, 'oklch(0.56 0.08 62)'], [1, 'oklch(0.3 0.05 50)']],
        grads: () => rg(`${u}kiF`, FLESHC) + rg(`${u}kiC`, COREC, 'cx="0.4" cy="0.35" r="0.65"'),
        face: () => {
          const rays = Array.from({ length: 16 }, (_, i) => wedge((i / 16) * 6.283 - 0.06, (i / 16) * 6.283 + 0.06, 17, 25)).join('');
          const sd = Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 6.283 + 0.2, r = 13 + (i % 2) * 1.5; return seed(Math.cos(a) * r, Math.sin(a) * r, a, 1.15); }).join('');
          return `<path d="${circ(30)}" fill="oklch(0.36 0.06 52)"/><path d="${circ(28.4)}" fill="oklch(0.84 0.15 120)"/><path d="${circ(26.6)}" fill="${g2('kiF')}"/>
            <path d="${rays}" fill="oklch(0.9 0.17 118)" opacity="0.7"/><path d="${sd}" fill="oklch(0.17 0.02 60)"/><path d="${circ(8)}" fill="${g2('kiC')}"/>`;
        },
      },
      {
        id: 'orange', juice: 'oklch(0.55 0.2 25)',
        dome: [[0, 'oklch(0.8 0.17 62)'], [1, 'oklch(0.55 0.17 45)']],
        grads: () => rg(`${u}orF`, [[0, 'oklch(0.36 0.15 18)'], [0.7, 'oklch(0.44 0.18 22)'], [1, 'oklch(0.52 0.19 28)']]),
        face: () => {
          const segs = Array.from({ length: 10 }, (_, i) => wedge((i / 10) * 6.283 + 0.05, ((i + 1) / 10) * 6.283 - 0.05, 3.2, 25.6)).join('');
          const patch = [[1, 15, 4.5], [4, 18, 3.6], [6, 12, 3.8], [8, 19, 3]].map(([s, r, k]) => { const a = ((s + 0.5) / 10) * 6.283; return circ(k, Math.cos(a) * r, Math.sin(a) * r); }).join('');
          return `<path d="${circ(30)}" fill="oklch(0.72 0.17 55)"/><path d="${circ(27.4)}" fill="oklch(0.93 0.03 70)"/>
            <path d="${segs}" fill="${g2('orF')}"/><path d="${patch}" fill="oklch(0.62 0.19 38)" opacity="0.75"/><path d="${circ(2.6)}" fill="oklch(0.95 0.02 70)"/>`;
        },
      },
      {
        id: 'pomegranate', juice: 'oklch(0.5 0.21 22)',
        dome: [[0, 'oklch(0.6 0.19 30)'], [1, 'oklch(0.38 0.15 22)']],
        grads: () => rg(`${u}pmA`, [[0, 'oklch(0.72 0.2 22)'], [0.6, 'oklch(0.55 0.22 22)'], [1, 'oklch(0.4 0.17 20)']], 'cx="0.38" cy="0.32" r="0.7"'),
        face: () => {
          let cham = '', ar = '';
          for (let k = 0; k < 6; k++) {
            const a0 = (k / 6) * 6.283 + 0.14, a1 = ((k + 1) / 6) * 6.283 - 0.14;
            cham += wedge(a0, a1, 4.5, 25.5);
            for (const r of [9, 15, 21]) {
              const span = (a1 - a0) * r, n = Math.max(1, Math.floor(span / 6.6));
              for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / n; ar += circ(2.9, Math.cos(a) * r, Math.sin(a) * r); }
            }
          }
          return `<path d="${circ(30)}" fill="oklch(0.48 0.17 25)"/><path d="${circ(27.2)}" fill="oklch(0.9 0.04 85)"/>
            <path d="${cham}" fill="oklch(0.3 0.1 20)"/><path d="${ar}" fill="${g2('pmA')}"/>`;
        },
      },
      {
        id: 'dragon', juice: 'oklch(0.92 0.02 300)',
        dome: [[0, 'oklch(0.7 0.24 350)'], [1, 'oklch(0.48 0.22 350)']],
        grads: () => rg(`${u}drF`, [[0, 'oklch(0.97 0.01 300)'], [1, 'oklch(0.88 0.015 300)']]),
        face: () => {
          const sd = spiral(40, 3, 20.5, 0.4).map(([x, y]) => circ(0.95, x, y)).join('');
          return `<path d="${circ(30)}" fill="oklch(0.6 0.25 350)"/><path d="${circ(27)}" fill="oklch(0.74 0.2 350)"/><path d="${circ(24.4)}" fill="${g2('drF')}"/>
            <path d="${sd}" fill="oklch(0.16 0.01 300)"/>`;
        },
      },
      {
        id: 'passion', juice: 'oklch(0.8 0.17 80)',
        dome: [[0, 'oklch(0.5 0.12 330)'], [1, 'oklch(0.28 0.08 320)']],
        grads: () => rg(`${u}paS`, [[0, 'oklch(0.9 0.15 90)'], [1, 'oklch(0.72 0.17 70)']], 'cx="0.38" cy="0.32" r="0.7"'),
        face: () => {
          const pts = spiral(20, 2, 18.5, 1.1);
          const sacs = pts.map(([x, y]) => circ(3.6, x, y)).join(''), sd = pts.map(([x, y, a]) => circ(1.9, x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.8)).join('');
          return `<path d="${circ(30)}" fill="oklch(0.36 0.1 330)"/><path d="${circ(27.2)}" fill="oklch(0.94 0.02 90)"/><path d="${circ(22.4)}" fill="oklch(0.68 0.16 70)"/>
            <path d="${sacs}" fill="${g2('paS')}"/><path d="${sd}" fill="oklch(0.18 0.02 60)"/>`;
        },
      },
      {
        id: 'peach', juice: 'oklch(0.86 0.13 75)',
        dome: [[0, 'oklch(0.78 0.15 55)'], [0.6, 'oklch(0.6 0.18 30)'], [1, 'oklch(0.45 0.16 22)']],
        grads: () => rg(`${u}peF`, [[0, 'oklch(0.5 0.19 22)'], [0.3, 'oklch(0.62 0.17 30)'], [0.55, 'oklch(0.86 0.1 80)'], [1, 'oklch(0.84 0.13 72)']]),
        face: () => {
          const fur = Array.from({ length: 7 }, (_, i) => `M${f(-4 + (i % 2) * 2)} ${f(-8 + i * 2.4)}h${f(5 + (i % 3))}`).join('');
          return `<path d="${circ(30)}" fill="oklch(0.6 0.17 32)"/><path d="${circ(28.2)}" fill="${g2('peF')}"/>
            <path d="${ell(0, 0, 7.8, 10.6)}" fill="oklch(0.36 0.08 35)"/><path d="${fur}" stroke="oklch(0.24 0.05 30)" stroke-width="1.6" stroke-linecap="round"/>`;
        },
      },
      {
        id: 'mangosteen', juice: 'oklch(0.93 0.02 330)',
        dome: [[0, 'oklch(0.35 0.08 340)'], [1, 'oklch(0.18 0.04 330)']],
        grads: () => rg(`${u}mgR`, [[0.6, 'oklch(0.44 0.15 12)'], [1, 'oklch(0.3 0.1 350)']]),
        face: () => {
          const lobes = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 360 + 15, t = (a * Math.PI) / 180; return ell(Math.cos(t) * 9, Math.sin(t) * 9, 9.4, 5.6, a); }).join('');
          return `<path d="${circ(30)}" fill="oklch(0.22 0.05 330)"/><path d="${circ(28.6)}" fill="${g2('mgR')}"/><path d="${circ(19.6)}" fill="oklch(0.14 0.03 340)"/>
            <path d="${lobes}" fill="oklch(0.96 0.01 90)"/><path d="${circ(1.8)}" fill="oklch(0.85 0.1 95)"/>`;
        },
      },
      {
        id: 'fig', juice: 'oklch(0.6 0.2 10)',
        dome: [[0, 'oklch(0.45 0.09 330)'], [0.7, 'oklch(0.3 0.06 320)'], [1, 'oklch(0.42 0.08 130)']],
        grads: () => rg(`${u}fgF`, [[0, 'oklch(0.36 0.15 5)'], [0.6, 'oklch(0.52 0.19 10)'], [1, 'oklch(0.66 0.17 12)']]),
        face: () => {
          const strands = Array.from({ length: 16 }, (_, i) => wedge((i / 16) * 6.283 - 0.07, (i / 16) * 6.283 + 0.07, 7, 23)).join('');
          const sd = spiral(26, 6, 21, 0.7).map(([x, y]) => circ(1.2, x, y)).join('');
          return `<path d="${circ(30)}" fill="oklch(0.32 0.07 330)"/><path d="${circ(28.4)}" fill="oklch(0.92 0.04 95)"/><path d="${circ(24)}" fill="${g2('fgF')}"/>
            <path d="${strands}" fill="oklch(0.72 0.15 12)" opacity="0.55"/><path d="${sd}" fill="oklch(0.85 0.12 85)"/><path d="${ell(0, 0, 6.5, 2.4, -35)}" fill="oklch(0.2 0.07 10)"/>`;
        },
      },
      {
        id: 'starfruit', juice: 'oklch(0.88 0.16 90)', out: () => star(31, 17),
        dome: [[0, 'oklch(0.86 0.15 90)'], [1, 'oklch(0.66 0.15 78)']],
        grads: () => rg(`${u}sfF`, [[0, 'oklch(0.92 0.12 95)'], [1, 'oklch(0.76 0.16 78)']]),
        face: () => {
          const veins = Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return `M0 0L${f(Math.cos(a) * 22)} ${f(Math.sin(a) * 22)}`; }).join('');
          const sd = [0, 2, 3].map(i => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5 + 0.3; return seed(Math.cos(a) * 7, Math.sin(a) * 7, a, 0.9); }).join('');
          return `<path d="${star(31, 17)}" fill="oklch(0.72 0.15 80)"/><path d="${star(29, 15.6)}" fill="${g2('sfF')}"/>
            <path d="${veins}" stroke="oklch(0.96 0.06 95)" stroke-width="2" stroke-linecap="round" opacity="0.8"/><path d="${star(6, 3)}" fill="oklch(0.97 0.05 95)"/><path d="${sd}" fill="oklch(0.42 0.08 60)"/>`;
        },
      },
    ];
    const outline = (fr: Fruit) => (fr.out ? fr.out() : circ(30));
    const G = {
      s: 1, L: { x: 47, y: 66, r: -9, k: 1 }, R: { x: 87, y: 57, r: 13, k: 0.86 }, base: 95,
      drops: [[-0.5, -1.2, 3.2], [0.4, -1.35, 2.6], [0.05, -1.6, 2.2], [-0.9, -0.9, 2], [0.85, -1, 2.3], [0.2, -1.1, 1.8]].map(([dx, dy, r]) => ({ x: 67, y: 56, dx: f(dx * 26), dy: f(dy * 26), r: f(r) })),
    };
    const d1 = (m: string) => m.replace(/ d="([^"]*)"/g, (x: string, d: string) => ` d="${d.replace(/(\d+\.\d)\d+/g, '$1')}"`);
    const fruitDefs = d1(FRUITS.map((fr, i) => `
      <g id="${u}d${i}">${body(outline(fr), u, `${fr.id}dome`).replace(/stroke-width="2"/g, 'stroke-width="2" vector-effect="non-scaling-stroke"')}</g>
      <g id="${u}c${i}">${fr.face()}<path d="${outline(fr)}" fill="url(#${u}lit)"/><path d="${outline(fr)}" fill="none" stroke="url(#${u}rim)" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="${ell(-10, -15, 7, 3.4, -35)}" fill="#fff" opacity="0.55"/></g>`).join(''));
    const halfArt = (H: Half, side: number) => {
      const s = H.k, k = 0.72 * s;
      return `<g class="hf" data-o="${f(H.x)} ${f(H.y + 30 * s)}"><g transform="translate(${f(H.x)} ${f(H.y)}) rotate(${H.r}) scale(${f(k)} ${f(s)})">${FRUITS.map((fr, i) => `<g class="fr" data-j="${fr.juice}"${i === 0 ? '' : ' opacity="0"'}><use href="#${u}d${i}" x="${side * (fr.out ? 7 : 13)}"/><use href="#${u}c${i}"/></g>`).join('')}</g></g>`;
    };
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.4)}${blur(`${u}h`, 8)}
        ${FRUITS.map(fr => lg(`${u}${fr.id}dome`, fr.dome, 'x1="0.2" y1="0" x2="0.7" y2="1"') + fr.grads()).join('')}${fruitDefs}</defs>
      <ellipse cx="${f((G.L.x + G.R.x) / 2)}" cy="${f(G.base)}" rx="50" ry="6" fill="oklch(0.05 0.01 240)" opacity="0.55" filter="url(#${u}b)"/>
      <g class="hr">${halfArt(G.R, 1)}</g>
      <g class="hl">${halfArt(G.L, -1)}</g>
      <g class="drops">${G.drops.map(d => `<circle class="drop" cx="${f(d.x)}" cy="${f(d.y)}" r="${d.r}" data-dx="${d.dx}" data-dy="${d.dy}" fill="${FRUITS[0].juice}" opacity="0"/>`).join('')}</g>`;
    const halves = [svg.querySelector<SVGGElement>('.hl .hf')!, svg.querySelector<SVGGElement>('.hr .hf')!];
    const groups = halves.map(h => [...h.querySelectorAll<SVGGElement>('.fr')]);
    const drops = svg.querySelectorAll<SVGCircleElement>('.drop');
    let k = 0, tl: gsap.core.Timeline | null = null;
    const show = (n: number) => groups.forEach(g => g.forEach((e, i) => e.setAttribute('opacity', String(i === n ? 1 : 0))));
    const beat = () => {
      const t = gsap.timeline();
      halves.forEach((h, i) => {
        const side = i ? 1 : -1, o = h.dataset.o;
        t.to(h, { x: side * 5, y: -7, rotation: side * 8, scaleY: 1.04, svgOrigin: o, duration: 0.2, ease: 'power2.out' }, 0)
          .to(h, { scaleX: 0.08, svgOrigin: o, duration: 0.14, ease: 'power2.in' }, 0.06)
          .to(h, { scaleX: 1, svgOrigin: o, duration: 0.2, ease: 'power2.out' }, 0.2)
          .to(h, { x: 0, y: 0, rotation: 0, scaleY: 1, svgOrigin: o, duration: 0.7, ease: 'elastic.out(1, 0.4)' }, 0.26);
      });
      t.call(() => { k = (k + 1) % groups[0].length; show(k); gsap.set(drops, { attr: { fill: groups[0][k].dataset.j! } }); }, undefined, 0.2);
      t.fromTo(drops, { x: 0, y: 0, opacity: 1, scale: 0.6 }, { keyframes: { x: [(i: number, d: SVGCircleElement) => +d.dataset.dx! * 0.6, (i: number, d: SVGCircleElement) => +d.dataset.dx!], y: [(i: number, d: SVGCircleElement) => +d.dataset.dy!, (i: number, d: SVGCircleElement) => +d.dataset.dy! * 0.2 + 20], scale: [1.1, 0.8] }, opacity: 0, duration: 0.8, ease: 'power1.in', stagger: 0.03 }, 0.24);
      return t;
    };
    hook('fruit', {
      enter() { tl?.kill(); tl = gsap.timeline({ repeat: -1, repeatDelay: 0.75 }).add(beat()); },
      move(p) { if (p) halves.forEach(h => gsap.to(h, { rotation: (p[0] - 64) * 0.05, svgOrigin: h.dataset.o, duration: 0.4, overwrite: 'auto' })); },
      leave() {
        tl?.kill(); tl = null;
        halves.forEach(h => gsap.to(h, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, svgOrigin: h.dataset.o, duration: 0.45, ease: 'power2.out' }));
        gsap.to(drops, { opacity: 0, duration: 0.2 });
      },
    });
  }
  return toys["fruit"];
}
