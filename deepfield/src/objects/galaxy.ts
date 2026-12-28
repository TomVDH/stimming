// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// A disc galaxy as one marched volume: starlight glows, dust absorbs.
// K: the dust is Star Chart's 3C 273 craft in TSL (QBAKE, the Epsilon Aurigae march).
// The billows bake once at load, on the GPU, in the dust's flow frame.
// Front to back, fixed sample offsets, Beer-Lambert, baked self-shade.
import {
  Fn, Loop, If, Break, float, int, vec2, vec3, vec4, uniform, texture, texture3D, uv, positionWorld, cameraPosition, cameraProjectionMatrix, cameraWorldMatrix, screenCoordinate, screenSize,
  normalize, length, atan, cos, sin, exp, log, pow, sqrt, max, min, abs, clamp, fract, floor, ceil, dot, step, mix,
} from 'three/tsl';
import {
  BackSide, BoxGeometry, ClampToEdgeWrapping, CustomBlending, Data3DTexture, DataTexture, HalfFloatType, LinearFilter, Mesh, MeshBasicNodeMaterial, NodeMaterial,
  NearestFilter, OneFactor, OneMinusSrcAlphaFactor, QuadMesh, RedFormat, RenderTarget, RepeatWrapping, RGBAFormat, UnsignedByteType, Vector3,
} from 'three/webgpu';
import type { WebGPURenderer } from 'three/webgpu';
import type { Disc } from '../objects.ts';
import { milkyWay, type ArmMap } from './milkyway.ts';
import { bakeBar, BAR_SIZE, BAR_STEP } from './milkybar.ts';
import { discSamples, TILE } from './disc-samples.ts';

const TAU = Math.PI * 2;
// Steps above the dust layer, in it, and below it.
// Most discs take up to N2X steps through dust.
const N1 = 12, N2 = 48, N2X = 144, N3 = 12;
// The Milky Way allows longer paths through the plane.
const MAX_OUTSIDE = 48, MAX_DUST = 288;
// The billow bake: angle, radius and height layers.
// The GPU bakes them as rows of one 2D atlas, then they move to a 3D texture.
// The height of the atlas stays at 8192, the WebGPU default limit.
const NA = 768, NR = 512, NL = 16;
// The pattern bake: angle by radius, out to 1.15 R, in the arm pattern's frame.
const PA = 2048, PR = 1024, RMAX = 1.15;
// Dust dims blue more than red, so the lanes redden what shines through.
const KAPPA = vec3(0.72, 1.0, 1.38);
// Linear light colours: old stars, glowing hydrogen, young clusters.
const C_OLD = vec3(1.0, 0.7, 0.42);
const C_PINK = vec3(1.0, 0.3, 0.5), C_BLUE = vec3(0.55, 0.72, 1.0);
// Billow cells round the disc at its edge, and through the dust layer.
const CELLS = 40, CELLS_Y = 2.6;
// The close octaves: cells a radius, offset, axis swizzle, gain.
const OCT = [
  [100, vec3(0), (q) => q, 1],
  [260, vec3(3.7, 1.3, 5.9), (q) => q.zxy, 0.55],
  [680, vec3(7.1, 4.4, 2.2), (q) => q.yzx, 0.3],
];

// The smooth step for either order of edges; WGSL leaves a reversed smoothstep undefined.
// x squared; WGSL pow() of a negative base is undefined.
const sq = (x) => x.mul(x);
const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };

// The flat rotation curve's shape, in JS and in TSL.
const vcJS = (r: number, rt: number) => 1 - Math.exp(-r / rt);

// K: QBAKE's hash, as Dave Hoskins' hash33 without sine.
const hash33 = (p) => {
  const p3 = fract(p.mul(vec3(0.1031, 0.103, 0.0973))).toVar();
  p3.addAssign(dot(p3, p3.yxz.add(33.33)));
  return fract(p3.xxy.add(p3.yxx).mul(p3.zyx));
};
// K: QBAKE's Worley F1, stretched along the orbit.
// rh: the radial unit in the xz plane. Radial distance counts double the tangential.
// The stretch can move the nearest point two cells away, so the search is 5 cubed.
// A uniform loop count stops the shader compiler unrolling 125 cells.
const CUBE = uniform(125, 'int');
const worA = Fn(([q, rh]) => {
  const c = floor(q).toVar(), f = q.sub(c).toVar(), d = float(9).toVar();
  const th = vec2(rh.y.negate(), rh.x);
  Loop({ start: int(0), end: CUBE, type: 'int', condition: '<' }, ({ i }) => {
    const gc = vec3(float(i.mod(5)), float(i.div(5).mod(5)), float(i.div(25))).sub(2);
    const v = gc.add(hash33(c.add(gc))).sub(f);
    const dr = dot(v.xz, rh).mul(Math.SQRT2), dt = dot(v.xz, th).mul(Math.SQRT1_2);
    d.assign(min(d, dr.mul(dr).add(dt.mul(dt)).add(v.y.mul(v.y))));
  });
  return sqrt(d);
});

export type Galaxy = { mesh: Mesh; U: Record<string, { value: number }>; omegaP: number; omK: number; bake: (r: WebGPURenderer) => Promise<void>; dust: Data3DTexture; rhoAt: (p: any) => any; HD: number; map?: ArmMap };

export async function createGalaxy(g: Disc, noise: Data3DTexture): Promise<Galaxy> {
  const R = g.R, HD = g.hd * 2.5, RB = R * 1.15, H = g.H;
  const milky = g.pattern === 'milkyway';
  // A uniform loop bound, so Metal does not unroll the march.
  const NT = uniform(milky ? MAX_OUTSIDE * 2 + MAX_DUST : N1 + N2X + N3, 'int');
  const offsets = milky ? new DataTexture(discSamples(), TILE, TILE, RedFormat) : null;
  if (offsets) {
    offsets.wrapS = offsets.wrapT = RepeatWrapping;
    offsets.minFilter = offsets.magFilter = NearestFilter;
    offsets.needsUpdate = true;
  }
  // One trilinear lookup replaces both central density profiles.
  const bar = milky ? new Data3DTexture(bakeBar(g), ...BAR_SIZE) : null;
  if (bar) {
    bar.format = RedFormat;
    bar.minFilter = bar.magFilter = LinearFilter;
    bar.needsUpdate = true;
  }
  // Angular speed in turns per base turn; 1 at the half-light radius.
  const omK = g.rhl / vcJS(g.rhl, g.rt);
  const omegaP = vcJS(g.rco, g.rt) / g.rco * omK;
  const tanP = Math.tan(g.arms.pitch * Math.PI / 180);
  const U = {
    steps: uniform(N2),
    // The arm pattern's angle, in turns.
    pat: uniform(0),
    // Each flow phase's own time and offset, in turns; wA is phase A's weight.
    tA: uniform(0), tB: uniform(0), offA: uniform(0), offB: uniform(0.5), wA: uniform(1),
    dustK: uniform(g.dust.k), starL: uniform(1), knotL: uniform(1),
    // The dust's light: how bright a lit billow glows.
    dustS: uniform(g.dust.lit ?? 0.06),
    // The lit dust's colour.
    dustC: uniform(new Vector3(...(g.dust.tint ?? [0.9, 0.62, 0.42]))),
    // The young disc's colour.
    youngC: uniform(new Vector3(...(g.disc.youngTint ?? [0.42, 0.6, 1.0]))),
    // The old disc's colour and the disc's gain.
    discC: uniform(new Vector3(...(g.disc.tint ?? [1.0, 0.82, 0.62]))), discK: uniform(g.disc.k ?? 1),
    // The billow edge's half width; wider edges give smoother clouds.
    edge: uniform(g.dust.soft ?? 0.055),
    // How far fine noise wears the billow edges.
    erode: uniform(g.dust.erode ?? 0.4),
    // The finer octaves' wear, and how far the edges sharpen close in.
    fineK: uniform(0.8), crisp: uniform(0.85),
    // How far holes open inside the clouds close in.
    holes: uniform(1),
    // Close in, the dust thickens and its glow dims, so the rifts read.
    closeK: uniform(0.9), closeLit: uniform(0.6),
    // How far the dust ring's main band closes its billows.
    ringSolid: uniform(0.7),
  };

  const tex = (q) => texture3D(noise, q.div(8)).level(0);
  // The dust ring: a sharp inner edge, a soft outer edge, a faint band each side.
  // wob, from -1 to 1, moves the ring in and out a little round the disc.
  const [rR, rW, rA] = g.dust.ring;
  const ringOf = (rf, wob) => {
    const x = rf.sub(rR).add(wob.mul(rW * 0.3)).div(rW);
    const main = sstep(-1.1, -0.7, x).mul(exp(sq(max(x, 0)).mul(-0.9)));
    const inner = exp(sq(x.add(1.9).div(0.35)).negate()).mul(0.45);
    const outer = exp(sq(x.sub(2).div(0.5)).negate()).mul(0.3);
    return main.add(inner).add(outer);
  };
  // The ring's wander: one noise read in the pattern frame, r in kpc.
  const ringWob = (thp, r) => tex(vec3(cos(thp).mul(r), 5.3, sin(thp).mul(r)).mul(0.25)).g.sub(0.5).mul(2);
  // The bake's radius range, in R: only where dust can be.
  const r0 = Math.max(0, g.dust.inner - 0.03), r1 = Math.min(1.15, g.dust.edge + 0.15);
  // K: torusDust and epsDust. w is the baked billow field; fill closes the gaps.
  // The field's median is 0.54; at fill 0 a third is dense, a third is clear.
  const billow = (w, fill) => sstep(0.58, 0.47, w.sub(fill.mul(0.12)));
  const vinOf = (rf) => clamp(rf.sub(r0).div(r1 - r0), 0.5 / NR, 1 - 0.5 / NR);
  // One atlas texel: u in turns, rf in R, yu in dust half heights.
  // Two reads blend the two nearest height layers.
  const look = (t, u, rf, yu) => {
    const vin = vinOf(rf);
    const z = clamp(yu.mul(0.5).add(0.5).mul(NL).sub(0.5), 0, NL - 1);
    const k0 = min(floor(z), NL - 2), f = z.sub(k0);
    const s0 = texture(t, vec2(u, k0.add(vin).div(NL))).level(0);
    const s1 = texture(t, vec2(u, k0.add(1).add(vin).div(NL))).level(0);
    return mix(s0, s1, f);
  };
  // R billows, B knots. The Milky Way packs both shade terms in G and
  // uses A for filtered density. Other discs keep shade and depth apart.
  // It holds zeros until the bake lands, so the binding is valid at once.
  const dust = new Data3DTexture(new Uint8Array(NA * NR * NL * 4), NA, NR, NL);
  dust.format = RGBAFormat;
  dust.type = UnsignedByteType;
  dust.wrapS = RepeatWrapping;
  dust.wrapT = dust.wrapR = ClampToEdgeWrapping;
  dust.minFilter = dust.magFilter = LinearFilter;
  dust.unpackAlignment = 1;
  dust.needsUpdate = true;
  // One trilinear read of the bake.
  const look3 = (u, rf, yu) => texture3D(dust, vec3(u, vinOf(rf), clamp(yu.mul(0.5).add(0.5), 0.5 / NL, 1 - 0.5 / NL))).level(0);

  // The bake targets: the raw field, then the field with its shades.
  const target = () => {
    const rt = new RenderTarget(NA, NR * NL, { type: UnsignedByteType, format: RGBAFormat, depthBuffer: false });
    rt.texture.minFilter = rt.texture.magFilter = LinearFilter;
    rt.texture.generateMipmaps = false;
    rt.texture.wrapS = RepeatWrapping;
    rt.texture.wrapT = ClampToEdgeWrapping;
    return rt;
  };
  const rtRaw = target(), rtDust = target();
  // A bake texel's place: angle in turns, radius in R, height in dust half heights.
  const texel = () => {
    const q = uv(), ly = q.y.mul(NL), k = floor(ly);
    return { u: q.x, rf: float(r0).add(ly.sub(k).mul(r1 - r0)), yu: k.add(0.5).div(NL).mul(2).sub(1) };
  };
  // Pass 1. R: the billow field. B: the knot sites. A: the atlas's v, to find its row order.
  const raw = Fn(() => {
    const { u, rf, yu } = texel();
    // The billows lean back one cell per cell outward, as trailing chevrons.
    const pt = u.mul(TAU).sub(log(max(rf, 0.02).div(g.arms.start)).mul(1.2));
    const rh = vec2(cos(pt), sin(pt));
    const P = vec3(rh.x.mul(rf).mul(CELLS), yu.mul(CELLS_Y), rh.y.mul(rf).mul(CELLS));
    // Two Worley scales, eroded by value noise, as torusDust.
    const w1 = worA(P, rh), w2 = worA(P.mul(2.3).add(5.1), rh);
    const w = w1.mul(0.62).add(w2.mul(0.21)).add(tex(P).g.mul(0.2));
    return vec4(clamp(w, 0, 1), 0, sstep(0.17, 0.05, w2), uv().y);
  });
  // Pass 2. G: the dust toward the core. A: the dust above and below.
  const shaded = Fn(() => {
    const { u, rf, yu } = texel();
    const dens = (r, y) => billow(look(rtRaw.texture, u, r, y).r, float(0.5));
    // Six steps toward the core: a short shadow ray, nearer steps weigh more.
    let sh = float(0), ws = 0;
    for (let i = 1; i <= 6; i++) {
      const wt = 1.15 - 0.15 * i, f = max(rf.sub(0.0045 * i), r0).div(rf);
      sh = sh.add(dens(rf.mul(f), yu.mul(f)).mul(wt));
      ws += wt;
    }
    // Deep inside a billow, dust lies above and below too.
    const dep = dens(rf, clamp(yu.add(0.2), -1, 1)).add(dens(rf, clamp(yu.sub(0.2), -1, 1)))
      .add(dens(rf, clamp(yu.add(0.4), -1, 1))).add(dens(rf, clamp(yu.sub(0.4), -1, 1))).mul(0.25);
    const c = look(rtRaw.texture, u, rf, yu);
    if (milky) {
      const light = exp(sh.div(ws).mul(-1.85).sub(dep.mul(0.6)));
      // Average coverage after thresholding for long steps across a cloud.
      const dr = (r1 - r0) / NR;
      const cover = (r) => billow(look(rtRaw.texture, u, r, yu).r, float(0));
      const mean = cover(rf.sub(dr)).add(cover(rf.add(dr))).add(billow(c.r, float(0)).mul(2)).mul(0.25);
      return vec4(c.r, light, c.b, mean);
    }
    return vec4(c.r, sh.div(ws), c.b, dep);
  });
  // The arm pattern, in its own frame. R: arm light. G: young light.
  // B: the dust envelope. A: hydrogen emission or knot colour.
  const map = milky ? await milkyWay(PA, PR, R * RMAX) : undefined;
  const rtArms = map ? null : new RenderTarget(PA, PR, { type: HalfFloatType, format: RGBAFormat, depthBuffer: false });
  const pattern = map ? new DataTexture(map.data, PA, PR) : rtArms.texture;
  pattern.minFilter = pattern.magFilter = LinearFilter;
  pattern.generateMipmaps = false;
  pattern.wrapS = RepeatWrapping;
  pattern.wrapT = ClampToEdgeWrapping;
  if (map) pattern.needsUpdate = true;
  const arms = Fn(() => {
    const q = uv(), thp = q.x.mul(TAU), rf = q.y.mul(RMAX), r = rf.mul(R);
    const at = (y, k) => tex(vec3(cos(thp).mul(r), y, sin(thp).mul(r)).mul(k));
    // The arms wander a little.
    const wob = at(0.37, 0.11).g.sub(0.5).mul(2.2);
    const lr = log(max(rf, 0.02).div(g.arms.start));
    const psi = thp.sub(lr.div(tanP)).mul(g.arms.m).add(wob);
    const env = sstep(g.arms.start, g.arms.start + 0.14, rf).mul(sstep(1.15, 0.8, rf));
    const pk = (x) => pow(max(cos(x).mul(0.5).add(0.5), 0), g.arms.sharp);
    const arm = pk(psi).add(pk(psi.add(Math.PI)).mul(g.arms.minor)).mul(env).mul(g.arms.amp);
    // An angle in arm phase, wrapped to -pi..pi.
    const wrap = (x) => x.sub(floor(x.div(TAU).add(0.5)).mul(TAU));
    // The lane edge ruffles at about 0.3 kpc.
    const ruffle = at(1.7, 1.5).a.sub(0.5).mul(0.22);
    // Spur groups come and go along the arm, every few kpc.
    const group = sstep(0.38, 0.7, at(4.1, 0.35).g);
    const spurN = at(2.9, 0.6).g;
    // One lane: x is the phase past the lane's line; the arm lies at negative x.
    // The edge toward the arm is sharp: the gas shocks there.
    // The far side fades slowly, as the gas gathers.
    // Spurs leave the lane and cross the arm at a steeper pitch.
    const lane = (x0) => {
      const x = wrap(x0.add(ruffle));
      const core = sstep(-0.13, 0.0, x).mul(exp(max(x, 0).mul(-2.6)));
      const spur = pow(cos(lr.mul(150).add(x.mul(4)).add(spurN.mul(5))).mul(0.5).add(0.5), 7)
        .mul(sstep(-1.6, -1.0, x)).mul(exp(min(x, 0).mul(0.7))).mul(sstep(0.05, -0.05, x)).mul(group);
      return core.add(spur.mul(1.5));
    };
    // The lane runs along each arm's inner edge.
    const armD = lane(psi.sub(0.55)).add(lane(psi.sub(0.55).add(Math.PI)).mul(g.arms.minor)).mul(env);
    const radial = sstep(g.dust.inner, g.dust.inner + 0.1, rf).mul(sstep(g.dust.edge + 0.12, g.dust.edge - 0.15, rf));
    const ring = ringOf(rf, ringWob(thp, r)).mul(rA);
    const dEnv = armD.mul(1 - g.dust.floor).add(g.dust.floor).mul(g.dust.arm).add(ring).mul(radial);
    return vec4(arm, pow(arm, 2.5), dEnv, step(0, wob));
  });
  // The dust density at p, with no close-in detail; the stars' sight lines read it.
  const rhoAt = (p) => {
    const r = length(p.xz), rf = r.div(R), h = p.y, phi = atan(p.z, p.x);
    const dEnv = texture(pattern, vec2(phi.div(TAU).sub(U.pat), min(rf, RMAX).div(RMAX))).level(0).b;
    const fill = clamp(dEnv.mul(1.2).sub(0.2), -0.4, 1);
    const om = float(1).sub(exp(r.div(-g.rt))).div(max(r, 0.05)).mul(omK).sub(omegaP);
    const angA = phi.div(TAU).sub(U.pat).sub(om.mul(U.tA)).sub(U.offA);
    const angB = phi.div(TAU).sub(U.pat).sub(om.mul(U.tB)).sub(U.offB);
    const yu = clamp(h.div(HD), -1, 1);
    const soft = (w) => sstep(U.edge.add(0.525), U.edge.negate().add(0.525), w.sub(fill.mul(0.12)));
    const d = soft(look3(angA, rf, yu).r).mul(U.wA).add(soft(look3(angB, rf, yu).r).mul(float(1).sub(U.wA)));
    return d.mul(dEnv).mul(exp(sq(h.div(g.hd)).negate())).mul(step(rf, 1.15));
  };
  const passes = [raw, shaded].map((f) => { const m = new NodeMaterial(); m.fragmentNode = f(); return new QuadMesh(m); });
  const bake = async (renderer: WebGPURenderer) => {
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(rtRaw);
    passes[0].render(renderer);
    renderer.setRenderTarget(rtDust);
    passes[1].render(renderer);
    if (rtArms) {
      const m = new NodeMaterial();
      m.fragmentNode = arms();
      renderer.setRenderTarget(rtArms);
      new QuadMesh(m).render(renderer);
      m.dispose();
    }
    renderer.setRenderTarget(prev);
    // The backends disagree on row order; the first row's v says which.
    const probe = await renderer.readRenderTargetPixelsAsync(rtRaw, 0, 0, 1, 1);
    const px = await renderer.readRenderTargetPixelsAsync(rtDust, 0, 0, NA, NR * NL);
    const n = NA * 4, rows = NR * NL, data = probe[3] < 128 ? px : new Uint8Array(px.length);
    if (data !== px) for (let y = 0; y < rows; y++) data.set(px.subarray((rows - 1 - y) * n, (rows - y) * n), y * n);
    dust.image.data = data;
    dust.needsUpdate = true;
    for (const p of passes) p.material.dispose();
    rtRaw.dispose();
    rtDust.dispose();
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
      const span = sOut.sub(sIn).toVar();
      // Inside the layer, compress 2.5 kpc of steps into 1.5.
      // The moving exit must never shift the first samples.
      const extra = milky ? sstep(1, 0, sIn).toVar() : float(0);
      const budget = milky ? span.add(extra).toVar() : span;
      const cap = milky ? min(U.steps.mul(11), MAX_DUST) : U.steps.mul(N2X / N2);
      const stride = milky ? min(0.055, mix(span, float(1.25), extra).div(U.steps)).toVar() : float(R / CELLS * 0.5);
      // Stretch only distant steps when the ray exceeds its budget.
      const near = 48;
      const stretch = milky ? max(budget.sub(stride.mul(cap)), 0).div(cap.sub(near)).toVar() : float(0);
      const count = milky ? budget.add(stretch.mul(near)).div(max(stride.add(stretch), 1e-6)) : span.div(stride);
      const n2 = clamp(ceil(count), milky ? step(1e-6, span).mul(U.steps) : U.steps, cap).toVar();
      const outside = (len, base) => milky ? clamp(ceil(len.div(0.45)), base, MAX_OUTSIDE).mul(step(1e-6, len)).toVar() : float(base);
      const n1 = outside(sIn.sub(tLo), N1), n3 = outside(tHi.sub(sOut), N3);
      const dt1 = sIn.sub(tLo).div(max(n1, 1)), dt3 = tHi.sub(sOut).div(max(n3, 1));
      const dt2 = milky ? stride : span.div(n2);
      const along = length(rd.xz).toVar();
      const grazing = milky ? sstep(0.028, 0.049, dt2.mul(along)).toVar() : float(0);
      const jq = offsets
        ? texture(offsets, screenCoordinate.xy.div(TILE)).level(0).r.sub(0.5).mul(mix(float(1), float(0.36), grazing)).toVar()
        : fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).sub(0.5);
      Loop({ start: int(0), end: NT, type: 'int', condition: '<' }, ({ i }) => {
        // Red still lights the bulge after green fades.
        const opaque = milky ? T.r.lessThan(0.0001) : T.g.lessThan(0.004);
        If(opaque.or(float(i).greaterThanEqual(n2.add(n1).add(n3))), () => { Break(); });
        // Step masks pick the segment; select() would hide shared maths in one branch.
        const ii = float(i), fi = ii.add(0.5).add(jq), di = ii.sub(n1);
        const m1 = step(ii, n1.sub(0.5)), m2 = step(ii, n2.add(n1).sub(0.5)).sub(m1), m3 = float(1).sub(m1).sub(m2);
        const boundary = index => {
          const x = index.mul(dt2).add(max(index.sub(near), 0).mul(stretch));
          return x.sub(extra.mul(float(1).sub(sq(max(float(1).sub(x.mul(0.4)), 0)))));
        };
        const start = milky ? boundary(max(di, 0)).toVar() : null;
        const ds = milky ? max(min(span, boundary(di.add(1))).sub(start), 0).toVar() : dt2;
        const dustT = milky ? sIn.add(start).add(jq.add(0.5).mul(ds)) : sIn.add(fi.sub(n1).mul(dt2));
        const t = m1.mul(tLo.add(fi.mul(dt1))).add(m2.mul(dustT)).add(m3.mul(sOut.add(fi.sub(n2.add(n1)).mul(dt3))));
        const dt = m1.mul(dt1).add(m2.mul(ds)).add(m3.mul(dt3));
        const p = ro.add(rd.mul(t)).toVar();
        const r = length(p.xz).toVar(), rf = r.div(R).toVar(), h = p.y;
        const phi = atan(p.z, p.x);
        // The arm pattern turns rigid; thp is the angle in its frame.
        const thp = phi.sub(U.pat.mul(TAU)).toVar();
        const pat = texture(pattern, vec2(phi.div(TAU).sub(U.pat), min(rf, RMAX).div(RMAX))).level(0).toVar();
        const arm = pat.r;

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
        const jy = pat.g.mul(exp(r.div(-1.3 * g.Rd))).mul(exp(sq(h.div(g.hz * 0.5)).negate())).mul(g.disc.young);
        let light;
        if (bar) {
          const xyz = abs(vec3(xb, zb, h)).div(vec3(...BAR_STEP)).add(0.5).div(vec3(...BAR_SIZE));
          const centre = sq(texture3D(bar, xyz).level(0).r.mul(2.5));
          // The old disc extends through the gaps between young associations.
          const old = exp(r.div(-3.18)).mul(exp(abs(h).div(-g.hz))).mul(g.disc.L)
            .mul(arm.mul(0.33).add(0.88)).mul(sstep(0.55, 5.2, r).mul(0.79).add(0.21));
          const clusters = mix(U.youngC, vec3(1.52, 0.32, 0.64), pat.a);
          const discLight = U.discC.mul(old).add(clusters.mul(jy)).mul(win).mul(U.discK);
          light = vec3(1, 0.635, 0.31).mul(centre).add(discLight);
        } else {
          light = C_OLD.mul(jb.add(jbar).add(jh).mul(winS)).add(U.discC.mul(jd).add(U.youngC.mul(jy)).mul(win).mul(U.discK));
        }
        const em = light.mul(U.starL).toVar();

        // Dust, only in the dust layer.
        const rho = float(0).toVar();
        If(abs(h).lessThan(HD).and(rf.lessThan(1.15)), () => {
          const yu = h.div(HD);
          const vert = exp(sq(h.div(g.hd)).negate());
          const dEnv = pat.b;
          const fill = clamp(dEnv.mul(1.2).sub(0.2), -0.4, 1);
          // Each flow phase carries the billows at the disc's own speed, then resets unseen.
          const om = float(1).sub(exp(r.div(-g.rt))).div(max(r, 0.05)).mul(omK).sub(omegaP);
          // The bake turns by its lookup angle, in turns, as 3C 273's band.
          const angA = phi.div(TAU).sub(U.pat).sub(om.mul(U.tA)).sub(U.offA);
          const angB = phi.div(TAU).sub(U.pat).sub(om.mul(U.tB)).sub(U.offB);
          const nA = look3(angA, rf, yu), nB = look3(angB, rf, yu);
          const wB = float(1).sub(U.wA);
          // K: torusDust's erosion. Fine noise wears the billow edges close in.
          // The cells are R / 400; they show once a pixel spans under half a cell.
          const fp = t.mul(2).div(cameraProjectionMatrix.element(1).y.mul(screenSize.y));
          // An octave of k cells a radius shows once a cell spans over six pixels.
          const wOf = (k) => sstep(0.18, 0.08, fp.mul(k / R));
          const coarse = milky ? sstep(0.028, 0.049, ds.mul(along)).toVar() : float(0);
          const wD = milky ? wOf(OCT[0][0]).mul(float(1).sub(coarse)) : wOf(OCT[0][0]);
          const erA = float(0).toVar(), erB = float(0).toVar(), hA = float(1).toVar(), hB = float(1).toVar();
          If(wD.greaterThan(0.002), () => {
            const at = (ang) => vec3(cos(ang.mul(TAU)).mul(rf), yu.mul(HD / R), sin(ang.mul(TAU)).mul(rf));
            // Three octaves of the 8-cell channels; each swizzle hides the lattice.
            const fbm = (q) => OCT.map(([k, o, sw, amp]) => {
              const n = tex(sw(q).mul(k).add(o));
              return n.r.mul(0.65).add(n.g.mul(0.35)).sub(0.47).mul(wOf(k)).mul(amp);
            });
            const a = fbm(at(angA)), b = fbm(at(angB));
            const fine = (n) => n[1].add(n[2]).mul(U.fineK);
            erA.assign(a[0].mul(U.erode).add(fine(a)));
            erB.assign(b[0].mul(U.erode).add(fine(b)));
            // Close in, holes and filaments open inside the clouds.
            const hole = (n) => mix(float(1), sstep(-0.12, 0.12, n[0].add(n[1].mul(0.8))), wD.mul(U.holes));
            hA.assign(hole(a));
            hB.assign(hole(b));
          });
          // Close in, the billow edges sharpen so the detail reads.
          const ed = U.edge.mul(float(1).sub(wD.mul(U.crisp)));
          const soft = (w) => sstep(ed.add(0.525), ed.negate().add(0.525), w.sub(fill.mul(0.12)));
          const d0 = soft(nA.r.add(erA)).mul(hA).mul(U.wA).add(soft(nB.r.add(erB)).mul(hB).mul(wB));
          // In the ring's main band the billows close, so its edges read crisp.
          const d = milky ? mix(d0, mix(nB.a, nA.a, U.wA).mul(fill.mul(0.6).add(1)), coarse)
            : rA > 0 ? mix(d0, float(1), clamp(ringOf(rf, ringWob(thp, r)), 0, 1).mul(U.ringSolid)) : d0;
          // K: QBAKE's shade: the dust toward the light at the centre.
          const shd = nA.g.mul(U.wA).add(nB.g.mul(wB)), dep = nA.a.mul(U.wA).add(nB.a.mul(wB));
          rho.assign(d.mul(dEnv).mul(vert).mul(U.dustK).mul(wD.mul(U.closeK).add(1)));
          // K: selfSh = 0.06 + exp(-1.85 * shade), as the 3C 273 band.
          const selfSh = (milky ? shd : exp(shd.mul(-1.85).sub(dep.mul(0.6)))).add(0.06);
          const lc = float(g.bulge.L * 0.9).div(r.mul(r).add(h.mul(h)).div(g.bulge.a * g.bulge.a * 4).add(0.3)).add(exp(r.div(-g.Rd)).mul(g.disc.L));
          // K: 3C 273's band: a billow glows by the light that reaches it.
          em.addAssign(U.dustC.mul(rho.mul(U.dustS).mul(float(1).sub(wD.mul(U.closeLit))).mul(lc).mul(selfSh)));
          // Star-forming knots ride the flow: pink hydrogen, or a blue young cluster.
          const kn = nA.b.mul(U.wA).add(nB.b.mul(wB)).mul(pow(arm, 1.2)).mul(vert).mul(g.disc.knots).mul(U.knotL);
          em.addAssign(mix(C_PINK, C_BLUE, milky ? float(1).sub(pat.a) : pat.a).mul(kn));
        });
        // Attenuate light within an optically thick step as well as behind it.
        const travel = milky ? dt.div(float(1).add(rho.mul(dt).mul(0.5))) : dt;
        L.addAssign(T.mul(em).mul(travel));
        T.mulAssign(exp(KAPPA.mul(rho.mul(dt).negate())));
      });
    });
    if (milky) {
      // A long view through the disc can wash out the bar.
      const edge = sstep(0.58, 0.05, abs(cameraWorldMatrix.element(2).y));
      L.divAssign(float(1).add(edge.mul(L.g).mul(0.82)));
    }
    return vec4(L, float(1).sub(T.g));
  });
  mat.fragmentNode = out();

  const mesh = new Mesh(new BoxGeometry(RB * 2, H * 2, RB * 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return { mesh, U, omegaP, omK, bake, dust, rhoAt, HD, map };
}
