// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The volume in TSL: the haze and the corona, marched live at half size.
// It blurs, then blends with its history, so the dither averages out.
// K: ../render.ts VOLFN and VOL (the live path), BLUR and ACC.
// A binary's gas and a pulsar's beams march here too, each in its own shader.
// Dust puffs read the shared billow noise: K, shared/volnoise-tsl.ts.
// To do: the bake, which only saves time.
import { R } from '../sun.ts';
import { noiseVolume, NOISE_N } from '../render.ts';
import { makeVolNoise } from '../../../shared/volnoise-tsl.js';

export function makeVolume(THREE, TSL, renderer) {
  const { Break, Fn, If, Loop, abs, atan, clamp, cos, cross, dot, exp, float, floor, fract, int, length, log, max, min, mix, normalize, pow, screenCoordinate, screenUV, select, sin, smoothstep, sqrt, texture, texture3D, uniform, uniformArray, vec2, vec3, vec4 } = TSL;

  const noise = new THREE.Data3DTexture(noiseVolume(NOISE_N), NOISE_N, NOISE_N, NOISE_N);
  noise.format = THREE.RedFormat;
  noise.type = THREE.UnsignedByteType;
  noise.minFilter = noise.magFilter = THREE.LinearFilter;
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping;
  noise.unpackAlignment = 1;
  noise.needsUpdate = true;

  const uView = uniform(new THREE.Vector4()), uToSun = uniform(new THREE.Matrix3()), uTime = uniform(0);
  const uDens = uniform(0), uDust = uniform(0), uLight = uniform(0), uCorona = uniform(0), uBend = uniform(1), uPearl = uniform(0);
  // The march's steps: an int uniform, so D3D never unrolls the loop.
  const uN = uniform(32, 'int');
  // A binary's gas: the partner (centre in R, on), its disc, its axis, the stream's path.
  // uGas: on, scattered light, own heat, inner light. uPath: 12 points in R and widths.
  const uBin = uniform(new THREE.Vector4()), uBinD = uniform(new THREE.Vector4()), uBinN = uniform(new THREE.Vector4()), uGas = uniform(new THREE.Vector4());
  const uPath = uniformArray(Array.from({ length: 12 }, () => new THREE.Vector4()), 'vec4');
  // A pulsar's beams: the magnetic axis in the view frame, and their light.
  const uLh = uniform(new THREE.Vector4()), uFlashW = uniform(1);
  const u11 = uniform(11, 'int');
  // Dust puffs: density, turn angle, light, the cool ramp's share.
  const uVeil = uniform(new THREE.Vector4());
  // The camera's turn: the puffs hang in space.
  const uCamM = uniform(new THREE.Matrix3());
  // The puffs' billow noise, 64 cubed, baked on first use.
  const veilN = makeVolNoise(TSL, THREE, renderer, 64);

  // One rigid layer of puffs, turned by angle a about the upright axis.
  const veilL = (w, a, sc: number, o) => {
    const c = cos(a), sn = sin(a);
    const q = vec3(c.mul(w.x).add(sn.mul(w.z)), w.y, c.mul(w.z).sub(sn.mul(w.x)));
    const n = veilN.read(q.div(sc).add(o));
    // Fine Worley erodes the billows, so the edges fray.
    return smoothstep(0.64, 0.84, n.r.sub(float(1).sub(n.g).mul(0.3)));
  };
  // The puffs' density at p, in a shell from 1.2 to 3.4 radii.
  // Two layers turn at their own rates, so they slide past each other.
  const veil = Fn(([p]) => {
    const w = uCamM.mul(p).div(R).toVar();
    const r = length(w).toVar();
    const sh = smoothstep(1.2, 1.6, r).mul(smoothstep(3.4, 2.6, r)).toVar();
    const d = float(0).toVar();
    If(sh.greaterThan(0), () => {
      const k = smoothstep(2.0, 2.7, r).toVar();
      If(k.lessThan(1), () => { d.addAssign(float(1).sub(k).mul(veilL(w, uVeil.y, 3.3, vec3(0)))); });
      If(k.greaterThan(0), () => { d.addAssign(k.mul(veilL(w, uVeil.y.mul(0.6), 3.7, vec3(0.37, 0.61, 0.13)))); });
    });
    return uVeil.x.mul(sh).mul(d);
  }).setLayout({ name: 'veil', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });

  const SIG = 0.0022, TAU = 6.2831853;
  // The haze and corona end at RB, as the GL bake does: K, ../render.ts RB.
  // The slab's corners reach past it; without the bound the reach shows as an edge.
  const RB = 3.5 * R;
  const ABSORB = 2.0, AMBIENT = 0.12, POWDER = 0.59, MULTI = 1.0, G_HG = 0.55;
  const nz = (p) => texture3D(noise, p).r;
  const fbm3 = (p) => nz(p).mul(0.5).add(nz(p.mul(2.03).add(0.31)).mul(0.25)).add(nz(p.mul(4.01).add(0.67)).mul(0.125)).add(nz(p.mul(8.03).add(0.13)).mul(0.0625));
  // The haze's noise at q in the star's frame: the full sum, or the lite one for shadows.
  const hazeN = (q, drift, lite: boolean) => {
    const n = q.div(5800).add(drift).toVar();
    const w = vec3(nz(n.mul(0.6)), nz(n.mul(0.6).add(0.37)), nz(n.mul(0.6).add(0.71))).sub(0.5);
    return lite ? nz(n.add(w.mul(0.6))).mul(0.7).add(nz(n.mul(2.03).add(w).add(0.31)).mul(0.3)) : fbm3(n.add(w.mul(0.6)));
  };
  // The haze's shape: a shell, and the star's dust clouds.
  const hazeF = (f, r) => {
    const shell = exp(r.sub(R).negate().div(uDust.mul(160).add(320)));
    const cl = smoothstep(float(0.48).sub(uDust.mul(0.04)), 0.76, f);
    return shell.mul(cl.mul(2.4).add(0.08)).add(uDust.mul(0.15).mul(cl).mul(smoothstep(3.5 * R, R, r)));
  };
  const hazeQ = (q, drift, lite: boolean) => {
    const r = length(q);
    return select(r.lessThan(R), float(0), hazeF(hazeN(q, drift, lite), r));
  };
  // The corona: streamers on a warped sheet round the magnetic equator, plumes at the poles.
  const coronaQ = (q) => {
    const r = length(q).toVar();
    const u0 = q.div(r);
    const tw = uBend.mul(0.5).mul(log(r.div(R)));
    const cs = cos(tw), sn = sin(tw);
    const u = vec3(cs.mul(u0.x).add(sn.mul(u0.z)), u0.y, sn.negate().mul(u0.x).add(cs.mul(u0.z))).toVar();
    const phi = atan(u.x, u.z);
    const sheetLat = sin(phi.mul(2).add(0.7)).mul(0.3).add(sin(phi.mul(3).sub(1.3).add(uTime.mul(0.003))).mul(0.12));
    const w = pow(float(R).div(r), 0.6).mul(0.36);
    const dl = u.y.sub(sheetLat).div(w);
    const sheet = exp(dl.mul(dl).negate());
    // Fine rays: noise on the direction alone, so it holds along each radius.
    const ry = fbm3(u.mul(0.45).add(0.5));
    const rays = ry.mul(ry).mul(ry).mul(2.6).add(0.15);
    // Sampled round a circle, so the lumps wrap with no seam.
    const lumps = nz(vec3(cos(phi).mul(0.12), sin(phi).mul(0.12), 0.7)).mul(1.1).add(0.45);
    const polar = smoothstep(0.72, 0.95, abs(u.y)).mul(rays);
    const c = pow(float(R).div(r), 2.2).mul(sheet.mul(lumps).mul(rays.mul(0.7).add(0.5)).add(rays.mul(0.1)).add(polar.mul(0.3)));
    return select(r.lessThan(R), float(0), c);
  };
  // K3 lighting, after Fire's smoke shading.
  const hg = (c, g: number) => float(1 - g * g).div(pow(max(float(1 + g * g).sub(c.mul(2 * g)), 1e-4), 1.5)).mul(0.079577);
  const k3 = (tau, pw) => {
    const beer = exp(tau.negate());
    const base = mix(beer, beer.add(exp(tau.mul(-0.25)).mul(0.5)), MULTI);
    const powder = float(1).sub(exp(tau.mul(-2)));
    return clamp(mix(base, base.mul(powder), pw.mul(POWDER)).add(AMBIENT), 0, 1);
  };
  // Less haze straight in front of the disk, so the star's face stays clear.
  const face = (p) => float(1).sub(smoothstep(0.2 * R, 1.2 * R, p.z).mul(smoothstep(1.1 * R, 0.6 * R, length(p.xy))).mul(0.5));
  const drift = vec3(uTime.mul(0.00012), 0, uTime.mul(0.00006));
  const dens = (p, lite: boolean) => uDens.mul(face(p)).mul(hazeQ(uToSun.mul(p), drift, lite));
  // The self-shadow toward the star: three lite taps, then the K3 shading.
  const lightT = (p) => {
    const k = normalize(p).negate();
    const sum = dens(p.add(k.mul(40)), true).mul(40).add(dens(p.add(k.mul(110)), true).mul(70)).add(dens(p.add(k.mul(260)), true).mul(150));
    return k3(sum.mul(SIG * ABSORB * 0.5), smoothstep(R + 40, R + 300, length(p)));
  };

  // A binary's gas, in donor radii. One noise cell is a quarter radius.
  // The lookup snaps to texel centres, so the cells never show as boxes.
  const gn1 = (p) => {
    const x = p.mul(4), i = floor(x), f = fract(x);
    return nz(i.add(f.mul(f).mul(f.mul(-2).add(3))).add(0.5).div(NOISE_N));
  };
  // Two octaves, the second turned, so no grid lines up.
  const gn = (p) => gn1(p).mul(0.65).add(gn1(p.zxy.mul(2.07).add(5.3)).mul(0.35));
  // The disc's frame: height h, radius s, and the angle phi from the donor.
  const discAt = (p) => {
    const q = p.sub(uBin.xyz).toVar(), n = uBinN.xyz;
    const h = dot(q, n).toVar();
    const pl = q.sub(n.mul(h)).toVar();
    const d0 = uBin.xyz.negate().sub(n.mul(dot(uBin.xyz.negate(), n)));
    const e1 = normalize(d0.add(vec3(1e-4, 0, 0))).toVar();
    return vec3(h, length(pl), atan(dot(pl, cross(n, e1)), dot(pl, e1)));
  };
  // Two tidal arms wind in toward the hidden star.
  const arms = (s, phi) => pow(cos(phi.add(log(max(s, 0.05).div(uBinD.x)).mul(2.2)).mul(2)).mul(0.5).add(0.5), 2);
  // The stream: a tube along the path gravity traced, broadest at the donor's neck.
  const tube = Fn(([p]) => {
    const st = float(0).toVar();
    const a0 = uPath.element(0).xyz, ab0 = uPath.element(11).xyz.sub(a0).toVar();
    const d0 = p.sub(a0).sub(ab0.mul(clamp(dot(p.sub(a0), ab0).div(dot(ab0, ab0)), 0, 1)));
    // Far from the line from the donor to the rim, nothing lies.
    If(dot(d0, d0).lessThanEqual(1.2), () => {
      Loop({ start: int(0), end: u11, type: 'int', condition: '<' }, ({ i }) => {
        const A = uPath.element(i), B = uPath.element(i.add(1));
        const ab = B.xyz.sub(A.xyz).toVar();
        const t = clamp(dot(p.sub(A.xyz), ab).div(max(dot(ab, ab), 1e-6)), 0, 1).toVar();
        const w = mix(A.w, B.w, t);
        const dd = p.sub(A.xyz).sub(ab.mul(t));
        st.assign(max(st, exp(dot(dd, dd).div(w.mul(w)).negate())));
      });
    });
    return st;
  }).setLayout({ name: 'tube', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });
  // Clumps flow down the stream toward the disc.
  const stream = (p) => tube(p).mul(gn(p.mul(6).sub(vec3(uTime.mul(0.6), 0, 0))).mul(0.8).add(0.6));
  const gas = Fn(([p]) => {
    const g = discAt(p).toVar();
    const h = g.x, s = g.y, phi = g.z, rd = uBinD.x;
    // Thin inside, flaring toward the rim, as an accretion disc does.
    const H = uBinD.y.mul(0.16).mul(pow(min(s.div(rd), 1), 1.2).mul(0.65).add(0.35)).toVar();
    const disc = smoothstep(rd.mul(1.05), rd.mul(0.5), s).mul(smoothstep(0.04, 0.2, s)).mul(exp(h.mul(h).div(H.mul(H).mul(2)).negate())).toVar();
    // Gas turns at the Kepler rate in streaks that shear and reset unseen.
    const x = uTime.mul(0.35).mul(pow(max(s, 0.2), -1.5)).div(1.5708).toVar();
    const fa = fract(x), fb = fract(x.add(0.5));
    const wa = float(1).sub(abs(fa.mul(2).sub(1)));
    const pa = phi.sub(fa.mul(1.5708)).add(floor(x).mul(2.3)), pb = phi.sub(fb.mul(1.5708)).add(floor(x.add(0.5)).mul(2.3)).add(1.7);
    const ta = gn(vec3(cos(pa).mul(3), sin(pa).mul(3), s.mul(5).add(h.mul(2))));
    const tb = gn(vec3(cos(pb).mul(3), sin(pb).mul(3), s.mul(5).add(h.mul(2)).add(21)));
    const tur = mix(tb, ta, wa).toVar();
    // The arms only ripple the disc, so it never reads as a galaxy.
    disc.mulAssign(tur.mul(tur).mul(1.6).add(0.2).mul(arms(s, phi).mul(0.4).add(0.8)));
    // A raised rim where the stream piles in.
    const rim = exp(pow(s.sub(rd.mul(0.86)).div(rd.mul(0.1)), 2).negate()).mul(exp(h.mul(h).div(pow(H.mul(1.3), 2).mul(2)).negate())).mul(tur.add(0.5));
    return disc.add(rim.mul(0.9)).add(stream(p).mul(1.3));
  }).setLayout({ name: 'gas', type: 'float', inputs: [{ name: 'p', type: 'vec3' }] });
  // The gas's own heat: the inner disc, the stream, the hot spot on the rim.
  const gasHeat = (p) => {
    const g = discAt(p).toVar();
    const e = p.sub(uPath.element(11).xyz);
    const inner = exp(g.y.negate().div(uBinD.x.mul(0.28))).mul(arms(g.y, g.z).mul(0.3).add(0.7));
    return inner.mul(0.5).add(stream(p).mul(0.7)).add(exp(dot(e, e).div(-0.18)).mul(0.45));
  };

  // kind: 0 plain, 1 a binary's gas, 2 a pulsar's beams.
  const march = (kind: number) => Fn(() => {
    const P = uView.xy.add(vec2(screenUV.x, screenUV.y.oneMinus()).mul(2).sub(1).mul(uView.zw)).toVar();
    const r = length(P).toVar();
    const reach = (kind === 1 ? float(7.6 * R) : kind === 2 ? float(6.5 * R) : select(uCorona.greaterThan(0).or(uVeil.x.greaterThan(0)), float(3.4 * R), float(2.2 * R))).toVar();
    const out = vec4(0, 0, 0, 1).toVar();
    If(r.lessThanEqual(reach), () => {
      const z1 = select(r.lessThan(R), sqrt(max(float(R * R).sub(r.mul(r)), 0)), reach.negate());
      const dt = reach.sub(z1).div(float(uN)).toVar();
      // Interleaved gradient noise, stepped each frame so no pattern holds still.
      const j = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189).add(floor(uTime.mul(30)).mul(0.618034))).toVar();
      const T = float(1).toVar(), acc = float(0).toVar(), accG = float(0).toVar(), accL = float(0).toVar();
      // The puffs' own transmission: the final pass keeps it over the disk.
      const Tp = float(1).toVar();
      Loop({ start: int(0), end: uN, type: 'int', condition: '<' }, ({ i }) => {
        const p = vec3(P, reach.sub(dt.mul(float(i).add(j)))).toVar();
        const cz = normalize(p).z.toVar();
        const inB = length(p).lessThan(RB).toVar();
        if (kind === 2) {
          // Two narrow beams sweep a faint dust fog and light it.
          // Aimed near the eye they scatter forward hardest, so each sweep flashes.
          const pr = p.div(R).toVar();
          const rr = length(pr).toVar();
          If(rr.greaterThan(1.05), () => {
            const u = pr.div(rr).toVar();
            const th = sqrt(max(float(1).sub(abs(dot(u, uLh.xyz))).mul(2), 0)).toVar();
            const cone = exp(pow(th.div(0.09), 2).negate()).add(exp(pow(th.div(0.28), 2).negate()).mul(0.2));
            const fog = pow(gn(pr.mul(2.5).add(vec3(0, 0, uTime.mul(0.05)))), 2).mul(1.6).add(0.2);
            const fwd = mix(float(1), hg(u.z, 0.55).mul(12.56637), uFlashW);
            accL.addAssign(T.mul(uLh.w).mul(cone).mul(fog).mul(fwd).mul(exp(rr.sub(1).div(-3.5))).mul(dt).div(R).mul(0.28));
          });
        }
        if (kind === 1) {
          // Lit by the donor with K3 shading, and glowing with its own heat.
          const pr = p.div(R).toVar();
          const g = gas(pr).toVar();
          If(g.greaterThan(0.004), () => {
            const rr = length(pr).toVar();
            const k = pr.div(rr).negate().toVar();
            // Self-shadow: two taps toward the donor, Beer, the lobe and powder.
            const tau = gas(pr.add(k.mul(0.25))).mul(0.25).add(gas(pr.add(k.mul(0.7))).mul(0.45)).mul(ABSORB * 1.3).toVar();
            const base = exp(tau.negate()).add(exp(tau.mul(-0.25)).mul(0.5)).toVar();
            const lit = clamp(mix(base, base.mul(float(1).sub(exp(tau.mul(-2)))), POWDER).add(AMBIENT), 0, 1);
            const al = float(1).sub(exp(g.mul(2.6).mul(dt).div(R).negate())).toVar();
            // The donor lights the gas only a little, so the cloud stays dark.
            acc.addAssign(T.mul(al).mul(uGas.y).mul(lit).mul(hg(cz, G_HG)).mul(12.56637).div(rr.mul(rr)));
            // The hidden star lights the gas from within.
            const tc = uBin.xyz.sub(pr).toVar();
            const dc = length(tc).toVar();
            const kc = tc.div(max(dc, 1e-3)).toVar();
            const s1 = min(float(0.2), dc.mul(0.4)).toVar();
            const tauC = gas(pr.add(kc.mul(s1))).mul(s1).add(gas(pr.add(kc.mul(dc).mul(0.7))).mul(dc).mul(0.5)).mul(ABSORB).toVar();
            const inner = exp(tauC.negate()).add(exp(tauC.mul(-0.3)).mul(0.35));
            // A soft falloff, so the heart glows without burning flat white.
            accG.addAssign(T.mul(al).mul(uGas.w.mul(inner).div(dc.mul(dc).add(0.35)).mul(hg(kc.z.negate(), 0.3)).mul(12.56637).add(uGas.z.mul(gasHeat(pr)))));
            T.mulAssign(float(1).sub(al));
          });
        }
        If(uCorona.greaterThan(0).and(inB), () => {
          // Thomson scattering: brightest seen side on.
          const cor = T.mul(coronaQ(uToSun.mul(p))).mul(cz.mul(cz).add(1).mul(0.75)).mul(dt).mul(0.0009).mul(uCorona);
          acc.addAssign(cor.mul(float(1).sub(uPearl)));
          accL.addAssign(cor.mul(uPearl));
        });
        if (kind === 0) {
          If(uVeil.x.greaterThan(0), () => {
            const dp = veil(p).toVar();
            If(dp.greaterThan(0.002), () => {
              const rr = length(p).toVar();
              // One tap toward the star shades the far side of each puff.
              const tau = veil(p.mul(float(1).sub(float(0.35 * R).div(rr)))).mul(0.35 * 3);
              const lit = exp(tau.negate()).add(exp(tau.mul(-0.25)).mul(0.3)).add(0.06);
              const al = float(1).sub(exp(dp.mul(5).mul(dt).div(R).negate())).toVar();
              // Dust scatters forward, so puffs near the line to the star glow at their edges.
              const pl = T.mul(al).mul(uVeil.z).mul(R * R).div(rr.mul(rr)).mul(lit).mul(hg(cz, 0.45)).mul(12.56637).toVar();
              // Glowing gas takes the cool ramp: hydrogen pink on WR 124.
              acc.addAssign(pl.mul(float(1).sub(uVeil.w)));
              accG.addAssign(pl.mul(uVeil.w));
              T.mulAssign(float(1).sub(al));
              Tp.mulAssign(float(1).sub(al));
            });
          });
        }
        const d = select(inB, dens(p, false), float(0)).toVar();
        If(d.greaterThanEqual(0.002), () => {
          const rr = length(p);
          // The light falls with the square of the distance from the star.
          const Ls = uLight.mul(R * R).div(rr.mul(rr));
          const ph = hg(cz, G_HG).mul(12.56637);
          const al = float(1).sub(exp(d.mul(SIG).mul(dt).negate()));
          const hz = T.mul(al).mul(0.6).mul(Ls).mul(lightT(p)).mul(ph);
          acc.addAssign(hz.mul(float(1).sub(uPearl)));
          accL.addAssign(hz.mul(uPearl));
          T.mulAssign(float(1).sub(al));
        });
        If(T.lessThan(0.02), () => { Break(); });
      });
      out.assign(vec4(acc, accG, kind === 0 ? select(uVeil.x.greaterThan(0), float(1).sub(Tp), accL) : accL, T));
    });
    return out;
  });

  const rt = () => new THREE.RenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  const volA = rt(), volB = rt();
  let volH = rt(), volO = rt();
  const quadOf = (node) => {
    const m = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
    m.colorNode = node;
    const q = new THREE.QuadMesh(m);
    // The march builds in the background: K, render.ts lazy.
    renderer.lazy?.add(q);
    return q;
  };
  // One march shader per kind, made on first use.
  const marchQs: Record<number, unknown> = {};
  const marchQ = (k: number) => marchQs[k] ??= quadOf(march(k)());
  // The blur: five taps along one axis.
  const blurQ = (src, sx: number, sy: number) => {
    const t = texture(src.texture);
    const uStep = uniform(new THREE.Vector2());
    const q = quadOf(Fn(() => {
      const s = uStep.mul(vec2(sx, sy));
      return t.sample(screenUV).mul(0.4).add(t.sample(screenUV.add(s)).add(t.sample(screenUV.sub(s))).mul(0.2)).add(t.sample(screenUV.add(s.mul(2))).add(t.sample(screenUV.sub(s.mul(2)))).mul(0.1));
    })());
    return { q, uStep };
  };
  const blurH = blurQ(volA, 1, 0), blurV = blurQ(volB, 0, 1);
  // The history blend: high while the view rests, low while it moves.
  const tCur = texture(volA.texture), tHist = texture(volH.texture), uW = uniform(0);
  const accQ = quadOf(Fn(() => mix(tCur.sample(screenUV), tHist.sample(screenUV), uW))());
  let histOk = false;
  // The volume the final pass reads.
  const tOut = texture(volH.texture);

  // shift: Detail's size step; 1 is half the frame.
  function resize(w: number, h: number, shift = 1) {
    // The volume marches at a reduced size; the blur hides the dither.
    const vw = Math.max(2, w >> shift), vh = Math.max(2, h >> shift);
    for (const t of [volA, volB, volH, volO]) t.setSize(vw, vh);
    blurH.uStep.value.set(1 / vw, 1 / vh);
    blurV.uStep.value.set(1 / vw, 1 / vh);
    histOk = false;
  }

  // Returns true when the volume holds light this frame.
  function draw(v): boolean {
    const kind = v.gas[0] > 0 ? 1 : v.lh[3] > 0 ? 2 : 0;
    const veilOn = v.veil?.[0] > 0;
    const on = v.volDens > 0 || v.corona > 0 || kind > 0 || veilOn;
    if (!on) { histOk = false; return false; }
    uView.value.fromArray(v.view);
    uToSun.value.fromArray(v.toSun);
    uTime.value = v.time % 9600;
    uDens.value = v.volDens;
    uDust.value = v.band.dust;
    uLight.value = v.volLight;
    uCorona.value = v.corona;
    uBend.value = v.bend;
    uPearl.value = v.band.pearl ?? 0;
    uN.value = Math.max(1, Math.round((kind ? 48 : 32) * (v.march ?? 1)));
    uBin.value.fromArray(v.bin);
    uBinD.value.fromArray(v.binD);
    uBinN.value.fromArray(v.binN);
    uGas.value.fromArray(v.gas);
    uPath.array.forEach((q, k) => q.fromArray(v.path, k * 4));
    uLh.value.fromArray(v.lh);
    uFlashW.value = v.flashW;
    uVeil.value.fromArray(veilOn ? v.veil : [0, 0, 0, 0]);
    uCamM.value.fromArray(v.camM);
    if (veilOn) veilN.bake();
    renderer.setRenderTarget(volA);
    marchQ(kind).render(renderer);
    renderer.setRenderTarget(volB);
    blurH.q.render(renderer);
    renderer.setRenderTarget(volA);
    blurV.q.render(renderer);
    // This frame mixes with the history; the result is the next history.
    tHist.value = volH.texture;
    uW.value = histOk ? v.volHold ?? 0 : 0;
    renderer.setRenderTarget(volO);
    accQ.render(renderer);
    [volH, volO] = [volO, volH];
    tOut.value = volH.texture;
    histOk = true;
    return true;
  }

  return { resize, draw, tOut };
}
