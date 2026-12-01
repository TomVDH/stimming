// Menu icon: chladni. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { el, d, $, toys, kit } = context(svg, 'chladni');
  // Grains sit on one nodal figure and travel to another.
  const along = (n, f) => Array.from({ length: n }, (_, k) => f((k + 0.5) / n));
  // Chladni plate: dark steel on its driver; gold sand flows between five nodal figures (icon spike chladni-1, A).
  {
    const { f, poly, lg, blur, light, body, clock, hook } = kit;
    const svg = $('chladni').querySelector('svg'), u = 'chl-';
    const { sin, cos, PI } = Math;
    const rng = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const STEEL = [[0, 'oklch(0.24 0.05 272)'], [0.55, 'oklch(0.3 0.06 282)'], [1, 'oklch(0.4 0.08 296)']];
    const WARM = 'oklch(0.78 0.07 55)', COOL = 'oklch(0.7 0.12 215)';
    const SAND = [[0, 'oklch(0.92 0.12 88)'], [1, 'oklch(0.8 0.15 74)']];
    const SAND_SHADE = 'oklch(0.36 0.08 48)', GRAIN = 'oklch(0.9 0.13 84)';
    const EDGE = [[0, 'oklch(0.82 0.03 255)'], [0.45, 'oklch(0.6 0.04 262)'], [1, 'oklch(0.34 0.04 272)']];
    const mode = (n, m, s = 1) => (pu, pv) => cos(n * PI * pu) * cos(m * PI * pv) + s * cos(m * PI * pu) * cos(n * PI * pv);
    const FIGS = [mode(0, 2), mode(1, 3, -1), mode(2, 4), mode(2, 5), mode(3, 5)];
    const REST = 2, N = 36;
    const GRIDS = FIGS.map(F => { const g = new Float32Array((N + 1) * (N + 1)); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) g[j * (N + 1) + i] = F(i / N, j / N); return g; });
    const contour = g => {
      const W = N + 1, segs = [], at = (i, j) => g[j * W + i], cut = (a, b) => a / (a - b);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), dd = at(i, j + 1);
        const k = (a > 0) | ((b > 0) << 1) | ((c > 0) << 2) | ((dd > 0) << 3);
        if (k === 0 || k === 15) continue;
        const E = [() => [(i + cut(a, b)) / N, j / N], () => [(i + 1) / N, (j + cut(b, c)) / N], () => [(i + 1 - cut(c, dd)) / N, (j + 1) / N], () => [i / N, (j + 1 - cut(dd, a)) / N]];
        const ctr = a + b + c + dd > 0;
        const T = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: ctr ? [[0, 1], [2, 3]] : [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[0, 2]], 10: ctr ? [[3, 0], [1, 2]] : [[0, 1], [2, 3]], 11: [[1, 2]], 12: [[1, 3]], 13: [[0, 1]], 14: [[3, 0]] }[k];
        for (const [p, q] of T) segs.push([E[p](), E[q]()]);
      }
      return segs;
    };
    const chain = segs => {
      const key = p => `${Math.round(p[0] * 4000)},${Math.round(p[1] * 4000)}`, ends = new Map(), used = new Uint8Array(segs.length), out = [];
      segs.forEach((s, i) => s.forEach((p, e) => { const k = key(p); (ends.get(k) || ends.set(k, []).get(k)).push([i, e]); }));
      const next = (p, from) => (ends.get(key(p)) || []).find(([i]) => i !== from && !used[i]);
      segs.forEach((s, i) => {
        if (used[i]) return;
        used[i] = 1;
        const line = [s[0], s[1]];
        for (const dir of [1, 0]) {
          let tip = dir ? line[line.length - 1] : line[0], from = i, n;
          while ((n = next(tip, from))) { used[n[0]] = 1; from = n[0]; tip = segs[n[0]][1 - n[1]]; dir ? line.push(tip) : line.unshift(tip); }
        }
        out.push(line);
      });
      return out;
    };
    const blendGrid = w => { const g = new Float32Array((N + 1) * (N + 1)); w.forEach((k, m) => { if (k > 1e-3) { const G = GRIDS[m]; for (let i = 0; i < g.length; i++) g[i] += k * G[i]; } }); return g; };
    const curve = (pts, P) => {
      const q = pts.map(([pu, pv]) => P(pu, pv));
      if (q.length < 3) return `M${f(q[0][0])} ${f(q[0][1])}L${f(q[q.length - 1][0])} ${f(q[q.length - 1][1])}`;
      let out = `M${f(q[0][0])} ${f(q[0][1])}`;
      for (let i = 1; i < q.length - 1; i++) out += `Q${f(q[i][0])} ${f(q[i][1])} ${f((q[i][0] + q[i + 1][0]) / 2)} ${f((q[i][1] + q[i + 1][1]) / 2)}`;
      return out + `L${f(q[q.length - 1][0])} ${f(q[q.length - 1][1])}`;
    };
    const EL = 0.62, CAM = 3.6, AS = 96, ACX = 64, ACY = 50, THK = 0.05, POST = 0.52, FOOT = 0.21, FOOT_H = 0.22, BAND = 0.05;
    const proj = (x, y, z) => { const dd = CAM - (y * sin(EL) + z * cos(EL)), k = (AS * CAM) / dd; return [ACX + x * k, ACY - (y * cos(EL) - z * sin(EL)) * k]; };
    const PA = (pu, pv) => proj(pu - 0.5, 0, pv - 0.5);
    const ringC = (y, r, n = 40) => Array.from({ length: n }, (_, i) => proj(r * cos((i / n) * 2 * PI), y, r * sin((i / n) * 2 * PI)));
    const cyl = (y0, y1, r) => {
      const top = ringC(y0, r), bot = ringC(y1, r);
      const L = top.reduce((a, p) => (p[0] < a[0] ? p : a)), R = top.reduce((a, p) => (p[0] > a[0] ? p : a));
      const nearBot = bot.filter((_, i) => sin((i / 40) * 2 * PI) >= 0).sort((p, q) => q[0] - p[0]);
      const farTop = top.filter((_, i) => sin((i / 40) * 2 * PI) <= 0).sort((p, q) => p[0] - q[0]);
      return poly([[L[0], L[1]], ...farTop, [R[0], R[1]], [R[0], R[1] + (bot[0][1] - top[0][1])], ...nearBot, [L[0], L[1] + (bot[0][1] - top[0][1])]]);
    };
    const A_TOP = [PA(0, 0), PA(1, 0), PA(1, 1), PA(0, 1)];
    const A_FRONT = [PA(0, 1), PA(1, 1), proj(0.5, -THK, 0.5), proj(-0.5, -THK, 0.5)];
    const streak = (u0, u1) => poly([PA(u0, 0), PA(u1, 0), PA(u1, 1), PA(u0, 1)]);
    const foot = cyl(-POST, -POST - FOOT_H, FOOT), footTop = poly(ringC(-POST, FOOT)), post = cyl(-THK, -POST, 0.05), band = cyl(-POST, -POST - BAND, FOOT), bolt = proj(0, 0, 0);
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}hb`, 3)}${lg(`${u}steel`, STEEL)}${lg(`${u}sand`, SAND)}
        ${lg(`${u}edge`, EDGE, 'x1="0" y1="0" x2="1" y2="0"')}
        ${lg(`${u}warm`, [[0, WARM, 0], [0.5, WARM, 0.68], [1, WARM, 0]], 'x1="0" y1="0" x2="1" y2="0"')}
        ${lg(`${u}cool`, [[0, COOL, 0], [0.5, COOL, 0.72], [1, COOL, 0]], 'x1="0" y1="0" x2="1" y2="0"')}
        ${lg(`${u}iron`, [[0, 'oklch(0.42 0.03 275)'], [0.5, 'oklch(0.26 0.03 278)'], [1, 'oklch(0.18 0.03 280)']], 'x1="0" y1="0" x2="1" y2="0"')}
        ${lg(`${u}brass`, [[0, 'oklch(0.86 0.11 88)'], [0.4, 'oklch(0.74 0.13 78)'], [1, 'oklch(0.45 0.1 65)']], 'x1="0" y1="0" x2="1" y2="0"')}
        ${lg(`${u}chrome`, [[0, 'oklch(0.5 0.02 270)'], [0.35, 'oklch(0.85 0.02 260)'], [1, 'oklch(0.3 0.02 275)']], 'x1="0" y1="0" x2="1" y2="0"')}
        <clipPath id="${u}pc"><path d="${poly(A_TOP)}"/></clipPath></defs>
      <ellipse class="halo" cx="${ACX}" cy="${f(ringC(-POST - FOOT_H, FOOT)[10][1] + 1)}" rx="${f(FOOT * AS * 1.25)}" ry="7" fill="oklch(0.05 0.01 290)" opacity="0.6" filter="url(#${u}hb)"/>
      ${body(foot, u, 'iron')}<path d="${band}" fill="url(#${u}brass)"/><path d="${footTop}" fill="oklch(0.2 0.03 278)"/>
      <ellipse cx="${ACX}" cy="${f(proj(0, -POST, 0)[1])}" rx="${f(FOOT * AS * 0.55)}" ry="${f(FOOT * AS * 0.55 * 0.5)}" fill="oklch(0.3 0.03 276)"/>
      <path d="${footTop}" fill="url(#${u}lit)"/>
      <g class="buzz">${body(post, u, 'chrome')}<path d="${poly(A_FRONT)}" fill="url(#${u}edge)"/><path d="${poly(A_TOP)}" fill="url(#${u}steel)"/>
        <g clip-path="url(#${u}pc)"><path d="${streak(0.14, 0.42)}" fill="url(#${u}warm)"/><path d="${streak(0.68, 0.9)}" fill="url(#${u}cool)"/>
          <ellipse cx="${f(bolt[0])}" cy="${f(bolt[1])}" rx="4" ry="${f(4 * sin(EL) * 1.05)}" fill="oklch(0.18 0.03 272)"/>
          <ellipse cx="${f(bolt[0])}" cy="${f(bolt[1] - 0.6)}" rx="2.2" ry="${f(2.2 * sin(EL))}" fill="oklch(0.62 0.03 265)"/>
          <path class="sand" fill="none" stroke="${SAND_SHADE}" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 1.34)" opacity="0.85"/>
          <path class="sand" fill="none" stroke="url(#${u}sand)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
        <path d="${poly(A_TOP)}" fill="url(#${u}lit)"/><path d="${poly(A_TOP)}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>
        <g class="grains"></g></g>`;
    const sandEls = [...svg.querySelectorAll('.sand')], buzz = svg.querySelector('.buzz'), grainsG = svg.querySelector('.grains'), r = rng(7);
    const grains = Array.from({ length: 10 }, (_, i) => ({ el: el('rect', { width: 3.4, height: 3, rx: 1.4, fill: GRAIN }, grainsG), ph: i / 10, at: [0.5, 0.5], last: 1 }));
    const st = { w: FIGS.map((_, i) => +(i === REST)), to: REST, live: false, act: 0, amp: 0, t: 0 };
    let lines = chain(contour(GRIDS[REST]));
    const draw = () => { const dp = lines.filter(l => l.length > 1).map(l => curve(l, PA)).join(''); sandEls.forEach(e => e.setAttribute('d', dp)); };
    const hop = time => {
      const pool = lines.filter(l => l.length > 2);
      for (const p of grains) {
        const ph = (time * 2.2 + p.ph) % 1;
        if (ph < p.last && pool.length) { const l = pool[Math.floor(r() * pool.length)], a = l[Math.floor(r() * l.length)]; p.at = [a[0] + (r() - 0.5) * 0.08, a[1] + (r() - 0.5) * 0.08]; }
        p.last = ph;
        const [x, y] = PA(p.at[0], p.at[1]), h = sin(PI * ph) * 6;
        p.el.setAttribute('x', f(x - 1.7)); p.el.setAttribute('y', f(y - h - 1.5)); p.el.setAttribute('opacity', f(Math.min(1, st.act * 3) * sin(PI * ph)));
      }
    };
    const lp = clock(time => {
      const dt = Math.min(0.1, time - (st.t || time)); st.t = time;
      let moved = 0;
      st.w = st.w.map((k, i) => { const n = k + ((i === st.to ? 1 : 0) - k) * Math.min(1, dt * 3.2); moved += Math.abs(n - k); return n; });
      st.act += (Math.min(1, moved / Math.max(dt, 1e-3) * 0.35) - st.act) * 0.25;
      st.amp += ((st.live ? 1 : 0) - st.amp) * 0.12;
      if (moved > 1e-4) lines = chain(contour(blendGrid(st.w)));
      buzz.setAttribute('transform', `translate(0 ${f((Math.round(time * 30) % 2 ? 0.35 : -0.35) * st.amp)})`);
      hop(time); draw();
      if (!st.live && moved < 1e-4 && st.act < 0.01 && st.amp < 0.01) {
        st.w = FIGS.map((_, i) => +(i === st.to)); st.act = 0; st.amp = 0;
        lines = chain(contour(GRIDS[st.to])); buzz.removeAttribute('transform');
        grains.forEach(p => p.el.setAttribute('opacity', 0)); draw(); lp.stop();
      }
    });
    grains.forEach(p => p.el.setAttribute('opacity', 0)); draw();
    const x0 = A_TOP[3][0], x1 = A_TOP[2][0];
    const pick = p => { if (p) st.to = Math.max(0, Math.min(FIGS.length - 1, Math.floor(((p[0] - x0) / (x1 - x0)) * FIGS.length))); };
    hook('chladni', { enter(p) { st.live = true; lp.start(); if (p) pick(p); else st.to = 3; }, move: pick, leave() { st.live = false; st.to = REST; lp.start(); } });
  }
  return toys["chladni"];
}
