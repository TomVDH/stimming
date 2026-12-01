// Menu icon: walker. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = `
              <!-- A dark walker crosses a low sun; the sea glints as cut lines under the horizon. -->
              <linearGradient id="g-walker" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.93 0.1 90)"/><stop offset="0.5" stop-color="oklch(0.8 0.15 60)"/><stop offset="0.78" stop-color="oklch(0.66 0.17 35)"/><stop offset="1" stop-color="oklch(0.5 0.15 15)"/></linearGradient>
              <circle cx="64" cy="62" r="50" fill="url(#g-walker)"/>
              <circle cx="64" cy="62" r="50" fill="url(#lit)" opacity="0.5"/>
              <path d="M30 92H98M27 97H101M24 103H104M21 109H107" style="stroke: var(--bg)" stroke-width="1.6"/>
              <path d="M14 89.2H114" stroke="oklch(0.13 0.015 30)" stroke-width="1.6"/>
              <!-- Three leg pairs walk on one body while hovered. -->
              <path id="walker-bars" fill="none" stroke="oklch(0.13 0.015 30)" stroke-width="1.7" stroke-linecap="round"/>
              <path id="walker-plates" fill="oklch(0.13 0.015 30)" stroke="oklch(0.13 0.015 30)" stroke-width="1" stroke-linejoin="round"/>
              <path id="walker-body" fill="none" stroke="oklch(0.13 0.015 30)" stroke-width="4" stroke-linecap="round"/>
            `;

export function draw(svg) {
  const { gsap, TAU, d, $, toys } = context(svg, 'walker');
  // Beach walker: three leg pairs on the true linkage.
  const WJ = { a: 38, b: 41.5, c: 39.3, d: 40.1, e: 55.8, f: 39.4, g: 36.7, h: 65.7, i: 49, j: 50, k: 61.9, l: 7.8, m: 15 };
  const wf = n => (+n).toFixed(1), wpt = p => wf(p[0]) + ' ' + wf(p[1]);
  // Two circles meet; pick chooses which of the two points.
  const wmeet = (p, r1, q, r2, pick) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], D = Math.hypot(dx, dy);
    const A = (r1 * r1 - r2 * r2 + D * D) / (2 * D), H = Math.sqrt(Math.max(0, r1 * r1 - A * A));
    const mx = p[0] + (A * dx) / D, my = p[1] + (A * dy) / D;
    const s1 = [mx - (H * dy) / D, my + (H * dx) / D], s2 = [mx + (H * dy) / D, my - (H * dx) / D];
    return pick(s1, s2) ? s1 : s2;
  };
  const wUp = (p, q) => p[1] > q[1], wDown = (p, q) => p[1] < q[1], wLeft = (p, q) => p[0] < q[0];
  // One leg for crank angle th; y points up.
  const wLeg = th => {
    const O = [0, 0], B = [-WJ.a, -WJ.l], M = [WJ.m * Math.cos(th), WJ.m * Math.sin(th)];
    const C = wmeet(M, WJ.j, B, WJ.b, wUp), D = wmeet(B, WJ.d, C, WJ.e, wLeft), E = wmeet(M, WJ.k, B, WJ.c, wDown);
    const F = wmeet(D, WJ.f, E, WJ.g, wLeft), G = wmeet(F, WJ.h, E, WJ.i, wDown);
    return { O, B, M, C, D, E, F, G };
  };
  const W_S = 0.32, W_AY = 59, W_MODS = [[30, 0], [64, TAU / 3], [98, (2 * TAU) / 3]];
  const walkerBars = $('walker-bars'), walkerPlates = $('walker-plates');
  const walkerBody = $('walker-body');
  const walkState = { th: 0 };
  const drawWalk = () => {
    let bars = '', plates = '';
    const xs = [];
    W_MODS.forEach(([ax, ph]) => {
      // The mirror leg shares the crank pin.
      const Lw = wLeg(walkState.th + ph), R0 = wLeg(Math.PI - walkState.th - ph), Rw = {};
      for (const k in R0) Rw[k] = [-R0[k][0], R0[k][1]];
      [Lw, Rw].forEach(P => {
        const L = {};
        for (const k in P) L[k] = [ax + P[k][0] * W_S, W_AY - P[k][1] * W_S];
        bars += `M${wpt(L.O)}L${wpt(L.M)}M${wpt(L.M)}L${wpt(L.C)}M${wpt(L.M)}L${wpt(L.E)}M${wpt(L.B)}L${wpt(L.E)}M${wpt(L.D)}L${wpt(L.F)}`;
        plates += `M${wpt(L.B)}L${wpt(L.C)}L${wpt(L.D)}ZM${wpt(L.E)}L${wpt(L.F)}L${wpt(L.G)}Z`;
        xs.push(L.B[0]);
      });
    });
    walkerBars.setAttribute('d', bars); walkerPlates.setAttribute('d', plates);
    walkerBody.setAttribute('d', `M${wf(Math.min(...xs))} ${wf(W_AY + WJ.l * W_S)}L${wf(Math.max(...xs))} ${wf(W_AY + WJ.l * W_S)}`);
  };
  drawWalk();
  toys.walker = {
    play: () => gsap.timeline({ repeat: -1, onUpdate: drawWalk }).fromTo(walkState, { th: 0 }, { th: TAU, duration: 1.8, ease: 'none' }),
    // The crank settles to the nearer rest so the legs never spin backwards.
    rest: () => gsap.to(walkState, { th: walkState.th > Math.PI ? TAU : 0, duration: 0.5, ease: 'power2.out', overwrite: true, onUpdate: drawWalk, onComplete() { walkState.th = 0; drawWalk(); } }),
  };
  return toys["walker"];
}
