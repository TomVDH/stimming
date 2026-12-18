// @ts-check
// Sonder: the top-down plan of our tower, one floor at a time.
// It reads the same shape that the tower is built from.
import { bayShape, STAIR } from './van-bay-shape.js';
import { bendAt } from '../shared/megacity/vancouver.js';

const S = bayShape();
const $ = id => /** @type {any} */ (document.getElementById(id));
const FILL = { LIV: '#f6d9a0', BED: '#b9d0ee', DEN: '#cfe3c0', DIN: '#f2c4b0', BAT: '#d9d9e8', ENT: '#e9e4da', HAL: '#e9e4da' };
const ALONG = [[1, 0], [0, -1], [-1, 0], [0, 1]], OUT = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const total = S.stacks.reduce((a, b) => a + b.floors, 0);
$('fl').max = String(total - 1);

// North is up: the plan's south is +z, drawn down the page.
function draw() {
  const fl = +$('fl').value, st = S.stacks.find(b => fl >= b.f0 && fl < b.f0 + b.floors), at = fl - st.f0;
  const plan = st.plans?.[at] ?? st, tall = st.faces.some(f => f.tall);
  $('flV').textContent = `${fl + 1} of ${total}${tall ? (at ? ', upper floor of a two-floor home' : ', lower floor of a two-floor home') : ''}`;
  let g = '';
  for (let k = -17; k <= 23; k++) g += `<path d="M${k} -17V17M-17 ${k}H23" stroke="#fff" stroke-opacity="${k % 5 ? 0.05 : 0.16}" stroke-width="0.02"/>`;
  for (let k = -15; k <= 20; k += 5) g += `<text class="n" x="${k}" y="-16.2">${k}</text><text class="n" x="-16.3" y="${k + 0.17}">${k}</text>`;
  g += `<path d="M${st.ring.map(r => r.p.join()).join('L')}Z" fill="#3a3f4a" stroke="#8a93a3" stroke-width="0.05"/>`;
  for (const r of plan.rooms) {
    const q = r.rect;
    g += `<rect x="${q[0]}" y="${q[1]}" width="${q[2] - q[0]}" height="${q[3] - q[1]}" fill="${FILL[r.name] ?? '#eee'}" stroke="#555" stroke-width="0.04"/>`;
    if (!r.cont && q[2] - q[0] > 1.3) g += `<text x="${(q[0] + q[2]) / 2}" y="${(q[1] + q[3]) / 2 + 0.15}">${r.suite?.name ?? ''} ${r.name}</text>`;
  }
  // The stair shaft, and the concrete walls between two homes.
  g += `<rect x="${STAIR[0]}" y="${STAIR[1]}" width="${STAIR[2] - STAIR[0]}" height="${STAIR[3] - STAIR[1]}" fill="#8a8f99" stroke="#f59e0b" stroke-width="0.08"/><text x="${(STAIR[0] + STAIR[2]) / 2}" y="${(STAIR[1] + STAIR[3]) / 2}">STAIR</text>`;
  const R = plan.rooms, near = (a, b) => Math.abs(a - b) < 0.02;
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
    const a = R[i].rect, b = R[j].rect;
    if (R[i].suite?.name === R[j].suite?.name) continue;
    for (const [x, k] of [[a[2], b[0]], [a[0], b[2]]]) if (near(x, k)) { const lo = Math.max(a[1], b[1]), hi = Math.min(a[3], b[3]); if (hi - lo > 0.1) g += `<path d="M${x} ${lo}V${hi}" stroke="#f59e0b" stroke-width="0.22"/>`; }
    for (const [z, k] of [[a[3], b[1]], [a[1], b[3]]]) if (near(z, k)) { const lo = Math.max(a[0], b[0]), hi = Math.min(a[2], b[2]); if (hi - lo > 0.1) g += `<path d="M${lo} ${z}H${hi}" stroke="#f59e0b" stroke-width="0.22"/>`; }
  }
  st.faces.forEach((f, fi) => {
    const t = ALONG[f.turn], n = OUT[f.turn], p = (u, off = 0) => { const d = bendAt(f, u) + off; return [f.a[0] + t[0] * u + n[0] * d, f.a[1] + t[1] * u + n[1] * d].map(v => v.toFixed(2)).join(); };
    const kinds = st.plans?.[f.tall ? 0 : at]?.kinds?.[fi];
    f.cols.forEach((c, i) => {
      const kind = c.kind === 'wall' ? 'wall' : kinds ?? c.kind, col = c.door ? '#22c55e' : { glass: '#3b82f6', win: '#a855f7', wall: '#fff' }[kind];
      g += `<path d="M${p(i * f.pitch + 0.05)}L${p((i + 1) * f.pitch - 0.05)}" stroke="${col}" stroke-width="0.16"/>`;
      // A punched wall: concrete with one hole a bay.
      if (f.blank) g += `<path d="M${p(0, 0.25)}L${p(f.width, 0.25)}" stroke="#f59e0b" stroke-width="0.3"/>`;
      else if (f.punched) { const h = Math.min(0.8, Math.max(0.55, f.pitch / 2 - 0.55), f.pitch / 2 - 0.2), m = (i + 0.5) * f.pitch; g += `<path d="M${p(i * f.pitch, 0.25)}L${p(m - h, 0.25)}M${p(m + h, 0.25)}L${p((i + 1) * f.pitch, 0.25)}" stroke="#f59e0b" stroke-width="0.3"/>`; }
    });
    for (const [a, b] of f.fins ?? []) g += `<path d="M${p(a, 0.25)}L${p(b, 0.25)}" stroke="#f59e0b" stroke-width="0.3"/>`;
    g += `<text class="f" x="${p(f.width / 2, 0.75).split(',')[0]}" y="${+p(f.width / 2, 0.75).split(',')[1] + 0.12}">${fi}</text>`;
  });
  for (const r of st.rails) g += `<path d="M${r.map(p => p.join()).join('L')}" fill="none" stroke="#ef4444" stroke-width="0.07"/>`;
  for (const r of st.screens) g += `<path d="M${r.map(p => p.join()).join('L')}" stroke="#ec4899" stroke-width="0.12"/>`;
  $('s').innerHTML = g;
}
$('fl').addEventListener('input', draw);
draw();
