// Menu icon: spark. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"9 17 112 81"};

export const markup = `
                <defs>
                  <linearGradient id="spark-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.9 0.006 250)"/><stop offset="0.55" stop-color="oklch(0.58 0.012 255)"/><stop offset="1" stop-color="oklch(0.34 0.015 260)"/></linearGradient>
                  <radialGradient id="spark-face" cx="0.36" cy="0.3" r="0.85"><stop offset="0" stop-color="oklch(0.95 0.035 92)"/><stop offset="0.6" stop-color="oklch(0.84 0.045 90)"/><stop offset="1" stop-color="oklch(0.68 0.05 80)"/></radialGradient>
                  <linearGradient id="spark-shell" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="oklch(0.78 0.1 192)"/><stop offset="0.55" stop-color="oklch(0.6 0.095 195)"/><stop offset="1" stop-color="oklch(0.42 0.08 205)"/></linearGradient>
                  <linearGradient id="spark-brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="oklch(0.55 0.09 70)"/><stop offset="0.35" stop-color="oklch(0.9 0.11 90)"/><stop offset="1" stop-color="oklch(0.5 0.09 65)"/></linearGradient>
                  <radialGradient id="spark-hub" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="oklch(0.95 0.09 95)"/><stop offset="1" stop-color="oklch(0.62 0.12 70)"/></radialGradient>
                  <radialGradient id="spark-glow"><stop offset="0" stop-color="oklch(0.98 0.06 95)"/><stop offset="0.3" stop-color="oklch(0.84 0.16 70)" stop-opacity="0.6"/><stop offset="1" stop-color="oklch(0.66 0.19 45)" stop-opacity="0"/></radialGradient>
                </defs>
                <!-- The fluted brass flint post rises from the foot to the wheel. -->
                <rect x="55" y="70" width="8.4" height="25" rx="2" fill="url(#spark-brass)"/>
                <!-- The wheel: a knurled steel tread round a cream face with five swept slots. -->
                <circle cx="56" cy="47" r="30" fill="url(#spark-steel)"/>
                <circle id="spark-knurl" cx="56" cy="47" r="28.4" fill="none" stroke="oklch(0.28 0.012 255)" stroke-opacity="0.7" stroke-width="3.2" stroke-dasharray="2.2 2.76"/>
                <circle cx="56" cy="47" r="25.6" fill="url(#spark-face)"/>
                <g id="spark-slots" fill="oklch(0.3 0.02 250)">
                  <path d="M55.15 36.57L55.53 35.05L56.39 33.79L57.53 32.71L58.9 31.84L60.45 31.2L62.14 30.82L63.91 30.72L65.71 30.92L67.5 31.4L69.23 32.17L70.83 33.23L72.18 34.76L71.12 36.85L69.37 37.01L67.87 37.05L66.51 37.12L65.27 37.24L64.12 37.37L63.06 37.52L62.06 37.65L61.09 37.79L60.12 37.91L59.15 38.04L58.12 38.17L56.85 38.19Z"/>
                  <path d="M45.82 44.58L44.49 43.75L43.56 42.55L42.89 41.13L42.48 39.55L42.35 37.88L42.51 36.16L42.96 34.45L43.7 32.79L44.72 31.24L45.98 29.84L47.49 28.64L49.36 27.83L51.02 29.48L50.63 31.2L50.2 32.63L49.85 33.95L49.58 35.17L49.35 36.3L49.16 37.35L48.98 38.35L48.81 39.32L48.63 40.27L48.45 41.24L48.26 42.26L47.88 43.47Z"/>
                  <path d="M50.56 55.93L49.36 56.94L47.92 57.45L46.36 57.66L44.74 57.56L43.11 57.17L41.52 56.48L40.04 55.52L38.69 54.3L37.53 52.86L36.58 51.23L35.91 49.42L35.72 47.39L37.8 46.32L39.31 47.22L40.54 48.07L41.69 48.81L42.76 49.45L43.77 50.01L44.71 50.52L45.61 51L46.47 51.47L47.32 51.93L48.19 52.4L49.1 52.9L50.13 53.63Z"/>
                  <path d="M62.81 54.94L63.4 56.39L63.44 57.91L63.16 59.46L62.56 60.97L61.69 62.4L60.55 63.7L59.17 64.82L57.6 65.72L55.87 66.38L54.02 66.77L52.09 66.86L50.11 66.41L49.73 64.1L51.05 62.94L52.25 62.03L53.3 61.17L54.24 60.35L55.09 59.56L55.86 58.82L56.59 58.12L57.3 57.44L58.01 56.78L58.72 56.1L59.48 55.39L60.49 54.63Z"/>
                  <path d="M65.65 42.97L67.22 42.86L68.68 43.29L70.06 44.04L71.32 45.08L72.41 46.35L73.29 47.84L73.92 49.49L74.3 51.27L74.39 53.12L74.19 54.99L73.68 56.85L72.64 58.6L70.32 58.25L69.63 56.63L69.14 55.22L68.64 53.94L68.15 52.8L67.67 51.75L67.2 50.78L66.76 49.87L66.33 48.99L65.92 48.11L65.49 47.22L65.05 46.29L64.64 45.08Z"/>
                </g>
                <circle cx="56" cy="47" r="22.6" fill="none" stroke="oklch(0.74 0.12 80)" stroke-width="2"/>
                <circle cx="56" cy="47" r="30" fill="url(#lit)"/>
                <circle cx="56" cy="47" r="30" fill="none" stroke="url(#rim)" stroke-width="2"/>
                <!-- The turquoise body sweeps up the back and over to the axle. -->
                <path d="M74.6 96.5L30.5 96.5L29.67 96.33L28.56 96.16L27.23 95.98L25.76 95.77L24.18 95.51L22.57 95.18L20.99 94.78L19.49 94.27L18.14 93.65L17 92.9L16.01 92L15.07 90.97L14.2 89.83L13.39 88.58L12.65 87.26L11.98 85.87L11.39 84.43L10.88 82.96L10.44 81.48L10.1 80L9.84 78.49L9.65 76.91L9.54 75.27L9.51 73.59L9.56 71.88L9.68 70.16L9.89 68.45L10.18 66.76L10.55 65.11L11 63.5L11.54 61.91L12.19 60.29L12.92 58.67L13.73 57.06L14.62 55.48L15.58 53.93L16.6 52.45L17.69 51.03L18.82 49.71L20 48.5L21.24 47.37L22.56 46.28L23.94 45.25L25.39 44.29L26.89 43.41L28.44 42.6L30.04 41.89L31.67 41.28L33.32 40.78L35 40.4L36.81 40.18L38.81 40.14L40.93 40.25L43.12 40.46L45.3 40.75L47.4 41.08L49.36 41.41L51.11 41.72L52.59 41.96L53.72 42.11L55.4 41.63L57.14 41.72L58.76 42.36L60.09 43.48L61 44.96L61.39 46.66L61.22 48.4L60.5 49.98L59.32 51.26L57.79 52.1L56.07 52.4L54.35 52.14L52.8 51.35L51.58 50.1L50.87 49.95L49.96 49.7L48.89 49.39L47.69 49.05L46.38 48.72L45.01 48.42L43.61 48.18L42.2 48.05L40.82 48.04L39.5 48.2L38.18 48.51L36.79 48.92L35.37 49.43L33.91 50.04L32.46 50.72L31.04 51.49L29.65 52.31L28.34 53.2L27.11 54.13L26 55.1L24.97 56.15L23.98 57.31L23.04 58.56L22.16 59.87L21.35 61.23L20.61 62.62L19.94 64.01L19.37 65.38L18.88 66.72L18.5 68L18.22 69.25L18.05 70.52L17.97 71.78L17.98 73.04L18.07 74.28L18.23 75.5L18.45 76.69L18.72 77.84L19.04 78.95L19.4 80L19.8 81.01L20.27 81.99L20.79 82.94L21.37 83.85L22.01 84.72L22.7 85.56L23.44 86.35L24.24 87.08L25.1 87.77L26 88.4L27.04 88.97L28.25 89.48L29.58 89.95L30.99 90.36L32.41 90.72L33.8 91.05L35.11 91.34L36.28 91.59L37.26 91.81L38 92L69.5 93.8L73.4 94.4Z" fill="url(#spark-shell)"/>
                <path d="M74.6 96.5L30.5 96.5L29.67 96.33L28.56 96.16L27.23 95.98L25.76 95.77L24.18 95.51L22.57 95.18L20.99 94.78L19.49 94.27L18.14 93.65L17 92.9L16.01 92L15.07 90.97L14.2 89.83L13.39 88.58L12.65 87.26L11.98 85.87L11.39 84.43L10.88 82.96L10.44 81.48L10.1 80L9.84 78.49L9.65 76.91L9.54 75.27L9.51 73.59L9.56 71.88L9.68 70.16L9.89 68.45L10.18 66.76L10.55 65.11L11 63.5L11.54 61.91L12.19 60.29L12.92 58.67L13.73 57.06L14.62 55.48L15.58 53.93L16.6 52.45L17.69 51.03L18.82 49.71L20 48.5L21.24 47.37L22.56 46.28L23.94 45.25L25.39 44.29L26.89 43.41L28.44 42.6L30.04 41.89L31.67 41.28L33.32 40.78L35 40.4L36.81 40.18L38.81 40.14L40.93 40.25L43.12 40.46L45.3 40.75L47.4 41.08L49.36 41.41L51.11 41.72L52.59 41.96L53.72 42.11L55.4 41.63L57.14 41.72L58.76 42.36L60.09 43.48L61 44.96L61.39 46.66L61.22 48.4L60.5 49.98L59.32 51.26L57.79 52.1L56.07 52.4L54.35 52.14L52.8 51.35L51.58 50.1L50.87 49.95L49.96 49.7L48.89 49.39L47.69 49.05L46.38 48.72L45.01 48.42L43.61 48.18L42.2 48.05L40.82 48.04L39.5 48.2L38.18 48.51L36.79 48.92L35.37 49.43L33.91 50.04L32.46 50.72L31.04 51.49L29.65 52.31L28.34 53.2L27.11 54.13L26 55.1L24.97 56.15L23.98 57.31L23.04 58.56L22.16 59.87L21.35 61.23L20.61 62.62L19.94 64.01L19.37 65.38L18.88 66.72L18.5 68L18.22 69.25L18.05 70.52L17.97 71.78L17.98 73.04L18.07 74.28L18.23 75.5L18.45 76.69L18.72 77.84L19.04 78.95L19.4 80L19.8 81.01L20.27 81.99L20.79 82.94L21.37 83.85L22.01 84.72L22.7 85.56L23.44 86.35L24.24 87.08L25.1 87.77L26 88.4L27.04 88.97L28.25 89.48L29.58 89.95L30.99 90.36L32.41 90.72L33.8 91.05L35.11 91.34L36.28 91.59L37.26 91.81L38 92L69.5 93.8L73.4 94.4Z" fill="url(#lit)"/>
                <path d="M74.6 96.5L30.5 96.5L29.67 96.33L28.56 96.16L27.23 95.98L25.76 95.77L24.18 95.51L22.57 95.18L20.99 94.78L19.49 94.27L18.14 93.65L17 92.9L16.01 92L15.07 90.97L14.2 89.83L13.39 88.58L12.65 87.26L11.98 85.87L11.39 84.43L10.88 82.96L10.44 81.48L10.1 80L9.84 78.49L9.65 76.91L9.54 75.27L9.51 73.59L9.56 71.88L9.68 70.16L9.89 68.45L10.18 66.76L10.55 65.11L11 63.5L11.54 61.91L12.19 60.29L12.92 58.67L13.73 57.06L14.62 55.48L15.58 53.93L16.6 52.45L17.69 51.03L18.82 49.71L20 48.5L21.24 47.37L22.56 46.28L23.94 45.25L25.39 44.29L26.89 43.41L28.44 42.6L30.04 41.89L31.67 41.28L33.32 40.78L35 40.4L36.81 40.18L38.81 40.14L40.93 40.25L43.12 40.46L45.3 40.75L47.4 41.08L49.36 41.41L51.11 41.72L52.59 41.96L53.72 42.11L55.4 41.63L57.14 41.72L58.76 42.36L60.09 43.48L61 44.96L61.39 46.66L61.22 48.4L60.5 49.98L59.32 51.26L57.79 52.1L56.07 52.4L54.35 52.14L52.8 51.35L51.58 50.1L50.87 49.95L49.96 49.7L48.89 49.39L47.69 49.05L46.38 48.72L45.01 48.42L43.61 48.18L42.2 48.05L40.82 48.04L39.5 48.2L38.18 48.51L36.79 48.92L35.37 49.43L33.91 50.04L32.46 50.72L31.04 51.49L29.65 52.31L28.34 53.2L27.11 54.13L26 55.1L24.97 56.15L23.98 57.31L23.04 58.56L22.16 59.87L21.35 61.23L20.61 62.62L19.94 64.01L19.37 65.38L18.88 66.72L18.5 68L18.22 69.25L18.05 70.52L17.97 71.78L17.98 73.04L18.07 74.28L18.23 75.5L18.45 76.69L18.72 77.84L19.04 78.95L19.4 80L19.8 81.01L20.27 81.99L20.79 82.94L21.37 83.85L22.01 84.72L22.7 85.56L23.44 86.35L24.24 87.08L25.1 87.77L26 88.4L27.04 88.97L28.25 89.48L29.58 89.95L30.99 90.36L32.41 90.72L33.8 91.05L35.11 91.34L36.28 91.59L37.26 91.81L38 92L69.5 93.8L73.4 94.4Z" fill="none" stroke="url(#rim)" stroke-width="2"/>
                <circle cx="56" cy="47" r="4.8" fill="url(#spark-hub)"/>
                <!-- The spray: bold streaks off the flint; script draws them. -->
                <circle id="spark-hot" cx="59" cy="77" r="11" fill="url(#spark-glow)"/>
                <g id="spark-spray" style="mix-blend-mode: screen"></g>
              `;

export function draw(svg) {
  const { gsap, TAU, el, d, $, toys } = context(svg, 'spark');
  // Spark wheel: the toy's lighter, face on, throws a fan of sparks off its flint.
  // The wheel spins and the streaks run on hover; the fan turns toward the pointer.
  // A quick stroke spins the wheel harder and throws the sparks farther.
  {
    const svg = $('spark').querySelector('svg'), spray = $('spark-spray'), hot = $('spark-hot');
    const slots = $('spark-slots'), knurl = $('spark-knurl');
    const f = n => +(+n).toFixed(2), RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const C = [56, 47], K = [59, 77], FL = 96.5, G = 300, N = 10;
    // A fixed seed keeps the resting fan the same on every load.
    let seed = 7;
    const sr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const SPK = Array.from({ length: N }, (_, i) => ({ a: (i / (N - 1)) * 2 - 1 + (sr() - 0.5) * 0.3, v: sr(), k: 0.7 + 0.8 * sr(), w: 1.4 + 1 * sr(), age: sr(), rate: 1.4 + 1.2 * sr(), j: 0 }));
    // Each spark flies with drag and gravity, then skids on the floor.
    const fly = (s, aim, power) => {
      const ang = (aim + (s.a + s.j) * 20) * RAD, sp = (118 + 56 * s.v) * power, dt = 0.05;
      let x = K[0], y = K[1], vx = sp * Math.cos(ang), vy = sp * Math.sin(ang);
      const pts = [[x, y]];
      for (let i = 0; i < 14; i++) {
        vx -= s.k * vx * dt;
        vy += (G - s.k * vy) * dt;
        x += vx * dt;
        y += vy * dt;
        if (y > FL) { y = FL; vy *= -0.25; vx *= 0.7; }
        pts.push([x, y]);
      }
      return pts;
    };
    // A point at u on the flight, from 0 at the flint to 1 at the end.
    const at = (pts, u) => {
      const t = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(t)), r = t - i;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r];
    };
    // A streak is a tapered ribbon: wide and white near the flint, thin and red at the end.
    const ribbon = (pts, u0, u1, w0, tail) => {
      const L = [], R = [], n = 10;
      for (let k = 0; k <= n; k++) {
        const u = u0 + ((u1 - u0) * k) / n, p = at(pts, u), q = at(pts, Math.min(1, u + 0.02)), o = at(pts, Math.max(0, u - 0.02));
        const tx = q[0] - o[0], ty = q[1] - o[1], l = Math.hypot(tx, ty) || 1;
        // The comet's tail thins to nothing; the long exposure keeps its root.
        const w = (w0 * Math.max(0, 1 - u) ** 0.7 + 0.35) * (tail ? (k / n) ** 0.8 : 1);
        L.push([p[0] - (ty / l) * w, p[1] + (tx / l) * w]);
        R.push([p[0] + (ty / l) * w, p[1] - (tx / l) * w]);
      }
      return 'M' + [...L, ...R.reverse()].map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';
    };
    const grads = SPK.map((_, i) => {
      const g = el('linearGradient', { id: `spark-g${i}`, gradientUnits: 'userSpaceOnUse' }, svg.querySelector('defs'));
      [[0, 'oklch(0.99 0.03 95)', 1], [0.25, 'oklch(0.93 0.14 92)', 1], [0.6, 'oklch(0.8 0.17 62)', 0.85], [1, 'oklch(0.6 0.2 35)', 0]]
        .forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g));
      return g;
    });
    const paths = SPK.map((_, i) => el('path', { fill: `url(#spark-g${i})` }, spray));
    const REST = { aim: -18, power: 0.88 };
    const st = { ...REST, ang: 0, w: 0, live: 0 };
    const draw = () => {
      SPK.forEach((s, i) => {
        const pts = fly(s, st.aim, st.power), e = pts[pts.length - 1];
        // At rest each flight shows whole; live, a comet runs along it.
        const a = s.age * 1.5, u1 = 1 - st.live * (1 - clamp(a)), u0 = st.live * clamp(a - 0.55);
        paths[i].setAttribute('d', ribbon(pts, Math.min(u0, 0.96), Math.max(Math.min(u0, 0.96) + 0.04, u1), s.w * (0.8 + 0.4 * st.power), st.live > 0.5));
        paths[i].setAttribute('opacity', f(1 - st.live * clamp(a - 1.05) * 2));
        grads[i].setAttribute('x1', K[0]); grads[i].setAttribute('y1', K[1]);
        grads[i].setAttribute('x2', f(e[0])); grads[i].setAttribute('y2', f(e[1]));
      });
      // The slots and the knurl turn with the wheel.
      slots.setAttribute('transform', `rotate(${f(st.ang % 72)} ${C[0]} ${C[1]})`);
      knurl.setAttribute('stroke-dashoffset', f((st.ang * 28.4 * RAD) % 4.96));
      const k = clamp((st.power - 0.8) / 0.2);
      hot.setAttribute('r', f(11 + 7 * k + st.live * 2 * Math.sin(st.ang * 0.7)));
    };
    draw();
    let on = false, last = null, demo = null;
    const tick = (t, dt) => {
      const s = Math.min(dt, 50) / 1000;
      // The bottom of the wheel runs toward the spray, so it turns anticlockwise.
      st.ang -= st.w * s;
      st.w += (300 - st.w) * (1 - Math.exp(-s / 0.4));
      // Each spark relaunches when its comet is gone, a little off its line.
      SPK.forEach(p => {
        p.age += s * p.rate * (0.8 + st.w / 600);
        if (p.age > 1) { p.age -= 1; p.j = (Math.random() - 0.5) * 0.5; }
      });
      draw();
    };
    const start = () => {
      if (on) return;
      on = true; gsap.ticker.add(tick);
      gsap.to(st, { live: 1, duration: 0.25, overwrite: false });
    };
    const stopNow = () => { on = false; gsap.ticker.remove(tick); st.w = 0; st.live = 0; SPK.forEach(p => { p.j = 0; }); draw(); };
    // The fan turns toward the pointer; a far pointer throws the sparks farther.
    const aim = p => {
      const a = Math.atan2(p[1] - K[1], p[0] - K[0]) / RAD;
      gsap.to(st, { aim: clamp(a, -40, 8), power: clamp(0.8 + Math.hypot(p[0] - K[0], p[1] - K[1]) / 220, 0.8, 1), duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
    };
    const ctl = {
      // With no pointer, the fan sweeps by itself.
      enter() {
        start();
        const o = { a: 0 };
        demo = gsap.to(o, { a: TAU, duration: 3, repeat: -1, ease: 'none', onUpdate: () => aim([100 + 14 * Math.cos(o.a), 70 + 14 * Math.sin(o.a)]) });
      },
      move(p) {
        if (!on) return;
        // The pointer takes over from the sweep.
        demo?.kill(); demo = null;
        // A quick stroke spins the wheel harder for a moment.
        if (last) st.w = Math.min(1100, st.w + Math.hypot(p[0] - last[0], p[1] - last[1]) * 20);
        last = p;
        aim(p);
      },
      leave() {
        demo?.kill(); demo = null; last = null;
        gsap.to(st, { ...REST, live: 0, duration: 0.6, ease: 'power2.inOut', overwrite: 'auto', onComplete: stopNow });
      },
    };
    // The main shelf passes the pointer in viewBox units; focus passes none.
    toys.spark = {
      enter(p) { ctl.enter(); if (p) ctl.move(p); },
      move(p) { if (p) ctl.move(p); },
      leave() { ctl.leave(); },
      play() { ctl.enter(); return { kill() {} }; },
      rest() { ctl.leave(); },
    };
  }
  return toys["spark"];
}
