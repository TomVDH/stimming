// Menu icon: neon. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-3.49 -1.49 134.98 134.98"};

export const markup = '';

export function draw(svg) {
  const { gsap, d, $, toys, kit } = context(svg, 'neon');
  // Neon Hum: the OPEN sign in glass tube, one gas per letter (icon spike neon-1, A).
  {
    const { f, lg, blur, light, clock, hook } = kit;
    const svg = $('neon').querySelector('svg'), u = 'neon-';
    // The toy's gases: frame Blue, then Pink, Gold, Ice and Red per letter.
    const GAS = [
      ['oklch(0.9 0.08 266)', 'oklch(0.62 0.22 266)', 'oklch(0.42 0.2 266)'],
      ['oklch(0.94 0.08 350)', 'oklch(0.7 0.26 350)', 'oklch(0.5 0.22 350)'],
      ['oklch(0.97 0.07 90)', 'oklch(0.84 0.17 82)', 'oklch(0.64 0.15 70)'],
      ['oklch(0.97 0.05 205)', 'oklch(0.84 0.14 205)', 'oklch(0.62 0.12 215)'],
      ['oklch(0.93 0.08 35)', 'oklch(0.67 0.24 30)', 'oklch(0.48 0.2 28)'],
    ];
    // The tubes as the toy's sign() bends them: frame, O, P, E, N.
    const TUBES = [
      'M59 92L19 92Q11 92 11 84L11 48Q11 40 19 40L109 40Q117 40 117 48L117 84Q117 92 109 92L69 92',
      'M20 65.4L20 75Q20 82 27 82L32.4 82Q39.4 82 39.4 75L39.4 57Q39.4 50 32.4 50L27 50Q20 50 20 57L20 64',
      'M46.7 82L46.7 56Q46.7 50 52.7 50L55.6 50Q61.6 50 61.6 56L61.6 62.35Q61.6 67.2 56.75 67.2L51.9 67.2',
      'M83.4 50L72.4 50Q68.9 50 68.9 53.5L68.9 62.5Q68.9 66 72.4 66L81.7 66M68.9 69.4L68.9 78.5Q68.9 82 72.4 82L83.4 82',
      'M90.7 82L90.7 51.5Q90.7 50 91.41 51.32L107.29 80.68Q108 82 108 80.5L108 50',
    ];
    // Letter centres, for the pointer's swell.
    const CX = [64, 29.7, 54.2, 76.2, 99.4];
    const tube = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}glow`, 3.2)}${blur(`${u}b`, 3)}${GAS.map((g, i) => lg(`${u}g${i}`, [[0, g[0]], [0.35, g[1]], [1, g[2]]], 'gradientUnits="userSpaceOnUse" x1="0" y1="36" x2="0" y2="96"')).join('')}</defs>
      <ellipse cx="64" cy="104" rx="50" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.45" filter="url(#${u}b)"/>
      ${TUBES.map((d, i) => `<g class="tb">
        <path class="halo" d="${d}" ${tube} stroke="${GAS[i][1]}" stroke-width="15.6" opacity="0.5" filter="url(#${u}glow)"/>
        <path d="${d}" ${tube} stroke="url(#${u}g${i})" stroke-width="6"/>
        <path d="${d}" ${tube} stroke="url(#${u}lit)" stroke-width="6"/>
        <path d="${d}" ${tube} stroke="url(#${u}rim)" stroke-width="2" transform="translate(-0.9 -0.9)"/>
        <path d="${d}" ${tube} stroke="${GAS[i][0]}" stroke-width="2.04"/></g>`).join('')}
      <rect x="53" y="88.5" width="6" height="7" rx="1.6" fill="oklch(0.62 0.012 260)"/><rect x="63" y="88.5" width="6" height="7" rx="1.6" fill="oklch(0.62 0.012 260)"/>`;
    const tbs = [...svg.querySelectorAll('.tb')], halos = tbs.map(t => t.querySelector('.halo'));
    const st = { live: false, t0: 0, px: 64, swell: tbs.map(() => 0) };
    // The tubes strike in turn with a few blinks; the letter under the pointer glows.
    const lp = clock(now => {
      let busy = false;
      tbs.forEach((tb, i) => {
        const age = now - st.t0 - i * 0.09;
        let on = 1;
        if (st.live && age < 0.42) { on = age < 0 ? 0.35 : (Math.sin(age * 71 + i * 3) > 0.1 ? 1 : 0.25); busy = true; }
        const to = st.live ? Math.max(0, 1 - Math.abs(st.px - CX[i]) / (i ? 18 : 80)) * (i ? 1 : 0.4) : 0;
        st.swell[i] += (to - st.swell[i]) * 0.2;
        if (Math.abs(to - st.swell[i]) > 0.01) busy = true;
        tb.style.opacity = f(on);
        halos[i].setAttribute('opacity', f(0.5 + 0.5 * st.swell[i]));
      });
      // A settled sign stops its tick: an idle menu does no work.
      if (!busy && !st.live) lp.stop();
    });
    hook('neon', {
      enter(p) { st.live = true; st.t0 = gsap.ticker.time; if (p) st.px = p[0]; lp.start(); },
      move(p) { if (p) st.px = p[0]; lp.start(); },
      leave() { st.live = false; lp.start(); },
    }, { period: 3.2, at: a => [64 + 40 * Math.sin(a), 66] });
  }
  return toys["neon"];
}
