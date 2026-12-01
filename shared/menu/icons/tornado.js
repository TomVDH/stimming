// Menu icon: tornado. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"6 4 116 108"};

export const markup = `<g id="tornado-tw"></g>`;

export function draw(svg) {
  const { gsap, NS, el, d, $, toys } = context(svg, 'tornado');
  // Tornado alley: a live twister lit by the low gold sun (icon spike tornado-3, A).
  // Strands wind round a bending core; the pointer drags the foot.
  {
    const { sin, cos, PI } = Math;
    const f = n => +n.toFixed(2), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const NS = 'http://www.w3.org/2000/svg', root = $('tornado-tw');
    const el = (tag, a, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); parent.appendChild(e); return e; };
    // A fixed hash: the same strands and grit on every load.
    const hash = i => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    // A smooth path through points: Catmull-Rom as cubic Beziers.
    const spline = (pts, move = true) => {
      let d = (move ? 'M' : 'L') + `${f(pts[0][0])} ${f(pts[0][1])}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
      }
      return d;
    };
    const closed = (pts, cx, cy, k) => spline([...pts, pts[0]].map(([x, y]) => [cx + x * k, cy + y * k])) + 'Z';
    // The wall cloud: a heavy shelf; the wall hangs in the middle.
    const SHELF = closed([[-56, 4], [-54, -4], [-44, -10], [-37, -19], [-25, -24], [-13, -20], [-6, -13], [6, -16], [20, -13], [34, -9], [48, -5], [58, 2], [50, 7], [24, 9], [10, 14], [-10, 14], [-24, 9], [-44, 8]], 64, 34, 1);
    // The tower: a cumulus head boiling up behind the shelf, lit gold by the sun.
    const TOWER = closed([[-34, 8], [-36, -3], [-28, -11], [-24, -21], [-12, -28], [0, -24], [8, -31], [21, -27], [26, -17], [35, -11], [36, 4]].map(([x, y]) => [(x - 6) * 0.72, (y - 8) * 0.72]), 64, 34, 1);
    // The view looks a little down: depth z shifts a point by z * TILT.
    const TILT = 0.24, STEPS = 26;
    const G = { top: [64, 42], ground: 108, r0: 25, r1: 3.2, rest: 70, range: [34, 94], lift: [26, 70] };
    const stop = (o, c, a = 1) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;
    root.innerHTML = `<defs>
        <linearGradient id="tornado-rim" x1="0" y1="0" x2="1" y2="1">${stop(0, '#fff', 0.62)}${stop(0.5, '#fff', 0)}</linearGradient>
        <radialGradient id="tornado-lit" cx="0.32" cy="0.26" r="0.7">${stop(0, '#fff', 0.38)}${stop(1, '#fff', 0)}</radialGradient>
        <linearGradient id="tornado-cloud" x1="0" y1="0" x2="0" y2="1">${stop(0, 'oklch(0.52 0.04 252)')}${stop(0.5, 'oklch(0.34 0.04 242)')}${stop(1, 'oklch(0.27 0.06 178)')}</linearGradient>
        <linearGradient id="tornado-tower" x1="0" y1="0" x2="1" y2="0.7">${stop(0, 'oklch(0.86 0.1 80)')}${stop(0.42, 'oklch(0.6 0.06 60)')}${stop(1, 'oklch(0.3 0.04 255)')}</linearGradient>
        <linearGradient id="tornado-sun" x1="0" y1="0.2" x2="1" y2="0.6">${stop(0, 'oklch(0.86 0.12 78)', 0.85)}${stop(0.28, 'oklch(0.8 0.1 70)', 0.25)}${stop(0.5, 'oklch(0.8 0.1 70)', 0)}</linearGradient>
        <linearGradient id="tornado-body" x1="0" y1="0" x2="1" y2="0">${stop(0, 'oklch(0.86 0.08 78)')}${stop(0.3, 'oklch(0.66 0.06 70)')}${stop(0.62, 'oklch(0.38 0.04 235)')}${stop(1, 'oklch(0.22 0.04 255)')}</linearGradient>
        <linearGradient id="tornado-strand" x1="0" y1="0" x2="1" y2="0">${stop(0, 'oklch(0.98 0.05 88)')}${stop(0.45, 'oklch(0.88 0.05 80)')}${stop(1, 'oklch(0.6 0.04 235)')}</linearGradient>
        <radialGradient id="tornado-dust">${stop(0, 'oklch(0.88 0.12 84)', 0.95)}${stop(0.45, 'oklch(0.74 0.12 70)', 0.6)}${stop(1, 'oklch(0.6 0.1 60)', 0)}</radialGradient>
        <radialGradient id="tornado-flash" cx="0.42" cy="0.55" r="0.6">${stop(0, 'oklch(0.95 0.05 290)', 0.85)}${stop(1, 'oklch(0.95 0.05 290)', 0.1)}</radialGradient>
        <radialGradient id="tornado-green">${stop(0, 'oklch(0.66 0.11 160)', 0.3)}${stop(0.6, 'oklch(0.66 0.11 160)', 0.1)}${stop(1, 'oklch(0.66 0.11 160)', 0)}</radialGradient>
        <filter id="tornado-hb" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2"/></filter>
        <clipPath id="tornado-cc"><path d="${SHELF}"/></clipPath>
      </defs>
      <ellipse cx="64" cy="${f((34 + G.ground) / 2 - 6)}" rx="50" ry="46" fill="url(#tornado-green)"/>
      <ellipse class="haze" fill="url(#tornado-dust)" filter="url(#tornado-hb)"/>
      <g class="grit-b"></g>
      <g class="back" fill="none" stroke-linecap="round"></g>
      <path class="body" fill="url(#tornado-body)" opacity="0.82"/>
      <path class="body" fill="url(#tornado-lit)"/>
      <g class="front" fill="none" stroke-linecap="round"></g>
      <g class="dash" fill="none" stroke-linecap="round"></g>
      <path class="body" fill="none" stroke="url(#tornado-rim)" stroke-width="2" stroke-linejoin="round"/>
      <g class="grit-f"></g>
      <path d="${TOWER}" fill="url(#tornado-tower)"/><path d="${TOWER}" fill="url(#tornado-lit)"/><path d="${TOWER}" fill="none" stroke="url(#tornado-rim)" stroke-width="2" stroke-linejoin="round"/>
      <path d="${SHELF}" fill="url(#tornado-cloud)"/>
      <g clip-path="url(#tornado-cc)">${[0, 1, 2].map(i => { const rx = 16 + i * 11; return `<ellipse class="band" cx="64" cy="40" rx="${rx}" ry="${f(rx * TILT)}" fill="none" stroke="oklch(0.7 0.06 175)" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="${10 + i * 4} ${8 + i * 3}" opacity="${f(0.24 - i * 0.05)}"/>`; }).join('')}</g>
      <path d="${SHELF}" fill="url(#tornado-sun)"/>
      <path class="flash" d="${SHELF}" fill="url(#tornado-flash)" opacity="0"/>
      <path d="${SHELF}" fill="url(#tornado-lit)"/>
      <path d="${SHELF}" fill="none" stroke="url(#tornado-rim)" stroke-width="2" stroke-linejoin="round"/>`;
    const q = s => root.querySelector(s);
    const backG = q('.back'), frontG = q('.front'), dashG = q('.dash'), gritB = q('.grit-b'), gritF = q('.grit-f');
    const bodyEls = root.querySelectorAll('.body'), bandEls = [...root.querySelectorAll('.band')], haze = q('.haze'), flash = q('.flash');
    const strands = Array.from({ length: 22 }, (_, i) => ({
      a0: (i / 22) * 2 * PI + hash(i) * 0.4, w: 0.6 + hash(i + 50) * 0.7, o: 0.22 + hash(i + 90) * 0.4, turns: 1.6 + hash(i + 7) * 0.9,
      back: el('path', { stroke: 'oklch(0.6 0.04 220)', 'stroke-width': 0.7, opacity: 0.35 }, backG),
      front: el('path', { stroke: 'url(#tornado-strand)', 'stroke-width': f(0.55 + 0.5 * hash(i + 50)) }, frontG),
      dash: el('path', { stroke: '#fff', 'stroke-width': 1.1, 'stroke-dasharray': '3 11' }, dashG),
    }));
    const GRIT = ['oklch(0.88 0.13 86)', 'oklch(0.5 0.07 55)', 'oklch(0.76 0.12 75)'];
    const grit = Array.from({ length: 18 }, (_, i) => {
      const s = 1.3 + hash(i + 500) * 1.4;
      return { rho: 6 + hash(i + 200) * 16, h: hash(i + 300) ** 1.6 * 14, a0: hash(i + 400) * 2 * PI, s, el: el('rect', { width: f(s * 1.6), height: f(s), rx: f(s * 0.3), fill: GRIT[i % 3] }, gritF) };
    });
    const st = { x: G.rest, xTo: G.rest, touch: 1, touchTo: 1, spin: 0, spinTo: 0, phase: 0, flow: 0, wob: 0, wobTo: 0, t: 0, live: false, fl: 0, flT: -9, next: 0 };
    const draw = () => {
      const fy = G.ground - (1 - st.touch) * 20, bow = -(st.x - G.top[0]) * 0.4 + st.wob * sin(st.t * 1.3) * 4;
      const core = t => { const s = t * t * (3 - 2 * t); return [G.top[0] + (st.x - G.top[0]) * s + bow * sin(PI * t), G.top[1] + (fy - G.top[1]) * t]; };
      const rad = t => G.r1 + (G.r0 - G.r1) * Math.pow(1 - t, 2.4);
      // The body: the funnel's outline around the core.
      const L = [], R = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12, c = core(t), r = rad(t); L.push([c[0] - r, c[1]]); R.push([c[0] + r, c[1]]); }
      const b = L[12], c = R[12];
      const d = spline(L) + `Q${f((b[0] + c[0]) / 2)} ${f(b[1] + 2)} ${f(c[0])} ${f(c[1])}` + spline(R.reverse(), false) + 'Z';
      bodyEls.forEach(e => e.setAttribute('d', d));
      // Each strand splits into a near part and a far part.
      for (const s of strands) {
        let dF = '', dB = '', penF = false, penB = false;
        for (let i = 0; i <= STEPS; i++) {
          const t = i / STEPS, cc = core(t), r = rad(t) * (0.92 + 0.08 * s.w);
          const a = s.a0 + st.phase * (1 + 2.2 * t) + 2 * PI * s.turns * t, z = r * sin(a);
          const pt = `${f(cc[0] + r * cos(a))} ${f(cc[1] + z * TILT)}`;
          if (z >= 0) { dF += (penF ? 'L' : 'M') + pt; penF = true; penB = false; } else { dB += (penB ? 'L' : 'M') + pt; penB = true; penF = false; }
        }
        s.front.setAttribute('d', dF); s.dash.setAttribute('d', dF); s.back.setAttribute('d', dB);
        s.front.setAttribute('opacity', f(s.o * (0.55 + 0.45 * st.touch)));
        // Dashes run up the strands: the air rises in the funnel.
        s.dash.setAttribute('stroke-dashoffset', f(st.flow + s.a0 * 6));
        s.dash.setAttribute('opacity', f(0.75 * st.spin * s.o));
      }
      // Grit orbits the foot; the far half sits behind the funnel.
      const foot = core(1);
      for (const p of grit) {
        const a = p.a0 + st.phase * (2.6 - p.rho / 22), z = p.rho * sin(a), x = foot[0] + p.rho * cos(a), y = fy - p.h * (0.6 + 0.4 * st.spin) + z * TILT;
        const parent = z >= 0 ? gritF : gritB;
        if (p.el.parentNode !== parent) parent.appendChild(p.el);
        p.el.setAttribute('x', f(x - p.s * 0.8)); p.el.setAttribute('y', f(y - p.s * 0.5));
        p.el.setAttribute('transform', `rotate(${f((a * 360) / PI)} ${f(x)} ${f(y)})`);
        p.el.setAttribute('opacity', f(st.touch * (0.25 + 0.75 * st.spin) * (0.55 + 0.45 * hash(p.a0))));
      }
      haze.setAttribute('cx', f(foot[0])); haze.setAttribute('cy', f(fy - 3));
      haze.setAttribute('rx', f(24 + 8 * st.spin)); haze.setAttribute('ry', f(10 + 5 * st.spin));
      haze.setAttribute('opacity', f(st.touch * (0.8 + 0.2 * st.spin)));
      // The cloud's bands turn about the funnel's top.
      bandEls.forEach((e, i) => e.setAttribute('stroke-dashoffset', f(-st.phase * (14 - i * 3))));
      flash.setAttribute('opacity', f(st.fl));
    };
    let on = false, demo = null;
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.t || time));
      st.t = time;
      st.x += (st.xTo - st.x) * 0.08;
      st.touch += (st.touchTo - st.touch) * 0.08;
      st.spin += (st.spinTo - st.spin) * 0.05;
      st.wob += (st.wobTo - st.wob) * 0.05;
      st.phase += dt * 2.6 * st.spin;
      st.flow += dt * 26 * st.spin;
      // Lightning flickers in the cloud now and then while the twister is live.
      if (st.live && time > st.next) { st.flT = time; st.next = time + 1.6 + 2.4 * Math.random(); }
      const ft = time - st.flT;
      st.fl = ft < 0.5 ? Math.exp(-ft * 7) * (0.55 + 0.45 * (sin(ft * 55) > 0 ? 1 : 0.2)) : 0;
      draw();
      // The ticker lets go once the twister rests: an idle menu does no work.
      if (!st.live && Math.abs(st.x - G.rest) + Math.abs(1 - st.touch) + st.spin + st.wob + st.fl < 0.02) {
        Object.assign(st, { x: G.rest, touch: 1, spin: 0, wob: 0, fl: 0 }); draw();
        on = false; gsap.ticker.remove(tick);
      }
    };
    const start = () => { if (!on) { on = true; gsap.ticker.add(tick); } };
    draw();
    toys.tornado = {
      // With no pointer, the foot wanders across the ground.
      enter(p) {
        st.live = true; st.spinTo = 1; st.wobTo = 1; st.next = gsap.ticker.time + 0.5; start();
        if (p) { toys.tornado.move(p); return; }
        const w = { a: 0 };
        demo = gsap.to(w, { a: 2 * PI, duration: 4.2, repeat: -1, ease: 'none', onUpdate: () => { st.xTo = G.rest - 6 + 18 * sin(w.a); } });
      },
      // x drags the foot; a pointer high in the tile lifts the rope off the ground.
      move(p) {
        if (!p || demo) return;
        st.xTo = clamp(p[0], G.range[0], G.range[1]);
        st.touchTo = clamp((p[1] - G.lift[0]) / (G.lift[1] - G.lift[0]), 0, 1);
      },
      leave() { demo?.kill(); demo = null; st.live = false; st.xTo = G.rest; st.touchTo = 1; st.spinTo = 0; st.wobTo = 0; start(); },
      // The Lab plays the demo on hover and lets go on leave.
      play() { toys.tornado.enter(null); return { kill() {} }; },
      rest() { toys.tornado.leave(); },
    };
  }
  return toys["tornado"];
}
