// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// White mist round a blast on WebGPU: the rings and shrouds of lifted damp air, and the dome behind a shock wave.
// It remembers how far the gas has lifted each cell. Air that came from a damp layer turns to mist when it is high enough.
//
// Use, with fluid3d-tsl.ts:
//   const mist = createMist({ THREE, TSL, renderer, cells, cell, boxMin, unit });
//   dye: x => { ... mist.feed({ ...x, heat, was: x.d.b }) ... }   // the mist in this cell now
//   mist.ride(gas); await mist.compile(); gas.step(dt); mist.step(dt);

/** The damp layers: their heights and how thick they are, in units. */
const LAYERS = [[13, 1.1], [20.5, 0.9], [28, 1.2], [37, 1.6]];

export function createMist({ THREE, TSL, renderer, cells, cell, boxMin, unit, coarse = 2 }) {
  const { Fn, If, exp, float, length, max, mix, smoothstep, storageTexture, texture3D, textureStore, uniform, uvec3, vec3, vec4, instanceIndex } = TSL;
  const CG = cells.map(n => Math.ceil(n / coarse)), COUNT = CG[0] * CG[1] * CG[2], NF = vec3(...cells);
  const u = {
    damp: uniform(0),
    // The dome behind the front: its middle, its outer radius and depth in units, and how dense it is.
    at: uniform(new THREE.Vector3()), dome: uniform(new THREE.Vector3(0, 1, 0)),
    dt: uniform(0), keep: uniform(1),
  };
  const grid = name => {
    const t = new THREE.Storage3DTexture(...CG);
    t.name = name; t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
    return t;
  };
  const read = texture3D(grid('mist lift 1')), write = storageTexture(grid('mist lift 2')).toWriteOnly(), both = [read.value, write.value];
  const swap = () => { const t = read.value; read.value = write.value; write.value = t; };
  const at = () => uvec3(instanceIndex.mod(CG[0]), instanceIndex.div(CG[0]).mod(CG[1]), instanceIndex.div(CG[0] * CG[1]));
  const wipe = Fn(() => { textureStore(write, at(), vec4(0)).toWriteOnly(); })().compute(COUNT);
  let ridePass = null, used = false;

  return {
    u,
    /** The mist in a cell after this step. was is the mist that flowed in, heat the gas's heat. */
    feed({ P, pc, was, heat, dt, noise }) {
      const mist = float(0).toVar(), home = vec3(u.at).toVar();
      If(u.damp.greaterThan(0), () => {
        const lift = read.sample(pc.div(NF)).level(0).y.mul(-cell / unit).toVar(), from = P.y.sub(home.y).div(unit).sub(lift).toVar(), on = float(0).toVar();
        for (const [y, wide] of LAYERS) { const k = from.sub(y).div(wide); on.assign(max(on, exp(k.mul(k).negate()))); }
        // Damp air lies in patches, so no ring is whole.
        const patchy = smoothstep(0.22, 0.62, noise(vec3(P.x, from.mul(3 * unit), P.z).div(unit).mul(0.13).add(3)));
        mist.assign(u.damp.mul(1.1).mul(on).mul(smoothstep(1.2, 4, lift)).mul(smoothstep(0.3, 1.2, heat).oneMinus()).mul(patchy));
      });
      // Behind the front the air is thin and cold, so a white dome stands there for a moment.
      If(u.dome.z.greaterThan(0), () => {
        const r = length(P.sub(home)).div(unit).toVar(), rough = r.add(noise(P.div(unit).mul(0.7)).sub(0.5).mul(1.6));
        mist.assign(max(mist, u.dome.z.mul(smoothstep(u.dome.x.sub(2.2), u.dome.x.add(0.8), rough).oneMinus()).mul(smoothstep(u.dome.x.sub(u.dome.y), u.dome.x.sub(u.dome.y.mul(0.7)), r))));
      });
      return mix(was, mist, exp(dt.negate().mul(mist.greaterThan(was).select(float(9), float(1.6)))).oneMinus());
    },
    /** Names the gas that carries it. */
    ride(gas) {
      ridePass = Fn(() => {
        const c = at(), uvw = vec3(c).add(0.5).div(vec3(...CG)).toVar(), back = texture3D(gas.vel, uvw, 0).xyz.mul(u.dt).div(cell).toVar();
        textureStore(write, c, vec4(read.sample(uvw.sub(back.div(NF))).level(0).xyz.mul(u.keep).sub(back), 0)).toWriteOnly();
      })().compute(COUNT);
    },
    async compile() { await renderer.compileComputeAsync([ridePass, wipe]); },
    /** Moves the record with the gas. Dry air costs nothing. */
    step(dt) {
      if (u.damp.value <= 0) return;
      used = true;
      u.dt.value = dt; u.keep.value = Math.exp(-dt / 60);
      renderer.compute(ridePass);
      swap();
    },
    clear() { if (!used) return; used = false; for (let i = 0; i < 2; i++) { renderer.compute(wipe); swap(); } },
    dispose() { both.forEach(t => t.dispose()); },
  };
}
