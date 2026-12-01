// Menu icon: deepvent. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"2.33 -0.67 123.35 123.35"};

export const markup = `<defs><linearGradient id="deepvent-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient><radialGradient id="deepvent-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient><filter id="deepvent-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter><filter id="deepvent-h" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6"/></filter><filter id="deepvent-p" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="0.8"/></filter><linearGradient id="deepvent-rock" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" style="stop-color: oklch(0.4 0.035 50); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.18 0.02 40); stop-opacity: 1"/></linearGradient><radialGradient id="deepvent-smoke" cx="0.38" cy="0.3" r="0.75"><stop offset="0" style="stop-color: oklch(0.56 0.012 250); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.3 0.012 250); stop-opacity: 1"/></radialGradient><radialGradient id="deepvent-halo" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.86 0.13 205); stop-opacity: 0.7"/><stop offset="1" style="stop-color: oklch(0.86 0.13 205); stop-opacity: 0"/></radialGradient><radialGradient id="deepvent-heat" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.82 0.17 60); stop-opacity: 0.9"/><stop offset="1" style="stop-color: oklch(0.66 0.2 38); stop-opacity: 0"/></radialGradient><radialGradient id="deepvent-lamp" gradientUnits="userSpaceOnUse" r="38"><stop offset="0" style="stop-color: oklch(0.86 0.13 205); stop-opacity: 0.42"/><stop offset="1" style="stop-color: oklch(0.86 0.13 205); stop-opacity: 0"/></radialGradient><clipPath id="deepvent-cc"><path d="M34 112Q38 102 45 99L44 92L49 88L47 82L52 79L43 77Q40 73 47 72L54 71L53 64L56 60L55 55L58 52L57 47Q60 44 64 45Q69 44 71 47L70 52L73 55L72 60L81 62Q85 65 78 67L74 67L76 75L79 80L77 86L82 90L80 96L86 99Q91 103 94 112Z"/></clipPath></defs>
                <ellipse cx="64" cy="113" rx="40" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.7" filter="url(#deepvent-b)"/>
                <g class="plume" filter="url(#deepvent-p)"><circle class="pf" fill="url(#deepvent-smoke)" cx="64" cy="45.5" r="5" opacity="0"/><circle class="pf" fill="url(#deepvent-smoke)" cx="65.12" cy="38.83" r="6.83" opacity="0.98"/><circle class="pf" fill="url(#deepvent-smoke)" cx="66.63" cy="32.17" r="8.67" opacity="0.91"/><circle class="pf" fill="url(#deepvent-smoke)" cx="67.9" cy="25.5" r="10.5" opacity="0.78"/><circle class="pf" fill="url(#deepvent-smoke)" cx="68.31" cy="18.83" r="12.33" opacity="0.59"/><circle class="pf" fill="url(#deepvent-smoke)" cx="67.44" cy="12.17" r="14.17" opacity="0.33"/></g>
                <ellipse cx="64" cy="43.5" rx="13" ry="9" fill="url(#deepvent-heat)" filter="url(#deepvent-h)"/>
                <path d="M34 112Q38 102 45 99L44 92L49 88L47 82L52 79L43 77Q40 73 47 72L54 71L53 64L56 60L55 55L58 52L57 47Q60 44 64 45Q69 44 71 47L70 52L73 55L72 60L81 62Q85 65 78 67L74 67L76 75L79 80L77 86L82 90L80 96L86 99Q91 103 94 112Z" fill="url(#deepvent-rock)"/>
                <path d="M34 112Q38 102 45 99L44 92L49 88L47 82L52 79L43 77Q40 73 47 72L54 71L53 64L56 60L55 55L58 52L57 47Q60 44 64 45Q69 44 71 47L70 52L73 55L72 60L81 62Q85 65 78 67L74 67L76 75L79 80L77 86L82 90L80 96L86 99Q91 103 94 112Z" fill="url(#deepvent-lit)"/>
                <path d="M34 112Q38 102 45 99L44 92L49 88L47 82L52 79L43 77Q40 73 47 72L54 71L53 64L56 60L55 55L58 52L57 47Q60 44 64 45Q69 44 71 47L70 52L73 55L72 60L81 62Q85 65 78 67L74 67L76 75L79 80L77 86L82 90L80 96L86 99Q91 103 94 112Z" fill="none" stroke="url(#deepvent-rim)" stroke-width="2" stroke-linejoin="round"/>
                <path d="M45 96Q62 100 81 95L81.5 99Q62 104 45.5 100ZM53 68Q63 71 73 67.5L73.4 71Q63 74.5 53.4 72Z" fill="oklch(0.55 0.13 45)" opacity="0.85"/>
                <g clip-path="url(#deepvent-cc)"><circle class="glow" r="38" fill="url(#deepvent-lamp)" cx="33" cy="42"/></g>
                <ellipse cx="64" cy="45.5" rx="6" ry="2.2" fill="oklch(0.82 0.17 60)"/>
                <g class="snow"><circle class="sn" r="1.7" fill="oklch(0.85 0.02 220)" opacity="0" cx="26" cy="14"/><circle class="sn" r="1.7" fill="oklch(0.85 0.02 220)" opacity="0" cx="65.52" cy="31.48"/><circle class="sn" r="1.7" fill="oklch(0.85 0.02 220)" opacity="0" cx="102.73" cy="48.96"/><circle class="sn" r="1.7" fill="oklch(0.85 0.02 220)" opacity="0" cx="61.42" cy="66.44"/><circle class="sn" r="1.7" fill="oklch(0.85 0.02 220)" opacity="0" cx="95.73" cy="83.92"/></g>
                <g class="lure"><circle class="lh" r="20" fill="url(#deepvent-halo)" cx="33" cy="42"/><circle class="lc" r="4.6" fill="oklch(0.86 0.13 205)" cx="33" cy="42"/><circle class="lk" r="2.2" fill="oklch(0.98 0.04 200)" cx="33" cy="42"/></g>
              `;

export function draw(svg) {
  const { gsap, $, toys } = context(svg, 'deepvent');
  // The lure light follows the pointer and lights the chimney it faces.
  // Play sets the plume rolling and the snow sinking; rest lets both settle.
  {
    const tile = $('deepvent'), svg = tile.querySelector('svg');
    const puffs = [...svg.querySelectorAll('.pf')], flakes = [...svg.querySelectorAll('.sn')];
    const lights = [...svg.querySelectorAll('.lure circle, .glow')];
    const REST = [33, 42], MOUTH = [64, 45.5], BOUNDS = [24, 104, 14, 108];
    const st = { x: REST[0], y: REST[1], tx: REST[0], ty: REST[1], on: 0, onTo: 0, live: false, t: 0 };
    const r2 = n => +n.toFixed(2);
    const cl = (v, a, b) => Math.min(b, Math.max(a, v));
    let at = null, sweep = null, ticking = false;
    const draw = () => {
      for (const c of lights) { c.setAttribute('cx', r2(st.x)); c.setAttribute('cy', r2(st.y)); }
      puffs.forEach((c, i) => {
        const ph = ((st.on > 0.01 ? st.t * 0.32 : 0) + i / puffs.length) % 1;
        c.setAttribute('cx', r2(MOUTH[0] + 5 * Math.sin(ph * 2.4 + 0.6) * ph * 1.6));
        c.setAttribute('cy', r2(MOUTH[1] - 40 * ph));
        c.setAttribute('r', r2(5 + 11 * ph));
        c.setAttribute('opacity', r2(Math.min(1, ph * 6) * (1 - ph ** 2.2)));
      });
      flakes.forEach((c, i) => {
        const ph = (st.t * 0.12 + i * 0.19) % 1;
        c.setAttribute('cx', r2(26 + ((i * 37) % 76) + 3 * Math.sin(st.t * 1.3 + i)));
        c.setAttribute('cy', r2(14 + 92 * ph));
        c.setAttribute('opacity', r2(st.on * 0.8 * Math.sin(Math.PI * ph)));
      });
    };
    const tick = () => {
      st.t = gsap.ticker.time;
      st.x += (st.tx - st.x) * 0.12; st.y += (st.ty - st.y) * 0.12;
      st.on += (st.onTo - st.on) * 0.08;
      draw();
      if (!st.live && Math.abs(st.x - st.tx) + Math.abs(st.y - st.ty) + st.on < 0.05) {
        Object.assign(st, { x: REST[0], y: REST[1], on: 0, t: 0 });
        draw();
        gsap.ticker.remove(tick); ticking = false;
      }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    const aim = p => { st.tx = cl(p[0], BOUNDS[0], BOUNDS[1]); st.ty = cl(p[1], BOUNDS[2], BOUNDS[3]); };
    const local = e => {
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      return [v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height];
    };
    toys.deepvent = {
      // A mouse leads the lure; with no pointer the lure circles the chimney.
      play() {
        st.live = true; st.onTo = 1; go();
        if (at) aim(at);
        else {
          const w = { a: 0 };
          sweep = gsap.to(w, { a: 2 * Math.PI, duration: 5, repeat: -1, ease: 'none', onUpdate: () => aim([64 + 30 * Math.cos(w.a + Math.PI), 62 + 22 * Math.sin(w.a)]) });
        }
        return { kill() {} };
      },
      rest() {
        sweep?.kill(); sweep = null;
        at = null; st.live = false; st.onTo = 0; st.tx = REST[0]; st.ty = REST[1]; go();
      },
    };
    // This runs before the Lab's own enter, so play finds the point.
    // A touch never takes over the lure.
    tile.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') at = local(e); });
    tile.addEventListener('pointermove', e => {
      if (!st.live || e.pointerType === 'touch') return;
      sweep?.kill(); sweep = null;
      aim(local(e));
    });
  }
  return toys["deepvent"];
}
