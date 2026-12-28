// Step 6: writes the near model for the shared vehicles, one module per level.
// Usage: node step6_module.mjs [level ...] [--box <folder>] [--out <folder>]
// The box holds what step 4 wrote, with tag.json, gone.json, arcs.json and the pictures.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const flag = (name, or) => { const i = args.indexOf(name); return i < 0 ? or : resolve(args.splice(i, 2)[1]); };
const BOX = flag('--box', HERE), OUT = flag('--out', resolve(HERE, '../../../shared/vehicles/compactnear'));
// The toys draw level 1. The finest level is for a viewer page.
const LEVELS = args.length ? args.map(Number) : [1];
// The pictures of the dials and the leather read on the two finer levels only.
const PICTURES = [0, 1];

/** A JSON file of the box, packed or not. */
const json = name => JSON.parse(existsSync(join(BOX, name)) ? readFileSync(join(BOX, name)) : gunzipSync(readFileSync(join(BOX, name + '.gz'))));
const f32 = f => { const b = readFileSync(join(BOX, f)); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const picture = name => existsSync(join(BOX, name)) ? `data:image/jpeg;base64,${readFileSync(join(BOX, name)).toString('base64')}` : '';

// The parts of the first model that have no new version yet. Each test below takes out a part that Blender now makes.
const tag = json('tag.json'), gone = Object.fromEntries(Object.entries(json('gone.json')).map(([m, l]) => [m, new Set(l)])), arcs = json('arcs.json').arcs;
const near = (ring, reach) => q => ring.some(r => Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - Math.abs(q[2])) < reach);
const nearRing = near(arcs.screen, 0.06), nearTail = near(arcs.tail, 0.03);
const old = {};
for (const [m, o] of Object.entries(tag)) {
  if (['seam', 's:glass', 'tail', 'prism', 's:ruby', 's:frost', 's:clear', '6162964', '9277836', '12064298', '15330020', 's:paint', 's:2040099', 's:frit'].includes(m)) continue;
  const c = m === 'seamfoot' ? 'dark' : m.replace('s:', ''), P = [], N = [], U = [];
  for (let i = 0; i < o.p.length; i += 9) {
    const y = [1, 4, 7].map(k => o.p[i + k]), x = [0, 3, 6].map(k => o.p[i + k]), z = [2, 5, 8].map(k => Math.abs(o.p[i + k])), mx = (x[0] + x[1] + x[2]) / 3, my = (y[0] + y[1] + y[2]) / 3, in0 = Math.min(...z);
    const corners = [0, 3, 6].map(k => o.p.slice(i + k, i + k + 3));
    // The old front plate, the muffler and the tail pipe.
    if (['plate', '4867650', '6643802', 'steel'].includes(m) || (m === 'dark' && mx < -2.17 && my < 0.28 && in0 > 0.36 && Math.max(...z) < 0.42)) continue;
    // The old wheel wells and the flat floor.
    if (m === 'dark' && Math.max(...y) < 0.67 && Math.max(...z) < 0.845 && !(mx > 1.93 && my > 0.28 && my < 0.44)) continue;
    // The old door handles.
    if ((m === 'paint' || m === 'dark') && my > 0.73 && my < 0.84 && in0 > 0.82 && ((mx > -0.2 && mx < 0) || (mx > -1.16 && mx < -0.97))) continue;
    // The old line of the fuel door.
    if (m === 'dark' && mx < -1.39 && mx > -1.6 && my > 0.72 && my < 0.9 && in0 > 0.78) continue;
    // The old plate recess.
    if (mx < -2.12 && my > 0.645 && my < 0.885 && Math.max(...z) < 0.315 && ['paint', 's:dark', 'dark', 'seamfoot'].includes(m)) continue;
    // The old trim at the rear door's glass.
    if (m === 'dark' && my > 0.95 && mx > -0.45 && mx < -0.12 && in0 > 0.5) continue;
    // The old sill and the old roof edge.
    if (m === 's:dark' && (Math.max(...y) < 0.28 || Math.min(...y) > 0.88)) continue;
    // Single triangles, by their number.
    if (gone[m]?.has(i / 9)) continue;
    // The old strip beside the hood. It cuts through the new fender.
    if (m === 'seamfoot' && mx > 0.84 && mx < 1.85 && in0 > 0.66 && Math.max(...z) < 0.72) continue;
    // The old wipers and washer jets.
    if (m === 'dark' && ((mx > 0.76 && mx < 0.985 && my > 0.895 && in0 < 0.7) || (mx > 1.07 && mx < 1.11 && my > 0.9 && in0 > 0.23 && in0 < 0.28))) continue;
    // The old grille with its badge.
    if (['bright', 'dark', 'tyre', '6711659', '3486255'].includes(m) && mx > 2 && my > 0.55 && my < 0.675 && in0 < 0.345) continue;
    // The old side mirrors.
    if ((m === 'paint' || m === 'dark' || m === 'chrome') && mx > 0.44 && mx < 0.6 && my > 0.905 && my < 1.06 && in0 > 0.715) continue;
    // The old edge round the tail lamp.
    if ((m === 's:dark' || m === 'seamfoot' || m === 'dark') && mx < -1.9 && corners.every(nearTail)) continue;
    // The old edge round the headlamp.
    if ((m === 's:dark' || m === 'seamfoot') && mx > 1.66 && my > 0.565 && my < 0.765 && in0 > 0.325) continue;
    // The windscreen's old border, rubber and lip.
    const face = (o.n[i] + o.n[i + 3] + o.n[i + 6]) / 3, high = (o.n[i + 1] + o.n[i + 4] + o.n[i + 7]) / 3;
    if (m === 's:dark' && mx > 0.02 && my > 0.87 && face > 0.3 && high > 0.3) continue;
    if (m === 'dark' && my > 0.96 && mx > 0.1 && corners.every(nearRing)) continue;
    P.push(...o.p.slice(i, i + 9)); N.push(...o.n.slice(i, i + 9)); U.push(...(o.u ? o.u.slice(i / 3 * 2, i / 3 * 2 + 6) : [0, 0, 0, 0, 0, 0]));
  }
  if (P.length) { const a = old[c] ??= [[], [], []]; a[0].push(P); a[1].push(N); a[2].push(U); }
}

const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
/** One part as a row: coat, places, ways, uv, tone, corners. Corners that are alike become one point. */
function row(coat, p, n, uv, tone, scale) {
  const seen = new Map(), P = [], N = [], U = [], T = [], index = [];
  for (let i = 0; i < p.length / 3; i++) {
    const q = [0, 1, 2].map(k => Math.round(p[3 * i + k] * scale)), w = [0, 1, 2].map(k => Math.round(n[3 * i + k] * 127));
    const key = `${q} ${w} ${uv ? `${uv[2 * i]} ${uv[2 * i + 1]}` : ''} ${tone ? tone[i] : ''}`;
    let at = seen.get(key);
    if (at === undefined) { at = seen.size; seen.set(key, at); P.push(...q); N.push(...w); if (uv) U.push(uv[2 * i], uv[2 * i + 1]); if (tone) T.push(tone[i]); }
    index.push(at);
  }
  if (P.some(v => Math.abs(v) > 32767)) throw new RangeError(`${coat}: a place is out of reach`);
  // Each corner must come back where it was.
  for (let i = 0; i < index.length; i++) for (let k = 0; k < 3; k++) if (Math.abs(P[3 * index[i] + k] / scale - p[3 * i + k]) > 0.51 / scale) throw new RangeError(`${coat}: corner ${i} moves`);
  return [coat, b64(Int16Array.from(P)), b64(Int8Array.from(N)), uv ? b64(Float32Array.from(U)) : '', tone ? b64(Float32Array.from(T)) : '', b64(seen.size > 65535 ? Uint32Array.from(index) : Uint16Array.from(index))];
}

mkdirSync(OUT, { recursive: true });
for (const k of LEVELS) {
  const all = Object.fromEntries(Object.entries(old).map(([m, v]) => [m, [v[0].flat(), v[1].flat(), v[2].flat()]])), tones = {};
  const add = (c, p, n, uv) => { const a = all[c] ??= [[], [], []]; for (const v of p) a[0].push(v); for (const v of n) a[1].push(v); if (uv) for (const v of uv) a[2].push(v); else for (let i = 0; i < p.length; i += 3) a[2].push(0, 0); };
  for (const c of ['paint', 'glass', 'dark', 'frit', 'bright', '11775640']) if (existsSync(join(BOX, `new${k}.${c}.p`))) add(c, f32(`new${k}.${c}.p`), f32(`new${k}.${c}.n`));
  // The glass knows its window: 0 stays, 1 is in a front door, 2 in a rear door.
  tones.glass = Array(all.glass[0].length / 3).fill(0);
  for (const [i, c] of [[1, 'glassF'], [2, 'glassR']]) { const p = f32(`new${k}.${c}.p`); add('glass', p, f32(`new${k}.${c}.n`)); for (let j = 0; j < p.length; j += 3) tones.glass.push(i); }
  // The lamps and the cabin bring their own uv and shade.
  for (const [m, l] of Object.entries(json(`lamp${k}.json`))) {
    if (m === 'dark') tones.dark = [...Array((all.dark?.[0].length ?? 0) / 3).fill(0), ...l.t];
    add(m, l.p, l.n, l.u);
    if (['tail', 'prism', 'glow', 'face', 'hide'].includes(m)) tones[m] = l.t;
  }
  const body = Object.entries(all).map(([m, [p, n, uv]]) => row(m, p, n, /^(tail|prism|glow|face|hide|plateS|plateL)$/.test(m) ? uv : null, tones[m] ?? null, 12000));
  const wheel = Object.entries(json(`wheel${k}.json`)).map(([m, { p, n, u }]) => row(m, p, n, m === 'tyre' ? u : null, null, 1e5));
  const pictures = PICTURES.includes(k), bump = pictures ? picture('hide-bump.jpg') : '', wear = pictures ? picture('hide-wear.jpg') : '';
  const data = { level: k, body, wheel, face: pictures ? picture('face.jpg') : '', leather: bump && wear ? { bump, wear } : null };
  const text = `// @ts-nocheck\n// The near model of the compact sedan, level ${k}. tools/compact-sedan/build/step6_module.mjs writes this file. Never edit it by hand.\nexport const NEAR = ${JSON.stringify(data)};\n`;
  writeFileSync(join(OUT, `level${k}.js`), text);
  const count = rows => rows.reduce((q, r) => q + Buffer.from(r[5], 'base64').length / (Buffer.from(r[1], 'base64').length / 6 > 65535 ? 4 : 2) / 3, 0);
  console.log(`level ${k}: body ${count(body)} triangles, one wheel ${count(wheel)}, ${(text.length / 1e6).toFixed(2)} MB`);
}
