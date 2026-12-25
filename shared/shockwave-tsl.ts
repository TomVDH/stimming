// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// A shock wave on WebGPU: a clear shell of pressed air that bends the view, and the ring of dust that it lifts from flat ground.
// It needs no gas and no smoke. The host's own background pass calls it. The numbers follow shockAt() in explosion-drive.ts.
//
// Use, inside Fn():
//   const wave = createShockwave(TSL, THREE);
//   const { bend, edge } = wave.shell(eye, dir);           // look along dir - bend * 0.012, then lighten it by edge
//   const { front, back } = wave.dust(eye, dir, tEnd, light);   // light and cover: back goes behind the smoke
import { gasNoise } from './fluid3d-tsl.js';

const STEPS = 9;

export function createShockwave(T, G) {
  const { Fn, If, Loop, abs, clamp, dot, exp, float, interleavedGradientNoise, length, max, min, screenCoordinate, smoothstep, sqrt, uniform, vec3, vec4 } = T;
  const noise = gasNoise(T);
  const u = {
    // Where it started, its radius, the ground's height under it, and how strong the shell and the dust are.
    at: uniform(new G.Vector3()), radius: uniform(0), ground: uniform(0), shell: uniform(0), dust: uniform(0),
  };
  const fall = (a, b, x) => smoothstep(a, b, x).oneMinus();

  const shellOf = Fn(([ro, rd]) => {
    const out = vec4(0).toVar(), q = ro.sub(u.at).toVar(), R = u.radius;
    If(u.shell.greaterThan(0).and(dot(q, q).greaterThan(R.mul(R))), () => {
      const m = q.sub(rd.mul(dot(q, rd))).toVar(), b = length(m).toVar(), d = b.sub(R).div(R.mul(0.014).add(14)).toVar();
      // Sharp on the outside, soft on the inside.
      const g = d.greaterThan(0).select(exp(d.mul(d).mul(-3)), exp(d.mul(0.55))).mul(smoothstep(0, R.mul(0.05), m.y.add(u.at.y).sub(u.ground))).mul(u.shell).toVar();
      out.assign(vec4(m.div(max(b, 1)).mul(g), g));
    });
    return out;
  });

  // The dust between a and b along the ray, over what lies behind.
  const span = Fn(([ro, rd, a, b, R, W, H, light]) => {
    const col = vec3(0).toVar(), tr = float(1).toVar();
    If(b.greaterThan(a), () => {
      const ds = b.sub(a).div(STEPS).toVar(), t = a.add(ds.mul(interleavedGradientNoise(screenCoordinate))).toVar();
      Loop(STEPS, () => {
        const p = ro.add(rd.mul(t)).sub(vec3(u.at.x, u.ground, u.at.z)).toVar(), back = R.sub(length(p.xz)).div(W).toVar();
        If(back.greaterThanEqual(0).and(back.lessThanEqual(1)), () => {
          // The puffs stand still on the ground while the front runs over them.
          const n = noise(p.mul(0.011)).mul(0.6).add(noise(p.mul(0.031).add(7)).mul(0.4)).toVar();
          const top = H.mul(n.mul(1.5).add(0.35)).mul(smoothstep(0, 0.08, back)).mul(back.mul(-0.6).add(1)).add(1e-3).toVar();
          const al = exp(fall(top.mul(0.35), top, p.y).mul(exp(back.mul(-2.6))).mul(u.dust).mul(ds).mul(-0.012)).oneMinus().toVar();
          col.addAssign(light.mul(tr).mul(al).mul(clamp(p.y.div(H), 0, 1).mul(0.6).add(0.55)).mul(n.mul(0.5).add(0.7)));
          tr.mulAssign(al.oneMinus());
        });
        t.addAssign(ds);
      });
    });
    return vec4(col, tr.oneMinus());
  });

  return {
    u,
    /** edge is how much the ray grazes the shell, 0 to 1; bend is the way that the shell bends it. */
    shell(ro, rd) { const s = shellOf(ro, rd).toVar(); return { edge: s.w, bend: s.xyz }; },
    /** The dust ring in a light: its near side and its far side, with cover in w. tEnd is where the ray stops. */
    dust(ro, rd, tEnd, light) {
      const front = vec4(0).toVar(), back = vec4(0).toVar();
      const high = u.at.y.sub(u.ground), R = sqrt(max(u.radius.mul(u.radius).sub(high.mul(high)), 0)).toVar(), W = R.mul(0.16).add(160).toVar(), H = R.mul(0.022).add(45).toVar();
      If(u.dust.greaterThan(0).and(R.greaterThan(0)).and(abs(rd.y).greaterThan(1e-5)), () => {
        const y0 = u.ground.add(H.mul(1.9)).sub(ro.y).div(rd.y).toVar(), y1 = u.ground.sub(ro.y).div(rd.y).toVar();
        const t0 = max(min(y0, y1), 0).toVar(), t1 = min(max(y0, y1), tEnd).toVar(), q = ro.xz.sub(u.at.xz).toVar();
        const A = dot(rd.xz, rd.xz).toVar(), B = dot(q, rd.xz).toVar(), C = dot(q, q).toVar(), D = B.mul(B).sub(A.mul(C.sub(R.mul(R)))).toVar();
        If(t1.greaterThan(t0).and(D.greaterThan(0)), () => {
          const s = sqrt(D).toVar(), a = B.negate().sub(s).div(A).toVar(), b = s.sub(B).div(A).toVar(), in0 = R.sub(W).toVar(), E = B.mul(B).sub(A.mul(C.sub(in0.mul(in0)))).toVar();
          // A ray that misses the hollow crosses one span; the rest cross two.
          If(E.lessThanEqual(0).or(in0.lessThanEqual(0)), () => {
            front.assign(span(ro, rd, max(a, t0), min(b, t1), R, W, H, light));
          }).Else(() => {
            const e = sqrt(E).toVar();
            front.assign(span(ro, rd, max(a, t0), min(B.negate().sub(e).div(A), t1), R, W, H, light));
            back.assign(span(ro, rd, max(e.sub(B).div(A), t0), min(b, t1), R, W, H, light));
          });
        });
      });
      return { front, back };
    },
  };
}
