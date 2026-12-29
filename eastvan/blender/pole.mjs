// Takes the pole out of the East Van Alley toy as plain parts for build.py.
// Run: node eastvan/blender/pole.mjs <out.json>. The toy's file is read, never changed.
// Part: kind (1 round, 2 box, 0 wire), ends a and b, radii r0 and r1, half height hh, material.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../../wires/main.js', import.meta.url), 'utf8');
const from = src.indexOf('/* ---------- the lane ---------- */'), to = src.indexOf('/* ---------- GLSL ---------- */');
if (from < 0 || to < from) throw new Error('The toy no longer has its lane section');
const box = { out: null, Math, Object, Array, Float32Array };
vm.runInNewContext(`const D2R = Math.PI / 180, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
${src.slice(from, to)}
buildLane();
out = { parts: parts.map(p => ({ group: p.group, d: p.d })), POLE_X, POLE_Z, LINES, TOP, HOOK_Y, wires: POLE_Z.length };`, box);
const { parts, POLE_X, POLE_Z, LINES, TOP, HOOK_Y, wires } = box.out;
const NAMES = ['wood', 'timber', 'steel', 'paint', 'porcelain', 'rubber', 'alu', 'copper', 'pvc', 'poly', 'canvas', 'sole'], near = POLE_Z.indexOf(3.5);
// The three poles: near with its bank of cans, the next with one can, and a plain one.
const poles = [near, near + 1, near + 2].map(g => parts.filter(p => p.group === g && p.group !== wires && p.d[11] < 3 && NAMES[p.d[12]]).map(({ d }) => {
  const at = i => [d[i] - POLE_X, d[i + 2] - POLE_Z[g], d[i + 1]].map(v => +v.toFixed(4));
  return { kind: d[11], a: at(0), b: at(4), r0: d[3], r1: d[7], hh: d[14], mat: NAMES[d[12]] };
}));
const lines = LINES.map(l => ({ at: [l.at[0], l.at[2], l.at[1]], sag: l.sag, r: l.r, mat: NAMES[l.mat] }));
writeFileSync(process.argv[2], JSON.stringify({ poles, lines, top: TOP, hook: HOOK_Y }));
console.log(poles.map(p => `${p.length} parts`).join(', '), `${lines.length} lines`);
const count = {}; for (const p of poles[0]) count[`${p.kind} ${p.mat}`] = (count[`${p.kind} ${p.mat}`] ?? 0) + 1;
console.log(count);
