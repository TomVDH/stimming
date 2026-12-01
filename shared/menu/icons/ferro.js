// Menu icon: ferro. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { d, $, toys, kit } = context(svg, 'ferro');
  // Ferrofluid: a dome of glossy black spikes in its own puddle (icon spike ferro-1, A).
  {
    const { f, clamp, lg, rg, blur, light, clock, hook } = kit;
    const svg = $('ferro').querySelector('svg'), u = 'ferro-';
    const { sin, cos, PI, hypot } = Math;
    const INK = [[0, 'oklch(0.4 0.018 252)'], [0.34, 'oklch(0.16 0.012 264)'], [1, 'oklch(0.06 0.01 270)']];
    const CYAN = 'oklch(0.82 0.12 210)', GLINT = 'oklch(0.97 0.02 215)';
    const P = p => `${f(p[0])} ${f(p[1])}`;
    const frame = (b, t, w) => {
      const dx = t[0] - b[0], dy = t[1] - b[1], l = hypot(dx, dy) || 1;
      let nx = -dy / l, ny = dx / l;
      if (nx + ny > 0) { nx = -nx; ny = -ny; }
      return (s, k) => [b[0] + dx * s + nx * w * k, b[1] + dy * s + ny * w * k];
    };
    const flank = (at, t, k) => `${P(at(0, 1.3 * k))}Q${P(at(0.05, 0.6 * k))} ${P(at(0.16, 0.46 * k))}Q${P(at(0.42, 0.27 * k))} ${P(t)}`;
    const flankBack = (at, k) => `Q${P(at(0.42, 0.27 * k))} ${P(at(0.16, 0.46 * k))}Q${P(at(0.05, 0.6 * k))} ${P(at(0, 1.3 * k))}`;
    const coneD = (b, t, w) => { const at = frame(b, t, w), l = hypot(t[0] - b[0], t[1] - b[1]) || 1, foot = -0.5 * Math.min(w, l * 0.4) / l; return `M${flank(at, t, 1)}${flankBack(at, -1)}Q${P(at(foot, 0))} ${P(at(0, 1.3))}Z`; };
    const rimD = (b, t, w) => `M${flank(frame(b, t, w), t, 1)}`;
    const glintD = (b, t, w) => { const at = frame(b, t, w); return `M${P(at(0.13, 0.5))}Q${P(at(0.42, 0.25))} ${P(at(0.88, 0.03))}Q${P(at(0.42, 0.07))} ${P(at(0.18, 0.14))}Z`; };
    const ringD = (b, t, w) => { const at = frame(b, t, w); return `M${P(at(0.08, -0.6))}Q${P(at(0.3, -0.36))} ${P(at(0.58, -0.14))}Q${P(at(0.3, -0.2))} ${P(at(0.14, -0.3))}Z`; };
    const PITCH = 0.3, CP = cos(PITCH), SN = sin(PITCH), A_BY = 86, RD = 44, H0 = 22, KT = 2, LAT = 18.5, ROT = 0.12;
    const pA = (x, y, z) => [64 + x, A_BY - y * CP + z * SN];
    const pts = [[0, 0]];
    for (let n = 1; n <= 2; n++) for (let side = 0; side < 6; side++) for (let j = 0; j < n; j++) {
      const a0 = side * PI / 3 + ROT, a1 = a0 + PI / 3, t = j / n;
      pts.push([(cos(a0) * (1 - t) + cos(a1) * t) * n * LAT, (sin(a0) * (1 - t) + sin(a1) * t) * n * LAT]);
    }
    const A_SPIKES = pts.map(([x, z]) => {
      const r = hypot(x, z), q = (r / RD) ** 2, h = H0 * Math.max(0, 1 - q) - 1;
      const near = Math.max(0, z) / RD, dx = (KT * x) / RD, dz = (KT * z * (z > 0 ? 0.45 : 1)) / RD, dl = hypot(dx, 1, dz);
      const L = 44 * (1 - 0.64 * q) * (1 - 0.42 * near);
      return { z, b: pA(x, h, z), t: pA(x + (dx / dl) * L, h + L / dl, z + (dz / dl) * L), w: (12 - 0.08 * r) * (1 - 0.2 * near) };
    }).filter(s => s.z < 26).sort((a, b) => a.z - b.z);
    const PR = 54, A_DOME = [64, A_BY - H0 * CP * 0.45];
    const PUDDLE_FRONT = `M${64 - PR} ${A_BY + 1}A${PR} ${f(PR * SN)} 0 0 0 ${64 + PR} ${A_BY + 1}`;
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 3)}${blur(`${u}g`, 2)}${blur(`${u}h`, 9)}
        ${lg(`${u}ink`, INK, 'x1="0" y1="0" x2="1" y2="1"')}
        ${rg(`${u}glow`, [[0, GLINT, 0.95], [0.3, CYAN, 0.6], [1, CYAN, 0]])}
        ${rg(`${u}halo`, [[0, CYAN, 0.32], [0.55, CYAN, 0.1], [1, CYAN, 0]])}
        ${rg(`${u}pool`, [[0, 'oklch(0.22 0.014 262)'], [1, 'oklch(0.09 0.01 270)']], 'cx="0.42" cy="0.3" r="0.75"')}</defs>
      <ellipse class="halo" cx="64" cy="${A_BY - 20}" rx="58" ry="40" fill="url(#${u}halo)"/>
      <ellipse cx="64" cy="${A_BY + 1}" rx="${PR}" ry="${f(PR * SN)}" fill="url(#${u}pool)"/>
      <ellipse cx="64" cy="${A_BY + 1}" rx="${PR}" ry="${f(PR * SN)}" fill="url(#${u}lit)"/>
      <path d="${PUDDLE_FRONT}" fill="none" stroke="${CYAN}" stroke-width="5" opacity="0.5" filter="url(#${u}g)"/>
      <path d="${PUDDLE_FRONT}" fill="none" stroke="${CYAN}" stroke-width="2.4"/>
      <ellipse cx="64" cy="${A_BY + 1}" rx="${PR}" ry="${f(PR * SN)}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>
      <ellipse cx="${A_DOME[0]}" cy="${f(A_DOME[1])}" rx="${f(RD * 0.96)}" ry="${f(RD * 0.96 * SN + H0 * CP * 0.6)}" fill="url(#${u}ink)"/>
      <ellipse cx="${A_DOME[0]}" cy="${f(A_DOME[1])}" rx="${f(RD * 0.96)}" ry="${f(RD * 0.96 * SN + H0 * CP * 0.6)}" fill="url(#${u}lit)" opacity="0.7"/>
      <path d="M30 ${A_BY + 4}Q64 ${A_BY + 19} 98 ${A_BY + 4}Q64 ${A_BY + 13} 30 ${A_BY + 4}Z" fill="${CYAN}" opacity="0.5"/>
      ${A_SPIKES.map(() => `<g class="sp"><path fill="url(#${u}ink)"/><path fill="url(#${u}lit)" opacity="0.35"/><path fill="${CYAN}" opacity="0.75"/><path fill="${GLINT}" opacity="0.82"/><path fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/></g>`).join('')}
      <path class="neck" fill="url(#${u}ink)" opacity="0"/>
      <g class="bead" opacity="0"><circle r="3.6" fill="url(#${u}ink)"/><circle r="3.6" fill="url(#${u}lit)"/><circle cx="-1.2" cy="-1.3" r="1.3" fill="${GLINT}"/></g>
      <circle class="glow" r="15" fill="url(#${u}glow)" opacity="0"/>`;
    const gs = [...svg.querySelectorAll('.sp')].map(g => [...g.children]);
    const glowEl = svg.querySelector('.glow'), beadEl = svg.querySelector('.bead'), neckEl = svg.querySelector('.neck');
    const st = A_SPIKES.map((o, i) => {
      const vx = o.t[0] - o.b[0], vy = o.t[1] - o.b[1], l = hypot(vx, vy);
      return { ...o, ux: vx / l, uy: vy / l, l, x: o.t[0], y: o.t[1], vx: 0, vy: 0, gx: o.t[0], gy: o.t[1], k: 150 + 70 * ((i * 7) % 5) / 4 };
    });
    gs.forEach((g, i) => {
      const side = clamp((A_SPIKES[i].b[0] - 64) / 46, -1, 1);
      g[3].setAttribute('opacity', f(0.58 - 0.34 * side));
      g[2].setAttribute('opacity', f(0.6 + 0.3 * side));
    });
    const home = [64, 22], m = { x: home[0], y: home[1], tx: home[0], ty: home[1], on: 0, live: false, last: 0 };
    const bead = { x: st[0].x, y: st[0].y, vx: 0, vy: 0, src: 0, out: false };
    const paint = () => {
      st.forEach((s, i) => {
        const t = [s.x, s.y], [bd, lt, rg0, gl, rm] = gs[i], dp = coneD(s.b, t, s.w);
        bd.setAttribute('d', dp); lt.setAttribute('d', dp); rm.setAttribute('d', rimD(s.b, t, s.w));
        rg0.setAttribute('d', ringD(s.b, t, s.w)); gl.setAttribute('d', glintD(s.b, t, s.w));
      });
      glowEl.setAttribute('cx', f(m.x)); glowEl.setAttribute('cy', f(m.y)); glowEl.setAttribute('opacity', f(m.on));
      const s = st[bead.src], gap = hypot(bead.x - s.x, bead.y - s.y);
      beadEl.setAttribute('transform', `translate(${f(bead.x)} ${f(bead.y)})`);
      beadEl.setAttribute('opacity', bead.out || gap > 1.5 ? 1 : 0);
      if (gap > 1.5 && gap < 13) {
        const w = 2.4 * (1 - gap / 13), nx = -(bead.y - s.y) / gap, ny = (bead.x - s.x) / gap;
        neckEl.setAttribute('d', `M${P([s.x + nx * w, s.y + ny * w])}L${P([bead.x + nx * 1.6, bead.y + ny * 1.6])}L${P([bead.x - nx * 1.6, bead.y - ny * 1.6])}L${P([s.x - nx * w, s.y - ny * w])}Z`);
        neckEl.setAttribute('opacity', 1);
      } else neckEl.setAttribute('opacity', 0);
    };
    const aimF = () => {
      let best = -1, bi = 0;
      st.forEach((s, i) => {
        const dx = m.x - s.b[0], dy = m.y - s.b[1], dl = hypot(dx, dy) || 1;
        const pull = m.on * clamp(1 - dl / 95), along = (1 + (dx * s.ux + dy * s.uy) / dl) / 2;
        const lean = 0.6 * pull, ax = s.ux * (1 - lean) + (dx / dl) * lean, ay = s.uy * (1 - lean) + (dy / dl) * lean, al = hypot(ax, ay) || 1;
        const len = Math.min(s.l * (1 + 0.12 * m.on + 0.75 * pull * along * along), Math.max(s.l, dl - 5));
        s.gx = s.b[0] + (ax / al) * len; s.gy = s.b[1] + (ay / al) * len;
        if (pull * along > best) { best = pull * along; bi = i; }
      });
      return [best, bi];
    };
    const lp = clock(time => {
      const dt = Math.min(0.05, time - (m.last || time));
      m.last = time;
      m.x += (m.tx - m.x) * Math.min(1, dt * 10); m.y += (m.ty - m.y) * Math.min(1, dt * 10);
      m.on += ((m.live ? 1 : 0) - m.on) * Math.min(1, dt * (m.live ? 5 : 3));
      const [best, bi] = aimF();
      let moving = Math.abs((m.live ? 1 : 0) - m.on) > 0.004;
      for (const s of st) {
        s.vx += (s.k * (s.gx - s.x) - 9 * s.vx) * dt; s.vy += (s.k * (s.gy - s.y) - 9 * s.vy) * dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (Math.abs(s.vx) + Math.abs(s.vy) > 0.05 || Math.abs(s.gx - s.x) + Math.abs(s.gy - s.y) > 0.03) moving = true;
      }
      const src = st[bead.src];
      if (!bead.out) {
        bead.src = bi; bead.x = st[bi].x; bead.y = st[bi].y; bead.vx = bead.vy = 0;
        if (m.live && best > 0.6 && hypot(m.x - st[bi].x, m.y - st[bi].y) < 12) bead.out = true;
      } else {
        const go = m.live && best > 0.45, tx = go ? m.x : src.x, ty = go ? m.y + 6 : src.y;
        bead.vx += (60 * (tx - bead.x) - 11 * bead.vx) * dt; bead.vy += (60 * (ty - bead.y) - 11 * bead.vy) * dt;
        bead.x += bead.vx * dt; bead.y += bead.vy * dt;
        if (!go && hypot(bead.x - src.x, bead.y - src.y) < 1.2) bead.out = false;
        moving = true;
      }
      paint();
      if (!m.live && !moving) { st.forEach(s => { s.x = s.t[0]; s.y = s.t[1]; s.vx = s.vy = 0; }); m.on = 0; m.last = 0; paint(); lp.stop(); }
    });
    paint();
    const to = p => { if (!p) return; const v = svg.viewBox.baseVal; m.tx = clamp(p[0], v.x + 12, v.x + v.width - 12); m.ty = clamp(p[1], v.y + 12, v.y + v.height - 12); };
    hook('ferro', { enter(p) { to(p || home); if (!m.live) { m.x = m.tx; m.y = m.ty; } m.live = true; lp.start(); }, move: to, leave() { m.live = false; lp.start(); } });
  }
  return toys["ferro"];
}
