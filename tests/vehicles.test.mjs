import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// The contact patch and the number plate paint a canvas; here they paint nothing.
const INK = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 0 }) : () => {} });
globalThis.document ??= { createElement: () => ({ getContext: () => INK }) };
const { Box3, Color, Matrix4 } = await import('three');
const { makeVehicles, VEHICLES } = await import('../shared/vehicles/index.ts');
const { BUS, CAR, COACH, LONG, RARE, rareCar, SHIPS, TRAINS } = await import('../shared/vehicles/sizes.ts');
const { VEHICLES_FX } = await import('../shared/vehicles/vehicles-fx.ts');

const world = (extra = {}) => {
  const meshes = [], dressed = [];
  return { meshes, dressed, V: makeVehicles({ keep: o => o, add: o => meshes.push(o), room: null, dress: (_m, part) => dressed.push(part), ...extra }) };
};
const box = meshes => meshes.reduce((b, m) => b.union(new Box3().setFromBufferAttribute(m.geometry.attributes.position)), new Box3());
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not ${b}`);

test('each vehicle is as long as its size says, from bumper to bumper', () => {
  for (const [id, { family, long, bodies }] of Object.entries(VEHICLES)) {
    const { V, meshes } = world();
    if (family === 'car') { assert.equal(V.cars(id, 1).length, long); continue; }
    let front = -Infinity, rear = Infinity;
    for (const { body, at, back } of bodies) {
      const first = meshes.length;
      V.body(body, 1);
      const { min, max } = box(meshes.slice(first));
      front = Math.max(front, (back ? -min.x : max.x) - at);
      rear = Math.min(rear, (back ? -max.x : min.x) - at);
    }
    // A coupler or a mirror stands out past the bumper.
    near(front, 0, 0.3, `${id} front`);
    near(rear, -long, 0.3, `${id} rear`);
  }
});

test('the bodies of a train meet: each joint is as wide as its gap', () => {
  for (const [id, { cars, gap }] of Object.entries(TRAINS)) {
    const { bodies } = VEHICLES[id];
    for (let i = 1; i < cars.length; i++) near(bodies[i].at - bodies[i - 1].at, (cars[i].long + cars[i - 1].long) / 2 + gap, 1e-9, `${id} ${i}`);
    if (cars.length > 1) assert.equal(cars.at(-1).back, true, `${id}: the last car faces the rear`);
  }
});

test('the door leaves stand where the sizes put the doors', () => {
  const at = body => {
    const { V, meshes } = world();
    V.body(body, 1);
    const { position, aLeaf } = meshes[0].geometry.attributes, xs = [];
    for (let i = 0; i < position.count; i++) if (aLeaf.getX(i)) xs.push(position.getX(i));
    return xs;
  };
  for (const { cars } of Object.values(TRAINS)) for (const { body, doors, back } of cars) {
    if (back) continue;
    const xs = at(body);
    for (const x of xs) assert.ok(doors.some(d => Math.abs(d - x) < 0.7), `${body}: a leaf at ${x}`);
    for (const d of doors) assert.ok(xs.some(x => Math.abs(d - x) < 0.1), `${body}: no leaf at ${d}`);
  }
  const bus = at('cityBus');
  for (const d of BUS.doors.bus) assert.ok(bus.some(x => Math.abs(BUS.front - d - x) < 0.1), `bus: no leaf at ${d}`);
  for (const [id, { doors }] of [['trolley', COACH.solo], ['trolleyBendy', COACH.bendy], ['rapid', COACH.bendy]]) {
    const xs = VEHICLES[id].bodies.flatMap(b => at(b.body).map(x => b.at - x));
    for (const d of doors) assert.ok(xs.some(x => Math.abs(d - x) < 0.1), `${id}: no leaf at ${d}`);
    for (const x of xs) assert.ok(doors.some(d => Math.abs(d - x) < 0.7), `${id}: a leaf at ${x}`);
  }
});

test('a bus leans on its springs, and its wheels stay on the road', () => {
  for (const { family, bodies } of Object.values(VEHICLES)) for (const { body } of bodies) {
    const { V, meshes } = world(), b = V.body(body, 2), { aLeaf, aSway, position } = meshes[0].geometry.attributes;
    let low = 0;
    for (let i = 0; i < aLeaf.count; i++) if (aLeaf.getZ(i) < 0) { low++; assert.ok(position.getY(i) < 1, `${body}: a wheel point at ${position.getY(i)}`); }
    assert.equal(low > 0, family === 'bus', body);
    b.set(new Matrix4(), { sway: { y: 0.01, pitch: 0.02, roll: 0.03 } });
    b.set(new Matrix4());
    [0.01, 0.02, 0.03, 0, 0, 0].forEach((v, i) => near(aSway.array[i], v, 1e-6, body));
  }
});

test('a pantograph touches its wire, and a toy can pass its own height', () => {
  for (const [body, wire] of [['tramMid', TRAINS.tram.wire], ['trainMid', TRAINS.train.wire], ['icLoco', TRAINS.ic.wire], ['hstPower', TRAINS.hst.wire], ['redPower', TRAINS.hstRed.wire], ['bluePower', TRAINS.hstBlue.wire], ['doubleMid', TRAINS.double.wire]]) {
    for (const own of [undefined, wire + 0.3]) {
      const { V, meshes } = world();
      V.body(body, 1, { wire: own });
      near(box(meshes).max.y, own ?? wire, 0.011, body);
    }
  }
});

test('the red HST is 200.19 m long, and its trailers share their bogies', () => {
  const { cars } = TRAINS.hstRed, { long, bodies } = VEHICLES.hstRed;
  near(long, 200.19, 0.001, 'the train');
  // Each body's two bogies, from the train's front. A body that faces the rear has them the other way round.
  const bogies = i => cars[i].bogies.map(x => bodies[i].at + (cars[i].back ? x : -x)).sort((a, b) => a - b);
  for (let i = 1; i < 8; i++) near(bogies(i)[1], bogies(i + 1)[0], 0.001, `the joint behind body ${i}`);
  for (const [i, j] of [[0, 1], [8, 9]]) assert.ok(bogies(j)[0] - bogies(i)[1] > 3, 'a power car has its own bogies');
});

test('the blue HST is 398.92 m long: sixteen cars, each on its own two bogies', () => {
  const { cars } = TRAINS.hstBlue, { long } = VEHICLES.hstBlue;
  assert.equal(cars.length, 16);
  near(long, 398.92, 0.001, 'the train');
  cars.forEach((c, i) => {
    near(c.bogies[0] - c.bogies[1], 17.375, 0.001, `the bogies of body ${i}`);
    assert.ok(c.doors.length > 0 && c.doors.every(x => Math.abs(x) + 0.45 < c.long / 2), `body ${i} holds its doors`);
    // The rear half mirrors the front half.
    assert.equal(c.body, cars[15 - i].body);
    assert.equal(!!c.back, i > 7);
  });
});

test('the ferry has two equal ends, floats at height 0, and is as wide as its size', () => {
  const { V, meshes } = world(), { wide, high, doors, floor } = SHIPS.ferry;
  V.body('ferry', 1);
  const { min, max } = box(meshes), { position, aLeaf } = meshes[0].geometry.attributes, xs = [];
  near(max.x, -min.x, 0.01, 'the ends');
  // The tyres hang out over the edge.
  near(max.z - min.z, wide, 0.4, 'the width');
  near(max.y, high, 0.1, 'the mast');
  assert.ok(min.y < -1 && floor > 1);
  for (let i = 0; i < position.count; i++) if (aLeaf.getX(i)) xs.push([position.getX(i), Math.abs(aLeaf.getX(i))]);
  for (const d of doors) assert.ok(doors.includes(-d) && xs.some(([x]) => Math.abs(d - x) < 0.1), `no leaf at ${d}`);
  // A leaf slides, so its way stays under that of a leaf that swings.
  assert.ok(xs.every(([x, way]) => way < 1.5 && doors.some(d => Math.abs(d - x) < 0.95)));
  assert.ok(meshes.reduce((sum, m) => sum + m.geometry.attributes.position.count / 3, 0) < 20000);
});

test('a ship has its own paint and glass when the toy gives the surfaces, and no other body changes', async () => {
  const { ShaderLib } = await import('three'), { makeSurfacesGL } = await import('../shared/surfaces-gl.ts'), source = readFileSync(new URL('../shared/surfaces-gl.ts', import.meta.url), 'utf8');
  assert.equal(typeof makeSurfacesGL, 'function');
  const surfaces = { glsl: '/*tiles*/', marine: '/*marine*/', u: { sfRelief: { value: null } } }, open = { isTexture: true }, { V, meshes, dressed } = world({ surfaces, open });
  V.body('cityBus', 1);
  V.body('ferry', 1);
  V.body('trainCab', 1);
  // The bus and the train share their two; the ship has two of its own, and the toy dresses them too.
  assert.equal(new Set(meshes.map(m => m.material)).size, 4);
  assert.deepEqual(dressed, ['body', 'glass', 'shadow', 'body', 'glass']);
  const [bus, , paint, glass, train] = meshes;
  assert.ok(!bus.geometry.attributes.aSkin && !train.geometry.attributes.aSkin && paint.geometry.attributes.aSkin);
  assert.ok(paint.material.isMeshPhysicalMaterial && paint.material.envMap === open && bus.material.envMap !== open);
  assert.equal(new Set([bus, paint, glass].map(m => m.material.customProgramCacheKey())).size, 3);
  for (const m of [paint.material, glass.material]) {
    const { vertexShader, fragmentShader } = ShaderLib.physical, s = { uniforms: {}, vertexShader, fragmentShader };
    m.onBeforeCompile(s);
    // Each patch finds its place in the shader of this three.js.
    for (const part of ['ownView(', 'vOwnP = position', '/*marine*/']) assert.ok((s.vertexShader + s.fragmentShader).includes(part), part);
    for (const part of m === paint.material ? ['vSkin = aSkin', 'sfHull(', 'material.clearcoat *= ownCoat', 'clearcoatNormal = ownGloss', 'metalnessFactor = vSkin'] : ['ownShine', 'indirectSpecular *= 1.8']) assert.ok((s.vertexShader + s.fragmentShader).includes(part), part);
    assert.equal(s.uniforms.uDamp, V.damp);
  }
  for (const f of ['sfHull', 'sfTide', 'sfAlloy', 'sfGrip', 'sfRubber', 'sfDamp']) assert.ok(new RegExp(`(Surf|void) ${f}\\(`).test(source), f);
  // Without the surfaces it keeps plain paint.
  const plain = world();
  plain.V.body('ferry', 1);
  assert.ok(!plain.meshes[0].geometry.attributes.aSkin && !plain.meshes[0].material.isMeshPhysicalMaterial);
});

test('the commuter train is as long as published, and all its doors have a low step', () => {
  const { cars, gap, floor } = TRAINS.commuter;
  near(cars[0].long + gap, 25.91, 0.001, 'a coach with its couplers');
  near(cars.at(-1).long + gap, 17.86, 0.001, 'the locomotive with its couplers');
  assert.ok(floor < 0.5 && cars.slice(0, -1).every(c => c.doors.length === 2));
  for (const body of new Set(cars.map(c => c.body))) {
    const { V, meshes } = world();
    V.body(body, 1);
    const { min, max } = box(meshes);
    near(max.z - min.z, 3, 0.25, `${body} width`);
    assert.ok(max.y > 4.4 && max.y < 4.95 && min.y >= -0.01, `${body}: ${min.y} to ${max.y}`);
    assert.ok(meshes.reduce((sum, m) => sum + m.geometry.attributes.position.count / 3, 0) < 14000, body);
  }
});

test('the first metro car is 12.7 m with its couplers, and its pairs couple back to back', () => {
  const { cars, gap, floor } = TRAINS.firstMetro;
  near(cars[0].long + gap, 12.7, 0.001, 'a car with its couplers');
  assert.equal(floor, TRAINS.metro.floor);
  assert.deepEqual(cars.map(c => !!c.back), [false, true, false, true]);
  const { V, meshes } = world();
  V.body('firstMetroCar', 1);
  const { min, max } = box(meshes);
  near(max.z - min.z, 2.5, 0.1, 'the width');
  near(max.y, 3.12, 0.06, 'the height');
  // Each bogie stands under the body, and no door stands over one.
  for (const x of cars[0].bogies) {
    assert.ok(Math.abs(x) + 1.3 < cars[0].long / 2);
    assert.ok(cars[0].doors.every(d => Math.abs(d - x) > 0.5));
  }
});

test('the light train is as big as published, and one car of a pair reaches the wire', () => {
  const { cars, gap, floor, wire } = TRAINS.lightTrain;
  near(cars[0].long + gap, 19.05, 0.001, 'a car with its couplers');
  assert.deepEqual(cars.map(c => !!c.back), [false, true]);
  // The platforms of its toy stand 1.2 m over the rails, and its ceiling hangs at 4.85 m.
  assert.equal(floor, 1.2);
  assert.ok(wire <= 4.5);
  for (const [body, high] of [['lightCab', wire], ['lightMate', 4]]) {
    const { V, meshes } = world();
    V.body(body, 1);
    const { min, max } = box(meshes);
    near(max.z - min.z, 2.94, 0.12, `${body} width`);
    near(max.y, high, 0.06, `${body} height`);
    assert.ok(min.y >= -0.01, `${body}: ${min.y}`);
    assert.ok(meshes.reduce((sum, m) => sum + m.geometry.attributes.position.count / 3, 0) < 17500, body);
  }
  // A lower wire takes the pantograph down with it.
  const { V, meshes } = world();
  V.body('lightCab', 1, { wire: 4.3 });
  near(box(meshes).max.y, 4.3, 0.02, 'the pantograph');
});

test('the intercity train is as big as published, and has a cab at each end', () => {
  const { cars, gap, floor } = TRAINS.corridor;
  near(cars[0].long + gap, 21.793, 0.001, 'the locomotive with its couplers');
  for (const c of cars.slice(1)) near(c.long + gap, 25.908, 0.001, 'a coach with its couplers');
  assert.deepEqual(cars.map(c => c.body), ['corridorLoco', ...Array(4).fill('corridorCoach'), 'corridorCab']);
  near(floor, 1.296, 0.01, 'the floor');
  for (const [body, wide, high] of [['corridorLoco', 3.048, 4.43], ['corridorCoach', 3.2, 4.27], ['corridorCab', 3.2, 4.27]]) {
    const { V, meshes } = world();
    V.body(body, 1);
    const { min, max } = box(meshes);
    // The mirrors of a cab stand out on both sides.
    near(max.z - min.z, body === 'corridorCoach' ? wide : wide + 0.4, 0.06, `${body} width`);
    near(max.y, high, 0.05, `${body} height`);
    assert.ok(min.y >= -0.01, `${body}: ${min.y}`);
    assert.ok(meshes.reduce((sum, m) => sum + m.geometry.attributes.position.count / 3, 0) < 13500, body);
  }
  // The two fronts are one shape: white lamps and red lamps on both.
  for (const body of ['corridorLoco', 'corridorCab']) {
    const { V, meshes } = world(), lamps = new Set();
    V.body(body, 1);
    const { aFin } = meshes[0].geometry.attributes;
    for (let i = 0; i < aFin.count; i++) lamps.add(aFin.getW(i));
    assert.ok(lamps.has(2) && lamps.has(3), body);
  }
});

test('the trolley poles touch their wire behind their foot', () => {
  for (const own of [undefined, 5]) {
    const { V, meshes } = world();
    V.body('trolleyPoles', 1, { wire: own });
    const { min, max } = box(meshes);
    near(max.y, own ?? COACH.pole.wire, 0.02, 'the shoes');
    near(Math.hypot(min.x, max.y - COACH.pole.pivot), COACH.pole.long, 0.15, 'the poles');
  }
});

test('a body draws two meshes at most, and only the copies that set added', () => {
  for (const { bodies } of Object.values(VEHICLES)) for (const { body } of bodies) {
    const { V, meshes } = world(), b = V.body(body, 3);
    assert.ok(meshes.length <= 2, body);
    b.set(new Matrix4(), { near: 1, leads: false });
    b.set(new Matrix4());
    b.done();
    for (const m of meshes) assert.equal(m.count, 2, body);
    assert.deepEqual([...meshes[0].geometry.attributes.aState.array.slice(0, 6)], [1, 0, 0, 0, 0, 1], body);
    b.done();
    assert.equal(meshes[0].count, 0, body);
  }
});

test('all bodies share three materials, and a toy dresses each one', () => {
  const { V, meshes, dressed } = world();
  assert.deepEqual(dressed, ['body', 'glass', 'shadow']);
  V.body('cityBus', 1);
  V.body('trainCab', 1);
  assert.equal(new Set(meshes.map(m => m.material)).size, 2);
  dressed.length = 0;
  V.cars('sedan', 1);
  assert.equal(dressed.filter(p => p === 'shadow').length, 1);
  assert.equal(dressed.filter(p => p === 'pad').length, 1);
});

test('cars take their paint, and the lamps and springs follow the knobs', () => {
  const values = { ...VEHICLES_FX.defaults, rate: 2 }, { V, meshes } = world({ values }), cars = V.cars('van', 2);
  assert.equal(V.springs.rate, 2);
  values.damp = 0.9;
  V.tune();
  assert.equal(V.springs.damp, 0.9);
  cars.set(new Matrix4(), { way: 3, sway: { y: 0, pitch: 0.1, roll: 0 }, brake: true, paint: new Color(1, 0, 0) });
  cars.done();
  assert.ok(meshes.every(m => m.count === 1));
  assert.deepEqual([...meshes.find(m => m.instanceColor).instanceColor.array.slice(0, 3)], [1, 0, 0]);
  assert.equal(cars.wb, CAR.van.wb);
  assert.equal(LONG.van, CAR.van.L);
});

test('a parked car can have its lamps off, and the others keep theirs', () => {
  const { V, meshes } = world(), cars = V.cars('sedan', 3), m = new Matrix4(), state = { way: 0, sway: { y: 0, pitch: 0, roll: 0 }, paint: new Color(0xffffff) };
  cars.set(m, { ...state, brake: false });
  cars.set(m, { ...state, brake: true, dark: true });
  cars.set(m, { ...state, brake: true });
  cars.done();
  const { glow } = meshes[0].geometry.attributes;
  assert.ok(glow.getX(0) > 0 && glow.getX(1) < 0 && glow.getX(2) > glow.getX(0), [...glow.array].join());
  // The stop lamps show over 0.5, and not under 0.3.
  assert.ok(glow.getX(0) < 0.3 && glow.getX(2) > 0.5, [...glow.array].join());
});

test('a car takes a street paint by a number, or a colour of its own', async () => {
  const { CAR_PAINTS, carPaint } = await import('../shared/vehicles/sizes.ts');
  assert.equal(CAR_PAINTS.reduce((sum, p) => sum + p.share, 0), 100);
  assert.ok(CAR_PAINTS.length >= 16);
  assert.equal(new Set(CAR_PAINTS.map(p => p.id)).size, CAR_PAINTS.length);
  assert.equal(new Set(CAR_PAINTS.map(p => p.hex)).size, CAR_PAINTS.length);
  // The rare car's green is its own.
  assert.ok(!CAR_PAINTS.some(p => p.hex === 0x0a4638));
  assert.deepEqual([carPaint(-1), carPaint(0), carPaint(1), carPaint(2)], [0, 0, CAR_PAINTS.length - 1, CAR_PAINTS.length - 1]);
  // Each paint comes up as often as its share.
  const seen = CAR_PAINTS.map(() => 0);
  for (let i = 0; i < 1000; i++) seen[carPaint((i + 0.5) / 1000)]++;
  assert.deepEqual(seen, CAR_PAINTS.map(p => p.share * 10));
  const { V, meshes } = world(), cars = V.cars('sedan', 2), m = new Matrix4(), state = { way: 0, sway: { y: 0, pitch: 0, roll: 0 }, brake: false };
  cars.set(m, { ...state, paint: 0.999 });
  cars.set(m, { ...state, paint: new Color(1, 0, 0) });
  cars.done();
  const last = new Color(CAR_PAINTS.at(-1).hex), near = a => a.map(x => +x.toFixed(4));
  assert.deepEqual(near([...meshes.find(mesh => mesh.instanceColor).instanceColor.array.slice(0, 6)]), near([last.r, last.g, last.b, 1, 0, 0]));
});

test('every page has the close-up sedan, whatever the roll', () => {
  assert.equal(RARE.odds, 1);
  for (const roll of [0, 0.3, 0.5, 0.999999]) assert.equal(rareCar(roll, ''), 'compact');
  assert.equal(world().V.rare, 'compact');
});

test('each car blinks its own indicators: left, right, both or none', () => {
  const { V, meshes } = world(), cars = V.cars('sedan', 4), m = new Matrix4(), state = { way: 0, sway: { y: 0, pitch: 0, roll: 0 }, paint: new Color(0xffffff), brake: false };
  // A blink starts dark, so the test looks at many times.
  const most = [0, 0, 0, 0, 0, 0, 0, 0], clock = performance.now;
  try {
    for (let t = 0; t < 2000; t += 50) {
      performance.now = () => t;
      cars.set(m, state);
      for (const signal of ['left', 'right', 'both']) cars.set(m, { ...state, signal });
      cars.done();
      const { turn } = meshes[0].geometry.attributes;
      assert.ok(meshes.every(o => o.geometry.attributes.turn === turn));
      turn.array.forEach((v, i) => { most[i] = Math.max(most[i], v); });
    }
  } finally { performance.now = clock; }
  // Left, then right, for each of the four cars.
  assert.deepEqual(most.map(v => v > 0.9), [false, false, true, false, false, true, true, true], most.join());
  assert.ok(most.every(v => v <= 1));
});

test('the rays know where each vehicle stands, and a cell lists the nearest ones first', () => {
  const area = { lo: [-40, -40], hi: [40, 40], floors: [5] }, { V } = world({ mirror: area }), bus = V.body('cityBus', 12), m = new Matrix4();
  for (let i = 0; i < 12; i++) bus.set(m.makeTranslation(0, i === 11 ? 8 : 0, -33 + i * 6));
  bus.done();
  V.boxes.update();
  const { uCopies, uCells } = V.boxes.uniforms, box = uCopies.value.image.data, wide = 24, cells = uCells.value.image, cols = 10, near = 16;
  // The low and the high corner of the bus.
  const [x0, , z0, , x1, y1, z1] = box.slice(16, 24);
  assert.ok(Math.abs(x1 - x0 - BUS.long.bus) < 0.6 && y1 > 2.6 && z1 - z0 > 2.4 && z1 - z0 < 3.4, `${box.slice(16, 24)}`);
  const list = (x, z, level) => { const at = ((level * cols + Math.floor((z + 40) / 8)) * cols + Math.floor((x + 40) / 8)) * near; return [...cells.data.slice(at, at + near)]; };
  const low = list(1, 1, 0), dist = id => Math.abs(box[(id - 1) * wide + 2] - 4);
  assert.ok(low[0] > 0 && !low.includes(12), `${low}`);
  low.filter(Boolean).forEach((id, i, a) => assert.ok(!i || dist(id) >= dist(a[i - 1]) - 1e-6, `${low}`));
  // The bus on the upper floor stands alone there.
  assert.deepEqual(list(1, 33, 1), [12, ...Array(15).fill(0)]);
});

test('a livery changes the colours of a tram, a bus and a subway train, and not their size', () => {
  for (const kind of ['bus', 'bendy', 'tram', 'subway']) for (const body of new Set(VEHICLES[kind].bodies.map(b => b.body))) {
    const [plain, flemish, brussels] = [undefined, 'flemish', 'brussels'].map(livery => {
      const { V, meshes } = world();
      V.body(body, 1, { livery });
      return { size: box(meshes), colours: new Set(Array.from({ length: meshes[0].geometry.attributes.color.count }, (_, i) => meshes[0].geometry.attributes.color.getX(i).toFixed(3))) };
    });
    assert.deepEqual(plain.colours, flemish.colours, `${body}: the default is flemish`);
    if (body !== 'tramFold') assert.ok([...brussels.colours].some(c => !flemish.colours.has(c)), `${body}: no new colour`);
    for (const end of ['min', 'max']) for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(brussels.size[end][k] - plain.size[end][k]) < 0.01, `${body} ${end} ${k}`);
  }
});

test('a parked bicycle casts no shadow, meets no ray, and takes a paint of its own', () => {
  const { V, meshes } = world({ mirror: { lo: [-50, -50], hi: [50, 50], floors: [] } }), b = V.body('cityBike', 3, { parked: true }), blue = new Color(0x2040ff);
  for (const x of [0, 10, 30]) b.set(new Matrix4().setPosition(x, 0, 0), { paint: blue });
  b.done();
  assert.equal(meshes.length, 1);
  const [m] = meshes;
  assert.ok(!m.castShadow && m.frustumCulled && m.count === 3);
  assert.ok(Math.abs(m.instanceColor.getZ(1) - blue.b) < 1e-6);
  assert.ok(m.boundingSphere.radius > 14 && m.boundingSphere.radius < 20, `${m.boundingSphere.radius}`);
  assert.ok(m.geometry.attributes.position.count / 3 < 600, `${m.geometry.attributes.position.count / 3} triangles`);
  const from = world();
  from.V.body('farBike', 1);
  const far = from.meshes[0].geometry.attributes.position.count / 3, [a, z] = [box(meshes), box(from.meshes)];
  assert.ok(far < 240, `${far} triangles from afar`);
  for (const end of ['min', 'max']) for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(a[end][k] - z[end][k]) < 0.05, `${end} ${k}`);
});

test('the build makes every file of the vehicles, so the published page has them all', () => {
  const list = readFileSync(new URL('../tools/build.mjs', import.meta.url), 'utf8').split('\n').find(l => l.includes('shared/vehicles/${f}.ts'));
  for (const f of readdirSync(new URL('../shared/vehicles/', import.meta.url))) if (f.endsWith('.ts')) assert.ok(list.includes(`'${f.slice(0, -3)}'`), `tools/build.mjs leaves out ${f}`);
});

test('the dutch livery changes the colours of the one-floor train, and not its size', () => {
  for (const body of ['trainCab', 'trainMid']) {
    const [plain, flemish, dutch] = [undefined, 'flemish', 'dutch'].map(livery => {
      const { V, meshes } = world();
      V.body(body, 1, { livery });
      return { size: box(meshes), colours: new Set(Array.from({ length: meshes[0].geometry.attributes.color.count }, (_, i) => meshes[0].geometry.attributes.color.getX(i).toFixed(3))) };
    });
    assert.deepEqual(plain.colours, flemish.colours, `${body}: another livery is the plain one`);
    assert.ok([...dutch.colours].some(c => !plain.colours.has(c)), `${body}: no new colour`);
    for (const end of ['min', 'max']) for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(dutch.size[end][k] - plain.size[end][k]) < 0.01, `${body} ${end} ${k}`);
  }
  // The tram has no dutch livery, so it keeps its plain colours.
  const [plain, dutch] = [undefined, 'dutch'].map(livery => {
    const { V, meshes } = world();
    V.body('tramCab', 1, { livery });
    return Array.from(meshes[0].geometry.attributes.color.array).join();
  });
  assert.equal(dutch, plain);
});

test('the rotterdam livery gives the tram, the subway train and the buses their own colours and front, and not another size', () => {
  for (const body of ['tramCab', 'tramHung', 'tramMid', 'subCab', 'subMid', 'cityBus', 'bendyFront', 'bendyRear']) {
    const [plain, own] = [undefined, 'rotterdam'].map(livery => {
      const { V, meshes } = world();
      V.body(body, 1, { livery });
      for (const m of meshes) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite), `${body}: a point is not a number`);
      return { size: box(meshes), colours: new Set(Array.from({ length: meshes[0].geometry.attributes.color.count }, (_, i) => meshes[0].geometry.attributes.color.getX(i).toFixed(3))) };
    });
    assert.ok([...own.colours].some(c => !plain.colours.has(c)), `${body}: no new colour`);
    for (const end of ['min', 'max']) for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(own.size[end][k] - plain.size[end][k]) < 0.02, `${body} ${end} ${k}`);
  }
});
