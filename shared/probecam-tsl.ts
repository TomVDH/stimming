// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.186.1.
// Probe cameras on WebGPURenderer, in TSL. The looks live in probecam.ts.
// The toy passes the three/tsl and three/webgpu namespaces; this file imports none.
//
// Use:
//   const cam = makeProbeCam(TSL, GPU, renderer);
//   cam.set(probeUniforms(look, knobs));
//   if (!cam.due(now)) cam.present(); else { draw into cam.input; cam.render(now, reduced); }
// cam.input takes the toy's finished frame, in display colour.
// cam.render() draws the camera's frame to the screen.
// due() caps the frame rate at the camera's own; present() shows the held frame.
//
// Passes. Sense: the frame on the camera's square sensor, at its own lines.
// Blocks, for block compression only: each 8 x 8 block's mean.
// Show: the sensor's frame scaled to the screen.
import type { BandNumbers, ProbeNumbers } from './probecam.js';

// Voyager's reseau on its 800-line frame: 23 rows, 26 px from each edge.
// Even rows hold 12 marks; odd rows hold 11, set half a step over.
// Even rows 4 to 18 keep only the two marks at each margin.
// Mark 202 sits in row 4, column 8, and fixes the frame's orientation.
const RS = { edge: 26, dx: (800 - 52) / 11, dy: (800 - 52) / 22 };
// Three dust rings on the optics: centre x, y and radius, in frame units.
const DUST = [[0.3, 0.62, 0.035], [0.72, 0.34, 0.025], [0.56, 0.8, 0.045]];

export type ProbeCam = {
  input: unknown;
  set(n: ProbeNumbers): void;
  // The camera's share of the frame, 0 to 1, without a new set().
  setMix(k: number): void;
  setSize(w: number, h: number): void;
  due(now: number): boolean;
  present(): void;
  render(now: number, reduced: boolean): void;
};

export function makeProbeCam(T, G, renderer): ProbeCam {
  const { Fn, uniform, texture, uv, vec2, vec3, vec4, float, uint, floor, fract, mix, clamp, max, min, abs, pow, exp, dot, length, step, smoothstep, sin, cos } = T;
  const target = (w, h, half) => new G.RenderTarget(w, h, { depthBuffer: false, ...(half ? { type: G.HalfFloatType } : {}) });
  const input = target(1, 1, false);
  // Two sensor frames: one draws while the other holds the last residual image.
  const sensor = [target(1, 1, true), target(1, 1, true)];
  const blockRT = target(1, 1, true);
  blockRT.texture.minFilter = blockRT.texture.magFilter = G.NearestFilter;
  // Each column's mean, one row: the readout smear of a shutterless CCD.
  const colRT = target(1, 1, true);
  // The last frame's input: colour lag takes its red from here.
  const prevIn = target(1, 1, false);
  let cur = 0, lines = 0, last = 0, size = [1, 1], shotAt = 0, fresh = true;
  const v2 = () => uniform(new G.Vector2()), v3 = () => uniform(new G.Vector3()), v4 = () => uniform(new G.Vector4());
  const U = {
    // S fits the square to the view: cover for Fill, contain for Frame.
    S: uniform(1), asp: uniform(1), lines: uniform(800), nb: uniform(100),
    gain: uniform(1), colour: uniform(1), levels: uniform(255),
    bandR: v3(), bandG: v3(), bandB: v3(), clear: v3(), reg: v4(),
    shade: uniform(0), warp: uniform(0), noise: uniform(0), coh: uniform(0), lost: uniform(0),
    ghost: uniform(0), decay: uniform(0), marks: uniform(0), seed: uniform(0), mix: uniform(1),
    // gamma, contrast, lift, ceil.
    curve: v4(), range: v2(), sat: uniform(1), tint: v3(),
    // grain, grainSize; lineNoise, streak, streakLen, jitter; humMask; band, bandFreq.
    grain: v2(), scan: v4(), hum: v3(), band: v2(),
    raster: uniform(0), square: uniform(0),
    // stripes, stripeW, stripeDir, seam.
    strip: v4(), slip: uniform(0),
    // water, dust, edge; bend, wobble.
    film: v3(), spin: v2(), blocks: uniform(0),
    // errors, hits, hitLen, hot.
    err: v4(),
    // aspect, blur, halo, lag.
    opt: v4(),
    // chroma, lineChroma, glow, undershoot.
    look2: v4(),
    // round, smear.
    edge2: v2(),
    // The mark kind: 1 reseau, 2 crosses, 3 dot grid, 4 TIROS fiducials.
    markKind: uniform(0), gridN: uniform(11),
  };
  let n: ProbeNumbers | null = null;
  const tIn = texture(input.texture), tHist = texture(sensor[1].texture), tSensor = texture(sensor[0].texture), tBlock = texture(blockRT.texture), tCol = texture(colRT.texture), tPrev = texture(prevIn.texture);

  // An integer hash: no faint stripes, as float hashes draw.
  const hash = (x, y, s) => {
    const h = uint(x).mul(uint(1597334677)).bitXor(uint(y).mul(uint(3812015801))).bitXor(uint(s).mul(uint(2246822519))).toVar();
    h.assign(h.mul(uint(1597334677)));
    h.assign(h.bitXor(h.shiftRight(uint(16))));
    h.assign(h.mul(uint(2246822519)));
    h.assign(h.bitXor(h.shiftRight(uint(13))));
    return float(h).div(4294967295.0);
  };
  // Value noise on a lattice; p must stay positive.
  const vnoise = (p, k) => {
    const i = floor(p), f = fract(p);
    const w = f.mul(f).mul(f.mul(-2).add(3));
    const a = hash(i.x, i.y, k), b = hash(i.x.add(1), i.y, k);
    const c = hash(i.x, i.y.add(1), k), d = hash(i.x.add(1), i.y.add(1), k);
    return mix(mix(a, b, w.x), mix(c, d, w.x), w.y);
  };
  const linear = c => mix(c.div(12.92), pow(c.add(0.055).div(1.055), vec3(2.4)), step(0.04045, c));
  const luma = c => dot(c, vec3(0.2126, 0.7152, 0.0722));
  // A dark rounded dot: the shadow of a metal square on the faceplate.
  const dot3 = d => exp(dot(d, d).mul(-0.42));
  const reseau = Fn(([P]) => {
    const row = clamp(floor(P.y.sub(RS.edge).div(RS.dy).add(0.5)), 0, 22);
    const wide = step(fract(row.mul(0.5)), 0.25);
    const off = float(1).sub(wide).mul(0.5);
    const col = clamp(floor(P.x.sub(RS.edge).div(RS.dx).sub(off).add(0.5)), 0, wide.add(10));
    const at = vec2(col.add(off).mul(RS.dx).add(RS.edge), row.mul(RS.dy).add(RS.edge));
    const partial = wide.mul(step(3.5, row)).mul(step(row, 18.5));
    const keep = float(1).sub(partial.mul(float(1).sub(max(step(col, 1.5), step(9.5, col)))));
    const odd = vec2(RS.edge + 8 * RS.dx, RS.edge + 4 * RS.dy);
    return max(dot3(P.sub(at)).mul(keep), dot3(P.sub(odd)));
  });
  // Thin crosses on a 9 x 9 grid, as on Lunar Orbiter's film.
  const crosses = Fn(([P]) => {
    const g = U.lines.div(9);
    const q = abs(P.sub(floor(P.div(g)).add(0.5).mul(g)));
    const arm = U.lines.div(110);
    return max(step(q.x, 0.6).mul(step(q.y, arm)), step(q.y, 0.6).mul(step(q.x, arm)));
  });
  // A reseau of round dots on a square grid, as Viking's and Mariner 9's.
  const grid = Fn(([P]) => {
    const g = U.lines.div(U.gridN);
    const q = P.sub(floor(P.div(g)).add(0.5).mul(g));
    const r = U.lines.div(320);
    return exp(dot(q, q).div(r.mul(r)).negate());
  });
  // TIROS fiducials: a cross at the centre and four L marks round it.
  const tiros = Fn(([s]) => {
    const th = 0.0025, arm = 0.025, len = 0.045;
    const q = abs(s.sub(0.5));
    const cross = max(step(q.x, th).mul(step(q.y, arm)), step(q.y, th).mul(step(q.x, arm)));
    // Each L sits 0.32 out; its arms point back toward the centre.
    const c = q.sub(0.32);
    const ell = max(step(abs(c.y), th).mul(step(-len, c.x)).mul(step(c.x, th)),
      step(abs(c.x), th).mul(step(-len, c.y)).mul(step(c.y, th)));
    return max(cross, ell);
  });

  const sense = Fn(() => {
    const s = uv();
    const P = s.mul(U.lines);
    // Pixel indices: a pixel is aspect times as wide as it is high.
    const x = floor(P.x.div(U.opt.x)), y = floor(P.y), sd = U.seed;
    // Spin scan: lines bend toward the sides and wobble along the frame.
    const wob = vnoise(vec2(y.div(14), 7), 97).sub(0.5).mul(2).mul(U.spin.y);
    // A film scanner's line start: a small random shift per line.
    const jit = hash(y, 29, sd).sub(0.5).mul(2).mul(U.scan.w);
    const ds = s.sub(0.5);
    const sb = vec2(s.x.add(wob.add(jit).div(U.lines)), s.y.add(U.spin.x.mul(ds.x).mul(ds.x).mul(4)));
    const d = sb.sub(0.5), r2 = dot(ds, ds).mul(4);
    // Barrel distortion: the scene bends; the marks on the faceplate do not.
    const sw = d.mul(float(1).add(U.warp.mul(dot(d, d).mul(4)))).add(0.5);
    const fit = vec2(U.asp, 1).div(U.S);
    const u0 = sw.sub(0.5).div(fit).add(0.5);
    // One sensor pixel, in the frame's uv.
    const px = vec2(U.opt.x, 1).div(fit.mul(U.lines));
    // Strips: rows or columns read apart, each with its own gain and colour slip.
    const pd = mix(P.y, P.x, U.strip.z);
    const si = floor(pd.div(max(U.strip.y, 1)));
    const slip = hash(si, 37, 0).sub(0.5).mul(2).mul(U.slip);
    // Nine taps over the pixel's area: no shimmer on stars.
    // Blur spreads the taps: soft optics or a wide scan spot.
    const spread = px.mul(U.opt.y.add(1)).div(3);
    const area = (o, t = tIn) => {
      let a = vec3(0);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) a = a.add(linear(t.sample(u0.add(o).add(spread.mul(vec2(i, j)))).rgb));
      return a.div(9);
    };
    const mid = area(vec2(0));
    const rOff = U.reg.xy.add(vec2(slip, 0)).mul(px), bOff = U.reg.zw.sub(vec2(slip, 0)).mul(px);
    const comp = a => mix(vec3(dot(a, U.clear)), vec3(dot(a, U.bandR), dot(a, U.bandG), dot(a, U.bandB)), U.colour);
    // Lag: red comes from the frame before, as filters shot in turn.
    const red = mix(dot(area(rOff), U.bandR), dot(area(rOff, tPrev), U.bandR), U.opt.w);
    const rgb = vec3(red, dot(mid, U.bandG), dot(area(bOff), U.bandB));
    const c = mix(vec3(dot(mid, U.clear)), rgb, U.colour).mul(U.gain).toVar();
    // Halo: light scattered wide by a fogged or dirty lens.
    const ring = r => {
      let a = vec3(0);
      for (let k = 0; k < 8; k++) a = a.add(linear(tIn.sample(u0.add(px.mul(vec2(Math.cos(k * 0.785), Math.sin(k * 0.785))).mul(r))).rgb));
      return a.div(8);
    };
    const halo = comp(ring(5).add(ring(14)).mul(0.5)).mul(U.gain);
    c.assign(c.mul(float(1).sub(U.opt.z.mul(0.35))).add(halo.mul(U.opt.z)));
    // The dark tail an amplifier leaves after a bright edge, along the line.
    const lm = luma(mid);
    let dark = float(0);
    for (const k of [2, 4, 8, 12]) dark = dark.add(max(luma(linear(tIn.sample(u0.sub(vec2(px.x.mul(k), 0))).rgb)).sub(lm), 0).mul(Math.exp(-k / 8)));
    c.subAssign(dark.mul(U.look2.w).mul(U.gain).mul(0.25));
    c.assign(pow(max(c, 0), vec3(U.curve.x)));
    // Amp glow: dark current rises toward the readout corner.
    c.addAssign(exp(length(s).mul(-3.2)).mul(U.look2.z).mul(0.15));
    c.mulAssign(float(1).sub(U.shade.mul(r2)));
    c.mulAssign(float(1).add(hash(si, 31, 0).sub(0.5).mul(2).mul(U.strip.x)));
    // Water stains: dark rims where drops dried on the film.
    const wn = vnoise(P.div(90), 101).mul(0.65).add(vnoise(P.div(31), 103).mul(0.35));
    const rim = float(1).sub(smoothstep(0, 0.025, abs(wn.sub(0.56))));
    c.mulAssign(float(1).sub(U.film.x.mul(rim.mul(0.3).add(step(0.56, wn).mul(0.05)))));
    // Dust on the optics: soft dark rings, out of focus.
    for (const [dx, dy, dr] of DUST) {
      const q = length(s.sub(vec2(dx, dy))).div(dr);
      const ring = smoothstep(0.7, 0.9, q).mul(smoothstep(1.05, 0.95, q));
      c.mulAssign(float(1).sub(U.film.y.mul(step(q, 1).mul(0.04).add(ring.mul(0.05)))));
    }
    // The marks on the faceplate or the film; markKind picks one.
    const kind = n => step(abs(U.markKind.sub(n)), 0.5);
    const mk = reseau(s.mul(800)).mul(kind(1)).mul(0.85).add(crosses(P).mul(kind(2)).mul(0.8))
      .add(grid(P).mul(kind(3)).mul(0.85)).add(tiros(s).mul(kind(4)).mul(0.9));
    c.mulAssign(float(1).sub(mk.mul(U.marks)));
    // The residual image: bright areas linger and fade.
    const l = luma(c);
    const res = tHist.sample(s).a.mul(U.decay);
    c.addAssign(max(res.sub(l), 0).mul(U.ghost));
    // Noise in counts: a random part per colour frame and the electronics' coherent hum.
    const tri = (a, b, k) => hash(a, b, sd.mul(3).add(k)).add(hash(b, a, sd.mul(5).add(k))).sub(1).mul(2.45);
    const hum = k => sin(P.x.mul(0.83).add(P.y.mul(0.13)).add(sd.mul(1.7)).add(k * 2.1));
    const nz = vec3(tri(x, y, 1), tri(x, y, 2), tri(x, y, 3)).mul(U.noise).add(vec3(hum(0), hum(1), hum(2)).mul(U.hum).mul(U.coh)).toVar();
    // Film grain: clumps of grainSize pixels, strongest in the mid-tones.
    const gc = floor(P.div(max(U.grain.y, 1)));
    // Colour film: each dye layer has its own grain.
    const g0 = tri(gc.x, gc.y, 7);
    const g3 = mix(vec3(g0), vec3(g0, tri(gc.x, gc.y, 8), tri(gc.x, gc.y, 9)), U.look2.x);
    nz.addAssign(g3.mul(U.grain.x).mul(l.mul(float(1).sub(l)).mul(2.8).add(0.3)));
    // An analogue scan: each line's gain, and short bright streaks along a line.
    // Line gain per colour: each channel's signal came down on its own.
    const h0 = hash(y, 41, sd);
    const lg = mix(vec3(h0), vec3(h0, hash(y, 42, sd), hash(y, 44, sd)), U.look2.y);
    nz.addAssign(lg.sub(0.5).mul(2).mul(U.scan.x));
    const st0 = hash(y, 43, sd).mul(U.lines);
    const sx = P.x.sub(st0).div(max(U.scan.z, 1));
    nz.addAssign(step(hash(y, 47, sd), 0.12).mul(step(0, sx)).mul(max(float(1).sub(sx), 0)).mul(U.scan.y));
    // Horizontal bands across the frame.
    nz.addAssign(sin(s.y.mul(U.band.y).mul(6.2832).add(hash(1, 2, sd).mul(6.2832))).mul(U.band.x));
    c.addAssign(nz.div(255));
    // Cosmic-ray hits: short bright streaks, at most one per 16-pixel cell.
    const cell = floor(P.div(16));
    const ha = cell.add(vec2(hash(cell.x, cell.y, sd.add(73)), hash(cell.x, cell.y, sd.add(79)))).mul(16);
    const ang = hash(cell.x, cell.y, sd.add(83)).mul(6.2832);
    const dir = vec2(cos(ang), sin(ang));
    const ht = clamp(dot(P.sub(ha), dir), 0, U.err.z);
    const hit = step(hash(cell.x, cell.y, sd.add(89)), U.err.y).mul(float(1).sub(smoothstep(0.4, 1, length(P.sub(ha).sub(dir.mul(ht))))));
    c.assign(max(c, vec3(hit.mul(0.95))));
    // Hot pixels: the same pixels, bright in every frame.
    c.assign(max(c, vec3(step(hash(x, y, 59), U.err.w).mul(0.85))));
    // The signal range: a dim scene uses few steps.
    const q = clamp(c, 0, 1).mul(U.range.y.sub(U.range.x)).add(U.range.x);
    const stepped = floor(q.mul(U.levels).add(0.5)).div(max(U.levels, 1));
    const v = mix(q, stepped, step(0.5, U.levels)).toVar();
    // The ground's stretch: back to the full range, then the print's curve.
    v.assign(v.sub(U.range.x).div(max(U.range.y.sub(U.range.x), 0.001)));
    v.assign(v.sub(0.5).mul(U.curve.y).add(0.5));
    v.assign(mix(vec3(luma(v)), v, U.sat));
    v.assign(clamp(v, 0, 1).mul(U.curve.w.sub(U.curve.z)).add(U.curve.z).mul(U.tint));
    // Seam lines between strips: light above 0, dark below.
    v.addAssign(step(fract(pd.div(max(U.strip.y, 1))).mul(U.strip.y), 1).mul(U.strip.w));
    // The film's edge data: a grey bar and sync dashes down one side.
    const bar = step(0.962, s.x).mul(step(s.x, 0.982));
    const lane = step(0.988, s.x).mul(step(s.x, 0.998));
    const val = bar.mul(0.55).add(lane.mul(mix(0.08, 0.85, step(0.5, fract(P.y.div(14))))));
    v.assign(mix(v, vec3(val), bar.add(lane).mul(U.film.z)));
    // Bit errors: single pixels flipped to black or white.
    const flip = step(hash(x, y, sd.add(61)), U.err.x);
    v.assign(mix(v, vec3(step(0.5, hash(y, x, sd.add(67)))), flip));
    // Lost data: a zero-filled segment from a random point to one end of the line.
    const gone = step(hash(y, 7, sd), U.lost);
    const cut = hash(y, 13, sd).mul(U.lines);
    const tail = mix(step(cut, P.x), step(P.x, cut), step(0.5, hash(y, 17, sd)));
    return vec4(clamp(v, 0, 1).mul(float(1).sub(gone.mul(tail))), max(l, res));
  })();
  const senseMat = new G.NodeMaterial();
  senseMat.fragmentNode = sense;
  const senseQ = new G.QuadMesh(senseMat);

  // Each 8 x 8 block's mean: 16 taps, each between four texels.
  const blockMean = Fn(() => {
    const o = floor(uv().mul(U.nb)).mul(8);
    let a = vec3(0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) a = a.add(tSensor.sample(o.add(vec2(1 + 2 * i, 1 + 2 * j)).div(U.lines)).rgb);
    return vec4(a.div(16), 1);
  })();
  const blockMat = new G.NodeMaterial();
  // Each column's mean: 32 taps down the sensor frame.
  const colMean = Fn(() => {
    let a = vec3(0);
    for (let i = 0; i < 32; i++) a = a.add(tSensor.sample(vec2(uv().x, (i + 0.5) / 32)).rgb);
    return vec4(a.div(32), 1);
  })();
  const colMat = new G.NodeMaterial();
  colMat.fragmentNode = colMean;
  const colQ = new G.QuadMesh(colMat);
  const copyMat = new G.NodeMaterial();
  copyMat.fragmentNode = vec4(tIn.sample(uv()).rgb, 1);
  const copyQ = new G.QuadMesh(copyMat);
  blockMat.fragmentNode = blockMean;
  const blockQ = new G.QuadMesh(blockMat);

  const show = Fn(() => {
    const u = uv();
    const s = u.sub(0.5).mul(vec2(U.asp, 1)).div(U.S).add(0.5);
    const inside = step(0, s.x).mul(step(s.x, 1)).mul(step(0, s.y)).mul(step(s.y, 1));
    const on = step(0.001, U.blocks);
    // Square pixels: each sensor pixel shows as one flat square.
    const cells = vec2(U.lines.div(U.opt.x), U.lines);
    const sq = mix(s, floor(s.mul(cells)).add(0.5).div(cells), max(U.square, on));
    const p = tSensor.sample(sq).rgb.toVar();
    // Block compression: each block keeps its mean; its detail takes coarse steps.
    const bm = tBlock.sample(sq).rgb;
    const bs = max(U.blocks, 0.001).div(255);
    p.assign(mix(p, bm.add(floor(p.sub(bm).div(bs).add(0.5)).mul(bs)), on));
    // Readout smear: each column's light, spread down the whole column.
    p.addAssign(tCol.sample(vec2(sq.x, 0.5)).rgb.mul(U.edge2.y));
    // A TV raster: dark gaps between the lines.
    const cl = cos(fract(s.y.mul(U.lines)).mul(3.14159));
    p.mulAssign(float(1).sub(U.raster.mul(cl).mul(cl)).div(float(1).sub(U.raster.mul(0.5))));
    // A round mask: the kinescope's corners go dark.
    const d = abs(s.sub(0.5)).mul(2);
    const l4 = pow(d.x.mul(d.x).mul(d.x).mul(d.x).add(d.y.mul(d.y).mul(d.y).mul(d.y)), 0.25);
    const keep = float(1).sub(U.edge2.x.mul(smoothstep(0.96, 1, l4)));
    return vec4(mix(tIn.sample(u).rgb, clamp(p, 0, 1).mul(inside).mul(keep), U.mix), 1);
  })();
  const pipe = new G.RenderPipeline(renderer, show);
  pipe.outputColorTransform = false;

  const fit = () => {
    const asp = size[0] / size[1];
    U.asp.value = asp;
    U.S.value = n && n.frame >= 0.5 ? Math.min(asp, 1) : Math.max(asp, 1);
  };
  const pass = (rt, q) => {
    renderer.setRenderTarget(rt);
    q.render(renderer);
  };
  return {
    input,
    set(next) {
      n = next;
      if (next.lines !== lines) {
        lines = next.lines;
        for (const t of sensor) t.setSize(lines, lines);
        blockRT.setSize(Math.ceil(lines / 8), Math.ceil(lines / 8));
        colRT.setSize(lines, 1);
      }
      const f = next.fx;
      U.lines.value = lines; U.nb.value = Math.ceil(lines / 8);
      U.gain.value = next.gain; U.colour.value = next.colour; U.levels.value = next.levels;
      U.bandR.value.set(...next.bandR); U.bandG.value.set(...next.bandG); U.bandB.value.set(...next.bandB); U.clear.value.set(...next.clear);
      U.reg.value.set(...next.register);
      U.shade.value = next.shade; U.warp.value = next.warp; U.noise.value = next.noise; U.coh.value = next.coherent;
      U.lost.value = next.lost; U.ghost.value = next.ghost; U.marks.value = next.marks; U.mix.value = next.mix;
      U.curve.value.set(f.gamma, f.contrast, f.lift, f.ceil); U.range.value.set(...f.range); U.sat.value = f.sat; U.tint.value.set(...f.tint);
      U.grain.value.set(f.grain, f.grainSize); U.scan.value.set(f.lineNoise, f.streak, f.streakLen, f.jitter);
      U.hum.value.set(...f.humMask); U.band.value.set(f.band, f.bandFreq);
      U.raster.value = f.raster; U.square.value = f.square;
      U.strip.value.set(f.stripes, f.stripeW, f.stripeDir, f.seam); U.slip.value = f.slip;
      U.film.value.set(f.water, f.dust, f.edge); U.spin.value.set(f.bend, f.wobble); U.blocks.value = f.blocks;
      U.err.value.set(f.errors, f.hits, f.hitLen, f.hot);
      U.opt.value.set(Math.max(0.2, f.aspect), f.blur, f.halo, f.lag);
      U.look2.value.set(f.chroma, f.lineChroma, f.glow, f.undershoot);
      U.edge2.value.set(f.round, f.smear);
      U.markKind.value = next.markKind; U.gridN.value = Math.max(2, f.gridN);
      fit();
      fresh = true;
    },
    setMix(k) { U.mix.value = k; },
    setSize(w, h) {
      size = [Math.max(1, w), Math.max(1, h)];
      input.setSize(size[0], size[1]);
      prevIn.setSize(size[0], size[1]);
      fit();
      fresh = true;
    },
    // A new frame is due one frame time after the last; a change shows at once.
    // The clock steps by whole frame times, so the rate holds near the camera's own.
    due(now) {
      const step = 1 / Math.max(1, n ? n.fps : 60);
      if (!fresh && now < shotAt) return false;
      shotAt = now - shotAt > step ? now + step : shotAt + step;
      fresh = false;
      return true;
    },
    present() { pipe.render(); },
    render(now, reduced) {
      if (!n) return;
      // Noise, lost lines and hits hold still; Animate gives a new draw per exposure.
      U.seed.value = reduced || n.animate < 0.5 ? 0 : Math.floor(now / Math.max(0.05, n.expo)) % 65536;
      const dt = last ? Math.min(0.25, Math.max(0, now - last)) : 0;
      last = now;
      U.decay.value = reduced ? 0 : Math.exp(-dt / Math.max(0.01, n.fade));
      // Draw into one sensor frame; the other holds the residual image.
      const prev = cur;
      cur = 1 - cur;
      tHist.value = sensor[prev].texture;
      tSensor.value = sensor[cur].texture;
      const tm = renderer.toneMapping, cs = renderer.outputColorSpace;
      renderer.toneMapping = G.NoToneMapping;
      renderer.outputColorSpace = G.LinearSRGBColorSpace;
      pass(sensor[cur], senseQ);
      if (n.fx.blocks > 0) pass(blockRT, blockQ);
      if (n.fx.smear > 0) pass(colRT, colQ);
      // Keep this input for the next frame's red.
      if (n.fx.lag > 0) pass(prevIn, copyQ);
      renderer.setRenderTarget(null);
      renderer.toneMapping = tm;
      renderer.outputColorSpace = cs;
      pipe.render();
    },
  };
}

// A wavelength filter on a frame in display colour, for the toy's last pass.
// Use: const band = makeBand(TSL, GPU); out = band.node(c, maskAt); band.set(n or null).
// maskAt(offset) is 1 on a globe, 0 in space, at an offset in uv.
// Without it a disc band shows plain.
// strength(k) fades the band in or out, 0 to 1.
// Off, it passes the colour through; on, it shows one band in grey.
export function makeBand(T, G) {
  const { uniform, vec2, vec3, float, mix, max, min, pow, dot, smoothstep, screenSize, screenCoordinate, fract, exp, cos, sin, If } = T;
  const v3 = (x = 1) => uniform(new G.Vector3(x, x, x));
  const U = {
    on: uniform(0), mR: v3(), mG: v3(), mB: v3(), gain: v3(), curve: v3(),
    sat: uniform(1), hue: v3(), tint: uniform(0),
    disc: uniform(0), glow: uniform(0), space: uniform(0), halo: uniform(0), reach: uniform(0.1), flat: uniform(0), invert: uniform(0),
  };
  // The halo marches out on 12 rays, 6 steps each, to twice its reach.
  const RAYS = 12, STEPS = 6;
  let has = false, share = 1;
  return {
    node(c, maskAt?) {
      // The bands weigh linear light; 2.2 is near enough to sRGB here.
      const lin = pow(max(c, 1e-6), vec3(2.2));
      const raw = vec3(dot(lin, U.mR), dot(lin, U.mG), dot(lin, U.mB)).mul(U.gain);
      const o = pow(max(raw, 1e-6), U.curve);
      const l = dot(o, vec3(0.2126, 0.7152, 0.0722));
      // A single band has three equal rows, so it comes out grey.
      let s = mix(mix(vec3(l), o, U.sat), U.hue.mul(l), U.tint);
      if (maskAt) {
        const m = maskAt(vec2(0, 0));
        // Flat reads white against colour: cloud is near 1, sea near 0.
        const hi = max(lin.r, max(lin.g, lin.b)), lo = min(lin.r, min(lin.g, lin.b));
        // A toy may light the night side faintly: a low floor still reads it.
        const lit = smoothstep(1e-5, 2e-4, hi);
        const fl = pow(max(lo.add(1e-3).div(hi.add(1e-3)).mul(lit).mul(U.gain.x), 1e-6), U.curve.x);
        const sig = mix(l, fl, U.flat);
        const sg = mix(sig, lit.mul(float(1).sub(sig)), U.invert);
        const on = U.glow.add(float(1).sub(U.glow).mul(sg));
        // The halo: the mask's mean on rings round the pixel, off the globe only.
        const halo = float(0).toVar();
        If(U.disc.mul(U.halo).greaterThan(0), () => {
          // Interleaved gradient noise turns the rays and shifts the steps per pixel.
          const n = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189));
          const asp = screenSize.y.div(screenSize.x);
          let sum = float(0), norm = 0;
          for (let j = 0; j < STEPS; j++) {
            // Each step weighs exp(-r / reach); r runs to twice the reach.
            const r = n.add(j).div(STEPS).mul(2), w = exp(r.negate());
            for (let i = 0; i < RAYS; i++) {
              const a = n.add(i).mul(Math.PI * 2 / RAYS);
              const d = vec2(cos(a), sin(a)).mul(r).mul(U.reach).mul(vec2(asp, 1));
              sum = sum.add(maskAt(d).mul(w));
            }
            norm += Math.exp(-(j + 0.5) / STEPS * 2) * RAYS;
          }
          halo.assign(sum.div(norm).mul(2));
        });
        const off = U.space.add(U.halo.mul(halo));
        const v = mix(off, on, m);
        s = mix(s, mix(vec3(v), U.hue.mul(v), U.tint), U.disc);
      }
      return mix(c, pow(max(s, 1e-6), vec3(1 / 2.2)), U.on);
    },
    set(n: BandNumbers | null) {
      has = !!n;
      U.on.value = has ? share : 0;
      if (!n) return;
      U.mR.value.set(...n.m[0]);
      U.mG.value.set(...n.m[1]);
      U.mB.value.set(...n.m[2]);
      U.gain.value.set(...n.gain);
      U.curve.value.set(...n.curve);
      U.sat.value = n.sat;
      U.hue.value.set(...n.hue);
      U.tint.value = n.tint;
      U.disc.value = n.disc;
      U.glow.value = n.glow;
      U.space.value = n.space;
      U.halo.value = n.halo;
      U.reach.value = n.reach;
      U.flat.value = n.flat;
      U.invert.value = n.invert;
    },
    strength(k: number) { share = k; U.on.value = has ? k : 0; },
    get on() { return has; },
  };
}
