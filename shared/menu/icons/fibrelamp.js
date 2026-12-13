// Menu icon: fibrelamp. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128"};

export const markup = '';

export function draw(svg) {
  const { $, toys, kit } = context(svg, 'fibrelamp');
  // Fibre lamp: a glitter cone base, a chrome collar, a fountain of glowing fibres.
  // The pointer is a finger: the fibres part round it, and the tips near it change colour.
  {
    const { f, clamp, lg, rg, blur, light, body, clock, hook } = kit;
    const svg = $('fibrelamp').querySelector('svg'), u = 'fibrelamp-';
    const BASE = [[0, 'oklch(0.5 0.08 330)'], [0.55, 'oklch(0.3 0.07 320)'], [1, 'oklch(0.16 0.04 300)']];
    const CHROME = [[0, 'oklch(0.95 0.01 260)'], [0.5, 'oklch(0.62 0.02 260)'], [1, 'oklch(0.32 0.02 260)']];
    // The nozzle, where every fibre leaves the collar.
    const NX = 64, NY = 93;
    // Fibres fan from the nozzle; each holds its angle, length and rest hue.
    // A fixed scatter: lengths vary, so tips fill the dome, not one arc.
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const FIB = Array.from({ length: 34 }, (_, i) => {
      const a = (i / 33 - 0.5) * 2.3 + (rnd() - 0.5) * 0.12;
      // The wheel's edge splits the spray: pink on the left, blue on the right.
      const hue = a < 0.15 ? 345 + rnd() * 20 : 255 + rnd() * 25;
      return { a, len: 0.62 + 0.4 * rnd() * (1 - 0.25 * Math.abs(a)), hue, shift: 0, dx: 0, dy: 0 };
    });
    // A fibre's rest curve: out of the nozzle, up, then a droop.
    const rest = (b) => {
      const s = Math.sin(b.a), c = Math.cos(b.a);
      return {
        cx: NX + s * 26 * b.len, cy: NY - 76 * b.len,
        ex: NX + s * 74 * b.len, ey: NY - c * 86 * b.len + s * s * 20 * b.len,
      };
    };
    const BASE_D = 'M58 99H70L84 114Q85 119 80 119H48Q43 119 44 114Z';
    const COLLAR_D = 'M58 91H70Q72 91 72 93V97Q72 100 70 100H58Q56 100 56 97V93Q56 91 58 91Z';
    const flakes = [[56, 109], [68, 104], [61, 114], [75, 112], [51, 116], [65, 102], [78, 116], [59, 105]]
      .map(([x, y], i) => `<circle class="g${i}" cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`).join('');
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 6)}${blur(`${u}t`, 2.2)}
        ${lg(`${u}base`, BASE)}${lg(`${u}chrome`, CHROME, 'x1="0" y1="0" x2="1" y2="0"')}
        ${rg(`${u}pool`, [[0, 'oklch(0.7 0.2 330)', 0.55], [1, 'oklch(0.7 0.2 330)', 0]])}</defs>
      <ellipse cx="64" cy="50" rx="58" ry="46" fill="oklch(0.6 0.2 300)" opacity="0.22" filter="url(#${u}b)"/>
      <ellipse cx="64" cy="119" rx="40" ry="5" fill="url(#${u}pool)"/>
      <g class="fib" fill="none" stroke-width="2" stroke-linecap="round"></g>
      <g class="halo" filter="url(#${u}t)"></g>
      <g class="tip"></g>
      ${body(BASE_D, u, 'base')}
      <g class="gl" opacity="0.85">${flakes}</g>
      ${body(COLLAR_D, u, 'chrome')}
      <ellipse cx="${NX}" cy="${NY - 4}" rx="7" ry="4.5" fill="oklch(0.96 0.06 310)" filter="url(#${u}t)"/>`;
    const gF = svg.querySelector('.fib'), gH = svg.querySelector('.halo'), gT = svg.querySelector('.tip');
    const ns = 'http://www.w3.org/2000/svg';
    const mk = (g, tag, a) => { const e = document.createElementNS(ns, tag); for (const k in a) e.setAttribute(k, a[k]); g.appendChild(e); return e; };
    const els = FIB.map(() => ({
      p: mk(gF, 'path', {}),
      h: mk(gH, 'circle', { r: '5', opacity: '0.7' }),
      t: mk(gT, 'circle', { r: '2.8' }),
    }));
    const glit = Array.from({ length: 8 }, (_, i) => svg.querySelector(`.g${i}`));
    const s = { live: false, px: -99, py: -99, turn: 0 };
    const paint = (t) => {
      FIB.forEach((b, i) => {
        const r = rest(b), e = els[i];
        const ex = r.ex + b.dx, ey = r.ey + b.dy;
        const cx = r.cx + b.dx * 0.45, cy = r.cy + b.dy * 0.45;
        // The hue drifts with the wheel; a pushed fibre runs ahead.
        const hue = (b.hue + s.turn + b.shift * 140) % 360;
        e.p.setAttribute('d', `M${NX} ${NY}Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}`);
        e.p.setAttribute('stroke', `oklch(0.66 0.18 ${f(hue)} / 0.5)`);
        e.h.setAttribute('cx', f(ex)); e.h.setAttribute('cy', f(ey));
        e.h.setAttribute('fill', `oklch(0.72 0.24 ${f(hue)})`);
        e.t.setAttribute('cx', f(ex)); e.t.setAttribute('cy', f(ey));
        e.t.setAttribute('fill', `oklch(0.94 0.1 ${f(hue)})`);
      });
      glit.forEach((g, i) => g.setAttribute('opacity', f(0.2 + 0.8 * Math.max(0, Math.sin(t * 2.3 + i * 1.7)) ** 6)));
    };
    const tick = clock((t) => {
      let busy = s.live;
      FIB.forEach((b) => {
        const r = rest(b);
        let tx = 0, ty = 0;
        if (s.live) {
          // The finger pushes a tip out of its circle.
          const dx = r.ex - s.px, dy = r.ey - s.py, d = Math.hypot(dx, dy) || 1;
          if (d < 24) { tx = (dx / d) * (24 - d); ty = (dy / d) * (24 - d); b.shift = clamp(b.shift + 0.04); }
        }
        b.dx += (tx - b.dx) * 0.22; b.dy += (ty - b.dy) * 0.22;
        b.shift *= 0.985;
        if (Math.abs(b.dx) + Math.abs(b.dy) > 0.05 || b.shift > 0.01) busy = true;
      });
      if (s.live) s.turn = (s.turn + 0.4) % 360;
      paint(t);
      // A settled lamp stops its tick: an idle menu does no work.
      if (!busy) tick.stop();
    });
    paint(0);
    const c = {
      enter(p) { s.live = true; if (p) { s.px = p[0]; s.py = p[1]; } tick.start(); },
      move(p) { if (p) { s.px = p[0]; s.py = p[1]; } },
      leave() { s.live = false; s.px = s.py = -99; tick.start(); },
    };
    // The demo runs a finger through the spray.
    hook('fibrelamp', c, { period: 3.6, at: a => [64 + 44 * Math.sin(a), 36 + 14 * Math.sin(a * 2)] });
  }
  return toys["fibrelamp"];
}
