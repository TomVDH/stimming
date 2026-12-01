// Menu icon: magnet. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'magnet');
  // Magnet balls: a square pyramid of fourteen anodised balls (icon spike magnet-1, A).
  {
    const { f, clamp, lg, rg, blur, light, clock, hook } = kit;
    const svg = $('magnet').querySelector('svg'), u = 'mag-';
    const { sin, cos, PI, hypot, atan2, abs } = Math;
    const CU = 'oklch(0.64 0.16 48)', BL = 'oklch(0.54 0.16 258)', CUT = 'oklch(0.2 0.03 265)';
    const WARM = 'oklch(0.7 0.17 45)', COOL = 'oklch(0.64 0.16 258)';
    const N0 = (() => { const v = [0.9, -0.32, 0.34], m = hypot(...v); return v.map(c => c / m); })();
    const PILE = [];
    for (let k = 0; k < 3; k++) {
      const m = 3 - k;
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) PILE.push({ w: [2 * i - (m - 1), 1 + k * Math.SQRT2, 2 * j - (m - 1)], k });
    }
    const g = { r: 14, o: [64, 84], yaw: 0.42, pitch: 0.4, lift: 12, demo: [96, 24], glow: { rx: 30, d: 28, o0: 0.45, o1: 0.9 } };
    const cy = cos(g.yaw), sy = sin(g.yaw), cp = cos(g.pitch), sp = sin(g.pitch);
    const cam = p => { const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy; return [g.o[0] + g.r * x, g.o[1] + g.r * (-p[1] * cp + z * sp), z * cp + p[1] * sp]; };
    const bList = PILE.map(b => { const s = cam(b.w); return { x: s[0], y: s[1], d: s[2], k: b.k }; }).sort((a, b) => a.d - b.d);
    const pts = bList.flatMap(b => [[b.x - g.r, b.y - g.r], [b.x + g.r, b.y + g.r]]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    svg.dataset.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)].map(f).join(' ');
    const centre = cam([0, 0, 0]), sq = sin(g.pitch);
    const capPaths = (r, n) => {
      const th = atan2(n[1], n[0]), c = n[2] / hypot(...n), eu = [cos(th), sin(th)], ev = [-sin(th), cos(th)];
      const P = (a, b) => `${f(a * eu[0] + b * ev[0])} ${f(a * eu[1] + b * ev[1])}`;
      const cut = `M${P(0, -r)}A${f(r * abs(c))} ${r} ${f((th * 180) / PI)} 0 ${c > 0 ? 0 : 1} ${P(0, r)}`;
      return { cut, cap: `${cut}A${r} ${r} 0 0 0 ${P(0, -r)}Z` };
    };
    const r = g.r;
    const ballMarkup = `<g class="ball"><circle r="${r}" fill="${BL}"/><path class="cap" fill="${CU}"/><path class="cut" fill="none" stroke="${CUT}" stroke-width="${f(r * 0.16)}" stroke-linecap="round"/><circle r="${r}" fill="url(#${u}metal)"/><circle r="${r}" fill="url(#${u}edge)"/><circle r="${r}" fill="url(#${u}lit)"/><ellipse cx="${f(-0.36 * r)}" cy="${f(-0.44 * r)}" rx="${f(0.27 * r)}" ry="${f(0.15 * r)}" transform="rotate(-38 ${f(-0.36 * r)} ${f(-0.44 * r)})" fill="#fff" opacity="0.82"/><circle r="${f(r - 0.5)}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/></g>`;
    svg.innerHTML = `<defs>${light(u)}
        ${lg(`${u}metal`, [[0, '#fff', 0.24], [0.42, '#fff', 0], [0.62, '#000', 0.1], [1, '#000', 0.42]])}
        ${rg(`${u}edge`, [[0, '#000', 0], [0.72, '#000', 0], [1, '#000', 0.5]], 'cx="0.45" cy="0.42" r="0.58"')}
        ${rg(`${u}warm`, [[0, WARM, 1], [0.45, WARM, 0.55], [1, WARM, 0]])}
        ${rg(`${u}cool`, [[0, COOL, 1], [0.45, COOL, 0.55], [1, COOL, 0]])}
        ${rg(`${u}shade`, [[0, 'oklch(0.06 0.01 270)', 0.85], [1, 'oklch(0.06 0.01 270)', 0]])}
        ${blur(`${u}soft`, 2.4)}</defs>
      <g filter="url(#${u}soft)"><ellipse class="cool" rx="${g.glow.rx}" ry="${f(g.glow.rx * sq)}" fill="url(#${u}cool)"/><ellipse class="warm" rx="${g.glow.rx}" ry="${f(g.glow.rx * sq)}" fill="url(#${u}warm)"/></g>
      <ellipse cx="${f(centre[0])}" cy="${f(centre[1] + 2)}" rx="${f(r * 3.9)}" ry="${f(r * 3.9 * sq)}" fill="url(#${u}shade)" filter="url(#${u}soft)"/>
      ${bList.map(() => ballMarkup).join('')}`;
    const els = [...svg.querySelectorAll('.ball')];
    const balls = bList.map((b, i) => ({ e: els[i], cap: els[i].querySelector('.cap'), cut: els[i].querySelector('.cut'), b, n: [...N0], v: [0, 0, 0], o: [0, 0], ov: [0, 0] }));
    const apex = balls.find(B => B.b.k === 2), warm = svg.querySelector('.warm'), cool = svg.querySelector('.cool');
    const st = { p: null, live: false, e: 0 };
    const draw = () => {
      let mx = 0, my = 0;
      for (const B of balls) {
        const s = capPaths(r, B.n);
        B.cap.setAttribute('d', s.cap); B.cut.setAttribute('d', s.cut);
        B.e.setAttribute('transform', `translate(${f(B.b.x + B.o[0])} ${f(B.b.y + B.o[1])})`);
        const m = hypot(B.n[0], B.n[1]) || 1;
        mx += B.n[0] / m; my += B.n[1] / m;
      }
      mx /= balls.length; my /= balls.length;
      const dist = g.glow.d * (1 + 0.25 * st.e), op = f(g.glow.o0 + (g.glow.o1 - g.glow.o0) * st.e);
      warm.setAttribute('transform', `translate(${f(centre[0] + mx * dist)} ${f(centre[1] + my * dist * sq)})`);
      cool.setAttribute('transform', `translate(${f(centre[0] - mx * dist)} ${f(centre[1] - my * dist * sq)})`);
      warm.setAttribute('opacity', op); cool.setAttribute('opacity', op);
    };
    const lp = clock(() => {
      st.e += ((st.live ? 1 : 0) - st.e) * 0.1;
      let busy = abs((st.live ? 1 : 0) - st.e) > 0.01;
      for (const B of balls) {
        let t = N0, k = 0.16, to = [0, 0];
        if (st.live && st.p) {
          const dx = st.p[0] - B.b.x, dy = st.p[1] - B.b.y, dist = hypot(dx, dy) || 1, z = r * 1.6, m = hypot(dx, dy, z);
          t = [dx / m, dy / m, z / m];
          k = 0.22 - 0.12 * clamp(dist / (r * 7));
          const pull = B === apex ? Math.min(g.lift, dist * 0.32) : Math.min(r * 0.07 * (1 + B.b.k), dist * 0.03);
          to = [(dx / dist) * pull, Math.min((dy / dist) * pull, B === apex ? 0 : pull)];
        }
        for (let i = 0; i < 3; i++) { B.v[i] = B.v[i] * 0.74 + (t[i] - B.n[i]) * k; B.n[i] += B.v[i]; }
        for (let i = 0; i < 2; i++) { B.ov[i] = B.ov[i] * 0.7 + (to[i] - B.o[i]) * 0.15; B.o[i] += B.ov[i]; }
        if (abs(B.v[0]) + abs(B.v[1]) + abs(B.v[2]) + abs(B.ov[0]) + abs(B.ov[1]) + abs(t[0] - B.n[0]) + abs(t[1] - B.n[1]) + abs(t[2] - B.n[2]) + abs(to[0] - B.o[0]) + abs(to[1] - B.o[1]) > 0.004) busy = true;
      }
      draw();
      if (!st.live && !busy) { st.e = 0; for (const B of balls) { B.n = [...N0]; B.v = [0, 0, 0]; B.o = [0, 0]; B.ov = [0, 0]; } draw(); lp.stop(); }
    });
    draw();
    hook('magnet', { enter(p) { st.live = true; st.p = p || g.demo; lp.start(); }, move(p) { if (p) st.p = p; }, leave() { st.live = false; lp.start(); } });
  }
  return toys["magnet"];
}
