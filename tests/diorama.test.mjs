import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { boxesIn, makeField, thicken } from '../shared/diorama/field.ts';

const CELL = 0.5, LO = [-20, -10, -20], SIZE = [40, 24, 40];
const BLOCKS = [{ lo: [-15, -1, -15], hi: [15, 0, 15], tone: 2 }, { lo: [2, 0, 2], hi: [3, 6, 3], tone: 5 }];
const sd = ({ lo, hi }, p) => {
  const d = p.map((v, i) => Math.max(lo[i] - v, v - hi[i])), most = Math.max(...d);
  return most <= 0 ? most : Math.hypot(...d.map(v => Math.max(v, 0)));
};

test('the field is exact near a box, and never too long farther out', () => {
  const F = makeField(BLOCKS, LO, SIZE, CELL), [nx, ny, nz] = F.n;
  for (let k = 0; k < nz; k += 3) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i += 3) {
    const p = [i, j, k].map((v, a) => F.lo[a] + (v + 0.5) * CELL), want = Math.min(...BLOCKS.map(b => sd(b, p))), got = F.dist[i + nx * (j + ny * k)];
    if (want < CELL * 3) assert.ok(Math.abs(got - want) < 1e-5, `${p}: ${got} for ${want}`);
    assert.ok(got <= want + 1e-5, `${p}: ${got} over ${want}`);
    assert.ok(got > 0 === want > 0);
  }
});

test('a cell at a box has the tone of that box', () => {
  const F = makeField(BLOCKS, LO, SIZE, CELL), at = p => { const [i, j, k] = p.map((v, a) => Math.floor((v - F.lo[a]) / CELL)); return F.tone[i + F.n[0] * (j + F.n[1] * k)]; };
  assert.equal(at([-10, 0.1, -10]), 2);
  assert.equal(at([2.5, 4, 2.5]), 5);
});

test('no straight line slips through a thin slab or wall', () => {
  const thin = [{ lo: [-15, 3.07, -15], hi: [15, 3.32, 15], tone: 0 }, { lo: [5.11, 3, -15], hi: [5.36, 12, 15], tone: 0 }];
  const F = makeField(thin.map(b => thicken(b, CELL * 1.4)), LO, SIZE, CELL), at = (i, j, k) => F.dist[i + F.n[0] * (j + F.n[1] * k)], k = F.n[2] >> 1;
  for (let i = 12; i < F.n[0] - 12; i++) assert.ok(F.dist.some((d, c) => c % F.n[0] === i && Math.floor(c / F.n[0]) % F.n[1] < 28 && Math.floor(c / F.n[0] / F.n[1]) === k && d < 0));
  assert.ok(Array.from({ length: F.n[0] }, (_, i) => at(i, 36, k)).some(d => d < 0));
  assert.equal(thicken(thin[0], 1).hi[1], 3.32);
});

test('a turned box is exact in the field, near it and inside it', () => {
  const turn = 0.6, box = { lo: [-6, -2, -2], hi: [6, 5, 2], tone: 4, turn }, F = makeField([box], LO, SIZE, CELL), [nx, ny, nz] = F.n;
  for (let k = 0; k < nz; k += 2) for (let j = 0; j < ny; j += 2) for (let i = 0; i < nx; i += 2) {
    const [x, y, z] = [i, j, k].map((v, a) => F.lo[a] + (v + 0.5) * CELL), want = sd(box, [x * Math.cos(turn) + z * Math.sin(turn), y, z * Math.cos(turn) - x * Math.sin(turn)]), got = F.dist[i + nx * (j + ny * k)];
    if (want < CELL * 3) assert.ok(Math.abs(got - want) < 1e-5, `${x}, ${y}, ${z}: ${got} for ${want}`);
    assert.ok(got <= want + 1e-5);
  }
  assert.equal(thicken(box, 1).turn, turn);
});

test('an outline with square corners fills with turned boxes, and leaves its notch open', () => {
  const at = ([u, v]) => [3 + u * Math.cos(0.4) - v * Math.sin(0.4), u * Math.sin(0.4) + v * Math.cos(0.4)], L = [[0, 0], [10, 0], [10, 4], [5, 4], [5, 9], [0, 9]].map(at);
  const { blocks, fill } = boxesIn(L, 0, 3);
  assert.equal(blocks.length, 2);
  assert.ok(Math.abs(fill - 1) < 1e-6);
  const [x, z] = at([8, 7]);
  for (const { lo, hi, turn } of blocks) {
    const dx = x - (lo[0] + hi[0]) / 2, dz = z - (lo[2] + hi[2]) / 2, u = dx * Math.cos(turn) + dz * Math.sin(turn), v = dz * Math.cos(turn) - dx * Math.sin(turn);
    assert.ok(Math.abs(u) > (hi[0] - lo[0]) / 2 || Math.abs(v) > (hi[2] - lo[2]) / 2);
  }
});

const { Scene, MeshBasicMaterial } = await import('three');
const { makeParts, KINDS, TONES } = await import('../shared/diorama/parts.ts');
const { makeCurbs } = await import('../shared/diorama/curb.ts');
const block = () => { const scene = new Scene(), kinds = []; return { scene, kinds, P: makeParts({ scene, front: 10, paint: k => { kinds.push(k); return new MeshBasicMaterial(); } }) }; };

test('a big solid box goes to the field, and a thin one or one past the front does not leave the shadow map', () => {
  const { P, kinds } = block();
  P.box('wall', 3, 0, 0, 2, 0, 4);
  P.box('steel', 0, 5, 0, 0.1, 0, 0.1);
  P.box('road', 0, 5, -1, 0, 8, 20);
  assert.deepEqual(P.blocks.map(b => b.lo), [[0, 0, 0], [0, -1, 8]]);
  assert.equal(P.blocks[0].tone, Object.keys(TONES).indexOf('wall'));
  P.weld();
  assert.deepEqual(kinds, ['solid', 'big']);
  assert.equal(P.solid.big.geometry.attributes.position.count, 36);
  assert.equal(P.solid.solid.geometry.attributes.position.count, 72);
  assert.ok(P.solid.solid.castShadow && !P.solid.big.castShadow);
  P.mapBig(true);
  assert.ok(P.solid.big.castShadow);
});

test('a slab leaves its holes open and keeps the rest', () => {
  const { P } = block();
  P.slab('floor', 0, 10, 0, 1, 0, 8, [{ a: 2, b: 4, c: 3, d: 5 }]);
  const area = P.blocks.reduce((sum, { lo, hi }) => sum + (hi[0] - lo[0]) * (hi[2] - lo[2]), 0);
  assert.equal(area, 76);
  assert.ok(!P.blocks.some(({ lo, hi }) => lo[0] < 3 && hi[0] > 3 && lo[2] < 4 && hi[2] > 4));
});

test('each kind takes its parts, and a curb faces up along its whole line', () => {
  const { P, kinds, scene } = block();
  P.into('left', () => P.box('wall', 0, 1, 0, 3, 0, 5));
  makeCurbs(P, 0.15)([[0, 0], [6, 0], [6, 6]], [0, 1]);
  P.weld();
  assert.deepEqual(kinds, KINDS.filter(k => k === 'wire' || k === 'left'));
  const { position, normal } = scene.children[0].geometry.attributes;
  for (let i = 0; i < position.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => [position.getX(i + k), position.getY(i + k), position.getZ(i + k)]);
    const u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k]), up = u[2] * v[0] - u[0] * v[2];
    if (normal.getY(i) === 1) assert.ok(up > 0);
    assert.ok(Math.max(a[1], b[1], c[1]) <= 0.162 + 1e-6);
  }
});

const { Color, MathUtils } = await import('three');
const { makeCut } = await import('../shared/diorama/cut.ts');
const cutOf = () => makeCut({
  dark: new Color(0), x0: -10, x1: 12, back: -20, front: 8, ways: { left: [40, 11], right: [40, 13], back: [50, 21], front: [30, 8] },
  high: [-4, -1], highFront: [-1, 0], storeys: [{ below: 0, foot: -5, top: -1 }, { foot: 0, top: 6 }], earth: [-1, -9],
});

test('a wall opens for the camera, stays open a little past the edge, and shuts behind it', () => {
  const cut = cutOf(), at = az => { cut.step(az, -10, 0, true); return Object.entries(cut.open).filter(([, u]) => u.value === 1).map(([k]) => k); };
  assert.deepEqual(at(0), ['front']);
  assert.deepEqual(at(45), ['front', 'right']);
  assert.deepEqual(at(180), ['back']);
  // The edge of the front wall lies at 90 degrees less the angle.
  assert.deepEqual(at(270 + 13), ['left']);
  assert.deepEqual(at(270 + 15), ['front', 'left']);
  assert.deepEqual(at(270 + 12), ['front', 'left']);
  assert.deepEqual(at(270 + 10), ['left']);
});

test('a wall takes its time to sink, and the lines go short only on the camera\'s side and only for a low look', () => {
  const cut = cutOf();
  let steps = 0;
  cut.step(0, 5, 0, true);
  while (cut.step(180, 5, 0.1)) steps++;
  assert.ok(MathUtils.inverseLerp(0, cut.values.time / 0.1, steps) > 0.7);
  assert.deepEqual(cut.uReach.value.toArray(), [40, 40, 50, 30]);
  cut.step(90, -10, 0, true);
  assert.deepEqual(cut.uReach.value.toArray().map(Math.round), [40, 13, 50, 30]);
});

test('the shader of a wall holds each storey, and a tube is a tube only where the host has one', () => {
  const cut = cutOf(), shade = k => { const s = { uniforms: {}, vertexShader: '#include <project_vertex>', fragmentShader: '#include <clipping_planes_fragment>' }; cut.paint(k).userData.cut(s); return s; };
  assert.match(shade('left').fragmentShader, /vP\.y < 0\.0000 \? vec2\(-5\.0000, -1\.0000\) : vec2\(0\.0000, 6\.0000\)/);
  assert.equal(shade('left').uniforms.uOpen, cut.open.left);
  assert.ok(!shade('tubeA').uniforms.uAxis && !shade('solid').fragmentShader.includes('uOpen'));
});

test('a lamp on the earth has a face that sinks with the earth, and a place with none draws one set of faces', async () => {
  const { makeLamps } = await import('../shared/diorama/lamps.ts');
  const cut = cutOf(), faces = earth => {
    const kids = [], lamps = makeLamps({ scene: { add: m => kids.push(m) }, parts: { add() {} }, ground: cut.ground });
    lamps.head(0, 6, 0);
    lamps.head(4, 6, 0, 0, 1, 'black', 1, earth);
    lamps.build();
    lamps.shine(1);
    return { kids, spots: lamps.source.at() };
  };
  assert.deepEqual(faces(false).kids.map(k => k.count), [2]);
  const { kids, spots } = faces(true), s = { uniforms: {}, vertexShader: '#include <project_vertex>', fragmentShader: '#include <clipping_planes_fragment>\n#include <colorspace_fragment>' };
  assert.deepEqual(kids.map(k => k.count), [1, 1]);
  assert.equal(spots.length, 2);
  assert.deepEqual(kids[0].material.color.toArray(), kids[1].material.color.toArray());
  kids[1].material.onBeforeCompile(s);
  assert.equal(s.uniforms.uOpen, cut.open.back);
  assert.match(s.fragmentShader, /mix\(-0\.9900, -9\.0000, uOpen\)\) discard/);
});

test('a drag turns the block, also when the browser sends no pointerdown', async () => {
  const page = {}, keep = globalThis.addEventListener;
  globalThis.addEventListener = (t, f) => { (page[t] ??= []).push(f); };
  // The shell loads the whole page, so a stand-in gives the one function.
  const hooks = registerHooks({ resolve: (id, at, next) => id.endsWith('/stim.js') ? { url: 'data:text/javascript,export const reduced = () => false', shortCircuit: true } : next(id, at) });
  const { bindInput } = await import('../shared/diorama/input.ts');
  hooks.deregister();
  const on = {}, canvas = { clientWidth: 1000, clientHeight: 1000, classList: { add() {}, remove() {} }, setPointerCapture() {}, addEventListener: (t, f) => { (on[t] ??= []).push(f); } };
  let turned = 0;
  bindInput({ canvas, stage: {}, view: { home() {}, tilt() {}, zoom() {}, turn: d => { turned += d; } }, wake() {} });
  globalThis.addEventListener = keep;
  let t = 0;
  const send = (type, x, more = {}) => { const e = { button: 0, pointerId: 7, pointerType: 'mouse', clientX: x, clientY: 0, timeStamp: t += 200, ...more }; for (const f of [...on[type] ?? [], ...page[type] ?? []]) f(e); };
  const moved = f => { turned = 0; f(); return turned; };
  // A plain drag.
  assert.ok(Math.abs(moved(() => { send('pointermove', 0); send('pointerdown', 0); send('mousedown', 0); send('pointermove', 100); send('pointerup', 100); send('mouseup', 100); }) + 18) < 1e-6);
  assert.equal(moved(() => send('pointermove', 200)), 0);
  // The right button counts as held, so only the mouse events tell of the left one.
  assert.ok(Math.abs(moved(() => { send('mousedown', 0); send('pointermove', 100); send('mouseup', 100); }) + 18) < 1e-6);
  assert.equal(moved(() => send('pointermove', 200)), 0);
});

test('the lamps\' table lists the strongest lamps, and who may shade each cell', async () => {
  const { CELLS, makeLampMap, SLOTS } = await import('../shared/diorama/lampmap.ts');
  const spots = [[10, 7, 10], [30, 7, 10], [12, 7, 30, 0.2]], M = makeLampMap([0, 0], [40, 40], spots);
  assert.deepEqual(M.over(12, 0, 10).map(s => s[0]), [10, 30]);
  // No lamp under the foot counts.
  assert.equal(M.over(12, 9, 10).length, 0);
  const who = (x, z) => { const at = (Math.floor(z) * M.sizes.folk[0] + Math.floor(x)) * SLOTS.folk * 2; return Array.from({ length: SLOTS.folk }, (_, k) => M.folk[at + k * 2] + 256 * M.folk[at + k * 2 + 1] - 1).filter(n => n >= 0); };
  M.start();
  M.person(300, 16, 0, 10, 1);
  // The shadow lies on the side away from the lamp at x 10, and as long as the light says: 6 m x 1.9 / 5.1.
  assert.deepEqual(who(16.5, 10.2), [300]);
  assert.deepEqual(who(18, 10.2), [300]);
  assert.deepEqual(who(21.5, 10.2), []);
  assert.deepEqual(who(18, 13), []);
  // A person's place is listed once, however many lamps shine.
  assert.equal(who(16, 10).length, 1);
  M.start();
  assert.deepEqual(who(16.5, 10.2), []);
  // A bus of 12 m along x, turned a quarter: it stands along z.
  M.car(7, 20, 0, 16, 0, 1, [-6, 0, -1.3], [6, 3, 1.3]);
  const car = (x, z) => [...M.cars.slice((Math.floor(z / CELLS.car) * M.sizes.car[0] + Math.floor(x / CELLS.car)) * SLOTS.car)].slice(0, SLOTS.car).filter(Boolean);
  assert.deepEqual(car(20, 21), [7]);
  assert.deepEqual(car(26, 16), [7]);
  assert.deepEqual(car(3, 38), []);
});

test('the shadows of a caster never miss a cell that a lamp\'s ray crosses', async () => {
  const { LONG, makeLampMap, SLOTS } = await import('../shared/diorama/lampmap.ts');
  const spots = Array.from({ length: 9 }, (_, i) => [6 + (i % 3) * 14, 7.4, 6 + Math.floor(i / 3) * 14]), M = makeLampMap([0, 0], [40, 40], spots);
  for (let i = 0; i < 300; i++) {
    const r = k => { const s = Math.sin(i * 12.9 + k * 78.2) * 43758.5; return s - Math.floor(s); }, x = 4 + 32 * r(1), z = 4 + 32 * r(2);
    M.start();
    M.person(1, x, 0, z, 1);
    for (const [lx, ly, lz] of M.over(x, 0, z)) for (let h = 0; h <= 1.8; h += 0.3) {
      const k = h / (ly - h), px = x + (x - lx) * k, pz = z + (z - lz) * k;
      if (Math.hypot(px - x, pz - z) > LONG || px < 0 || pz < 0 || px >= 40 || pz >= 40) continue;
      const at = (Math.floor(pz) * M.sizes.folk[0] + Math.floor(px)) * SLOTS.folk * 2;
      assert.equal(M.folk[at], 2, `person ${i} at height ${h}`);
    }
  }
});

test('on a long street a drag travels, and only Shift, two fingers or Shift with an arrow turn', async () => {
  const page = {}, keep = globalThis.addEventListener;
  globalThis.addEventListener = (t, f) => { (page[t] ??= []).push(f); };
  const { bindInput } = await import('../shared/diorama/input.ts');
  const on = {}, canvas = { clientWidth: 1000, clientHeight: 500, classList: { add() {}, remove() {} }, setPointerCapture() {}, addEventListener: (t, f) => { (on[t] ??= []).push(f); } };
  let turned = 0, went = 0;
  bindInput({ canvas, stage: {}, view: { rail: [0, 900], home() {}, tilt() {}, zoom() {}, turn: d => { turned += d; }, slide: d => { went += d; } }, wake() {} });
  globalThis.addEventListener = keep;
  let t = 0;
  const send = (type, x, more = {}) => { const e = { button: 0, pointerId: 3, pointerType: 'mouse', clientX: x, clientY: 0, timeStamp: t += 200, ...more }; for (const f of [...on[type] ?? [], ...page[type] ?? []]) f(e); };
  const drag = more => { turned = went = 0; send('pointermove', 0, more); send('pointerdown', 0, more); send('mousedown', 0, more); send('pointermove', 100, more); send('pointerup', 100, more); send('mouseup', 100, more); return [turned, went]; };
  // 100 of 500 pixels: a fifth of the picture's height, against the hand.
  const [a, b] = drag({});
  assert.ok(a === 0 && Math.abs(b + 0.2) < 1e-6, `${a} ${b}`);
  const [c, d] = drag({ shiftKey: true });
  assert.ok(Math.abs(c + 18) < 1e-6 && d === 0, `${c} ${d}`);
});

test('the sharp shadows follow the view by whole texels, and rest while it stays near', async () => {
  const { makeWorld } = await import('../shared/diorama/world.ts');
  const W = makeWorld({ low: [-50, -4, -60], high: [190, 20, 60], mid: [70, 0, 0], sun: [-52, 58, -56], rear: [600, 60, 260], values: { sky: 1, sun: 1, rear: 1, shadow: 1 } });
  assert.equal(W.follow(75, 120), false);
  const { Vector3 } = await import('three');
  const cam = W.key.shadow.camera, size = W.key.shadow.mapSize;
  const edge = () => { const d = W.key.position.clone().sub(W.key.target.position).normalize(), side = new Vector3(0, 1, 0).cross(d).normalize(); return (W.key.position.dot(side) + cam.left) / ((cam.right - cam.left) / size.width); };
  for (const x of [300, 317.3, 612.9]) { assert.equal(W.follow(x, 120), true); assert.ok(Math.abs(edge() - Math.round(edge())) < 1e-3, `${edge()}`); }
  assert.equal(W.follow(613, 120), false);
});

test('a jet of the fountain rises to its height, comes back, and follows its pattern', async () => {
  const { flight, G, level } = await import('../shared/diorama/fountain.ts');
  const { FOUNTAIN_FX } = await import('../shared/diorama/fountain-fx.ts');
  for (const high of [0.5, 1.4, 2.6]) {
    const v = Math.sqrt(2 * G * high), t = flight(high);
    assert.ok(Math.abs(v * t / 2 - G * t * t / 8 - high) < 1e-9 && Math.abs(v * t - G * t * t / 2) < 1e-9);
  }
  const own = { ...FOUNTAIN_FX.defaults };
  for (let t = 0; t < 30; t += 0.1) for (const pattern of [0, 1, 2]) {
    const k = level(t, 0.3, { ...own, pattern });
    assert.ok(k >= 1 - own.sink - 1e-9 && k <= 1 + 1e-9);
    if (!pattern) assert.equal(k, 1);
    assert.ok(Math.abs(k - level(t + own.period, 0.3, { ...own, pattern })) < 1e-6 || pattern === 2);
  }
  // The wave reaches a jet with a higher turn later.
  assert.ok(Math.abs(level(1, 0, own) - level(1 + 0.25 * own.period, 0.25, own)) < 1e-9);
});

test('the level of detail tells all that listen, once for each change', async () => {
  const { LEVEL } = await import('../shared/diorama/level.ts');
  let heard = 0;
  LEVEL.on(() => heard++);
  assert.equal(LEVEL.now, null);
  for (const level of ['medium', 'medium', 'high', null]) LEVEL.set(level);
  assert.equal(heard, 3);
  assert.equal(LEVEL.now, null);
});

test('the block water takes its waves from the sea system, and is still water of the lake', async () => {
  const { BLOCKWATER_FX } = await import('../shared/diorama/water-fx.ts');
  const { WATER } = await import('../shared/water.js');
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../shared/diorama/water.ts', import.meta.url), 'utf8');
  for (const name of ['wtWaves(', 'wtRings(', 'wtNormal(', 'wtFresnel(', 'wtGlint(', 'wtFoot(']) { assert.ok(source.includes(name) && WATER.includes(` ${name}`), name); assert.ok(!new RegExp(`(float|vec2|vec3) ${name.slice(0, -1)}\\(`).test(source), `${name} is a copy`); }
  for (const signal of ['seaTime', 'lakeSwell', 'lakeChop', 'lakeSets', 'rings']) assert.ok(signal in BLOCKWATER_FX.takes && source.includes(`${signal} = 0`), signal);
  // Its mirror view reads these three knobs by the names of the puddles' one.
  const { PUDDLEMIRROR_FX } = await import('../shared/diorama/puddle-fx.ts');
  for (const k of Object.keys(PUDDLEMIRROR_FX.defaults)) assert.ok(k in BLOCKWATER_FX.defaults, k);
});

test('the far ridge stands at its true heading and angle, near outlines first, and its ends and its foot fade', async () => {
  const { ridgeMesh } = await import('../shared/diorama/ridge.ts');
  const bands = [{ km: 8, rise: Array(41).fill(100) }, { km: 30, rise: [...Array(20).fill(0), ...Array(21).fill(400)] }];
  // The back of this block looks to heading 20, so the point at heading 20 lies straight behind it.
  const { position, info, share, index } = ridgeMesh({ from: 0, step: 1, bands }, 20, [100, 200]), at = k => position.slice(3 * k, 3 * k + 3);
  const [x, y, z] = at(2 * 20 + 1);
  assert.ok(Math.abs(x) < 1e-9 && Math.abs(z + 100) < 1e-9 && Math.abs(Math.atan(y / 100) * 180 / Math.PI - 1) < 1e-9);
  // A heading to the right of the back lies to the right.
  assert.ok(at(2 * 30)[0] > 0 && at(2 * 10)[0] < 0);
  const far = at(82 + 2 * 20 + 1);
  assert.ok(Math.abs(far[2] + 200) < 1e-9 && Math.abs(Math.atan(far[1] / 200) * 180 / Math.PI - 4) < 1e-9);
  // Each point knows its height in metres and its distance.
  assert.ok(Math.abs(info[3 * 41] - Math.tan(Math.PI / 180) * 8000) < 1e-6 && info[3 * 41 + 1] === 8 && info[3 * 41 + 2] === 1 && info[3 * 40] === 0);
  assert.ok(share[0] === 0 && share[2 * 20] === 1 && share[2 * 40] === 0);
  // A town has steps of its own, and leaves the others where they stand.
  const town = ridgeMesh({ from: 0, step: 1, bands: [{ km: 4, rise: [200, 200, 200], from: 19, step: 1, gain: 2, firm: 8, out: 150 }, ...bands] }, 20, [100, 200]);
  assert.ok(Math.abs(town.position[3 * 2 + 2] + 150) < 1e-9 && town.info[2] === 2 && Math.abs(town.info[3] - Math.tan(Math.PI / 90) * 32000) < 1e-6);
  assert.deepEqual(town.position.slice(18), position);
  // The near outline draws first, and flat land draws nothing.
  assert.ok(index.slice(0, 240).every(k => k < 82) && index.slice(240).every(k => k >= 82) && index.length === 240 + 6 * 21);
});

test('the block hides that its relief tile comes back, and the other hosts keep the plain read', async () => {
  const { makeSurfacesGL } = await import('../shared/surfaces-gl.ts');
  const THREE = await import('three'), renderer = { getRenderTarget: () => null, setRenderTarget() {}, render() {} };
  const plain = makeSurfacesGL(THREE, renderer).glsl, mixed = makeSurfacesGL(THREE, renderer, { mixed: true }).glsl;
  // Both have the same functions, so a host changes nothing but the option.
  const names = glsl => [...glsl.matchAll(/^(?:vec4|vec3|vec2|float|Surf) (sf\w+)\(/gm)].map(m => m[1]).filter(n => n !== 'sfPatch').sort();
  assert.deepEqual(names(plain), names(mixed));
  assert.ok(!plain.includes('textureGrad') && !/[^d]texture\(/.test(mixed));
});

test('a wake lies as a ribbon behind the boat, and an old or an empty trail takes it away', async () => {
  const { makeWake } = await import('../shared/diorama/wake.ts');
  const drawn = [], renderer = { autoClear: false, getRenderTarget: () => 'before', setRenderTarget: t => drawn.push(t), getClearAlpha: () => 1, getClearColor: c => c, setClearColor() {}, render: mesh => drawn.push(mesh) };
  const boat = { long: 34, wide: 12.6, hull: 4.5 }, wake = makeWake(renderer, { lo: [-50, -200], hi: [50, 0], cell: 0.5, boat });
  assert.equal(wake.draw([], 20), false);
  assert.equal(drawn.length, 0);
  // Straight ahead along -z at 5 m/s.
  const trail = Array.from({ length: 60 }, (_, i) => ({ x: 0, z: -150 + 5 * i, u: 0, v: -1, speed: 5, age: i }));
  assert.equal(wake.draw(trail, 20), true);
  assert.equal(drawn.at(-1), 'before', 'the frame gets its target back');
  assert.equal(renderer.autoClear, false);
  const { aAt, aRun, aSide } = drawn[1].geometry.attributes, count = drawn[1].geometry.drawRange.count / (12 * 6) + 1;
  assert.equal(count, 63);
  for (let i = 0; i < count * 13; i++) {
    assert.ok([aAt.getX(i), aAt.getY(i), aRun.getX(i), aRun.getW(i)].every(Number.isFinite));
    // The metres behind the boat are those on the water.
    assert.ok(Math.abs(aAt.getY(i) - (-150 + aRun.getX(i))) < 1e-3 && Math.abs(Math.abs(aAt.getX(i)) - Math.abs(aSide.getX(i))) < 1e-3);
  }
  // The ribbon holds the whole V: 19.5 degrees to each side of the bow.
  const last = (count - 1) * 13;
  assert.ok(Math.abs(aSide.getX(last)) > (aRun.getX(last) + 17) * Math.tan(19.47 * Math.PI / 180));
  assert.ok(aSide.getZ(0) === 1 && aSide.getZ(last) === 0);
  assert.equal(wake.draw(trail.map(p => ({ ...p, speed: 0 })), 20), false, 'a boat that lies still has no wake');
});
