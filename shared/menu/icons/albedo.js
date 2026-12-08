// Menu icon: albedo. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-1.16 -1.16 130.33 130.33"};

export const markup = '';

export function draw(svg) {
  const { $, toys, kit } = context(svg, 'albedo');
  // Albedo: white towers seen from the roofs (icon spike albedo-3, A).
  // The pointer sweeps the view: the towers lean after it, a glare runs over the white.
  {
    const { f, clamp, lerp, poly, lg, rgU, light, clock, hook } = kit;
    const svg = $('albedo').querySelector('svg'), u = 'albedo-';
    // The toy's tokens: white towers, sky-blue glass, one red pipe.
    const WHITE = [[0, 'oklch(0.995 0.004 230)'], [0.6, 'oklch(0.93 0.014 235)'], [1, 'oklch(0.8 0.03 240)']];
    const GLASS = [[0, 'oklch(0.86 0.06 228)'], [1, 'oklch(0.58 0.11 248)']];
    const AIR = [[0, 'oklch(0.7 0.12 238)', 0.7], [1, 'oklch(0.6 0.13 245)', 0]];
    const SUN = [[0, '#fff', 0.85], [1, '#fff', 0]];
    const RED = 'oklch(0.6 0.22 28)';
    // The walls run up to one vanishing point, right of centre, so the towers sweep right.
    const FOOT = 122, VPY = -150, VPX = 76;
    // Towers far to near: foot from, foot to, top, side depth (+ right, - left).
    const TOWERS = [[8, 26, 64, 6], [32, 52, 34, 7], [60, 84, 8, 0], [80, 120, 22, -10]];
    // A tower's front, side and red pipe, for a vanishing point at x vx.
    const parts = vx => {
      const at = (xb, y) => [xb + ((vx - xb) * (FOOT - y)) / (FOOT - VPY), y];
      return TOWERS.map(([a, b, top, dd]) => {
        const front = poly([at(a, top), at(b, top), at(b, FOOT), at(a, FOOT)]);
        if (!dd) return { front, side: 'M0 0', red: 'M0 0' };
        const e = dd > 0 ? b : a, s = e + dd, st = top + 4;
        const side = poly([at(e, top), at(s, st), at(s, FOOT), at(e, FOOT)]);
        // The near tower carries the red mark: a pipe up its side.
        const r0 = e + dd * 0.35, r1 = e + dd * 0.6;
        const red = dd < 0 ? poly([at(r0, st + 8), at(r1, st + 8), at(r1, FOOT), at(r0, FOOT)]) : 'M0 0';
        return { front, side, red };
      });
    };
    // The towers fade out at their feet.
    let g = `<circle cx="64" cy="52" r="60" fill="url(#${u}air)"/><g mask="url(#${u}fade)">`;
    TOWERS.forEach((_, i) => {
      g += `<path class="sd" data-i="${i}" fill="url(#${u}g)"/><path class="sd" data-i="${i}" fill="url(#${u}lit)"/>`
        + `<path class="rd" data-i="${i}" fill="${RED}"/>`
        + `<path class="fr" data-i="${i}" fill="url(#${u}w)"/><path class="fr" data-i="${i}" fill="url(#${u}glare)"/><path class="fr" data-i="${i}" fill="url(#${u}lit)"/>`
        + `<path class="fr" data-i="${i}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>`;
    });
    svg.innerHTML = `<defs>${light(u)}${lg(`${u}w`, WHITE)}${lg(`${u}g`, GLASS)}${rgU(`${u}air`, AIR, 64, 52, 60)}${rgU(`${u}glare`, SUN, 50, 40, 30)}
        <linearGradient id="${u}fadeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0.6" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
        <mask id="${u}fade" maskUnits="userSpaceOnUse" x="-20" y="-20" width="168" height="168"><rect x="-20" y="-20" width="168" height="${FOOT + 20}" fill="url(#${u}fadeG)"/></mask></defs>${g}</g>`;
    const sd = [...svg.querySelectorAll('.sd')], rd = [...svg.querySelectorAll('.rd')], fr = [...svg.querySelectorAll('.fr')];
    const glare = svg.querySelector(`#${u}glare`);
    // The pointer, eased: x and y in 0..1, g the strength of the sweep.
    const st = { x: 0.3, y: 0.3, xTo: 0.3, yTo: 0.3, g: 0, gTo: 0 };
    const paint = () => {
      const p = parts(VPX + (st.x - 0.5) * 40 * st.g);
      sd.forEach(e => e.setAttribute('d', p[e.dataset.i].side));
      rd.forEach(e => e.setAttribute('d', p[e.dataset.i].red));
      fr.forEach(e => e.setAttribute('d', p[e.dataset.i].front));
      glare.setAttribute('cx', f(lerp(20, 108, st.x)));
      glare.setAttribute('cy', f(lerp(10, 110, st.y)));
      glare.setAttribute('r', f(24 + 18 * st.g));
    };
    const tick = clock(() => {
      st.x += (st.xTo - st.x) * 0.12; st.y += (st.yTo - st.y) * 0.12; st.g += (st.gTo - st.g) * 0.12;
      paint();
      // A settled view stops its tick: an idle menu does no work.
      if (Math.abs(st.xTo - st.x) + Math.abs(st.yTo - st.y) + Math.abs(st.gTo - st.g) < 0.003) tick.stop();
    });
    paint();
    const c = {
      enter(p) { st.gTo = 1; tick.start(); if (p) c.move(p); },
      move(p) {
        if (!p) return;
        st.xTo = clamp((p[0] - 12) / 104); st.yTo = clamp((p[1] - 12) / 104);
        tick.start();
      },
      leave() { st.gTo = 0; st.xTo = 0.3; st.yTo = 0.3; tick.start(); },
    };
    // The demo sweeps the view slowly from side to side.
    hook('albedo', c, { period: 4.2, at: a => [64 + 40 * Math.sin(a), 50 + 16 * Math.cos(a)] });
  }
  return toys["albedo"];
}
