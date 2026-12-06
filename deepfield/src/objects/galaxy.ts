// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A disc galaxy as one marched volume: starlight glows, dust absorbs.
// K: the dust is Star Chart's 3C 273 craft in TSL (QBAKE, the Epsilon Aurigae march).
// Worley billows, eroded by value noise, sheared into trailing chevrons.
// Front to back, interleaved gradient noise jitter, Beer-Lambert, one-step self-shade.
import {
  Fn, Loop, If, Break, float, vec2, vec3, vec4, uniform, texture3D, positionWorld, cameraPosition, screenCoordinate,
  normalize, length, atan, cos, sin, exp, log, pow, sqrt, max, min, abs, clamp, fract, dot, step, mix,
} from 'three/tsl';
import { BackSide, BoxGeometry, CustomBlending, Mesh, MeshBasicNodeMaterial, OneFactor, OneMinusSrcAlphaFactor } from 'three/webgpu';
import type { Data3DTexture } from 'three/webgpu';
import type { Disc } from '../objects.ts';

const TAU = Math.PI * 2;
// Steps above the dust layer, in it, and below it.
const N1 = 18, N2 = 44, N3 = 18;
// Dust dims blue more than red, so the lanes redden what shines through.
const KAPPA = vec3(0.72, 1.0, 1.38);
// Linear light colours: old stars, the disc, young stars, glowing hydrogen, lit dust.
const C_OLD = vec3(1.0, 0.7, 0.42), C_DISC = vec3(1.0, 0.82, 0.62), C_YOUNG = vec3(0.42, 0.6, 1.0);
const C_PINK = vec3(1.0, 0.3, 0.5), C_BLUE = vec3(0.55, 0.72, 1.0), C_DUST = vec3(0.9, 0.62, 0.42);
// Billow cells round the disc at its edge, and through the dust layer.
const CELLS = 40, CELLS_Y = 2.6;

// The smooth step for either order of edges; WGSL leaves a reversed smoothstep undefined.
// x squared; WGSL pow() of a negative base is undefined.
const sq = (x) => x.mul(x);
const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };

// The flat rotation curve's shape, in JS and in TSL.
const vcJS = (r: number, rt: number) => 1 - Math.exp(-r / rt);

export type Galaxy = { mesh: Mesh; U: Record<string, { value: number }>; omegaP: number; omK: number };

export function createGalaxy(g: Disc, noise: Data3DTexture): Galaxy {
  const R = g.R, HD = g.hd * 2.5, RB = R * 1.15, H = g.H;
  // Angular speed in turns per base turn; 1 at the half-light radius.
  const omK = g.rhl / vcJS(g.rhl, g.rt);
  const omegaP = vcJS(g.rco, g.rt) / g.rco * omK;
  const tanP = Math.tan(g.arms.pitch * Math.PI / 180);
  const U = {
    // The arm pattern's angle, in turns.
    pat: uniform(0),
    // Each flow phase's own time and offset, in turns; wA is phase A's weight.
    tA: uniform(0), tB: uniform(0), offA: uniform(0), offB: uniform(0.5), wA: uniform(1),
    dustK: uniform(g.dust.k), starL: uniform(1), knotL: uniform(1),
  };

  const tex = (q) => texture3D(noise, q.div(8)).level(0);
  // A point of the billow field: polar, sheared along the arms.
  const dustQ = (rf, ang, yu) => {
    const rs = rf.mul(CELLS);
    return vec3(cos(ang).mul(rs), yu.mul(CELLS_Y), sin(ang).mul(rs));
  };
  // K: torusDust and epsDust. fill closes the gaps where the dust is dense.
  const billow = (n, fill) => {
    const w = n.r.mul(0.78).add(n.b.mul(0.26)).add(n.g.mul(0.2));
    return sstep(0.6, 0.4, w.sub(fill.mul(0.26)));
  };

  const mat = new MeshBasicNodeMaterial({ side: BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false });
  mat.blending = CustomBlending;
  mat.blendSrc = OneFactor;
  mat.blendDst = OneMinusSrcAlphaFactor;

  const out = Fn(() => {
    const ro = cameraPosition, rd = normalize(positionWorld.sub(ro)).toVar();
    const L = vec3(0).toVar(), T = vec3(1).toVar();
    // The ray against the bounding slab and cylinder.
    const ry = step(0, rd.y).mul(2).sub(1).mul(max(abs(rd.y), 1e-5));
    const ty1 = float(-H).sub(ro.y).div(ry), ty2 = float(H).sub(ro.y).div(ry);
    const a = max(dot(rd.xz, rd.xz), 1e-8), b = dot(ro.xz, rd.xz), c = dot(ro.xz, ro.xz).sub(RB * RB);
    const disc = b.mul(b).sub(a.mul(c)), hs = sqrt(max(disc, 0));
    const tLo = max(max(min(ty1, ty2), b.negate().sub(hs).div(a)), 0);
    const tHi = min(max(ty1, ty2), b.negate().add(hs).div(a));
    If(disc.greaterThan(0).and(tHi.greaterThan(tLo)), () => {
      // The dust layer splits the march: most steps go where the dust is.
      const td1 = float(-HD).sub(ro.y).div(ry), td2 = float(HD).sub(ro.y).div(ry);
      const sIn = clamp(min(td1, td2), tLo, tHi), sOut = clamp(max(td1, td2), tLo, tHi);
      const dt1 = sIn.sub(tLo).div(N1), dt2 = sOut.sub(sIn).div(N2), dt3 = tHi.sub(sOut).div(N3);
      // K: interleaved gradient noise breaks step bands cleanly, as in 3C 273.
      const jq = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5);
      Loop(N1 + N2 + N3, ({ i }) => {
        If(T.g.lessThan(0.004), () => { Break(); });
        // Step masks pick the segment; select() would hide shared maths in one branch.
        const ii = float(i), fi = ii.add(0.5).add(jq);
        const m1 = step(ii, N1 - 0.5), m2 = step(ii, N1 + N2 - 0.5).sub(m1), m3 = float(1).sub(m1).sub(m2);
        const t = m1.mul(tLo.add(fi.mul(dt1))).add(m2.mul(sIn.add(fi.sub(N1).mul(dt2)))).add(m3.mul(sOut.add(fi.sub(N1 + N2).mul(dt3))));
        const dt = m1.mul(dt1).add(m2.mul(dt2)).add(m3.mul(dt3));
        const p = ro.add(rd.mul(t)).toVar();
        const r = length(p.xz).toVar(), rf = r.div(R).toVar(), h = p.y;
        const phi = atan(p.z, p.x);
        // The arm pattern turns rigid; thp is the angle in its frame.
        const thp = phi.sub(U.pat.mul(TAU)).toVar();
        // The arms wander a little, in the pattern's frame.
        const wob = tex(vec3(cos(thp).mul(r), 0.37, sin(thp).mul(r)).mul(0.11)).g.sub(0.5).mul(2.2);
        const lr = log(max(rf, 0.02).div(g.arms.start)).toVar();
        const psi = thp.sub(lr.div(tanP)).mul(g.arms.m).add(wob).toVar();
        const env = sstep(g.arms.start, g.arms.start + 0.14, rf).mul(sstep(1.15, 0.8, rf));
        const arm = pow(max(cos(psi).mul(0.5).add(0.5), 0), g.arms.sharp)
          .add(pow(max(cos(psi.add(Math.PI)).mul(0.5).add(0.5), 0), g.arms.sharp).mul(g.arms.minor)).mul(env).mul(g.arms.amp).toVar();
        // The dust lane runs along each arm's inner edge.
        const psiD = psi.sub(0.55);
        const armD = pow(max(cos(psiD).mul(0.5).add(0.5), 0), g.arms.sharp * 2.2)
          .add(pow(max(cos(psiD.add(Math.PI)).mul(0.5).add(0.5), 0), g.arms.sharp * 2.2).mul(g.arms.minor)).mul(env).toVar();

        // Starlight. The bulge, the bar and the halo are old and gold.
        const s = sqrt(r.mul(r).add(sq(h.div(g.bulge.q))));
        const jb = exp(sqrt(s.div(g.bulge.a).add(0.01)).mul(-3)).mul(20 * g.bulge.L);
        const xb = r.mul(cos(thp)), zb = r.mul(sin(thp));
        const jbar = exp(sq(xb.div(g.bar.len)).add(sq(zb.div(g.bar.w))).add(sq(h.div(g.bar.w * 0.5))).negate()).mul(g.bar.L);
        const sh = length(vec3(p.x, p.y.div(0.85), p.z));
        const jh = pow(sq(sh.div(g.halo.a)).add(1), -1.5).mul(g.halo.L);
        // The windows fade all light to nothing inside the bounding volume.
        // The round parts take an ellipsoid, so no box edge shows.
        const win = sstep(RB, RB * 0.82, r).mul(sstep(H, H * 0.8, abs(h)));
        const winS = sstep(1, 0.55, length(vec3(p.x.div(RB), h.div(H), p.z.div(RB))));
        const jd = exp(r.div(-g.Rd)).mul(exp(abs(h).div(-g.hz))).mul(arm.mul(0.5).add(0.75)).mul(g.disc.L);
        const jy = pow(arm, 2.5).mul(exp(r.div(-1.3 * g.Rd))).mul(exp(sq(h.div(g.hz * 0.5)).negate())).mul(g.disc.young);
        const em = C_OLD.mul(jb.add(jbar).add(jh).mul(winS)).add(C_DISC.mul(jd).add(C_YOUNG.mul(jy)).mul(win)).mul(U.starL).toVar();

        // Dust, only in the dust layer.
        const rho = float(0).toVar();
        If(abs(h).lessThan(HD).and(rf.lessThan(1.15)), () => {
          const yu = h.div(HD);
          const vert = exp(sq(h.div(g.hd)).negate());
          const radial = sstep(g.dust.inner, g.dust.inner + 0.1, rf).mul(sstep(g.dust.edge + 0.12, g.dust.edge - 0.15, rf));
          const ring = exp(sq(rf.sub(g.dust.ring[0]).div(g.dust.ring[1])).negate()).mul(g.dust.ring[2]);
          const dEnv = armD.mul(1 - g.dust.floor).add(g.dust.floor).mul(g.dust.arm).add(ring).mul(radial).toVar();
          const fill = clamp(dEnv.mul(1.2).sub(0.2), -0.4, 1);
          // Each flow phase carries the billows at the disc's own speed, then resets unseen.
          const om = float(1).sub(exp(r.div(-g.rt))).div(max(r, 0.05)).mul(omK).sub(omegaP);
          // The billows lean one cell along the arm per cell outward.
          const shear = lr.mul(-1.2);
          const angA = phi.div(TAU).sub(U.pat).sub(om.mul(U.tA)).sub(U.offA).mul(TAU).add(shear);
          const angB = phi.div(TAU).sub(U.pat).sub(om.mul(U.tB)).sub(U.offB).mul(TAU).add(shear);
          const nA = tex(dustQ(rf, angA, yu)), nB = tex(dustQ(rf, angB, yu));
          // K: QBAKE's shade: the dust one step toward the light at the centre.
          const rIn = max(rf.sub(0.035), 0.01), yIn = yu.mul(0.85);
          const sA = tex(dustQ(rIn, angA, yIn)), sB = tex(dustQ(rIn, angB, yIn));
          const wB = float(1).sub(U.wA);
          const d = billow(nA, fill).mul(U.wA).add(billow(nB, fill).mul(wB));
          const shd = billow(sA, fill).mul(U.wA).add(billow(sB, fill).mul(wB));
          rho.assign(d.mul(dEnv).mul(vert).mul(U.dustK));
          // K: selfSh = 0.06 + exp(-1.85 * shade), as the 3C 273 band.
          const selfSh = exp(shd.mul(-1.85)).add(0.06);
          const lc = float(g.bulge.L * 0.9).div(r.mul(r).add(h.mul(h)).div(g.bulge.a * g.bulge.a * 4).add(0.3)).add(exp(r.div(-g.Rd)).mul(g.disc.L));
          em.addAssign(C_DUST.mul(rho.mul(0.06).mul(lc).mul(selfSh)));
          // Star-forming knots ride the flow: pink hydrogen, or a blue young cluster.
          const kA = sstep(0.17, 0.05, nA.b.mul(1.25)), kB = sstep(0.17, 0.05, nB.b.mul(1.25));
          const kn = kA.mul(U.wA).add(kB.mul(wB)).mul(pow(arm, 1.2)).mul(vert).mul(g.disc.knots).mul(U.knotL);
          const hue = step(0.55, nA.a.mul(U.wA).add(nB.a.mul(wB)));
          em.addAssign(mix(C_PINK, C_BLUE, hue).mul(kn));
        });
        L.addAssign(T.mul(em).mul(dt));
        T.mulAssign(exp(KAPPA.mul(rho.mul(dt).negate())));
      });
    });
    return vec4(L, float(1).sub(T.g));
  });
  mat.fragmentNode = out();

  const mesh = new Mesh(new BoxGeometry(RB * 2, H * 2, RB * 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return { mesh, U, omegaP, omK };
}
