// Menu icon: schlieren. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"10 10 108 108"};

export const markup = `
                <defs>
                  <clipPath id="schlieren-disc"><circle cx="64" cy="64" r="50"/></clipPath>
                  <filter id="schlieren-knife" x="0" y="0" width="128" height="128" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
                    <feGaussianBlur in="SourceAlpha" stdDeviation="1.5"/>
                    <feDiffuseLighting surfaceScale="3.2" diffuseConstant="1.05" lighting-color="oklch(0.86 0.006 260)">
                      <feDistantLight azimuth="180" elevation="48"/>
                    </feDiffuseLighting>
                  </filter>
                </defs>
                <circle cx="64" cy="64" r="54" fill="oklch(0.2 0.008 260)"/>
                <g clip-path="url(#schlieren-disc)">
                  <g filter="url(#schlieren-knife)" fill="none" stroke="oklch(0 0 0)" stroke-linecap="round" stroke-linejoin="round">
                    <g id="schlieren-rest">
                      <path stroke-width="5" d="M64 70C64 62 63 55 64 48S66 40 65 34"/>
                      <path stroke-width="3.6" d="M65 34C63 28 58 25 53 27S47 33 51 35"/>
                      <path stroke-width="3.6" d="M65 34C67 28 72 25 77 27S83 33 79 35"/>
                      <path stroke-width="3" d="M65 30C64 22 68 16 64 9S60 2 63 -2"/>
                    </g>
                    <g id="schlieren-live" opacity="0">
                      <path stroke-width="4.4"/>
                      <path stroke-width="3.6"/>
                      <path stroke-width="3"/>
                      <path stroke-width="2.4" stroke-opacity="0.85"/>
                      <path stroke-width="1.7" stroke-opacity="0.55"/>
                    </g>
                  </g>
                  <path d="M57 86.5h14v42H57z" fill="oklch(0.09 0.006 260)"/>
                  <path id="schlieren-flame" d="M64 70.5c-2.6 4.6-3.2 8.6 0 11.8c3.2-3.2 2.6-7.2 0-11.8z" fill="oklch(0.97 0.035 85)"/>
                  <path d="M64 86.5v-4.3" stroke="oklch(0.09 0.006 260)" stroke-width="1.1"/>
                </g>
              `;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'schlieren');
  // Schlieren candle: a knife edge embosses the heat over a candle.
  // At rest the plume is a still column with two rolled hooks.
  // On hover live smoke streaks rise, split into branches, curl and break up.
  // The pointer is a hand: it pushes the smoke aside and stirs it.
  {
    const rest = $('schlieren-rest'), live = $('schlieren-live'), flame = $('schlieren-flame');
    const bands = [...live.children];
    // Smoke leaves the wick at FX, FY and lives for LIFE seconds.
    const FX = 64, FY = 70.5, LIFE = 3.4, DT = 1 / 60;
    // Four strands leave the wick side by side; each one has its own branch side.
    const SIDE = [-1, -0.33, 0.33, 1];
    const strands = SIDE.map(() => []);
    // turb sets the unrest; hand is the pointer's strength.
    const st = { t: 0, turb: 0, hand: 0, show: 0 };
    const hand = { x: 64, y: 40, vx: 0, vy: 0, on: false };
    let vort = [], side = 1, nextPuff = 0, ticking = false, on = false, id = 0;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
    // The flow at one point: lift, travelling waves, rolled puffs and the hand.
    const flow = (x, y, s) => {
      const t = st.t, h = clamp((FY - y) / 66, 0, 1);
      // Low down the flow is laminar; higher up it wavers more.
      const g = st.turb * smooth(0.06, 0.6, h);
      let vx = 0, vy = -(20 + 12 * h);
      // A stream function of three waves gives a swirl with no sources.
      const w = [[0.16, 0.11, 2.3, 0.0, 15], [0.23, -0.07, -3.1, 1.7, 9], [0.09, 0.19, 1.6, 4.2, 18]];
      for (const [kx, ky, om, ph, a] of w) {
        const c = Math.cos(kx * x + ky * y - om * t + ph);
        vx += g * a * ky * c * 11;
        vy -= g * a * kx * c * 11;
      }
      // Each strand bends off to its own side above the fork.
      // Each strand meanders on its own beat, so the branches part.
      const fork = smooth(0.12, 0.5, h);
      vx += st.turb * fork * (s * 24 + 15 * Math.sin(t * (1.5 + s) + s * 5 + y * (0.14 - s * 0.03)));
      // The puffs roll over as vortex pairs.
      for (const v of vort) {
        const dx = x - v.x, dy = y - v.y, k = v.g / (dx * dx + dy * dy + 14);
        vx -= dy * k;
        vy += dx * k;
      }
      // The hand pushes smoke away and drags it along its path.
      if (st.hand > 0.01) {
        const dx = x - hand.x, dy = y - hand.y, r2 = dx * dx + dy * dy, R = 24;
        if (r2 < R * R) {
          const r = Math.sqrt(r2) + 0.001, f = (1 - r / R) ** 2 * st.hand;
          vx += (dx / r) * 110 * f + hand.vx * 0.9 * f - (dy / r) * 40 * f;
          vy += (dy / r) * 110 * f + hand.vy * 0.9 * f + (dx / r) * 40 * f;
        }
      }
      return [vx, vy];
    };
    const step = () => {
      st.t += DT;
      // A puff rolls up inside an outer branch now and then, side by side.
      if (st.t > nextPuff) {
        nextPuff = st.t + 0.45 + Math.random() * 0.4;
        side = -side;
        const pts = strands[side < 0 ? 0 : SIDE.length - 1];
        const q = pts.findLast(p => p.y < 52 + Math.random() * 8);
        if (q) vort.push({ x: q.x - side * 4, y: q.y, g: side * (220 + Math.random() * 160) * st.turb, a: 0 });
      }
      vort = vort.filter(v => (v.a += DT) < 3);
      for (const v of vort) {
        // A puff rises, drifts outward and fades.
        v.g *= 1 - DT * 0.5;
        v.y -= (19 + 12 * clamp((FY - v.y) / 66, 0, 1)) * DT;
        v.x += Math.sign(v.g) * 5 * DT;
      }
      const vg = st.turb;
      strands.forEach((pts, i) => {
        for (const p of pts) {
          // A midpoint step keeps the curls round.
          const [ax, ay] = flow(p.x, p.y, SIDE[i]);
          const [bx, by] = flow(p.x + ax * DT * 0.5, p.y + ay * DT * 0.5, SIDE[i]);
          p.x += bx * DT; p.y += by * DT; p.a += DT;
        }
        while (pts.length && (pts[0].a > LIFE || pts[0].y < 6)) pts.shift();
        const jit = vg * 0.5 * Math.sin(st.t * 23 + i * 2);
        pts.push({ x: FX + SIDE[i] * 0.5 + jit, y: FY, a: 0, r: ((id++ * 0.618) % 1) });
      });
      hand.vx *= 0.9; hand.vy *= 0.9;
    };
    const f1 = n => n.toFixed(1);
    // Five widths: young smoke is thick, old smoke is thin and torn.
    const draw = () => {
      const ds = bands.map(() => '');
      for (const pts of strands) {
        let band = -1, prev = null;
        for (let j = pts.length - 1; j >= 0; j -= 2) {
          const p = pts[j], b = Math.min(4, Math.floor((p.a / LIFE) * 5));
          // Old smoke tears where it stretches or at random marks.
          const tear = prev && ((p.x - prev.x) ** 2 + (p.y - prev.y) ** 2 > 30 || (b >= 2 && p.r < 0.12 * (b - 1)));
          if (!prev || tear) ds[b] += `M${f1(p.x)} ${f1(p.y)}`;
          else if (b !== band) ds[b] += `M${f1(prev.x)} ${f1(prev.y)}L${f1(p.x)} ${f1(p.y)}`;
          else ds[b] += `L${f1(p.x)} ${f1(p.y)}`;
          band = b;
          prev = p;
        }
      }
      bands.forEach((e, k) => e.setAttribute('d', ds[k] || 'M0 0'));
      live.setAttribute('opacity', st.show.toFixed(3));
      rest.setAttribute('opacity', (1 - st.show).toFixed(3));
    };
    const stop = () => {
      gsap.ticker.remove(tick);
      ticking = false;
      strands.forEach(p => (p.length = 0));
      vort = [];
      st.show = 0;
      draw();
    };
    let acc = 0;
    function tick(_, dt) {
      acc = Math.min(acc + dt / 1000, 0.1);
      while (acc >= DT) { step(); acc -= DT; }
      draw();
      if (!on && st.show < 0.002) stop();
    }
    const start = () => {
      if (ticking) return;
      ticking = true;
      // Run some seconds at once, so the column stands when it shows.
      st.t = 0; nextPuff = 0.3; acc = 0;
      for (let k = 0; k < 150; k++) step();
      gsap.ticker.add(tick);
    };
    let flick = null;
    const ctl = {
      enter(p) {
        on = true;
        if (!ticking) st.turb = 0.35;
        start();
        if (p) { hand.x = p[0]; hand.y = p[1]; }
        gsap.to(st, { turb: 1, duration: 0.9, ease: 'power2.out', overwrite: 'auto' });
        gsap.to(st, { show: 1, duration: 0.35, ease: 'power1.out', overwrite: 'auto' });
        gsap.to(st, { hand: p ? 1 : 0, duration: 0.3, overwrite: 'auto' });
        flick?.kill();
        flick = gsap.to(flame, { scaleY: 0.86, scaleX: 1.08, svgOrigin: '64 82', duration: 0.18, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      },
      move(p) {
        if (!p) return;
        // The hand's speed comes from its last two spots.
        hand.vx = hand.vx * 0.5 + clamp((p[0] - hand.x) * 15, -160, 160);
        hand.vy = hand.vy * 0.5 + clamp((p[1] - hand.y) * 15, -160, 160);
        hand.x = p[0]; hand.y = p[1];
        if (st.hand < 1) gsap.to(st, { hand: 1, duration: 0.3, overwrite: 'auto' });
      },
      leave() {
        on = false;
        // The smoke calms first, then the still column comes back.
        gsap.to(st, { turb: 0.2, duration: 1.2, ease: 'power2.inOut', overwrite: 'auto' });
        gsap.to(st, { hand: 0, duration: 0.6, overwrite: 'auto' });
        gsap.to(st, { show: 0, duration: 1.1, delay: 0.5, ease: 'power1.inOut', overwrite: 'auto' });
        flick?.kill(); flick = null;
        gsap.to(flame, { scaleY: 1, scaleX: 1, svgOrigin: '64 82', duration: 0.3, overwrite: true });
      },
    };
    toys.schlieren = {
      enter(p) { ctl.enter(p); },
      move(p) { ctl.move(p); },
      leave() { ctl.leave(); },
      play() { ctl.enter(null); return { kill() {} }; },
      rest() { ctl.leave(); },
    };
  }
  return toys["schlieren"];
}
