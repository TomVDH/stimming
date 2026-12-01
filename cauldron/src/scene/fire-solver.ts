// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The fire's gas solver: today's WebGL2 solver as full-screen passes on render targets.
// The 3D grid lies in one 2D atlas: slices eight across and six down.
// Passes: curl, advect, divergence, Jacobi, project, dye with the coals.
import {
  Fn, If, float, vec2, vec3, vec4, ivec2, uniform, texture, textureLoad, screenCoordinate,
  clamp, floor, mix, smoothstep, cross, length, normalize, max, min, exp, dot, mx_noise_float,
} from 'three/tsl';
import { HalfFloatType, LinearFilter, NodeMaterial, QuadMesh, RenderTarget, RGBAFormat, Vector4, DataUtils, type WebGPURenderer } from 'three/webgpu';
import { POT } from './stage.ts';

export const FG = { nx: 48, ny: 56, nz: 48, tc: 8, tr: 6, cell: 0.08, min: [-1.92, -2.36, -1.92] as [number, number, number] };
export const AW = FG.nx * FG.tc, AH = FG.ny * FG.tr;
const GN = vec3(FG.nx, FG.ny, FG.nz), CELL = float(FG.cell), BMIN = vec3(...FG.min);
const BCY = float(POT.BCY), RO = vec3(...POT.RO);

// Cell coordinates stay floats: no integer maths, the same on WGSL and GLSL.
// A cell to its texel in the atlas; cells past the edge clamp.
export const at = Fn(([c]) => {
  const k = clamp(c, vec3(0), GN.sub(1));
  const tz = floor(k.z.div(FG.tc));
  return ivec2(k.x.add(k.z.sub(tz.mul(FG.tc)).mul(FG.nx)), k.y.add(tz.mul(FG.ny)));
});
// The pass's own texel to its cell.
const cellHere = Fn(() => {
  const f = floor(screenCoordinate.xy);
  const tx = floor(f.x.div(FG.nx)), ty = floor(f.y.div(FG.ny));
  return vec3(f.x.sub(tx.mul(FG.nx)), f.y.sub(ty.mul(FG.ny)), tx.add(ty.mul(FG.tc)));
});
export const gridOf = (p) => p.sub(BMIN).div(CELL);
// A trilinear read: two bilinear taps in the slices on either side.
export const S3 = Fn(([t, g0]) => {
  const g = clamp(g0, vec3(0.5), GN.sub(0.5));
  const z = g.z.sub(0.5), z0 = floor(z), a = z0, b = min(a.add(1), FG.nz - 1);
  const inv = vec2(1 / AW, 1 / AH);
  const off = (s) => vec2(s.sub(floor(s.div(FG.tc)).mul(FG.tc)).mul(FG.nx), floor(s.div(FG.tc)).mul(FG.ny));
  const ua = g.xy.add(off(a)).mul(inv), ub = g.xy.add(off(b)).mul(inv);
  return mix(texture(t, ua).level(0), texture(t, ub).level(0), z.sub(z0));
});

// The belly up to the rim's top, and the three legs.
const solidShape = Fn(([c]) => {
  const p = BMIN.add(c.add(0.5).mul(CELL));
  const s = float(0).toVar();
  If(p.y.lessThan(0.21).and(length(p.sub(vec3(0, BCY, 0)).div(RO)).lessThan(1)), () => { s.assign(1); });
  for (let i = 0; i < 3; i++) {
    const a = 0.5236 + i * 2.0944, d = vec3(Math.cos(a), 0, Math.sin(a));
    const la = d.mul(0.72).add(vec3(0, -1.3, 0)), lb = d.mul(0.97).add(vec3(0, FG.min[1] + 0.04, 0));
    const pa = p.sub(la), ba = lb.sub(la);
    const h = clamp(dot(pa, ba).div(dot(ba, ba)), 0, 1);
    If(length(pa.sub(ba.mul(h))).lessThan(0.07), () => { s.assign(1); });
  }
  return s;
});

// Curl noise: the curl of a noise field, by central differences.
const curlN = Fn(([p]) => {
  const e = 0.05;
  const n = (q) => vec3(mx_noise_float(q), mx_noise_float(q.add(vec3(31.4, 17.2, 9.7))), mx_noise_float(q.add(vec3(-11.3, 47.1, 23.5))));
  const dx = n(p.add(vec3(e, 0, 0))).sub(n(p.sub(vec3(e, 0, 0))));
  const dy = n(p.add(vec3(0, e, 0))).sub(n(p.sub(vec3(0, e, 0))));
  const dz = n(p.add(vec3(0, 0, e))).sub(n(p.sub(vec3(0, 0, e))));
  return vec3(dy.z.sub(dz.y), dz.x.sub(dx.z), dx.y.sub(dy.x)).div(2 * e).mul(0.4);
});

const target = () => {
  const rt = new RenderTarget(AW, AH, { type: HalfFloatType, format: RGBAFormat, depthBuffer: false });
  rt.texture.minFilter = rt.texture.magFilter = LinearFilter;
  return rt;
};

export type FireSolver = {
  compile(): Promise<void>;
  dye(): import('three/webgpu').Texture;
  step(dt: number, time: number, fire: number): void;
  stats(): Promise<{ D: number; T: number; bad: number }>;
  probe(): Promise<boolean>;
};

export function createFireSolver(renderer: WebGPURenderer): FireSolver {
  const vel = [target(), target()], dye = [target(), target()], prs = [target(), target()];
  const curl = target(), div = target(), solid = target();
  let vi = 0, di = 0, pi = 0;
  const quad = new QuadMesh();
  // One texture node per input; each pass points it at this step's target.
  const tVel = texture(vel[0].texture), tDye = texture(dye[0].texture), tCurl = texture(curl.texture);
  const tP = texture(prs[0].texture), tDiv = texture(div.texture), tSolid = texture(solid.texture);
  const L = (t, c) => textureLoad(t, at(c));
  const isSolid = (c) => L(tSolid, c).x.greaterThan(0.5);
  const U = {
    dt: uniform(0.02), time: uniform(0), buoy: uniform(3.8), weight: uniform(0.15), turb: uniform(3.4), vort: uniform(8.3),
    damp: uniform(0.25), expand: uniform(0.45), cool: uniform(0.2), diss: uniform(1 / 2.6), emitT: uniform(0), emitD: uniform(0),
    bed: uniform(new Vector4(0, 0, 0.04, 0.62)),
  };
  const mat = (fn) => { const m = new NodeMaterial(); m.fragmentNode = fn(); return m; };

  const solidM = mat(Fn(() => vec4(solidShape(cellHere()), 0, 0, 0)));
  const curlM = mat(Fn(() => {
    const c = cellHere(), V = (o) => L(tVel, c.add(o)).xyz;
    const vR = V(vec3(1, 0, 0)), vL = V(vec3(-1, 0, 0)), vU = V(vec3(0, 1, 0)), vD = V(vec3(0, -1, 0)), vF = V(vec3(0, 0, 1)), vB = V(vec3(0, 0, -1));
    const w = vec3(vU.z.sub(vD.z).sub(vF.y.sub(vB.y)), vF.x.sub(vB.x).sub(vR.z.sub(vL.z)), vR.y.sub(vL.y).sub(vU.x.sub(vD.x))).div(CELL.mul(2));
    return vec4(w, length(w));
  }));
  const velM = mat(Fn(() => {
    const c = cellHere(), o = vec4(0).toVar();
    If(isSolid(c).not(), () => {
      const g = c.add(0.5), v0 = L(tVel, c).xyz;
      const nv = S3(tVel, g.sub(v0.div(CELL).mul(U.dt))).xyz.toVar();
      const d = L(tDye, c), D = d.x, T = d.y, age = d.z;
      const H = FG.ny * FG.cell;
      // Hot air rises; smoke weight pulls down.
      nv.y.addAssign(T.mul(U.buoy).sub(D.mul(U.weight)).mul(H).mul(U.dt));
      const uvw = g.div(GN), np = uvw.mul(vec3(1, FG.ny / FG.nx, 1)).mul(17);
      // Thermal turbulence follows heat and fades with age; ambient turbulence stirs the smoke.
      const turb = vec3(0).toVar();
      If(T.greaterThan(0.02), () => { turb.addAssign(curlN(np.add(vec3(0, age.mul(-0.6), age.mul(0.13)))).mul(U.turb).mul(T).mul(exp(age.mul(-0.1)))); });
      If(D.greaterThan(0.02), () => { turb.addAssign(curlN(np.mul(0.5).add(vec3(0, U.time.mul(0.25), U.time.mul(0.06)))).mul(U.turb).mul(0.2).mul(D)); });
      nv.addAssign(turb.mul(H).mul(U.dt));
      nv.mulAssign(max(float(1).sub(U.damp.mul(U.dt)), 0));
      // Confinement spins small curls back up into tongues.
      const W = (oo) => L(tCurl, c.add(oo)).w;
      const eta = vec3(W(vec3(1, 0, 0)).sub(W(vec3(-1, 0, 0))), W(vec3(0, 1, 0)).sub(W(vec3(0, -1, 0))), W(vec3(0, 0, 1)).sub(W(vec3(0, 0, -1))));
      nv.addAssign(cross(eta.div(length(eta).add(1e-5)), L(tCurl, c).xyz).mul(U.vort).mul(CELL).mul(clamp(T.add(D.mul(0.5)), 0, 1)).mul(U.dt));
      // The gas slides along the belly but never into it; hot gas clings and runs up.
      const p = BMIN.add(g.mul(CELL)), q = p.sub(vec3(0, BCY, 0)), e = length(q.div(RO));
      If(e.lessThan(1.3).and(p.y.lessThan(0.21)), () => {
        const n = normalize(q.div(RO.mul(RO)));
        const near = smoothstep(0.45, 0, e.sub(1).mul(1.15)).mul(clamp(T, 0, 1));
        const tu = vec3(0, 1, 0).sub(n.mul(n.y)), tl = length(tu);
        If(tl.greaterThan(1e-3), () => { nv.addAssign(tu.div(tl).mul(9).sub(n.mul(9)).mul(near).mul(H * 0.25).mul(U.dt)); });
        If(e.lessThan(1.12), () => { nv.subAssign(n.mul(min(dot(nv, n), 0))); });
      });
      // The ground holds the flow; the sides and the top let it out.
      o.assign(vec4(nv.mul(smoothstep(0, 0.08, uvw.y)), 0));
    });
    return o;
  }));
  const divM = mat(Fn(() => {
    const c = cellHere(), X = (oo) => L(tVel, c.add(oo));
    const d = X(vec3(1, 0, 0)).x.sub(X(vec3(-1, 0, 0)).x).add(X(vec3(0, 1, 0)).y).sub(X(vec3(0, -1, 0)).y).add(X(vec3(0, 0, 1)).z).sub(X(vec3(0, 0, -1)).z);
    // Burning gas expands: heat is a source the pressure solve must push out.
    return vec4(d.mul(0.5).sub(L(tDye, c).y.mul(U.expand).mul(CELL)), 0, 0, 0);
  }));
  // A solid neighbour gives back this cell's pressure.
  const Pn = (c, oo, pc) => { const n = c.add(oo); return isSolid(n).select(pc, L(tP, n).x); };
  const DIRS = [vec3(1, 0, 0), vec3(-1, 0, 0), vec3(0, 1, 0), vec3(0, -1, 0), vec3(0, 0, 1), vec3(0, 0, -1)];
  const jacM = mat(Fn(() => {
    const c = cellHere(), pc = L(tP, c).x;
    const s = DIRS.map(d => Pn(c, d, pc)).reduce((a, b) => a.add(b));
    return vec4(s.sub(L(tDiv, c).x).div(6), 0, 0, 0);
  }));
  const projM = mat(Fn(() => {
    const c = cellHere(), o = vec4(0).toVar();
    If(isSolid(c).not(), () => {
      const pc = L(tP, c).x;
      const grad = vec3(Pn(c, DIRS[0], pc).sub(Pn(c, DIRS[1], pc)), Pn(c, DIRS[2], pc).sub(Pn(c, DIRS[3], pc)), Pn(c, DIRS[4], pc).sub(Pn(c, DIRS[5], pc))).mul(0.5);
      o.assign(vec4(L(tVel, c).xyz.sub(grad), 0));
    });
    return o;
  }));
  const dyeM = mat(Fn(() => {
    const c = cellHere(), o = vec4(0).toVar();
    // Solid cells keep their own heat, so the cells beside the iron never read zeros.
    If(isSolid(c), () => { const d = L(tDye, c); o.assign(vec4(d.x.mul(0.995), d.y.mul(0.995), d.z, 0)); }).Else(() => {
      const g = c.add(0.5), pg = g.sub(L(tVel, c).xyz.div(CELL).mul(U.dt));
      const d = S3(tDye, pg);
      // Hot iron keeps the gas that hugs it hot, so the flames climb the belly.
      const pw = BMIN.add(pg.mul(CELL));
      const hug = float(1).sub(smoothstep(0.3, 0, length(pw.sub(vec3(0, BCY, 0)).div(RO)).sub(1).mul(1.15)).mul(0.8));
      const D = d.x.mul(max(float(1).sub(U.diss.mul(U.dt)), 0)).toVar();
      const T = clamp(d.y.mul(max(float(1).sub(U.cool.mul(hug).mul(U.dt)), 0)), 0, 12).toVar();
      // Age takes the nearest cell, so it never smears.
      const age = L(tDye, floor(pg)).z.add(U.dt).toVar();
      If(D.lessThanEqual(0.01), () => { age.assign(0); });
      // The coals: a bed under the middle of the pot, its heat flickering.
      const p = BMIN.add(g.mul(CELL)), r = length(p.xz.sub(U.bed.xy)), hy = p.y.sub(FG.min[1]).sub(U.bed.z);
      If(r.lessThan(U.bed.w).and(hy.greaterThan(0)).and(hy.lessThan(0.38)), () => {
        const fl = mx_noise_float(p.mul(9 * 0.37).add(vec3(0, U.time.mul(-2.5), U.time.mul(0.7)))).mul(0.5).add(0.5);
        const k = fl.mul(0.85).add(0.15).mul(smoothstep(U.bed.w, U.bed.w.mul(0.5), r));
        const dv = U.emitD.mul(k);
        D.addAssign(dv);
        T.assign(clamp(T.add(U.emitT.mul(k)), 0, 12));
        age.assign(mix(age, 0, dv.div(max(D, 0.001))));
      });
      // Smoke fades out near the box walls, so nothing piles up there.
      const uvw = g.div(GN), edge = min(uvw, vec3(1).sub(uvw));
      const wall = smoothstep(0, 0.16, min(edge.x, min(edge.z, float(1).sub(uvw.y))));
      o.assign(vec4(D.mul(wall), T.mul(wall), age, 0));
    });
    return o;
  }));

  const pass = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); quad.render(renderer); };

  return {
    // Every pass compiles off the main thread before the first frame; then the solid mask draws once.
    async compile() {
      const all = [[solidM, solid], [curlM, curl], [velM, vel[1]], [divM, div], [jacM, prs[1]], [projM, vel[0]], [dyeM, dye[1]]];
      for (const [m, rt] of all) { quad.material = m; renderer.setRenderTarget(rt); await renderer.compileAsync(quad, quad.camera); }
      pass(solidM, solid);
      renderer.setRenderTarget(null);
    },
    dye: () => dye[di].texture,
    // One fixed step at heat `fire`, 0 to 1: Fire's tune() at Temperature 0.5, Chaos 0.7.
    step(dt, time, fire) {
      const I = fire;
      U.dt.value = dt; U.time.value = time;
      U.buoy.value = 3.2 + 1.2 * I;
      U.cool.value = 1 / ((1.35 + 0.4 * I) * 3.2);
      U.turb.value = (1.8 + 3.4 * 0.7) / Math.sqrt(1.2) * 0.8;
      U.vort.value = (1 + 6 * 0.7) * 1.6;
      const emit = fire < 0.02 ? 0 : 0.4 + 0.75 * I;
      U.emitT.value = 5.5 / 120 * 14 * emit;
      U.emitD.value = 7.0 / 120 * 8 * emit;
      U.bed.value.set(0, 0, 0.04, 0.62);
      tVel.value = vel[vi].texture; pass(curlM, curl);
      tDye.value = dye[di].texture; pass(velM, vel[1 - vi]); vi = 1 - vi;
      tVel.value = vel[vi].texture; pass(divM, div);
      // Jacobi sweeps ping-pong; the last pressure warms the next step.
      for (let i = 0; i < 12; i++) { tP.value = prs[pi].texture; pass(jacM, prs[1 - pi]); pi = 1 - pi; }
      tP.value = prs[pi].texture; tVel.value = vel[vi].texture; pass(projM, vel[1 - vi]); vi = 1 - vi;
      tVel.value = vel[vi].texture; tDye.value = dye[di].texture; pass(dyeM, dye[1 - di]); di = 1 - di;
      renderer.setRenderTarget(null);
    },
    // QA: the most smoke and heat in the grid, and how many texels are not numbers.
    async stats() {
      const raw = await renderer.readRenderTargetPixelsAsync(dye[di], 0, 0, AW, AH);
      // Half-float targets read back as raw 16-bit words.
      const px = raw instanceof Uint16Array ? Array.from(raw, DataUtils.fromHalfFloat) : raw;
      let D = 0, T = 0, bad = 0;
      for (let i = 0; i < px.length; i += 4) { if (!Number.isFinite(px[i]) || !Number.isFinite(px[i + 1])) bad++; else { D = Math.max(D, px[i]); T = Math.max(T, px[i + 1]); } }
      return { D, T, bad };
    },
    // QA: each cell writes its own coordinates; a second pass reads them back
    // by textureLoad and by S3, and marks a miss. True when no cell misses.
    async probe() {
      const idM = mat(Fn(() => vec4(cellHere(), 1)));
      const checkM = mat(Fn(() => {
        const c = cellHere();
        const a = length(L(tCurl, c).xyz.sub(c)), b = length(S3(tCurl, c.add(0.5)).xyz.sub(c));
        return vec4(a.add(b).greaterThan(0.01).select(1, 0), 0, 0, 0);
      }));
      pass(idM, curl);
      tCurl.value = curl.texture;
      pass(checkM, div);
      renderer.setRenderTarget(null);
      const px = await renderer.readRenderTargetPixelsAsync(div, 0, 0, AW, AH);
      let miss = 0;
      for (let i = 0; i < px.length; i += 4) if (px[i] > 0.5) miss++;
      return miss === 0;
    },
  };
}
