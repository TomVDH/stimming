import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
const stage = process.argv[2];
if (!stage) throw new Error('Run Builders/build.py first.');
const C = fileURLToPath(new URL('src/', import.meta.url)), W = stage + '/live/';
const tag = JSON.parse(readFileSync(W + 'tag.json'));
mkdirSync(stage + '/dist', { recursive: true });
const gone = Object.fromEntries(Object.entries(JSON.parse(readFileSync(W + 'gone.json'))).map(([m, l]) => [m, new Set(l)])); const f32 = f => { const b = readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const R0 = JSON.parse(readFileSync(W + 'arcs.json')).arcs.screen, nearRing = q => R0.some(r => Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - Math.abs(q[2])) < 0.06), old = {}, T0 = JSON.parse(readFileSync(W + 'arcs.json')).arcs.tail, nearTail = (...c) => c.every(q => T0.some(r => Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - Math.abs(q[2])) < 0.03)); const put = (m, p, n, u) => { (old[m] ??= [[], [], []])[0].push(p); old[m][1].push(n); old[m][2].push(u); };
const floor = [[], []];
for (const [m, o] of Object.entries(tag)) {
  if (m === 'seam' || m === 's:glass' || ['tail', 'prism', 's:ruby', 's:frost', 's:clear', '6162964', '9277836', '12064298', '15330020'].includes(m)) continue; const c = m === 'seamfoot' ? 'dark' : m.replace('s:', ''), P = [], N = [], U = [];
  for (let i = 0; i < o.p.length; i += 9) { const y = [1, 4, 7].map(k => o.p[i + k]), x = [0, 3, 6].map(k => o.p[i + k]), z = [2, 5, 8].map(k => Math.abs(o.p[i + k])), mx = (x[0] + x[1] + x[2]) / 3, my = (y[0] + y[1] + y[2]) / 3;
    // New panels cover the painted skin, the door pillars and the border of the windscreen.
    if (m === 's:paint' || m === 's:2040099' || m === 's:frit') continue;
    // A new part replaces the old front plate.
    if (m === 'plate') continue;
    // New parts replace the old muffler and tail pipe.
    if (m === '4867650' || m === '6643802' || m === 'steel' || (m === 'dark' && mx < -2.17 && my < 0.28 && Math.min(...z) > 0.36 && Math.max(...z) < 0.42)) continue;
    // New parts replace the old wheel wells and the flat floor. The lightest level keeps the floor.
    if (m === 'dark' && Math.max(...y) < 0.67 && Math.max(...z) < 0.845 && !(mx > 1.93 && my > 0.28 && my < 0.44)) {
      if (Math.max(...y) < 0.36) { floor[0].push(...o.p.slice(i, i + 9)); floor[1].push(...o.n.slice(i, i + 9)); }
      continue;
    }
    // New parts replace the old door handles.
    if ((m === 'paint' || m === 'dark') && my > 0.73 && my < 0.84 && Math.min(...z) > 0.82 && ((mx > -0.2 && mx < 0) || (mx > -1.16 && mx < -0.97))) continue;
    // The old line of the fuel door.
    if (m === 'dark' && mx < -1.39 && mx > -1.6 && my > 0.72 && my < 0.9 && Math.min(...z) > 0.78) continue;
    // The old plate recess.
    if (mx < -2.12 && my > 0.645 && my < 0.885 && Math.max(...z) < 0.315 && ['paint', 's:dark', 'dark', 'seam', 'seamfoot'].includes(m)) continue;
    if (m === 'dark' && my > 0.95 && mx > -0.45 && mx < -0.12 && Math.min(...z) > 0.5) continue;
    if (m === 's:dark' && (Math.max(...y) < 0.28 || Math.min(...y) > 0.88)) continue;
    if (gone[m]?.has(i / 9)) continue;
    // The old strip beside the hood. It cuts through the new fender.
    if (m === 'seamfoot' && mx > 0.84 && mx < 1.85 && Math.min(...z) > 0.66 && Math.max(...z) < 0.72) continue;
    // The old wipers and washer jets.
    if (m === 'dark' && ((mx > 0.76 && mx < 0.985 && my > 0.895 && Math.min(...z) < 0.7) || (mx > 1.07 && mx < 1.11 && my > 0.9 && Math.min(...z) > 0.23 && Math.min(...z) < 0.28))) continue;
    // The old grille with its badge.
    if (['bright', 'dark', 'tyre', '6711659', '3486255'].includes(m) && mx > 2 && my > 0.55 && my < 0.675 && Math.min(...z) < 0.345) continue;
    // The old side mirrors.
    if ((m === 'paint' || m === 'dark' || m === 'chrome') && mx > 0.44 && mx < 0.6 && my > 0.905 && my < 1.06 && Math.min(...z) > 0.715) continue;
    // The old edge round the tail lamp.
    if ((m === 's:dark' || m === 'seamfoot' || m === 'dark') && mx < -1.9 && nearTail(o.p.slice(i, i + 3), o.p.slice(i + 3, i + 6), o.p.slice(i + 6, i + 9))) continue;
    // The old edge round the headlamp.
    if ((m === 's:dark' || m === 'seamfoot') && mx > 1.66 && my > 0.565 && my < 0.765 && Math.min(...z) > 0.325) continue;
    // The windscreen's old border, rubber and lip.
    const face = (o.n[i] + o.n[i + 3] + o.n[i + 6]) / 3, high = (o.n[i + 1] + o.n[i + 4] + o.n[i + 7]) / 3;
    if ((m === 's:dark' || m === 's:frit') && mx > 0.02 && my > 0.87 && (face > 0.3 && high > 0.3)) continue;
    if (m === 'dark' && my > 0.96 && mx > 0.1 && [0, 3, 6].every(k => nearRing(o.p.slice(i + k, i + k + 3)))) continue;
    P.push(...o.p.slice(i, i + 9)); N.push(...o.n.slice(i, i + 9)); U.push(...(o.u ? o.u.slice(i / 3 * 2, i / 3 * 2 + 6) : [0, 0, 0, 0, 0, 0])); }
  if (P.length) put(c, P, N, U); }
writeFileSync(process.argv[3], JSON.stringify({old: Object.fromEntries(Object.entries(old).map(([m,v])=>[m,[v[0].flat(),v[1].flat(),v[2].flat()]])), floor}));
