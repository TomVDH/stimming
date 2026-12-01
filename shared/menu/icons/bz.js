// Menu icon: bz. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"3.49 4.49 121.02 121.02"};

export const markup = `<defs><linearGradient id="bz-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="bz-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="bz-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"></feGaussianBlur></filter><linearGradient id="bz-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.86 0.03 220); stop-opacity: 0.7"></stop><stop offset="1" style="stop-color: oklch(0.5 0.03 230); stop-opacity: 0.7"></stop></linearGradient><clipPath id="bz-v0"><path d="M-52.56 -70L70 -70L70 70L43.44 70Z"></path></clipPath><clipPath id="bz-v1"><path d="M-70 -70L-52.56 -70L43.44 70L-70 70Z"></path></clipPath></defs>
        <ellipse cx="64" cy="74" rx="58" ry="42.92" fill="oklch(0.97 0.03 90)" opacity="0.28" filter="url(#bz-b)"></ellipse>
        <path d="M14 62V70A50 37 0 0 0 114 70V62Z" fill="url(#bz-wall)"></path>
        <g transform="translate(64 62) scale(1 0.74)"><defs><radialGradient id="bz-dye" cx="0.45" cy="0.4" r="0.6"><stop offset="0" style="stop-color: oklch(0.8 0.15 64); stop-opacity: 1"></stop><stop offset="0.7" style="stop-color: oklch(0.68 0.17 48); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.56 0.17 38); stop-opacity: 1"></stop></radialGradient><clipPath id="bz-lq"><circle r="46"></circle></clipPath></defs>
      <circle r="50" fill="oklch(0.75 0.03 220)" opacity="0.5"></circle>
      <circle r="46" fill="url(#bz-dye)"></circle>
      <g clip-path="url(#bz-lq)" fill="none" stroke-linecap="round">
        <path class="spiral" stroke="oklch(0.5 0.16 258)" stroke-width="4.6" clip-path="url(#bz-v0)" d="M18.03 -8.06L18.61 -6.33L18.25 -4.19L16.81 -2.11L14.31 -0.58L11.02 -0.08L7.38 -0.95L3.97 -3.33L1.41 -7.13L0.27 -12L0.97 -17.4L3.7 -22.59L8.39 -26.8L14.65 -29.31L21.82 -29.53L29.05 -27.15L35.38 -22.18L39.88 -14.98L41.76 -6.26L40.53 3.03L36.04 11.74L28.54 18.73L18.73 22.96L7.63 23.68L-3.49 20.5L-13.26 13.52L-20.37 3.31L-23.77 -9.13L-22.78 -22.42L-17.21 -35.02L-7.45 -45.35L5.59 -52.03L20.56 -54.02L35.76 -50.81L49.4 -42.48L59.75 -29.73L65.4 -13.84L65.44 3.47L59.55 20.22L48.13 34.39L32.28 44.17M11.97 -9.94L11.39 -11.67L11.75 -13.81L13.19 -15.89L15.69 -17.42L18.98 -17.92L22.62 -17.05L26.03 -14.67L28.59 -10.87L29.73 -6L29.03 -0.6L26.3 4.59L21.61 8.8L15.35 11.31L8.18 11.53L0.95 9.15L-5.38 4.18L-9.88 -3.02L-11.76 -11.74L-10.53 -21.03L-6.04 -29.74L1.46 -36.73L11.27 -40.96L22.37 -41.68L33.49 -38.5L43.26 -31.52L50.37 -21.31L53.77 -8.87L52.78 4.42L47.21 17.02L37.45 27.35L24.41 34.03L9.44 36.02L-5.76 32.81L-19.4 24.48L-29.75 11.73L-35.4 -4.16L-35.44 -21.47L-29.55 -38.22L-18.13 -52.39L-2.28 -62.17"></path>
        <g class="rings"><g clip-path="url(#bz-v1)"><circle class="r" fill="none" stroke="oklch(0.5 0.16 258)" stroke-width="4.6" cx="-20" cy="15" r="24.2" opacity="1"></circle><circle class="r" fill="none" stroke="oklch(0.5 0.16 258)" stroke-width="4.6" cx="-20" cy="15" r="12.2" opacity="1"></circle><circle class="r" fill="none" stroke="oklch(0.5 0.16 258)" stroke-width="4.6" style="display: none;"></circle><circle class="r" fill="none" stroke="oklch(0.5 0.16 258)" stroke-width="4.6" style="display: none;"></circle><circle class="r" fill="none" stroke="oklch(0.5 0.16 258)" stroke-width="4.6" style="display: none;"></circle><circle class="r" fill="none" stroke="oklch(0.5 0.16 258)" stroke-width="4.6" style="display: none;"></circle></g></g>
      </g>
      <circle r="48" fill="none" stroke="oklch(0.9 0.02 220)" stroke-width="3.4" opacity="0.85"></circle></g>
        <ellipse cx="64" cy="62" rx="50" ry="37" fill="url(#bz-lit)"></ellipse>
        <path d="M30 40Q50 28 74 28" fill="none" stroke="#fff" stroke-opacity="0.4" stroke-width="3" stroke-linecap="round"></path>`;

export function draw(svg) {
  const { gsap, d, ring, $, toys } = context(svg, 'bz');
  // BZ reaction: a petri dish lit from below, a spiral pair and a target (icon spike bz-1, A).
  // Play runs the reaction: rings pulse out and the spiral winds; rest lets it settle and the tick stops.
  {
    const svg = $('bz').querySelector('svg');
    const sp = svg.querySelector('.spiral'), rings = [...svg.querySelectorAll('.r')];
    const SP = [15, -9], TG = [-20, 15], GAP = 12, MAXR = 64, REST_N = 2;
    const r2 = n => +n.toFixed(2);
    // One Archimedean arm from r0 outward, wound th0 to th1.
    const arm = (ph) => {
      let d = '';
      for (let i = 0; i <= 40; i++) {
        const th = 0.3 + (4.4 * Math.PI - 0.3) * (i / 40), r = 2 + 3.9 * th;
        d += `${i ? 'L' : 'M'}${r2(SP[0] + r * Math.cos(th + ph))} ${r2(SP[1] + r * Math.sin(th + ph))}`;
      }
      return d;
    };
    // st.p is the ring phase in dish units; rings 0 to st.n show.
    const st = { p: 0, ph: 0, n: REST_N, live: false, last: 0 };
    let ticking = false, settle = null;
    const draw = () => {
      sp.setAttribute('d', arm(st.ph) + arm(st.ph + Math.PI));
      rings.forEach((c, k) => {
        const r = 0.2 + st.p + GAP * k;
        const a = Math.min(1, r / 6) * Math.min(1, Math.max(0, st.n - k + 1));
        if (r <= 1 || r > MAXR || a <= 0.01) { c.style.display = 'none'; return; }
        c.style.display = '';
        c.setAttribute('cx', TG[0]); c.setAttribute('cy', TG[1]); c.setAttribute('r', r2(r));
        c.setAttribute('opacity', r2(a));
      });
    };
    const tick = () => {
      const time = gsap.ticker.time, dt = Math.min(0.1, time - (st.last || time));
      st.last = time;
      if (!st.live) return;
      // A ring leaves the seed every 1.1 s; each new one stays.
      st.p += 11 * dt;
      if (st.p >= GAP) { st.p -= GAP; st.n = Math.min(rings.length, st.n + 1); }
      st.ph -= 0.9 * dt;
      draw();
    };
    const stop = () => { gsap.ticker.remove(tick); ticking = false; st.last = 0; };
    toys.bz = {
      play() {
        settle?.kill(); settle = null;
        st.live = true;
        if (!ticking) { ticking = true; gsap.ticker.add(tick); }
        return { kill() {} };
      },
      // Rest eases to the next ring and half turn, so the icon ends as it began.
      rest() {
        st.live = false;
        stop();
        settle?.kill();
        settle = gsap.to(st, {
          p: GAP, ph: Math.floor(st.ph / Math.PI) * Math.PI, n: REST_N - 1, duration: 0.7, ease: 'power2.out', onUpdate: draw,
          onComplete() { st.p = 0; st.n = REST_N; settle = null; draw(); },
        });
      },
    };
    draw();
  }
  return toys["bz"];
}
