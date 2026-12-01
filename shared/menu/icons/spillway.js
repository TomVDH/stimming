// Menu icon: spillway. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"6.98 11.98 114.04 114.04"};

export const markup = `<defs><linearGradient id="spillway-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"/><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"/></linearGradient><radialGradient id="spillway-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"/><stop offset="1" style="stop-color: #fff; stop-opacity: 0"/></radialGradient><filter id="spillway-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter><filter id="spillway-m" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4"/></filter><linearGradient id="spillway-con" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.86 0.01 85); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.56 0.012 80); stop-opacity: 1"/></linearGradient><linearGradient id="spillway-wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.98 0.015 220); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.86 0.05 225); stop-opacity: 1"/></linearGradient><linearGradient id="spillway-arch" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color: oklch(0.2 0.01 80); stop-opacity: 0.4"/><stop offset="0.3" style="stop-color: oklch(0.2 0.01 80); stop-opacity: 0"/><stop offset="0.7" style="stop-color: oklch(0.2 0.01 80); stop-opacity: 0"/><stop offset="1" style="stop-color: oklch(0.2 0.01 80); stop-opacity: 0.45"/></linearGradient><radialGradient id="spillway-foam" cx="0.4" cy="0.3" r="0.8"><stop offset="0" style="stop-color: oklch(0.97 0.012 220); stop-opacity: 1"/><stop offset="1" style="stop-color: oklch(0.84 0.03 225); stop-opacity: 1"/></radialGradient></defs>
                <ellipse cx="64" cy="113" rx="40" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#spillway-b)"/>
                <path d="M16 28Q64 44 112 28L97 104Q64 110 31 104Z" fill="url(#spillway-con)"/><path d="M16 28Q64 44 112 28L97 104Q64 110 31 104Z" fill="url(#spillway-lit)"/><path d="M16 28Q64 44 112 28L97 104Q64 110 31 104Z" fill="none" stroke="url(#spillway-rim)" stroke-width="2" stroke-linejoin="round"/>
                <path d="M16 28Q64 44 112 28L97 104Q64 110 31 104Z" fill="url(#spillway-arch)"/>
                <path d="M16 28Q64 44 112 28L111.4 34Q64 50 16.6 34Z" fill="oklch(0.9 0.008 85)"/>
                <path d="M33.5 31.77L46.5 33.94L46.5 43.94L33.5 41.77ZM57.5 34.85L70.5 34.85L70.5 44.85L57.5 44.85ZM81.5 33.94L94.5 31.77L94.5 41.77L81.5 43.94Z" fill="oklch(0.22 0.02 240)"/>
                <g class="sheets"><path class="sh" fill="url(#spillway-wat)" d="M36.07 42L43.93 42L54.82 104L43.42 104Z"/><path class="st" fill="none" stroke="oklch(1 0 0)" stroke-linecap="round" stroke-dasharray="6 9" d="M40 44L49.12 102" stroke-width="2.86" stroke-dashoffset="0" opacity="0.37"/><path class="sh" fill="url(#spillway-wat)" d="M60.07 44L67.93 44L69.7 104L58.3 104Z"/><path class="st" fill="none" stroke="oklch(1 0 0)" stroke-linecap="round" stroke-dasharray="6 9" d="M64 46L64 102" stroke-width="2.86" stroke-dashoffset="0" opacity="0.37"/><path class="sh" fill="url(#spillway-wat)" d="M84.07 42L91.93 42L84.58 104L73.18 104Z"/><path class="st" fill="none" stroke="oklch(1 0 0)" stroke-linecap="round" stroke-dasharray="6 9" d="M88 44L78.88 102" stroke-width="2.86" stroke-dashoffset="0" opacity="0.37"/></g>
                <ellipse cx="64" cy="106" rx="30" ry="6" fill="oklch(0.97 0.012 220)" opacity="0.5" filter="url(#spillway-b)"/>
                <g class="foam"><g class="fo" data-x="38" data-y="105.5" fill="url(#spillway-foam)" transform="translate(38 105.5) scale(5.33)"><circle cx="-0.62" cy="0.22" r="0.78"/><circle cx="0.6" cy="0.28" r="0.72"/><circle cx="0" cy="-0.28" r="1"/></g><g class="fo" data-x="47" data-y="102.5" fill="url(#spillway-foam)" transform="translate(47 102.5) scale(5.33)"><circle cx="-0.62" cy="0.22" r="0.78"/><circle cx="0.6" cy="0.28" r="0.72"/><circle cx="0" cy="-0.28" r="1"/></g><g class="fo" data-x="56" data-y="105.5" fill="url(#spillway-foam)" transform="translate(56 105.5) scale(5.33)"><circle cx="-0.62" cy="0.22" r="0.78"/><circle cx="0.6" cy="0.28" r="0.72"/><circle cx="0" cy="-0.28" r="1"/></g><g class="fo" data-x="64" data-y="102.5" fill="url(#spillway-foam)" transform="translate(64 102.5) scale(5.33)"><circle cx="-0.62" cy="0.22" r="0.78"/><circle cx="0.6" cy="0.28" r="0.72"/><circle cx="0" cy="-0.28" r="1"/></g><g class="fo" data-x="72" data-y="105.5" fill="url(#spillway-foam)" transform="translate(72 105.5) scale(5.33)"><circle cx="-0.62" cy="0.22" r="0.78"/><circle cx="0.6" cy="0.28" r="0.72"/><circle cx="0" cy="-0.28" r="1"/></g><g class="fo" data-x="81" data-y="102.5" fill="url(#spillway-foam)" transform="translate(81 102.5) scale(5.33)"><circle cx="-0.62" cy="0.22" r="0.78"/><circle cx="0.6" cy="0.28" r="0.72"/><circle cx="0" cy="-0.28" r="1"/></g><g class="fo" data-x="90" data-y="105.5" fill="url(#spillway-foam)" transform="translate(90 105.5) scale(5.33)"><circle cx="-0.62" cy="0.22" r="0.78"/><circle cx="0.6" cy="0.28" r="0.72"/><circle cx="0" cy="-0.28" r="1"/></g></g>
                <g filter="url(#spillway-m)"><ellipse class="mi" cx="48" cy="102" rx="13" ry="7" fill="oklch(0.97 0.012 220)" opacity="0"/><ellipse class="mi" cx="64" cy="91.33" rx="13" ry="7" fill="oklch(0.97 0.012 220)" opacity="0"/><ellipse class="mi" cx="80" cy="80.67" rx="13" ry="7" fill="oklch(0.97 0.012 220)" opacity="0"/></g>
              `;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'spillway');
  // Spillway: the dam wall from downstream, three gates, sheets into foam (icon spike spillway-1, A).
  // The pointer over a gate opens it wide; play lifts mist off the pool; rest runs the gates half open.
  {
    const tile = $('spillway'), svg = tile.querySelector('svg');
    const sh = [...svg.querySelectorAll('.sh')], stp = [...svg.querySelectorAll('.st')];
    const fo = [...svg.querySelectorAll('.fo')], mi = [...svg.querySelectorAll('.mi')];
    const GX = [40, 64, 88], BASE = 104, REST = 0.42;
    const crestY = x => { const s = (x - 16) / 96; return 28 + 32 * s * (1 - s); };
    const foot = x => 64 + (x - 64) * 0.62;
    const r2 = n => +n.toFixed(2);
    const sheet = (x, g) => {
      const y0 = crestY(x) + 8, hw = 2 + 4.6 * g, bx = foot(x);
      return `M${r2(x - hw)} ${r2(y0)}L${r2(x + hw)} ${r2(y0)}L${r2(bx + hw * 1.45)} ${BASE}L${r2(bx - hw * 1.45)} ${BASE}Z`;
    };
    const st = { g: [REST, REST, REST], to: [REST, REST, REST], t: 0, mist: 0, mistTo: 0, live: false };
    let at = null, sweep = null, ticking = false;
    const draw = () => {
      GX.forEach((x, i) => {
        sh[i].setAttribute('d', sheet(x, st.g[i]));
        stp[i].setAttribute('stroke-width', r2(1.6 + 3 * st.g[i]));
        stp[i].setAttribute('stroke-dashoffset', r2(-st.t * 55));
        stp[i].setAttribute('opacity', r2(0.2 + 0.4 * st.g[i]));
      });
      // Each foam puff swells with the gate nearest it.
      fo.forEach((c, j) => {
        const k = Math.min(2, Math.max(0, (+c.dataset.x - 38) / 26)), a = Math.floor(k), b = Math.min(2, Math.ceil(k));
        const g = st.g[a] + (st.g[b] - st.g[a]) * (k % 1);
        const s = 3.4 + 4.6 * g + (st.t ? 0.5 * Math.sin(st.t * 9 + j * 2.1) : 0);
        c.setAttribute('transform', `translate(${c.dataset.x} ${c.dataset.y}) scale(${r2(s)})`);
      });
      // Mist: three soft puffs rise off the pool and fade, in turn.
      mi.forEach((m, i) => {
        const ph = (st.t * 0.45 + i / 3) % 1;
        m.setAttribute('cy', r2(102 - 32 * ph));
        m.setAttribute('opacity', r2(st.mist * 0.55 * Math.sin(Math.PI * ph)));
      });
    };
    const tick = () => {
      st.t = gsap.ticker.time;
      for (let i = 0; i < 3; i++) st.g[i] += (st.to[i] - st.g[i]) * 0.09;
      st.mist += (st.mistTo - st.mist) * 0.06;
      draw();
      // The clock stops once the gates and the mist rest.
      const off = st.g.reduce((s, g, i) => s + Math.abs(g - st.to[i]), 0) + st.mist;
      if (!st.live && off < 0.01) {
        Object.assign(st, { g: [REST, REST, REST], mist: 0, t: 0 });
        draw();
        gsap.ticker.remove(tick); ticking = false;
      }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    // The gate under the pointer opens wide; its neighbours open a little.
    const aim = p => { const k = (p[0] - 40) / 24; st.to = [0, 1, 2].map(i => 0.4 + 0.6 * Math.exp(-((i - k) ** 2) / 0.4)); };
    const local = e => {
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      return [v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height];
    };
    toys.spillway = {
      // A mouse picks the gate; with no pointer the open gate sweeps across.
      play() {
        st.live = true; st.mistTo = 1; st.to = [0.7, 0.7, 0.7]; go();
        if (at) aim(at);
        else {
          const w = { a: 0 };
          sweep = gsap.to(w, { a: 2 * Math.PI, duration: 4, repeat: -1, ease: 'none', onUpdate: () => aim([64 - 30 * Math.cos(w.a), 70]) });
        }
        return { kill() {} };
      },
      rest() {
        sweep?.kill(); sweep = null;
        at = null; st.live = false; st.to = [REST, REST, REST]; st.mistTo = 0; go();
      },
    };
    // This runs before the Lab's own enter, so play finds the point.
    // A touch never takes over the gates.
    tile.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') at = local(e); });
    tile.addEventListener('pointermove', e => {
      if (!st.live || e.pointerType === 'touch') return;
      sweep?.kill(); sweep = null;
      aim(local(e));
    });
  }
  return toys["spillway"];
}
