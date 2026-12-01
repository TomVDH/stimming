// Menu icon: railgun. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"16 16 98 98"};

export const markup = `
                <!-- Far shot (spike railgun-2 A), redrawn 2026-11-15: crescent ranges, a tall storm tower, the gun on the sand. -->
                <defs>
                  <linearGradient id="railgun-sky" x1="0" y1="16" x2="0" y2="94" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="oklch(0.6 0.035 295)"/><stop offset="0.6" stop-color="oklch(0.76 0.045 335)"/><stop offset="1" stop-color="oklch(0.87 0.05 62)"/></linearGradient>
                  <linearGradient id="railgun-gr" x1="0" y1="93" x2="0" y2="108" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="oklch(0.46 0.045 52)"/><stop offset="1" stop-color="oklch(0.34 0.04 45)"/></linearGradient>
                  <linearGradient id="railgun-sm" x1="0" y1="0" x2="-90" y2="-53.5" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="oklch(0.66 0.14 42)"/><stop offset="0.28" stop-color="oklch(0.5 0.05 330)"/><stop offset="1" stop-color="oklch(0.62 0.03 305)"/></linearGradient>
                  <radialGradient id="railgun-rk" cx="0.42" cy="0.42" r="0.6"><stop offset="0" stop-color="oklch(1 0.02 95)"/><stop offset="0.55" stop-color="oklch(0.95 0.07 85)"/><stop offset="1" stop-color="oklch(0.75 0.15 55)"/></radialGradient>
                  <radialGradient id="railgun-halo-g"><stop offset="0" stop-color="oklch(0.95 0.1 80)" stop-opacity="0.7"/><stop offset="1" stop-color="oklch(0.85 0.12 60)" stop-opacity="0"/></radialGradient>
                  <radialGradient id="railgun-fb-g"><stop offset="0" stop-color="oklch(1 0.02 95)"/><stop offset="0.4" stop-color="oklch(0.95 0.1 80)"/><stop offset="1" stop-color="oklch(0.75 0.16 45)" stop-opacity="0"/></radialGradient>
                  <filter id="railgun-gl" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="1.1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                  <filter id="railgun-soft" x="-0.2" y="-0.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="0.5"/></filter>
                  <clipPath id="railgun-cl"><rect x="16" y="16" width="92" height="92"/></clipPath>
                </defs>
                <g clip-path="url(#railgun-cl)">
                  <g id="railgun-scene">
                    <rect x="10" y="10" width="104" height="84" fill="url(#railgun-sky)"/>
                    <path d="M10 37H64M30 44H112M10 55H84M58 60H114M10 66H48M66 71H112" stroke="oklch(0.95 0.02 60)" stroke-width="2.2" stroke-linecap="round" opacity="0.32" filter="url(#railgun-soft)"/>
                    <path id="railgun-cirL" d="M10 37H64M30 44H112M10 55H84M58 60H114M10 66H48M66 71H112" stroke="oklch(0.98 0.05 80)" stroke-width="2.4" stroke-linecap="round" opacity="0" filter="url(#railgun-soft)"/>
                    <!-- Crescent ranges far out: two hazy layers, peaks tapering to the plain. -->
                    <path d="M10 93.5V87C17 85.6 23 81 28.5 75.6C31.5 72.6 33.6 71 35.8 72.6C39 75.2 43.5 79.4 50 81C56 82.4 60.5 79.2 64.5 75.2C67.4 72.2 69.4 70.6 71.8 72.2C75.4 75 80.6 80.4 88 82.2C94 83.6 98.2 80.2 102.2 77C104.8 75 106.8 74.6 108.8 76C111 77.6 112.8 80 114 81.8V93.5Z" fill="oklch(0.72 0.035 330)" opacity="0.85"/>
                    <path d="M47 92C46.5 84 46 74 47.6 66C46 61.5 48.5 57.5 51.6 58.6C52.2 55.4 56.4 54.4 58.4 57C61 55.6 64 57.6 63 60.6C65 63.6 64.4 76 65.4 92Z M41.5 57C50 53.4 62.5 52.8 78 55C69 56.6 53.5 57.6 41.5 57Z" fill="oklch(0.8 0.04 335)" opacity="0.5" filter="url(#railgun-soft)"/>
                    <path id="railgun-towL" d="M47 92C46.5 84 46 74 47.6 66C46 61.5 48.5 57.5 51.6 58.6C52.2 55.4 56.4 54.4 58.4 57C61 55.6 64 57.6 63 60.6C65 63.6 64.4 76 65.4 92Z M41.5 57C50 53.4 62.5 52.8 78 55C69 56.6 53.5 57.6 41.5 57Z" fill="oklch(0.98 0.06 80)" opacity="0" filter="url(#railgun-soft)"/>
                    <path d="M10 93.5V89.8C19 89 27.5 86.2 33.6 84C37.6 82.6 40.8 83 44 85C50 88.2 58 89.2 66 88.6C74 88 80.2 85.4 86 83.8C90 82.8 93.2 83.4 96 85.4C101 88.6 108 89.6 114 89.8V93.5Z" fill="oklch(0.58 0.04 335)" opacity="0.92"/>
                    <path d="M77 87C77 84 79.5 82.6 82 83.6C83 80.8 87.5 80.4 89.4 82.8C91.3 80.8 95.5 81.6 95.6 84.6C98.4 84.4 100.6 85.8 100.6 87.8H77Z M14 84C14 82 15.6 80.8 17.4 81.6C18.2 79.8 21 79.8 22 81.6C23.6 81.4 24.6 82.6 24.6 84Z" fill="oklch(0.9 0.03 50)" opacity="0.55" filter="url(#railgun-soft)"/>
                    <path id="railgun-hpL" d="M77 87C77 84 79.5 82.6 82 83.6C83 80.8 87.5 80.4 89.4 82.8C91.3 80.8 95.5 81.6 95.6 84.6C98.4 84.4 100.6 85.8 100.6 87.8H77Z M14 84C14 82 15.6 80.8 17.4 81.6C18.2 79.8 21 79.8 22 81.6C23.6 81.4 24.6 82.6 24.6 84Z" fill="oklch(0.98 0.06 80)" opacity="0" filter="url(#railgun-soft)"/>
                    <rect x="10" y="93.5" width="104" height="20" fill="url(#railgun-gr)"/>
                    <rect id="railgun-plain" x="10" y="93.5" width="104" height="20" fill="oklch(0.95 0.08 75)" opacity="0"/>
                    <g id="railgun-rock" transform="translate(101 54.5)">
                      <g id="railgun-trail">
                        <path d="M3.2 -4.44C2.57 -4.93 0.64 -6.3 -0.56 -7.39C-1.75 -8.48 -2.77 -9.84 -3.96 -10.99C-5.15 -12.13 -6.46 -13.19 -7.7 -14.26C-8.93 -15.32 -10.16 -16.34 -11.38 -17.39C-12.6 -18.43 -13.77 -19.5 -15.04 -20.51C-16.31 -21.52 -17.68 -22.43 -19 -23.46C-20.31 -24.49 -21.59 -25.71 -22.93 -26.67C-24.26 -27.63 -25.71 -28.29 -27.01 -29.21C-28.32 -30.14 -29.48 -31.28 -30.78 -32.22C-32.07 -33.15 -33.46 -33.91 -34.79 -34.82C-36.11 -35.73 -37.39 -36.78 -38.73 -37.69C-40.06 -38.6 -41.45 -39.42 -42.78 -40.3C-44.12 -41.17 -45.45 -42.04 -46.76 -42.95C-48.08 -43.85 -49.35 -44.81 -50.67 -45.71C-51.99 -46.61 -53.33 -47.49 -54.68 -48.36C-56.03 -49.22 -57.4 -50.06 -58.75 -50.91C-60.11 -51.77 -61.48 -52.56 -62.79 -53.47C-64.11 -54.37 -65.32 -55.46 -66.65 -56.33C-67.98 -57.19 -69.47 -57.79 -70.8 -58.66C-72.13 -59.53 -73.27 -60.78 -74.65 -61.54C-76.04 -62.3 -77.16 -63.97 -79.11 -63.24C-81.07 -62.5 -84.05 -60.6 -86.38 -57.12C-88.71 -53.63 -92.35 -45.63 -93.09 -42.33C-93.83 -39.03 -91.91 -38.48 -90.79 -37.34C-89.67 -36.2 -87.81 -36.17 -86.37 -35.49C-84.93 -34.81 -83.58 -33.97 -82.15 -33.28C-80.71 -32.59 -79.22 -32.02 -77.76 -31.37C-76.3 -30.73 -74.84 -30.09 -73.41 -29.39C-71.99 -28.7 -70.66 -27.85 -69.21 -27.2C-67.76 -26.56 -66.17 -26.2 -64.74 -25.52C-63.31 -24.85 -62.06 -23.82 -60.62 -23.14C-59.18 -22.47 -57.55 -22.12 -56.1 -21.46C-54.65 -20.81 -53.33 -19.92 -51.91 -19.24C-50.49 -18.56 -49.01 -18.04 -47.57 -17.4C-46.14 -16.75 -44.73 -16.05 -43.3 -15.37C-41.87 -14.68 -40.44 -13.97 -38.99 -13.3C-37.54 -12.64 -36.03 -12.04 -34.61 -11.38C-33.19 -10.72 -31.83 -9.99 -30.45 -9.35C-29.07 -8.7 -27.69 -8.19 -26.31 -7.51C-24.92 -6.83 -23.57 -5.97 -22.15 -5.26C-20.73 -4.55 -19.21 -3.94 -17.79 -3.24C-16.36 -2.55 -15.03 -1.78 -13.62 -1.1C-12.22 -0.42 -10.8 0.17 -9.36 0.84C-7.93 1.5 -6.1 2.36 -5.03 2.9C-3.95 3.44 -3.29 3.87 -2.94 4.07Z" fill="url(#railgun-sm)" filter="url(#railgun-soft)"/>
                        <path id="railgun-lip" d="M3.2 -4.44C2.57 -4.93 0.64 -6.3 -0.56 -7.39C-1.75 -8.48 -2.77 -9.84 -3.96 -10.99C-5.15 -12.13 -6.46 -13.19 -7.7 -14.26C-8.93 -15.32 -10.16 -16.34 -11.38 -17.39C-12.6 -18.43 -13.77 -19.5 -15.04 -20.51C-16.31 -21.52 -17.68 -22.43 -19 -23.46C-20.31 -24.49 -21.59 -25.71 -22.93 -26.67C-24.26 -27.63 -25.71 -28.29 -27.01 -29.21C-28.32 -30.14 -29.48 -31.28 -30.78 -32.22C-32.07 -33.15 -33.46 -33.91 -34.79 -34.82C-36.11 -35.73 -37.39 -36.78 -38.73 -37.69C-40.06 -38.6 -41.45 -39.42 -42.78 -40.3C-44.12 -41.17 -45.45 -42.04 -46.76 -42.95C-48.08 -43.85 -49.35 -44.81 -50.67 -45.71C-51.99 -46.61 -53.33 -47.49 -54.68 -48.36C-56.03 -49.22 -57.4 -50.06 -58.75 -50.91C-60.11 -51.77 -61.48 -52.56 -62.79 -53.47C-64.11 -54.37 -65.32 -55.46 -66.65 -56.33C-67.98 -57.19 -69.47 -57.79 -70.8 -58.66C-72.13 -59.53 -73.3 -60.72 -74.65 -61.54C-76.01 -62.35 -77.61 -63.17 -78.94 -63.56C-80.26 -63.95 -81.71 -64.81 -82.62 -63.89C-83.53 -62.97 -84.62 -59.58 -84.39 -58.01C-84.17 -56.44 -82.49 -55.49 -81.29 -54.49C-80.09 -53.49 -78.58 -52.82 -77.21 -52.01C-75.84 -51.21 -74.44 -50.46 -73.07 -49.67C-71.69 -48.87 -70.34 -48.03 -68.98 -47.21C-67.61 -46.4 -66.25 -45.59 -64.88 -44.79C-63.5 -43.99 -62.09 -43.25 -60.73 -42.44C-59.36 -41.62 -58.05 -40.7 -56.68 -39.88C-55.31 -39.07 -53.88 -38.38 -52.52 -37.57C-51.15 -36.75 -49.85 -35.83 -48.49 -35.01C-47.13 -34.18 -45.73 -33.45 -44.36 -32.63C-42.99 -31.81 -41.64 -30.94 -40.28 -30.1C-38.93 -29.26 -37.56 -28.43 -36.21 -27.6C-34.86 -26.76 -33.5 -25.94 -32.15 -25.09C-30.81 -24.25 -29.48 -23.39 -28.12 -22.54C-26.77 -21.69 -25.39 -20.88 -24.04 -20C-22.69 -19.12 -21.35 -18.16 -20.03 -17.25C-18.71 -16.34 -17.39 -15.45 -16.09 -14.53C-14.79 -13.61 -13.53 -12.65 -12.24 -11.72C-10.95 -10.78 -9.62 -9.88 -8.34 -8.92C-7.06 -7.95 -5.8 -6.93 -4.55 -5.92C-3.3 -4.92 -1.78 -3.64 -0.85 -2.89C0.08 -2.14 0.72 -1.67 1.03 -1.42Z" fill="oklch(0.84 0.035 330)" opacity="0.45" filter="url(#railgun-soft)"/>
                      </g>
                      <circle id="railgun-halo" r="15" fill="url(#railgun-halo-g)"/>
                      <circle id="railgun-ball" r="4.3" fill="url(#railgun-rk)"/>
                      <g id="railgun-sh" fill="oklch(0.8 0.14 55)"></g>
                    </g>
                    <g fill="oklch(0.27 0.025 45)">
                      <path d="M18 94.6H64V93H58.5V91.6H21.5V93H18Z"/>
                      <path d="M24 92V84.5L25.6 83.2V80.4H35L36.8 79.4H40.8V92Z"/>
                      <path d="M37.6 92L42 82.4L46.4 92H44.6L42 86.2L39.4 92Z"/>
                      <path d="M27.8 81L21.4 72.6M31 80.2L27.4 72.4M20.8 72.6H28.2M34.6 80V74.2" stroke="oklch(0.27 0.025 45)" stroke-width="0.85" fill="none"/>
                      <g id="railgun-gun" transform="rotate(-21.57 42 82)">
                        <g id="railgun-slide">
                          <rect x="37.6" y="79.8" width="9.4" height="4.4"/>
                          <rect x="46.4" y="80.9" width="12.2" height="2.2"/>
                          <rect x="58" y="80.3" width="2.4" height="3.4"/>
                          <g fill="oklch(0.8 0.14 90)" opacity="0.9"><rect x="49" y="80.9" width="0.9" height="2.2"/><rect x="53" y="80.9" width="0.9" height="2.2"/><rect x="56.4" y="80.9" width="0.9" height="2.2"/></g>
                          <circle id="railgun-core" cx="43" cy="82" r="1.6" fill="oklch(0.95 0.06 230)" opacity="0" filter="url(#railgun-gl)"/>
                          <polyline id="railgun-arc" fill="none" stroke="oklch(0.92 0.08 230)" stroke-width="0.6" opacity="0" filter="url(#railgun-gl)"/>
                        </g>
                      </g>
                    </g>
                    <circle id="railgun-muz" cx="0" cy="0" r="1" fill="oklch(0.98 0.05 220)" opacity="0" filter="url(#railgun-gl)"/>
                    <line id="railgun-bolt" stroke="oklch(0.99 0.03 230)" stroke-width="0.9" stroke-linecap="round" opacity="0" filter="url(#railgun-gl)"/>
                    <circle id="railgun-fb" cx="0" cy="0" r="2" fill="url(#railgun-fb-g)" opacity="0"/>
                    <circle id="railgun-ring" cx="0" cy="0" r="2" fill="none" stroke="oklch(0.98 0.04 85)" stroke-width="1" opacity="0"/>
                    <circle id="railgun-ring2" cx="0" cy="0" r="2" fill="none" stroke="oklch(0.98 0.04 85)" stroke-width="0.6" opacity="0"/>
                  </g>
                  <rect id="railgun-fl" x="16" y="16" width="92" height="92" fill="oklch(0.99 0.04 85)" opacity="0"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, el, d, ring, $, toys } = context(svg, 'railgun');
  // Far shot: the toy's frame at dusk; the rock follows the pointer, the barrel tracks it.
  // Resting on the tile charges and fires; the blast lights the cloud layers, near first.
  {
    const q = id => $(`railgun-${id}`), f = n => +n.toFixed(2), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const DEG = Math.PI / 180, T = [42, 82], MUZ = [59.6, 82], REST = [101, 54.5];
    const gun = q('gun'), slide = q('slide'), arc = q('arc'), core = q('core'), bolt = q('bolt'), rock = q('rock'), ball = q('ball'), halo = q('halo');
    const trail = q('trail'), lip = q('lip'), ring = q('ring'), ring2 = q('ring2'), fb = q('fb'), fl = q('fl'), muz = q('muz'), scene = q('scene'), plain = q('plain');
    const lit = [q('cirL'), q('towL'), q('hpL')];
    const shards = Array.from({ length: 8 }, () => el('path', { d: 'M-0.9 -0.7L0.8 -0.9L0.9 0.8L-0.7 0.9Z', opacity: 0 }, q('sh')));
    // A point turned a degrees counterclockwise about c.
    const turn = (p, c, a) => {
      const s = Math.sin(-a * DEG), k = Math.cos(-a * DEG), x = p[0] - c[0], y = p[1] - c[1];
      return [c[0] + x * k - y * s, c[1] + x * s + y * k];
    };
    // A jagged arc along the barrel; j sets how wild it is.
    const jag = (x0, x1, y0, j, n) => Array.from({ length: n + 1 }, (_, i) => `${f(x0 + (x1 - x0) * i / n)},${f(y0 + (i && i < n ? (Math.random() - 0.5) * 2 * j : 0))}`).join(' ');
    const st = { x: REST[0], y: REST[1], a: 0, rec: 0, c: 0 };
    const angle = () => clamp(Math.atan2(T[1] - st.y, st.x - T[0]) / DEG, 8, 44);
    const draw = () => {
      gun.setAttribute('transform', `rotate(${f(-st.a)} ${T[0]} ${T[1]})`);
      slide.setAttribute('transform', `translate(${f(-st.rec * 3)} 0)`);
      rock.setAttribute('transform', `translate(${f(st.x)} ${f(st.y)})`);
    };
    st.a = angle();
    draw();
    const aim = (p, snap) => gsap.to(st, { x: clamp(p[0], 66, 104), y: clamp(p[1], 30, 72), duration: snap ? 0.35 : 0.7, ease: 'power2.out', overwrite: 'auto', onUpdate() { st.a = angle(); draw(); } });
    const charge = c => {
      arc.setAttribute('points', jag(44, 59, 82, 0.3 + 1.3 * c, 8));
      arc.setAttribute('opacity', f(c * c));
      core.setAttribute('opacity', f(c));
      core.setAttribute('r', f(1 + 1.6 * c));
      // A full charge shakes the frame.
      const k = c > 0.55 ? (c - 0.55) * 1.1 : 0;
      scene.setAttribute('transform', k ? `translate(${f((Math.random() - 0.5) * k)} ${f((Math.random() - 0.5) * k)})` : '');
    };
    const fire = () => {
      const m = turn(MUZ, T, st.a), hx = st.x, hy = st.y;
      gsap.set(bolt, { attr: { x1: m[0], y1: m[1], x2: hx, y2: hy }, opacity: 1 });
      gsap.to(bolt, { opacity: 0, duration: 0.4, ease: 'power2.in' });
      gsap.fromTo(muz, { attr: { cx: m[0], cy: m[1], r: 1 }, opacity: 1 }, { attr: { r: 7 }, opacity: 0, duration: 0.45, ease: 'power2.out' });
      gsap.fromTo(st, { rec: 1 }, { rec: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)', onUpdate: draw });
      // The rock bursts into a fireball; two shells run out.
      const tl = gsap.timeline({ delay: 0.14 });
      tl.to([ball, halo], { opacity: 0, duration: 0.12 }, 0)
        .fromTo(fb, { attr: { cx: hx, cy: hy, r: 3 }, opacity: 1 }, { attr: { r: 15 }, opacity: 0, duration: 1.3, ease: 'power2.out' }, 0)
        .fromTo(fl, { opacity: 0.65 }, { opacity: 0, duration: 0.9, ease: 'power2.out' }, 0)
        .fromTo(ring, { attr: { cx: hx, cy: hy, r: 3 }, opacity: 0.9 }, { attr: { r: 60 }, opacity: 0, duration: 1.8, ease: 'power2.out' }, 0)
        .fromTo(ring2, { attr: { cx: hx, cy: hy, r: 2 }, opacity: 0.7 }, { attr: { r: 34 }, opacity: 0, duration: 1.5, ease: 'power2.out' }, 0.15)
        .fromTo(plain, { opacity: 0.5 }, { opacity: 0, duration: 1.1 }, 0)
        .fromTo(lip, { opacity: 1 }, { opacity: 0.45, duration: 1 }, 0)
        .to(trail, { opacity: 0.25, duration: 1.6, ease: 'power1.in' }, 0.3);
      shards.forEach((s, i) => {
        const a = i / shards.length * Math.PI * 2 + Math.random() * 0.6;
        tl.fromTo(s, { x: 0, y: 0, rotation: 0, opacity: 1 }, { x: Math.cos(a) * 11, y: Math.sin(a) * 11 + 5, rotation: 200, opacity: 0, duration: 1.3, ease: 'power2.out' }, 0);
      });
      // Light reaches each cloud layer by its distance from the hit.
      lit.forEach((l, i) => tl.fromTo(l, { opacity: 0 }, { opacity: [0.9, 0.7, 0.75][i], duration: 0.1, yoyo: true, repeat: 1, repeatDelay: 0.3 + 0.12 * i }, 0.02 + 0.09 * i));
      // A fresh rock and a fresh trail grow back.
      const g = { k: 0, t: 0 };
      const grow = () => {
        ball.setAttribute('r', f(4.3 * g.k)); halo.setAttribute('r', f(10 * g.k));
        trail.setAttribute('transform', `scale(${f(Math.max(g.t, 0.001))})`);
      };
      tl.add(() => { gsap.set([ball, halo, trail], { opacity: 1 }); grow(); }, 1.7)
        .to(g, { k: 1, duration: 0.5, ease: 'power2.out', onUpdate: grow }, 1.7)
        .to(g, { t: 1, duration: 1.1, ease: 'power2.out', onUpdate: grow }, 1.7);
    };
    let cyc = null;
    const start = () => {
      cyc?.kill();
      cyc = gsap.timeline({ repeat: -1, repeatDelay: 0.4 })
        .to(st, { c: 1, duration: 1.3, ease: 'power1.in', onUpdate: () => charge(st.c) })
        .add(() => { st.c = 0; charge(0); fire(); })
        .to({}, { duration: 2.1 });
    };
    toys.railgun = {
      enter(p) { if (p) aim(p, true); start(); },
      move(p) { if (p) aim(p); },
      leave() {
        cyc?.kill(); cyc = null;
        gsap.to(st, { c: 0, duration: 0.3, onUpdate: () => charge(st.c) });
        aim(REST);
      },
      play() { toys.railgun.enter(null); return { kill() {} }; },
      rest() { toys.railgun.leave(); },
    };
  }
  return toys["railgun"];
}
