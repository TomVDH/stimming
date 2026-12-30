// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1 or later.
// Many shared cars on WebGPURenderer: the TSL half of cars() in index.ts. One draw for each part of a model.
// rig-tsl.ts rolls the wheels, leans the body and lights the lamps.
//
//   const C = makeCars(TSL, GPU, { add: o => scene.add(o), room, values, boxes });
//     room: the texture that paint, glass and metal mirror. values: the knobs of VEHICLES_FX.
//     boxes: makeBoxes() of trace.ts, for a toy that traces rays
//   const cabs = C.cars('sedan', 8);
//   cabs.set(matrix, { way, sway, brake, paint, signal }); cabs.done();    // each frame, as in index.ts
//   C.rays(pass);                                                          // once, when all the kinds are made: a ray pass of mirror-tsl.ts
//   C.tune();                                                              // after a change of values
// The rare car is always its close-up model here.
import { blink, CARS, makeCar } from './car.js';
import { capped, rigCar } from './rig-tsl.js';
import { CAR_PAINTS, carPaint, RARE } from './sizes.js';
import { makeMirrorDress } from './mirror-tsl.js';

// These numbers are those of index.ts.
const SEED = 58, CHROME = 0x969a9f, RARE_PAINT = 0x0a4638, DIM = 0.12;
// The tail lamps on the move: car.ts's red at this share.
const TAIL = { r: 0.63 * DIM, g: 0.008 * DIM, b: 0.004 * DIM };

/** Makes the cars of one scene. */
export function makeCars(T, G, { keep = o => o, add, room = null, values, boxes = null }) {
  const { attribute, mat4, min, uniform } = T;
  const uLamps = uniform(0), mirror = makeMirrorDress(T, G), sharp = [];
  const place = mat4(attribute('m0', 'vec4'), attribute('m1', 'vec4'), attribute('m2', 'vec4'), attribute('m3', 'vec4')), lamp = attribute('lamp', 'vec4');
  const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, STREET = CAR_PAINTS.map(p => new G.Color(p.hex));
  /** Takes the values again after a change. */
  const tune = () => { uLamps.value = values.lamps; mirror.uMirror.value = values.mirror; };
  tune();

  /** Makes count cars of one kind. */
  function cars(kind, count) {
    const rare = kind === RARE.kind, paint = rare ? RARE_PAINT : 0xffffff, look = { kind, paint, finish: rare ? 'metal' : 'gloss', seed: SEED, rig: true };
    const car = capped(() => makeCar(keep, { ...look, far: !rare })), { wb, track, length } = car, painted = rare || CARS[kind].steel ? null : car.body;
    // The plain colours, before the node materials take over.
    const parts = car.group.children.map(o => ({ o, was: o.material, painted: o.material === painted }));
    const body = rigCar(T, G, car, { place, lamps: { level: min(uLamps, rare ? 1.3 : 100).mul(lamp.x), stop: lamp.y, turn: lamp.zw, tail: TAIL } });
    if (painted) body.colorNode = attribute('tint', 'vec3');

    const each = n => new G.InstancedBufferAttribute(new Float32Array(n * count), n), spots = new G.InstancedInterleavedBuffer(new Float32Array(16 * count), 16);
    const ride = each(4), tint = each(3), glow = each(4), moving = [spots, ride, tint, glow], side = new G.Vector2();
    for (const a of moving) a.setUsage(G.DynamicDrawUsage);
    let n = 0, drawn = 0;
    const meshes = parts.map(({ o, was }) => {
      o.updateMatrix();
      const own = o.geometry.applyMatrix4(o.matrix), g = keep(new G.InstancedBufferGeometry()), mat = keep(o.material), a = own.attributes;
      const copy = (k, from = a[k]) => g.setAttribute(k, new G.BufferAttribute(from.array, from.itemSize, from.normalized));
      if (own.index) g.setIndex(new G.BufferAttribute(own.index.array, 1));
      for (const k of mat.map ? ['position', 'normal', 'uv'] : mat.vertexColors ? ['position', 'normal', 'color'] : ['position', 'normal']) copy(k);
      // WebGPU takes eight vertex buffers, so hub and axle share one.
      if (a.hub) {
        const both = new G.InterleavedBuffer(new Float32Array(6 * a.hub.count), 6);
        for (let i = 0; i < a.hub.count; i++) both.array.set([a.hub.getX(i), a.hub.getY(i), a.hub.getZ(i), a.axle.getX(i), a.axle.getY(i), a.axle.getZ(i)], 6 * i);
        g.setAttribute('hub', new G.InterleavedBufferAttribute(both, 3, 0));
        g.setAttribute('axle', new G.InterleavedBufferAttribute(both, 3, 3));
      }
      for (let i = 0; i < 4; i++) g.setAttribute(`m${i}`, new G.InterleavedBufferAttribute(spots, 4, 4 * i));
      for (const [k, v] of [['ride', ride], ['tint', tint], ['lamp', glow]]) g.setAttribute(k, v);
      g.instanceCount = 0;
      const m = new G.Mesh(g, mat);
      m.renderOrder = o.renderOrder;
      // The copies spread over the whole road, so one sphere never fits them.
      m.frustumCulled = false;
      if (mat.isMeshStandardNodeMaterial) {
        mat.envMap = room;
        m.receiveShadow = true;
        // The small parts lie on the body or under it.
        m.castShadow = !mat.transparent && !!a.hub && a.position.count > 150 && was.color.getHex() !== CHROME;
        mirror.dress(mat);
        // Clear covers mirror nothing sharp. The rare car has many small mirrors, so only its paint takes rays.
        if (!mat.transparent && (!rare || mat === body)) sharp.push(m);
      }
      add(m);
      return m;
    });

    if (boxes) {
      // Rays meet the rare car's far model, so the traced picture stays cheap.
      const far = rare ? capped(() => makeCar(keep, { ...look, far: true })).group.children : null;
      const seen = far ? far.map(o => { o.updateMatrix(); return { geometry: o.geometry.applyMatrix4(o.matrix), was: o.material, painted: false }; }) : parts.map(({ o, was, painted: p }) => ({ geometry: o.geometry, was, painted: p }));
      boxes.add(seen.filter(q => q.was.isMeshStandardMaterial).map(({ geometry, was, painted: own }) => ({
        mesh: { geometry, material: was, instanceMatrix: spots, instanceColor: own ? tint : null, get count() { return drawn; } }, paint: own,
        casts: !was.transparent && geometry.attributes.hub && geometry.attributes.position.count > 150 && was.color.getHex() !== CHROME ? Infinity : 0,
      })), { of: ride, at: 1 });
    }
    return {
      length, wb, track, meshes,
      set(m, { way, sway, brake, paint: own, signal = 'off', dark = false }) {
        m.toArray(spots.array, 16 * n);
        ride.setXYZW(n, way, sway.y, sway.pitch, sway.roll);
        // No two cars blink in step.
        blink(side, signal, performance.now() / 1000 + 0.37 * n, calm);
        glow.setXYZW(n, dark ? 0 : 1, brake && !dark ? 1 : 0, side.x, side.y);
        (typeof own === 'number' ? STREET[carPaint(own)] : own).toArray(tint.array, 3 * n++);
      },
      done() {
        drawn = n;
        for (const m of meshes) m.geometry.instanceCount = n;
        for (const a of moving) a.needsUpdate = true;
        n = 0;
      },
    };
  }
  return {
    cars, tune,
    /** Gives the cars that mirror sharply to a ray pass of mirror-tsl.ts. */
    rays(pass) { for (const m of sharp) pass.add(m); mirror.read(pass); },
  };
}
