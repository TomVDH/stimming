// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The pour under the surface: a 2-D grid fluid in the jet's plane, on the GPU.
// After Ink Water: dye in a flow, buoyancy, a noise seed, vorticity.
// Here the dye is gas: the jet drives it down, it billows, and it rises.
// A card in the jet's plane draws it as golden smoke (Fire's smoke shading).
// The same maths as beer/plume.js and PLUME_VS, PLUME_FS at c1e9e727.
// Lengths in cm, time in s. The slice spans x across the glass and y up.
import { Fn, If, Discard, vec2, vec3, vec4, float, uniform, texture, uv, select, length, normalize, dot, exp, abs, min, max, clamp, mix, step, smoothstep, sin, floor, fract,
  positionGeometry, cameraPosition } from 'three/tsl';
import { CustomBlending, DataTexture, DoubleSide, EqualStencilFunc, FloatType, HalfFloatType, KeepStencilOp, LinearFilter, Mesh, MeshBasicNodeMaterial, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, QuadMesh, RenderTarget, RGBAFormat, Vector2, Vector3, Vector4, type WebGPURenderer } from 'three/webgpu';
import { varying as tslVarying, positionWorld } from 'three/tsl';
import { GMAX } from '../sim/vessel.ts';
import { profTex } from './profile.ts';
import { room } from '../shaders/room.ts';
import { noise, fbm, safe } from '../shaders/noise.ts';
import { body, gp as gpL, LEV } from './beer.ts';

export const PLUME_PACE = 0.6;

const rtOpt = { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter };
const rt = () => new RenderTarget(2, 2, rtOpt);

export function createPlume(renderer: WebGPURenderer) {
  const W = 96;
  let H = 128, built = false;
  let vel = [rt(), rt()], dye = [rt(), rt()], pr = [rt(), rt()];
  const div = rt(), curl = rt();
  const U = {
    // Half span in x, floor y, height.
    box: uniform(new Vector3(5, 0, 10)),
    // Level at the axis, slope in x, the bowl floor.
    surf: uniform(new Vector3()), texel: uniform(new Vector2()), up: uniform(new Vector2(0, 1)),
    dt: uniform(0.016), time: uniform(0), seed: uniform(0),
    // x, y, radius, strength; its reach down; its velocity.
    jet: uniform(new Vector4()), jetLen: uniform(0), jetV: uniform(new Vector2()),
    // x, y, radius, rate of the etched dimple's bubbles.
    etch: uniform(new Vector4(0, 0, 1, 0)), gas: uniform(0), stir: uniform(0),
  };
  // Inputs as texture nodes: a pass swaps their textures, not the node.
  const tVel = texture(vel[0].texture), tDye = texture(dye[0].texture), tP = texture(pr[0].texture), tDiv = texture(div.texture), tCurl = texture(curl.texture);
  const at = (t, p) => t.sample(p).level(0);

  const pos = (q) => vec2(q.x.sub(0.5).mul(2).mul(U.box.x), U.box.y.add(q.y.mul(U.box.z)));
  // 1 inside the beer: within the wall, above the floor, below the surface.
  const inside = Fn(([q]) => {
    const p = pos(q);
    const r = texture(profTex, vec2(clamp(p.y.div(GMAX), 0, 1), 0.5)).level(0).y;
    return step(abs(p.x), r.sub(0.08)).mul(step(U.surf.z.add(0.05), p.y)).mul(step(p.y, U.surf.x.add(U.surf.y.mul(p.x))));
  });
  const h = (p) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
  const n2 = Fn(([p]) => {
    const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(vec2(3).sub(f0.mul(2)));
    return mix(mix(h(i), h(i.add(vec2(1, 0))), f.x), mix(h(i.add(vec2(0, 1))), h(i.add(1)), f.x), f.y);
  });
  const dx = () => vec2(U.texel.x, 0), dy = () => vec2(0, U.texel.y);
  const mat = (node) => { const m = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false }); m.outputNode = node; return m; };

  const M = {
    av: mat(Fn(() => {
      const q = uv(), box = vec2(U.box.x.mul(2), U.box.z);
      const v0 = at(tVel, q).xy;
      const v = at(tVel, q.sub(v0.mul(U.dt).div(box))).xy.mul(exp(U.dt.mul(-0.35))).toVar();
      const p = pos(q);
      const gas = at(tDye, q).r;
      // Gas is light: it lifts the beer round it, gently, along true up.
      v.addAssign(U.up.mul(16).mul(gas).mul(U.dt));
      // A faint curl of noise seeds the billows, where there is gas.
      const e = 0.35;
      const qq = p.mul(1.1).add(vec2(0, U.time.mul(-0.6)));
      const cu = vec2(n2(qq.add(vec2(0, e))).sub(n2(qq.sub(vec2(0, e)))), n2(qq.sub(vec2(e, 0))).sub(n2(qq.add(vec2(e, 0))))).div(2 * e);
      v.addAssign(cu.mul(gas.mul(140).add(U.seed)).mul(U.dt));
      // The jet drives the beer under its landing point.
      const d0 = p.sub(U.jet.xy);
      const d = vec2(d0.x, d0.y.add(clamp(d0.y.negate(), 0, U.jetLen)));
      const k = U.jet.w.mul(exp(dot(d, d).negate().div(U.jet.z.mul(U.jet.z))));
      v.assign(mix(v, U.jetV, clamp(k.mul(U.dt).mul(9), 0, 1)));
      return vec4(v.mul(inside(q)), 0, 1);
    })()),
    curl: mat(Fn(() => {
      const q = uv();
      const l = at(tVel, q.sub(dx())).y, r = at(tVel, q.add(dx())).y, b = at(tVel, q.sub(dy())).x, t = at(tVel, q.add(dy())).x;
      return vec4(r.sub(l).sub(t).add(b).mul(0.5), 0, 0, 1);
    })()),
    // Vorticity confinement: it gives back the swirl the grid smears out.
    vort: mat(Fn(() => {
      const q = uv();
      const l = abs(at(tCurl, q.sub(dx())).r), r = abs(at(tCurl, q.add(dx())).r), b = abs(at(tCurl, q.sub(dy())).r), t = abs(at(tCurl, q.add(dy())).r);
      const c = at(tCurl, q).r;
      const f0 = vec2(t.sub(b), l.sub(r));
      const f = f0.div(length(f0).add(1e-4)).mul(c).mul(16);
      const v = at(tVel, q).xy.add(f.mul(U.dt));
      return vec4(clamp(v, -400, 400).mul(inside(q)), 0, 1);
    })()),
    // A neighbour outside the beer mirrors the velocity: no flow through the wall.
    div: mat(Fn(() => {
      const q = uv(), c = at(tVel, q).xy;
      const nb = (o) => select(inside(q.add(o)).greaterThan(0.5), at(tVel, q.add(o)).xy, c.negate());
      return vec4(nb(dx()).x.sub(nb(dx().negate()).x).add(nb(dy()).y).sub(nb(dy().negate()).y).mul(0.5), 0, 0, 1);
    })()),
    press: mat(Fn(() => {
      const q = uv(), c = at(tP, q).r;
      const nb = (o) => select(inside(q.add(o)).greaterThan(0.5), at(tP, q.add(o)).r, c);
      return vec4(nb(dx().negate()).add(nb(dx())).add(nb(dy().negate())).add(nb(dy())).sub(at(tDiv, q).r).mul(0.25), 0, 0, 1);
    })()),
    grad: mat(Fn(() => {
      const q = uv(), c = at(tP, q).r;
      const nb = (o) => select(inside(q.add(o)).greaterThan(0.5), at(tP, q.add(o)).r, c);
      const v = at(tVel, q).xy.sub(vec2(nb(dx()).sub(nb(dx().negate())), nb(dy()).sub(nb(dy().negate()))).mul(0.5));
      return vec4(v.mul(inside(q)), 0, 1);
    })()),
    ad: mat(Fn(() => {
      const q = uv(), box = vec2(U.box.x.mul(2), U.box.z);
      const v = at(tVel, q).xy;
      // Fine bubbles rise slowly through the beer, so the cloud clears from the floor up.
      const from = q.sub(v.add(U.up.mul(0.5)).mul(U.dt).div(box));
      // A trace that starts in the wall would bring in nothing: the gas would leak away there.
      const g = at(tDye, select(inside(from).greaterThan(0.5), from, q)).r.toVar();
      const p = pos(q);
      // Bubbles join the head at the surface, and the rest thin out slowly.
      const under = U.surf.x.add(U.surf.y.mul(p.x)).sub(p.y);
      // While the jet pours, thin gas goes fast, so the cloud is a tight plume.
      // Once it stops, what is left fades slowly: a faint golden smoke that lingers and settles.
      const fade = mix(float(0.09), float(1).sub(smoothstep(0, 0.3, g)).mul(1.1).add(0.3), U.jet.w);
      g.mulAssign(exp(U.dt.negate().mul(fade.add(float(1).sub(smoothstep(0, 0.5, under)).mul(0.16)))));
      const d0 = p.sub(U.jet.xy);
      const d = vec2(d0.x, d0.y.add(clamp(d0.y.negate(), 0, U.jetLen)));
      g.addAssign(U.gas.mul(U.jet.w).mul(exp(dot(d, d).negate().div(U.jet.z.mul(U.jet.z)))).mul(U.dt).add(U.stir));
      // The etched dimple in the bowl floor makes bubbles for as long as the beer holds gas.
      const de = p.sub(U.etch.xy);
      g.addAssign(U.etch.w.mul(exp(dot(de, de).negate().div(U.etch.z.mul(U.etch.z)))).mul(U.dt));
      return vec4(min(g, 1.5).mul(inside(q)), 0, 0, 1);
    })()),
  };
  const quad = new QuadMesh();
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); quad.render(renderer); };
  const clearAll = () => {
    renderer.setClearColor(0x000000, 0);
    for (const t of [...vel, ...dye, ...pr, div, curl]) { renderer.setRenderTarget(t); renderer.clear(); }
  };
  const pl = {
    U,
    get texture() { return dye[0].texture; },
    // Fit the grid to a slice: half span in x, floor y, height.
    fit(xmax: number, y0: number, height: number) {
      H = Math.round(W * height / (2 * xmax));
      for (const t of [...vel, ...pr, div, curl]) t.setSize(W, H);
      // The gas grid is finer than the flow grid, so its threads stay thin.
      for (const t of dye) t.setSize(W * 2, H * 2);
      U.box.value.set(xmax, y0, height);
      U.texel.value.set(1 / W, 1 / H);
      built = true;
      clearAll();
    },
    clear() { if (built) clearAll(); },
    async compile() { for (const m of Object.values(M)) { quad.material = m; await renderer.compileAsync(quad, quad.camera); } },
    step(dt: number, o: { level: number; slope: number; floor: number; time: number; gas: number; stir: number; up?: { x: number; y: number };
      jet: null | { x: number; y: number; r: number; len: number; vx: number; vy: number }; etch: null | { x: number; y: number; r: number; rate: number } }) {
      if (!built) return;
      U.dt.value = Math.min(dt, 1 / 30);
      U.time.value = o.time;
      U.surf.value.set(o.level, o.slope, o.floor);
      U.seed.value = o.stir * 400;
      U.stir.value = o.stir;
      if (o.up) U.up.value.set(o.up.x, o.up.y).normalize();
      U.gas.value = o.gas;
      if (o.jet) { U.jet.value.set(o.jet.x, o.jet.y, o.jet.r, 1); U.jetV.value.set(o.jet.vx, o.jet.vy); U.jetLen.value = o.jet.len; } else U.jet.value.w = 0;
      if (o.etch) U.etch.value.set(o.etch.x, o.etch.y, o.etch.r, o.etch.rate); else U.etch.value.w = 0;
      tDye.value = dye[0].texture;
      tVel.value = vel[0].texture; pass(M.av, vel[1]);
      tVel.value = vel[1].texture; pass(M.curl, curl);
      tCurl.value = curl.texture; pass(M.vort, vel[0]);
      tVel.value = vel[0].texture; pass(M.div, div);
      tDiv.value = div.texture;
      for (let i = 0; i < 20; i++) { tP.value = pr[0].texture; pass(M.press, pr[1]); pr.reverse(); }
      tP.value = pr[0].texture; pass(M.grad, vel[1]);
      vel.reverse();
      tVel.value = vel[0].texture; pass(M.ad, dye[1]);
      dye.reverse();
    },
  };
  return pl;
}

// The cloud's texture and its frame, shared by the card, the beer and the fizz.
// Until the plume runs, the cloud is one empty texel.
const noCloud = new DataTexture(new Float32Array(4), 1, 1, RGBAFormat, FloatType);
noCloud.needsUpdate = true;
export const cloud = {
  tex: texture(noCloud),
  // Half span in x, floor y, height, on.
  k: uniform(new Vector4(5, 0, 1, 0)),
  z: uniform(0),
};
export const cloudAt = (p) => cloud.tex.sample(vec2(p.x.div(cloud.k.x.mul(2)).add(0.5), p.y.sub(cloud.k.y).div(cloud.k.z))).r;

/* ---------- K3 lighting: Fire's smoke shading (shared/fire.js, volume()), in the card's plane ---------- */
const ABSORB = 2.0, AMBIENT = 0.5, POWDER = 0.59, MULTI = 1.0;
const smokeT = (p, Lg) => {
  // Three taps toward the lamp; the far tap stands for the rest of the cloud.
  const sum = cloudAt(p.add(Lg.mul(0.2))).mul(0.2).add(cloudAt(p.add(Lg.mul(0.55))).mul(0.35)).add(cloudAt(p.add(Lg.mul(1.2))).mul(0.65));
  const tau = sum.mul(ABSORB * 2.2);
  const beer = exp(tau.negate());
  const ms = exp(tau.mul(-0.25)).mul(0.5);
  const base = mix(beer, beer.add(ms), MULTI);
  const powder = float(1).sub(exp(tau.mul(-2)));
  return clamp(mix(base, base.mul(powder), POWDER).add(AMBIENT), 0, 1);
};
/* ---------- end K3 lighting ---------- */

// The card in the jet's plane: golden smoke, never opaque, with a soft glow.
export function createPlumeCard() {
  const cardY = uniform(0);
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    stencilWrite: true, stencilWriteMask: 0, stencilRef: 1, stencilFunc: EqualStencilFunc,
    stencilFail: KeepStencilOp, stencilZFail: KeepStencilOp, stencilZPass: KeepStencilOp });
  // The card's own plane maps to the slice: x across, y up.
  const vP = tslVarying(vec2(positionGeometry.x, positionGeometry.y.add(cardY)), 'vPlumeP');
  m.colorNode = Fn(() => {
    const vW = positionWorld;
    const wall = gpL(vW.y).y, rr = length(vW.xz);
    If(vW.y.greaterThan(LEV(vW.xz).sub(0.03)).or(rr.greaterThan(wall.sub(0.05))), () => { Discard(); });
    // The billows come from the grid fluid; a small waver hides its cells.
    const t = room.time;
    const wv = vec2(noise(vP.mul(2.3).add(vec2(0, t.mul(-0.8)))), noise(vP.mul(2.3).add(vec2(float(5.2), t.mul(-0.6))))).sub(0.5);
    const p = vP.add(wv.mul(0.12)).toVar();
    // Golden smoke (Tom, 2026-11-29): the gas reads as a lit cloud, with no bubble cells.
    // Thin gas does not draw, so the cloud stays a plume and does not veil the whole body.
    const g = max(cloudAt(p).sub(0.04), 0).mul(fbm(vP.mul(2.6).add(vec2(0, t.mul(-0.35)))).mul(0.6).add(0.7));
    // Thick gas draws like thin gas: the cloud never goes opaque, so the gold always shows through.
    const dens = float(1).sub(exp(min(g, 0.45).mul(-2.2))).mul(0.34).div(1 - Math.exp(-0.45 * 2.2));
    // The lamp stands behind and above, a little left.
    const lit = smokeT(p, normalize(vec2(-0.45, 0.9)));
    // The beer's own colour, deepened: the smoke is gold, not white.
    const gold = room.lamp.mul(exp(body.sigma.mul(-3.2)));
    const col = gold.mul(lit.mul(0.78).add(0.26));
    const edge = float(1).sub(smoothstep(wall.mul(0.85), wall.sub(0.05), rr));
    const a = dens.mul(edge);
    // A soft glow round the cloud: light the gas scatters into the beer near it.
    const halo = cloudAt(p.add(vec2(0.4, 0))).add(cloudAt(p.sub(vec2(0.4, 0)))).add(cloudAt(p.add(vec2(0, 0.4)))).add(cloudAt(p.sub(vec2(0, 0.4)))).mul(0.25);
    const glow = gold.mul(0.2).mul(float(1).sub(exp(halo.mul(-2.5)))).mul(edge);
    return vec4(safe(col.mul(a).add(glow)), a.mul(0.8));
  })();
  const mesh = new Mesh(new PlaneGeometry(1, 1), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2.5;
  return {
    mesh,
    fit(xmax: number, y0: number, height: number) {
      mesh.geometry.dispose();
      mesh.geometry = new PlaneGeometry(2 * xmax, height);
      cardY.value = y0 + height / 2;
      mesh.position.y = y0 + height / 2;
    },
  };
}
