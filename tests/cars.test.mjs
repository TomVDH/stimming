import test from 'node:test';
import assert from 'node:assert/strict';

// The contact patch and the number plate paint a canvas; here they paint nothing.
const INK = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 0 }) : () => {} });
globalThis.document ??= { createElement: () => ({ getContext: () => INK }) };
const { CARS, FINISHES, makeCabin, makeCar } = await import('../shared/vehicles/car.ts');
const { CAR } = await import('../shared/vehicles/sizes.ts');

const SHADER = { vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <emissivemap_fragment>' };
/** The mesh materials of a car, each with its patched shader. */
const parts = o => makeCar(x => x, o).group.children.map(({ material: m }) => {
  const s = { uniforms: {}, ...SHADER };
  m.onBeforeCompile(s, null);
  return { key: m.customProgramCacheKey(), s };
});

test('a car has no lamp light until a toy asks for it', () => {
  for (const kind of Object.keys(CARS)) for (const { s } of parts({ kind, rig: true })) {
    assert.ok(!('carLamps' in s.uniforms));
    // The close-up sedan's materials have shader parts of their own.
    if (kind !== 'compact') assert.equal(s.fragmentShader, SHADER.fragmentShader);
    assert.ok(!s.fragmentShader.includes('totalEmissiveRadiance'));
  }
});

test('lamps light the headlamps and the tail lamps only, at the caller\'s strength', () => {
  for (const kind of Object.keys(CARS)) {
    const lamps = { value: 2 }, lit = parts({ kind, rig: true, lamps }).filter(p => 'carLamps' in p.s.uniforms);
    // The close-up sedan lights six materials and its halos.
    if (kind === 'compact') { assert.equal(lit.length, 7); assert.ok(lit.every(p => p.s.uniforms.carLamps === lamps)); continue; }
    assert.deepEqual(lit.map(p => p.key).sort(), ['car-rig-head', 'car-rig-tail']);
    for (const { s, key } of lit) {
      assert.equal(s.uniforms.carLamps, lamps);
      assert.match(s.fragmentShader, /totalEmissiveRadiance \+=/);
      // Only the tail lamps have a stop lamp.
      assert.equal(s.fragmentShader.includes('smoothstep( 0.3, 0.5, vGlow )'), key === 'car-rig-tail', key);
      // Each lamp holds an indicator: over a width, or under a height.
      const [side, foot] = s.uniforms.carBlink.value.toArray();
      assert.match(s.vertexShader, /attribute vec2 turn;/);
      assert.ok((side > 0.3 && side < 1.1) !== (foot > 0.3 && foot < 1.5), `${kind}: ${side}, ${foot}`);
      assert.match(s.vertexShader, /rigPlace/);
    }
  }
});

/** The attributes of a car's body mesh, and the triangles of the whole car. */
const built = o => {
  const list = makeCar(x => x, o).group.children.map(m => m.geometry);
  return { list, count: list.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0) };
};

test('the curved body keeps the size and the triangle budget', () => {
  for (const [kind, { L, W, H }] of Object.entries(CAR)) for (const far of [false, true]) {
    const { list, count } = built({ kind, far, round: true });
    // The compact sedan has a near body of its own, for a close look. Few toys draw more than one.
    assert.ok(count < (far ? 2000 : kind === 'compact' ? 260000 : 6000), `${kind}, far ${far}: ${count} triangles`);
    const { position: p } = list[0].attributes, reach = [0, 0, 0], ends = [Infinity, -Infinity];
    for (let i = 0; i < p.count; i++) { ends[0] = Math.min(ends[0], p.getX(i)); ends[1] = Math.max(ends[1], p.getX(i)); }
    for (let i = 0; i < p.count; i++) [p.getX(i), p.getY(i), p.getZ(i)].forEach((v, a) => { reach[a] = Math.max(reach[a], Math.abs(v)); });
    assert.ok(Math.abs(ends[1] - ends[0] - L) < 0.1 && Math.abs(reach[0] - L / 2) < 0.07, `${kind} length`);
    assert.ok(Math.abs(reach[1] - H) < 0.05, `${kind} height`);
    // The mirrors stand out past the sides.
    assert.ok(reach[2] >= W / 2 - 0.02 && reach[2] < W / 2 + 0.2, `${kind} width`);
  }
});

test('the curved body has no broken point, and its faces look out', () => {
  for (const kind of Object.keys(CARS)) for (const far of [false, true]) {
    const { list } = built({ kind, far, round: true });
    for (const g of list) for (const { array } of Object.values(g.attributes)) assert.ok(array.every(Number.isFinite), `${kind}, far ${far}`);
    const { position: { array: p }, normal: { array: n } } = list[0].attributes;
    let wrong = 0;
    for (let t = 0; t < p.length; t += 9) {
      const u = [0, 1, 2].map(i => p[t + 3 + i] - p[t + i]), v = [0, 1, 2].map(i => p[t + 6 + i] - p[t + i]);
      const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], area = Math.hypot(...f) / 2;
      // A sliver at an arch stands across the side. It has no clear direction.
      if (area > 0.001 && [0, 1, 2].every(k => f[0] * n[t + 3 * k] + f[1] * n[t + 3 * k + 1] + f[2] * n[t + 3 * k + 2] < -0.3 * 2 * area)) wrong++;
    }
    assert.equal(wrong, 0, `${kind}, far ${far}`);
  }
});

test('the pickup has an open bed with a floor over its wheels', () => {
  for (const far of [false, true]) {
    const { list } = built({ kind: 'pickup', far }), top = [0, 0];
    // The highest painted and dark points over the middle of the bed.
    list.slice(0, 2).forEach((g, k) => {
      const { array: p } = g.attributes.position;
      for (let t = 0; t < p.length; t += 9) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.slice(t, t + 9), x = -1.8, z = 0.1;
        const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        if (Math.abs(d) < 1e-9) continue;
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
        if (u >= 0 && v >= 0 && u + v <= 1) top[k] = Math.max(top[k], u * ay + v * by + (1 - u - v) * cy);
      }
    });
    const floor = Math.max(...top);
    assert.ok(floor > 2 * CAR.pickup.r && floor < 1, `far ${far}: ${floor}`);
  }
});

test('the covered pickup has a painted roof over its bed', () => {
  for (const far of [false, true]) {
    const { array: p } = built({ kind: 'covered', far }).list[0].attributes.position;
    let top = 0;
    for (let i = 0; i < p.length; i += 3) if (p[i] < -1.2 && p[i] > -2.5) top = Math.max(top, p[i + 1]);
    // The cover stays under the cab's roof.
    assert.ok(top > 1.75 && top < CAR.covered.H, `far ${far}: ${top}`);
  }
});

test('the reworked sedan and hatchback change the curved body only', () => {
  const size = o => { const { length, width, height, wb } = makeCar(x => x, o); return [length, width, height, wb]; };
  // The toys have the old body, so its triangle count stays.
  for (const [kind, old] of [['sedan', 5602], ['hatch', 5568]]) {
    assert.deepEqual(size({ kind, round: true }), size({ kind }));
    assert.equal(built({ kind }).count, old);
  }
});

test('the estate is a sedan with its roof over the boot', () => {
  assert.deepEqual([CAR.estate.L, CAR.estate.W, CAR.estate.wb], [CAR.sedan.L, CAR.sedan.W, CAR.sedan.wb]);
  // The highest painted point over the boot.
  const high = kind => {
    const { array: p } = built({ kind, round: true }).list[0].attributes.position;
    let top = 0;
    for (let i = 0; i < p.length; i += 3) if (p[i] < -1.8) top = Math.max(top, p[i + 1]);
    return top;
  };
  assert.ok(high('estate') > 1.4 && high('sedan') < 1.1);
});

test('a driver sees over the dash of each car, from inside it', () => {
  for (const kind of Object.keys(CARS)) for (const round of [false, true]) {
    const { eye, geometry } = makeCabin({ kind, round }), { array: p } = geometry.attributes.position, { H, L, W } = CAR[kind];
    assert.ok(eye.y < H - 0.2 && Math.abs(eye.z) < W / 2 - 0.3 && Math.abs(eye.x) < L / 2 - 0.8, kind);
    let ahead = 0;
    for (let i = 0; i < p.length; i += 3) {
      assert.ok(p[i + 1] < H && Math.abs(p[i + 2]) < W / 2 && Math.abs(p[i]) < L / 2, `${kind}: ${[p[i], p[i + 1], p[i + 2]]}`);
      if (p[i] > eye.x + 0.6) ahead = Math.max(ahead, p[i + 1]);
    }
    assert.ok(ahead > 0.8 && ahead < eye.y - 0.05, `${kind}: the dash is ${ahead} m high, the eye ${eye.y} m`);
  }
});

test('a finish changes the painted body only, and steel takes none', () => {
  const body = o => makeCar(x => x, o).body, key = o => body(o).customProgramCacheKey();
  assert.deepEqual(Object.keys(FINISHES), ['gloss', 'metal', 'pearl']);
  for (const more of [{}, { rig: true }]) {
    assert.equal(key({ finish: 'gloss', ...more }), key(more));
    assert.equal(new Set(['gloss', 'metal', 'pearl'].map(finish => key({ finish, ...more }))).size, 3);
    // The shader still has the rig, and the finish once.
    for (const finish of ['metal', 'pearl']) {
      const s = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <lights_physical_fragment>' };
      body({ finish, ...more }).onBeforeCompile(s);
      assert.equal(s.vertexShader.includes('rigTurn'), !!more.rig);
      assert.equal(s.vertexShader.includes('vFlake = position;'), finish === 'metal');
      assert.equal(s.fragmentShader.split(finish === 'metal' ? 'material.diffuseColor = tint' : '= pearl(').length, 2);
    }
  }
  assert.equal(key({ kind: 'clown', finish: 'pearl' }), key({ kind: 'clown' }));
});

test('an electric car has a light bar across each end', () => {
  for (const kind of ['evhatch', 'evsedan']) {
    const { list } = built({ kind, rig: true }), at = {};
    // The lamps are the only parts of the bright metal and of the red that stand on the body.
    makeCar(x => x, { kind, rig: true }).group.children.forEach((o, i) => { at[o.material.color.getHexString()] = list[i].attributes; });
    for (const [hex, way] of [['969a9f', 1], ['5a0d0a', -1]]) {
      const { position: p, hub } = at[hex], zs = [];
      for (let i = 0; i < p.count; i++) if (hub.getY(i) === 0) { assert.ok(way * p.getX(i) > 1.8, hex); zs.push(p.getZ(i)); }
      zs.sort((a, b) => a - b);
      // No gap in the middle: a point stands at z 0.
      assert.ok(zs[0] < -0.7 && zs.at(-1) > 0.7 && zs.some(z => Math.abs(z) < 0.01), hex);
    }
  }
});

test('the SUV has dark strips on its side, and stands taller than the estate', () => {
  assert.ok(CAR.suv.H > CAR.estate.H && CAR.suv.r > CAR.estate.r);
  for (const far of [false, true]) {
    // Dark points over the tyre, outside the painted side.
    const { array: p } = built({ kind: 'suv', far }).list[1].attributes.position, over = [];
    for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i] - CAR.suv.wb / 2) < 0.1 && p[i + 1] > 2 * CAR.suv.r + 0.05 && p[i + 1] < 0.9) over.push(p[i + 2]);
    assert.ok(Math.max(...over) > CAR.suv.W / 2 - 0.03 && Math.min(...over) < 0.03 - CAR.suv.W / 2, `far ${far}`);
  }
});

test('the small hatchback is the shortest car, and taller than the hatchback', () => {
  assert.equal(Math.min(...Object.values(CAR).map(c => c.L)), CAR.small.L);
  assert.ok(CAR.small.H > CAR.hatch.H);
});

test('a clown drives the clown truck, and its steel takes no paint', () => {
  assert.deepEqual(Object.keys(CARS).filter(k => CARS[k].steel), ['clown']);
  for (const far of [false, true]) for (const kind of Object.keys(CARS)) {
    const { group, body } = makeCar(x => x, { kind, far, rig: true, paint: 0xff0000 }), heads = group.children.filter(o => o.geometry.attributes.color);
    // The compact sedan's lamps and grille have colours of their own. Near, so do its metals, its glass covers, its old plastic, its ribbed lamps and its cabin cloth.
    assert.equal(heads.length, kind === 'clown' ? 1 : kind === 'compact' ? (far ? 1 : 7) : 0, `${kind}, far ${far}`);
    assert.equal(body.color.getHex() === 0xff0000, kind !== 'clown', kind);
    if (kind !== 'clown') continue;
    heads[0].geometry.computeBoundingBox();
    const { min, max } = heads[0].geometry.boundingBox;
    // The head stands out of the left window, and sits behind the glass too.
    assert.ok(min.z < -CAR.clown.W / 2 - 0.1 && max.z > -CAR.clown.W / 2 + 0.1);
    assert.equal(heads[0].material.customProgramCacheKey(), 'car-rig');
  }
});

test('only the first three kinds have the old body too', () => assert.deepEqual(Object.keys(CARS).filter(k => !CARS[k].single), ['sedan', 'hatch', 'van']));

test('lamps need the rig', () => assert.throws(() => makeCar(x => x, { lamps: { value: 1 } }), RangeError));

test('the close-up sedan has its glass, and every part of its wheel is a closed shell', async () => {
  const { compactBody } = await import('../shared/vehicles/compact.ts'), { compactWheel } = await import('../shared/vehicles/compactwheel.ts');
  const p = compactBody().find(([coat]) => coat === 'glass')[1].attributes.position.array, area = i => { const [a, b, c] = [0, 3, 6].map(k => p.slice(i + k, i + k + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]); return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; };
  let front = 0;
  for (let i = 0; i < p.length; i += 9) if (p[i] > 0.15 && p[i + 1] > 0.9 && Math.abs(p[i + 2]) < 0.6) front += area(i);
  assert.ok(front > 0.7 && front < 1.2, `windscreen: ${front} square metres`);
  // Each edge has as many faces one way as the other way.
  const edges = new Map();
  for (const [, g] of compactWheel()) {
    const { array: q } = g.attributes.position, key = i => [0, 1, 2].map(k => Math.round(q[i + k] * 1e6)).join();
    for (let i = 0; i < q.length; i += 9) { const c = [key(i), key(i + 3), key(i + 6)]; for (let k = 0; k < 3; k++) { const e = `${c[k]}|${c[(k + 1) % 3]}`; edges.set(e, (edges.get(e) ?? 0) + 1); } }
  }
  for (const [e, n] of edges) assert.equal(edges.get(e.split('|').reverse().join('|')), n, `open edge ${e}`);
});

test('a rigged car marks its lamps for WebGPU, with the indicator\'s place in each', () => {
  // The close-up sedan has lamps of its own.
  for (const kind of Object.keys(CARS).filter(k => k !== 'compact')) {
    const { group } = makeCar(x => x, { kind, rig: true, round: true });
    const lamps = group.children.filter(o => o.material.userData.lamp);
    assert.deepEqual(lamps.map(o => o.material.userData.lamp).sort(), ['head', 'tail'], kind);
    for (const { geometry: g } of lamps) {
      const { hub, position } = g.attributes;
      let wide = 0, low = 0, body = 0;
      for (let i = 0; i < hub.count; i++) {
        // A wheel's point keeps its hub: its height is over 0.
        if (hub.getY(i)) continue;
        body++;
        // The place is the same in all body points: out from a |z|, or under a height.
        if (hub.getX(i) < 100) { wide++; assert.ok(hub.getX(i) > 0.3 && hub.getZ(i) === -1e3, kind); }
        else { low++; assert.ok(hub.getZ(i) > 0.3 && hub.getZ(i) < 2, kind); }
      }
      assert.ok(body > 0 && (wide === body || low === body), kind);
      // Some of the lamp is the indicator, and some is not.
      const on = i => Math.abs(position.getZ(i)) >= hub.getX(i) || position.getY(i) <= hub.getZ(i);
      const lit = [...Array(hub.count).keys()].filter(i => !hub.getY(i) && on(i)).length;
      assert.ok(lit > 0 && lit < body, `${kind}: ${lit} of ${body}`);
    }
  }
});

test('the close-up sedan marks each lamp material with its part', () => {
  const { group } = makeCar(x => x, { kind: 'compact', rig: true });
  const marks = new Set(group.children.map(o => o.material.userData.lamp).filter(Boolean));
  assert.deepEqual([...marks].sort(), ['amber', 'back', 'cover', 'mirror', 'signal', 'white']);
  // Its simple model has the plain lamps.
  const far = makeCar(x => x, { kind: 'compact', rig: true, far: true }).group.children.map(o => o.material.userData.lamp).filter(Boolean);
  assert.deepEqual([...new Set(far)].sort(), ['head', 'tail']);
});
