// Menu icon: rupert. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { el, d, ring, $, toys, loop, kit } = context(svg, 'rupert');
  // Rupert's drop: one glass drop on the ground (icon spike rupert-2, A).
  // On the head the pointer taps like a hammer; a stress ring runs out.
  // On the tail the pointer snips: frost, a burst, a hot new drop.
  {
    const { f, clamp, lerp, poly, lg, rg, blur, light, clock, hash, hook } = kit;
    const svg = $('rupert').querySelector('svg'), u = 'rupert-';
    const { sin, cos, PI, exp, sqrt, hypot, atan2 } = Math;
    // The toy's tokens: dark glass, the polariser's fringe colours, frost, heat.
    const GLASS = [[0, 'oklch(0.4 0.05 250)'], [0.55, 'oklch(0.22 0.04 265)'], [1, 'oklch(0.13 0.03 275)']];
    const EDGE = 'oklch(0.12 0.03 275)';
    // The fringe order from the skin in, as in the toy.
    const FRINGE = ['oklch(0.6 0.17 255)', 'oklch(0.86 0.15 95)', 'oklch(0.62 0.24 330)', 'oklch(0.93 0.05 215)', 'oklch(0.24 0.06 285)', 'oklch(0.8 0.17 160)'];
    const FROST = [[0, 'oklch(0.99 0.01 240)'], [1, 'oklch(0.84 0.03 250)']];
    const HEAT = [[0, 'oklch(0.97 0.1 95)'], [0.4, 'oklch(0.8 0.18 60)'], [1, 'oklch(0.55 0.2 32)']];
    const SPEC = 'oklch(0.99 0.01 90)', CAUSTIC = 'oklch(0.95 0.1 95)';

    // The drop model, from the photo on Wikimedia Commons:
    // "Prince Ruperts drops.jpg", Michael Grogan, 2006, public domain.
    // Distances are in head radii R behind the head centre.
    // On that photo the radius is 0.64 R at 1.8 R.
    // On that photo the radius is 0.21 R at 3.5 R.
    // A Gaussian taper with sigma 2.6 R fits these points.
    // The icon uses sigma 2.2 R, so the head reads rounder.
    // The tail then runs on as a thread and curls up.
    // u: the arc length from the head centre, in drop units.
    const radius = (g, u) => g.rT + (g.R - g.rT) * exp(-((u / (2.2 * g.R)) ** 2));
    // The spine in world space: x right, y away, z up.
    // The body lies on its belly.
    // Past u0 the tail lifts and curls.
    const spine = g => {
      const N = 96, out = [], M = 960, du = g.L / M;
      let x = 0, y = 0, z = 0, k = 0;
      const cb = cos(g.beta), sb = sin(g.beta);
      for (let j = 0; j <= M; j++) {
        const u = j * du;
        if (j === Math.round((k * M) / N)) {
          const zc = radius(g, Math.min(u, g.u0)) + z;
          out.push({ p: [x, y, zc], r: radius(g, u), u });
          k++;
        }
        const th = u < g.u0 ? 0 : g.th * ((u - g.u0) / (g.L - g.u0)) ** g.pw;
        x += cos(th) * cb * du; y += cos(th) * sb * du; z += sin(th) * du;
      }
      return out;
    };
    // The screen samples: centre X, Y and the screen radius.
    const project = (S, proj, k, mirror = false) => S.map(s => {
      const [X, Y] = proj([s.p[0], s.p[1], mirror ? -s.p[2] : s.p[2]]);
      return { X, Y, r: s.r * k, u: s.u };
    });
    // The tangents of the screen spine.
    const frame = P => P.map((c, i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
      const dx = b.X - a.X, dy = b.Y - a.Y, l = hypot(dx, dy) || 1;
      return { tx: dx / l, ty: dy / l, ds: l / (Math.min(P.length - 1, i + 1) - Math.max(0, i - 1)) };
    });
    // A body of sweep circles: the true envelope, with round caps.
    // rr: the radius at each sample. i0: the first sample.
    // jag: the depth of a ragged front.
    const outline = (P, T, rr, i0 = 0, jag = 0, seed = 0) => {
      let m = i0;
      while (m + 1 < P.length && rr[m + 1] > 0.35) m++;
      if (rr[i0] <= 0.35) return '';
      const L = [], Rt = [];
      for (let i = i0; i <= m; i++) {
        const t = T[i], c = P[i], r = rr[i];
        const dr = clamp((rr[Math.min(m, i + 1)] - rr[Math.max(i0, i - 1)]) / (2 * t.ds), -0.9, 0.9);
        const q = sqrt(1 - dr * dr), nx = -t.ty, ny = t.tx;
        L.push([c.X + r * (-dr * t.tx + q * nx), c.Y + r * (-dr * t.ty + q * ny)]);
        Rt.push([c.X + r * (-dr * t.tx - q * nx), c.Y + r * (-dr * t.ty - q * ny)]);
      }
      // A cap: a half turn about a centre.
      const cap = (c, r, a0, dir) => { const o = []; for (let j = 1; j < 12; j++) { const a = a0 + (dir * PI * j) / 12; o.push([c.X + r * cos(a), c.Y + r * sin(a)]); } return o; };
      const tm = T[m], am = atan2(tm.tx, -tm.ty);
      const pts = [...L, ...cap(P[m], rr[m], am, -1), ...Rt.reverse()];
      if (i0 === 0) {
        const t0 = T[0], a0 = atan2(-t0.tx, t0.ty);
        pts.push(...cap(P[0], rr[0], a0, -1));
      } else if (jag) {
        // The frost front: fingers across the section, fixed by the hash.
        const a = pts[pts.length - 1], b = pts[0], t = T[i0];
        for (let j = 1; j < 6; j++) {
          const s = j / 6, d = (hash(j + seed) - 0.35) * jag;
          pts.push([lerp(a[0], b[0], s) - t.tx * d, lerp(a[1], b[1], s) - t.ty * d]);
        }
      }
      return poly(pts);
    };
    // The fringe depth: wide bands in the head, close in the tail.
    const depth = (r, r0, q) => q * sqrt(r * r0);
    // QS: the clear skin of the glass.
    // QE: the depth where the fringes start.
    const QS = 0.07, QE = 0.2, NB = 9;
    // Fringes crowd near the skin, as on a dome.
    // The path through glass changes fastest at the edge.
    // A linear share keeps the edge bands bold.
    const qOf = k => { const l = clamp(k / NB); return QE + (1 - QE) * (0.7 * l + 0.3 * (1 - sqrt(1 - l * l))); };
    // A crisp light band on an arc, thin at both ends.
    // rm: the mid radius. hw: the half width.
    const arcBand = (c, rm, hw, a0, a1) => {
      const o = [], i = [];
      for (let j = 0; j <= 16; j++) {
        const a = lerp(a0, a1, j / 16), w = hw * sin((PI * j) / 16) ** 0.7;
        o.push([c.X + (rm + w) * cos(a), c.Y + (rm + w) * sin(a)]); i.push([c.X + (rm - w) * cos(a), c.Y + (rm - w) * sin(a)]);
      }
      return poly([...o, ...i.reverse()]);
    };

    // One drop on screen: glass, fringes, light, frost and heat.
    // c.proj maps world to screen; c.k scales; c.mirror draws the reflection.
    const dropLayer = (g, u, root, c) => {
      const S = spine(g), P = project(S, c.proj, c.k, c.mirror), T = frame(P);
      const R0 = P[0].r, rr = P.map(p => p.r), base = outline(P, T, rr);
      const at = du => P.findIndex(p => p.u >= du);
      const off = q => outline(P, T, rr.map(r => r - depth(r, R0, q)));
      const grp = el('g', {}, root);
      el('path', { d: base, fill: `url(#${u}glass)` }, grp);
      // The dark line where the skin bends the light away.
      el('path', { d: off(QS) + off(QE), 'fill-rule': 'evenodd', fill: `url(#${u}edge)` }, grp);
      const fr = el('g', c.mirror ? { class: 'fr' } : { class: 'fr', id: `${u}fr` }, grp);
      const bands = Array.from({ length: NB + 1 }, () => el('path', {}, fr));
      const L = { grp, P, T, rr, R0, base, bands, fr, at };
      if (!c.mirror) {
        // The form: the far side of the glass falls into shade.
        el('path', { d: base, fill: `url(#${u}form)` }, grp);
        el('path', { d: base, fill: `url(#${u}hlit)` }, grp);
        const h = P[0];
        // Two long lights run along the skin, as on a glass rod.
        // edgeBand: a band at share m of the radius, on one side.
        const side = T[at(g.R)].tx > 0 ? -1 : 1;
        const edgeBand = (sd, m, hw, u0, u1, a0, a1) => {
          const i0 = at(u0), i1 = at(u1), o = [], n = [];
          // The head part: an arc about the head centre.
          for (let j = 0; j <= 10; j++) {
            const a = lerp(a0, a1, j / 10), w = hw * sin((PI * j) / 20) ** 0.7;
            o.push([h.X + R0 * (m + w) * cos(a), h.Y + R0 * (m + w) * sin(a)]); n.push([h.X + R0 * (m - w) * cos(a), h.Y + R0 * (m - w) * sin(a)]);
          }
          // The neck part: along the spine, thin at its end.
          for (let i = i0; i <= i1; i++) {
            const t = T[i], w = hw * Math.min(1, ((i1 - i) / (i1 - i0)) * 1.6) ** 0.8, nx = sd * -t.ty, ny = sd * t.tx;
            o.push([P[i].X + nx * rr[i] * (m + w), P[i].Y + ny * rr[i] * (m + w)]); n.push([P[i].X + nx * rr[i] * (m - w), P[i].Y + ny * rr[i] * (m - w)]);
          }
          return poly([...o, ...n.reverse()]);
        };
        // The softbox on the top; light refracted through it on the belly.
        const ang = sd => { const t = T[at(g.R * 0.5)]; return atan2(sd * t.tx, sd * -t.ty); };
        const top = edgeBand(side, 0.84, 0.08, g.R * 0.5, g.R * 3.8, ang(side) - 1.7, ang(side));
        const belly = edgeBand(-side, 0.86, 0.075, g.R * 0.5, g.R * 2.6, ang(-side) + 1.3, ang(-side));
        el('path', { d: belly, fill: CAUSTIC, filter: `url(#${u}b1)`, opacity: 0.8 }, grp);
        el('path', { d: belly, fill: SPEC, opacity: 0.75 }, grp);
        el('path', { d: top, fill: SPEC, opacity: 0.9 }, grp);
        el('path', { d: base, fill: 'none', stroke: `url(#${u}rim)`, 'stroke-width': 2, 'stroke-linejoin': 'round' }, grp);
      }
      L.frost = el('path', { fill: `url(#${u}frost)`, opacity: 0 }, grp);
      L.heat = el('path', { d: base, fill: `url(#${u}heat)`, opacity: 0 }, grp);
      // ph: the fringe phase; ring: a stress ring from the core out.
      L.drawBands = (ph, ring, ringOn) => {
        const fl = Math.floor(ph), fp = ph - fl;
        for (let k = 0; k <= NB; k++) {
          const q = qOf(Math.max(0, k - fp));
          bands[k].setAttribute('d', off(q));
          bands[k].setAttribute('fill', FRINGE[(((k + fl) % 6) + 6) % 6]);
        }
        if (L.ring) {
          L.ring.setAttribute('d', ringOn > 0.01 ? off(lerp(0.95, QE + 0.03, ring)) : '');
          L.ring.setAttribute('opacity', f(ringOn));
        }
      };
      // sf: the frost front, as a share from the tip.
      L.drawFrost = (sf, on) => {
        const i0 = Math.round((1 - sf) * (P.length - 1));
        L.frost.setAttribute('d', on > 0 && sf > 0 ? outline(P, T, rr, Math.min(i0, P.length - 2), R0 * 0.45, i0) : '');
        L.frost.setAttribute('opacity', f(on));
      };
      if (!c.mirror) L.ring = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': f(R0 * 0.14), 'stroke-linejoin': 'round' }, fr);
      return L;
    };

    // The live drop: a hammer on the head, pliers on the tail.
    // dr: the main drop; mr: its mirror, or null.
    const rupert = (svg, u, g, dr, mr) => {
      const $q = s => svg.querySelector(s);
      const hold = $q('.hold'), flash = $q('.flash'), glow = $q('.glow'), chipsG = $q('.chips');
      const P = dr.P, R0 = dr.R0;
      // Chips start in the glass and fall to the ground line.
      const chips = Array.from({ length: 22 }, (_, i) => {
        const s = P[Math.floor(hash(i + 10) ** 1.8 * (P.length * 0.55))], a = hash(i + 30) * 2 * PI, rad = s.r * sqrt(hash(i + 50));
        const x0 = s.X + cos(a) * rad, y0 = s.Y + sin(a) * rad, sp = 6 + hash(i + 70) * 12;
        return { x0, y0, vx: cos(a) * sp, vy: sin(a) * sp * 0.6 - 18, gy: g.floorY(x0) - 1.5, r: f(R0 * (0.07 + hash(i + 90) * 0.06)),
          el: el('circle', { fill: i % 3 ? '#fff' : FRINGE[i % 6], opacity: 0 }, chipsG) };
      });
      // b: the time into a burst, or -1.
      // ring: the time since the last tap.
      const st = { t: 0, live: false, s: null, flow: 0, ph: 0, kick: 0, ring: 9, nextTap: 0, b: -1, cool: 0, over: 0 };
      const draw = () => {
        // The stress breathes while the pointer is on the drop.
        const ph = 0.55 * st.flow * sin(st.t * 1.7) + st.kick;
        const rp = clamp(st.ring / 0.6), ringOn = st.ring < 0.6 ? 0.9 * (1 - rp) : 0;
        dr.drawBands(ph, rp, ringOn);
        mr?.drawBands(ph, 0, 0);
        // A tap jolts the drop down onto the ground and back.
        const jolt = st.ring < 0.5 ? R0 * 0.06 * exp(-st.ring * 8) * cos(st.ring * 40) : 0;
        const b = st.b;
        // The burst, in steps: frost, white hold, burst, drip, cool.
        const run = b < 0 ? 0 : clamp((b - 0.1) / 0.9);
        const sf = run < 0.4 ? run * 1.6 : 0.64 + (run - 0.4) * 0.6;
        const gone = b < 0 ? 0 : clamp((b - 1.25) / 0.12) * (1 - clamp((b - 2.3) / 0.01));
        const drip = b < 2.3 ? 0 : 1 - clamp((b - 2.3) / 0.45) ** 2;
        const hot = b < 2.3 ? 0 : 1 - clamp((b - 2.9) / 1.4);
        const frostOn = b >= 0 && b < 2.3 ? 1 : 0;
        for (const L of [dr, mr]) {
          if (!L) continue;
          L.drawFrost(sf, frostOn);
          L.heat.setAttribute('opacity', f(hot));
          L.fr.setAttribute('opacity', f(1 - hot));
          L.grp.setAttribute('opacity', f(1 - gone));
          L.grp.setAttribute('transform', `translate(0 ${f((L === mr ? 1 : -1) * drip * g.dripH + (L === mr ? -jolt : jolt))})`);
        }
        glow.setAttribute('opacity', f(0.3 * (1 - gone)));
        // The tap: a pop of light where the hammer meets the head.
        flash.setAttribute('opacity', f(st.ring < 0.3 ? 1 - st.ring / 0.3 : 0));
        hold.setAttribute('opacity', f(1 - gone));
        // The chips fly out, fall and lie on the ground, then fade.
        const ct = b - 1.3, cOn = ct > 0 && b < 3.4 ? 1 - clamp((b - 2.6) / 0.8) : 0;
        for (const p of chips) {
          const tt = Math.max(0, ct), x = p.x0 + p.vx * tt * (1 - Math.min(tt, 0.9) * 0.5), y = Math.min(p.gy, p.y0 + p.vy * tt + 60 * tt * tt);
          p.el.setAttribute('cx', f(x)); p.el.setAttribute('cy', f(y)); p.el.setAttribute('r', p.r);
          p.el.setAttribute('opacity', f(cOn));
        }
      };
      const loop = clock(time => {
        const dt = Math.min(0.1, time - (st.t || time));
        st.t = time;
        st.flow += ((st.live ? 1 : 0) - st.flow) * 0.06;
        st.kick *= 0.9;
        st.ring += dt;
        st.cool = Math.max(0, st.cool - dt);
        if (st.b >= 0) { st.b += dt; if (st.b > 4.4) { st.b = -1; st.cool = 0.6; } }
        // On the head the hammer taps.
        // At the tail end the pliers snip.
        if (st.live && st.s != null && st.b < 0) {
          if (st.s < 0.32 && time > st.nextTap) { st.ring = 0; st.kick += 1; st.nextTap = time + 0.95; }
          st.over = st.s > 0.62 ? st.over + dt : 0;
          if (st.over > 0.2 && st.cool <= 0) { st.b = 0; st.over = 0; }
        }
        draw();
        const busy = st.b >= 0 || st.flow > 0.01 || Math.abs(st.kick) > 0.01 || st.ring < 0.6;
        if (!st.live && !busy) { Object.assign(st, { flow: 0, kick: 0, ring: 9 }); draw(); loop.stop(); }
      });
      draw();
      // The pointer as a share of the length from the head.
      const along = p => {
        let best = 1e9, bi = 0;
        P.forEach((c, i) => { const d = hypot(c.X - p[0], c.Y - p[1]) - c.r; if (d < best) { best = d; bi = i; } });
        return best < R0 * 0.8 ? bi / (P.length - 1) : null;
      };
      return {
        enter(p) { st.live = true; st.nextTap = 0; loop.start(); this.move(p); },
        move(p) { if (p) st.s = along(p); },
        leave() { st.live = false; st.s = null; loop.start(); },
      };
    };
    // The defs every drop tile needs.
    const dropDefs = (u, h, R0) => `${light(u)}${blur(`${u}b3`, R0 * 0.16)}${blur(`${u}b1`, R0 * 0.06)}${blur(`${u}b6`, R0 * 0.4)}
      <radialGradient id="${u}glass" gradientUnits="userSpaceOnUse" cx="${f(h.X - R0 * 0.3)}" cy="${f(h.Y - R0 * 0.4)}" r="${f(R0 * 3.2)}">${GLASS.map(([o, c]) => `<stop offset="${o}" style="stop-color: ${c}"/>`).join('')}</radialGradient>
      ${rg(`${u}form`, [[0, '#000', 0], [0.35, '#000', 0], [0.8, '#000', 0.42], [1, '#000', 0.55]], `gradientUnits="userSpaceOnUse" cx="${f(h.X - R0 * 0.35)}" cy="${f(h.Y - R0 * 0.45)}" r="${f(R0 * 1.5)}"`)}
      ${rg(`${u}hlit`, [[0, '#fff', 0.38], [1, '#fff', 0]], `gradientUnits="userSpaceOnUse" cx="${f(h.X - R0 * 0.4)}" cy="${f(h.Y - R0 * 0.5)}" r="${f(R0 * 1.3)}"`)}
      ${lg(`${u}edge`, [[0, EDGE, 0.7], [0.5, EDGE, 0.95], [1, EDGE, 1]], `gradientUnits="userSpaceOnUse" x1="${f(h.X - R0)}" y1="${f(h.Y - R0)}" x2="${f(h.X + R0)}" y2="${f(h.Y + R0)}"`)}
      ${lg(`${u}frost`, FROST, 'x1="0" y1="0" x2="0.3" y2="1"')}
      ${rg(`${u}heat`, HEAT, `gradientUnits="userSpaceOnUse" cx="${f(h.X)}" cy="${f(h.Y)}" r="${f(R0 * 4)}"`)}
      ${rg(`${u}cau`, [[0, '#fff', 1], [0.3, CAUSTIC, 0.9], [0.65, FRINGE[2], 0.45], [1, FRINGE[2], 0]])}
      ${rg(`${u}halo`, [[0, 'oklch(0.64 0.02 255)', 0.55], [0.55, 'oklch(0.45 0.02 260)', 0.18], [1, 'oklch(0.3 0.02 265)', 0]])}`;
    // The bounds of a polygon path: [x, y, w, h].
    const bounds = ds => {
      const n = ds.join(' ').split(/[MLZ ]+/).filter(Boolean).map(Number);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let i = 0; i < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); }
      return [x0, y0, x1 - x0, y1 - y0];
    };
    // The rest outline of a drop, for the emblem and the frame.
    const restOutline = (g, proj, k, mirror) => { const P = project(spine(g), proj, k, mirror), T = frame(P); return { P, d: outline(P, T, P.map(p => p.r)) }; };
    // One big drop on the ground, seen from a little above.
    // The head sits front left; the tail runs back and curls up.
    const EL = 0.45, BETA = 0.35;
    const A = { R: 22, rT: 3.1, u0: 58, L: 170, th: 3.7, pw: 1.25, beta: BETA, dripH: 60 };
    const projA = ([x, y, z]) => [30 + x, 100 - z * cos(EL) - y * sin(EL)];
    A.floorY = X => 100 - (X - 30) * Math.tan(BETA) * sin(EL) + 1;
    const A_REST = restOutline(A, projA, 1);
    const A_H = A_REST.P[0];
    // The ground point under the drop at arc length u.
    const groundA = (u, side = 0) => projA([u * cos(BETA) - side * sin(BETA), u * sin(BETA) + side * cos(BETA), 0]);
    const A_AX = (() => { const a = groundA(0), b = groundA(10); return (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI; })();
    const A_SH = groundA(A.R * 0.6, -A.R * 0.55), A_CAU = groundA(A.R * 1.0, -A.R * 0.45);
    // The frame takes the drop and the top of its mirror.
    const A_BOX = (() => { const b = bounds([A_REST.d]); return [b[0], b[1], b[2], b[3] + A.R * 0.55]; })();
    // The ground under the drop: a soft shade and the lens caustic.
    const groundMarkup = (u, sh, cau, ax, R0) => `
      <g class="hold">
        <ellipse cx="${f(sh[0])}" cy="${f(sh[1])}" rx="${f(R0 * 1.9)}" ry="${f(R0 * 0.75)}" transform="rotate(${f(ax)} ${f(sh[0])} ${f(sh[1])})" fill="oklch(0.05 0.01 275)" opacity="0.75" filter="url(#${u}b3)"/>
        <ellipse cx="${f(cau[0])}" cy="${f(cau[1])}" rx="${f(R0 * 0.62)}" ry="${f(R0 * 0.36)}" transform="rotate(${f(ax)} ${f(cau[0])} ${f(cau[1])})" fill="url(#${u}cau)" filter="url(#${u}b1)"/>
      </g>`;
    // The menu ground mirrors the drop faintly, as the toy's acrylic does.
    const R0 = A.R, gy = A_H.Y + R0 * cos(EL);
    svg.innerHTML = `<defs>${dropDefs(u, A_H, R0)}
        ${lg(`${u}fade`, [[0, '#fff', 0.7], [1, '#fff', 0]], `gradientUnits="userSpaceOnUse" x1="0" y1="${f(gy - 8)}" x2="0" y2="${f(gy + R0 * 0.75)}"`)}
        <mask id="${u}mf"><rect x="-40" y="${f(gy - 30)}" width="220" height="120" fill="url(#${u}fade)"/></mask></defs>
      <ellipse cx="${f(A_H.X + 30)}" cy="${f(A_H.Y - 24)}" rx="70" ry="54" fill="url(#${u}halo)"/>
      <g class="mirror" mask="url(#${u}mf)" opacity="0.45"></g>
      ${groundMarkup(u, A_SH, A_CAU, A_AX, R0)}
      <use class="glow" href="#${u}fr" filter="url(#${u}b6)"/>
      <g class="main"></g>
      <g class="chips"></g>
      <circle class="flash" cx="${f(A_H.X + R0 * 0.15)}" cy="${f(A_H.Y - R0 * 0.95)}" r="${f(R0 * 0.55)}" fill="#fff" filter="url(#${u}b3)" opacity="0"/>`;
    const mr = dropLayer(A, u, svg.querySelector('.mirror'), { proj: projA, k: 1, mirror: true });
    const dr = dropLayer(A, u, svg.querySelector('.main'), { proj: projA, k: 1 });
    dr.grp.id = `${u}drop`;
    const c = rupert(svg, u, A, dr, mr);
    // The demo runs the pointer from the head to the tail and back.
    const along = s => { const P = A_REST.P, p = P[Math.round(s * (P.length - 1))]; return [p.X, p.Y]; };
    hook('rupert', c, { period: 7, at: a => along(0.08 + 0.72 * (0.5 - 0.5 * cos(a))) });
    // The frame comes from the drop; the menu fits the tile to it.
    svg.dataset.box = A_BOX.map(f).join(' ');
  }
  return toys["rupert"];
}
