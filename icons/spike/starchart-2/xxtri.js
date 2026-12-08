// Icon candidate: Star Chart, XX Trianguli. An orange giant with a starspot wider than the Sun.
// Moving it to the menu changes the kit import to './kit.js'.
import { context } from '../../../shared/menu/icons/kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = { viewBox: '0 0 128 128', 'data-box': '8 8 112 112' };

// R: the giant's radius, about 10.5 suns. RSUN: the Sun to the same scale.
const C = [64, 62], R = 46, RSUN = 4.4, PA = -18;
const f = n => +n.toFixed(2);
const DEG = Math.PI / 180;
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// Spots sit near the pole and at high latitudes, as the Doppler maps show.
// lat, lon and a (the spot's angular radius) are in degrees; one spot is far wider than the Sun.
// Big spots are groups of patches, so their edges are ragged.
const SPOTS = [
  { lat: 90, lon: 0, a: 20 }, { lat: 76, lon: 200, a: 10 }, { lat: 78, lon: 60, a: 8 },
  { lat: 60, lon: 15, a: 16 }, { lat: 64, lon: -4, a: 10 }, { lat: 55, lon: 32, a: 9 }, { lat: 52, lon: 8, a: 6 },
  { lat: 56, lon: 140, a: 11 }, { lat: 51, lon: 152, a: 6 },
  { lat: 46, lon: 250, a: 9 }, { lat: 42, lon: 262, a: 5 },
  { lat: 18, lon: 70, a: 4 }, { lat: -8, lon: 190, a: 3.5 }, { lat: 22, lon: 315, a: 4 },
];
// Bright plage rings round the big groups.
const PLAGE = [{ lat: 60, lon: 15, a: 27 }, { lat: 55, lon: 143, a: 17 }, { lat: 45, lon: 254, a: 14 }];
// Bright convection cells: never a regular pattern.
const CELLS = Array.from({ length: 11 }, (_, i) => ({ lat: -55 + 100 * hash(i + 2), lon: i * 33 + 20 * hash(i + 5), a: 12 + 8 * hash(i + 8) }));

export const markup = `<defs>
  <linearGradient id="sck-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.6"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient>
  <radialGradient id="sck-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.26"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient>
  <radialGradient id="sck-body" cx="0.46" cy="0.44" r="0.6"><stop offset="0" style="stop-color: oklch(0.9 0.1 78)"/><stop offset="0.5" style="stop-color: oklch(0.73 0.18 56)"/><stop offset="0.85" style="stop-color: oklch(0.53 0.18 40)"/><stop offset="1" style="stop-color: oklch(0.42 0.13 36)"/></radialGradient>
  <radialGradient id="sck-limb"><stop offset="0.55" style="stop-color: oklch(0.2 0.06 35); stop-opacity: 0"/><stop offset="0.88" style="stop-color: oklch(0.2 0.06 35); stop-opacity: 0.3"/><stop offset="1" style="stop-color: oklch(0.16 0.05 30); stop-opacity: 0.6"/></radialGradient>
  <radialGradient id="sck-core" cx="0.44" cy="0.42" r="0.5"><stop offset="0" style="stop-color: oklch(0.98 0.05 88); stop-opacity: 0.5"/><stop offset="1" style="stop-color: oklch(0.9 0.1 78); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sck-cell"><stop offset="0" style="stop-color: oklch(0.96 0.08 85); stop-opacity: 0.45"/><stop offset="1" style="stop-color: oklch(0.86 0.12 70); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sck-pen"><stop offset="0" style="stop-color: oklch(0.26 0.07 38); stop-opacity: 0.92"/><stop offset="0.72" style="stop-color: oklch(0.34 0.09 40); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.42 0.11 44); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sck-umb"><stop offset="0" style="stop-color: oklch(0.1 0.03 35)"/><stop offset="0.7" style="stop-color: oklch(0.14 0.04 35); stop-opacity: 0.75"/><stop offset="1" style="stop-color: oklch(0.18 0.05 35); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sck-plage"><stop offset="0.55" style="stop-color: oklch(0.95 0.08 85); stop-opacity: 0"/><stop offset="0.78" style="stop-color: oklch(0.95 0.08 85); stop-opacity: 0.4"/><stop offset="1" style="stop-color: oklch(0.9 0.1 80); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sck-glow"><stop offset="0.7" style="stop-color: oklch(0.8 0.14 62); stop-opacity: 0"/><stop offset="0.8" style="stop-color: oklch(0.82 0.13 65); stop-opacity: 0.55"/><stop offset="1" style="stop-color: oklch(0.6 0.14 45); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sck-haze"><stop offset="0" style="stop-color: oklch(0.5 0.12 50); stop-opacity: 0.4"/><stop offset="0.6" style="stop-color: oklch(0.32 0.08 40); stop-opacity: 0.15"/><stop offset="1" style="stop-color: oklch(0.2 0.02 270); stop-opacity: 0"/></radialGradient>
  <radialGradient id="sck-sun"><stop offset="0" style="stop-color: #fff"/><stop offset="0.3" style="stop-color: oklch(0.96 0.06 92); stop-opacity: 0.8"/><stop offset="1" style="stop-color: oklch(0.85 0.12 80); stop-opacity: 0"/></radialGradient>
  <clipPath id="sck-clip"><circle cx="${C[0]}" cy="${C[1]}" r="${R}"/></clipPath>
</defs>
<circle cx="${C[0]}" cy="${C[1]}" r="64" fill="url(#sck-haze)"/>
<circle class="glow" cx="${C[0]}" cy="${C[1]}" r="${R / 0.8}" fill="url(#sck-glow)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#sck-body)"/>
<g clip-path="url(#sck-clip)">
  <g class="cells">${CELLS.map(() => '<ellipse fill="url(#sck-cell)"/>').join('')}</g>
  <g class="plages">${PLAGE.map(() => '<ellipse fill="url(#sck-plage)"/>').join('')}</g>
  <g class="spots">${SPOTS.map(() => '<ellipse class="pen" fill="url(#sck-pen)"/><ellipse class="umb" fill="url(#sck-umb)"/>').join('')}</g>
</g>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#sck-limb)"/>
<circle class="core" cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#sck-core)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="url(#sck-lit)"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${R}" fill="none" stroke="url(#sck-rim)" stroke-width="2"/>
<!-- A hard edge line, then a faint ring just outside it. -->
<circle cx="${C[0]}" cy="${C[1]}" r="${R + 0.8}" fill="none" stroke="oklch(0.92 0.09 75)" stroke-width="1" opacity="0.35"/>
<circle class="ring2" cx="${C[0]}" cy="${C[1]}" r="${R + 3.6}" fill="none" stroke="oklch(0.86 0.11 68)" stroke-width="1" opacity="0.22"/>
<!-- The Sun, to scale. -->
<g transform="translate(110 112)">
  <circle r="${RSUN * 2.4}" fill="url(#sck-sun)" opacity="0.6"/>
  <circle r="${RSUN}" fill="oklch(0.97 0.05 92)"/>
</g>`;

export function draw(svg) {
  const { gsap, reduce } = context(svg, 'starchart');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const cells = [...svg.querySelector('.cells').children], plages = [...svg.querySelector('.plages').children];
  const pens = [...svg.querySelectorAll('.pen')], umbs = [...svg.querySelectorAll('.umb')];
  const glow = svg.querySelector('.glow'), core = svg.querySelector('.core'), ring2 = svg.querySelector('.ring2');
  // rot: the star's turn in degrees. tilt: the pole's lean toward the eye. act: magnetic activity.
  // spin and grow belong to the loop while the pointer stays.
  const REST = { rot: 0, tilt: 30, act: 0, spin: 0 };
  const st = { ...REST, grow: 0 };
  // One patch on the sphere, drawn as an ellipse squashed toward the limb.
  const put = (e, lat, lon, a, op) => {
    const la = lat * DEG, lo = (lon + st.rot + st.spin) * DEG, t = st.tilt * DEG;
    const x = Math.cos(la) * Math.sin(lo), y = Math.sin(la), z = Math.cos(la) * Math.cos(lo);
    const yv = y * Math.cos(t) - z * Math.sin(t), zv = z * Math.cos(t) + y * Math.sin(t);
    if (zv < -0.2) { e.setAttribute('opacity', 0); return; }
    // Turn the view by the star's position angle on the sky.
    const p = PA * DEG, sx = x * Math.cos(p) - yv * Math.sin(p), sy = x * Math.sin(p) + yv * Math.cos(p);
    const cx = C[0] + R * sx, cy = C[1] - R * sy, k = Math.max(0.08, zv);
    e.setAttribute('cx', f(cx)); e.setAttribute('cy', f(cy));
    e.setAttribute('rx', f(R * a * DEG * k)); e.setAttribute('ry', f(R * a * DEG));
    e.setAttribute('transform', `rotate(${f(Math.atan2(-sy, sx) / DEG)} ${f(cx)} ${f(cy)})`);
    e.setAttribute('opacity', f(op * clamp(zv * 4 + 0.6, 0, 1)));
  };
  const paint = () => {
    CELLS.forEach((c, i) => put(cells[i], c.lat, c.lon, c.a, 0.8 + 0.2 * st.act));
    PLAGE.forEach((q, i) => put(plages[i], q.lat, q.lon, q.a, 0.7 + 0.3 * st.act));
    SPOTS.forEach((s, i) => {
      // Spots slowly swell and shrink while the pointer stays, never all at once.
      const a = s.a * (1 + 0.12 * st.act * Math.sin(st.grow * 2 * Math.PI + i * 1.7));
      put(pens[i], s.lat, s.lon, a, 0.85 + 0.15 * st.act);
      put(umbs[i], s.lat, s.lon, a * 0.55, 0.85 + 0.15 * st.act);
    });
    glow.setAttribute('opacity', f(0.65 + 0.35 * st.act));
    core.setAttribute('opacity', f(0.8 + 0.2 * st.act));
    ring2.setAttribute('opacity', f(0.22 + 0.13 * st.act));
  };
  paint();
  if (reduce) return { enter() {}, move() {}, leave() {} };
  const tw = (to, duration, ease = 'power2.out') => gsap.to(st, { ...to, duration, ease, overwrite: 'auto', onUpdate: paint });
  // The pointer turns the star; its spots roll into view and out again.
  // Its height leans the spotted pole toward the eye or away.
  const aim = p => p && tw({ rot: clamp((p[0] - C[0]) * 1.1, -70, 70), tilt: REST.tilt + clamp((p[1] - C[1]) * -0.2, -10, 10) }, 2.4, 'power2.inOut');
  let run = null;
  return {
    enter(p) {
      tw({ act: 1 }, 2.2, 'power1.inOut');
      aim(p);
      // While the pointer stays, the star keeps turning and its spots breathe.
      if (!run) {
        run = gsap.timeline({ repeat: -1, onUpdate: paint })
          .to(st, { spin: '+=360', duration: 48, ease: 'none' }, 0)
          .to(st, { grow: '+=1', duration: 12, ease: 'none', repeat: 3 }, 0);
        // The turn gathers speed slowly, never with a jolt.
        gsap.fromTo(run, { timeScale: 0 }, { timeScale: 1, duration: 2.5, ease: 'power1.in' });
      }
    },
    move: aim,
    leave() {
      run?.kill(); run = null;
      // The star comes home the shorter way round.
      const spin = st.spin + st.rot - (((st.spin + st.rot) % 360 + 540) % 360 - 180);
      tw({ ...REST, spin }, 2.4, 'power2.inOut');
    },
  };
}
