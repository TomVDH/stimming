// Checks depanneur/src/snow/grid.ts: the shovel keeps the snow's volume.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const resolveDir = fileURLToPath(new URL('../depanneur/src/', import.meta.url));
const contents = "export * from './snow/grid.ts'; export * from './snow/toss.ts'; export * from './measures.ts';";
const { outputFiles } = await build({ stdin: { contents, resolveDir, loader: 'ts' }, bundle: true, write: false, format: 'esm', target: 'es2022', logLevel: 'silent' });
const G = await import(`data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`);
const { BLADE, boxAt, drop, PACKED, REPOSE, SLUMP, SNOW, createSnow, createToss, fall, heightAt, settle, stamp, takeBox } = G;
// Each snow keeps the snow that its blade lifts: the volume counts it.
const loads = new WeakMap();
const loadOf = s => loads.get(s) ?? loads.set(s, { held: 0, off: 0 }).get(s);
const push = (s, ...a) => G.push(s, ...a, loadOf(s));
const volume = s => G.volume(s) + loadOf(s).held + loadOf(s).off;

// A blade that takes all the snow in one scoop: it shows the cut, the walls and the slides alone.
const REAL = { ...BLADE };
const whole = fn => () => {
  Object.assign(BLADE, { bite: Infinity, keep: 0, dig: Infinity });
  try { fn(); } finally { Object.assign(BLADE, REAL); }
};
/** Sets the blade down again: a new stroke. */
const lift = s => { loadOf(s).level = -1; };

const finite = s => s.h.every(Number.isFinite) && s.h.every(v => v >= 0);
const highest = s => s.h.reduce((m, v) => Math.max(m, v), 0);
const near = (a, b, share, what) => assert.ok(Math.abs(a - b) <= Math.abs(b) * share, `${what}: ${a} is not ${b}`);

test('the crossing opens through two diggable banks and meets the steps', () => {
  const s = createSnow();
  for (let t = -.35; t <= 3.55; t += .05) {
    assert.ok(heightAt(s, t, t * .95) < .03, `blocked at ${t}`);
  }
  for (const [x, z] of [[1.45, 3.25], [3.55, 1.4]]) {
    const start = heightAt(s, x, z);
    assert.ok(start > .45 && !G.solidAt(s, x, z));
    push(s, x - .6, z, x + .6, z, .7);
    assert.ok(heightAt(s, x, z) < start - .04);
  }
  assert.ok(heightAt(s, G.HYDRANT.x, G.HYDRANT.z) < .35);
  assert.ok(heightAt(s, G.FOOT.x, G.FOOT.z) < .03);
});

test('shallow pairs of tyre ruts run in both lanes of both streets and disappear under fresh snow', () => {
  const snow = createSnow();
  // Sample the bend clear of the spill from the shovelled crossing.
  const ruts = [[5.6, 8.5], [7.25, 8.5], [8.5, 5.56], [8.5, 7.13], [4.77, 2.31], [5.13, 2.49]];
  const far = [[-3, 8.7], [-3, 10.25], [8.6, -6], [10.25, -6]];
  for (const [x, z] of [...ruts, ...far]) {
    const h = heightAt(snow, x, z), bare = G.firstSnow(x, z, 1, false);
    assert.ok(h < bare * .7, `uncut at ${x}, ${z}: ${h} of ${bare}`);
    assert.ok(h > bare * .3, `too deep at ${x}, ${z}: ${h} of ${bare}`);
  }
  assert.ok(heightAt(snow, -3, 6.32) > .14);
  assert.ok(heightAt(snow, 4.5, 4.5) > .14);
  fall(snow, .3);
  for (const [x, z] of [...ruts, ...far]) {
    assert.ok(heightAt(snow, x, z) > .14);
  }
});

test('the snowfall fills cleared ground back up, and no higher', whole(() => {
  const s = createSnow(), was = s.h.slice(), wall = s.solid.indexOf(1);
  push(s, -5, 5, -3, 5, 0.7);
  const dug = heightAt(s, -4, 5), pile = highest(s);
  fall(s, 0.005);
  near(heightAt(s, -4, 5) - dug, 0.005, 1e-3, 'added');
  for (let k = 0; k < 400; k++) fall(s, 0.005);
  for (let k = 0; k < s.h.length; k++) assert.ok(s.solid[k] || s.h[k] >= s.full[k] - 1e-4, `cell ${k}: ${s.h[k]} of ${s.full[k]}`);
  assert.equal(s.h[wall], was[wall]);
  assert.equal(highest(s), pile);
}));

test('the snowfall works in strips, and gives the same snow', () => {
  const one = createSnow(), many = createSnow();
  for (const s of [one, many]) { push(s, -5, 5, -3, 5, 0.7); settle(s, 70); }
  for (let k = 0; k < 10; k++) { fall(one, 0.003, 0, one.nz, 0.5); for (let j = 0; j < one.nz; j += 13) fall(many, 0.003, j, Math.min(one.nz, j + 13), 0.5); }
  for (let k = 0; k < one.h.length; k++) assert.ok(Math.abs(many.h[k] - one.h[k]) < 1e-5, `cell ${k}`);
});

test('one scoop takes a layer of thick snow, and some more reach the ground', () => {
  for (const [name, x, z, most] of [['walk', -4, 2.9, 6], ['bank', -4, 4.2, 12], ['street', -6, 7.9, 6]]) {
    const s = createSnow(), first = heightAt(s, x, z), left = [];
    for (let k = 0; k < most; k++) { lift(s); push(s, x - 1.2, z, x + 1.2, z, 0.7); settle(s, 20, boxAt(x, z, 2)); left.push(heightAt(s, x, z)); }
    if (process.env.SHOW) console.log(name, first.toFixed(2), '>', left.map(v => v.toFixed(3)).join(' '));
    assert.ok(first > 0.14 && left[0] > first * 0.35 && left[0] < first - 0.04, `${name}: ${first} to ${left[0]} in one scoop`);
    assert.ok(left.at(-1) <= 0.012, `${name}: ${left.at(-1)} after ${most} scoops`);
  }
});

test('churned snow settles into the layer: its roughness fades slowly, and its heaps go down', () => {
  const s = createSnow(), k = Math.floor((6.3 - SNOW.z0) / SNOW.cell) * SNOW.nx + Math.floor((-4 - SNOW.x0) / SNOW.cell);
  for (let q = 0; q < 12; q++) drop(s, -4 + Math.sin(q * 9) * 0.4, 6.3 + Math.cos(q * 7) * 0.4, 0.12, 0.008);
  settle(s, 60);
  const uneven = () => { let n = 0; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const c = k + j * SNOW.nx + i; n += Math.abs(s.h[c] - (s.h[c - 1] + s.h[c + 1] + s.h[c - SNOW.nx] + s.h[c + SNOW.nx]) / 4); } return n; };
  const over = s.h[k] - s.full[k], bumps = uneven(), was = new Float32Array(s.h.length);
  let step = 0, last = 0;
  for (let t = 0; t < 180; t += 0.5) {
    for (let c = 0; c < was.length; c++) was[c] = G.lumpy(s, c);
    fall(s, 0.0001, 0, s.nz, 0.5);
    for (let c = 0; c < was.length; c++) step = Math.max(step, Math.abs(was[c] - G.lumpy(s, c)));
    if (G.lumpy(s, k) > 0.02) last = t;
  }
  assert.ok(over > 0.06 && last > 20 && last < 60, `${over} m over, rough for ${last} s`);
  assert.ok(step < 0.03, `the roughness jumps by ${step}`);
  assert.ok(uneven() < bumps * 0.4 && s.h[k] - s.full[k] < over * 0.3, `${bumps} to ${uneven()}, ${s.h[k] - s.full[k]} m over`);
  assert.ok(s.rough.every(v => v === 0) && s.loose.every(v => v === 0) && finite(s));
});

test('push keeps the volume and clears the ground behind the blade', whole(() => {
  const s = createSnow(), v = volume(s);
  const moved = push(s, -5, 2.2, -3.5, 2.2, 0.7);
  assert.ok(moved > 0.02, `moved ${moved}`);
  near(volume(s), v, 1e-4, 'volume');
  for (let x = -4.95; x <= -3.5; x += 0.05) for (const dz of [-0.25, 0, 0.25]) assert.ok(heightAt(s, x, 2.2 + dz) <= PACKED + 1e-6, `snow at ${x}, ${dz}: ${heightAt(s, x, 2.2 + dz)}`);
}));

test('a 3 m stroke in one call leaves no gap, at any angle', whole(() => {
  for (const [x0, z0, x1, z1] of [[-6, 5, -3, 5], [7, -6, 7, -3], [2, 5, 4.12, 7.12], [1.5, 6.5, 4.3, 5.4]]) {
    const s = createSnow();
    push(s, x0, z0, x1, z1, 0.7);
    for (let t = 0; t <= 1; t += 0.01) {
      const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      assert.ok(heightAt(s, x, z) <= PACKED + 1e-6, `snow at ${x}, ${z}: ${heightAt(s, x, z)}`);
    }
  }
}));

test('the blade carries the snow, up to what it holds, and spills the rest to its sides', () => {
  const s = createSnow(), ahead = heightAt(s, -2.75, 4), side = heightAt(s, -4, 4.75);
  push(s, -7, 4, -3, 4, 0.7);
  const { held, off } = loadOf(s);
  assert.equal(heightAt(s, -2.75, 4), ahead, 'snow stands ahead of the blade');
  assert.ok(held > BLADE.holds * 0.6 && held <= BLADE.holds + 1e-9, `${held} on the blade`);
  assert.ok(off > 0, 'no lumps come off');
  assert.ok(heightAt(s, -4, 4.75) > side + 0.05, `side ${side} to ${heightAt(s, -4, 4.75)}`);
});

test('a dropped heap keeps its volume, on open ground, at a wall and in a corner', () => {
  for (const [x, z] of [[3, 6], [-4, 0], [G.PARKED.x, G.PARKED.z], [-40, 40]]) {
    const s = createSnow(), v = volume(s);
    for (let k = 0; k < 30; k++) drop(s, x, z, 0.12, 0.002);
    near(volume(s), v + 0.06, 1e-5, `${x}, ${z}`);
    assert.ok(finite(s) && highest(s) <= 0.95 + 1e-6);
  }
});

const HEAP = { wide: 0.33, deep: 0.5, high: 0.3 };
/** Throws a load, and gives the snow, the mean place where it lands and the seconds it takes. */
function thrown(x, z, yaw, vx, vz) {
  const s = createSnow(), was = s.h.slice(), toss = createToss(s), v = volume(s);
  toss.fling(0.04, HEAP, { x, y: 0.05, z, yaw }, vx, vz);
  near(toss.air, 0.04, 1e-6, 'in the air');
  let t = 0;
  for (; toss.live && t < 6; t += 1 / 60) toss.step(1 / 60);
  near(volume(s), v + 0.04, 1e-5, 'volume');
  assert.ok(finite(s) && !toss.live && Math.abs(toss.air) < 1e-9, 'snow stays in the air');
  let mx = 0, mz = 0, sum = 0;
  for (let k = 0; k < was.length; k++) { const d = s.h[k] - was[k]; if (d <= 0) continue; sum += d; mx += d * (SNOW.x0 + (k % s.nx + 0.5) * SNOW.cell); mz += d * (SNOW.z0 + (Math.floor(k / s.nx) + 0.5) * SNOW.cell); }
  return { s, x: mx / sum, z: mz / sum, t };
}

test('a quick hand throws far, a still hand tips the load off', () => {
  const still = thrown(-4, 5, Math.PI / 2, 0.5, 0), quick = thrown(-4, 5, Math.PI / 2, 4, 0);
  assert.ok(still.x + 4 > 0.1 && still.x + 4 < 0.7, `still: ${still.x + 4} m`);
  assert.ok(quick.x + 4 > 1.6 && quick.x + 4 < 3.6, `quick: ${quick.x + 4} m`);
  assert.ok(Math.abs(quick.z - 5) < 0.3 && quick.t < 2.5, `${quick.z}, ${quick.t} s`);
});

test('thrown snow stays out of the shop and the car', () => {
  for (const [x, z, yaw, vx, vz] of [[-4, 1.5, Math.PI, 0, -4.5], [7, -7, -Math.PI / 2, -4.5, 0], [8, 8, Math.PI / 4, 3, 3]]) {
    const { s } = thrown(x, z, yaw, vx, vz), was = createSnow();
    for (let k = 0; k < s.h.length; k++) if (s.solid[k]) assert.equal(s.h[k], was.h[k]);
  }
});

test('lumps come off both ends of a full blade, and no snow is lost', () => {
  const s = createSnow(), toss = createToss(s), v = volume(s);
  for (let k = 0; k < 400; k++) { toss.shed(0.001, HEAP, { x: -4, y: 0.05, z: 5, yaw: Math.PI / 2 }, 2); toss.step(1 / 60); }
  while (toss.live) toss.step(1 / 60);
  near(volume(s), v + 0.4, 1e-5, 'volume');
  const at = d => heightAt(s, -3.6, 5 + d) - heightAt(createSnow(), -3.6, 5 + d);
  assert.ok(at(0.5) > 0.02 && at(-0.5) > 0.02, `${at(0.5)}, ${at(-0.5)}`);
});

test('the wall and the edge of the grid lose no snow', () => {
  for (const stroke of [[-4, 2, -4, -2], [2, -4, -2, -4], [0.8, 0.8, -3, -3], [6, 6, 14, 14], [-9, 5, -16, 5], [7, -9, 7, -15]]) {
    const s = createSnow(), v = volume(s);
    push(s, ...stroke, 0.7);
    settle(s, 30);
    assert.ok(finite(s), `${stroke}: a bad cell`);
    near(volume(s), v, 1e-4, `${stroke}`);
  }
});

test('a stroke of no length and a stroke off the grid change nothing', () => {
  const s = createSnow(), was = s.h.slice();
  assert.equal(push(s, 3, 3, 3, 3, 0.7), 0);
  assert.equal(push(s, 40, 40, 45, 40, 0.7), 0);
  assert.deepEqual(s.h, was);
});

test('settle brings a pile under the slope that holds, and keeps it', () => {
  const s = createSnow();
  s.h.fill(0.1);
  const { nx, cell } = SNOW, at = (x, z) => Math.floor((z - SNOW.z0) / cell) * nx + Math.floor((x - SNOW.x0) / cell);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) s.h[at(5, 6) + j * nx + i] = 1.2;
  const v = volume(s);
  let left = 1;
  for (let k = 0; k < 200 && left > 0; k++) left = settle(s, 10, { i0: 280, j0: 290, i1: 370, j1: 390 });
  assert.equal(left, 0, 'it never comes to rest');
  near(volume(s), v, 1e-4, 'volume');
  let steep = 0;
  for (let j = 290; j < 389; j++) for (let i = 280; i < 369; i++) {
    const k = j * nx + i, y = s.ground[k] + s.h[k];
    for (const n of [k + 1, k + nx]) steep = Math.max(steep, Math.abs(y - s.ground[n] - s.h[n]) / cell);
  }
  assert.ok(steep <= REPOSE * 1.05, `slope ${steep}`);
});

test('a step presses the snow, never under the packed layer', () => {
  const s = createSnow(), was = heightAt(s, -4, 2.3);
  stamp(s, -4, 2.3, 0);
  const one = heightAt(s, -4, 2.3);
  assert.ok(one < was * 0.6, `${was} to ${one}`);
  for (let i = 0; i < 20; i++) stamp(s, -4, 2.3, 0);
  assert.ok(heightAt(s, -4, 2.3) >= PACKED - 1e-6);
});

test('the changed box covers every changed cell, then clears', () => {
  const s = createSnow(), was = s.h.slice();
  takeBox(s);
  push(s, -5, 2, -3.7, 2.6, 0.7);
  settle(s, 5);
  const b = takeBox(s);
  for (let k = 0; k < was.length; k++) if (s.h[k] !== was[k]) {
    const i = k % s.nx, j = (k - i) / s.nx;
    assert.ok(i >= b.i0 && i < b.i1 && j >= b.j0 && j < b.j1, `cell ${i}, ${j}`);
  }
  assert.equal(takeBox(s), null);
});

test('snow does not slide back through the blade', whole(() => {
  // The way the toy plays it: short pushes, with the pile sliding after each.
  for (const [x, z, ux, uz] of [[-6, 2.2, 1, 0], [7, 2, 0.6, -0.8], [2, 5.6, -Math.SQRT1_2, -Math.SQRT1_2]]) {
    const s = createSnow(), v = volume(s), step = 0.09, n = 22, half = 0.35;
    for (let k = 0; k < n; k++) {
      const a = [x + ux * step * k, z + uz * step * k], b = [a[0] + ux * step, a[1] + uz * step];
      push(s, ...a, ...b, half * 2);
      settle(s, 4, boxAt(...b, 1.8), { x: b[0], z: b[1], ux, uz, half });
    }
    near(volume(s), v, 1e-4, 'volume');
    let deep = 0;
    for (let t = 0.1; t < n * step - 0.1; t += 0.05) deep = Math.max(deep, heightAt(s, x + ux * t, z + uz * t));
    assert.ok(deep <= 0.01, `${x}, ${z}: ${deep} m in the lane`);
  }
}));

test('dumped snow slumps to a gentler slope than snow as it fell', whole(() => {
  const s = createSnow(), { nx, cell } = SNOW;
  for (let k = 0; k < 12; k++) { push(s, -6, 2.2, -4, 2.2, 0.7); fall(s, 0.02); }
  push(s, -6, 2.2, -4, 2.2, 0.7);
  takeBox(s);
  for (let k = 0; k < 200 && settle(s, 10, { i0: 80, j0: 220, i1: 200, j1: 320 }) > 0; k++);
  let steep = 0;
  for (let j = 222; j < 318; j++) for (let i = 82; i < 198; i++) {
    const k = j * nx + i, y = s.ground[k] + s.h[k];
    for (const n of [k + 1, k + nx]) {
      const d = y - s.ground[n] - s.h[n], from = d > 0 ? k : n;
      if (s.loose[from] && s.h[from] > 0.02) steep = Math.max(steep, Math.abs(d) / cell);
    }
  }
  assert.ok(steep <= SLUMP * 1.05 && SLUMP < REPOSE, `slope ${steep}`);
}));

test('snow against a wall makes no spike', () => {
  for (const [x, z, ux, uz] of [[-4, 2.6, 0, -1], [2.6, 2.6, -Math.SQRT1_2, -Math.SQRT1_2], [6.6, -7.7, -1, 0]]) {
    const s = createSnow(), v = volume(s), was = highest(s);
    for (let turn = 0; turn < 6; turn++) for (let k = 0; k < 30; k++) {
      const a = [x + ux * 0.08 * k, z + uz * 0.08 * k], b = [a[0] + ux * 0.08, a[1] + uz * 0.08];
      push(s, ...a, ...b, 0.7);
      settle(s, 4, boxAt(...b, 1.8), { x: b[0], z: b[1], ux, uz, half: 0.35 });
    }
    near(volume(s), v, 1e-4, 'volume');
    assert.ok(highest(s) <= Math.max(was, 0.95) + 1e-3, `${x}, ${z}: ${highest(s)} m high`);
  }
});

test('the wall of an oblique lane shows no grid steps', whole(() => {
  const s = createSnow(), half = 0.35, a = [1.2, 8.4], b = [0.4, 5.2], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, n = 80;
  for (let k = 0; k < s.h.length; k++) if (!s.solid[k]) s.h[k] = 0.09;
  const at = k => [a[0] + ux * len * k / n, a[1] + uz * len * k / n];
  for (let k = 0; k < n; k++) { const q = at(k + 1); push(s, ...at(k), ...q, half * 2); settle(s, 4, boxAt(...q, 1.5), { x: q[0], z: q[1], ux, uz, half }); }
  for (let k = 0; k < 60; k++) settle(s, 4, boxAt(0.8, 6.8, 2.4));
  // Cells at the same distance from the lane hold the same depth.
  for (const side of [-1, 1]) {
    const byD = {};
    for (let k = 0; k < s.h.length; k++) {
      const dx = SNOW.x0 + (k % s.nx + 0.5) * SNOW.cell - a[0], dz = SNOW.z0 + (Math.floor(k / s.nx) + 0.5) * SNOW.cell - a[1], f = dx * ux + dz * uz, d = side * (dx * uz - dz * ux) - half;
      if (f > 0.8 && f < len - 1.4 && d > 0 && d < 0.12) (byD[Math.round(d / 0.01)] ??= []).push(s.h[k]);
    }
    for (const [d, hs] of Object.entries(byD)) { const gap = Math.max(...hs) - Math.min(...hs); assert.ok(gap < 0.035, `${d} cm out: ${gap}`); }
  }
}));

test('a fast stroke stops just short of a narrow signpost and clears it to one side', () => {
  const s = createSnow(), { x, z, r } = G.SIGNPOST;
  for (const dir of [-1, 1]) {
    const start = x - dir, fraction = G.clearRun(s, start, z, 2 * dir, 0);
    const end = start + fraction * 2 * dir;
    assert.ok(Math.abs(end - (x - dir * r)) < SNOW.cell);
    assert.ok(!G.solidAt(s, end, z));
    assert.equal(G.clearRun(s, start, z + .4, 2 * dir, 0), 1);
  }
});

test('the blade leaves the snow under the car, paper box, crates, bags, road signs and lamp base', () => {
  const s = createSnow();
  for (const { x, z } of [G.PARKED, G.NEWS, G.EMPTIES, ...G.BAGS, ...G.BOARDS, { x: G.POSTS.line, z: -G.POSTS.side[0] }]) {
    const was = heightAt(s, x, z);
    assert.ok(was > PACKED);
    push(s, x - 2, z, x + 2, z, 0.7);
    assert.equal(heightAt(s, x, z), was);
  }
});

test('a fallen lump lies on the snow, sinks away, and goes with the snow under it', whole(() => {
  const s = createSnow(), toss = createToss(s);
  toss.fling(0.03, HEAP, { x: -4, y: 0.05, z: 5, yaw: 0 }, 0, 1);
  while (toss.live) toss.step(1 / 60);
  const lying = () => toss.size.reduce((n, r) => n + (r > 0), 0), was = lying();
  assert.ok(toss.seen && was > 10, `${was} lumps lie there`);
  const under = () => { let n = 0; for (let k = 0; k < toss.n; k++) if (toss.size[k] > 0 && Math.abs(toss.at[k * 3] + 4) < 0.3 && toss.at[k * 3 + 2] > 5.1 && toss.at[k * 3 + 2] < 6.4) n++; return n; }, there = under();
  push(s, -4, 5, -4, 6.5, 0.7);
  for (let k = 0; k < 15; k++) toss.step(1 / 60);
  assert.ok(there > 5 && under() < there / 4, `the blade leaves ${under()} of ${there} lumps`);
  for (let k = 0; k < 120 * 60 && toss.seen; k++) toss.step(1 / 60);
  assert.ok(!toss.seen, 'the lumps never sink');
}));

test('every vertex that a shader moves keeps its last place: without it the snow shakes', () => {
  const files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(f => f.isDirectory() ? files(`${dir}/${f.name}`) : f.name.endsWith('.ts') ? [`${dir}/${f.name}`] : []);
  let seen = 0;
  for (const f of files(resolveDir.replace(/[\\/]$/, ''))) for (const line of readFileSync(f, 'utf8').split('\n')) {
    // The flakes draw in their own pass, which no smoothing reads.
    // The low copy of the snow draws only into shadow maps: it has no motion.
    if (!/\.positionNode\s*=/.test(line) || f.endsWith('flakes.ts') || /\blow\.positionNode/.test(line)) continue;
    seen++;
    assert.match(line, /positionNode\s*=\s*placed\(/, `${f}: ${line.trim()}`);
  }
  assert.ok(seen >= 2, `${seen} moved meshes`);
  assert.match(readFileSync(`${resolveDir}snow/surface.ts`, 'utf8'), /new Mesh\(sheet\(4\), low\);[\s\S]{0,60}banks\.layers\.set\(CASTS\)/, 'the low copy is seen by the camera');
});

test('lumps on a steep old bank cut no ribs down its face', () => {
  const s = createSnow(), { nx, x0, z0, cell } = SNOW;
  for (let k = 0; k < s.h.length; k++) if (!s.solid[k]) s.h[k] = 0.1 + 0.45 * Math.min(1, Math.max(0, (7 - (z0 + (Math.floor(k / nx) + 0.5) * cell)) / 0.25));
  const was = s.h.slice();
  for (let k = 0; k < 24; k++) drop(s, 5 + (k * 0.618 % 1) * 2, 6.7 + (k * 0.377 % 1) * 0.25, 0.11, 0.0005);
  for (let k = 0; k < 400 && settle(s, 4, boxAt(6, 6.8, 1.8)) > 0; k++);
  const i = x => Math.floor((x - x0) / cell), j = z => Math.floor((z - z0) / cell);
  let rib = 0, cut = 0;
  // The old bank stands; a rib is higher than the cells on both its sides.
  for (let q = j(6.5); q < j(7.5); q++) for (let p = i(5.1); p < i(6.9); p++) { const k = q * nx + p; rib = Math.max(rib, s.h[k] - (s.h[k - 2] + s.h[k + 2]) / 2); cut = Math.max(cut, was[k] - s.h[k]); }
  assert.ok(cut < 0.01, `a channel of ${cut} m`);
  // One fresh lump is this high.
  assert.ok(rib < 0.05, `a rib of ${rib} m`);
});

/** Sweeps the blade to and fro as the toy does, for some seconds. Gives the highest rise over the snow that fell there. */
function sweeps(a, b, pace, seconds) {
  const s = createSnow(), was = s.h.slice(), clear = [...s.h.keys()].filter(k => !s.solid[k] && s.full[k] > 0.05 && s.h[k] < 0.02), toss = createToss(s), load = loadOf(s), v = volume(s), len = Math.hypot(b[0] - a[0], b[1] - a[1]), dt = 1 / 60;
  let x = a[0], z = a[1], on = 1, f = 0;
  for (let t = 0; t < seconds; t += dt) {
    f += on * pace * dt / len;
    if (f > 1 || f < 0) { f = Math.min(1, Math.max(0, f)); on = -on; }
    const nx = a[0] + (b[0] - a[0]) * f, nz = a[1] + (b[1] - a[1]) * f, yaw = Math.atan2((b[0] - a[0]) * on, (b[1] - a[1]) * on);
    push(s, x, z, nx, nz, 0.7);
    G.shake(s, toss, load, nx, nz, pace, yaw);
    toss.step(dt);
    settle(s, 4, boxAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len / 2 + 1.6), { x: nx, z: nz, ux: Math.sin(yaw), uz: Math.cos(yaw), half: 0.35 });
    x = nx; z = nz;
  }
  while (toss.live) toss.step(dt);
  near(volume(s), v, 1e-4, 'volume');
  let over = 0;
  for (let k = 0; k < s.h.length; k++) if (s.h[k] - was[k] > 0.01) over = Math.max(over, s.h[k] - s.full[k]);
  return { over, lane: clear.reduce((n, k) => n + s.h[k] - was[k], 0) / clear.length };
}
test('fast sweeps leave no high mound beside the shovel', () => {
  for (const [name, a, b] of [['walk', [-5, 1.8], [-2.5, 2]], ['bank', [-5, 3.7], [-2.5, 3.8]], ['street', [2, 6], [4, 6.6]]]) for (const pace of [3, 12]) {
    const { over, lane } = sweeps(a, b, pace, 1.5);
    if (process.env.SHOW) console.log(name, pace, 'm/s: over', over.toFixed(2), 'lane', lane.toFixed(3));
    assert.ok(over < 0.22, `${name} at ${pace} m/s: ${over} m over the old snow`);
    if (name === 'bank') assert.ok(lane < 0.01, `the clear lanes take ${lane} m back`);
  }
});

test('a throw out of a deep bank clears the snow ahead', () => {
  const s = createSnow(), toss = createToss(s);
  push(s, -4.2, 3.6, -1.6, 3.5, 0.7);
  toss.fling(0.03, HEAP, { x: -1.6, y: G.topAt(s, -1.6, 3.5), z: 3.5, yaw: Math.PI / 2 }, 3.2, 0);
  for (let k = 0; k < 12; k++) toss.step(1 / 60);
  assert.ok(toss.air > 0.02, `${toss.air} m3 still flies after 0.2 s`);
});

test('no lump pops off, and no snow pops up, in a long fast sweep', () => {
  const s = createSnow(), toss = createToss(s), load = loadOf(s), was = new Float32Array(toss.n), dt = 1 / 60;
  let x = -5, z = 3.6, worst = 0, lying = 0, jump = 0;
  for (let k = 1; k <= 60 * 12; k++) {
    // The blade works its way down the bank, so it always finds snow.
    const f = 0.5 - 0.5 * Math.cos(k / 60 * Math.PI * 3), nx = -5 + f * 2.6, nz = 3.6 + k / 720 * 3, yaw = Math.atan2(nx - x, nz - z);
    push(s, x, z, nx, nz, 0.7);
    G.shake(s, toss, load, nx, nz, 8, yaw);
    was.set(toss.size);
    toss.step(dt);
    for (let q = 0; q < toss.n; q++) if (was[q] > 0.011) { worst = Math.max(worst, was[q] - toss.size[q]); lying++; }
    x = nx; z = nz;
  }
  assert.ok(lying > 1000 && worst < 0.012, `a lump loses ${worst} m in one frame`);
  // The snow of one lump comes up bit by bit.
  const t = createSnow(), one = createToss(t), k = Math.floor((5 - SNOW.z0) / SNOW.cell) * SNOW.nx + Math.floor((-4 - SNOW.x0) / SNOW.cell);
  one.fling(0.0004, { wide: 0.01, deep: 0.01, high: 0.01 }, { x: -4, y: 0.3, z: 5, yaw: 0 }, 0, 0.1);
  for (let q = 0; q < 120; q++) { const h = t.h.slice(); one.step(dt); for (let c = 0; c < h.length; c += 1) jump = Math.max(jump, t.h[c] - h[c]); }
  assert.ok(jump > 0 && jump < 0.006 && t.h[k] >= 0, `the snow jumps ${jump} m in one frame`);
});

test('every level of the light has its Dev row, and the set, the fog and the flakes read it', () => {
  const src = f => readFileSync(new URL(`../depanneur/src/${f}`, import.meta.url), 'utf8');
  const levels = [...src('light.ts').match(/const LEVEL = \{([^}]+)\}/)[1].matchAll(/(\w+): uniform/g)].map(m => m[1]), bar = src('ui/bar.ts');
  assert.deepEqual(levels, ['street', 'shop', 'sky', 'snow', 'shadow', 'soft', 'density', 'airGlow']);
  for (const k of levels) assert.ok(bar.includes(`level('${k}',`), `${k} has no row`);
  for (const f of ['fog.ts', 'snow/flakes.ts']) for (const k of ['street', 'shop']) assert.ok(src(f).includes(`LEVEL.${k}`), `${f} does not read ${k}`);
  assert.ok(src('sky.ts').includes('LEVEL.sky'));
  for (const k of ['snow', 'density', 'airGlow']) assert.ok(src('fog.ts').includes(`LEVEL.${k}`));
});

test('screen light and wet reflections use the shared rows on WebGPU only', () => {
  const src = f => readFileSync(new URL(`../depanneur/src/${f}`, import.meta.url), 'utf8');
  const bar = src('ui/bar.ts'), view = src('view.ts'), main = src('main.ts');
  assert.match(bar, /moduleRows\('gi', GIV, \(\) => H\.bounce\(\)/);
  assert.match(bar, /readRows\(ui, 'gi', GIV\)/);
  assert.match(src('light.ts'), /GIV.*= fxPreset\('depanneur', 'gi'\)/);
  assert.match(bar, /moduleRows\('ssr', SSR, \(\) => H\.bounce\(\)/);
  assert.match(bar, /readRows\(ui, 'ssr', SSR\)/);
  assert.match(view, /ssr = backend === 'webgpu' && mirror && SSR.amount > 0 \? 'mirror' : 'off'/);
  assert.match(view, /sl\.set\(\{ gi: mode, ssr,.*\}, GIV, SSR\)/);
  for (const f of [view, main]) assert.match(f, /light\(.*backend === 'webgpu' \? 'ssgi' : 'off'\)/);
});
