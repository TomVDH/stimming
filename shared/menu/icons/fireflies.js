// Menu icon: fireflies. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"9 9 110 110"};

export const markup = `
                <!-- A night meadow on a low rise: woods, the lantern tree, fireflies in the grass. -->
                <defs>
                  <linearGradient id="fireflies-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.16 0.04 272)"/><stop offset="0.36" stop-color="oklch(0.21 0.055 290)"/><stop offset="0.44" stop-color="oklch(0.3 0.07 10)"/></linearGradient>
                  <linearGradient id="fireflies-meadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="oklch(0.14 0.03 160)"/><stop offset="1" stop-color="oklch(0.2 0.045 145)"/></linearGradient>
                  <radialGradient id="fireflies-dot"><stop offset="0" stop-color="oklch(0.99 0.05 105)"/><stop offset="0.3" stop-color="oklch(0.92 0.19 112)"/><stop offset="1" stop-color="oklch(0.9 0.19 112)" stop-opacity="0"/></radialGradient>
                  <radialGradient id="fireflies-glow"><stop offset="0" stop-color="oklch(0.85 0.19 118)" stop-opacity="0.75"/><stop offset="1" stop-color="oklch(0.85 0.19 118)" stop-opacity="0"/></radialGradient>
                  <clipPath id="fireflies-clip"><rect x="9" y="9" width="110" height="110" rx="9"/></clipPath>
                </defs>
                <g clip-path="url(#fireflies-clip)">
                  <rect x="9" y="9" width="110" height="110" fill="url(#fireflies-sky)"/>
                  <g fill="oklch(0.97 0.01 250)" opacity="0.6">
                    <circle cx="22" cy="18" r="0.6"/><circle cx="38" cy="27" r="0.5"/><circle cx="55" cy="15" r="0.6"/><circle cx="66" cy="31" r="0.5"/>
                    <circle cx="74" cy="13" r="0.6"/><circle cx="113" cy="15" r="0.5"/><circle cx="47" cy="40" r="0.5"/><circle cx="16" cy="36" r="0.5"/>
                  </g>
                  <rect x="9" y="56" width="110" height="63" fill="url(#fireflies-meadow)"/>
                  <path d="M9 57V52Q13 47 18 50Q22 45 27 49Q31 46 35 48Q40 44 45 48Q50 45 55 49Q61 46 66 49Q71 45 77 48Q82 46 88 49Q96 46 102 49Q108 45 113 49Q116 47 119 48V57Z" fill="oklch(0.1 0.016 262)"/>
                  <path d="M90 58L89.6 45Q89 41 85.5 37.5L87.5 36.5Q90.5 39.5 91.8 41.5Q93 38.5 96.8 35.4L98.6 36.6Q95 40.5 94.6 45L94.2 58Z" fill="oklch(0.13 0.02 60)"/>
                  <g fill="oklch(0.24 0.06 135)">
                    <circle cx="92" cy="33" r="14"/><circle cx="80" cy="35" r="8.5"/><circle cx="104" cy="35" r="8.5"/>
                    <circle cx="85" cy="24" r="8.5"/><circle cx="99" cy="23" r="8.5"/><circle cx="92" cy="18" r="7"/>
                  </g>
                  <circle id="fireflies-crown" cx="92" cy="30" r="22" fill="url(#fireflies-glow)" opacity="0"/>
                  <g id="fireflies-swarm" fill="url(#fireflies-dot)">
                    <circle cx="20" cy="61" r="1.6"/><circle cx="31" cy="63" r="1.7"/><circle cx="44" cy="60" r="1.6"/><circle cx="57" cy="62" r="1.8"/>
                    <circle cx="70" cy="61" r="1.6"/><circle cx="105" cy="62" r="1.7"/><circle cx="114" cy="60" r="1.5"/>
                    <circle cx="24" cy="72" r="2.4"/><circle cx="40" cy="76" r="2.6"/><circle cx="58" cy="70" r="2.4"/><circle cx="75" cy="74" r="2.6"/>
                    <circle cx="101" cy="71" r="2.4"/><circle cx="87" cy="81" r="2.8"/>
                    <circle cx="30" cy="92" r="3.4"/><circle cx="52" cy="88" r="3.2"/><circle cx="70" cy="97" r="3.6"/><circle cx="98" cy="93" r="3.4"/><circle cx="17" cy="104" r="3.8"/>
                    <circle cx="84" cy="30" r="1.8"/><circle cx="92" cy="24" r="1.7"/><circle cx="100" cy="32" r="1.9"/><circle cx="88" cy="38" r="1.6"/><circle cx="97" cy="40" r="1.6"/>
                  </g>
                  <g fill="oklch(0.08 0.02 150)">
                    <path d="M12 119Q14 107 11 96Q17 107 17 119Z"/><path d="M19 119Q22 110 25 101Q23 111 23 119Z"/><path d="M33 119Q34 112 31 106Q37 112 37 119Z"/>
                    <path d="M58 119Q61 113 66 108Q63 114 62 119Z"/><path d="M84 119Q85 112 82 105Q88 112 88 119Z"/><path d="M104 119Q107 108 103 97Q110 108 109 119Z"/>
                    <path d="M111 119Q113 110 118 103Q115 112 115 119Z"/>
                  </g>
                </g>
              `;

export function draw(svg) {
  const { gsap, el, d, $, toys } = context(svg, 'fireflies');
  // Firefly sync: the fireflies blink at random, then fall into one beat.
  // Each one keeps a small clock; the crowd pulls the clocks together.
  // A quick pass of the pointer scatters the clocks near it.
  {
    const el = $('fireflies'), svg = el.querySelector('svg');
    const crown = $('fireflies-crown');
    const T2 = Math.PI * 2;
    const flies = [...$('fireflies-swarm').children].map(d => ({
      d, x: +d.getAttribute('cx'), y: +d.getAttribute('cy'), th: Math.random(), st: 0,
      w: (1 / 0.85) * (1 + (Math.random() - 0.5) * 0.12),
    }));
    // One flash per cycle: a quick rise and a soft fade.
    const flash = th => (th < 0.05 ? th / 0.05 : Math.exp(-(th - 0.05) / 0.1));
    const EMBER = 0.22;
    // At rest a few fireflies stay lit, caught mid-blink.
    const LIT = new Set([3, 9, 14, 16, 20]);
    const pose = i => (LIT.has(i) ? 0.95 : EMBER);
    let pull = 0, on = false, last = null;
    const tick = (time, dms) => {
      const dt = Math.min(0.05, dms / 1000);
      // The pull grows while hovered, so a beat forms in seconds.
      pull = Math.min(1.6, pull + dt * 0.45);
      let cx = 0, cy = 0, lit = 0;
      flies.forEach(f => { cx += Math.cos(T2 * f.th); cy += Math.sin(T2 * f.th); });
      const r = Math.hypot(cx, cy) / flies.length, psi = Math.atan2(cy, cx) / T2;
      flies.forEach(f => {
        f.th = (f.th + dt * (f.w + pull * r * Math.sin(T2 * (psi - f.th)))) % 1;
        f.st = Math.max(0, f.st - dt / 0.3);
        const b = Math.max(flash(f.th), f.st);
        lit += b;
        gsap.set(f.d, { opacity: EMBER + (1 - EMBER) * b, scale: 0.85 + 0.35 * b, svgOrigin: `${f.x} ${f.y}` });
      });
      // The tree glows when most of the swarm flashes at once.
      gsap.set(crown, { opacity: Math.min(1, (lit / flies.length) * 1.6) });
    };
    const rest = () => {
      gsap.to(flies.map(f => f.d), { opacity: i => pose(i), scale: i => (LIT.has(i) ? 1.05 : 0.85), duration: 0.4, overwrite: true });
      gsap.to(crown, { opacity: 0.15, duration: 0.4, overwrite: true });
    };
    toys.fireflies = {
      enter() {
        if (on) return;
        on = true;
        pull = 0;
        flies.forEach(f => { f.th = Math.random(); });
        gsap.ticker.add(tick);
      },
      // A fast pass startles near fireflies; they flash and lose the beat.
      move(p) {
        if (!p) return;
        const now = performance.now(), prev = last;
        last = { p, t: now };
        if (!on || !prev || now - prev.t > 120) return;
        const speed = Math.hypot(p[0] - prev.p[0], p[1] - prev.p[1]) / Math.max(1, now - prev.t);
        if (speed < 0.08) return;
        flies.forEach(f => {
          if (Math.hypot(f.x - p[0], f.y - p[1]) < 18) { f.th = Math.random(); f.st = 1; }
        });
      },
      leave() {
        on = false;
        last = null;
        gsap.ticker.remove(tick);
        rest();
      },
      play() { toys.fireflies.enter(); return { kill() {} }; },
      rest() { toys.fireflies.leave(); },
    };
    gsap.set(flies.map(f => f.d), { opacity: i => pose(i), scale: i => (LIT.has(i) ? 1.05 : 0.85), svgOrigin: (i, t) => `${t.getAttribute('cx')} ${t.getAttribute('cy')}` });
    gsap.set(crown, { opacity: 0.15 });
    // The Lab calls play and rest only; the icon follows the pointer itself.
    el.addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
      toys.fireflies.move([v.x + ((e.clientX - r.left) / r.width) * v.width, v.y + ((e.clientY - r.top) / r.height) * v.height]);
    });
  }
  return toys["fireflies"];
}
