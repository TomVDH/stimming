// Menu icon: chamber. The menu boot and mountIcon() draw it into an svg.
import { context } from './kit.js';

// The tile's svg attributes, for pages that draw the icon elsewhere.
export const attrs = {"viewBox":"0 0 128 128","data-box":"8 21 112 98"};

export const markup = '';

export function draw(svg) {
  const { gsap, d, $, toys, kit } = context(svg, 'chamber');
  // Cloud chamber: squat glass drum on a black cold plate with vapour tracks (icon spike chamber-1, A).
  {
    const { f, clamp, lg, rg, blur, light, body, hook } = kit;
    const svg = $('chamber').querySelector('svg'), u = 'chm-';
    const PLATE = [[0, 'oklch(0.34 0.01 260)'], [1, 'oklch(0.12 0.01 260)']];
    const FLOOR = [[0, 'oklch(0.2 0.015 255)'], [1, 'oklch(0.1 0.01 260)']];
    const GLASS = [[0, 'oklch(0.9 0.03 220)', 0.22], [0.5, 'oklch(0.8 0.03 225)', 0.06], [1, 'oklch(0.9 0.03 220)', 0.2]];
    const TRACK = 'oklch(0.97 0.01 240)', MIST = 'oklch(0.7 0.06 245)';
    const SRC = [-0.18, 0.12], RAYS = [[-12, 0.66], [38, 0.58], [92, 0.52], [146, 0.72], [200, 0.6], [252, 0.55], [312, 0.64]];
    const MUON = [[-0.95, -0.42], [0.92, 0.5]];
    const BETA = Array.from({ length: 28 }, (_, i) => { const t = i / 27, r = 0.24 * (1 - 0.62 * t), a = -0.6 + 3.2 * Math.PI * t; return [0.5 + r * Math.cos(a) - 0.12 * (1 - t), -0.12 + r * Math.sin(a)]; });
    const CX = 64, TOPY = 50, FLY = 74, RX = 50, RY = 27;
    const ell = (cx, cy, rx, ry) => `M${f(cx - rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx - rx)} ${f(cy)}Z`;
    const T = ([x, y]) => [CX + x * RX * 0.86, FLY + y * RY * 0.86];
    const FROM = p => [(p[0] - CX) / (RX * 0.86), (p[1] - FLY) / (RY * 0.86)];
    const line = pts => 'M' + pts.map(p => T(p).map(f).join(' ')).join('L');
    const WALL = `M${CX - RX} ${TOPY}V${FLY}A${RX} ${RY} 0 0 0 ${CX + RX} ${FLY}V${TOPY}A${RX} ${RY} 0 0 1 ${CX - RX} ${TOPY}Z`;
    const PLATE_SIDE = `M${CX - RX - 6} ${FLY + 3}V${FLY + 11}A${RX + 6} ${RY + 4} 0 0 0 ${CX + RX + 6} ${FLY + 11}V${FLY + 3}Z`;
    svg.innerHTML = `<defs>${light(u)}${blur(`${u}b`, 2.6)}${blur(`${u}m`, 5)}
        <filter id="${u}glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        ${lg(`${u}plate`, PLATE)}${rg(`${u}floor`, FLOOR, 'cx="0.4" cy="0.4" r="0.7"')}${lg(`${u}glass`, GLASS, 'x1="0" y1="0" x2="1" y2="0"')}
        <clipPath id="${u}fl"><path d="${ell(CX, FLY, RX, RY)}"/></clipPath></defs>
      <ellipse cx="${CX}" cy="${FLY + 20}" rx="56" ry="10" fill="oklch(0.05 0.01 260)" opacity="0.6" filter="url(#${u}b)"/>
      <path d="${PLATE_SIDE}" fill="oklch(0.16 0.01 260)"/>${body(ell(CX, FLY + 3, RX + 6, RY + 4), u, 'plate')}
      <path d="${ell(CX, FLY, RX, RY)}" fill="url(#${u}floor)"/>
      <g clip-path="url(#${u}fl)"><ellipse cx="${CX - 26}" cy="${FLY - 4}" rx="30" ry="12" fill="${MIST}" opacity="0.32" filter="url(#${u}m)"/>
        <g fill="none" stroke="${TRACK}" stroke-linecap="round" filter="url(#${u}glow)">
          ${RAYS.map(([a, L]) => { const r = a * Math.PI / 180; return `<path class="ray" pathLength="1" stroke-width="4.4" d="${line([SRC, [SRC[0] + L * Math.cos(r), SRC[1] + L * Math.sin(r)]])}"/>`; }).join('')}
          <path class="muon" pathLength="1" stroke-width="2" d="${line(MUON)}"/><path class="beta" pathLength="1" stroke-width="1.8" d="${line(BETA)}"/><path class="hit" pathLength="1" stroke-width="2.2" d="M0 0" opacity="0"/>
        </g><circle cx="${f(T(SRC)[0])}" cy="${f(T(SRC)[1])}" r="2.6" fill="oklch(0.92 0.06 80)"/></g>
      <path d="${WALL}" fill="url(#${u}glass)"/><path d="${WALL}" fill="url(#${u}lit)" opacity="0.5"/>
      <path d="${ell(CX, TOPY, RX, RY)}" fill="oklch(0.9 0.02 220)" opacity="0.06"/>
      <path d="${ell(CX, TOPY, RX, RY)}" fill="none" stroke="oklch(0.95 0.02 220)" stroke-width="2.4" opacity="0.85"/>
      <path d="M${CX - RX} ${TOPY}V${FLY}M${CX + RX} ${TOPY}V${FLY}" stroke="url(#${u}rim)" stroke-width="2"/>
      <path d="M${CX - RX} ${FLY}A${RX} ${RY} 0 0 0 ${CX + RX} ${FLY}" fill="none" stroke="oklch(0.9 0.02 220)" stroke-width="2" opacity="0.5"/>
      <path d="M${CX - RX + 9} ${TOPY + 10}V${FLY + 6}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.32"/>
      <path d="M${CX + RX - 8} ${TOPY + 10}V${FLY + 4}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.22"/>`;
    const rays = [...svg.querySelectorAll('.ray')], restT = [...svg.querySelectorAll('.muon, .beta')], hit = svg.querySelector('.hit');
    let tl = null, aimC = [0.3, -0.2];
    const strike = () => { const a = (-30 + Math.random() * 60) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); hit.setAttribute('d', line([-1.6, 1.6].map(k => [aimC[0] + c * k, aimC[1] + s * k]))); };
    hook('chamber', {
      enter(p) {
        if (p) aimC = FROM(p).map(v => clamp(v, -0.9, 0.9));
        gsap.to(restT, { opacity: 0.12, duration: 0.5, overwrite: true });
        tl?.kill();
        tl = gsap.timeline({ repeat: -1, repeatDelay: 0.25 }).call(strike)
          .fromTo(rays, { strokeDasharray: 1, strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, duration: 0.16, ease: 'power2.out', stagger: { each: 0.05, from: 'random' } })
          .fromTo(hit, { strokeDasharray: 1, strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, duration: 0.12, ease: 'none' }, 0.12)
          .to([...rays, hit], { opacity: 0.12, duration: 1.1, ease: 'sine.in', stagger: 0.04 }, '+=0.35');
      },
      move(p) { if (p) aimC = FROM(p).map(v => clamp(v, -0.9, 0.9)); },
      leave() { tl?.kill(); tl = null; gsap.to(rays, { strokeDashoffset: 0, opacity: 1, duration: 0.4, overwrite: true }); gsap.to(restT, { opacity: 1, duration: 0.6, overwrite: true }); gsap.to(hit, { opacity: 0, duration: 0.4, overwrite: true }); },
    });
  }
  return toys["chamber"];
}
