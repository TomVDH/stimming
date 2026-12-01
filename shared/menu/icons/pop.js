// Menu icon: pop. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"9 13.2 110 104.4"};

export const markup = '';

export function draw(svg) {
  const { gsap, TAU, el, d, ring, $, toys, kit } = context(svg, 'pop');
  // Pop field: twelve glossy hex domes round a jumbo of seven (icon spike pop-1, A).
  {
    const { f, clamp, lerp, poly, lg, rg, blur, light, hash, hook } = kit;
    const svg = $('pop').querySelector('svg'), u = 'pop-';
    const SQ3 = Math.sqrt(3), R = 12.7, GAP = 0.85, DROP = 2.8;
    const MINT_ = [0.93, 0.11, 160], BLUE_ = [0.6, 0.15, 248];
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const ok = (c, l = 1) => `oklch(${f(c[0] * l)} ${f(c[1])} ${f(c[2])})`;
    const colAt = t => mix(MINT_, BLUE_, clamp(t));
    const skinStops = [[0, ok(MINT_)], [0.5, ok(mix(MINT_, BLUE_, 0.5))], [1, ok(BLUE_)]];
    const SEAM = 'oklch(0.24 0.05 236)', PIT = 'oklch(0.3 0.06 232)', SHARD = 'oklch(0.96 0.06 180)', BIT = 'oklch(0.98 0.07 172)';
    const pts = (cx, cy, r, rot = -Math.PI / 2) => Array.from({ length: 6 }, (_, i) => [cx + r * Math.cos(rot + i * Math.PI / 3), cy + r * Math.sin(rot + i * Math.PI / 3)]);
    const round = (P, rad) => {
      const n = P.length, cut = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      let out = '';
      for (let i = 0; i < n; i++) {
        const a = P[(i + n - 1) % n], v = P[i], b = P[(i + 1) % n];
        const la = Math.hypot(v[0] - a[0], v[1] - a[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
        const p = cut(v, a, Math.min(rad, la / 2) / la), q = cut(v, b, Math.min(rad, lb / 2) / lb);
        out += `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}Q${f(v[0])} ${f(v[1])} ${f(q[0])} ${f(q[1])}`;
      }
      return out + 'Z';
    };
    const outline = hexes => {
      const key = p => `${Math.round(p[0] * 100)},${Math.round(p[1] * 100)}`, count = new Map(), next = new Map(), at = new Map();
      for (const H of hexes) for (let i = 0; i < 6; i++) {
        const a = H[i], b = H[(i + 1) % 6], k = [key(a), key(b)].sort().join('|');
        count.set(k, (count.get(k) || 0) + 1);
      }
      for (const H of hexes) for (let i = 0; i < 6; i++) {
        const a = H[i], b = H[(i + 1) % 6];
        if (count.get([key(a), key(b)].sort().join('|')) === 1) { next.set(key(a), key(b)); at.set(key(a), a); }
      }
      const k0 = next.keys().next().value, out = [];
      for (let k = k0; out.length < next.size; k = next.get(k)) out.push(at.get(k));
      return out;
    };
    const inset = (P, g) => P.map((v, i) => {
      const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length];
      const e1 = [v[0] - a[0], v[1] - a[1]], e2 = [b[0] - v[0], b[1] - v[1]];
      const l1 = Math.hypot(...e1), l2 = Math.hypot(...e2);
      const n1 = [-e1[1] / l1, e1[0] / l1], n2 = [-e2[1] / l2, e2[0] / l2], k = g / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
      return [v[0] + (n1[0] + n2[0]) * k, v[1] + (n1[1] + n2[1]) * k];
    });
    const star = (cx, cy, r, rot) => poly(Array.from({ length: 12 }, (_, i) => {
      const a = rot + i * Math.PI / 6, rr = r * (i % 2 ? 0.42 : 1) * (i % 4 === 0 ? 1 : 0.8);
      return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    }));
    const shards = (layer, x, y, n, r0, r1, seed) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + hash(seed + i) * 0.9, s = 2.8 + hash(seed + i + 9) * 1.6, dist = lerp(r0, r1, hash(seed + i + 4)), t = 0.45 + hash(seed + i + 7) * 0.2;
        const p = el('path', { d: poly([[x - s, y - s * 0.3], [x + s * 0.9, y - s * 0.6], [x + s * 0.2, y + s * 0.8]]), fill: BIT }, layer);
        gsap.to(p, { x: Math.cos(a) * dist, y: Math.sin(a) * dist * 0.8, rotation: (hash(seed + i + 2) - 0.5) * 400, transformOrigin: '50% 50%', duration: t, ease: 'power2.out', onComplete: () => p.remove() });
        gsap.to(p, { opacity: 0, scale: 0.5, duration: t * 0.5, delay: t * 0.5, ease: 'power1.in' });
      }
    };
    const AX = [];
    for (let q = -2; q <= 2; q++) for (let r = Math.max(-2, -q - 2); r <= Math.min(2, -q + 2); r++) AX.push([q, r]);
    const A_CELLS = AX.map(([q, r], i) => {
      const x = 64 + R * SQ3 * (q + r / 2), y = 64 + R * 1.5 * r, ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
      return { i, x, y, ring, hex: pts(x, y, R) };
    });
    const A_RING = A_CELLS.filter(c => c.ring === 2), A_JUMBO = A_CELLS.filter(c => c.ring < 2);
    const A_SHEET = round(inset(outline(A_CELLS.map(c => c.hex)), 2.6), 2);
    const A_BIG = inset(outline(A_JUMBO.map(c => c.hex)), GAP), A_BIG_D = round(A_BIG, 4.2);
    const cellD = (c, dy = 0) => round(pts(c.x, c.y + dy, R - GAP * 1.155), 2.6);
    const toneA = (x, y) => colAt(((x - 26) * 0.5 + (y - 18) * 0.85) / 84);
    const A_BIG_FOOT = round(A_BIG.map(([x, y]) => [x, y + DROP + 0.8]), 4.2);
    const domeArt = (d0, gx, gy, gr, shade = 'dome') => `<path d="${d0}" fill="url(#${u}skin)"/>
      <path d="${d0}" fill="url(#${u}${shade})"/><path d="${d0}" fill="url(#${u}lit)"/>
      <path d="${d0}" fill="none" stroke="url(#${u}rim)" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="${f(gx)}" cy="${f(gy)}" rx="${f(gr)}" ry="${f(gr * 0.56)}" transform="rotate(-28 ${f(gx)} ${f(gy)})" fill="#fff" opacity="0.8"/>`;
    const pitArt = (d0, cx, cy, r, seed) => `<path d="${d0}" fill="${PIT}"/><path d="${star(cx, cy, r, hash(seed) * TAU)}" fill="${SHARD}" opacity="0.32"/>`;
    const cellArt = c => `<g class="cell" data-i="${c.i}"><g class="pit" opacity="0">${pitArt(cellD(c, DROP * 0.5), c.x, c.y + DROP * 0.5, R * 0.6, c.i)}</g>
      <g class="cap"><path d="${cellD(c, DROP)}" fill="${ok(toneA(c.x, c.y), 0.58)}"/>${domeArt(cellD(c), c.x - R * 0.3, c.y - R * 0.36, R * 0.34)}</g></g>`;
    svg.innerHTML = `<defs>${light(u)}
        ${rg(`${u}dome`, [[0, 'oklch(0.3 0.08 240)', 0], [0.58, 'oklch(0.3 0.08 240)', 0], [1, 'oklch(0.28 0.09 245)', 0.55]], 'cx="0.4" cy="0.36" r="0.72"')}
        ${rg(`${u}bigdome`, [[0, 'oklch(0.3 0.08 240)', 0], [0.42, 'oklch(0.3 0.08 240)', 0], [1, 'oklch(0.26 0.1 248)', 0.62]], 'cx="0.38" cy="0.32" r="0.74"')}
        ${rg(`${u}glow`, [[0, '#fff', 0.9], [1, '#fff', 0.25]], 'cx="0.4" cy="0.36" r="0.7"')}
        ${blur(`${u}b`, 2.6)}${lg(`${u}skin`, skinStops, 'gradientUnits="userSpaceOnUse" x1="38" y1="18" x2="90" y2="110"')}</defs>
      <ellipse cx="64" cy="112" rx="42" ry="5" fill="oklch(0.05 0.01 230)" opacity="0.6" filter="url(#${u}b)"/>
      <path d="${A_SHEET}" fill="${SEAM}"/>
      ${A_RING.filter(c => c.y < 60).map(cellArt).join('')}
      <g class="big"><g class="pit" opacity="0">${pitArt(A_BIG_D, 64, 64, R * 1.9, 3)}</g>
        <g class="cap"><path d="${A_BIG_FOOT}" fill="${ok(toneA(64, 64), 0.58)}"/>${domeArt(A_BIG_D, 64 - R * 0.95, 64 - R * 1.15, R * 0.8, 'bigdome')}<path class="glow" d="${A_BIG_D}" fill="url(#${u}glow)" opacity="0"/></g></g>
      ${A_RING.filter(c => c.y >= 60).map(cellArt).join('')}
      <g class="fx"></g>`;
    const fx = svg.querySelector('.fx');
    const cells = A_RING.map(c => { const g = svg.querySelector(`.cell[data-i="${c.i}"]`); return { ...c, g, cap: g.querySelector('.cap'), pit: g.querySelector('.pit'), up: true }; });
    const big = svg.querySelector('.big'), bigCap = big.querySelector('.cap'), bigPit = big.querySelector('.pit'), glow = big.querySelector('.glow');
    let bigUp = true, charge = null, seed = 0;
    const slot = big.nextSibling, home = () => big.parentNode.insertBefore(big, slot);
    const popCell = c => {
      if (!c.up) return;
      c.up = false;
      const o = `${f(c.x)} ${f(c.y)}`;
      shards(fx, c.x, c.y, 4, R * 0.7, R * 1.3, ++seed * 17);
      gsap.timeline({ onComplete: () => (c.up = true) })
        .to(c.cap, { scaleX: 1.12, scaleY: 0.84, svgOrigin: o, duration: 0.06, ease: 'power2.out' })
        .to(c.cap, { scale: 0.55, opacity: 0, svgOrigin: o, duration: 0.09, ease: 'power3.in' })
        .to(c.pit, { opacity: 1, duration: 0.06 }, '<')
        .to(c.pit, { opacity: 0, duration: 0.3 }, '+=1.5')
        .fromTo(c.cap, { scale: 0.4, opacity: 1 }, { scale: 1, svgOrigin: o, duration: 0.9, ease: 'elastic.out(1, 0.42)', immediateRender: false }, '<');
    };
    const burst = () => {
      charge = null; bigUp = false;
      shards(fx, 64, 64, 9, R * 1.6, R * 3, ++seed * 31);
      cells.forEach(c => {
        const a = Math.atan2(c.y - 64, c.x - 64);
        gsap.fromTo(c.g, { x: 0, y: 0 }, { keyframes: [{ x: Math.cos(a) * 3.2, y: Math.sin(a) * 3.2, duration: 0.08, ease: 'power2.out' }, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.35)' }] });
      });
      gsap.timeline({ onComplete: () => { bigUp = true; home(); } })
        .to(bigCap, { scale: 1.16, svgOrigin: '64 64', duration: 0.05 })
        .to(bigCap, { scale: 0.5, opacity: 0, svgOrigin: '64 64', duration: 0.1, ease: 'power3.in' })
        .set(glow, { opacity: 0 })
        .to(bigPit, { opacity: 1, duration: 0.06 }, '<')
        .to(bigPit, { opacity: 0, duration: 0.35 }, '+=1.7')
        .fromTo(bigCap, { scale: 0.3, opacity: 1 }, { scale: 1, svgOrigin: '64 64', duration: 1.1, ease: 'elastic.out(1, 0.4)', immediateRender: false }, '<');
    };
    const squeeze = () => {
      if (!bigUp || charge) return;
      fx.before(big);
      charge = gsap.timeline({ onComplete: burst })
        .to(bigCap, { scale: 1.09, svgOrigin: '64 64', duration: 0.9, ease: 'power1.in' })
        .to(glow, { opacity: 0.5, duration: 0.9, ease: 'power1.in' }, 0)
        .to(bigCap, { rotation: 1.6, svgOrigin: '64 64', duration: 0.05, repeat: 7, yoyo: true, ease: 'none' }, 0.5);
    };
    const release = () => {
      if (!charge) return;
      charge.kill(); charge = null;
      gsap.to(bigCap, { scale: 1, rotation: 0, svgOrigin: '64 64', duration: 0.6, ease: 'elastic.out(1, 0.4)', onComplete: () => !charge && home() });
      gsap.to(glow, { opacity: 0, duration: 0.3 });
    };
    const near = p => A_CELLS.reduce((a, b) => (Math.hypot(p[0] - a.x, p[1] - a.y) < Math.hypot(p[0] - b.x, p[1] - b.y) ? a : b));
    const at = p => {
      const c = near(p);
      if (Math.hypot(p[0] - c.x, p[1] - c.y) > R) { release(); return; }
      if (c.ring < 2) { squeeze(); return; }
      release();
      popCell(cells.find(k => k.i === c.i));
    };
    hook('pop', { enter(p) { if (p) at(p); else squeeze(); }, move(p) { if (p) at(p); }, leave: release });
  }
  return toys["pop"];
}
