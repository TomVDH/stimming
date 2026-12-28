// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A 3D gas for WebGPU: the solve of fluid3d.ts in compute, with the same knobs and the same numbers (FLUID3D_FX).
// It only moves the gas. The caller says what flows in, and draws it: billows-tsl.ts, or a march of its own.
// The pressure lives in a buffer and settles in place, so half the passes do the work.
// The module imports no three.js. The toy passes the namespaces that it loads.
//
// Use:
//   const gas = createFluid3D({ THREE, TSL, renderer, cells, cell, boxMin,
//     emit: (v, { P }) => { v.y.addAssign(...); },               // changes the velocity at the world point P
//     dye: ({ d, P, dt, time }) => vec4(...) });                 // d is the dye that flowed in; r smoke, g heat
//   await gas.compile(); gas.step(1 / 60);
// Each hook also gets `noise`, which is fluid3d.ts's vn3(). `cells` along x must be even.
import { FLUID3D_FX } from './fluid3d-fx.js';

// One node for each TSL namespace: a shader can hold the function only once.
const made = new WeakMap();
/** Value noise, 0 to 1, one lump for each unit of p: fluid3d.ts's vn3(). */
export function gasNoise(TSL) {
  if (made.has(TSL)) return made.get(TSL);
  const { Fn, vec3, dot, fract, sin, floor, mix } = TSL;
  const h31 = p => fract(sin(dot(p, vec3(127.1, 311.7, 74.7))).mul(43758.5453));
  const noise = Fn(([p]) => {
    const i = floor(p).toVar(), w = fract(p).toVar(), k = w.mul(w).mul(w.mul(-2).add(3)).toVar(), h = (x, y, z) => h31(i.add(vec3(x, y, z)));
    return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), k.x), mix(h(0, 1, 0), h(1, 1, 0), k.x), k.y), mix(mix(h(0, 0, 1), h(1, 0, 1), k.x), mix(h(0, 1, 1), h(1, 1, 1), k.x), k.y), k.z);
  }).setLayout({ name: 'gasNoise', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });
  made.set(TSL, noise);
  return noise;
}

export function createFluid3D({
  THREE, TSL, renderer, cells, cell, boxMin,
  emit = () => {}, dye,
  // The share of a cell that turbulence and vorticity stir, 0 to 1.
  stuff = s => s.g.mul(0.5).add(s.r).clamp(0, 1),
  // The share of its volume that a cell gains each second, for gas that expands.
  swell = null,
  // How fast the turbulence's noise changes.
  drift = 1,
  values = {},
}) {
  const { Fn, If, vec3, vec4, uvec3, float, uint, uniform, texture3D, storageTexture, textureStore, instancedArray, instanceIndex, max, length, cross } = TSL;
  const [NX, NY, NZ] = cells, COUNT = NX * NY * NZ, NF = vec3(NX, NY, NZ), LOW = vec3(...boxMin);
  if (NX % 2) throw new RangeError('fluid3d-tsl: an even number of cells along x');
  const u = { dt: uniform(1 / 60), time: uniform(0), buoyancy: uniform(0), weight: uniform(0), turbulence: uniform(0), turbFreq: uniform(0), vorticity: uniform(0), damping: uniform(0) };

  const textures = [];
  const volume = name => {
    const t = new THREE.Storage3DTexture(NX, NY, NZ);
    t.name = name;
    t.format = THREE.RGBAFormat;
    t.type = THREE.HalfFloatType;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
    textures.push(t);
    return t;
  };
  const vel = volume('gas velocity'), force = volume('gas velocity, pushed'), curl = volume('gas curl');
  // The two dye grids swap after each step.
  const dyeRead = texture3D(volume('gas dye 1')), dyeWrite = storageTexture(volume('gas dye 2')).toWriteOnly();
  const press = instancedArray(COUNT, 'float'), div = instancedArray(COUNT, 'float');

  const noise = gasNoise(TSL);

  const cellOf = i => uvec3(i.mod(NX), i.div(NX).mod(NY), i.div(NX * NY));
  /** A grid at a cell's middle; past the walls the last cell stands. */
  const F = (t, c, x = 0, y = 0, z = 0) => texture3D(t, vec3(c).add(vec3(x + 0.5, y + 0.5, z + 0.5)).div(NF), 0);
  const kernel = (body, count = COUNT) => Fn(body)().compute(count);

  const curlPass = kernel(() => {
    const c = cellOf(instanceIndex), r = F(vel, c, 1).xyz, l = F(vel, c, -1).xyz, t = F(vel, c, 0, 1).xyz, b = F(vel, c, 0, -1).xyz, f = F(vel, c, 0, 0, 1).xyz, k = F(vel, c, 0, 0, -1).xyz;
    const w = vec3(t.z.sub(b.z).sub(f.y.sub(k.y)), f.x.sub(k.x).sub(r.z.sub(l.z)), r.y.sub(l.y).sub(t.x.sub(b.x))).div(2 * cell).toVar();
    textureStore(curl, c, vec4(w, length(w))).toWriteOnly();
  });

  const pushPass = kernel(() => {
    const c = cellOf(instanceIndex), pc = vec3(c).add(0.5), P = LOW.add(pc.mul(cell)).toVar();
    const v = texture3D(vel, pc.sub(F(vel, c).xyz.mul(u.dt).div(cell)).div(NF), 0).xyz.toVar();
    const s = dyeRead.sample(pc.div(NF)).level(0).toVar(), k = stuff(s).toVar();
    // Heat (g) lifts; the dye (r) weighs, or lifts by a negative weight.
    v.y.addAssign(s.g.mul(u.buoyancy).sub(s.r.mul(u.weight)).mul(u.dt));
    If(k.greaterThan(0.002), () => {
      // Turbulence: a drifting noise field; the projection makes it swirl.
      const q = P.mul(u.turbFreq).add(vec3(0, u.time.mul(-0.7 * drift), u.time.mul(0.23 * drift))).toVar();
      v.addAssign(vec3(noise(q), noise(q.add(17.1)), noise(q.add(41.7))).sub(0.5).mul(u.turbulence).mul(k).mul(u.dt));
      // Vorticity confinement spins small curls back up into rolls.
      const eta = vec3(F(curl, c, 1).w.sub(F(curl, c, -1).w), F(curl, c, 0, 1).w.sub(F(curl, c, 0, -1).w), F(curl, c, 0, 0, 1).w.sub(F(curl, c, 0, 0, -1).w)).toVar();
      v.addAssign(cross(eta.div(length(eta).add(1e-5)), F(curl, c).xyz).mul(u.vorticity).mul(cell).mul(k).mul(u.dt));
    });
    v.mulAssign(max(u.damping.mul(u.dt).oneMinus(), 0));
    emit(v, { P, s, dt: u.dt, time: u.time, noise });
    // The floor is solid; the far walls and the roof let gas out.
    If(c.y.equal(uint(0)), () => { v.y.assign(max(v.y, 0)); });
    textureStore(force, c, vec4(v, 0)).toWriteOnly();
  });

  const divPass = kernel(() => {
    const c = cellOf(instanceIndex), low = c.y.equal(uint(0)).select(F(force, c).y.negate(), F(force, c, 0, -1).y);
    const d = F(force, c, 1).x.sub(F(force, c, -1).x).add(F(force, c, 0, 1).y.sub(low)).add(F(force, c, 0, 0, 1).z.sub(F(force, c, 0, 0, -1).z)).mul(0.5).toVar();
    if (swell) d.subAssign(swell(dyeRead.sample(vec3(c).add(0.5).div(NF)).level(0), { P: LOW.add(vec3(c).add(0.5).mul(cell)), c }).mul(cell));
    div.element(instanceIndex).assign(d);
  });

  // The six neighbours' pressure: zero past the open walls, mirrored at the floor.
  const round = (i, c) => {
    const none = float(0), at = (inside, j) => inside.select(press.element(j), none);
    return {
      r: at(c.x.lessThan(NX - 1), i.add(1)), l: at(c.x.greaterThan(0), i.sub(1)),
      t: at(c.y.lessThan(NY - 1), i.add(NX)), b: c.y.greaterThan(0).select(press.element(i.sub(NX)), press.element(i)),
      f: at(c.z.lessThan(NZ - 1), i.add(NX * NY)), k: at(c.z.greaterThan(0), i.sub(NX * NY)),
    };
  };
  // Red cells, then black ones: each colour reads only the other, so one grid is enough.
  const settle = odd => kernel(() => {
    const j = instanceIndex, y = j.div(NX / 2).mod(NY), z = j.div(NX / 2 * NY), x = j.mod(NX / 2).mul(2).add(y.add(z).add(odd).mod(2));
    const i = x.add(y.mul(NX)).add(z.mul(NX * NY)).toVar(), p = round(i, uvec3(x, y, z).toVar());
    press.element(i).assign(p.r.add(p.l).add(p.t).add(p.b).add(p.f).add(p.k).sub(div.element(i)).div(6));
  }, COUNT / 2);
  const red = settle(0), black = settle(1);

  const projectPass = kernel(() => {
    const c = cellOf(instanceIndex).toVar(), p = round(instanceIndex, c);
    const v = F(force, c).xyz.sub(vec3(p.r.sub(p.l), p.t.sub(p.b), p.f.sub(p.k)).mul(0.5)).toVar();
    If(c.y.equal(uint(0)), () => { v.y.assign(max(v.y, 0)); });
    textureStore(vel, c, vec4(v, 0)).toWriteOnly();
  });

  const dyePass = kernel(() => {
    const c = cellOf(instanceIndex), pc = vec3(c).add(0.5), P = LOW.add(pc.mul(cell)).toVar(), v = F(vel, c).xyz.toVar();
    const d = dyeRead.sample(pc.sub(v.mul(u.dt).div(cell)).div(NF)).level(0).toVar();
    textureStore(dyeWrite, c, dye({ d, P, v, pc, dt: u.dt, time: u.time, noise })).toWriteOnly();
  });

  const wipe = kernel(() => {
    const c = cellOf(instanceIndex);
    for (const t of [vel, force, curl]) textureStore(t, c, vec4(0)).toWriteOnly();
    textureStore(dyeWrite, c, vec4(0)).toWriteOnly();
    press.element(instanceIndex).assign(0);
  });
  const swap = () => { const t = dyeRead.value; dyeRead.value = dyeWrite.value; dyeWrite.value = t; };

  const v = { ...FLUID3D_FX.defaults, ...values };
  let passes = [];
  /** New knob values; the next step reads them. */
  function set(next = {}) {
    for (const k of Object.keys(v)) if (typeof next[k] === 'number') v[k] = next[k];
    for (const k of Object.keys(v)) if (u[k]) u[k].value = v[k];
    // One red and one black pass do the work of two Jacobi passes and more.
    const half = Array.from({ length: Math.max(1, Math.round(v.pressure / 4)) }, () => [red, black]).flat();
    passes = [curlPass, pushPass, divPass, ...half, projectPass, dyePass];
  }
  set();

  /** One step of dt seconds. */
  function step(dt) {
    u.dt.value = dt;
    u.time.value += dt;
    renderer.compute(passes);
    swap();
  }
  let acc = 0;
  return {
    u, noise, set, step, vel,
    /** The newest dye, as a node to sample. */
    dye: dyeRead,
    /** Compiles the kernels off the critical path. */
    async compile() { await renderer.compileComputeAsync([wipe, curlPass, pushPass, divPass, red, black, projectPass, dyePass]); this.clear(); },
    /** Banks dt seconds and takes fixed steps of `fixed` seconds, `most` at once at most. */
    tick(dt, fixed = 1 / 60, most = 2) { acc = Math.min(acc + dt, fixed * most); while (acc >= fixed) { step(fixed); acc -= fixed; } },
    /** Empties the grid: no gas, no motion. */
    clear() { u.time.value = 0; for (let i = 0; i < 2; i++) { renderer.compute(wipe); swap(); } },
    dispose() { textures.forEach(t => t.dispose()); },
  };
}
