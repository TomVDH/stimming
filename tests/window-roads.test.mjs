// Window seat's road map: real roads stand where they should, and stay joined.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const url = new URL('../window/van-roads.png', import.meta.url);
// The box, the km scale and the packing, as in window/src/van.ts.
const W = 2048, H = 1100, KM = [217.44, 116.76], STEP = 0.004, PHASE = 2.8;
const at = (lat, lon) => [(lon + 124.3) * 72.48, (lat - 48.85) * 111.2];

// An 8-bit grey PNG as rows of bytes.
function grey(buf) {
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20), parts = [];
  assert.deepEqual([buf[24], buf[25], buf[28]], [8, 0, 0], '8-bit grey, not interlaced');
  for (let p = 8; p < buf.length;) {
    const n = buf.readUInt32BE(p);
    if (buf.toString('latin1', p + 4, p + 8) === 'IDAT') parts.push(buf.subarray(p + 8, p + 8 + n));
    p += n + 12;
  }
  const raw = inflateSync(Buffer.concat(parts)), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (w + 1)];
    for (let x = 0; x < w; x++) {
      const a = x ? out[y * w + x - 1] : 0, b = y ? out[(y - 1) * w + x] : 0, c = x && y ? out[(y - 1) * w + x - 1] : 0;
      const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c);
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
      out[y * w + x] = raw[y * (w + 1) + 1 + x] + pred;
    }
  }
  return { w, h, out };
}
const { w, h, out } = grey(readFileSync(url));

// The shader's read in townVan: the nearest of four lines round the point.
function road([x, y]) {
  const tx = KM[0] / W, ty = KM[1] / H, i0 = Math.floor(x / tx - 0.5), j0 = Math.floor((KM[1] - y) / ty - 0.5);
  let best = { d: 0.5, cls: 0 };
  for (let k = 0; k < 4; k++) {
    const i = i0 + (k & 1), j = j0 + (k >> 1), r = [0, 1, 2, 3].map(t => out[(t * H + j) * W + i]);
    if (!r[3]) continue;
    const a = r[1] * Math.PI / 128, u = [Math.cos(a), Math.sin(a)], o = [x - (i + 0.5) * tx, y - (KM[1] - (j + 0.5) * ty)];
    const d = Math.abs((r[0] - 128) * STEP + u[0] * o[1] - u[1] * o[0]);
    if (d < best.d) best = { d, cls: r[3] & 7, u, along: (r[2] + 0.5) / 256 * PHASE + o[0] * u[0] + o[1] * u[1] };
  }
  return best;
}

test('the road map is small and holds four tiles', () => {
  assert.deepEqual([w, h], [W, H * 4]);
  assert.ok(statSync(url).size < 1.5e6);
});

// Middle points of real bridges, by their coordinates, and the least class.
for (const [name, lat, lon, cls] of [
  ['Lions Gate Bridge', 49.3153, -123.1384, 5],
  ['Ironworkers Memorial Bridge (Highway 1)', 49.2957, -123.0265, 6],
  ['Port Mann Bridge (Highway 1)', 49.2203, -122.8130, 6],
]) test(`${name} stands on the map`, () => {
  const r = road(at(lat, lon));
  assert.ok(r.d < 0.08, `${(r.d * 1000).toFixed(0)} m off`);
  assert.ok(r.cls >= cls, `class ${r.cls}`);
});

test('a car keeps its place from texel to texel on the Ironworkers Bridge', () => {
  // Step along the road by its own heading; the length must grow with the step.
  let p = at(49.2957, -123.0265), last = road(p), jumps = 0;
  for (let i = 0; i < 40; i++) {
    p = [p[0] + last.u[0] * 0.02, p[1] + last.u[1] * 0.02];
    const r = road(p), run = r.along - last.along;
    const off = Math.abs(run - 0.02 - PHASE * Math.round((run - 0.02) / PHASE));
    // The two carriageways count their lengths apart, so a few changes may jump.
    if (off > 0.03) jumps++;
    last = r;
  }
  assert.ok(jumps <= 2, `${jumps} jumps in 800 m`);
});

// The small streets: one cell of about 425 m holds a heading, two spacings and a fit.
const streetsUrl = new URL('../window/van-streets.png', import.meta.url);
const S = grey(readFileSync(streetsUrl)), SW = 512, SH = 275, GAP = 0.002;
function district(lat, lon) {
  const [x, y] = at(lat, lon), i = Math.floor(x / KM[0] * SW), j = Math.floor((1 - y / KM[1]) * SH);
  const t = [0, 1, 2, 3, 4, 5].map(k => S.out[(k * SH + j) * SW + i]);
  return { deg: t[0] / 256 * 90, gap: [t[1] * GAP, t[2] * GAP], fit: t[5] / 255 };
}
// Headings repeat every quarter turn.
const turn = (a, b) => Math.abs(((a - b + 45) % 90 + 90) % 90 - 45);

test('the street map holds six tiles', () => {
  assert.deepEqual([S.w, S.h], [SW, SH * 6]);
});

for (const [name, lat, lon, deg] of [
  ['East Vancouver runs square to north', 49.2450, -123.0800, 0],
  ['the West End turns with downtown', 49.2860, -123.1330, 45],
  ['New Westminster turns with the river', 49.2130, -122.9200, 45],
]) test(name, () => {
  const d = district(lat, lon);
  assert.ok(turn(d.deg, deg) < 12, `heading ${d.deg.toFixed(0)} degrees`);
  assert.ok(d.gap.every(g => g >= 0.06 && g <= 0.35), `spacing ${d.gap}`);
});

test('the sea has no streets', () => assert.deepEqual(district(49.30, -123.60).gap, [0, 0]));

// The lamp light: 255 is GLOW plain town streets; the second tile is the yard share.
const lightsUrl = new URL('../window/van-lights.png', import.meta.url);
const L = grey(readFileSync(lightsUrl)), LW = 1024, LH = 550, GLOW = 2.5;
function light(lat, lon) {
  const [x, y] = at(lat, lon), i = Math.floor((1 - y / KM[1]) * LH) * LW + Math.floor(x / KM[0] * LW);
  return { glow: L.out[i] / 255 * GLOW, yard: L.out[i + LW * LH] / 255 };
}

test('the light map holds two tiles, and the road, street and light maps stay small', () => {
  assert.deepEqual([L.w, L.h], [LW, LH * 2]);
  assert.ok([url, streetsUrl, lightsUrl].reduce((n, u) => n + statSync(u).size, 0) < 1.5e6);
});

test('downtown burns brighter than East Vancouver, and a loose suburb is softer', () => {
  const down = light(49.2850, -123.1190).glow, east = light(49.2450, -123.0800).glow, soft = light(49.0350, -122.8300).glow;
  assert.ok(down > 1.6 * east && east > 1.15 * soft, `${down} ${east} ${soft}`);
});

test('the container docks are yards, and houses are not', () => {
  assert.ok(light(49.2880, -123.0750).yard > 0.6 || light(49.0190, -123.1500).yard > 0.6);
  assert.ok(light(49.2450, -123.0800).yard < 0.1);
});
