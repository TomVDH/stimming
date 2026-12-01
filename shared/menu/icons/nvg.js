// Menu icon: nvg. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"12 8 96 88"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'nvg');
  // Night vision (a@nvg-1): dual-tube goggles 3D model; pointer wakes phosphor glow, IR lamp, strobe and aim.
  {
    const { f, poly, lg, rg, blur, light, clock, hook } = kit;
    const svg = $('nvg').querySelector('svg'), u = 'nvg-';
    const AIM_L = 30, REST = [-6, 9.5], NSEG = 72, GREEN = 'oklch(0.8 0.2 140)';
    const squash = v => { const l = Math.hypot(v[0], v[1]), a = Math.atan2(v[1], v[0]); return { c: Math.cos(a), s: Math.sin(a), k: Math.sqrt(Math.max(0.25, 1 - (l / AIM_L) ** 2)) }; };
    const sq = (q, x, y) => { const s = (x * q.c + y * q.s) * q.k, w = -x * q.s + y * q.c; return [s * q.c - w * q.s, s * q.s + w * q.c]; };
    const ringPts = r => Array.from({ length: NSEG }, (_, i) => { const t = (i / NSEG) * Math.PI * 2; return [r * Math.cos(t), r * Math.sin(t)]; });
    const rrectPts = (w, h, r) => {
      const pts = [], cs = [[w / 2 - r, h / 2 - r], [-w / 2 + r, h / 2 - r], [-w / 2 + r, -h / 2 + r], [w / 2 - r, -h / 2 + r]];
      cs.forEach(([cx, cy], i) => { for (let j = 0; j <= 8; j++) { const t = ((i + j / 8) * Math.PI) / 2; pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } });
      return pts;
    };
    const place = (pts, c, q, v, d) => pts.map(([x, y]) => { const p = sq(q, x, y); return [c[0] + v[0] * d + p[0], c[1] + v[1] * d + p[1]]; });
    const hull = P => {
      const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const lo = [], up = [];
      for (const q of p) { while (lo.length >= 2 && cr(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); }
      for (const q of p.reverse()) { while (up.length >= 2 && cr(up.at(-2), up.at(-1), q) <= 0) up.pop(); up.push(q); }
      return lo.slice(0, -1).concat(up.slice(0, -1));
    };
    const side = (pts, c, q, v, d0, d1) => poly(hull(place(pts, c, q, v, d0).concat(place(pts, c, q, v, d1))));
    const face = (pts, c, q, v, d) => poly(place(pts, c, q, v, d));
    const TUBES = [[40, 64], [88, 64]];
    const BAR = ringPts(18.5), RING = ringPts(22.5), CELL = ringPts(17), GLASS = ringPts(16);
    const BRIDGE = { pts: rrectPts(50, 32, 10), c: [64, 52] };
    const ARM = { pts: rrectPts(24, 20, 6), c: [64, 31] };
    const KNOB = { pts: ringPts(5.6), c: [64, 31] };
    const SHOE = { pts: rrectPts(34, 11, 4), c: [64, 38] };
    const HEAD = { pts: rrectPts(38, 10, 4), c: [64, 19] };
    const EYE = ringPts(16.5), IR = { pts: ringPts(4.6), c: [64, 54] };
    const RIBS = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2 + 0.26);
    const P = (cls, fill, extra = '') => `<path class="${cls}" fill="${fill}"${extra}/>`;
    const B = (cls, fill) => `${P(cls, `url(#${u}${fill})`)}${P(cls, `url(#${u}lit)`)}${P(cls, 'none', ` stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"`)}`;
    const S = (cls, fill) => `${P(cls, `url(#${u}${fill})`)}${P(cls, 'none', ` stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"`)}`;
    const tube = i => `<g class="tube${i}">
        ${B(`t${i}bar`, 'side')}${S(`t${i}rs`, 'rub')}
        <clipPath id="${u}rc${i}"><path class="t${i}rs"/></clipPath>
        <path class="t${i}ribs" clip-path="url(#${u}rc${i})" fill="none" stroke="oklch(0.06 0.005 165)" stroke-width="3" opacity="0.9"/>
        ${B(`t${i}rf`, 'rface')}${P(`t${i}cell`, 'oklch(0.06 0.006 270)')}
        <clipPath id="${u}cl${i}"><path class="t${i}cell"/></clipPath>
        <g clip-path="url(#${u}cl${i})">
          ${P(`t${i}gl`, `url(#${u}glass)`)}
          <path class="t${i}coat" fill="none" stroke="${GREEN}" stroke-width="3.4" stroke-linecap="round"/>
          <path class="t${i}coat2" fill="none" stroke="oklch(0.7 0.14 300)" stroke-width="2.6" stroke-linecap="round" opacity="0.7"/>
          <ellipse class="t${i}glint" rx="5.4" ry="3.4" fill="#fff" opacity="0.5"/>
          <circle class="t${i}strobe" r="2" fill="oklch(0.98 0.06 130)" opacity="0"/>
        </g>
      </g>`;
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 3)}${blur(`${u}g`, 7)}${blur(`${u}g2`, 3.5)}
        ${lg(`${u}side`, [[0, 'oklch(0.24 0.01 165)'], [1, 'oklch(0.09 0.008 165)']])}
        ${lg(`${u}face`, [[0, 'oklch(0.34 0.012 165)'], [0.6, 'oklch(0.2 0.011 165)'], [1, 'oklch(0.13 0.01 165)']], 'x1="0.2" y1="0" x2="0.7" y2="1"')}
        ${lg(`${u}rub`, [[0, 'oklch(0.22 0.006 165)'], [1, 'oklch(0.08 0.005 165)']])}
        ${lg(`${u}rface`, [[0, 'oklch(0.3 0.008 165)'], [1, 'oklch(0.11 0.008 165)']], 'x1="0.2" y1="0" x2="0.7" y2="1"')}
        ${rg(`${u}glass`, [[0, 'oklch(0.34 0.1 285)'], [0.55, 'oklch(0.17 0.07 280)'], [1, 'oklch(0.07 0.02 275)']], 'cx="0.42" cy="0.38" r="0.62"')}
        ${rg(`${u}halo`, [[0, 'oklch(0.72 0.2 140)', 0.9], [0.5, 'oklch(0.6 0.18 140)', 0.35], [1, 'oklch(0.5 0.16 140)', 0]])}</defs>
      <ellipse cx="62" cy="104" rx="44" ry="4" fill="oklch(0.05 0.01 260)" opacity="0.55" filter="url(#${u}b)"/>
      <g class="spill" filter="url(#${u}g)">${TUBES.map((_, i) => `<circle class="sp${i}" r="19" fill="oklch(0.74 0.2 140)"/>`).join('')}</g>
      <ellipse class="halo" cx="64" cy="56" rx="62" ry="50" fill="url(#${u}halo)" opacity="0.2"/>
      ${TUBES.map((_, i) => S(`eye${i}`, 'rub')).join('')}
      ${S('head', 'side')}${B('headf', 'face')}
      ${S('arm', 'side')}${B('armf', 'face')}${S('knob', 'rub')}${B('knobf', 'rface')}
      ${S('brs', 'side')}${B('brf', 'face')}
      ${S('shoe', 'side')}${B('shoef', 'face')}
      ${P('irs', 'oklch(0.14 0.01 165)')}${P('irf', 'oklch(0.12 0.03 20)')}<circle class="irglow" r="3" fill="oklch(0.62 0.2 25)" opacity="0" filter="url(#${u}g2)"/>
      <g class="tubes">${tube(0)}${tube(1)}</g>`;
    const QA = c => [...svg.querySelectorAll('.' + c)];
    const set = (c, d) => QA(c).forEach(e => e.setAttribute('d', d));
    const tubesG = svg.querySelector('.tubes'), t0 = svg.querySelector('.tube0'), t1 = svg.querySelector('.tube1');
    const halo = svg.querySelector('.halo'), irg = svg.querySelector('.irglow');
    const sps = QA('sp0').concat(QA('sp1'));
    const draw = (v, k, time = 0) => {
      const q = squash(v);
      TUBES.forEach((c, i) => set(`eye${i}`, side(EYE, c, q, v, -0.75, 0)));
      set('head', side(HEAD.pts, HEAD.c, q, v, -0.95, -0.55)); set('headf', face(HEAD.pts, HEAD.c, q, v, -0.55));
      set('arm', side(ARM.pts, ARM.c, q, v, -0.6, -0.2)); set('armf', face(ARM.pts, ARM.c, q, v, -0.2));
      set('knob', side(KNOB.pts, KNOB.c, q, v, -0.2, 0.05)); set('knobf', face(KNOB.pts, KNOB.c, q, v, 0.05));
      set('brs', side(BRIDGE.pts, BRIDGE.c, q, v, 0, 0.5)); set('brf', face(BRIDGE.pts, BRIDGE.c, q, v, 0.5));
      set('shoe', side(SHOE.pts, SHOE.c, q, v, 0.2, 0.58)); set('shoef', face(SHOE.pts, SHOE.c, q, v, 0.58));
      set('irs', side(IR.pts, IR.c, q, v, 0.5, 0.66)); set('irf', face(IR.pts, IR.c, q, v, 0.66));
      const ir = place([[0, 0]], IR.c, q, v, 0.66)[0];
      irg.setAttribute('cx', f(ir[0])); irg.setAttribute('cy', f(ir[1])); irg.setAttribute('opacity', f(0.9 * k));
      if (v[0] < 0) tubesG.append(t1); else tubesG.append(t0);
      TUBES.forEach((c, i) => {
        set(`t${i}bar`, side(BAR, c, q, v, 0, 0.7));
        set(`t${i}rs`, side(RING, c, q, v, 0.62, 1));
        const rf = place(RING, c, q, v, 1);
        set(`t${i}rf`, poly(rf) + poly(place(CELL, c, q, v, 1).reverse()));
        set(`t${i}cell`, poly(place(CELL, c, q, v, 1)));
        set(`t${i}gl`, poly(place(GLASS, c, q, v, 0.86)));
        const al = Math.hypot(v[0], v[1]);
        const ribs = al < 1.5 ? '' : RIBS.map(t => {
          const n = [Math.cos(t), Math.sin(t)], w = sq(q, n[0], n[1]);
          if (w[0] * v[0] + w[1] * v[1] > -0.2 * al) return '';
          const a = place([[n[0] * 20, n[1] * 20]], c, q, v, 1)[0], b = place([[n[0] * 26, n[1] * 26]], c, q, v, 0.62)[0];
          return `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`;
        }).join('');
        set(`t${i}ribs`, ribs);
        const arc = (r, a0, a1) => { const pts = []; for (let j = 0; j <= 12; j++) { const t = a0 + ((a1 - a0) * j) / 12; pts.push([r * Math.cos(t), r * Math.sin(t)]); } return 'M' + place(pts, c, q, v, 0.86).map(p => `${f(p[0])} ${f(p[1])}`).join('L'); };
        set(`t${i}coat`, arc(12.2, 0.05, 1.45));
        set(`t${i}coat2`, arc(12.2, 3.5, 4.1));
        const gc = place([[-5.5, -6]], c, q, v, 0.86)[0];
        const gl = svg.querySelector(`.t${i}glint`);
        gl.setAttribute('cx', f(gc[0] - v[0] * 0.12)); gl.setAttribute('cy', f(gc[1] - v[1] * 0.12));
        gl.setAttribute('transform', `rotate(-30 ${f(gc[0])} ${f(gc[1])})`);
        const sc = place([[4, 3]], c, q, v, 0.86)[0], stb = svg.querySelector(`.t${i}strobe`);
        stb.setAttribute('cx', f(sc[0])); stb.setAttribute('cy', f(sc[1]));
        const blink = k > 0.6 && (time % 1) < 0.14;
        stb.setAttribute('opacity', blink ? '1' : '0'); stb.setAttribute('r', blink ? '3' : '2');
        QA(`t${i}coat`).forEach(e => e.setAttribute('opacity', f(0.75 + 0.25 * k)));
      });
      const br = 0.88 + 0.12 * Math.sin(time * 13) * Math.sin(time * 5.3);
      sps.forEach((s, j) => { const c = TUBES[j % 2], p = [c[0] - v[0] * 0.45, c[1] - v[1] * 0.45 - 4]; s.setAttribute('cx', f(p[0])); s.setAttribute('cy', f(p[1])); s.setAttribute('opacity', f((0.4 + 0.5 * k) * br)); });
      halo.setAttribute('opacity', f((0.34 + 0.32 * k) * br));
    };
    const st = { live: false, k: 0, v: [...REST], tv: [...REST], last: 0 };
    draw(st.v, 0);
    const clk = clock(time => {
      const dt = Math.min(0.05, time - (st.last || time));
      st.last = time;
      st.k = st.live ? Math.min(1, st.k + dt * 2.2) : Math.max(0, st.k - dt * 1.4);
      const tv = st.live ? st.tv : REST, e = Math.min(1, dt * 6);
      st.v = [st.v[0] + (tv[0] - st.v[0]) * e, st.v[1] + (tv[1] - st.v[1]) * e];
      draw(st.v, st.k, time);
      if (!st.live && st.k <= 0 && Math.hypot(st.v[0] - REST[0], st.v[1] - REST[1]) < 0.05) { st.last = 0; st.v = [...REST]; draw(st.v, 0); clk.stop(); }
    });
    const aim = p => {
      if (!p) { st.tv = [...REST]; return; }
      let x = (p[0] - 60) * 0.24, y = (p[1] - 58) * 0.24;
      const l = Math.hypot(x, y), m = 13;
      if (l > m) { x *= m / l; y *= m / l; }
      st.tv = [x, y];
    };
    hook('nvg', {
      enter(p) { aim(p); st.live = true; clk.start(); },
      move(p) { aim(p); },
      leave() { st.live = false; clk.start(); },
    }, { period: 4.2, at: a => [60 + 36 * Math.cos(a), 58 + 24 * Math.sin(a)] });
  }
  return toys["nvg"];
}
