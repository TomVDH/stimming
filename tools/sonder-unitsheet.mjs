// Sonder floor plan sheet: real apartments per tower kind. Run: node tools/sonder-unitsheet.mjs
import { writeFileSync } from 'node:fs';
import { VAN_TOWERS, vanLayout } from '../shared/megacity/vancouver.js';
import { vanUnits, vanWalls } from '../shared/megacity/vanunits.js';

const SEED = 3, S = 22, GAP = 40, PAD = 24;
const OUT = new URL('../docs/plans/sonder-floorplans-real.svg', import.meta.url);
const HUES = { studio: 48, '1bed': 150, '1bed+den': 190, '2bed': 18, '3bed': 330, penthouse: 275 };
const LABEL = { studio: 'STUDIO', '1bed': '1-BED', '1bed+den': '1-BED + DEN', '2bed': '2-BED', '3bed': '3-BED', penthouse: 'PENTHOUSE' };
// Lower floors are dense, upper floors spacious; vanPlans blends them by height.
const DENSE = [['Low floors', 0.9], ['Middle floors', 0.5], ['Upper floors', 0.1]];
const f1 = v => +v.toFixed(2);
// Wall slots: what each solid wall run holds, by colour and a short tag.
const USE = {
  kitchen: ['#c0392b', 'K'], sofa: ['#2e86c1', 'S'], media: ['#7d3c98', 'TV'], shelf: ['#7f8c8d', 'sh'], sideboard: ['#7f8c8d', 'sb'],
  bed: ['#d35400', 'B'], 'bed-small': ['#d35400', 'b'], wardrobe: ['#8e6e53', 'W'], desk: ['#16a085', 'D'], dresser: ['#a3826a', 'dr'],
  tub: ['#1f77b4', 'T'], vanity: ['#5dade2', 'V'], toilet: ['#5dade2', 'WC'], washer: ['#566573', 'L'], rail: ['#8e6e53', 'R'],
  coats: ['#8e6e53', 'C'], bench: ['#8e6e53', 'bn'], console: ['#8e6e53', 'c'],
};

// One plan, drawn with +x to the right and +z down the page.
function drawPlan(f, ox, oy) {
  const [X0, Z0, X1, Z1] = f.plate;
  const px = x => f1(ox + (x - X0) * S), py = z => f1(oy + (z - Z0) * S);
  const box = (q, a = '') => `<rect x="${px(q[0])}" y="${py(q[1])}" width="${f1((q[2] - q[0]) * S)}" height="${f1((q[3] - q[1]) * S)}" ${a}/>`;
  let g = '';
  g += box(f.plate, 'fill="#fbfaf7"');
  for (const n of f.notches) g += box(n, 'fill="#fff" stroke="#9db7c9" stroke-dasharray="3 2" stroke-width="0.8"');
  for (const q of f.corridor) g += box(q, 'fill="#f1efe8"');
  for (const q of f.core) g += box(q, 'fill="url(#hatch)" stroke="#555" stroke-width="1"');
  f.suites.forEach(s => {
    const fill = `hsl(${HUES[s.type]} 38% 88%)`;
    // An open living room shows its kitchen counter on the back wall.
    g += s.rooms.map(r => box(r.rect, 'fill="none" stroke="#111" stroke-width="3.4" stroke-linejoin="miter"')).join('');
    g += s.rooms.map(r => box(r.rect, `fill="${fill}"`)).join('');
    g += s.rooms.map(r => box(r.rect, 'fill="none" stroke="#666" stroke-width="0.6"')).join('');
    // A wing and its room are one space: no line between them.
    s.rooms.forEach((r, i) => {
      if (!r.cont) return;
      const a = s.rooms[i - 1].rect, b = r.rect, e = 0.01;
      const x0 = Math.max(a[0], b[0]), x1 = Math.min(a[2], b[2]), z0 = Math.max(a[1], b[1]), z1 = Math.min(a[3], b[3]);
      if (x1 - x0 > e && Math.abs(z1 - z0) < e) g += `<line x1="${px(x0)}" y1="${py(z0)}" x2="${px(x1)}" y2="${py(z0)}" stroke="${fill}" stroke-width="1.4"/>`;
      if (z1 - z0 > e && Math.abs(x1 - x0) < e) g += `<line x1="${px(x0)}" y1="${py(z0)}" x2="${px(x0)}" y2="${py(z1)}" stroke="${fill}" stroke-width="1.4"/>`;
    });
    const big = s.rooms.reduce((a, r) => ((r.rect[2] - r.rect[0]) * (r.rect[3] - r.rect[1]) > (a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1]) ? r : a));
    for (const r of s.rooms) {
      if (r.cont) continue;
      const w = (r.rect[2] - r.rect[0]) * S, h = (r.rect[3] - r.rect[1]) * S, cx = px((r.rect[0] + r.rect[2]) / 2), cy = py((r.rect[1] + r.rect[3]) / 2);
      const fs = Math.min(9, Math.max(5.5, Math.min(w / (r.name.length * 0.72), h * 0.5)));
      if (r === big) {
        g += `<text x="${cx}" y="${f1(cy - 2)}" text-anchor="middle" font-size="${fs}" fill="#222">${r.name}</text>`;
        g += `<text x="${cx}" y="${f1(cy + 8)}" text-anchor="middle" font-size="6.5" font-weight="700" fill="hsl(${HUES[s.type]} 55% 28%)">${LABEL[s.type]} ${Math.round(s.area)} m²</text>`;
      } else g += `<text x="${cx}" y="${f1(cy + fs * 0.35)}" text-anchor="middle" font-size="${fs}" fill="#333">${r.name}</text>`;
    }
  });
  // Wall slots, drawn 0.2 m inside each run; doorways as gaps with a tick.
  const R = (sx, sz, ex, ez, st) => `<line x1="${px(sx)}" y1="${py(sz)}" x2="${px(ex)}" y2="${py(ez)}" ${st}/>`;
  for (const su of vanWalls(f)) for (const r of su.rooms) {
    for (const w of r.walls) {
      if (!w.use) continue;
      const [c, tag] = USE[w.use] ?? ['#999', '?'], i = 0.22, n = w.n;
      const a = [w.a[0] - n[0] * i, w.a[1] - n[1] * i], b = [w.b[0] - n[0] * i, w.b[1] - n[1] * i];
      g += R(a[0], a[1], b[0], b[1], `stroke="${c}" stroke-width="3.2" stroke-linecap="butt" opacity="0.85"`);
      const m = [(a[0] + b[0]) / 2 - n[0] * 0.32, (a[1] + b[1]) / 2 - n[1] * 0.32];
      g += `<text x="${px(m[0])}" y="${f1(+py(m[1]) + 3)}" text-anchor="middle" font-size="7.5" font-weight="700" fill="${c}">${tag} ${w.len.toFixed(1)}</text>`;
    }
    for (const d of r.doors) {
      if (d.mirror) continue;
      const [p0, p1] = d.at;
      g += R(p0[0], p0[1], p1[0], p1[1], `stroke="#fff" stroke-width="3.4"`);
      g += R(p0[0], p0[1], p1[0], p1[1], `stroke="${d.to === 'corridor' ? '#111' : d.wide ? '#bbb' : '#e67e22'}" stroke-width="1.2" stroke-dasharray="${d.wide ? '2 2' : 'none'}"`);
    }
  }
  // Glass: the plate outline with its notches cut in.
  const [nx0, nz0] = [X0, Z0], W = X1 - X0, D = Z1 - Z0;
  const cut = f.notches, n = cut.length ? cut[0][2] - cut[0][0] : 0;
  const has = (cx, cz) => cut.some(q => Math.abs(q[0] - cx) < 1e-6 && Math.abs(q[1] - cz) < 1e-6 || Math.abs(q[2] - cx) < 1e-6 && Math.abs(q[1] - cz) < 1e-6 || Math.abs(q[0] - cx) < 1e-6 && Math.abs(q[3] - cz) < 1e-6 || Math.abs(q[2] - cx) < 1e-6 && Math.abs(q[3] - cz) < 1e-6);
  const pts = [];
  const corner = (cx, cz, sx, sz, first) => {
    if (!has(cx, cz) || !n) { pts.push([cx, cz]); return; }
    const a = first === 'x' ? [cx, cz + sz * n] : [cx + sx * n, cz], c = first === 'x' ? [cx + sx * n, cz] : [cx, cz + sz * n];
    pts.push(a, [cx + sx * n, cz + sz * n], c);
  };
  corner(nx0, Z1, 1, -1, 'x'); corner(X1, Z1, -1, -1, 'z'); corner(X1, nz0, -1, 1, 'x'); corner(nx0, nz0, 1, 1, 'z');
  g += `<polygon points="${pts.map(p => `${px(p[0])},${py(p[1])}`).join(' ')}" fill="none" stroke="#2b7fd0" stroke-width="2.6"/>`;
  return { g, w: W * S, h: D * S };
}

let y = 70, maxW = 0, body = '';
for (const kind of Object.keys(VAN_TOWERS)) {
  const spec = VAN_TOWERS[kind], L = vanLayout(kind, SEED);
  const floors = [...DENSE.flatMap(([name, d]) => vanUnits(L, SEED, d).filter(f => !f.pent).map(f => ({ ...f, name }))), ...vanUnits(L, SEED).filter(f => f.pent).map(f => ({ ...f, name: 'Penthouse' }))];
  const rowH = Math.max(...L.stacks.map(s => s.d)) * S;
  body += `<text x="${PAD}" y="${y}" font-size="17" font-weight="700">${spec.label}</text>`;
  body += `<text x="${PAD + 90}" y="${y}" font-size="11" fill="#666">${L.stacks.length} stack${L.stacks.length > 1 ? 's' : ''}, ${spec.floors} floors, plate ${spec.w} x ${spec.d} m</text>`;
  let x = PAD;
  floors.forEach(f => {
    const typ = f.suites.length;
    body += `<text x="${x}" y="${y + 20}" font-size="11" fill="#444">${f.name}, stack ${f.stack + 1}: ${typ} suites</text>`;
    const p = drawPlan(f, x, y + 28);
    body += p.g;
    x += p.w + GAP;
  });
  maxW = Math.max(maxW, x);
  y += rowH + 100;
}
const H = y + 30, Wd = Math.ceil(maxW + PAD);
const sb = { x: PAD, y: H - 24 };
const bar = `<g><rect x="${sb.x}" y="${sb.y}" width="${5 * S}" height="5" fill="#111"/><rect x="${sb.x + 5 * S}" y="${sb.y}" width="${5 * S}" height="5" fill="#fff" stroke="#111"/>`
  + `<text x="${sb.x}" y="${sb.y - 3}" font-size="9">0</text><text x="${sb.x + 5 * S - 3}" y="${sb.y - 3}" font-size="9">5</text><text x="${sb.x + 10 * S - 6}" y="${sb.y - 3}" font-size="9">10 m</text></g>`;
const key = `<g font-size="10" fill="#444"><rect x="${PAD + 200}" y="${H - 28}" width="22" height="9" fill="url(#hatch)" stroke="#555"/><text x="${PAD + 228}" y="${H - 20}">core: 2 lifts, 2 stairs</text>`
  + `<rect x="${PAD + 360}" y="${H - 28}" width="22" height="9" fill="#f1efe8" stroke="#bbb"/><text x="${PAD + 388}" y="${H - 20}">corridor</text>`
  + `<line x1="${PAD + 460}" y1="${H - 23}" x2="${PAD + 482}" y2="${H - 23}" stroke="#2b7fd0" stroke-width="2.6"/><text x="${PAD + 488}" y="${H - 20}">glass</text>`
  + `<rect x="${PAD + 540}" y="${H - 28}" width="22" height="9" fill="#fff" stroke="#9db7c9" stroke-dasharray="3 2"/><text x="${PAD + 568}" y="${H - 20}">recessed balcony</text>`
  + `<text x="${PAD + 690}" y="${H - 20}">thick line: suite. orange: doorway. dashed: open passage. black: front door. front (+z) at the bottom.</text>`
  + `<text x="${PAD + 1250}" y="${H - 20}">Wall slots: K kitchen, S sofa, TV media, B bed (2.6 m), b small bed, W wardrobe, D desk, dr dresser, T tub, V vanity, WC toilet, L laundry, R rail, C coats, sh shelf; number: run length in m</text></g>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${H}" viewBox="0 0 ${Wd} ${H}" font-family="system-ui, sans-serif">`
  + `<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#d6d6d6"/><line x1="0" y1="0" x2="0" y2="6" stroke="#8c8c8c" stroke-width="1.4"/></pattern></defs>`
  + `<rect width="100%" height="100%" fill="#fff"/><text x="${PAD}" y="34" font-size="22" font-weight="700">Sonder floor plans with doorways and wall slots, low to upper floors and penthouse (seed ${SEED})</text>`
  + body + bar + key + `</svg>\n`;
writeFileSync(OUT, svg);
console.log(`wrote docs/plans/sonder-floorplans-real.svg (${Wd} x ${H})`);
