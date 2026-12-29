import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
const stage = process.argv[2];
if (!stage) throw new Error('Run Builders/build.py first.');
const C = fileURLToPath(new URL('src/', import.meta.url)), W = stage + '/live/';
const e = createRequire(stage + '/package.json')('esbuild'), tag = JSON.parse(readFileSync(W + 'tag.json'));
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
      const at = [0, 1, 2].map(q => [o.p[i + 3 * q], Math.abs(o.p[i + 3 * q + 2])]), flap = Math.max(...y) > 0.118 && at.every(([x, z]) => z > 0.6 && ((x > 0.82 && x < 1.03) || (x > -1.82 && x < -1.5)));
      // The new mud flaps replace the old ones.
      if (flap) continue;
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
const wheelRows = k => { const d = JSON.parse(readFileSync(W + `wheel${k}.json`)), b = a => Buffer.from(a.buffer).toString('base64'); return Object.entries(d).map(([m, { p, n, u }]) => [m, b(Int16Array.from(p, v => Math.round(v * 1e5))), b(Int8Array.from(n, v => Math.round(v * 127))), m === 'tyre' ? b(Float32Array.from(u)) : '']); };
const geometry = rows => `import { BufferGeometry, Float32BufferAttribute } from 'three';
import { detail } from "detail-level";
const levels = ${JSON.stringify(rows)};
const D = { map: fn => levels[detail].map(fn) };
const u = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;`;
const wheelSrc = rows => {
  return `${geometry(rows)}
export function compactWheel() { return D.map(([m, p, n, q]) => { const g = new BufferGeometry(), P = Float32Array.from(new Int16Array(u(p)), v => v / 1e5), N = Float32Array.from(new Int8Array(u(n)), v => v / 127); g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('normal', new Float32BufferAttribute(N, 3)); g.setAttribute('uv', new Float32BufferAttribute(q ? new Float32Array(u(q)) : new Float32Array(P.length / 3 * 2), 2)); return [m, g]; }); }`; };
const bodies = [], wheels = [];
for (const k of [0, 1, 2]) {
  const all = Object.fromEntries(Object.entries(old).map(([m, v]) => [m, [v[0].flat(), v[1].flat(), v[2].flat()]]));
  for (const c of ['paint', 'glass', 'dark', 'frit', 'bright', '11775640']) if (existsSync(W + `new${k}.${c}.p`)) { const [p, n] = ['p', 'n'].map(q => f32(W + `new${k}.${c}.${q}`)), a = all[c] ??= [[], [], []]; for (const v of p) a[0].push(v); for (const v of n) a[1].push(v); for (let i = 0; i < p.length; i += 3) a[2].push(0, 0); }
  if (k === 2) { for (const v of floor[0]) all.dark[0].push(v); for (const v of floor[1]) all.dark[1].push(v); for (let i = 0; i < floor[0].length; i += 3) all.dark[2].push(0, 0); }
  // The lamps from Blender bring their own uv and brightness.
  const tones = {};
  // The glass knows its window: 0 stays, 1 is in a front door, 2 in a rear door.
  tones.glass = Array(all.glass[0].length / 3).fill(0);
  for (const [i, c] of [[1, 'glassF'], [2, 'glassR']]) { const [p, n] = ['p', 'n'].map(q => f32(W + `new${k}.${c}.${q}`)); for (const v of p) all.glass[0].push(v); for (const v of n) all.glass[1].push(v); for (let j = 0; j < p.length; j += 3) { all.glass[2].push(0, 0); tones.glass.push(i); } }
  for (const [m, l] of Object.entries(JSON.parse(readFileSync(W + `lamp${k}.json`)))) { const a = all[m] ??= [[], [], []]; if (m === 'dark') tones.dark = [...Array(a[0].length / 3).fill(0), ...l.t]; for (const v of l.p) a[0].push(v); for (const v of l.n) a[1].push(v); for (const v of l.u) a[2].push(v); if (m === 'tail' || m === 'prism' || m === 'glow' || m === 'face' || m === 'hide' || m === 'grip') tones[m] = l.t; }
  const b64 = a => Buffer.from(a.buffer).toString('base64'), data = Object.entries(all).map(([m, [p, n, uv]]) => [m, b64(Int16Array.from(p, v => Math.round(v * 12000))), b64(Int8Array.from(n, v => Math.round(v * 127))), /^(tail|prism|glow|face|hide|plateS|plateL)$/.test(m) ? b64(Float32Array.from(uv)) : '', tones[m] ? b64(Float32Array.from(tones[m])) : '']);
  bodies.push(data);
  wheels.push(wheelRows(k));
  if (!process.argv.includes('--studio')) await bundle(k);
}
await bundle(null);

async function bundle(k) {
  const studio = k === null;
  const src = `${geometry(studio ? bodies : [bodies[k]])}
export function compactBody() { return D.map(([m, p, n, q, w]) => { const g = new BufferGeometry(), P = Float32Array.from(new Int16Array(u(p)), v => v / 12000), N = Float32Array.from(new Int8Array(u(n)), v => v / 127), U = q ? new Float32Array(u(q)) : new Float32Array(P.length / 3 * 2); g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('normal', new Float32BufferAttribute(N, 3)); g.setAttribute('uv', new Float32BufferAttribute(U, 2)); if (w) g.setAttribute('tone', new Float32BufferAttribute(new Float32Array(u(w)), 1)); return [/^\\d+$/.test(m) ? +m : m, g]; }); }`;
  const h = readFileSync(C + 'lab.html', 'utf8'), a = h.lastIndexOf('<script type="module">'), b = h.lastIndexOf('</script>'), name = studio ? 'index' : `body${k}`;
  if (a < 0 || b < a) throw new Error('Missing viewer script');
  const texture = file => 'data:image/jpeg;base64,' + readFileSync(W + file).toString('base64');
  const modules = {
    compact: src,
    compactwheel: wheelSrc(studio ? wheels : [wheels[k]]),
    compactface: `export const FACE = '${texture('face.jpg')}';`,
    compacthide: `export const LEATHER = { bump: '${texture('hide-bump.jpg')}', wear: '${texture('hide-wear.jpg')}' };`
  };
  const result = await e.build({
    stdin: { contents: h.slice(a + 22, b), resolveDir: C, loader: 'js' },
    define: { STUDIO: String(studio) },
    nodePaths: [stage + '/node_modules'], bundle: true, format: 'esm', target: 'es2022',
    write: false, minify: true, legalComments: 'inline',
    plugins: [{ name: 'body', setup(build) {
      build.onResolve({ filter: /^detail-level$/ }, () => ({ path: 'detail-level', namespace: 'levels' }));
      build.onLoad({ filter: /.*/, namespace: 'levels' }, () => ({
        contents: 'export let detail = 0; export function setDetail(k) { detail = k; }'
      }));
      build.onResolve({ filter: /\/compact(wheel|face|hide)?\.(js|ts)$/ }, args => ({
        path: args.path.split('/').pop().split('.')[0], namespace: 'body'
      }));
      build.onLoad({ filter: /.*/, namespace: 'body' }, args => ({
        contents: modules[args.path], resolveDir: stage, loader: 'js'
      }));
    } }]
  });
  const script = result.outputFiles[0].text;
  if (/<\/script/i.test(script)) throw new Error('Unsafe inline script');
  let header = h.slice(0, a).replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
    .replace(/<title>.*?<\/title>/, `<title>Compact sedan · ${studio ? 'Studio' : 'LOD ' + k}</title>`);
  if (studio) header += `<style>${readFileSync(C + 'studio.css', 'utf8')}</style>${readFileSync(C + 'studio.html', 'utf8')}`;
  writeFileSync(`${stage}/dist/${name}.html`, header + `<script type="module">\n${script}\n` + h.slice(b));
  console.log(name, (script.length / 1e6).toFixed(2), 'MB');
}
