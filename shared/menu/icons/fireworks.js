// Menu icon: fireworks. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"id":"fw-art","viewBox":"0 0 128 128","data-box":"22 16 84 92"};

export const markup = `
                <!-- One peony bloom: comet stars on a sphere; script draws them. -->
                <defs>
                  <radialGradient id="fw-halo" gradientUnits="userSpaceOnUse" cx="64" cy="58" r="64"><stop offset="0" stop-color="oklch(0.8 0.13 70)" stop-opacity="0.5"/><stop offset="0.4" stop-color="oklch(0.6 0.2 350)" stop-opacity="0.2"/><stop offset="1" stop-color="oklch(0.3 0.1 300)" stop-opacity="0"/></radialGradient>
                  <radialGradient id="fw-core" gradientUnits="userSpaceOnUse" cx="64" cy="58" r="9"><stop offset="0" stop-color="oklch(0.99 0.03 95)"/><stop offset="0.5" stop-color="oklch(0.92 0.14 85)" stop-opacity="0.8"/><stop offset="1" stop-color="oklch(0.85 0.16 70)" stop-opacity="0"/></radialGradient>
                  <radialGradient id="fw-o" gradientUnits="userSpaceOnUse" cx="64" cy="62" r="52"><stop offset="0" stop-opacity="0"/><stop offset="0.3" stop-opacity="0"/><stop offset="0.72" stop-opacity="0.95"/><stop offset="0.94" stop-color="oklch(0.99 0.03 95)"/></radialGradient>
                  <radialGradient id="fw-i" gradientUnits="userSpaceOnUse" cx="64" cy="60" r="24.64"><stop offset="0" stop-opacity="0"/><stop offset="0.35" stop-opacity="0.2"/><stop offset="0.85"/><stop offset="1" stop-color="oklch(0.99 0.03 95)"/></radialGradient>
                  <filter id="fw-glow" x="-0.3" y="-0.3" width="1.6" height="1.6"><feGaussianBlur stdDeviation="1.3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                </defs>
                <circle id="fw-halo-c" cx="64" cy="58" r="64" fill="url(#fw-halo)"/>
                <g id="fw-body" filter="url(#fw-glow)"></g>
                <circle id="fw-core-c" cx="64" cy="58" r="4" fill="url(#fw-core)"/>
              `;

export function draw(svg) {
  const { gsap, NS, TAU, d, $, toys, loop } = context(svg, 'fireworks');
  // Fireworks: one peony bloom as a sphere of comet stars, seen from outside.
  // Tails fade in from the centre and burn white at the head.
  // Each comet droops under gravity; front stars are bright, back stars dim.
  // Lab icons get only play and rest, so this icon tracks the pointer itself.
  {
    const svg = $('fw-art'), body = $('fw-body'), core = $('fw-core-c'), halo = $('fw-halo-c');
    const og = $('fw-o'), ig = $('fw-i');
    const NS = 'http://www.w3.org/2000/svg', TAU = Math.PI * 2, f = n => +n.toFixed(2);
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); body.append(e); return e; };
    const C = [64, 58], R = 44, N = 72, HOT = 'oklch(0.99 0.03 95)';
    // Stars on a Fibonacci sphere: even spacing, no seams.
    const DIR = Array.from({ length: N }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      return [r * Math.cos(a), y, r * Math.sin(a), 0.9 + ((i * 37) % 11) / 55];
    });
    // Glitter: two sparks ride each outer tail at fixed fractions.
    const SPARK = DIR.map((_, i) => [0.35 + ((i * 53) % 17) / 40, 0.55 + ((i * 29) % 13) / 40]);
    // Colour pairs: the outer shell, then the inner pistil.
    const PAL = [
      ['oklch(0.7 0.24 350)', 'oklch(0.9 0.15 85)'],
      ['oklch(0.8 0.14 210)', 'oklch(0.97 0.03 95)'],
      ['oklch(0.82 0.2 140)', 'oklch(0.88 0.16 80)'],
      ['oklch(0.66 0.23 28)', 'oklch(0.95 0.04 260)'],
      ['oklch(0.66 0.21 305)', 'oklch(0.9 0.15 85)'],
    ];
    const tint = (g, col) => { const st = g.querySelectorAll('stop'); [0, 1, 2].forEach(k => st[k].setAttribute('stop-color', col)); };
    // Turn a direction by yaw, then pitch.
    const turn = ([x, y, z], yaw, pitch) => {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
    };
    // One comet: a tapered, drooping body from r0 to r1, as a closed path.
    const comet = (d, r0, r1, sag, w) => {
      const pt = k => [C[0] + d[0] * R * k, C[1] - d[1] * R * k + sag * k * k];
      const P = Array.from({ length: 7 }, (_, i) => pt(r0 + ((r1 - r0) * i) / 6));
      const Lf = [], Rt = [];
      P.forEach((p, i) => {
        const q = P[Math.min(6, i + 1)], o = P[Math.max(0, i - 1)], tx = q[0] - o[0], ty = q[1] - o[1], m = Math.hypot(tx, ty) || 1;
        const h = (w * (0.12 + 0.88 * (i / 6) ** 1.6)) / 2;
        Lf.push([p[0] - (ty / m) * h, p[1] + (tx / m) * h]); Rt.push([p[0] + (ty / m) * h, p[1] - (tx / m) * h]);
      });
      return { d: 'M' + [...Lf, ...Rt.reverse()].map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z', head: P[6] };
    };
    // A frame of the bloom: s is how far the stars have flown, from 0 to 1.
    const shape = (s, yaw, pitch) => DIR.map(d0 => {
      const d = turn(d0, yaw, pitch), front = (d[2] + 1) / 2, k = s * d0[3];
      return {
        z: d[2], front,
        outer: comet(d, Math.max(0, k - 0.78), k, 12 * s * s, 1.1 + 2.4 * front),
        inner: comet(d, Math.max(0, k * 0.52 - 0.34), k * 0.52, 5 * s * s, 0.9 + 1.7 * front),
      };
    }).sort((a, b) => a.z - b.z);
    const O = [], I = [], H = [], S = [];
    for (let i = 0; i < N; i++) {
      I.push(mk('path', { fill: 'url(#fw-i)' }));
      O.push(mk('path', { fill: 'url(#fw-o)' }));
      H.push(mk('circle', { fill: HOT }));
      S.push([mk('circle', { fill: HOT, r: 0.55 }), mk('circle', { fill: HOT, r: 0.45 })]);
    }
    const REST = { s: 1, yaw: 0.5, pitch: -0.35 };
    const st = { ...REST, pal: 0, flash: 0, tw: 0 };
    const paint = () => {
      const [oc, ic] = PAL[st.pal % PAL.length];
      tint(og, oc); tint(ig, ic);
      shape(st.s, st.yaw, st.pitch).forEach((c, i) => {
        const a = 0.3 + 0.7 * c.front, h = c.outer.head;
        I[i].setAttribute('d', c.inner.d); I[i].setAttribute('opacity', f(a));
        O[i].setAttribute('d', c.outer.d); O[i].setAttribute('opacity', f(a));
        H[i].setAttribute('cx', f(h[0])); H[i].setAttribute('cy', f(h[1]));
        H[i].setAttribute('r', f((0.45 + 0.95 * c.front) * Math.min(1, st.s * 1.4)));
        H[i].setAttribute('opacity', f(a));
        // Sparks sit back along the tail and twinkle while the bloom is live.
        S[i].forEach((sp, k) => {
          const u = SPARK[i][k], on = Math.sin(st.tw * 9 + i * 1.7 + k * 2.3) > 0.35 ? 1 : 0.15;
          sp.setAttribute('cx', f(C[0] + (h[0] - C[0]) * u)); sp.setAttribute('cy', f(C[1] + (h[1] - C[1]) * u + 3 * u));
          sp.setAttribute('opacity', f(a * on * Math.min(1, st.s)));
        });
      });
      core.setAttribute('r', f(4 + 10 * st.flash));
      halo.setAttribute('opacity', f(0.7 + 0.6 * st.flash));
    };
    paint();
    let loop = null, twk = null, on = false;
    const fire = () => {
      st.pal++;
      gsap.timeline()
        .set(st, { s: 0, flash: 1 })
        .to(st, { s: 1, duration: 1.2, ease: 'expo.out', onUpdate: paint }, 0)
        .to(st, { flash: 0, duration: 0.5, ease: 'power2.out', onUpdate: paint }, 0);
    };
    const aim = p => gsap.to(st, { yaw: clamp((p[0] - C[0]) / 64, -1, 1) * 1.1, pitch: clamp((p[1] - C[1]) / 64, -1, 1) * -0.9, duration: 0.5, ease: 'power2.out', overwrite: 'auto', onUpdate: paint });
    const pt = e => {
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      return [v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height];
    };
    const tile = svg.closest('.toy');
    tile.addEventListener('pointermove', e => { if (on) aim(pt(e)); });
    toys.fireworks = {
      // Hover fires the shell, then again every 2.2 s in the next colours.
      play() {
        on = true;
        if (!loop) { fire(); loop = gsap.delayedCall(2.2, function again() { fire(); loop = gsap.delayedCall(2.2, again); }); }
        if (!twk) twk = gsap.to(st, { tw: '+=10', duration: 10, repeat: -1, ease: 'none', onUpdate: paint });
        return { kill() {} };
      },
      rest() {
        on = false;
        loop?.kill(); loop = null; twk?.kill(); twk = null;
        gsap.to(st, { yaw: REST.yaw, pitch: REST.pitch, s: 1, flash: 0, duration: 0.9, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint });
      },
    };
  }
  return toys["fireworks"];
}
