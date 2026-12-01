// Menu icon: lavacoast. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"-6.98 -10.48 141.96 141.96"};

export const markup = `<defs><linearGradient id="lavacoast-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.62"></stop><stop offset="0.5" style="stop-color: #fff; stop-opacity: 0"></stop></linearGradient><radialGradient id="lavacoast-lit" cx="0.32" cy="0.26" r="0.7"><stop offset="0" style="stop-color: #fff; stop-opacity: 0.38"></stop><stop offset="1" style="stop-color: #fff; stop-opacity: 0"></stop></radialGradient><filter id="lavacoast-b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"></feGaussianBlur></filter><filter id="lavacoast-g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4"></feGaussianBlur></filter>
    <linearGradient id="lavacoast-rock" x1="0.3" y1="0" x2="0.5" y2="1"><stop offset="0" style="stop-color: oklch(0.4 0.03 35); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.2 0.02 270); stop-opacity: 1"></stop></linearGradient><linearGradient id="lavacoast-steam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.86 0.012 70); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.66 0.03 50); stop-opacity: 1"></stop></linearGradient><linearGradient id="lavacoast-steamd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.5 0.02 280); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.42 0.04 40); stop-opacity: 1"></stop></linearGradient><linearGradient id="lavacoast-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.4 0.06 250); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.18 0.04 260); stop-opacity: 1"></stop></linearGradient>
    <linearGradient id="lavacoast-lava" x1="1" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.97 0.08 92); stop-opacity: 1"></stop><stop offset="0.35" style="stop-color: oklch(0.86 0.17 68); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.6 0.22 33); stop-opacity: 1"></stop></linearGradient>
    <radialGradient id="lavacoast-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" style="stop-color: oklch(0.9 0.15 70); stop-opacity: 0.95"></stop><stop offset="0.45" style="stop-color: oklch(0.72 0.2 45); stop-opacity: 0.5"></stop><stop offset="1" style="stop-color: oklch(0.6 0.2 35); stop-opacity: 0"></stop></radialGradient>
    <linearGradient id="lavacoast-under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.75 0.17 50); stop-opacity: 0"></stop><stop offset="0.55" style="stop-color: oklch(0.72 0.18 48); stop-opacity: 0.25"></stop><stop offset="1" style="stop-color: oklch(0.76 0.19 50); stop-opacity: 0.9"></stop></linearGradient><linearGradient id="lavacoast-cliff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color: oklch(0.24 0.02 280); stop-opacity: 1"></stop><stop offset="1" style="stop-color: oklch(0.15 0.02 270); stop-opacity: 1"></stop></linearGradient></defs>
        <ellipse cx="64" cy="114" rx="60" ry="4" fill="oklch(0.05 0.01 240)" opacity="0.6" filter="url(#lavacoast-b)"></ellipse>
        <path d="M3 98Q64 92 125 98L125 108Q64 117 3 108Z" fill="url(#lavacoast-sea)"></path><path d="M3 98Q64 92 125 98L125 108Q64 117 3 108Z" fill="url(#lavacoast-lit)"></path><path d="M3 98Q64 92 125 98L125 108Q64 117 3 108Z" fill="none" stroke="url(#lavacoast-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <ellipse class="rv" cx="57" cy="104" rx="11" ry="3.4" fill="oklch(0.78 0.17 55)" opacity="0.45" filter="url(#lavacoast-g)"></ellipse>
        <circle class="halo" cx="57" cy="95" r="24" fill="url(#lavacoast-glow)" opacity="0.45"></circle>
        <path d="M24 89C42 87 58 81 72 71C82 63 89 55 93 48Q100.5 44 108 48C112 55 116 64 119 73C121 79 122 84 123 89L123 100Q74 106 24 102Z" fill="url(#lavacoast-rock)"></path><path d="M24 89C42 87 58 81 72 71C82 63 89 55 93 48Q100.5 44 108 48C112 55 116 64 119 73C121 79 122 84 123 89L123 100Q74 106 24 102Z" fill="url(#lavacoast-lit)"></path><path d="M24 89C42 87 58 81 72 71C82 63 89 55 93 48Q100.5 44 108 48C112 55 116 64 119 73C121 79 122 84 123 89L123 100Q74 106 24 102Z" fill="none" stroke="url(#lavacoast-rim)" stroke-width="2" stroke-linejoin="round"></path>
        <path d="M24 89C54 87.5 92 89.5 123 89L123 100Q74 106 24 102Z" fill="url(#lavacoast-cliff)" opacity="0.85"></path>
        <path d="M24 89C54 87.5 92 89.5 123 89" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="1.6"></path>
        <path d="M100.5 49L93 58L84 66L74 74L64 81L57 88.5M93 58L97 67L90 76L77 83.5L63 88.5" fill="none" stroke="url(#lavacoast-lava)" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"></path>
        <path class="pulse" d="M100.5 49L93 58L84 66L74 74L64 81L57 88.5M93 58L97 67L90 76L77 83.5L63 88.5" fill="none" stroke="oklch(0.98 0.07 95)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="5 16" opacity="0" stroke-dashoffset="0"></path>
        <path d="M53 88Q58 87 63 88L63.5 95Q62 99.5 64 102.5L52 102.5Q54 99 52.5 95Z" fill="url(#lavacoast-lava)"></path>
        <ellipse cx="100.5" cy="47.6" rx="6.5" ry="2.2" fill="url(#lavacoast-lava)"></ellipse>
        <path class="jet" fill="url(#lavacoast-lava)" d="M97.5 47Q99.5 39.8 100.5 35Q101.5 39.8 103.5 47Z"></path>
        <g class="clots"><circle r="2.8" fill="oklch(0.93 0.13 80)" opacity="0" cx="100.5" cy="43"></circle><circle r="2.8" fill="oklch(0.93 0.13 80)" opacity="0" cx="100.5" cy="43"></circle><circle r="2.8" fill="oklch(0.93 0.13 80)" opacity="0" cx="100.5" cy="43"></circle><circle r="2.8" fill="oklch(0.93 0.13 80)" opacity="0" cx="100.5" cy="43"></circle></g>
        <g><path class="pp" fill="url(#lavacoast-steamd)" d="M59.29 97.5A5.04 5.04 0 1 0 49.21 97.5A5.04 5.04 0 1 0 59.29 97.5ZM63.69 97A5.04 5.04 0 1 0 53.61 97A5.04 5.04 0 1 0 63.69 97ZM57.43 93.5A6.48 6.48 0 1 0 44.47 93.5A6.48 6.48 0 1 0 57.43 93.5ZM64.03 92.5A6.48 6.48 0 1 0 51.07 92.5A6.48 6.48 0 1 0 64.03 92.5ZM55.57 88A7.92 7.92 0 1 0 39.73 88A7.92 7.92 0 1 0 55.57 88ZM62 86.5A7.2 7.2 0 1 0 47.6 86.5A7.2 7.2 0 1 0 62 86.5ZM52.99 82A8.64 8.64 0 1 0 35.71 82A8.64 8.64 0 1 0 52.99 82ZM60.69 80.5A8.64 8.64 0 1 0 43.41 80.5A8.64 8.64 0 1 0 60.69 80.5ZM50.41 76A9.36 9.36 0 1 0 31.69 76A9.36 9.36 0 1 0 50.41 76ZM58.66 74A9.36 9.36 0 1 0 39.94 74A9.36 9.36 0 1 0 58.66 74ZM47.49 69.5A8.64 8.64 0 1 0 30.21 69.5A8.64 8.64 0 1 0 47.49 69.5ZM55.91 67.5A9.36 9.36 0 1 0 37.19 67.5A9.36 9.36 0 1 0 55.91 67.5ZM45.12 64A7.92 7.92 0 1 0 29.28 64A7.92 7.92 0 1 0 45.12 64ZM52.27 61.5A7.92 7.92 0 1 0 36.43 61.5A7.92 7.92 0 1 0 52.27 61.5ZM46.98 57.5A6.48 6.48 0 1 0 34.02 57.5A6.48 6.48 0 1 0 46.98 57.5Z"></path><path class="pq" fill="url(#lavacoast-steam)" d="M56.88 95.7A4.03 4.03 0 1 0 48.82 95.7A4.03 4.03 0 1 0 56.88 95.7ZM61.28 95.2A4.03 4.03 0 1 0 53.22 95.2A4.03 4.03 0 1 0 61.28 95.2ZM54.73 91.7A5.18 5.18 0 1 0 44.37 91.7A5.18 5.18 0 1 0 54.73 91.7ZM61.33 90.7A5.18 5.18 0 1 0 50.97 90.7A5.18 5.18 0 1 0 61.33 90.7ZM52.59 86.2A6.34 6.34 0 1 0 39.91 86.2A6.34 6.34 0 1 0 52.59 86.2ZM59.16 84.7A5.76 5.76 0 1 0 47.64 84.7A5.76 5.76 0 1 0 59.16 84.7ZM49.86 80.2A6.91 6.91 0 1 0 36.04 80.2A6.91 6.91 0 1 0 49.86 80.2ZM57.56 78.7A6.91 6.91 0 1 0 43.74 78.7A6.91 6.91 0 1 0 57.56 78.7ZM47.14 74.2A7.49 7.49 0 1 0 32.16 74.2A7.49 7.49 0 1 0 47.14 74.2ZM55.39 72.2A7.49 7.49 0 1 0 40.41 72.2A7.49 7.49 0 1 0 55.39 72.2ZM44.36 67.7A6.91 6.91 0 1 0 30.54 67.7A6.91 6.91 0 1 0 44.36 67.7ZM52.64 65.7A7.49 7.49 0 1 0 37.66 65.7A7.49 7.49 0 1 0 52.64 65.7ZM42.14 62.2A6.34 6.34 0 1 0 29.46 62.2A6.34 6.34 0 1 0 42.14 62.2ZM49.29 59.7A6.34 6.34 0 1 0 36.61 59.7A6.34 6.34 0 1 0 49.29 59.7ZM44.28 55.7A5.18 5.18 0 1 0 33.92 55.7A5.18 5.18 0 1 0 44.28 55.7Z"></path><path class="pq" fill="url(#lavacoast-lit)" d="M56.88 95.7A4.03 4.03 0 1 0 48.82 95.7A4.03 4.03 0 1 0 56.88 95.7ZM61.28 95.2A4.03 4.03 0 1 0 53.22 95.2A4.03 4.03 0 1 0 61.28 95.2ZM54.73 91.7A5.18 5.18 0 1 0 44.37 91.7A5.18 5.18 0 1 0 54.73 91.7ZM61.33 90.7A5.18 5.18 0 1 0 50.97 90.7A5.18 5.18 0 1 0 61.33 90.7ZM52.59 86.2A6.34 6.34 0 1 0 39.91 86.2A6.34 6.34 0 1 0 52.59 86.2ZM59.16 84.7A5.76 5.76 0 1 0 47.64 84.7A5.76 5.76 0 1 0 59.16 84.7ZM49.86 80.2A6.91 6.91 0 1 0 36.04 80.2A6.91 6.91 0 1 0 49.86 80.2ZM57.56 78.7A6.91 6.91 0 1 0 43.74 78.7A6.91 6.91 0 1 0 57.56 78.7ZM47.14 74.2A7.49 7.49 0 1 0 32.16 74.2A7.49 7.49 0 1 0 47.14 74.2ZM55.39 72.2A7.49 7.49 0 1 0 40.41 72.2A7.49 7.49 0 1 0 55.39 72.2ZM44.36 67.7A6.91 6.91 0 1 0 30.54 67.7A6.91 6.91 0 1 0 44.36 67.7ZM52.64 65.7A7.49 7.49 0 1 0 37.66 65.7A7.49 7.49 0 1 0 52.64 65.7ZM42.14 62.2A6.34 6.34 0 1 0 29.46 62.2A6.34 6.34 0 1 0 42.14 62.2ZM49.29 59.7A6.34 6.34 0 1 0 36.61 59.7A6.34 6.34 0 1 0 49.29 59.7ZM44.28 55.7A5.18 5.18 0 1 0 33.92 55.7A5.18 5.18 0 1 0 44.28 55.7Z"></path><path class="pp" fill="url(#lavacoast-under)" d="M59.29 97.5A5.04 5.04 0 1 0 49.21 97.5A5.04 5.04 0 1 0 59.29 97.5ZM63.69 97A5.04 5.04 0 1 0 53.61 97A5.04 5.04 0 1 0 63.69 97ZM57.43 93.5A6.48 6.48 0 1 0 44.47 93.5A6.48 6.48 0 1 0 57.43 93.5ZM64.03 92.5A6.48 6.48 0 1 0 51.07 92.5A6.48 6.48 0 1 0 64.03 92.5ZM55.57 88A7.92 7.92 0 1 0 39.73 88A7.92 7.92 0 1 0 55.57 88ZM62 86.5A7.2 7.2 0 1 0 47.6 86.5A7.2 7.2 0 1 0 62 86.5ZM52.99 82A8.64 8.64 0 1 0 35.71 82A8.64 8.64 0 1 0 52.99 82ZM60.69 80.5A8.64 8.64 0 1 0 43.41 80.5A8.64 8.64 0 1 0 60.69 80.5ZM50.41 76A9.36 9.36 0 1 0 31.69 76A9.36 9.36 0 1 0 50.41 76ZM58.66 74A9.36 9.36 0 1 0 39.94 74A9.36 9.36 0 1 0 58.66 74ZM47.49 69.5A8.64 8.64 0 1 0 30.21 69.5A8.64 8.64 0 1 0 47.49 69.5ZM55.91 67.5A9.36 9.36 0 1 0 37.19 67.5A9.36 9.36 0 1 0 55.91 67.5ZM45.12 64A7.92 7.92 0 1 0 29.28 64A7.92 7.92 0 1 0 45.12 64ZM52.27 61.5A7.92 7.92 0 1 0 36.43 61.5A7.92 7.92 0 1 0 52.27 61.5ZM46.98 57.5A6.48 6.48 0 1 0 34.02 57.5A6.48 6.48 0 1 0 46.98 57.5Z"></path></g>`;

export function draw(svg) {
  const { gsap, d, $, toys } = context(svg, 'lavacoast');
  // Lava coast: a basalt headland over night sea, lava to the shore (icon spike lavacoast-1, A).
  // Play wakes the vent: the jet climbs, clots fly, a pulse runs down the braids, the steam tower swells. Rest calms it.
  {
    const svg = $('lavacoast').querySelector('svg');
    const pp = [...svg.querySelectorAll('.pp')], pq = [...svg.querySelectorAll('.pq')];
    const jt = svg.querySelector('.jet'), halo = svg.querySelector('.halo'), rv = svg.querySelector('.rv'), pulse = svg.querySelector('.pulse');
    const clots = [...svg.querySelectorAll('.clots circle')];
    const r2 = n => +n.toFixed(2);
    const VENT = [100.5, 47], FOOT = [57, 101];
    const PUFFS = [[52, 94, 7], [60, 93, 7], [46, 86, 9], [58, 84, 9], [40, 75, 11], [53, 72, 10], [34, 63, 12], [48, 60, 12], [28, 51, 13], [43, 47, 13], [24, 38, 12], [38, 34, 13], [21, 27, 11], [34, 22, 11], [27, 14, 9]];
    const ARCS = [[-12, -26, 0], [10, -30, 0.33], [-6, -34, 0.66], [14, -22, 0.15]];
    // The tower: billows from its foot up and downwind; k swells and lifts them.
    const tower = (k, t, sc = 1, dx = 0, dy = 0) => PUFFS.map(([x, y, r], i) => {
      const R = r * (0.72 + 0.38 * k) * sc;
      const cx = FOOT[0] + (x - FOOT[0]) * (0.55 + 0.45 * k) + Math.sin(t * 1.7 + i) * 1.2 * k + dx;
      const cy = FOOT[1] + (y - FOOT[1]) * (0.5 + 0.5 * k) + dy;
      return `M${r2(cx + R)} ${r2(cy)}A${r2(R)} ${r2(R)} 0 1 0 ${r2(cx - R)} ${r2(cy)}A${r2(R)} ${r2(R)} 0 1 0 ${r2(cx + R)} ${r2(cy)}Z`;
    }).join('');
    const jet = k => {
      const [x, y] = VENT, h = 12 + 16 * k, w = 3 + 1.4 * k;
      return `M${r2(x - w)} ${y}Q${r2(x - 1)} ${r2(y - h * 0.6)} ${x} ${r2(y - h)}Q${r2(x + 1)} ${r2(y - h * 0.6)} ${r2(x + w)} ${y}Z`;
    };
    const st = { e: 0, to: 0, t: 0, live: false };
    let ticking = false;
    const draw = () => {
      const d = tower(st.e, st.t), q = tower(st.e, st.t, 0.8, -1.4, -1.8);
      pp.forEach(p => p.setAttribute('d', d));
      pq.forEach(p => p.setAttribute('d', q));
      jt.setAttribute('d', jet(st.e));
      halo.setAttribute('opacity', r2(0.45 + 0.55 * st.e));
      rv.setAttribute('opacity', r2(0.45 + 0.45 * st.e));
      pulse.setAttribute('opacity', r2(st.e * 0.9));
      pulse.setAttribute('stroke-dashoffset', r2(-st.t * 26));
      // Clots fly out on arcs, each on its own phase.
      clots.forEach((c, i) => {
        const a = ARCS[i], ph = st.t ? (st.t * 0.8 + a[2]) % 1 : 0;
        c.setAttribute('cx', r2(VENT[0] + a[0] * ph));
        c.setAttribute('cy', r2(VENT[1] - 4 + a[1] * 2 * ph + 40 * ph * ph));
        c.setAttribute('opacity', r2(st.e * Math.sin(Math.PI * ph)));
      });
    };
    const tick = () => {
      st.t = gsap.ticker.time;
      st.e += (st.to - st.e) * (st.live ? 0.08 : 0.035);
      draw();
      // The clock stops once the tower has sunk back and the jet is low.
      if (!st.live && st.e < 0.01) {
        Object.assign(st, { e: 0, t: 0 });
        draw();
        gsap.ticker.remove(tick); ticking = false;
      }
    };
    const go = () => { if (!ticking) { ticking = true; gsap.ticker.add(tick); } };
    toys.lavacoast = {
      play() { st.live = true; st.to = 1; go(); return { kill() {} }; },
      rest() { st.live = false; st.to = 0; go(); },
    };
  }
  return toys["lavacoast"];
}
