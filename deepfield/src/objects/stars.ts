// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The resolved stars of a disc galaxy: instanced points on their orbits.
// Young stars and pink knots are born in the arms, drift out and fade; they reset unseen.
// Each star's place is a function of time, so both backends draw them with no compute.
import {
  float, vec3, vec4, uniform, uv, varying, instancedBufferAttribute, texture3D, cameraPosition,
  cos, sin, exp, log, pow, max, min, abs, clamp, fract, step, mix, dot, length,
} from 'three/tsl';
import { AdditiveBlending, InstancedBufferAttribute, Sprite, SpriteNodeMaterial, Vector3 } from 'three/webgpu';
import type { Data3DTexture } from 'three/webgpu';
import type { Disc } from '../objects.ts';
import type { Galaxy } from './galaxy.ts';
import { birthplace } from './milkyway.ts';

const TAU = Math.PI * 2;
// Kinds: bulge, old disc, young, knot, globular cluster.
const BULGE = 0, OLD = 1, YOUNG = 2, KNOT = 3, GLOB = 4;
// A young star lives 0.12 base turns; a knot 0.05.
const LIFE_Y = 0.12, LIFE_K = 0.05;
// Dust samples along each star's sight line.
const NCOL = 2;
// Dust dims blue more than red, as in the galaxy's march.
const KAPPA = vec3(0.72, 1.0, 1.38);

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };

// A seeded random source, so a galaxy draws the same stars each visit.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export type Stars = { sprite: Sprite; U: Record<string, { value: number }>; fwd: Vector3 };

export function createStars(g: Disc, noise: Data3DTexture, gal: Galaxy, count: number, seed: number): Stars {
  const { omegaP, omK } = gal;
  const rand = rng(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(TAU * rand());
  const tanP = Math.tan(g.arms.pitch * Math.PI / 180);
  // The mix of kinds follows the galaxy's own light.
  const young = gal.map ? 0.13 : Math.min(0.36, g.disc.young * 0.08), glob = g.halo.L > 0 ? 0.03 : 0.004;
  const bulge = Math.min(0.4, 0.12 + g.bulge.L * 0.4);
  const A = new Float32Array(count * 4), B = new Float32Array(count * 4);
  const put = (i: number, r: number, th: number, h: number, kind: number, age: number, lum: number) => {
    A.set([r, th, h, kind], i * 4);
    B.set([age, lum, rand(), 0], i * 4);
  };
  // A power law: few bright stars, many faint ones.
  const lumOf = (kind: number) => Math.pow(rand(), kind === GLOB ? 2 : 6);
  for (let i = 0; i < count;) {
    const u = rand();
    if (u < young) {
      // A young cluster: born together on an arm, so its stars age and fade together.
      let rc = 0, thc = 0;
      if (gal.map) {
        ({ r: rc, angle: thc } = birthplace(gal.map, rand));
      } else {
        do rc = g.R * g.arms.start + -Math.log(rand() * rand() + 1e-9) * g.Rd * 1.1; while (rc > g.R * 0.92);
        const lr = Math.log(rc / g.R / g.arms.start);
        const minor = rand() < g.arms.minor / (1 + g.arms.minor);
        thc = lr / tanP + TAU * Math.floor(rand() * g.arms.m) / g.arms.m + (minor ? Math.PI / g.arms.m : 0) + gauss() * 0.12;
      }
      const xc = rc * Math.cos(thc), zc = rc * Math.sin(thc), age = rand();
      const n = Math.min(count - i, 1 + Math.floor(Math.pow(rand(), 2.2) * (gal.map ? 25 : 36)));
      // Only some young associations still have glowing hydrogen.
      if (rand() < (gal.map ? 0.25 : 0.5) && i < count) put(i++, rc, thc, gauss() * g.hz * 0.2, KNOT, age, 1);
      const spread = gal.map ? 0.045 + 0.13 * rand() : 0.12;
      for (let k = 0; k < n && i < count; k++) {
        const x = xc + gauss() * spread, z = zc + gauss() * spread;
        put(i++, Math.hypot(x, z), Math.atan2(z, x), gauss() * g.hz * 0.45, YOUNG, (age + rand() * 0.02) % 1, lumOf(YOUNG));
      }
      continue;
    }
    let kind = OLD, r = 0, th = TAU * rand(), h = 0;
    if (u < young + bulge) {
      kind = BULGE;
      // A peaked bulge: most stars near the core.
      const s = g.bulge.a * 0.6 * Math.pow(-Math.log(rand() + 1e-9), 1.6);
      const ct = 2 * rand() - 1, st = Math.sqrt(1 - ct * ct);
      r = s * st; h = s * ct * g.bulge.q;
    } else if (u < young + bulge + glob) {
      kind = GLOB;
      const s = g.bulge.a * 1.5 + 9 * Math.pow(rand(), 1.6) * (g.R / 13);
      const ct = 2 * rand() - 1, st = Math.sqrt(1 - ct * ct);
      r = s * st; h = s * ct * 0.9;
    } else {
      // The old disc: r e^(-r/Rd), the exponential disc by area.
      do r = -Math.log(rand() * rand() + 1e-9) * g.Rd; while (r > g.R * 1.05);
      h = (rand() < 0.5 ? -1 : 1) * -Math.log(rand() + 1e-9) * g.hz;
    }
    put(i++, r, th, h, kind, rand(), lumOf(kind));
  }

  const U = {
    pat: uniform(0), tau: uniform(0), dustK: uniform(g.dust.k), px: uniform(0.001),
    // zoomK: 0 at the full view, 1 at the long lens. fade: 0 past the full view.
    zoomK: uniform(0), fade: uniform(1), gain: uniform(g.pattern === 'milkyway' ? 0.36 : 1),
  };
  const fwd = new Vector3(0, 0, -1);
  const uFwd = uniform(fwd);

  const a = instancedBufferAttribute(new InstancedBufferAttribute(A, 4));
  const b = instancedBufferAttribute(new InstancedBufferAttribute(B, 4));
  const r = a.x, th0 = a.y, h = a.z, kind = a.w;
  const isY = step(1.5, kind).mul(step(kind, 3.5)), isK = step(2.5, kind).mul(step(kind, 3.5));
  const isB = step(kind, 0.5), isG = step(3.5, kind), isO = float(1).sub(isY).sub(isB).sub(isG);
  // The rotation curve, as the dust's.
  const om = float(1).sub(exp(r.div(-g.rt))).div(max(r, 0.05)).mul(omK);
  const life = mix(float(LIFE_Y), float(LIFE_K), isK);
  const age = fract(U.tau.div(life).add(b.x));
  // Old stars orbit; the bulge and the clusters drift slower on their random orbits.
  const spin = om.mul(isO.add(isB.mul(0.3)).add(isG.mul(0.05)));
  const thOld = th0.add(fract(spin.mul(U.tau)).mul(TAU));
  // Young stars drift through the pattern from the arm where they were born.
  // The arms wander as the dust's do, so stars and lanes agree.
  const wobAt = (thp) => texture3D(noise, vec3(cos(thp).mul(r), 0.37, sin(thp).mul(r)).mul(0.11).div(8)).level(0).g.sub(0.5).mul(2.2);
  const thBorn = gal.map ? th0 : th0.sub(wobAt(th0).div(g.arms.m));
  const thY = thBorn.add(om.sub(omegaP).mul(age).mul(life).mul(TAU)).add(U.pat.mul(TAU));
  const th = mix(thOld, thY, isY);
  const pos = vec3(r.mul(cos(th)), h, r.mul(sin(th)));

  // The galaxy's own baked dust, between the star and the eye, dims and reddens it.
  // The sight line's part inside the dust layer, as fractions of it.
  const dv = cameraPosition.sub(pos);
  const dy = step(0, dv.y).mul(2).sub(1).mul(max(abs(dv.y), 1e-5));
  const t1 = float(-gal.HD).sub(h).div(dy), t2 = float(gal.HD).sub(h).div(dy);
  const tIn = clamp(min(t1, t2), 0, 1);
  let tOut = clamp(max(t1, t2), 0, 1);
  if (gal.map) {
    // A distant camera puts both sample points beyond the disc.
    const a = max(dot(dv.xz, dv.xz), 1e-8), b = dot(pos.xz, dv.xz);
    const c = dot(pos.xz, pos.xz).sub((1.15 * g.R) ** 2);
    const exit = max(b.mul(b).sub(a.mul(c)), 0).sqrt().sub(b).div(a);
    tOut = clamp(exit, tIn, tOut);
  }
  let col = float(0);
  // Fixed midpoints expose whole rows of stars through a lane.
  // Stagger long sight lines by star.
  const path = tOut.sub(tIn).mul(length(dv));
  const phase = gal.map ? mix(float(0.5), b.z, sstep(0.6, 2, path)) : float(0.5);
  for (let k = 0; k < NCOL; k++) col = col.add(gal.rhoAt(pos.add(dv.mul(mix(tIn, tOut, phase.add(k).div(NCOL))))));
  let density = col.div(NCOL);
  if (gal.map) {
    // Two clear samples cannot resolve every intervening cloud.
    const height = h.add(dv.y.mul(tIn.add(tOut).mul(0.5))).div(g.hd);
    const diffuse = exp(height.mul(height).negate()).mul(g.dust.floor * 0.16);
    density = max(density, diffuse.mul(sstep(2, 9, path)));
  }
  const tau = density.mul(path).mul(U.dustK);
  const dim = exp(KAPPA.mul(tau).negate());

  // Old stars show as the zoom closes in; young stars, knots and clusters show at every stop.
  const lum = b.y;
  const showOld = sstep(float(1).sub(U.zoomK.mul(0.95)), float(1.08).sub(U.zoomK.mul(0.95)), lum.mul(0.5).add(0.5));
  const flash = sstep(0, 0.04, age).mul(pow(float(1).sub(age), 1.5));
  const glow = sstep(0, 0.15, age).mul(sstep(1, 0.55, age));
  const bright = isO.add(isB).mul(showOld).mul(lum.mul(2).add(0.15))
    .add(isY.sub(isK).mul(flash).mul(lum.mul(1.8).add(0.3)))
    .add(isK.mul(glow).mul(gal.map ? 0.92 : 0.45))
    .add(isG.mul(lum.mul(0.8).add(0.35)));
  const tint = mix(vec3(1.0, 0.9, 0.78), vec3(1.0, 0.76, 0.5), isB.add(isG))
    .mul(float(1).sub(isY))
    .add(mix(mix(gal.map ? vec3(0.3, 0.58, 1.32) : vec3(0.55, 0.7, 1.0), vec3(0.95, 0.95, 1.0), age.mul(0.7)), vec3(1.0, 0.42, 0.55), isK).mul(isY));
  // Distant outer associations resolve into fewer bright points.
  const resolve = gal.map ? float(1).sub(sstep(8, 15, r).mul(float(1).sub(U.zoomK)).mul(0.76)) : float(1);
  const vCol = varying(tint.mul(bright).mul(dim).mul(U.fade).mul(U.gain).mul(resolve));
  const vSoft = varying(isK);
  // Each knot reads its own patch of the noise volume.
  const vSeed = varying(b.z.mul(5.3));

  const mat = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  mat.sizeAttenuation = false;
  mat.positionNode = pos;
  // Stars stay a pixel or two; a knot keeps its true size, 30 to 130 pc.
  const depth = max(dot(pos.sub(cameraPosition), uFwd), 1e-3);
  const px = mix(float(1.3), float(2.8), lum).mul(U.px);
  const knotSize = b.z.mul(b.z).mul(0.1).add(0.03);
  mat.scaleNode = max(px, isK.mul(knotSize).div(depth)).mul(step(1e-4, U.fade));
  mat.colorNode = (() => {
    const q = uv().sub(0.5), d = q.length().mul(2), d2 = d.mul(d);
    const star = exp(d2.mul(-10)).add(exp(d2.mul(-2.5)).mul(0.12));
    // A knot: clumpy hydrogen round a hot young cluster.
    // The R and G channels give clumps of about a third and a tenth of the knot.
    const at = (k, o) => texture3D(noise, vec3(q.mul(k), 0).add(vSeed).add(o)).level(0);
    const n1 = at(0.4, 0), n2 = at(1.2, 0.31);
    const clump = n1.r.mul(0.45).add(n1.g.mul(0.25)).add(n2.r.mul(0.3));
    // The clumps thin out toward the rim, so the edge breaks up.
    const gas = sstep(0.24, 0.72, clump.add(float(0.5).sub(d).mul(0.8))).mul(exp(d2.mul(-2.5))).mul(sstep(1, 0.8, d))
      // Bright and dim patches inside, so the knot is not one flat blob.
      .mul(n2.g.mul(1.4).add(n1.b.mul(0.6)).sub(0.35).max(0.1));
    const core = exp(d2.mul(-90)).mul(1.6);
    const prof = mix(star, gas.mul(0.8), vSoft);
    // The cluster at the centre shines white through the pink.
    const rgb = vCol.mul(prof).add(vec3(dot(vCol, vec3(0.4))).mul(core).mul(vSoft));
    return vec4(rgb, 1);
  })();
  const sprite = new Sprite(mat);
  sprite.count = count;
  sprite.frustumCulled = false;
  sprite.renderOrder = 2;
  return { sprite, U, fwd };
}
