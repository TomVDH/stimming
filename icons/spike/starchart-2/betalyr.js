// Icon candidate: Star Chart, Beta Lyrae. A blue giant pours gas onto a partner hidden in a glowing disc.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '6 30 116 68' };

// B: the barycentre. The heavier partner sits near it; the donor swings wide.
const B = [74, 64], DD = 50, DP = 11, RD = 19, RX = 25, RY = 12;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;

export const markup = `<defs>
  <linearGradient id="scy-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="scy-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.4"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scy-body" cx="0.4" cy="0.38" r="0.66"><stop offset="0" style="stop-color: #fff"/><stop offset="0.45" style="stop-color: oklch(0.88 0.06 240)"/><stop offset="0.85" style="stop-color: oklch(0.64 0.12 255)"/><stop offset="1" style="stop-color: oklch(0.48 0.12 262)"/></radialGradient>
  <radialGradient id="scy-halo"><stop offset="0.45" style="stop-color: oklch(0.85 0.07 240); stop-opacity: 0.45"/><stop offset="1" style="stop-color: oklch(0.5 0.08 250); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scy-disc"><stop offset="0" style="stop-color: oklch(0.99 0.03 85)"/><stop offset="0.3" style="stop-color: oklch(0.88 0.08 75)"/><stop offset="0.7" style="stop-color: oklch(0.62 0.1 58); stop-opacity: 0.92"/><stop offset="0.9" style="stop-color: oklch(0.52 0.09 52); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.45 0.08 50); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scy-glow"><stop offset="0" style="stop-color: oklch(0.92 0.07 78); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.6 0.08 60); stop-opacity: 0"/></radialGradient>
  <linearGradient id="scy-jet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.9 0.06 80); stop-opacity: 0"/><stop offset="0.5" style="stop-color: oklch(0.92 0.06 80); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.9 0.06 80); stop-opacity: 0"/></linearGradient>
  <linearGradient id="scy-gas" class="gasg" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color: oklch(0.9 0.05 230); stop-opacity: 0.85"/><stop offset="0.6" style="stop-color: oklch(0.88 0.06 80); stop-opacity: 0.75"/><stop offset="1" style="stop-color: oklch(0.95 0.07 80)"/></linearGradient>
  <radialGradient id="scy-spot"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.95 0.07 85); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.8 0.1 70); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scy-haze"><stop offset="0" style="stop-color: oklch(0.5 0.06 240); stop-opacity: 0.3"/><stop offset="0.6" style="stop-color: oklch(0.3 0.04 250); stop-opacity: 0.12"/><stop offset="1" style="stop-color: oklch(0.2 0.02 260); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scy-cell"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.95 0.04 235); stop-opacity: 0"/></radialGradient>
  <radialGradient id="scy-limb"><stop offset="0.6" style="stop-color: oklch(0.35 0.1 262); stop-opacity: 0"/><stop offset="0.9" style="stop-color: oklch(0.35 0.1 262); stop-opacity: 0.22"/><stop offset="1" style="stop-color: oklch(0.3 0.1 265); stop-opacity: 0.45"/></radialGradient>
  <radialGradient id="scy-core" cx="0.42" cy="0.4" r="0.45"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.6"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="scy-ring"><stop offset="0.7" style="stop-color: oklch(0.92 0.06 240); stop-opacity: 0"/><stop offset="0.78" style="stop-color: oklch(0.94 0.05 238); stop-opacity: 0.6"/><stop offset="1" style="stop-color: oklch(0.75 0.09 250); stop-opacity: 0"/></radialGradient>
  <clipPath id="scy-sclip"><circle r="${RD}"/></clipPath>
  <clipPath id="scy-dclip"><ellipse rx="${RX}" ry="${RY}"/></clipPath>
</defs>
<ellipse cx="64" cy="64" rx="64" ry="46" fill="url(#scy-haze)"/>
<g class="bodies">
  <g class="partner">
    <rect x="-2.5" y="-26" width="5" height="52" rx="2.5" fill="url(#scy-jet)" class="jets"/>
    <ellipse rx="${RX * 1.5}" ry="${RY * 2.4}" fill="url(#scy-glow)" class="pglow"/>
    <ellipse rx="${RX}" ry="${RY}" fill="url(#scy-disc)"/>
    <g clip-path="url(#scy-dclip)"><g class="arms" fill="none" stroke="oklch(0.36 0.07 50)" stroke-linecap="round">
      <ellipse rx="19" ry="${f(RY * 19 / RX)}" stroke-width="4" stroke-dasharray="22 40 30 30" opacity="0.22"/>
      <ellipse rx="12" ry="${f(RY * 12 / RX)}" stroke-width="3" stroke-dasharray="14 30 20 20" opacity="0.16"/>
    </g></g>
    <ellipse rx="6" ry="4" fill="url(#scy-spot)"/>
    <!-- The hot inner band is two strokes, not a blur: a moving blur flickers. -->
    <ellipse rx="9" ry="${f(RY * 9 / RX)}" fill="none" stroke="oklch(0.98 0.04 88)" stroke-width="3.4" opacity="0.2"/>
    <ellipse class="hot" rx="9" ry="${f(RY * 9 / RX)}" fill="none" stroke="oklch(0.99 0.03 90)" stroke-width="1" opacity="0.55"/>
    <!-- A hard edge line, then a faint ring just outside it. -->
    <ellipse rx="${RX - 1}" ry="${RY - 0.5}" fill="none" stroke="oklch(0.85 0.08 70)" stroke-width="0.8" opacity="0.3"/>
    <ellipse rx="${RX + 3}" ry="${RY + 1.5}" fill="none" stroke="oklch(0.8 0.08 65)" stroke-width="0.8" opacity="0.14"/>
  </g>
  <path class="gas wide" fill="url(#scy-gas)" opacity="0.32"/>
  <path class="gas core" fill="url(#scy-gas)" opacity="0.85"/>
  <path class="flow" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 9" opacity="0"/>
  <circle class="spot" r="7" fill="url(#scy-spot)"/>
  <g class="donor">
    <circle r="${RD * 1.5}" fill="url(#scy-halo)"/>
    <circle class="ring" r="${RD / 0.78}" fill="url(#scy-ring)" opacity="0.6"/>
    <circle r="${RD}" fill="url(#scy-body)"/>
    <g clip-path="url(#scy-sclip)"><g class="cells">
      <circle cx="-6" cy="-7" r="9" fill="url(#scy-cell)"/>
      <circle cx="8" cy="2" r="7" fill="url(#scy-cell)" opacity="0.8"/>
      <circle cx="-3" cy="9" r="6" fill="url(#scy-cell)" opacity="0.6"/>
      <circle cx="11" cy="-10" r="5" fill="url(#scy-cell)" opacity="0.5"/>
    </g></g>
    <circle r="${RD}" fill="url(#scy-limb)"/>
    <circle r="${RD}" fill="url(#scy-core)"/>
    <circle r="${RD}" fill="url(#scy-lit)"/>
    <circle r="${RD}" fill="none" stroke="url(#scy-rim)" stroke-width="2"/>
    <circle r="${RD + 0.8}" fill="none" stroke="oklch(0.96 0.04 238)" stroke-width="0.9" opacity="0.4"/>
    <circle class="ring2" r="${RD + 3.4}" fill="none" stroke="oklch(0.9 0.06 242)" stroke-width="0.8" opacity="0.18"/>
  </g>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const bodies = svg.querySelector('.bodies'), donor = svg.querySelector('.donor'), partner = svg.querySelector('.partner');
  const wide = svg.querySelector('.wide'), core = svg.querySelector('.core'), flow = svg.querySelector('.flow'), spot = svg.querySelector('.spot');
  const cells = svg.querySelector('.cells'), ring = svg.querySelector('.ring'), hot = svg.querySelector('.hot');
  const gasg = svg.querySelector('.gasg'), arms = svg.querySelector('.arms'), pglow = svg.querySelector('.pglow'), jets = svg.querySelector('.jets');
  // ph: orbital phase in degrees. pour: the stream's flow. run: the flow's travel. turn: the disc's spiral arms.
  // inc: how far the orbit leans toward the eye. sw: a slow sway while the pointer stays.
  const REST = { ph: 0, pour: 0, inc: 0.18 };
  const st = { ...REST, run: 0, turn: 0, sw: 0 };
  let front = null;
  const paint = () => {
    // The orbit tilts toward the eye, so depth shows as a small rise and a size change.
    const a = (st.ph + 9 * Math.sin(st.sw * 2 * Math.PI) * st.pour) * DEG, c = Math.cos(a), z = Math.sin(a);
    const d = [B[0] - DD * c, B[1] - DD * z * st.inc], p = [B[0] + DP * c, B[1] + DP * z * st.inc];
    const sd = 1 - 0.07 * z, sp = 1 + 0.07 * z * DP / DD;
    donor.setAttribute('transform', `translate(${f(d[0])} ${f(d[1])}) scale(${f(sd)})`);
    partner.setAttribute('transform', `translate(${f(p[0])} ${f(p[1])}) scale(${f(sp)})`);
    // The nearer body draws in front.
    const want = z < 0 ? donor : partner;
    if (want !== front) { bodies.append(want); front = want; }
    // The stream leaves the donor's inner point and falls onto the disc's near rim.
    const l1 = [d[0] + RD * sd * 0.94, d[1] + 3], hit = [p[0] - RX * sp * 0.5, p[1] + RY * sp * 0.84];
    const mid = [(l1[0] + hit[0]) / 2 - 2, (l1[1] + hit[1]) / 2 + 13];
    const q = t => [(1 - t) ** 2 * l1[0] + 2 * (1 - t) * t * mid[0] + t * t * hit[0], (1 - t) ** 2 * l1[1] + 2 * (1 - t) * t * mid[1] + t * t * hit[1]];
    // The stream: a soft outer veil and a brighter core.
    const band = k => {
      const side = [], back = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14, [x, y] = q(t), [x2, y2] = q(Math.min(1, t + 0.02)), [x0, y0] = q(Math.max(0, t - 0.02));
        const nx = -(y2 - y0), ny = x2 - x0, n = Math.hypot(nx, ny) || 1;
        const w = k * (5.5 * (1 - t) ** 2 + 1.8 + 2.4 * t ** 3) * (0.85 + 0.15 * st.pour);
        side.push(`${f(x + nx / n * w)} ${f(y + ny / n * w)}`);
        back.unshift(`${f(x - nx / n * w)} ${f(y - ny / n * w)}`);
      }
      return `M${side.join('L')}L${back.join('L')}Z`;
    };
    wide.setAttribute('d', band(1.9)); core.setAttribute('d', band(0.8));
    flow.setAttribute('d', `M${f(l1[0])} ${f(l1[1])}Q${f(mid[0])} ${f(mid[1])} ${f(hit[0])} ${f(hit[1])}`);
    flow.setAttribute('stroke-dashoffset', f(-12 * st.run));
    flow.setAttribute('opacity', f(0.35 * st.pour));
    gasg.setAttribute('x1', f(l1[0])); gasg.setAttribute('y1', f(l1[1]));
    gasg.setAttribute('x2', f(hit[0])); gasg.setAttribute('y2', f(hit[1]));
    spot.setAttribute('cx', f(hit[0])); spot.setAttribute('cy', f(hit[1]));
    spot.setAttribute('opacity', f(0.7 + 0.3 * st.pour));
    // The spiral arms turn in the disc's plane.
    arms.setAttribute('transform', `scale(1 ${f(RY / RX)}) rotate(${f(st.turn * 360)}) scale(1 ${f(RX / RY)})`);
    pglow.setAttribute('opacity', f(0.75 + 0.25 * st.pour));
    jets.setAttribute('opacity', f(0.6 + 0.4 * st.pour));
    // The donor's cells drift a little as it pours.
    cells.setAttribute('transform', `translate(${f(2.5 * st.pour)} ${f(-1.5 * st.pour)})`);
    ring.setAttribute('opacity', f(0.6 + 0.3 * st.pour));
    hot.setAttribute('opacity', f(0.5 + 0.3 * st.pour));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer turns the pair on their orbit, a slow swing each way.
  // Its height leans the orbit toward the eye or away.
  const aim = p => p && tw({ ph: clamp((p[0] - 64) * 0.7, -35, 35), inc: REST.inc + clamp((p[1] - 64) * 0.004, -0.1, 0.14) }, 2.4, 'power2.inOut');
  let run = null, live = false;
  return {
    enter(p) {
      live = true;
      tw({ pour: 1 }, 1.8, 'power1.inOut');
      // Gas runs down the stream and the arms turn while the pointer stays.
      run ??= gsap.timeline({ repeat: -1, onUpdate: paint })
        .fromTo(st, { run: 0 }, { run: 1, duration: 0.9, ease: 'none', repeat: 9 }, 0)
        .fromTo(st, { turn: 0 }, { turn: 1, duration: 9, ease: 'none' }, 0)
        // The pair sways a little on its orbit, round where the pointer holds it.
        .fromTo(st, { sw: 0 }, { sw: 1, duration: 9, ease: 'none' }, 0);
      aim(p);
    },
    move: aim,
    leave() {
      live = false;
      gsap.to(st, { ...REST, duration: 2.2, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint, onComplete() { if (!live) { run?.kill(); run = null; } } });
    },
  };
}
