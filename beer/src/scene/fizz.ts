// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The fizz: every bubble is a sprite placed by its kind, from time alone.
// 0 train: from a nucleation site; radius grows linearly, so height grows as age cubed.
// 1 wall: clings to the glass after the pour, grows, lets go and rises.
// 2 surge: fine bubbles that roll up in a slow vortex after the pour.
// 3 pop: a sparkle where a bubble bursts; 4 spray: a droplet thrown up by a burst.
// The same maths as FIZZ_VS, FIZZ_FS and fizzGeometry() at c1e9e727.
import { Fn, If, Discard, vec2, vec3, vec4, float, uniform, attribute, varyingProperty, texture, select, length, dot, abs, sin, cos, fract, mod, sqrt, exp, max, min, mix, clamp, smoothstep, step,
  positionGeometry, cameraViewMatrix, cameraProjectionMatrix } from 'three/tsl';
import { CustomBlending, DataTexture, EqualStencilFunc, InstancedBufferAttribute, InstancedBufferGeometry, KeepStencilOp, Mesh, MeshBasicNodeMaterial, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Vector4 } from 'three/webgpu';
import { room } from '../shaders/room.ts';
import { body, gp, LEV } from './beer.ts';
import { trace } from './trace.ts';
import { lerp } from '../util.ts';
import type { Vessel } from '../sim/vessel.ts';

// No plume yet: the surge reads an empty cloud.
const noCloud = new DataTexture(new Float32Array(4), 1, 1);
noCloud.needsUpdate = true;

export const fizz = {
  on: uniform(0), wall: uniform(0), wallT: uniform(0), fizz: uniform(0.6),
  focus: uniform(30), coc: uniform(0.35), px: uniform(0.001),
  // Landing point and strength of the jet's splash.
  splash: uniform(new Vector4()),
  // The plume's cloud: half span in x, floor y, height, on; and its plane's z.
  cloudK: uniform(new Vector4(5, 0, 1, 0)), plumeZ: uniform(0),
  cloud: texture(noCloud),
};
const KEY = vec3(1, 0.95, 0.88);
const h1 = (n) => fract(sin(n.mul(127.1)).mul(43758.5453));

const vQ = varyingProperty('vec2', 'vFizzQ'), vA = varyingProperty('float', 'vFizzA'), vKind = varyingProperty('float', 'vFizzKind');

const fizzVertex = Fn(() => {
  const aA = attribute('aA', 'vec4'), aB = attribute('aB', 'vec4');
  const kind = aA.x, seed = aA.y, k = aA.z;
  const c = vec3(0).toVar(), R = float(0).toVar(), alpha = float(0).toVar();
  const level = body.level, gyb = trace.gyb;
  const depth = level.sub(gyb);
  const t = room.time;
  If(fizz.on.greaterThan(0.5).and(depth.greaterThan(0.3)), () => {
    If(kind.lessThan(0.5), () => {
      // A train: bubbles leave the site at a steady rate and reach the top at the end of their life.
      // Each site fires at its own pace, and no two gaps are quite equal.
      const life = h1(seed.mul(3.7)).mul(1.6).add(1.9);
      const age = fract(t.div(life).add(k.add(h1(seed.mul(11).add(k.mul(0.731))).sub(0.5).mul(0.45)).div(40)).add(seed)).mul(life);
      const y0 = max(aB.y, gyb.add(0.15));
      const A = level.sub(y0).div(life.mul(life).mul(life));
      c.assign(vec3(aB.x, y0.add(A.mul(age).mul(age).mul(age)), aB.z));
      // Trains rise near straight; the big bubbles at the top sway a little.
      const sway = vec2(sin(age.mul(9).add(seed.mul(40))), cos(age.mul(7).add(seed.mul(20)))).mul(age.mul(age).mul(0.006));
      c.assign(c.add(vec3(sway.x, 0, sway.y)));
      // A centre site twists: its train winds round the axis as it climbs.
      const tw = float(1).sub(smoothstep(0.25, 0.35, length(aB.xz)));
      const wind = vec2(sin(age.mul(2.4).add(seed.mul(31))), cos(age.mul(2.4).add(seed.mul(31)))).mul(tw.mul(min(age.mul(0.16).add(0.05), 0.4)));
      c.assign(c.add(vec3(wind.x, 0, wind.y)));
      R.assign(age.div(life).mul(0.04).add(0.008).mul(fizz.fizz.mul(0.4).add(0.8)));
      alpha.assign(step(fract(seed.mul(7.3)), fizz.fizz.mul(0.75).add(0.25)));
    }).ElseIf(kind.lessThan(1.5), () => {
      // A wall bubble: grow in place, then rise.
      const P = h1(seed.mul(3.1)).mul(8).add(6);
      const tau = mod(fizz.wallT.add(seed.mul(P)), P);
      const y = mix(gyb.add(0.4), level.sub(0.3), aB.y).toVar();
      const grow = clamp(tau.div(P.mul(0.7)), 0, 1);
      R.assign(aB.z.mul(0.55).mul(grow).add(0.004));
      const rise = max(tau.sub(P.mul(0.7)), 0);
      y.addAssign(rise.mul(rise).mul(4).add(rise.mul(2)));
      const rr = gp(y).y.sub(R.mul(0.9));
      c.assign(vec3(sin(aB.x).mul(rr), y, cos(aB.x).mul(rr)));
      alpha.assign(step(h1(seed.mul(5.7)), fizz.wall));
    }).ElseIf(kind.lessThan(2.5), () => {
      // The surge: a cloud that rolls up and around.
      const f = fract(aB.w.add(t.mul(aB.y.mul(0.04).add(0.05))));
      const y = gyb.add(0.2).add(f.mul(depth.sub(0.3)));
      const ang = aB.x.add(t.mul(float(1).sub(aB.z).mul(0.35).add(0.25)));
      const rr = aB.z.mul(gp(y).y.sub(0.15));
      c.assign(vec3(sin(ang).mul(rr), y, cos(ang).mul(rr)));
      R.assign(aB.y.mul(0.009).add(0.005));
      // The cloud shows only where the plume has gas, near the jet's plane (Tom, 2026-11-29).
      const lg = clamp(fizz.cloud.sample(vec2(c.x.div(fizz.cloudK.x.mul(2)).add(0.5), c.y.sub(fizz.cloudK.y).div(fizz.cloudK.z))).level(0).r.mul(1.7), 0, 1);
      const dzp = c.z.sub(fizz.plumeZ).div(1.3);
      const lg2 = lg.mul(exp(dzp.mul(dzp).negate()));
      alpha.assign(lg2.mul(0.45).mul(smoothstep(0, 0.15, f)).mul(smoothstep(1, 0.8, f)).mul(step(h1(seed.mul(9.1)), lg2.mul(1.2))));
    }).Else(() => {
      // A burst at the top: a sparkle, then droplets thrown up.
      const rate = fizz.fizz.mul(1.2).add(0.6);
      const tb = fract(t.mul(rate).mul(h1(seed).add(0.5)).add(seed));
      const rr = sqrt(aB.y).mul(gp(level).y.sub(0.2));
      const xz0 = vec2(sin(aB.x).mul(rr), cos(aB.x).mul(rr));
      // On a tilted surface, keep the pop inside the wall at its height.
      const rw = max(gp(LEV(xz0).add(0.02)).y.sub(0.25), 0);
      const xz = xz0.mul(min(float(1), rw.div(max(rr, 1e-3))));
      c.assign(vec3(xz.x, LEV(xz).add(0.02), xz.y));
      If(kind.lessThan(3.5), () => {
        R.assign(float(1).sub(tb.div(0.05)).mul(0.06));
        alpha.assign(step(tb, 0.05));
      }).Else(() => {
        const tt = tb.mul(0.6).div(max(rate, 0.1));
        const vy = h1(seed.mul(2.3)).mul(22).add(18), vx = h1(seed.mul(4.1)).sub(0.5).mul(10);
        c.addAssign(vec3(vx.mul(tt), vy.mul(tt).sub(tt.mul(tt).mul(490)), h1(seed.mul(6.7)).sub(0.5).mul(10).mul(tt)));
        R.assign(0.012);
        alpha.assign(step(tb, 0.12).mul(step(LEV(c.xz), c.y)));
      });
      alpha.mulAssign(step(0.15, fizz.fizz));
    });
    If(c.y.greaterThan(LEV(c.xz).sub(R.mul(0.6))).and(kind.lessThan(2.5)), () => { alpha.assign(0); });
  });
  // Splash: while the jet lands, spray droplets leap from where it hits.
  If(kind.greaterThan(3.5).and(fizz.splash.w.greaterThan(0.05)).and(h1(seed.mul(8.3)).lessThan(0.7)), () => {
    const ts = fract(t.mul(2.2).mul(h1(seed.mul(1.7)).add(0.6)).add(seed.mul(3.1)));
    const an = h1(seed.mul(2.9)).mul(6.2832), sp = h1(seed.mul(5.3)).mul(16).add(6);
    const vel = vec3(cos(an).mul(sp), h1(seed.mul(7.1)).mul(30).add(22), sin(an).mul(sp));
    const tt = ts.mul(0.22);
    const p = fizz.splash.xyz.add(vel.mul(tt)).add(vec3(0, tt.mul(tt).mul(-490), 0)).toVar();
    // Droplets stay inside the glass and end at the surface.
    const rw = max(gp(clamp(p.y, gyb, trace.gh)).y.sub(0.2), 0);
    const k2 = min(float(1), rw.div(max(length(p.xz), 1e-3)));
    p.assign(vec3(p.x.mul(k2), p.y, p.z.mul(k2)));
    c.assign(p);
    R.assign(h1(seed.mul(9.7)).mul(0.014).add(0.012));
    alpha.assign(step(ts, 0.9).mul(fizz.splash.w).mul(step(gyb, c.y)).mul(step(c.y, trace.gh)));
  });
  // Out of focus, a bubble spreads into a soft disc and dims.
  const view = cameraViewMatrix.mul(vec4(c, 1)).toVar();
  const dz = view.z.negate();
  const coc = abs(dz.sub(fizz.focus)).div(dz).mul(fizz.coc);
  const Rd = max(max(R, coc), fizz.px.mul(dz));
  const a = alpha.mul(clamp(R.mul(R).div(Rd.mul(Rd)).mul(1.6), 0, 1));
  vA.assign(a);
  vQ.assign(positionGeometry.xy);
  vKind.assign(kind);
  const off = positionGeometry.xy.mul(Rd);
  const viewQ = vec4(view.x.add(off.x), view.y.add(off.y), view.z, view.w);
  return select(a.lessThan(0.004), vec4(2, 2, 2, 1), cameraProjectionMatrix.mul(viewQ));
});

export function createFizz() {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    // Only inside the glass's silhouette.
    stencilWrite: true, stencilWriteMask: 0, stencilRef: 1, stencilFunc: EqualStencilFunc,
    stencilFail: KeepStencilOp, stencilZFail: KeepStencilOp, stencilZPass: KeepStencilOp });
  m.vertexNode = fizzVertex();
  m.colorNode = Fn(() => {
    const d = length(vQ);
    If(d.greaterThan(1), () => { Discard(); });
    const lit = room.lamp.mul(exp(body.sigma.mul(-2)));
    const col = vec3(0).toVar(), a = float(0).toVar();
    If(vKind.greaterThan(2.5).and(vKind.lessThan(3.5)), () => {
      // A burst: a tiny star.
      const star = exp(d.mul(d).mul(-14)).add(exp(abs(vQ.x).mul(-34)).mul(exp(abs(vQ.y).mul(-4))).mul(0.3)).add(exp(abs(vQ.y).mul(-34)).mul(exp(abs(vQ.x).mul(-4))).mul(0.3));
      col.assign(KEY.mul(1.6).add(lit).mul(star));
    }).ElseIf(vKind.greaterThan(3.5), () => {
      col.assign(KEY.mul(0.6).add(lit).mul(exp(d.mul(d).mul(-5))));
    }).Else(() => {
      // A bubble is a gas lens in the beer: a dark ring, a bright core, a key glint.
      const ring = smoothstep(0.5, 0.9, d).mul(smoothstep(1, 0.92, d));
      const core = smoothstep(0.62, 0.15, length(vQ.sub(vec2(0.05, -0.12))));
      const go = vQ.sub(vec2(-0.32, 0.38));
      const glint = exp(dot(go, go).mul(-70));
      const lq = d.sub(0.78).div(0.07);
      const lip = exp(lq.mul(lq).negate()).mul(smoothstep(-0.2, -0.7, vQ.y));
      col.assign(lit.mul(core.mul(1.1).add(lip.mul(0.6))).add(KEY.mul(2.4).mul(glint)));
      a.assign(ring.mul(0.55).mul(smoothstep(1, 0.85, d)).add(float(1).sub(ring).mul(0.08)));
    });
    return vec4(col.mul(vA), a.mul(vA));
  })();
  const mesh = new Mesh(new InstancedBufferGeometry(), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return { mesh };
}

/* ---------- the sprites ---------- */
const NTRAIN = 15, PER = 40, NWALL = 420, NSURGE = 2600, NPOP = 160;
export function fizzGeometry(glass: Vessel, etched: boolean): InstancedBufferGeometry {
  const A: number[] = [], B: number[] = [];
  let seed = 11;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const sites: number[][] = [];
  // The etched mark: a ring of sites in the floor. Scratches: points on the wall.
  // An etched glass packs its floor sites in the centre: one thick column.
  // Its wall sources sit low, on the bottom of the bell.
  for (let i = 0; i < 7; i++) {
    const a = (i + 0.3 * r()) / 7 * Math.PI * 2, rr = etched ? 0.04 + 0.2 * r() : 0.35 + 0.6 * r();
    sites.push([rr * Math.sin(a), glass.ybot + 0.2, rr * Math.cos(a), 1]);
  }
  for (let i = 7; i < NTRAIN; i++) {
    const y = etched ? lerp(glass.ybot + 0.5, glass.ybot + 2.2, r()) : lerp(glass.ybot + 0.8, glass.ybot + 6, r());
    const a = r() * Math.PI * 2, rr = Math.max(glass.ri(y) - 0.12, 0.3);
    sites.push([rr * Math.sin(a), y, rr * Math.cos(a), 1]);
  }
  sites.forEach((s, si) => { for (let k = 0; k < PER; k++) { A.push(0, si * 0.137 + 0.01, k, 0); B.push(...s); } });
  for (let i = 0; i < NWALL; i++) { A.push(1, r(), 0, 0); B.push(r() * Math.PI * 2, r(), 0.03 + 0.06 * r() * r(), 0); }
  for (let i = 0; i < NSURGE; i++) { A.push(2, r(), 0, 0); B.push(r() * Math.PI * 2, r(), Math.sqrt(r()), r()); }
  for (let i = 0; i < NPOP; i++) { const a = r() * Math.PI * 2, rr = r(), s0 = r(); A.push(3, s0, 0, 0); B.push(a, rr, 0, 0); for (let k = 0; k < 3; k++) { A.push(4, s0 + k * 0.17, 0, 0); B.push(a, rr, 0, 0); } }
  const g = new InstancedBufferGeometry().copy(new PlaneGeometry(2, 2) as unknown as InstancedBufferGeometry);
  g.setAttribute('aA', new InstancedBufferAttribute(new Float32Array(A), 4));
  g.setAttribute('aB', new InstancedBufferAttribute(new Float32Array(B), 4));
  g.instanceCount = A.length / 4;
  return g;
}
