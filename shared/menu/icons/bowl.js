// Menu icon: bowl. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"14 9 100 91"};

export const markup = '';

export function draw(svg) {
  const { TAU, d, ring, $, toys, kit } = context(svg, 'bowl');
  // Singing bowl: a deep bronze bowl and its wand (icon spike bowl-1, A).
  // The pointer is the wand: it goes round the rim with the pointer.
  // A steady circle builds the voice; rings run out over the water.
  {
    const { f, lerp2, lg, blur, light, clock, hook } = kit;
    const svg = $('bowl').querySelector('svg'), u = 'bowl-';
    const { sin, cos, atan2, PI } = Math;
    // The toy's tokens: hammered bronze, dark water, a wooden wand.
    const BRONZE = [[0, 'oklch(0.86 0.13 82)'], [0.22, 'oklch(0.5 0.1 60)'], [0.6, 'oklch(0.68 0.13 70)'], [1, 'oklch(0.3 0.07 48)']];
    const HOLLOW = [[0, 'oklch(0.9 0.13 86)'], [1, 'oklch(0.56 0.12 66)']];
    const WATER = [[0, 'oklch(0.5 0.06 232)'], [1, 'oklch(0.27 0.06 58)']];
    const LIP = 'oklch(0.9 0.11 86)', RING = 'oklch(0.95 0.035 90)', SING = 'oklch(0.98 0.06 92)';
    // An engraved groove rings the outer wall.
    const GROOVE = 'oklch(0.4 0.08 52)';
    const WOOD = 'oklch(0.55 0.1 52)', FELT = 'oklch(0.32 0.05 30)';
    // The shortest turn from angle a to angle b.
    const turn = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
    // The bowl: centre, rim radius R, wand length, rest angle, line scale k.
    const g = { cx: 64, cy: 50, R: 46, len: 30, rest: -1.05, k: 1 };
    const s = g.R / 50, P = (x, y) => `${f(g.cx + (x - 64) * s)} ${f(g.cy + (y - 44) * s)}`;
    const WALL = `M${P(14, 44)}C${P(9, 52)} ${P(8, 64)} ${P(14, 74)}C${P(22, 89)} ${P(40, 99)} ${P(64, 99)}C${P(88, 99)} ${P(106, 89)} ${P(114, 74)}C${P(120, 64)} ${P(119, 52)} ${P(114, 44)}`;
    const BODY = `${WALL}A${f(g.R)} ${f(g.R * 0.42)} 0 0 1 ${P(14, 44)}Z`, BOTTOM = g.cy + 55 * s;
    const wy = g.cy + 0.14 * g.R, maxR = g.R * 0.8;
    // The wand: its felt tip on the rim at angle th, the handle out and up.
    const wandMarkup = th => {
      const c = [g.cx + g.R * 1.02 * cos(th), g.cy + g.R * 0.43 * sin(th)];
      const e = [c[0] + cos(th) * g.len * 0.62, c[1] - g.len * 0.78], w = 7 * g.k;
      // The felt sleeve covers the first quarter of the wand.
      const m = lerp2(c, e, 0.28);
      return `<path d="M${f(c[0])} ${f(c[1])}L${f(e[0])} ${f(e[1])}" stroke="${WOOD}" stroke-width="${f(w)}" stroke-linecap="round"/><path d="M${f(c[0])} ${f(c[1])}L${f(m[0])} ${f(m[1])}" stroke="${FELT}" stroke-width="${f(w + 1)}" stroke-linecap="round"/>`;
    };
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}sb`, 1.6)}${blur(`${u}h`, 2.4)}
        ${lg(`${u}bronze`, BRONZE)}
        ${lg(`${u}hollow`, HOLLOW)}
        ${lg(`${u}water`, WATER)}
        <clipPath id="${u}bc"><path d="${BODY}"/></clipPath>
        <clipPath id="${u}pool"><ellipse cx="${g.cx}" cy="${f(wy)}" rx="${f(g.R * 0.74)}" ry="${f(g.R * 0.28)}"/></clipPath></defs>
      <ellipse cx="${g.cx}" cy="${f(BOTTOM + 2)}" rx="40" ry="5" fill="oklch(0.05 0.01 60)" opacity="0.55" filter="url(#${u}h)"/>
      <g class="wand-b"></g>
      <path d="${BODY}" fill="url(#${u}bronze)"/>
      <g clip-path="url(#${u}bc)">
        <path d="M${f(g.cx - 1.1 * g.R)} ${f(g.cy + 0.22 * g.R)}A${f(1.1 * g.R)} ${f(0.46 * g.R)} 0 0 0 ${f(g.cx + 1.1 * g.R)} ${f(g.cy + 0.22 * g.R)}" fill="none" stroke="${GROOVE}" stroke-width="${f(3.2 * g.k)}" opacity="0.65"/>
        <ellipse cx="${f(g.cx - 0.7 * g.R)}" cy="${f(g.cy + 0.5 * g.R)}" rx="${f(0.07 * g.R)}" ry="${f(0.26 * g.R)}" transform="rotate(-14 ${f(g.cx - 0.7 * g.R)} ${f(g.cy + 0.5 * g.R)})" fill="#fff" opacity="0.5" filter="url(#${u}sb)"/>
      </g>
      <path d="${BODY}" fill="url(#${u}lit)"/>
      <ellipse cx="${g.cx}" cy="${g.cy}" rx="${g.R}" ry="${f(g.R * 0.42)}" fill="url(#${u}hollow)"/>
      <ellipse cx="${g.cx}" cy="${f(wy)}" rx="${f(g.R * 0.74)}" ry="${f(g.R * 0.28)}" fill="url(#${u}water)"/>
      <g clip-path="url(#${u}pool)" fill="none" stroke="${RING}" stroke-width="${f(2.6 * g.k)}">
        <ellipse class="ring"/><ellipse class="ring"/><ellipse class="ring"/>
      </g>
      <ellipse cx="${g.cx}" cy="${g.cy}" rx="${g.R}" ry="${f(g.R * 0.42)}" fill="none" stroke="${LIP}" stroke-width="${f(3.4 * g.k)}"/>
      <ellipse class="sing" cx="${g.cx}" cy="${g.cy}" rx="${g.R}" ry="${f(g.R * 0.42)}" fill="none" stroke="${SING}" stroke-width="${f(5 * g.k)}" filter="url(#${u}sb)" opacity="0"/>
      <path d="${WALL}" fill="none" stroke="url(#${u}rim)" stroke-width="2"/>
      <g class="wand-f"></g>`;
    const q = sel => svg.querySelector(sel);
    const rings = [...svg.querySelectorAll('.ring')], sing = q('.sing'), wandB = q('.wand-b'), wandF = q('.wand-f');
    // e: the bowl's voice, 0 to 1. ph: the rings' phase.
    const st = { th: g.rest, thTo: g.rest, e: 0, eTo: 0, ph: 0, t: 0, live: false };
    const draw = () => {
      // The rings run out from the centre; the voice sets their strength.
      rings.forEach((r, i) => {
        const k = (st.ph + i / 3) % 1, rx = (0.12 + 0.95 * k) * maxR;
        r.setAttribute('cx', g.cx); r.setAttribute('cy', f(wy));
        r.setAttribute('rx', f(rx)); r.setAttribute('ry', f(rx * 0.38));
        r.setAttribute('opacity', f((1 - k) * (0.35 + 0.65 * st.e)));
      });
      sing.setAttribute('opacity', f(0.85 * st.e));
      // The wand goes behind the bowl on the far half of the rim.
      const far = sin(st.th) < -0.2;
      (far ? wandB : wandF).innerHTML = wandMarkup(st.th);
      (far ? wandF : wandB).innerHTML = '';
    };
    const tick = clock(time => {
      const dt = Math.min(0.1, time - (st.t || time));
      st.t = time;
      const d = turn(st.th, st.thTo) * 0.25;
      st.th += d;
      // A steady turn of the wand builds the voice; it fades slowly.
      st.eTo = Math.max(0, st.eTo - dt * 0.5);
      st.eTo = Math.min(1, st.eTo + Math.abs(d) * 0.5);
      st.e += (st.eTo - st.e) * 0.06;
      st.ph += dt * (0.22 + 0.9 * st.e);
      draw();
      // A silent bowl stops its tick: an idle menu does no work.
      if (!st.live && Math.abs(turn(st.th, g.rest)) < 0.01 && st.e < 0.01) {
        Object.assign(st, { th: g.rest, e: 0, eTo: 0 }); draw(); tick.stop();
      }
    });
    draw();
    const c = {
      enter(p) { st.live = true; st.eTo = Math.max(st.eTo, 0.3); tick.start(); c.move(p); },
      // The pointer's angle round the bowl puts the wand on the rim.
      move(p) { if (p) st.thTo = st.th + turn(st.th, atan2((p[1] - g.cy) / 0.43, p[0] - g.cx)); },
      // Leave lets the bowl ring on and fade.
      leave() { st.live = false; st.thTo = st.th + turn(st.th, g.rest); tick.start(); },
    };
    // The demo takes the wand round the rim.
    hook('bowl', c, { period: 3.2, at: a => [g.cx + g.R * cos(g.rest + a), g.cy + g.R * 0.43 * sin(g.rest + a)] });
  }
  return toys["bowl"];
}
