/* ---------- bar ---------- */
/* ---------- shell drawings ---------- */
// A small drawing per shell for the stepper and the grid: dots and strokes on a dark disc.
import * as THREE from 'three';
import { reduced } from '../../../shared/stim.js';
import { applyPlace, buildPlace, places } from '../world/places.ts';
import { crowdSpot } from '../world/festival.ts';
import { cityDim, SCENES } from '../util.ts';
import { game } from '../state.ts';
import { CROWD_N, crowdGeo, flashAt, opts, save, scene, veil } from '../main.ts';
import { draw, wake } from '../loop.ts';
export const IC = { G: 'oklch(0.86 0.15 82)', R: 'oklch(0.68 0.22 25)', P: 'oklch(0.76 0.17 350)', A: 'oklch(0.84 0.12 200)', N: 'oklch(0.82 0.18 145)',
  B: 'oklch(0.68 0.15 255)', U: 'oklch(0.66 0.19 310)', W: 'oklch(0.97 0.02 90)', O: 'oklch(0.78 0.16 55)' };
export const f1 = (n: number) => +n.toFixed(1);
export const dt = (x: number, y: number, r: number, c: string) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${c}"/>`;
export const ln = (x1: number, y1: number, x2: number, y2: number, c: string, w = 1.2) => `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
export const ringD = (n: number, r: number, c: string, d = 1.3, cx = 0, cy = 0, sy = 1, rot = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, x = r * Math.cos(a), y = r * Math.sin(a) * sy;
  return dt(cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot), d, c);
}).join('');
export const rays = (n: number, r0: number, r1: number, c: string, w = 1.2, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return ln(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a), cx + r1 * Math.cos(a), cy + r1 * Math.sin(a), c, w); }).join('');
export const burstI = (cx: number, cy: number, r: number, c: string) => rays(8, r * 0.3, r, c, 1, cx, cy) + dt(cx, cy, 1.2, IC.W);
export const DRAW: Record<string, () => string> = {
  mix: () => burstI(-6, -5, 7, IC.R) + burstI(6, -3, 6, IC.N) + burstI(0, 7, 6, IC.G),
  peony: () => ringD(14, 11, IC.R, 1.5) + ringD(8, 6, IC.R, 1.1),
  chrysanthemum: () => rays(14, 3, 13, IC.A, 1),
  willow: () => [-1, 1].flatMap(sd => [3, 7, 11].map(k => `<path d="M0 -2Q${sd * k} -14 ${sd * (k + 2)} 12" fill="none" stroke="${IC.G}" stroke-width="1.1" stroke-linecap="round"/>`)).join(''),
  palm: () => [-2, -1, 0, 1, 2].map(k => `<path d="M0 0Q${k * 5} -14 ${k * 6.5} -4" fill="none" stroke="${IC.G}" stroke-width="2" stroke-linecap="round"/>`).join('') + ln(0, 0, 0, 14, IC.O, 1.4),
  kamuro: () => [[5, 7], [8.5, 11], [12, 15]].map(([r, n]) => Array.from({ length: n }, (_, i) => { const a = Math.PI * (1.08 + 0.84 * (i / (n - 1))); return dt(r * Math.cos(a), r * Math.sin(a) + 3, 0.95, IC.G); }).join('')).join('') + [-9, -4, 4, 9].map(x => `<path d="M${x} 2q${x > 0 ? 1.5 : -1.5} 5 ${x > 0 ? 1 : -1} 10" fill="none" stroke="${IC.G}" stroke-width="0.9" stroke-dasharray="0.1 2" stroke-linecap="round"/>`).join(''),
  crossette: () => [0, 1, 2, 3].map(k => { const a = k * Math.PI / 2 + Math.PI / 4, x = 7 * Math.cos(a), y = 7 * Math.sin(a); return ln(0, 0, x, y, IC.G) + ln(x - 3, y, x + 3, y, IC.N) + ln(x, y - 3, x, y + 3, IC.N); }).join(''),
  ring: () => ringD(18, 11, IC.A, 1.4),
  saturn: () => ringD(10, 4.5, IC.O, 1.3) + ringD(20, 13, IC.U, 1.1, 0, 0, 0.32, -0.35),
  pistil: () => ringD(7, 4, IC.W, 1.4) + ringD(16, 11, IC.N, 1.4),
  strobe: () => [[-7, -6], [6, -8], [9, 3], [-2, 8], [-9, 4], [2, -1]].map(([x, y]) => ln(x - 2.5, y, x + 2.5, y, IC.W, 0.9) + ln(x, y - 2.5, x, y + 2.5, IC.W, 0.9) + dt(x, y, 1.3, IC.W)).join(''),
  crackle: () => ringD(10, 10, IC.G, 1.3) + [[-5, -4], [5, 3], [-3, 6], [6, -6], [0, 0]].map(([x, y]) => ln(x - 1.6, y - 1.6, x + 1.6, y + 1.6, IC.W, 0.8) + ln(x - 1.6, y + 1.6, x + 1.6, y - 1.6, IC.W, 0.8)).join(''),
  fish: () => [0, 1, 2, 3, 4, 5].map(k => { const a = k * Math.PI / 3; const x = 11 * Math.cos(a), y = 11 * Math.sin(a), nx = -Math.sin(a) * 2, ny = Math.cos(a) * 2; return `<path d="M${f1(x * 0.3)} ${f1(y * 0.3)}Q${f1(x * 0.5 + nx)} ${f1(y * 0.5 + ny)} ${f1(x * 0.65)} ${f1(y * 0.65)}T${f1(x)} ${f1(y)}" fill="none" stroke="${IC.A}" stroke-width="1.2" stroke-linecap="round"/>`; }).join(''),
  heart: () => Array.from({ length: 22 }, (_, i) => { const t = (i / 22) * Math.PI * 2; return dt(11 * Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.72 - 1, 1.3, IC.P); }).join(''),
  galaxy: () => Array.from({ length: 36 }, (_, i) => { const arm = i % 3, r = (Math.floor(i / 3) + 1) * 1.1, a = arm * 2.094 + r * 0.28; return dt(r * Math.cos(a), r * Math.sin(a) * 0.8, r < 4 ? 1.2 : 0.95, r < 4 ? IC.W : IC.A); }).join(''),
  cascade: () => ringD(8, 4, IC.R, 1.1) + ringD(13, 8, IC.N, 1.1) + ringD(18, 12, IC.B, 1.1),
  barrage: () => [-10, -5, 0, 5, 10].map((x, i) => ln(x * 0.3, 14, x, -2 - (i % 2) * 4, 'oklch(0.7 0.06 80)', 0.7) + burstI(x, -2 - (i % 2) * 4, 3.4, [IC.R, IC.G, IC.A, IC.P, IC.N][i])).join(''),
  supernova: () => rays(16, 2, 14, IC.W, 1.1) + ringD(8, 14, IC.P, 1.3) + ringD(8, 9, IC.A, 1.1) + dt(0, 0, 2.6, IC.W),
  smiley: () => ringD(18, 12, IC.G, 1.2) + dt(-4, -3, 1.6, IC.A) + dt(4, -3, 1.6, IC.A) + Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (0.15 + 0.7 * i / 6); return dt(7 * Math.cos(a), 1 + 6 * Math.sin(a) - 1, 1.1, IC.P); }).join(''),
  rainbow: () => [IC.R, IC.O, IC.G, IC.N, IC.B, IC.U].map((c, k) => `<path d="M${-13 + k * 1.6} 6A${13 - k * 1.6} ${13 - k * 1.6} 0 0 1 ${13 - k * 1.6} 6" fill="none" stroke="${c}" stroke-width="1.4"/>`).join(''),
  butterfly: () => [-1, 1].map(sd => `<ellipse cx="${sd * 6}" cy="-3.5" rx="6" ry="5" transform="rotate(${sd * 25} ${sd * 6} -3.5)" fill="none" stroke="${IC.P}" stroke-width="1.4" stroke-dasharray="0.1 2.4" stroke-linecap="round"/><ellipse cx="${sd * 4.5}" cy="6" rx="3.6" ry="3.2" fill="none" stroke="${IC.U}" stroke-width="1.4" stroke-dasharray="0.1 2.3" stroke-linecap="round"/>` + ln(sd * 0.8, -9, sd * 3.5, -13, IC.G, 0.9)).join('') + ln(0, -8, 0, 9, IC.G, 1.3),
  star: () => { const V = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 5.2 : 13; return [r * Math.cos(a), r * Math.sin(a)]; }); return `<path d="M${V.map(p => p.map(f1).join(' ')).join('L')}Z" fill="none" stroke="${IC.W}" stroke-width="1.5" stroke-dasharray="0.1 2.4" stroke-linecap="round" stroke-linejoin="round"/>` + dt(0, 0, 1.6, IC.W); },
  cube: () => { const a = [[-7, -4], [5, -8], [10, -1], [-2, 3]], b = a.map(([x, y]) => [x, y + 11]); const e = (p: number[], q: number[]) => ln(p[0], p[1], q[0], q[1], IC.W, 1.1); return [0, 1, 2, 3].map(i => e(a[i], a[(i + 1) % 4]) + e(b[i], b[(i + 1) % 4]) + e(a[i], b[i])).join(''); },
  jelly: () => `<path d="M-11 0A11 10 0 0 1 11 0" fill="none" stroke="${IC.A}" stroke-width="1.5" stroke-dasharray="0.1 2.3" stroke-linecap="round"/>` + [-8, -4, 0, 4, 8].map(x => `<path d="M${x} 1q2 3 0 6t0 6" fill="none" stroke="${IC.P}" stroke-width="1.1" stroke-linecap="round"/>`).join(''),
  swarm: () => [[-8, -6], [6, -8], [10, 2], [-3, 9], [-10, 5], [2, -1], [7, 9], [-5, 0]].map(([x, y], i) => dt(x, y, 1.4, IC.G) + `<path d="M${x} ${y}q${i % 2 ? 2 : -2} 2 0 4" fill="none" stroke="${IC.O}" stroke-width="0.8"/>`).join(''),
};
// The disc behind each drawing is the night sky.
export const shellIcon = (id: string) => `<svg viewBox="-17 -17 34 34" aria-hidden="true"><circle r="16.5" fill="oklch(0.14 0.03 275)" stroke="oklch(1 0 0 / 0.08)"/>${(DRAW[id] || DRAW.mix)()}</svg>`;

/* ---------- end shell drawings ---------- */

/* ---------- bar ---------- */
export const setShell = (id: string) => { opts.shell = id; save('shell', id); };
export function swapPlace(v: string) {
  places[game.place].group.visible = false;
  game.place = v;
  if (!places[v]) { places[v] = buildPlace(v); scene.add(places[v].group); }
  places[v].group.visible = true;
  applyPlace(v);
  // The crowd stands on the new shore.
  const P = crowdGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < CROWD_N; i++) { const q = crowdSpot(v); P.setXYZ(i, q.x, q.y, q.z); }
  P.needsUpdate = true;
  flashAt.array.fill(-1e4); flashAt.needsUpdate = true;
  cityDim.value = 0;
  wake(); draw();
}
export function switchPlace(v: string) {
  if (game.place === 'island' || v === 'island' || !SCENES.includes(v)) return;
  if (game.switching) { game.switchNext = v; return; }
  if (v === game.place) return;
  save('scene', v);
  // A reload then matches the saved choice, not the old link.
  const u = new URL(location.href);
  if (u.searchParams.has('scene')) { u.searchParams.delete('scene'); history.replaceState(null, '', u.href); }
  if (reduced()) { swapPlace(v); return; }
  game.switching = true;
  veil.style.opacity = '1'; wake();
  setTimeout(() => {
    swapPlace(v);
    requestAnimationFrame(() => {
      veil.style.opacity = '0';
      game.switching = false;
      const next = game.switchNext;
      game.switchNext = '';
      if (next && next !== game.place) switchPlace(next);
    });
  }, 470);
}
