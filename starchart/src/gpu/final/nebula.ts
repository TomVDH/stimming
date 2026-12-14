// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The nebulae round their stars, marched front to back through baked dust.
// Kinds: 4 Crab, 5 Ring, 6 Eta Carinae, 7 V838 Monocerotis, 8 Gaia BH1.
// K: ../../render.ts FINAL ophStars, etaNeb, dormantHole, v838Echo, ringNeb, crabNeb.
import { R } from '../../sun.ts';

/** read(p): the baked dust at p in 0 to 1. starfield(fc): the far stars. */
export type NebCtx = {
  N: { fbm }; read(p: unknown): unknown; starfield(fc: unknown): unknown;
  uBow: unknown; uView: unknown; uTime: unknown; uCamW: unknown;
};

export function makeNebula(THREE, TSL, X: NebCtx) {
  const { Break, Fn, If, Loop, abs, clamp, cos, dot, exp, float, floor, fract, fwidth, int, length, max, min, mix, normalize, pow, screenCoordinate, sin, smoothstep, sqrt, transpose, uniform, vec2, vec3, vec4 } = TSL;
  const { N, read, uBow, uView, uTime } = X;
  const uCamM = uniform(new THREE.Matrix3());
  // March steps end at uniforms: D3D keeps the loops.
  const u64 = uniform(64, 'int'), u56 = uniform(56, 'int');
  const bell = (x, w) => exp(pow(x.div(w), 2).negate());
  // Interleaved gradient noise breaks the step bands with no grain.
  const jitter = () => fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5);
  const hash42 = (p) => {
    const q = fract(vec4(p.xyxy).mul(vec4(0.1031, 0.103, 0.0973, 0.1099))).toVar();
    q.addAssign(dot(q, q.wzxy.add(33.33)));
    return fract(q.xxyz.add(q.yzzw).mul(q.zywx));
  };
  // True when w lies outside the baked cube of half size s.
  const outside = (w, s) => abs(w.x).greaterThan(s).or(abs(w.y).greaterThan(s)).or(abs(w.z).greaterThan(s));

  // A dense far star field, bent by Gaia BH1 or seen through the dust's gaps.
  const ophStars = Fn(([sky, pw]) => {
    const acc = vec3(0).toVar();
    const CELL = [0.21, 0.085], ON = [0.42, 0.52];
    for (let L = 0; L < 2; L++) {
      const cell = CELL[L];
      const fade = smoothstep(cell * 0.25, cell * 0.06, pw).toVar();
      If(fade.greaterThan(0), () => {
        const g = floor(sky.div(cell)).toVar();
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const id = g.add(vec2(dx, dy));
          const h = hash42(id.add(L * 43.7 + 11.2)).toVar();
          If(h.w.greaterThanEqual(ON[L]), () => {
            const c = id.add(h.xy.mul(0.76)).add(0.12).mul(cell);
            const dd = length(sky.sub(c));
            const rad = min(pw.mul(L === 0 ? 1.25 : 0.9), cell * 0.14);
            const b = pow(h.z, 2.2).mul(L === 0 ? 0.95 : 0.42).add(0.05);
            const col = mix(vec3(1, 0.76, 0.54), vec3(0.74, 0.86, 1), fract(h.x.mul(17.3)));
            acc.addAssign(col.mul(b).mul(fade).mul(exp(dd.mul(dd).div(rad.mul(rad).mul(1.4)).negate()).add(exp(dd.negate().div(rad.mul(3.5))).mul(0.18))));
          });
        }
      });
    }
    return acc;
  }).setLayout({ name: 'ophStars', type: 'vec3', inputs: [{ name: 'sky', type: 'vec2' }, { name: 'pw', type: 'float' }] });

  // Eta Carinae's Homunculus, after Hubble: two cauliflower lobes and a blue waist.
  const etaNeb = (q, pw) => {
    const out = vec3(0).toVar();
    const vis = smoothstep(1.2, 6, uView.w.div(R)).toVar();
    const d2 = dot(q, q).toVar();
    If(vis.greaterThan(0).and(d2.lessThanEqual(2.2)), () => {
      const zMax = sqrt(max(float(2.2).sub(d2), 0)).toVar();
      const acc = vec3(0).toVar(), T = float(1).toVar();
      const dt = zMax.mul(2).div(64).toVar(), jq = jitter().toVar();
      const AX = vec3(-0.5, 0.42, 0.76).normalize();
      Loop({ start: int(0), end: u64, type: 'int', condition: '<' }, ({ i }) => {
        // Front to back: the near lobe hides the far lobe and the waist.
        const z = zMax.sub(float(i).add(0.5).add(jq).mul(dt));
        const w = uCamM.mul(vec3(q, z)).toVar();
        If(outside(w, 1.38).not(), () => {
          const nb = read(w.div(2.8).add(0.5)).toVar();
          const dens = nb.r;
          const r3 = max(length(w), 0.04);
          // Blue-white UV light bursts out of the pinched waist.
          const waist = exp(r3.mul(-5.2)).mul(exp(abs(dot(w, AX)).mul(-4.5))).toVar();
          If(dens.greaterThanEqual(0.004).or(waist.greaterThanEqual(0.004)), () => {
            // One-step self-shade: lit cauliflower faces beside dark crevices.
            const selfSh = exp(nb.a.mul(-2.3)).mul(1.55).add(0.07);
            const dustC = mix(mix(vec3(0.38, 0.21, 0.17), vec3(0.96, 0.74, 0.62), smoothstep(0.25, 0.82, nb.g)), vec3(0.95, 0.86, 0.78), nb.b.mul(0.55)).add(vec3(0.32, 0.68, 1).mul(waist).mul(1.4));
            const emit = dustC.mul(float(0.68).div(r3.mul(r3).mul(0.9).add(0.2))).mul(selfSh).mul(dens).add(vec3(0.38, 0.72, 1).mul(waist).mul(1.65));
            acc.addAssign(emit.mul(T).mul(dt).mul(1.65));
            T.mulAssign(exp(dens.mul(dt).mul(-4.4)));
            If(T.lessThan(0.015), () => { Break(); });
          });
        });
      });
      // Faint red nitrogen knots out past the lobes, and Carina's stars.
      const d = sqrt(d2);
      const oe = bell(d.sub(1.28), 0.2).mul(smoothstep(1.48, 1.3, d)).mul(0.14).mul(pow(N.fbm(vec3(q.mul(11), 2)), 3));
      const sky = uCamM.mul(vec3(q, -1)).xy;
      out.assign(acc.add(vec3(1, 0.28, 0.2).mul(oe)).add(ophStars(sky.mul(1.3), pw.mul(1.3)).mul(0.35).mul(T).mul(smoothstep(1.46, 0.88, d))).mul(vis));
    });
    return out;
  };

  // V838 Monocerotis's light echo, after Hubble, 2002 to 2006.
  // The 2002 flash sweeps through the swirling dust at tau = r - z.
  const v838Echo = (q, pw) => {
    const out = vec3(0).toVar();
    const d2 = dot(q, q).toVar();
    const vis = smoothstep(1.2, 6, uView.w.div(R)).toVar();
    If(vis.greaterThan(0).and(d2.lessThanEqual(1.96)), () => {
      const cyc = fract(uTime.div(150)).toVar();
      const ct = cyc.mul(1.35).add(0.18).toVar();
      const fade = smoothstep(0, 0.06, cyc).mul(smoothstep(1, 0.84, cyc)).toVar();
      const zMax = sqrt(max(float(1.96).sub(d2), 0)).toVar();
      const acc = vec3(0).toVar(), T = float(1).toVar();
      const dt = zMax.mul(2).div(64).toVar(), jq = jitter().toVar();
      Loop({ start: int(0), end: u64, type: 'int', condition: '<' }, ({ i }) => {
        const z = zMax.sub(float(i).add(0.5).add(jq).mul(dt)).toVar();
        const w = uCamM.mul(vec3(q, z)).toVar();
        If(outside(w, 1.38).not(), () => {
          const nb = read(w.div(2.8).add(0.5)).toVar();
          const dens = nb.r;
          If(dens.greaterThanEqual(0.004), () => {
            const r3 = max(length(w), 0.03).toVar();
            // The paraboloid light-travel delay toward the eye.
            const age = ct.sub(r3.sub(z)).toVar();
            // The 2002 light curve: two sharp outbursts, then a copper-red tail.
            const pulse = smoothstep(-0.05, 0.06, age).mul(smoothstep(0.76, 0.16, age));
            const e = clamp(age.div(0.72), 0, 1).toVar();
            const peaks = bell(e.sub(0.12), 0.08).mul(0.55).add(bell(e.sub(0.36), 0.1).mul(0.45)).add(0.65);
            // The flash's front lights a thin bright shell, as in Hubble's ring.
            const rim = bell(age.sub(0.04), 0.05);
            // Silver-blue leading rim, ash-taupe folds, copper-rust inside.
            const c0 = mix(mix(vec3(0.76, 0.86, 0.98), vec3(0.92, 0.84, 0.74), smoothstep(0, 0.34, e)), vec3(0.94, 0.42, 0.18), smoothstep(0.3, 0.92, e)).toVar();
            const col = mix(c0.mul(0.72), c0.mul(vec3(1.08, 0.98, 0.9)), nb.a);
            // One-step self-shade per billow, and forward scattering.
            const lit = exp(nb.g.mul(-2.2)).mul(1.5).add(0.07);
            const phase = pow(z.div(r3).mul(0.5).add(0.5), 2).mul(0.95).add(0.55);
            // Copper glow from the red supergiant; cool smoky scatter farther out.
            const starGlow = vec3(0.98, 0.44, 0.18).mul(float(0.42).div(r3.mul(r3).mul(4.5).add(0.08)));
            const mist = mix(vec3(0.34, 0.38, 0.46), vec3(0.66, 0.56, 0.48), nb.b).mul(0.095);
            // The echo dims gently outward, so the ring still reads as it grows.
            const echo = col.mul(pulse).mul(peaks).mul(0.5).add(vec3(0.8, 0.9, 1).mul(rim).mul(5)).mul(fade).mul(1.45).div(r3.mul(r3).mul(0.7).add(0.3));
            acc.addAssign(echo.add(starGlow).add(mist).mul(lit).mul(phase).mul(T).mul(dens).mul(dt).mul(1.35));
            T.mulAssign(exp(dens.mul(dt).mul(-3.1)));
            If(T.lessThan(0.015), () => { Break(); });
          });
        });
      });
      // Monoceros's stars shine through the dark cavities.
      const sky = uCamM.mul(vec3(q, -1)).xy;
      out.assign(acc.add(ophStars(sky.mul(1.25), pw.mul(1.25)).mul(0.52).mul(T).mul(smoothstep(1.38, 0.85, sqrt(d2)))).mul(vis));
    });
    return out;
  };

  // The Ring Nebula (M57), after JWST; S is the shell's scale in R.
  const ringNeb = (q, pw, vis) => {
    const out = vec3(0).toVar();
    const d2 = dot(q, q).toVar();
    If(vis.greaterThan(0).and(d2.lessThanEqual(2.4)), () => {
      const zMax = sqrt(max(float(2.4).sub(d2), 0)).toVar();
      const acc = vec3(0).toVar(), T = float(1).toVar();
      const dt = zMax.mul(2).div(56).toVar(), jq = jitter().toVar();
      Loop({ start: int(0), end: u56, type: 'int', condition: '<' }, ({ i }) => {
        const z = zMax.sub(float(i).add(0.5).add(jq).mul(dt));
        const w = uCamM.mul(vec3(q, z)).toVar();
        If(outside(w, 1.48).not(), () => {
          const nb = read(w.div(3).add(0.5)).toVar();
          const dens = nb.r, sh = nb.g.mul(1.6).toVar(), fill = nb.b.mul(0.32).toVar();
          If(dens.greaterThanEqual(0.004).or(fill.greaterThanEqual(0.004)), () => {
            // Blazing inner faces, deeper coral-red outer knots.
            const selfSh = exp(nb.a.mul(-2.1)).mul(1.35).add(0.14);
            // Aqua-mint inner rim, ivory-gold ring body, coral-red outer edge.
            const out7 = smoothstep(0.7, 0.9, sh);
            const c = mix(mix(vec3(0.32, 0.88, 0.78), vec3(0.96, 0.92, 0.72), smoothstep(0.54, 0.72, sh)), vec3(0.96, 0.26, 0.24), out7).mul(out7.mul(0.35).add(1));
            // Deep turquoise ionized helium and oxygen inside.
            const cavC = mix(vec3(0.12, 0.45, 0.82), vec3(0.24, 0.78, 0.76), smoothstep(0.2, 0.72, sh));
            acc.addAssign(c.mul(dens).mul(selfSh).mul(1.45).add(cavC.mul(fill).mul(1.15)).mul(T).mul(dt));
            T.mulAssign(exp(dens.mul(2.2).add(fill.mul(0.35)).mul(dt).negate()));
            If(T.lessThan(0.015), () => { Break(); });
          });
        });
      });
      // Faint outer hydrogen wisps, feathered into space.
      const d = sqrt(d2).toVar();
      const w0 = uCamM.mul(vec3(q, 0)).toVar();
      const wisp = N.fbm(w0.mul(3.6).add(2.4)).mul(N.fbm(w0.mul(7.2).add(5.1)));
      const halo = smoothstep(0.82, 1.08, d).mul(smoothstep(1.5, 1.04, d)).mul(0.16).mul(smoothstep(0.12, 0.52, wisp));
      const sky = uCamM.mul(vec3(q, -1)).xy;
      out.assign(acc.add(vec3(0.88, 0.28, 0.3).mul(halo)).add(ophStars(sky.mul(1.3), pw.mul(1.3)).mul(0.38).mul(T).mul(smoothstep(1.48, 0.88, d))).mul(vis));
    });
    return out;
  };

  // The Crab Nebula (M1): filaments, the synchrotron haze and the pulsar's wind nebula.
  const crabNeb = (q, pw) => {
    const out = vec3(0).toVar();
    const vis = smoothstep(2, 14, uView.w.div(R)).toVar();
    const d2 = dot(q, q).toVar();
    If(vis.greaterThan(0).and(d2.lessThanEqual(1.96)), () => {
      const zMax = sqrt(max(float(1.96).sub(d2), 0)).toVar();
      const acc = vec3(0).toVar(), T = float(1).toVar();
      const dt = zMax.mul(2).div(64).toVar(), jq = jitter().toVar();
      // The pulsar's spin axis leans northwest to southeast, as Chandra shows.
      const jAx = vec3(-0.62, 0.64, 0.45).normalize(), beamDir = vec3(-0.4, 0.55, 0.73).normalize();
      // A slow breath echoes the remnant's 1,500 km/s expansion.
      const expScale = float(1).sub(sin(uTime.mul(0.08)).mul(0.012)).toVar();
      Loop({ start: int(0), end: u64, type: 'int', condition: '<' }, ({ i }) => {
        const z = zMax.sub(float(i).add(0.5).add(jq).mul(dt));
        const w = uCamM.mul(vec3(q, z)).toVar();
        const ws = w.mul(expScale).toVar();
        If(outside(ws, 1.38).not(), () => {
          const nb = read(ws.div(2.8).add(0.5)).toVar();
          const fil = nb.r, syn = nb.g;
          // The pulsar wind nebula: inner ring, torus, half-c wisps, knot and jet.
          const r3 = length(w).toVar();
          const pwn = vec3(0).toVar();
          If(r3.lessThan(0.38), () => {
            const h = dot(w, jAx).toVar();
            const pl = w.sub(jAx.mul(h)).toVar();
            const rho = length(pl).toVar();
            const beam = clamp(dot(pl.div(max(rho, 1e-3)), beamDir), -0.6, 1).mul(0.75).add(0.55).toVar();
            const inner = bell(rho.sub(0.055), 0.014).mul(bell(h, 0.014)).mul(beam);
            const tor = bell(rho.sub(0.125), 0.04).mul(bell(h, 0.022)).mul(beam);
            const wisp = pow(sin(rho.mul(62).sub(uTime.mul(2.5))).mul(0.5).add(0.5), 3).mul(bell(rho.sub(0.14), 0.11)).mul(bell(h, 0.028)).mul(beam);
            const kq = w.sub(jAx.mul(0.028));
            const knot = exp(dot(kq, kq).div(-0.0007)).mul(sin(uTime.mul(1.9)).mul(0.28).add(0.72));
            const jw = w.sub(vec3(h.mul(h).mul(0.05), 0, 0)).toVar();
            const jRho = length(jw.sub(jAx.mul(dot(jw, jAx))));
            const jet = bell(jRho, abs(h).mul(0.032).add(0.011)).mul(smoothstep(0.025, 0.075, abs(h))).mul(exp(abs(h).div(-0.22)));
            pwn.assign(vec3(0.7, 0.86, 1).mul(inner.mul(2.2).add(tor.mul(1.8)).add(wisp.mul(1.45)).add(jet.mul(1.1))).add(vec3(0.94, 0.97, 1).mul(knot).mul(1.5)));
          });
          If(fil.greaterThanEqual(0.004).or(syn.greaterThanEqual(0.004)).or(pwn.b.greaterThanEqual(0.004)), () => {
            // The filaments glow by themselves; the pulsar's side burns brighter.
            const rimLit = exp(nb.a.mul(-2.4)).mul(0.9).div(r3.mul(r3).mul(1.1).add(0.35)).add(0.55).toVar();
            // Gold sulphur inside, orange-red hydrogen alpha outside.
            const f0 = mix(vec3(1, 0.78, 0.42), vec3(1, 0.42, 0.2), smoothstep(0.3, 0.8, nb.b)).toVar();
            const filC = mix(f0.mul(0.75), mix(f0, vec3(1, 0.9, 0.78), 0.3), clamp(rimLit.mul(0.55), 0, 1));
            // The synchrotron glow: a soft blue haze in the cells.
            const synC = mix(vec3(0.3, 0.48, 1), vec3(0.62, 0.76, 1), smoothstep(0.2, 0.92, syn));
            acc.addAssign(filC.mul(fil).mul(rimLit).mul(2.2).add(synC.mul(syn).mul(0.55)).add(pwn).mul(T).mul(dt).mul(1.05));
            T.mulAssign(exp(fil.mul(1.4).add(syn.mul(0.2)).mul(dt).negate()));
            If(T.lessThan(0.015), () => { Break(); });
          });
        });
      });
      // Taurus's stars through the dark gaps, feathered before the edge.
      const sky = uCamM.mul(vec3(q, -1)).xy;
      out.assign(acc.add(ophStars(sky.mul(1.35), pw.mul(1.35)).mul(0.42).mul(T).mul(smoothstep(1.38, 0.85, sqrt(d2)))).mul(vis));
    });
    return out;
  };

  // Gaia BH1's dormant hole, orbiting uBow.z R out in Ophiuchus.
  // Rays behind it bend through its point lens into star arcs and Einstein crescents.
  const dormantHole = (q, pw, fc) => {
    const out = vec3(0).toVar();
    const vis = smoothstep(1.8, 9, uView.w.div(R)).toVar();
    If(vis.greaterThan(0), () => {
      // A tilted 186-day orbit, about 52 degrees; uCamM turns the world into the view.
      const ang = uBow.y;
      const bhW = vec3(cos(ang), sin(ang).mul(0.62), sin(ang).mul(0.78)).toVar();
      // The GLSL bhW * uCamM: the transpose turns the world into the view.
      const bhV = transpose(uCamM).mul(bhW).toVar();
      const dq = q.sub(bhV.xy).toVar();
      const rr = max(length(dq), 1e-4).toVar();
      const tE = 0.28, rSh = 0.42 * tE;
      const bend = dq.div(rr).mul(min(float(tE * tE).div(max(rr, rSh * 0.8)), 3.2)).toVar();
      const sh = smoothstep(rSh * 1.04, rSh * 0.93, rr).toVar();
      const acc = vec3(0).toVar(), T = float(1).toVar();
      const d2 = dot(q, q).toVar();
      If(d2.lessThan(2.2), () => {
        const zMax = sqrt(max(float(2.2).sub(d2), 0)).toVar();
        const dt = zMax.mul(2).div(56).toVar(), jq = jitter().toVar();
        Loop({ start: int(0), end: u56, type: 'int', condition: '<' }, ({ i }) => {
          const z = zMax.sub(float(i).add(0.5).add(jq).mul(dt)).toVar();
          // Dust behind the hole bends through its lens and hides behind its shadow.
          const behind = smoothstep(bhV.z.add(0.08), bhV.z.sub(0.14), z).toVar();
          const w = uCamM.mul(vec3(q.sub(bend.mul(behind)), z)).toVar();
          If(outside(w, 1.38).not(), () => {
            const nb = read(w.div(2.8).add(0.5)).toVar();
            const dens = nb.r;
            // Faint wind and dust round the dormant hole, never a glowing disc.
            const rBh = length(w.sub(bhW)).toVar();
            const halo = exp(rBh.div(-0.22)).mul(smoothstep(0.09, 0.17, rBh)).mul(nb.b).mul(0.45).toVar();
            If(dens.add(halo).greaterThanEqual(0.004), () => {
              const occ = float(1).sub(sh.mul(behind));
              const rStar = max(length(w), 0.06);
              // One-step self-shade toward the G star.
              const selfSh = exp(nb.g.mul(-2.2)).mul(1.45).add(0.08).toVar();
              const starC = vec3(1, 0.78, 0.46).mul(float(0.48).div(rStar.mul(rStar).mul(2.6).add(0.1))).mul(selfSh);
              const galC = mix(vec3(0.22, 0.3, 0.54), vec3(0.84, 0.52, 0.28), nb.a).mul(nb.b.mul(0.65).add(0.18)).mul(selfSh.mul(0.65).add(0.35));
              acc.addAssign(starC.add(galC).mul(dens).add(vec3(0.68, 0.8, 1).mul(halo).mul(1.1)).mul(T).mul(occ).mul(dt).mul(1.15));
              T.mulAssign(exp(dens.mul(2.3).add(halo.mul(0.8)).mul(dt).negate()));
              If(T.lessThan(0.015), () => { Break(); });
            });
          });
        });
      });
      // The dense Ophiuchus field, bent into arcs round the hole.
      const skyBent = uCamM.mul(vec3(q.sub(bend), -1)).xy.toVar();
      const stars = ophStars(skyBent, pw).add(ophStars(skyBent.mul(2.1).add(7.3), pw.mul(2.1)).mul(0.45)).mul(sh.oneMinus()).mul(T);
      // NOIRLab's picture: a bright double crescent of the bent Milky Way band.
      const dir = dq.div(rr).toVar();
      const arcAz = pow(abs(dot(dir, vec2(-0.56, 0.83).normalize())), 2.4).toVar();
      // Thin crescents, faint between them, so the lens never reads as a target.
      const ein = mix(vec3(0.62, 0.74, 0.96), vec3(0.95, 0.97, 1), arcAz).mul(arcAz.mul(0.5).add(0.03)).mul(bell(rr.sub(tE), 0.04 * tE)).mul(sh.oneMinus());
      // A faint photon ring, warmed toward the G star.
      const facing = max(dot(dir, normalize(bhV.xy.negate().add(1e-4))), 0).toVar();
      const phot = mix(vec3(0.82, 0.9, 1), vec3(1, 0.86, 0.66), facing.mul(0.35)).mul(0.3).mul(bell(rr.sub(rSh * 1.03), 0.04 * rSh)).mul(facing.mul(0.48).add(0.72));
      // The shadow hides the far stars behind it.
      const maskFar = X.starfield(fc).mul(X.uCamW).mul(sh).negate();
      out.assign(acc.add(stars).add(ein).add(phot).mul(vis).add(maskFar));
    });
    return out;
  };

  return {
    /** The nebula for bow kind k at view point P; fc is the pixel from the bottom left. */
    scene(P, k: number, fc) {
      const pR = P.div(R);
      // Derivatives stay in uniform control flow: take them before any branch.
      if (k === 8) { const q = P.div(uBow.z.mul(R)); return dormantHole(q, max(length(fwidth(q)), 1e-4), fc); }
      if (k === 5) { const q = pR.div(uBow.z); return ringNeb(q, max(length(fwidth(q)), 1e-4), smoothstep(1.2, 6, uView.w.div(R))); }
      const q = pR.div(uBow.z), pw = max(length(fwidth(q)), 1e-4);
      return k === 4 ? crabNeb(q, pw) : k === 6 ? etaNeb(q, pw) : v838Echo(q, pw);
    },
    frame(v) { uCamM.value.fromArray(v.camM); },
  };
}
