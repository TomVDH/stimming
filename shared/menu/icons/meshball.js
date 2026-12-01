// Menu icon: meshball. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"12 11 104 106"};

export const markup = '';

export function draw(svg) {
  const { gsap, el, d, ring, $, toys, kit } = context(svg, 'meshball');
  // Mesh ball (a@meshball-1): grape goo ball in a cream cube-sphere net; pointer squeezes domes.
  {
    const { f, clamp, poly, rg, blur, light, clock, hook } = kit;
    const svg = $('meshball').querySelector('svg'), u = 'mb-';
    const NET = 'oklch(0.88 0.012 90)';
    const oval = (c, U, V, n = 24) => {
      const pts = [];
      for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, a = Math.cos(t), b = Math.sin(t); pts.push([c[0] + a * U[0] + b * V[0], c[1] + a * U[1] + b * V[1]]); }
      return poly(pts);
    };
    const R = 47, N = 4, C = [64, 63], YAW = 0.5, PITCH = 0.42;
    const turn = ([x, y, z]) => {
      const x1 = x * Math.cos(YAW) + z * Math.sin(YAW), z1 = -x * Math.sin(YAW) + z * Math.cos(YAW);
      return [x1, y * Math.cos(PITCH) - z1 * Math.sin(PITCH), y * Math.sin(PITCH) + z1 * Math.cos(PITCH)];
    };
    const unit = v => { const l = Math.hypot(...v); return v.map(c => c / l); };
    const FACES = [
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, 1]],
      [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
      [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]],
    ];
    const onBall = (F, a, b) => turn(unit(F[0].map((c, i) => c + a * F[1][i] + b * F[2][i])));
    const scr = (n, r = R) => [C[0] + n[0] * r, C[1] - n[1] * r];
    const A_NET = (() => {
      let d = '';
      FACES.forEach(F => {
        for (let k = 0; k <= N; k++) {
          const t = -1 + (2 * k) / N;
          [s => onBall(F, t, s), s => onBall(F, s, t)].forEach(at => {
            let run = [];
            const flush = () => { if (run.length > 1) d += 'M' + run.map(p => `${f(p[0])} ${f(p[1])}`).join('L'); run = []; };
            for (let i = 0; i <= 20; i++) {
              const n = at(-1 + i / 10);
              if (n[2] > 0.03) run.push(scr(n)); else flush();
            }
            flush();
          });
        }
      });
      return d;
    })();
    const A_HOLES = [];
    FACES.forEach(F => {
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const n = onBall(F, -1 + (2 * i + 1) / N, -1 + (2 * j + 1) / N);
        if (n[2] > -0.25) A_HOLES.push(n);
      }
    });
    A_HOLES.sort((a, b) => a[2] - b[2]);
    const bubble = (n, s) => {
      const h = 0.06 + 0.13 * s, a = R * 0.15 * (1 + 0.28 * s);
      const c = scr(n, R * (1 + h * 0.6));
      const l = Math.hypot(n[0], n[1]) || 1, rad = [n[0] / l, -n[1] / l], tan = [-rad[1], rad[0]];
      const fs = clamp(0.42 + 0.58 * Math.max(n[2], 0) + 0.25 * Math.max(h, 0), 0.42, 1);
      return oval(c, [rad[0] * a * fs, rad[1] * a * fs], [tan[0] * a, tan[1] * a]);
    };
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.6)}
        ${rg(`${u}body`, [[0, 'oklch(0.56 0.24 318)'], [0.7, 'oklch(0.38 0.2 314)'], [1, 'oklch(0.27 0.14 310)']], 'cx="0.4" cy="0.36" r="0.68"')}
        ${rg(`${u}goo`, [[0, 'oklch(0.72 0.22 324)'], [0.5, 'oklch(0.56 0.26 320)'], [1, 'oklch(0.4 0.21 315)']], 'cx="0.38" cy="0.32" r="0.72"')}
        ${rg(`${u}dent`, [[0, 'oklch(0.18 0.1 310)', 0.55], [1, 'oklch(0.18 0.1 310)', 0]])}
        ${rg(`${u}halo`, [[0.6, 'oklch(0.55 0.25 320)', 0.32], [1, 'oklch(0.55 0.25 320)', 0]])}
        <clipPath id="${u}clip"><circle cx="${C[0]}" cy="${C[1]}" r="${R}"/></clipPath></defs>
      <circle cx="${C[0]}" cy="${C[1]}" r="${R + 10}" fill="url(#${u}halo)"/>
      <ellipse cx="64" cy="114" rx="34" ry="3.4" fill="oklch(0.05 0.01 260)" opacity="0.6" filter="url(#${u}b)"/>
      <g class="ball">
        <g class="back"></g>
        <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#${u}body)"/>
        <ellipse class="dent" rx="15" ry="15" fill="url(#${u}dent)" opacity="0" clip-path="url(#${u}clip)"/>
        <g class="front"></g>
        <path d="${A_NET}" fill="none" stroke="${NET}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#${u}lit)" opacity="0.55"/>
        <circle cx="${C[0]}" cy="${C[1]}" r="${R - 1}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>
      </g>`;
    const q = s => svg.querySelector(s);
    const ball = q('.ball'), dent = q('.dent');
    const domes = A_HOLES.map(n => {
      const g = el('g', {}, n[2] < 0.12 ? q('.back') : q('.front'));
      return { n, q: scr(n), s: 0, v: 0, body: el('path', { fill: `url(#${u}goo)` }, g), lit: el('path', { fill: `url(#${u}lit)`, opacity: 0.4 }, g) };
    });
    const st = { p: null, live: false, P: 0, Pv: 0, at: [64, 64] };
    const opts = { hole: 9, ring: 19, width: 9, hit: p => Math.hypot(p[0] - C[0], p[1] - C[1]) < R + 6, demo: [[54, 52], [78, 60], [68, 80], [48, 74]] };
    const target = d => {
      if (!st.p) return 0;
      const r = Math.hypot(d.q[0] - st.p[0], d.q[1] - st.p[1]);
      return (r < opts.hole ? -0.9 : 1.25 * Math.exp(-(((r - opts.ring) / opts.width) ** 2))) + 0.22;
    };
    const paint = () => {
      domes.forEach(d => { const p = bubble(d.n, d.s); d.body.setAttribute('d', p); d.lit.setAttribute('d', p); });
      const P = st.P, [px, py] = st.at, k = clamp((px - C[0]) / R, -1, 1);
      ball.setAttribute('transform', `translate(${C[0]} ${C[1]}) scale(${f(1 + 0.04 * P - 0.03 * P * Math.abs(k))} ${f(1 - 0.035 * P + 0.03 * P * Math.abs(k))}) translate(${-C[0]} ${-C[1]})`);
      dent.setAttribute('cx', f(px)); dent.setAttribute('cy', f(py)); dent.setAttribute('opacity', f(clamp(P, 0, 1.2)));
    };
    const clk = clock(time => {
      let busy = Math.abs(st.P - (st.p ? 1 : 0)) > 0.004 || Math.abs(st.Pv) > 0.004;
      st.Pv += ((st.p ? 1 : 0) - st.P) * 0.2; st.Pv *= 0.74; st.P += st.Pv;
      domes.forEach((d, i) => {
        const t = target(d) + (st.live ? Math.sin(time * 4 + i * 1.3) * 0.03 : 0);
        d.v += (t - d.s) * 0.2; d.v *= 0.74; d.s += d.v;
        if (Math.abs(d.v) > 0.004 || Math.abs(t - d.s) > 0.004) busy = true;
      });
      if (st.p) st.at = st.p;
      paint();
      if (!st.live && !busy) clk.stop();
    });
    paint();
    let demo = null;
    hook('meshball', {
      enter(p) {
        st.live = true; clk.start();
        if (!p) {
          let k = 0;
          const go = () => { st.p = opts.demo[k++ % opts.demo.length]; demo = gsap.delayedCall(0.7, () => { st.p = null; demo = gsap.delayedCall(0.45, go); }); };
          go();
          return;
        }
        st.p = opts.hit(p) ? p : null;
      },
      move(p) {
        if (!p) return;
        demo?.kill(); demo = null;
        st.p = opts.hit(p) ? p : null;
      },
      leave() { demo?.kill(); demo = null; st.p = null; st.live = false; },
    });
  }
  return toys["meshball"];
}
