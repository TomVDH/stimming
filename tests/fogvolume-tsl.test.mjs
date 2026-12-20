// fogvolume-tsl.ts keeps RUSH_FOG's layers, uniforms and limits (stimming-444t).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BODY, RUSH_FOG, bodyUniforms, rushUniforms } from '../shared/fogvolume.js';
import { makeRushFogTSL, rushPhase } from '../shared/fogvolume-tsl.js';

// A stand-in for TSL: it notes the branch where each value is made and read.
// TSL sets a shared value in the first branch that reads it; a later branch then reads nothing.
// So a value that two sibling branches read must be a var.
function stand() {
  const path = [], faults = [], literals = new Set(), ops = new Set();
  let ids = 0;
  const read = n => {
    if (typeof n === 'number') literals.add(n);
    if (!n?.node || n.kept || !n.made) return;
    const here = path.slice(n.made.length)[0];
    if (here === undefined) return;
    n.readers.add(here);
    if (n.readers.size > 1) faults.push(n.op);
  };
  const make = (op, args = [], kept = false) => {
    args.forEach(read);
    ops.add(op);
    const own = { node: true, op, kept, made: [...path], readers: new Set() };
    return new Proxy(function () {}, {
      get: (_, k) => k in own ? own[k] : typeof k === 'symbol' ? undefined
        : k === 'toVar' ? () => { read(p(own)); return make('var', [], true); }
        : /^[xyzwrgba]{1,4}$/.test(k) ? make('swizzle', [], kept)
        : (...a) => make(k, [p(own), ...a]),
    });
  };
  const p = own => own;
  const branch = f => { path.push(++ids); f(); path.pop(); };
  const T = new Proxy({
    Fn: f => (...a) => f(a),
    If: (c, f) => { read(c); branch(f); },
    Loop: (_, f) => branch(() => f({ i: make('i', [], true) })),
    Break: () => {},
    uniform: value => Object.assign(make('uniform', [], true), {}) && withValue(value),
  }, { get: (t, k) => t[k] ?? ((...a) => make(k, a)) });
  const withValue = value => { const u = make('uniform', [], true), box = { value }; return new Proxy(u, { get: (t, k) => k === 'value' ? box.value : t[k], set: (_, k, v) => { box[k] = v; return true; } }); };
  return { T, make, faults, literals, ops };
}
const host = s => ({ flow: { set() {} }, noise: () => s.make('noise', [], true), gust: () => s.make('gust', [], true), light: () => s.make('light', [], true) });

test('it has every uniform of RUSH_FOG, and set() fills them', () => {
  const s = stand(), R = makeRushFogTSL(s.T, host(s)), want = rushUniforms();
  for (const [, name] of RUSH_FOG.matchAll(/uniform\s+\w+\s+([^;]+);/g)) for (const k of name.split(',').map(x => x.trim())) assert.ok(k in R.U, `${k} is missing`);
  R.set({ puff: 0.5, steps: 12 });
  const now = rushUniforms({ puff: 0.5, steps: 12 });
  for (const k of Object.keys(want)) assert.equal(R.U[k].value, now[k], k);
});

test('no two layers share a value that only one of them sets', () => {
  const s = stand(), R = makeRushFogTSL(s.T, host(s));
  R.dens(s.make('p', [], true), s.make('g', [], true));
  R.march(s.make('ro', [], true), s.make('d', [], true), s.make('tEnd', [], true), s.make('j', [], true));
  assert.deepEqual(s.faults, []);
});

test('the stand-in finds such a value', () => {
  const s = stand(), k = s.T.float(1).div(2);
  s.T.If(1, () => s.T.max(k, 1));
  assert.deepEqual(s.faults, []);
  s.T.If(1, () => s.T.max(k, 1));
  assert.equal(s.faults.length, 1);
});

test('the layers use the numbers of RUSH_FOG', () => {
  const s = stand(), R = makeRushFogTSL(s.T, host(s));
  R.dens(s.make('p', [], true), s.make('g', [], true));
  const body = RUSH_FOG.slice(RUSH_FOG.search(/float rfDens\(/)), dens = body.slice(0, body.indexOf('\n}'));
  const nums = [...dens.replace(/\/\/.*/g, '').matchAll(/(?<![\w.])\d+\.\d*/g)].map(m => Number(m[0]));
  assert.ok(nums.length > 20);
  for (const n of nums) if (n !== 0 && n !== 1) assert.ok(s.literals.has(n), `${n} is not in the TSL`);
});

test('rushPhase() sends more light ahead than back', () => {
  const s = stand();
  assert.ok(rushPhase(s.T, s.make('c', [], true), 0.5));
  assert.ok(s.literals.has(0.079577));
});

test('the bodies are off by default, and set() fills them', () => {
  assert.equal(BODY.part, 0);
  assert.equal(BODY.low, 0);
  const s = stand(), R = makeRushFogTSL(s.T, host(s));
  for (const [k, v] of Object.entries(bodyUniforms())) assert.equal(R.U[k].value, v, k);
  R.set({ part: 1, body: 8, low: 4, swell: 1, swellSize: 30, lift: 2, aloft: 0.2 });
  assert.deepEqual(['uRfPart', 'uRfBody', 'uRfLow', 'uRfSwell', 'uRfSwellSize', 'uRfLift', 'uRfAloft'].map(k => R.U[k].value), [1, 8, 4, 1, 30, 2, 0.2]);
  // A toy without body values gets RUSH_FOG's fog again.
  R.set({ puff: 0.5 });
  assert.deepEqual([R.U.uRfPart.value, R.U.uRfLow.value], [0, 0]);
});

// The same arithmetic on numbers: T is plain maths here, and If runs a layer only when its test holds.
test('the height rows move the top of the fog, and rest at 0', () => {
  const num = v => Object.assign(Object.create(ops), { v }), val = x => typeof x === 'object' && 'v' in x ? x.v : x;
  const ops = {};
  for (const [k, f] of Object.entries({ add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b, div: (a, b) => a / b, negate: a => -a, greaterThan: (a, b) => a > b, or: (a, b) => a || b })) ops[k] = function (...b) { return num(f(this.v, ...b.map(val))); };
  ops.toVar = function () { return num(this.v); };
  ops.addAssign = function (b) { this.v += val(b); };
  ops.mulAssign = function (b) { this.v *= val(b); };
  const lift = f => (...a) => num(f(...a.map(val)));
  const v3 = (x, y, z) => ({ x: num(val(x)), y: num(val(y)), z: num(val(z)), toVar() { return this; }, add(b) { return v3(this.x.add(b.x ?? b), this.y.add(b.y ?? b), this.z.add(b.z ?? b)); }, mul(b) { return v3(this.x.mul(b), this.y.mul(b), this.z.mul(b)); }, div(b) { return v3(this.x.div(b.x ?? b), this.y.div(b.y ?? b), this.z.div(b.z ?? b)); } });
  const T = { Fn: f => (...a) => f(a), If: (c, f) => { if (c.v) f(); }, float: num, vec3: v3, uniform: v => num(v), exp: lift(Math.exp), max: lift(Math.max), mix: lift((a, b, t) => a + (b - a) * t), smoothstep: lift((a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }) };
  let lump = 0.5;
  const R = makeRushFogTSL(T, { flow: 0, noise: () => ({ r: num(lump), g: num(lump), b: num(lump) }), gust: () => num(0), light: () => num(0), path: p => p });
  const at = (v, y, g = 0) => { for (const [k, x] of Object.entries({ ...rushUniforms({ puff: 0.03, drift: 0 }), ...bodyUniforms(v) })) R.U[k].v = x; return R.dens(v3(0, y, 0), num(g)).v; };
  const share = (v, y, g = 0) => at(v, y, g) / at({}, y, g), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
  near(share({ low: 4 }, 8), Math.exp(-2));
  near(share({ low: 4, aloft: 0.25 }, 8), 0.25 + 0.75 * Math.exp(-2));
  near(share({ low: 4, lift: 1 }, 8, 1), Math.exp(-1));
  assert.equal(at({ swell: 2, lift: 2, aloft: 1 }, 8), at({}, 8));
  const swell = n => { lump = n; return share({ low: 4, swell: 1 }, 8); };
  assert.ok(swell(0.65) > swell(0.5) * 1.5 && swell(0.35) < swell(0.5) * 0.5);
});

test('a host with a path bends the air: every layer goes along it', () => {
  const s = stand(), asked = [];
  const R = makeRushFogTSL(s.T, { ...host(s), path: p => { asked.push(p); return s.make('path', [], true); } });
  R.dens(s.make('p', [], true), s.make('g', [], true));
  assert.equal(asked.length, 1);
});

// three 0.186.1 reads a depth texture as a vec4 in GLSL's textureLod, so the shader does not compile.
test('no depth is sampled at a level: WebGL2 cannot compile it', () => {
  const src = readFileSync(new URL('../shared/fogvolume-tsl.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /texture\(depthTex,.*, 0\)\.r/);
  assert.match(src, /textureLoad\(depthTex, /);
});
