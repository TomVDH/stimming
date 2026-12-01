// Menu icon: humpyard. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-5.82 -5.82 139.64 139.64"};

export const markup = `<defs><linearGradient id="humpyard-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="humpyard-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="humpyard-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><filter id="humpyard-h" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"></feGaussianBlur></filter>
    <linearGradient id="humpyard-van" x1="0.2" y1="0" x2="0.5" y2="1"><stop offset="0" style="stop-color: oklch(0.62 0.16 38); stop-opacity: 1"></stop><stop offset="0.5" style="stop-color: oklch(0.5 0.15 33); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.34 0.11 28); stop-opacity: 1"></stop></linearGradient><linearGradient id="humpyard-end" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.52 0.14 35); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.3 0.09 28); stop-opacity: 1"></stop></linearGradient><linearGradient id="humpyard-roof" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: oklch(0.84 0.07 74); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.6 0.06 58); stop-opacity: 1"></stop></linearGradient>
    <linearGradient id="humpyard-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.38 0.02 66); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.17 0.01 250); stop-opacity: 1"></stop></linearGradient><linearGradient id="humpyard-sole" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.42 0.06 40); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.22 0.03 35); stop-opacity: 1"></stop></linearGradient><radialGradient id="humpyard-wheel" cx="0.4" cy="0.35" r="0.65"><stop offset="0" style="stop-color: oklch(0.66 0.05 72); stop-opacity: 1"></stop><stop offset="0.6" style="stop-color: oklch(0.42 0.03 62); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.26 0.02 50); stop-opacity: 1"></stop></radialGradient><linearGradient id="humpyard-ballast" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.48 0.045 64); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.2 0.02 50); stop-opacity: 1"></stop></linearGradient><linearGradient id="humpyard-ret" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.7 0.08 76); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.36 0.03 60); stop-opacity: 1"></stop></linearGradient>
    <radialGradient id="humpyard-spark" cx="0.8" cy="0.5" r="0.7"><stop offset="0" style="stop-color: oklch(0.99 0.04 95); stop-opacity: 1"></stop><stop offset="0.45" style="stop-color: oklch(0.93 0.13 86); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.78 0.17 60); stop-opacity: 1"></stop></radialGradient><radialGradient id="humpyard-halo" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.78 0.14 65); stop-opacity: 0.34"></stop><stop offset="0.55" style="stop-color: oklch(0.78 0.14 65); stop-opacity: 0.1"></stop><stop offset="1" style="stop-color: oklch(0.78 0.14 65); stop-opacity: 0"></stop></radialGradient><radialGradient id="humpyard-hot" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.9 0.14 80); stop-opacity: 0.9"></stop><stop offset="0.5" style="stop-color: oklch(0.78 0.16 62); stop-opacity: 0.4"></stop><stop offset="1" style="stop-color: oklch(0.7 0.16 55); stop-opacity: 0"></stop></radialGradient>
          <mask id="humpyard-fade" maskUnits="userSpaceOnUse" x="-20" y="0" width="168" height="128"><rect x="-20" y="0" width="168" height="128" fill="url(#humpyard-fadeg)"></rect></mask>
          <linearGradient id="humpyard-fadeg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="128" y2="0"><stop offset="0" style="stop-color: #000; stop-opacity: 1"></stop><stop offset="0.16" style="stop-color: #fff; stop-opacity: 1"></stop><stop offset="0.84" style="stop-color: #fff; stop-opacity: 1"></stop><stop offset="1" style="stop-color: #000; stop-opacity: 1"></stop></linearGradient></defs>
        <ellipse cx="46" cy="46" rx="62" ry="48" fill="url(#humpyard-halo)"></ellipse>
        <g mask="url(#humpyard-fade)">
          <path d="M-5.91 104.78A154 154 0 0 1 133.91 104.78L134 112L-6 112Z" fill="url(#humpyard-ballast)"></path><path d="M-5.91 104.78A154 154 0 0 1 133.91 104.78L134 112L-6 112Z" fill="url(#humpyard-lit)"></path><path d="M-5.91 104.78A154 154 0 0 1 133.91 104.78L134 112L-6 112Z" fill="none" stroke="url(#humpyard-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <path d="M-7.5 101.67A157.5 157.5 0 0 1 135.5 101.67" fill="none" stroke="oklch(0.32 0.02 60)" stroke-width="5"></path>
          <path d="M-8.18 100.33A159 159 0 0 1 136.18 100.33" fill="none" stroke="oklch(0.86 0.1 75)" stroke-width="2"></path>
        </g>
        <ellipse class="glow" cx="105.93" cy="85.52" rx="20" ry="11" fill="url(#humpyard-hot)" opacity="0.6"></ellipse>
        
      <g class="wagon" transform="rotate(3 64 242)" opacity="1"><g transform="translate(64 82)">
        <g transform="translate(-30.81 2.99) rotate(-11.1)">
          <g class="wheel" data-c="-8 -7.2" transform="rotate(66.67 -8 -7.2)"><path d="M-0.8 -7.2A7.2 7.2 0 1 1 -15.2 -7.2A7.2 7.2 0 1 1 -0.8 -7.2Z" fill="url(#humpyard-wheel)"></path><path d="M-0.8 -7.2A7.2 7.2 0 1 1 -15.2 -7.2A7.2 7.2 0 1 1 -0.8 -7.2Z" fill="url(#humpyard-lit)"></path><path d="M-0.8 -7.2A7.2 7.2 0 1 1 -15.2 -7.2A7.2 7.2 0 1 1 -0.8 -7.2Z" fill="none" stroke="url(#humpyard-rim)" stroke-width="2" stroke-linejoin="round"></path><rect x="-13.6" y="-8.7" width="11.2" height="3" rx="1.5" fill="oklch(0.3 0.02 50)"></rect></g><g class="wheel" data-c="8 -7.2" transform="rotate(66.67 8 -7.2)"><path d="M15.2 -7.2A7.2 7.2 0 1 1 0.8 -7.2A7.2 7.2 0 1 1 15.2 -7.2Z" fill="url(#humpyard-wheel)"></path><path d="M15.2 -7.2A7.2 7.2 0 1 1 0.8 -7.2A7.2 7.2 0 1 1 15.2 -7.2Z" fill="url(#humpyard-lit)"></path><path d="M15.2 -7.2A7.2 7.2 0 1 1 0.8 -7.2A7.2 7.2 0 1 1 15.2 -7.2Z" fill="none" stroke="url(#humpyard-rim)" stroke-width="2" stroke-linejoin="round"></path><rect x="2.4" y="-8.7" width="11.2" height="3" rx="1.5" fill="oklch(0.3 0.02 50)"></rect></g>
          <path d="M-14 -19H14L7 -6H-7Z" fill="url(#humpyard-steel)"></path><path d="M-14 -19H14L7 -6H-7Z" fill="url(#humpyard-lit)"></path><path d="M-14 -19H14L7 -6H-7Z" fill="none" stroke="url(#humpyard-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <rect x="-10.2" y="-9.4" width="4.4" height="4.4" rx="1" fill="oklch(0.56 0.03 70)"></rect><rect x="5.8" y="-9.4" width="4.4" height="4.4" rx="1" fill="oklch(0.56 0.03 70)"></rect>
        </g><g transform="translate(30.81 2.99) rotate(11.1)">
          <g class="wheel" data-c="-8 -7.2" transform="rotate(66.67 -8 -7.2)"><path d="M-0.8 -7.2A7.2 7.2 0 1 1 -15.2 -7.2A7.2 7.2 0 1 1 -0.8 -7.2Z" fill="url(#humpyard-wheel)"></path><path d="M-0.8 -7.2A7.2 7.2 0 1 1 -15.2 -7.2A7.2 7.2 0 1 1 -0.8 -7.2Z" fill="url(#humpyard-lit)"></path><path d="M-0.8 -7.2A7.2 7.2 0 1 1 -15.2 -7.2A7.2 7.2 0 1 1 -0.8 -7.2Z" fill="none" stroke="url(#humpyard-rim)" stroke-width="2" stroke-linejoin="round"></path><rect x="-13.6" y="-8.7" width="11.2" height="3" rx="1.5" fill="oklch(0.3 0.02 50)"></rect></g><g class="wheel" data-c="8 -7.2" transform="rotate(66.67 8 -7.2)"><path d="M15.2 -7.2A7.2 7.2 0 1 1 0.8 -7.2A7.2 7.2 0 1 1 15.2 -7.2Z" fill="url(#humpyard-wheel)"></path><path d="M15.2 -7.2A7.2 7.2 0 1 1 0.8 -7.2A7.2 7.2 0 1 1 15.2 -7.2Z" fill="url(#humpyard-lit)"></path><path d="M15.2 -7.2A7.2 7.2 0 1 1 0.8 -7.2A7.2 7.2 0 1 1 15.2 -7.2Z" fill="none" stroke="url(#humpyard-rim)" stroke-width="2" stroke-linejoin="round"></path><rect x="2.4" y="-8.7" width="11.2" height="3" rx="1.5" fill="oklch(0.3 0.02 50)"></rect></g>
          <path d="M-14 -19H14L7 -6H-7Z" fill="url(#humpyard-steel)"></path><path d="M-14 -19H14L7 -6H-7Z" fill="url(#humpyard-lit)"></path><path d="M-14 -19H14L7 -6H-7Z" fill="none" stroke="url(#humpyard-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <rect x="-10.2" y="-9.4" width="4.4" height="4.4" rx="1" fill="oklch(0.56 0.03 70)"></rect><rect x="5.8" y="-9.4" width="4.4" height="4.4" rx="1" fill="oklch(0.56 0.03 70)"></rect>
        </g>
        <path d="M-47 -20H47V-8.5Q47 -7.5 46 -7.5H40V-11H-40V-7.5H-46Q-47 -7.5 -47 -8.5Z" fill="url(#humpyard-sole)"></path><path d="M-47 -20H47V-8.5Q47 -7.5 46 -7.5H40V-11H-40V-7.5H-46Q-47 -7.5 -47 -8.5Z" fill="url(#humpyard-lit)"></path><path d="M-47 -20H47V-8.5Q47 -7.5 46 -7.5H40V-11H-40V-7.5H-46Q-47 -7.5 -47 -8.5Z" fill="none" stroke="url(#humpyard-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <rect x="-53" y="-17" width="7" height="5" rx="2" fill="oklch(0.56 0.03 70)"></rect><rect x="46" y="-17" width="7" height="5" rx="2" fill="oklch(0.56 0.03 70)"></rect>
        <g class="vbody" transform="rotate(0 0 -17)">
          <path d="M-44 -17L-44 -50L-51 -56L-51 -23Z" fill="url(#humpyard-end)"></path><path d="M-44 -17L-44 -50L-51 -56L-51 -23Z" fill="url(#humpyard-lit)"></path><path d="M-44 -17L-44 -50L-51 -56L-51 -23Z" fill="none" stroke="url(#humpyard-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <path d="M-44 -17L-44 -50Q0 -58 44 -50L44 -17Z" fill="url(#humpyard-van)"></path>
          <rect x="-41.6" y="-50" width="3.2" height="33" fill="oklch(0.42 0.13 31)"></rect><rect x="-32.6" y="-50" width="3.2" height="33" fill="oklch(0.42 0.13 31)"></rect><rect x="29.4" y="-50" width="3.2" height="33" fill="oklch(0.42 0.13 31)"></rect><rect x="38.4" y="-50" width="3.2" height="33" fill="oklch(0.42 0.13 31)"></rect>
          <rect x="-13" y="-49" width="26" height="31" fill="oklch(0.46 0.13 33)"></rect>
          <rect x="-16" y="-50.5" width="42" height="3.4" fill="oklch(0.3 0.06 30)"></rect><rect x="-16" y="-20.4" width="42" height="3.4" fill="oklch(0.3 0.06 30)"></rect>
          <rect x="7" y="-36" width="3" height="9" rx="1.5" fill="oklch(0.3 0.06 30)"></rect>
          <rect x="-27" y="-31" width="12" height="7" rx="1" fill="oklch(0.8 0.13 190)"></rect>
          <path d="M-44 -17L-44 -50Q0 -58 44 -50L44 -17Z" fill="url(#humpyard-lit)"></path>
          <path d="M-44 -50Q0 -58 44 -50L37 -56Q-7 -64 -51 -56Z" fill="url(#humpyard-roof)"></path><path d="M-44 -50Q0 -58 44 -50L37 -56Q-7 -64 -51 -56Z" fill="url(#humpyard-lit)"></path><path d="M-44 -50Q0 -58 44 -50L37 -56Q-7 -64 -51 -56Z" fill="none" stroke="url(#humpyard-rim)" stroke-width="2" stroke-linejoin="round"></path>
          <path d="M-44 -17L-44 -50Q0 -58 44 -50L44 -17Z" fill="none" stroke="url(#humpyard-rim)" stroke-width="2" stroke-linejoin="round"></path>
        </g>
      </g></g>
        <path d="M90.05 77.55A166.5 166.5 0 0 1 118.21 84.57L115.93 91.19A159.5 159.5 0 0 0 88.95 84.46Z" fill="url(#humpyard-ret)"></path><path d="M90.05 77.55A166.5 166.5 0 0 1 118.21 84.57L115.93 91.19A159.5 159.5 0 0 0 88.95 84.46Z" fill="url(#humpyard-lit)"></path><path d="M90.05 77.55A166.5 166.5 0 0 1 118.21 84.57L115.93 91.19A159.5 159.5 0 0 0 88.95 84.46Z" fill="none" stroke="url(#humpyard-rim)" stroke-width="2" stroke-linejoin="round"></path>
        
      <g class="rest"><path d="M108.92 86.2L97.29 80.15Q92.87 80.35 96.13 83.35Z" fill="url(#humpyard-spark)"></path><path d="M108.78 86.88L91.94 83.99Q87.75 85.41 91.7 87.39Z" fill="url(#humpyard-spark)"></path><path d="M108.83 87.57L93.8 89.03Q90.16 91.54 94.51 92.35Z" fill="url(#humpyard-spark)"></path><path d="M109.04 88.19L97.58 92.12Q94.72 95.49 99.12 95.15Z" fill="url(#humpyard-spark)"></path><path d="M109.39 88.69L102.23 92.66Q100.27 96.62 104.46 95.22Z" fill="url(#humpyard-spark)"></path><path d="M113.44 88.3L120.38 94.27Q124.76 94.84 122.08 91.33Z" fill="url(#humpyard-spark)"></path><path d="M113.72 87.57L120.21 90.69Q124.56 89.87 120.92 87.36Z" fill="url(#humpyard-spark)"></path></g>
      <g class="sparks"><path class="spark" d="M111.27 87.05L104.9 83.74Q100.78 84.31 104.09 86.83Z" data-dx="-16.14" data-dy="-4.21" data-o="111.27 87.05" fill="url(#humpyard-spark)" opacity="0"></path><path class="spark" d="M112.66 87.48L105.88 89.83Q103.47 93.22 107.57 92.55Z" data-dx="-18.94" data-dy="11.83" data-o="112.66 87.48" fill="url(#humpyard-spark)" opacity="0"></path><path class="spark" d="M113.96 87.9L117.99 93.84Q121.89 95.29 120.17 91.5Z" data-dx="13.74" data-dy="12.81" data-o="113.96 87.9" fill="url(#humpyard-spark)" opacity="0"></path><path class="spark" d="M115.15 88.29L109.39 84Q105.23 83.91 108.1 86.92Z" data-dx="-20.32" data-dy="-8.97" data-o="115.15 88.29" fill="url(#humpyard-spark)" opacity="0"></path><path class="spark" d="M116.25 88.66L109.18 89.91Q106.26 92.88 110.42 92.86Z" data-dx="-19.49" data-dy="8.24" data-o="116.25 88.66" fill="url(#humpyard-spark)" opacity="0"></path><path class="spark" d="M117.24 89L122.09 94.3Q126.16 95.17 123.91 91.67Z" data-dx="20.13" data-dy="13.93" data-o="117.24 89" fill="url(#humpyard-spark)" opacity="0"></path><path class="spark" d="M118.15 89.32L111.27 87.26Q107.33 88.6 111.06 90.45Z" data-dx="-23.26" data-dy="-1.53" data-o="118.15 89.32" fill="url(#humpyard-spark)" opacity="0"></path><path class="spark" d="M118.95 89.6L111.87 88.41Q108.13 90.22 112.05 91.6Z" data-dx="-20.85" data-dy="1.19" data-o="118.95 89.6" fill="url(#humpyard-spark)" opacity="0"></path><path class="spark" d="M119.66 89.86L123.6 95.86Q127.48 97.36 125.82 93.55Z" data-dx="12.89" data-dy="12.36" data-o="119.66 89.86" fill="url(#humpyard-spark)" opacity="0"></path><path class="spark" d="M120.27 90.09L113.66 92.88Q111.47 96.42 115.52 95.47Z" data-dx="-18.53" data-dy="13.33" data-o="120.27 90.09" fill="url(#humpyard-spark)" opacity="0"></path><path class="spark" d="M120.79 90.28L113.64 90.95Q110.49 93.66 114.64 93.99Z" data-dx="-14.97" data-dy="4.92" data-o="120.79 90.28" fill="url(#humpyard-spark)" opacity="0"></path><path class="spark" d="M121.21 90.44L125.77 95.99Q129.79 97.07 127.73 93.46Z" data-dx="16.64" data-dy="12.88" data-o="121.21 90.44" fill="url(#humpyard-spark)" opacity="0"></path></g>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'humpyard');
  // Hump yard: a box van crests the hump (icon spike humpyard-1, A).
  // The van turns about the hump's centre, so it rolls along the rail.
  // Play rolls the van into the retarder; sparks fly off the wheels.
  // The van clanks, fades, and the next van comes over the crest.
  // Rest puts the van back on the crest with its spark spray.
  {
    const svg = $('humpyard').querySelector('svg');
    const wagon = svg.querySelector('.wagon'), wheels = [...svg.querySelectorAll('.wheel')];
    const sparks = svg.querySelectorAll('.spark'), spray = svg.querySelector('.rest'), glow = svg.querySelector('.glow');
    // The hump: radius 160 about (64, 242). A wheel has radius 7.2.
    const st = { x: 3, op: 1 };
    const draw = () => {
      wagon.setAttribute('transform', `rotate(${st.x.toFixed(2)} 64 242)`);
      wagon.setAttribute('opacity', st.op.toFixed(2));
      wheels.forEach(w => w.setAttribute('transform', `rotate(${(st.x * 160 / 7.2).toFixed(1)} ${w.dataset.c})`));
    };
    let tl = null;
    toys.humpyard = {
      play() {
        if (tl) tl.kill();
        gsap.set(st, { x: 3, op: 1 });
        tl = gsap.timeline({ repeat: -1, repeatDelay: 0.25, defaults: { onUpdate: draw } })
          .to(spray, { opacity: 0, duration: 0.15 }, 0)
          .to(st, { x: 7, duration: 0.75, ease: 'power2.out' }, 0)
          .fromTo(sparks, { x: 0, y: 0, opacity: 1, scale: 1 }, { keyframes: { x: [(i, d) => +d.dataset.dx * 0.6, (i, d) => +d.dataset.dx], y: [(i, d) => +d.dataset.dy * 0.6, (i, d) => +d.dataset.dy + 12] }, opacity: 0, scale: 0.5, svgOrigin: (i, d) => d.dataset.o, duration: 0.45, ease: 'power1.out', stagger: 0.05 }, 0)
          .fromTo(glow, { opacity: 0.6 }, { keyframes: { opacity: [1, 1, 0] }, duration: 0.8 }, 0)
          .to(st, { x: 6.4, duration: 0.08, ease: 'power1.out' })
          .to(st, { x: 7, duration: 0.4, ease: 'elastic.out(1, 0.4)' })
          .to(st, { x: 8.5, op: 0, duration: 0.3, ease: 'power1.in' })
          .set(st, { x: -10 })
          .to(st, { x: -1, op: 1, duration: 0.9, ease: 'sine.out' })
          .to(st, { x: 3, duration: 0.5, ease: 'power2.in' })
          .to(glow, { opacity: 0.6, duration: 0.3 }, '<');
        return tl;
      },
      rest() {
        if (tl) tl.kill();
        tl = null;
        gsap.to(st, { x: 3, op: 1, duration: 0.5, ease: 'power2.out', overwrite: 'auto', onUpdate: draw });
        gsap.to(sparks, { opacity: 0, duration: 0.2 });
        gsap.to(spray, { opacity: 1, duration: 0.3, delay: 0.3 });
        gsap.to(glow, { opacity: 0.6, duration: 0.3 });
      },
    };
  }
  return toys["humpyard"];
}
