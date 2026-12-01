// Menu icon: frietkot. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"38 26 52 88"};

export const markup = '';

export function draw(svg) {
  const { gsap, NS, TAU, el, d, $, toys, loop } = context(svg, 'frietkot');
  // A paper cone of fries, from icon spike Frietkot 4, C1 Stripe.
  // Fries stand deep in the paper and fan out; the stripes wrap the cone.
  // The pointer turns and tips it; hover lifts it into a slow float and sway.
  {
    const NS = 'http://www.w3.org/2000/svg', svg = $('frietkot').querySelector('svg');
    const f = n => (+n).toFixed(2), TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const el = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
    const grad = (defs, type, id, a, stops) => { const g = el(type, { id, ...a }, defs); stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g)); };
    const pts = P => P.map(p => `${f(p[0])} ${f(p[1])}`).join('L');
    let seed = 77;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const C = [64, 52], R = 23, APEX = [64, 112];
    const FRIES = Array.from({ length: 24 }, () => {
      const a = rnd() * TAU, rr = Math.sqrt(rnd()) * (R - 5);
      return { a, rr, h: 9 + rnd() * 12, sink: 12 + rnd() * 6, w: 3.2 + rnd() * 0.8, fan: 0.35 + rnd() * 0.25, jit: (rnd() - 0.5) * 0.12, ph: rnd() * TAU };
    });
    const id = 'fkc';
    const defs = el('defs', {}, svg);
    grad(defs, 'linearGradient', `${id}fry`, { x1: 0, y1: 0, x2: 0, y2: 1 }, [[0, 'oklch(0.78 0.14 75)'], [0.06, 'oklch(0.88 0.14 88)'], [1, 'oklch(0.82 0.13 85)']]);
    grad(defs, 'linearGradient', `${id}fryS`, { x1: 0, y1: 0, x2: 1, y2: 0 }, [[0, '#fff', 0.16], [0.45, '#fff', 0], [0.55, '#000', 0.12], [1, '#000', 0.3]]);
    grad(defs, 'linearGradient', `${id}paper`, { x1: 0, y1: 0, x2: 1, y2: 0 }, [[0, 'oklch(0.97 0.02 90)'], [0.55, 'oklch(0.9 0.025 85)'], [1, 'oklch(0.62 0.03 70)']]);
    grad(defs, 'linearGradient', `${id}shade`, { x1: 0, y1: 0, x2: 1, y2: 0 }, [[0, '#fff', 0.18], [0.45, '#000', 0], [1, '#000', 0.4]]);
    grad(defs, 'radialGradient', `${id}halo`, { cx: 64, cy: 50, r: 46, gradientUnits: 'userSpaceOnUse' }, [[0, 'oklch(0.78 0.14 70)', 0.45], [1, 'oklch(0.4 0.1 40)', 0]]);
    const clipPath = el('path', {}, el('clipPath', { id: `${id}cc` }, defs));
    el('circle', { cx: 64, cy: 50, r: 46, fill: `url(#${id}halo)` }, svg);
    const all = el('g', {}, svg);
    const back = el('path', { fill: 'oklch(0.55 0.03 70)' }, all);
    const fryG = el('g', {}, all);
    const fries = FRIES.map(() => { const g = el('g', {}, fryG); return [el('path', { fill: `url(#${id}fry)` }, g), el('path', { fill: `url(#${id}fryS)` }, g), el('path', { fill: 'none', stroke: 'oklch(0.97 0.08 95)', 'stroke-width': 0.5, opacity: 0.6 }, g)]; });
    const fork = el('path', { fill: 'oklch(0.72 0.08 70)', stroke: 'oklch(0.45 0.06 60)', 'stroke-width': 0.4 }, all);
    const paper = el('path', { fill: `url(#${id}paper)` }, all);
    const print = el('g', { 'clip-path': `url(#${id}cc)` }, all);
    const stripes = Array.from({ length: 5 }, () => el('path', { fill: 'oklch(0.55 0.2 27)', opacity: 0.9 }, print));
    const shade = el('path', { fill: `url(#${id}shade)` }, all);
    const seam = el('path', { fill: 'none', stroke: 'oklch(0.5 0.03 70)', 'stroke-width': 0.6 }, all);
    const lip = el('path', { fill: 'none', stroke: 'oklch(0.99 0.01 90)', 'stroke-width': 1.2 }, all);
    const REST = { yaw: 0.4, tilt: 0.34, float: 0 };
    const st = { ...REST, sway: 0, bob: 0 };
    const paint = () => {
      all.setAttribute('transform', `translate(0 ${f(Math.sin(st.bob) * 2.2 * st.float)}) rotate(${f(Math.sin(st.bob * 0.7) * 3 * st.float)} 64 100)`);
      const ry = R * st.tilt, L = [C[0] - R, C[1]], Rt = [C[0] + R, C[1]];
      const front = Array.from({ length: 17 }, (_, i) => [C[0] - R * Math.cos(i / 16 * Math.PI), C[1] + ry * Math.sin(i / 16 * Math.PI)]);
      const backArc = Array.from({ length: 17 }, (_, i) => [C[0] + R * Math.cos(i / 16 * Math.PI), C[1] - ry * Math.sin(i / 16 * Math.PI)]);
      const body = `M${pts([L, APEX, Rt])}L${pts(front.slice().reverse())}Z`;
      paper.setAttribute('d', body); clipPath.setAttribute('d', body); shade.setAttribute('d', body);
      back.setAttribute('d', `M${pts([...front, ...backArc])}Z`);
      lip.setAttribute('d', `M${pts(front)}`);
      // The stripes slide round with the yaw, so the paper reads as round.
      stripes.forEach((s, i) => {
        const u = ((i / stripes.length + st.yaw / TAU) % 1 + 1) % 1, x = C[0] - R + u * 2 * R;
        s.setAttribute('d', `M${pts([[x - 1.4, C[1] - 2], [x + 1.4, C[1] - 2], [APEX[0] + (x - C[0]) * 0.2 + 0.6, APEX[1]], [APEX[0] + (x - C[0]) * 0.2 - 0.6, APEX[1]]])}Z`);
      });
      seam.setAttribute('d', `M${f(C[0] + Math.sin(st.yaw * 1.3) * R * 0.6)} ${f(C[1] + ry * 0.9)}L${APEX[0]} ${APEX[1]}`);
      // Fries, back to front: each base sits inside the paper and leans out from the middle.
      FRIES.map((q, i) => ({ q, i, z: Math.sin(q.a + st.yaw) })).sort((a, b) => a.z - b.z).forEach(({ q, i, z }) => {
        const cx = Math.cos(q.a + st.yaw), bx = C[0] + cx * q.rr * 0.7, by = C[1] + Math.sin(q.a + st.yaw) * q.rr * st.tilt + q.sink;
        const lean = cx * (q.rr / R) * q.fan + q.jit + Math.sin(st.sway + q.ph) * 0.025;
        const len = q.h + q.sink, ux = Math.sin(lean), uy = -Math.cos(lean), nx = -uy * q.w / 2, ny = ux * q.w / 2;
        const tx = bx + ux * len, ty = by + uy * len;
        const d = `M${pts([[bx - nx, by - ny], [tx - nx, ty - ny], [tx + nx, ty + ny], [bx + nx, by + ny]])}Z`;
        fryG.appendChild(fries[i][0].parentNode);
        fries[i][0].setAttribute('d', d); fries[i][1].setAttribute('d', d);
        fries[i][2].setAttribute('d', `M${f(bx - nx * 0.6)} ${f(by - ny * 0.6)}L${f(tx - nx * 0.6)} ${f(ty - ny * 0.6)}M${f(tx - nx)} ${f(ty - ny)}L${f(tx + nx)} ${f(ty + ny)}`);
        fries[i][0].parentNode.setAttribute('opacity', f(0.7 + 0.3 * (z + 1) / 2));
      });
      const fx = C[0] + Math.cos(0.4 + st.yaw) * 10, fy = C[1] + Math.sin(0.4 + st.yaw) * 10 * st.tilt - 14;
      fork.setAttribute('d', `M${f(fx)} ${f(fy + 22)}L${f(fx + 7)} ${f(fy - 10)}L${f(fx + 8.6)} ${f(fy - 10)}L${f(fx + 6.4)} ${f(fy - 15)}L${f(fx + 5.2)} ${f(fy - 10.4)}L${f(fx + 3.8)} ${f(fy - 15.6)}L${f(fx + 3.2)} ${f(fy - 10.6)}L${f(fx + 1.6)} ${f(fy + 22)}Z`);
    };
    paint();
    let loop = null;
    toys.frietkot = {
      enter(p) {
        gsap.to(st, { float: 1, duration: 0.6, ease: 'power2.out', overwrite: 'auto', onUpdate: paint });
        if (!loop) loop = gsap.to(st, { bob: `+=${TAU}`, sway: `+=${TAU}`, duration: 3.2, repeat: -1, ease: 'none', onUpdate: paint });
        if (p) toys.frietkot.move(p);
      },
      move(p) { if (p) gsap.to(st, { yaw: clamp((p[0] - 64) / 50, -1, 1) * 1.4 + 0.4, tilt: clamp(0.34 + (64 - p[1]) / 220, 0.18, 0.52), duration: 0.5, ease: 'power2.out', overwrite: 'auto', onUpdate: paint }); },
      leave() {
        loop?.kill(); loop = null;
        gsap.to(st, { ...REST, duration: 0.8, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint });
      },
      play() { toys.frietkot.enter([96, 60]); return { kill() {} }; },
      rest() { toys.frietkot.leave(); },
    };
  }
  return toys["frietkot"];
}
