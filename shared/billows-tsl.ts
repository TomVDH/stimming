// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Billows for WebGPU: round smoke lobes that ride a gas, with their light. This is the main version; billows.ts is the WebGL2 twin.
// The gas is fluid3d-tsl.ts, fire.js, or any gas with the same velocity and dye. The lobes are volnoise.ts's noise.
// The gas carries the noise in compute. A second pass works out the shade for the whole box, so each ray takes few taps.
// The module imports no three.js. The toy passes the namespaces that it loads.
//
// Use:
//   const gas = createFluid3D({ THREE, TSL, renderer, cells, cell, boxMin, emit, dye });
//   const bi = createBillows({ THREE, TSL, renderer, gas, grid: cells, size, center });
//   scene.add(bi.mesh);
//   await gas.compile(); await bi.compile();
//   bi.set({ lobe, depth, ... });                  // BILLOWS_FX, and the smoke light of SMOKE_FX
//   gas.step(dt); bi.step(dt);                     // each step, in this order
// bi.u holds the light: sunDir, sun, sky, bounce, fireAt, fire, reach; and the smoke's tint and extinction.
// bi.march(eye, dir, tEnd) is a node for a host that draws the smoke in a pass of its own.
// bi.shade(p) is the sunlight that gets through the smoke to a point, for the host's ground.
import { BILLOWS, VOL_MEAN, billowTurn } from './billows-fx.js';
import { makeVolCube } from './volnoise-tsl.js';

/** Cells a side in one block that a ray can cross in one step. */
const BLOCK = 8;
/** The small lobes' life, as a share of the big ones'. The gas draws small lobes out into fur if they live long. */
const BRIEF = 0.3;

export function createBillows({
  THREE, TSL, renderer, gas,
  grid, size, center = [0, size[1] / 2, 0],
  // One unit of the knobs' lengths, in cells.
  per = 1,
  // How far the edge of the smoke is softened, in units, so that the lobes can cut into it.
  soft: SOFT = 4,
  // The noise's drift and the shade change slowly from cell to cell, so their grids are this many times coarser.
  coarse = 2,
  // The world height of solid ground: no ray sees the gas under it. Default: the box's floor.
  floor: ground = center[1] - size[1] / 2,
  noise = 64,
  // The smoke's colour at a dye sample, for gas that holds more than one kind. Default: u.tint.
  tint = null,
  // The fire in the smoke: flame-tsl.ts, or anything with its heat() and light().
  flame = null,
  // What the gas holds at a dye sample: smoke, then the share of it that is soft mist.
  body = s => TSL.vec2(s.r, 0),
}) {
  const {
    Fn, If, Loop, Break, Continue, vec2, vec3, vec4, uvec3, float, int, bool, uniform, texture3D, storageTexture, textureStore, instanceIndex,
    cameraPosition, positionWorld, screenCoordinate, interleavedGradientNoise, smoothstep, mix, min, max, clamp, floor, step: edge, dot, exp, pow, length, normalize, abs,
  } = TSL;
  const NF = vec3(...grid), CELL = size[0] / grid[0], UNIT = CELL * per;
  const LOW = vec3(center[0] - size[0] / 2, center[1] - size[1] / 2, center[2] - size[2] / 2), HIGH = LOW.add(vec3(...size));
  // The part of the box that a ray can see.
  const SEEN = vec3(LOW.x, max(LOW.y, ground), LOW.z);
  const CG = grid.map(n => Math.ceil(n / coarse)), BG = grid.map(n => Math.ceil(n / BLOCK));

  const u = {
    lobe: uniform(1), depth: uniform(0), fine: uniform(0), micro: uniform(0), fade: uniform(0),
    weights: uniform(new THREE.Vector4(1, 0, 1, 0)), keep: uniform(new THREE.Vector4(1, 1, 1, 1)), dt: uniform(0),
    // The march's steps through the box.
    steps: uniform(64),
    // The smoke: how fast it blocks light, per unit, and its colour.
    extinction: uniform(1.8), tint: uniform(new THREE.Color(0.5, 0.5, 0.5)),
    // smoke.js's look, at Fire's numbers.
    absorb: uniform(2), ambient: uniform(0.5), powder: uniform(0.59), multi: uniform(1), g: uniform(0.55),
    // The sun, the sky, and the light that comes back up from the ground.
    sunDir: uniform(new THREE.Vector3(0, 1, 0)), sun: uniform(new THREE.Color(0, 0, 0)), sky: uniform(new THREE.Color(0.085, 0.1, 0.155)), bounce: uniform(new THREE.Color(0, 0, 0)),
    // A fire: its place, its light, the glow that it throws on the undersides, and how far both reach.
    fireAt: uniform(new THREE.Vector3()), fire: uniform(new THREE.Color(0, 0, 0)), under: uniform(new THREE.Color(0, 0, 0)), reach: uniform(28.571 * UNIT),
  };

  /* ---------- grids ---------- */
  const textures = [];
  const volume = (name, [x, y, z], filter = THREE.LinearFilter) => {
    const t = new THREE.Storage3DTexture(x, y, z);
    t.name = name;
    t.format = THREE.RGBAFormat;
    t.type = THREE.HalfFloatType;
    t.minFilter = t.magFilter = filter;
    t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
    textures.push(t);
    return t;
  };
  // Two noise sets carry the big lobes, and two more the small ones. Each has a grid to read and one to write; the nodes swap their textures after each step.
  const pair = name => ({ read: texture3D(volume(`${name} 1`, CG)), write: storageTexture(volume(`${name} 2`, CG)).toWriteOnly() });
  const drift = ['A', 'B', 'C', 'D'].map(k => pair(`drift ${k}`));
  const shadeTex = volume('billow shade', CG), fullTex = volume('billow blocks', BG, THREE.NearestFilter);
  const shadeNode = texture3D(shadeTex), fullNode = texture3D(fullTex);
  const vol = makeVolCube(TSL, THREE, renderer, noise);
  const cellOf = ([x, y]) => uvec3(instanceIndex.mod(x), instanceIndex.div(x).mod(y), instanceIndex.div(x * y));

  /* ---------- reads: c is a place in gas cells ---------- */
  const dyeAt = c => gas.dye.sample(c.div(NF)).level(0);
  // The gas's walls count as empty air.
  const walls = c => { const w = min(c, NF.sub(c)); return smoothstep(-1, 1, min(w.x, min(w.y, w.z))); };
  const thick = c => body(dyeAt(c)).x.mul(walls(c));
  // The smoke with no mist in it.
  const solid = c => { const b = body(dyeAt(c)).toVar(); return b.x.mul(b.y.oneMinus()).mul(walls(c)); };
  const driftAt = c => drift.map(d => d.read.sample(c.div(NF)).level(0).xyz);
  const turned = (w, a, b) => dot(w, vec2(a, b).sub(VOL_MEAN));
  // Round lobes that ride the gas, 0 in a crease and 1 on a crown.
  // The sum round the mean keeps its spread at every weight, so the smoke never fills in or thins out with the turn.
  const lobes = (c, [oa, ob, oc, od], fine) => {
    const a = c.add(oa).div(u.lobe).toVar(), b = c.add(ob).div(u.lobe).add(0.37).toVar();
    const n = turned(u.weights.xy, vol.read(a).b, vol.read(b).b).add(VOL_MEAN).toVar();
    if (fine) {
      a.assign(c.add(oc).div(u.lobe)); b.assign(c.add(od).div(u.lobe).add(0.37));
      n.addAssign(u.fine.mul(turned(u.weights.zw, vol.read(a.mul(3.7)).g, vol.read(b.mul(3.7)).g)));
      If(u.micro.greaterThan(0), () => { n.addAssign(u.micro.mul(turned(u.weights.zw, vol.read(a.mul(9.1)).g, vol.read(b.mul(9.1)).g))); });
    }
    return n;
  };
  // The depth inside the billowed smoke: over 0 is smoke. Mist has soft, shallow lobes.
  const bulge = (b, n) => b.x.div(b.x.add(0.22)).sub(u.depth.mul(n.oneMinus()).mul(u.fade.mul(0.7).mul(smoothstep(0.02, 0.28, b.x).oneMinus()).oneMinus()).mul(b.y.mul(0.9).oneMinus()));
  // The smoke that the lobes cut into, and its share of mist. A fine grid holds a hard edge that leaves the lobes no room, so this copy is soft.
  // Mist keeps its own thin, sharp shape.
  const skinAt = c => { const b = body(dyeAt(c)).toVar(), mist = b.x.mul(b.y).toVar(), all = shadeNode.sample(c.div(NF)).level(0).w.add(mist).toVar(); return vec2(all, mist.div(max(all, 1e-4))); };
  // How open a point is toward a light one lobe away.
  const open = (c, off) => smoothstep(-0.25, 0.4, bulge(skinAt(c), lobes(c, off, false))).oneMinus();

  /* ---------- compute ---------- */
  // Each cell keeps the way back to its rest place, in gas cells. A fresh set starts at 0.
  const carryPass = Fn(() => {
    const at = cellOf(CG), uvw = vec3(at).add(0.5).div(vec3(...CG)).toVar();
    const back = texture3D(gas.vel, uvw, 0).xyz.mul(u.dt).div(CELL).toVar(), from = uvw.sub(back.div(NF)).toVar();
    drift.forEach((d, i) => textureStore(d.write, at, vec4(d.read.sample(from).level(0).xyz.mul(u.keep['xyzw'[i]]).sub(back), 0)).toWriteOnly());
  })().compute(CG[0] * CG[1] * CG[2]);

  // The soft copy reaches this many cells past the smoke.
  const ROOM = 2 * Math.ceil(SOFT * per / 2) + 2, TAPS = (BLOCK + 2 * ROOM) / 2 + 1;
  // Over 1 when a block, or the cells round it, holds smoke or fire. Each tap reads eight cells.
  const fullPass = Fn(() => {
    const at = cellOf(BG), m = float(0).toVar(), low = vec3(at).mul(BLOCK).sub(ROOM);
    Loop({ start: int(0), end: int(TAPS ** 3), type: 'int', condition: '<' }, ({ i }) => {
      const s = gas.dye.sample(low.add(vec3(float(i.mod(TAPS)), float(i.div(TAPS).mod(TAPS)), float(i.div(TAPS * TAPS))).mul(2)).div(NF)).level(0).toVar();
      m.assign(max(m, max(body(s).x.mul(2000), s.g.mul(400))));
    });
    textureStore(fullTex, at, vec4(m)).toWriteOnly();
  })().compute(BG[0] * BG[1] * BG[2]);

  // The smoke between a cell and each light: r the sun, g the fire, b the open sky. The soft copy of the smoke goes in a.
  const through = (c, dir, reaches, stop) => {
    const sum = float(0).toVar();
    let from = 0;
    for (const to of reaches) {
      const mid = (from + to) / 2 * per, tap = thick(c.add(dir.mul(mid))).mul(to - from);
      sum.addAssign(stop ? tap.mul(edge(mid * CELL, stop)) : tap);
      from = to;
    }
    return sum.mul(0.19);
  };
  const FAR = [1.6, 3.6, 6, 9, 13, 18, 25, 34], NEAR = [2, 5, 9, 15, 24];
  const shadePass = Fn(() => {
    const at = cellOf(CG), c = vec3(at).add(0.5).mul(coarse).toVar(), out = vec4(0).toVar();
    If(fullNode.sample(c.div(BLOCK).floor().add(0.5).div(vec3(...BG))).level(0).r.greaterThan(1), () => {
      const way = u.fireAt.sub(LOW).div(CELL).sub(c).toVar(), far = max(length(way), 1e-3).toVar();
      out.x.assign(through(c, u.sunDir, FAR));
      If(dot(u.fire, vec3(1)).greaterThan(0.004), () => { out.y.assign(through(c, way.div(far), NEAR, far.mul(CELL))); });
      out.z.assign(through(c, vec3(0, 1, 0), NEAR));
      // Dense smoke counts as 1, so the soft edge is as wide round thick smoke as round thin.
      const near = SOFT * per * 0.5, far6 = SOFT * per, one = q => min(solid(q), 1), sum = one(c).mul(2).toVar();
      for (const x of [-near, near]) for (const y of [-near, near]) for (const z of [-near, near]) sum.addAssign(one(c.add(vec3(x, y, z))));
      for (const r of [-far6, far6]) sum.addAssign(one(c.add(vec3(r, 0, 0))).add(one(c.add(vec3(0, r, 0)))).add(one(c.add(vec3(0, 0, r)))));
      // Thin smoke stays as it is; so does the faint end of the soft edge, or shreds would float round the smoke.
      const wide = sum.div(16).toVar();
      out.w.assign(mix(solid(c), wide, smoothstep(0.12, 0.5, wide)));
    });
    textureStore(shadeTex, at, out).toWriteOnly();
  })().compute(CG[0] * CG[1] * CG[2]);

  /* ---------- light: smoke.js in TSL ---------- */
  const transmit = tau => {
    const beer = exp(tau.negate()), base = beer.add(exp(tau.mul(-0.25)).mul(0.5).mul(u.multi));
    return clamp(mix(base, base.mul(exp(tau.mul(-2)).oneMinus()), u.powder).add(u.ambient), 0, 1);
  };
  const phase = (cos, g) => { const g2 = g.mul(g); return g2.oneMinus().div(pow(max(g2.add(1).sub(g.mul(cos).mul(2)), 1e-4), 1.5)); };

  /** The light along a ray, cover in alpha, with the light already times its cover. tEnd is where the ray stops. */
  const march = Fn(([ro, rd, tEnd]) => {
    const inv = vec3(1).div(rd).toVar(), a = SEEN.sub(ro).mul(inv), b = HIGH.sub(ro).mul(inv), lo = min(a, b).toVar(), hi = max(a, b).toVar();
    const t0 = max(max(lo.x, lo.y), max(lo.z, 0)).toVar(), t1 = min(min(hi.x, hi.y), min(hi.z, tEnd)).toVar();
    const col = vec3(0).toVar(), tr = float(1).toVar();
    If(t1.greaterThan(t0), () => {
      const ds = t1.sub(t0).div(u.steps).toVar(), st = ds.mul(0.5).toVar(), sc = st.div(UNIT).toVar();
      const start = t0.add(interleavedGradientNoise(screenCoordinate).mul(ds)).toVar(), t = start.toVar(), last = ds.toVar(), inside = bool(false).toVar();
      Loop({ start: int(0), end: int(u.steps.mul(1.72)), type: 'int', condition: '<' }, () => {
        If(tr.lessThan(0.01).or(t.greaterThan(t1)), () => { Break(); });
        const p = ro.add(rd.mul(t)).toVar(), c = p.sub(LOW).div(CELL).toVar();
        // An empty block of cells is crossed in one step. The ray lands on its own steps again, so the grain holds still.
        const bl = clamp(floor(c.div(BLOCK)), vec3(0), vec3(...BG).sub(1)).toVar();
        If(fullNode.sample(bl.add(0.5).div(vec3(...BG))).level(0).r.lessThan(1), () => {
          const way = bl.add(edge(vec3(0), rd)).mul(BLOCK).sub(c).mul(CELL).mul(inv).toVar();
          t.assign(start.add(floor(t.add(max(min(way.x, min(way.y, way.z)), 0)).sub(start).div(st)).add(1).mul(st)));
          last.assign(st); inside.assign(false);
          Continue();
        });
        const s = dyeAt(c).toVar(), bd = min(skinAt(c), vec2(3, 1)).toVar();
        If(bd.x.lessThan(0.004).and(s.g.lessThan(0.02)), () => { t.addAssign(ds); last.assign(ds); inside.assign(false); Continue(); });
        const off = driftAt(c).map(x => x.toVar()), n = lobes(c, off, true).toVar(), f = bulge(bd, n).toVar();
        // On entry, bisect back to the surface, so each lobe has a crisp edge.
        If(f.greaterThan(0).and(inside.not()), () => {
          const a0 = max(t.sub(last), t0).toVar(), b0 = t.toVar();
          Loop(4, () => {
            const m = a0.add(b0).mul(0.5).toVar(), cm = ro.add(rd.mul(m)).sub(LOW).div(CELL).toVar();
            If(bulge(skinAt(cm), lobes(cm, off, true)).greaterThan(0), () => { b0.assign(m); }).Else(() => { a0.assign(m); });
          });
          t.assign(b0); p.assign(ro.add(rd.mul(t))); c.assign(p.sub(LOW).div(CELL));
          s.assign(dyeAt(c)); bd.assign(min(skinAt(c), vec2(3, 1)));
          n.assign(lobes(c, off, true)); f.assign(bulge(bd, n));
        });
        inside.assign(f.greaterThan(0));
        last.assign(st);
        const den = smoothstep(0, 0.14, f).mul(max(bd.x, min(body(s).x, 3)).add(0.6)).mul(1.6).mul(mix(float(1), smoothstep(0, 0.4, bd.x), u.fade)).toVar();
        // Only the hottest gas glows; the smoke round it takes light.
        const hot = (flame ? flame.heat(s) : float(0)).toVar();
        If(den.lessThan(0.002).and(hot.lessThanEqual(0)), () => { t.addAssign(st); Continue(); });
        const tau = shadeNode.sample(c.div(NF)).level(0).toVar(), crease = mix(smoothstep(0.2, 0.65, n), float(0.9), bd.y.mul(0.85)).toVar(), hop = 1.8571 * per;
        // Cool sky light on the crowns; the creases stay dark.
        const Li = u.sky.mul(exp(tau.z.mul(-1.9)).mul(0.35).add(0.08).add(open(c.add(vec3(0, hop, 0)), off).mul(1.3))).mul(crease.mul(0.85).add(0.15)).toVar();
        // Each lobe shades itself: a short tap toward each light.
        If(dot(u.sun, vec3(1)).greaterThan(0), () => {
          Li.addAssign(u.sun.mul(transmit(tau.x.mul(u.absorb))).mul(open(c.add(u.sunDir.mul(hop)), off).mul(1.2).add(0.1)).mul(crease.mul(0.65).add(0.35)).mul(phase(dot(rd, u.sunDir), u.g.mul(0.5))));
        });
        If(dot(u.fire, vec3(1)).greaterThan(0.004), () => {
          const way = u.fireAt.sub(p).toVar(), far = max(length(way), 1e-4).toVar(), L = way.div(far).toVar(), r2 = u.reach.mul(u.reach), near = r2.div(far.mul(far).add(r2));
          const toL = open(c.add(L.mul(hop)), off).toVar();
          Li.addAssign(u.fire.mul(near).mul(transmit(tau.y.mul(u.absorb))).mul(toL.mul(1.3).add(0.35)).mul(phase(dot(rd, L), u.g)));
          Li.addAssign(u.under.mul(near).mul(toL).mul(crease));
        });
        // Sunlit ground lights the undersides, less and less with height.
        If(u.bounce.g.greaterThan(0), () => {
          const up = p.y.sub(ground).div(u.reach.mul(0.5));
          Li.addAssign(u.bounce.mul(open(c.sub(vec3(0, hop, 0)), off)).mul(crease).mul(float(0.75).div(up.mul(up).add(1)).add(0.25)));
        });
        const al = exp(den.mul(u.extinction).mul(sc).negate()).oneMinus().toVar();
        col.addAssign(tr.mul(al).mul(Li).mul(tint ? tint({ s, soft: bd.y }) : u.tint));
        if (flame) If(hot.greaterThan(0), () => {
          // The two big noise sets at this point, for the fire's own detail.
          const at = off.slice(0, 2).map((o, i) => c.add(o).div(u.lobe).add(i * 0.37));
          col.addAssign(tr.mul(flame.light({ hot, n, den, al, across: sc, at, weights: u.weights.xy, noise: vol.read })));
        });
        tr.mulAssign(al.oneMinus());
        t.addAssign(st);
      });
    });
    return vec4(col, tr.oneMinus());
  });

  // The smoke between world point p and the sun, in units.
  const above = Fn(([p]) => {
    const inv = vec3(1).div(u.sunDir), a = LOW.sub(p).mul(inv), b = HIGH.sub(p).mul(inv), lo = min(a, b).toVar(), hi = max(a, b).toVar();
    const t0 = max(max(lo.x, lo.y), max(lo.z, 0)).toVar(), t1 = min(hi.x, min(hi.y, hi.z)).toVar(), sum = float(0).toVar();
    If(t1.greaterThan(t0), () => {
      const ds = t1.sub(t0).div(24).toVar(), t = t0.add(ds.mul(0.5)).toVar();
      Loop(24, () => { sum.addAssign(min(thick(p.add(u.sunDir.mul(t)).sub(LOW).div(CELL)), 1)); t.addAssign(ds); });
      sum.mulAssign(ds.div(UNIT));
    });
    return sum;
  });
  /** The share of sunlight that comes through the smoke to world point p. k is how dark the smoke is. */
  const shade = (p, k = 0.35) => exp(above(p).mul(-k));

  /* ---------- drawing ---------- */
  const material = new THREE.NodeMaterial();
  material.side = THREE.BackSide;
  material.transparent = true;
  // The ray stops at the box, so the depth of its far side says nothing.
  material.depthTest = material.depthWrite = false;
  // The march gives light times cover.
  material.blending = THREE.CustomBlending;
  material.blendSrc = material.blendSrcAlpha = THREE.OneFactor;
  material.blendDst = material.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  material.fragmentNode = Fn(() => march(cameraPosition, normalize(positionWorld.sub(cameraPosition)), float(1e9)))();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...center);

  const v = { ...BILLOWS }, turn = billowTurn(), quick = billowTurn(), passes = [carryPass, fullPass, shadePass];
  const wipe = Fn(() => {
    const at = cellOf(CG);
    for (const d of drift) textureStore(d.write, at, vec4(0)).toWriteOnly();
  })().compute(CG[0] * CG[1] * CG[2]);
  const swap = () => { for (const d of drift) { const x = d.read.value; d.read.value = d.write.value; d.write.value = x; } };

  /** New values for the lobes, the smoke light and any other number of u. */
  function set(next = {}) {
    for (const [k, x] of Object.entries(next)) {
      if (typeof x !== 'number') continue;
      if (k in v) v[k] = x;
      if (k !== 'lobe' && k !== 'dt' && typeof u[k]?.value === 'number') u[k].value = x;
    }
    u.lobe.value = v.lobe * per;
  }
  set(BILLOWS);

  return {
    u, mesh, material, march, shade, set,
    /** Compiles the kernels off the critical path, and bakes the noise. */
    async compile() { await renderer.compileComputeAsync([vol.pass, wipe, ...passes]); vol.bake(); this.clear(); },
    /** Moves the lobes with the gas, then works out the shade. Call it after the gas's own step. */
    step(dt) {
      const sets = [...turn.next(dt, v.life), ...quick.next(dt, v.life * BRIEF)];
      u.dt.value = dt;
      u.keep.value.set(...sets.map(s => s.keep));
      renderer.compute(carryPass);
      swap();
      u.weights.value.set(...sets.map(s => s.weight));
      this.light();
    },
    /** Works out the shade again, for a light that moved while the gas stands still. */
    light() { renderer.compute([fullPass, shadePass]); },
    /** Puts every lobe back at its rest place. */
    clear() { turn.clear(); quick.clear(); u.weights.value.set(0, 1, 0, 1); for (let i = 0; i < 2; i++) { renderer.compute(wipe); swap(); } this.light(); },
    dispose() { textures.forEach(t => t.dispose()); vol.dispose(); mesh.geometry.dispose(); material.dispose(); },
  };
}
