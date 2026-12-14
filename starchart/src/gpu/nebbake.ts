// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The nebulae's dust, baked once on first show, a row of layers a frame.
// A 192³ volume is too tall for a strip of layers: it is a 14 x 14 grid of them.
// K: ../render.ts NBAKE and nebStep.

/** The kinds: 0 Eta Carinae, 1 V838 Monocerotis, 2 Crab, 3 Ring, 4 Gaia BH1. */
export const NB_N = 192;
const G = 14, SIZE = NB_N * G;

export function makeNebBake(THREE, TSL, renderer, hn) {
  const { Discard, Fn, If, Loop, abs, clamp, cos, cross, dot, exp, float, floor, fract, int, length, log, max, min, mix, normalize, pow, screenUV, sign, sin, smoothstep, sqrt, step, texture, uniform, vec2, vec3, vec4 } = TSL;
  // The layers this pass bakes, from uL0 to uL1.
  const uL0 = uniform(0), uL1 = uniform(0);
  // Worley's 27 cells end at a uniform: D3D keeps the loop.
  const u27 = uniform(27, 'int');

  // Hash for 3D Worley cellular cavities in nebula dust and filaments.
  const hash3 = (p0) => {
    const p = fract(p0.mul(vec3(0.1031, 0.103, 0.0973))).toVar();
    p.addAssign(dot(p, p.yxz.add(33.33)));
    return fract(p.xxy.add(p.yxx).mul(p.zyx));
  };
  // Returns (F1, F2 - F1): Worley billows and lacy cell walls.
  const worley = Fn(([x]) => {
    const n = floor(x).toVar(), f = fract(x).toVar();
    const d1 = float(8).toVar(), d2 = float(8).toVar();
    Loop({ start: int(0), end: u27, type: 'int', condition: '<' }, ({ i: k }) => {
      const g = vec3(float(k.mod(3)).sub(1), float(k.div(3).mod(3)).sub(1), float(k.div(9)).sub(1)).toVar();
      const r = g.add(hash3(n.add(g))).sub(f);
      const d = dot(r, r).toVar();
      If(d.lessThan(d1), () => { d2.assign(d1); d1.assign(d); }).ElseIf(d.lessThan(d2), () => { d2.assign(d); });
    });
    return vec2(sqrt(d1), sqrt(d2).sub(sqrt(d1)));
  }).setLayout({ name: 'nbWorley', type: 'vec2', inputs: [{ name: 'x', type: 'vec3' }] });
  const warp = (p, k, a, b, c) => vec3(hn(p.mul(k).add(a)), hn(p.mul(k).add(b)), hn(p.mul(k).add(c))).sub(0.5);
  const bell = (x, w) => exp(pow(x.div(w), 2).negate());

  // V838 Monocerotis: swept Worley billows, combed vortices and dark cavities.
  const v838Dust = Fn(([w]) => {
    const r3 = length(w).toVar();
    // Two-stage domain warp folds the dust into Hubble's swirling vortices.
    const w1 = w.add(warp(w, 1.1, 1.1, 7.3, 13.7).mul(0.34)).toVar();
    const wq = w1.add(warp(w1, 2.8, 4.2, 9.5, 15.1).mul(0.16)).toVar();
    const wc = worley(wq.mul(3.1)).toVar();
    const nMed = hn(wq.mul(4.2).add(2.4)).toVar(), nFine = hn(wq.mul(9.5).add(8.1)).toVar();
    // Silky combed striations along the folded dust curtains.
    const comb = sin(length(wq).mul(11).add(nMed.mul(6.5)).add(hn(wq.mul(2.2).add(5.7)).mul(2.4))).mul(0.5).add(0.5).toVar();
    const billow = smoothstep(0.72, 0.24, wc.x.mul(0.68).add(nMed.mul(0.32)));
    // Crisp dark cavities carve hollow voids between the curtains.
    const cav = smoothstep(0.3, 0.62, hn(w.mul(1.25).add(vec3(3.1, -2.4, 1.7))));
    const env = smoothstep(1.38, 0.58, r3).mul(smoothstep(0.02, 0.11, r3));
    const on = step(0.02, r3).mul(step(r3, 1.38));
    const dens = clamp(billow.mul(comb.mul(0.85).add(0.45)).mul(nFine.mul(0.9).add(0.45)).mul(cav.mul(0.92).add(0.08)).mul(env), 0, 1).mul(on);
    const streak = mix(float(0.5), clamp(comb.mul(0.6).add(nFine.mul(0.4)), 0, 1), on);
    const mottle = mix(float(0.5), clamp(nMed.mul(0.6).add(wc.x.oneMinus().mul(0.4)), 0, 1), on);
    return vec3(dens, streak, mottle);
  }).setLayout({ name: 'v838Dust', type: 'vec3', inputs: [{ name: 'w', type: 'vec3' }] });

  // Gaia BH1's Ophiuchus dust: a tilted galactic band of billows and dark star rifts.
  const gaiaDust = Fn(([w]) => {
    const r3 = length(w).toVar();
    const g = vec3(w.x.mul(0.84).add(w.y.mul(0.54)), w.x.mul(-0.54).add(w.y.mul(0.84)), w.z).toVar();
    const wq = g.add(warp(g, 1.2, 1.5, 6.1, 11.3).mul(0.34)).toVar();
    const wc = worley(wq.mul(2.9)).toVar();
    const nMed = hn(wq.mul(3.8).add(2)).toVar(), nFine = hn(wq.mul(8.5).add(8.5)).toVar();
    // The galactic plane's band, carved by clear rifts so the stars shine through.
    const band = bell(wq.y, 0.62).toVar();
    const billow = smoothstep(0.72, 0.25, wc.x.mul(0.7).add(nMed.mul(0.3)));
    const rift = smoothstep(0.26, 0.58, hn(g.mul(vec3(1.6, 2.8, 1.6)).add(vec3(3.4, -2.1, 1.9))));
    const env = smoothstep(1.38, 0.66, r3).toVar();
    const on = step(r3, 1.38);
    // Bright lacy cirrus ridges stretch into Einstein arcs behind the hole.
    const wisp = clamp(smoothstep(0.24, 0.05, wc.y.add(nFine.sub(0.5).mul(0.16))).mul(band.mul(0.65).add(0.35)).mul(env), 0, 1).mul(on);
    const col = mix(float(0.5), clamp(nMed.mul(0.65).add(nFine.mul(0.35)), 0, 1), on);
    const dens = clamp(billow.mul(band.mul(0.78).add(0.22)).mul(rift.mul(0.88).add(0.12)).mul(nFine.mul(0.8).add(0.5)).mul(env), 0, 1).mul(on);
    return vec3(dens, wisp, col);
  }).setLayout({ name: 'gaiaDust', type: 'vec3', inputs: [{ name: 'w', type: 'vec3' }] });

  // Eta Carinae's Homunculus: two cauliflower lobes and a streaked equatorial skirt.
  const etaDust = Fn(([w]) => {
    // The bipolar axis leans 41 degrees from the line of sight, as Hubble shows.
    const AX = vec3(-0.5, 0.42, 0.76).normalize();
    const a = dot(w, AX).toVar();
    const pe = w.sub(AX.mul(a)).toVar();
    const rho = length(pe).toVar();
    const lc = w.sub(AX.mul(sign(a).mul(0.52))).toVar();
    const la = dot(lc, AX);
    const sh = length(vec2(la.div(0.52), length(lc.sub(AX.mul(la))).div(0.45))).toVar();
    const wq = w.add(warp(w, 3.5, 1, 6, 11).mul(0.08)).toVar();
    const c1 = worley(wq.mul(5.8)).toVar(), c2 = worley(wq.mul(12).add(3.7));
    const nF = hn(wq.mul(8.5).add(7.2)).toVar();
    // Crisp billowing lumps split by dark ink-like dust veins.
    const lump = smoothstep(0.76, 0.22, c1.x.mul(0.65).add(c2.x.mul(0.35))).mul(smoothstep(0.02, 0.14, c1.y));
    const cauli = clamp(lump.mul(nF.mul(0.85).add(0.55)), 0, 1).toVar();
    // A thick lobe shell and a thinner inner fill, so each lobe reads solid.
    const wall = bell(sh.sub(0.98), 0.11).mul(cauli.mul(1.15).add(0.12)).add(smoothstep(0.98, 0.48, sh).mul(cauli).mul(0.32));
    // The skirt: a thin, radially streaked sheet in the waist plane.
    const stk = hn(pe.div(max(rho, 1e-3)).mul(6.5).add(vec3(0, 0, rho.mul(1.4))));
    const sk = bell(a, 0.042).mul(smoothstep(1.32, 0.32, rho)).mul(smoothstep(0.08, 0.28, rho)).mul(smoothstep(0.38, 0.76, stk).mul(1.35).add(0.18)).toVar();
    const on = step(length(w), 1.38);
    const dens = clamp(wall.add(sk.mul(0.65)), 0, 1).mul(on).toVar();
    const m = mix(float(0.5), clamp(cauli.mul(0.7).add(nF.mul(0.3)), 0, 1), on);
    return vec3(dens, m, clamp(sk.div(max(dens, 1e-3)), 0, 1).mul(on));
  }).setLayout({ name: 'etaDust', type: 'vec3', inputs: [{ name: 'w', type: 'vec3' }] });

  // The Ring Nebula's barrel: radially combed globules and a glowing cavity fill.
  const ringGas = Fn(([w]) => {
    const AX = vec3(0.3, 0.38, 0.87).normalize();
    const U = cross(AX, vec3(0, 1, 0)).normalize(), V = cross(AX, U);
    const b = vec3(dot(w, U), dot(w, V), dot(w, AX)).toVar();
    const rc = length(b.xy), sh = length(vec3(b.xy, b.z.mul(0.62))).toVar();
    const nd = b.div(max(length(b), 1e-3)).toVar();
    // Radially stretched filaments and cometary knots, after JWST.
    const wc = worley(nd.mul(5.2).add(vec3(0, 0, log(sh.add(0.08)).mul(1.1)))).toVar();
    const stk = hn(nd.mul(7.5).add(vec3(0, 0, log(sh.add(0.06)).mul(1.4))));
    const m = hn(b.mul(2.2).add(1)).toVar();
    const glob = smoothstep(0.72, 0.2, wc.x.mul(0.62).add(stk.oneMinus().mul(0.38)));
    const lace = smoothstep(0.24, 0.04, wc.y.add(m.sub(0.5).mul(0.16)));
    const ring = bell(rc.sub(0.74), 0.12).mul(bell(b.z, 0.48));
    const wall = bell(sh.sub(0.82), 0.11).mul(0.34);
    const on = step(length(w), 1.48);
    const dens = clamp(ring.add(wall).mul(glob.mul(1.25).add(0.28).add(lace.mul(0.65))).mul(m.mul(0.55).add(0.65)), 0, 1).mul(on);
    // Translucent inner clouds of ionized helium and oxygen.
    const fill = smoothstep(0.84, 0.18, sh).mul(hn(b.mul(2.8).add(4.3)).mul(0.85).add(0.45)).mul(0.24);
    return vec3(dens, mix(float(0.5), clamp(sh.div(1.6), 0, 1), on), clamp(fill.div(0.32), 0, 1).mul(on));
  }).setLayout({ name: 'ringGas', type: 'vec3', inputs: [{ name: 'w', type: 'vec3' }] });

  // The Crab's filaments: thresholded Worley walls eroded by smooth noise.
  // It returns the density and e, the place across the shell.
  const crabFil = Fn(([w]) => {
    const rt = vec3(w.x.mul(0.82).add(w.y.mul(0.57)), w.x.mul(-0.57).add(w.y.mul(0.82)), w.z);
    const u = rt.div(vec3(1.06, 0.76, 0.78)).toVar();
    const nd = u.div(max(length(u), 1e-3)).toVar();
    const bay = exp(pow(nd.x.add(0.7).div(0.35), 2).negate().sub(pow(nd.y.sub(0.35).div(0.38), 2))).mul(0.16);
    const e = length(u).div(hn(nd.mul(1.4).add(5)).sub(0.5).mul(0.24).add(1).sub(bay)).toVar();
    const wq = w.add(warp(w, 1.5, 1.2, 6.4, 11.7).mul(0.26)).toVar();
    const c1 = worley(wq.mul(3.8)), c2 = worley(wq.mul(7.2).add(4.3)).toVar();
    const er1 = hn(wq.mul(3.2).add(2.1)).sub(0.5), er2 = hn(wq.mul(6.4).add(7.3)).sub(0.5).toVar();
    // Thresholded cell walls keep crisp tendrils and dark cavities between them.
    const f1 = smoothstep(0.24, 0.04, c1.y.add(er1.mul(0.22)).add(er2.mul(0.1)));
    const f2 = smoothstep(0.18, 0.03, c2.y.add(er2.mul(0.18))).mul(smoothstep(0.32, 0.74, hn(wq.mul(2.2).add(1.4)))).toVar();
    const shell = smoothstep(0.26, 0.58, e).mul(smoothstep(1.16, 0.82, e));
    const outer = smoothstep(0.68, 0.92, e).mul(smoothstep(1.28, 0.98, e));
    const on = step(0.22, e).mul(step(e, 1.32));
    return vec2(clamp(f1.mul(0.92).add(f2.mul(0.75)).mul(shell).add(f2.mul(0.65).mul(outer)), 0, 1).mul(on), e);
  }).setLayout({ name: 'crabFil', type: 'vec2', inputs: [{ name: 'w', type: 'vec3' }] });

  // One step toward the centre: the baked self-shade, as QBAKE does.
  const inward = (w, k) => w.sub(normalize(w.add(1e-4)).mul(k));
  const KIND = [
    // Eta Carinae: lobes, skirt, inward shade.
    (w) => { const d = etaDust(w).toVar(); return vec4(d.x, d.y, d.z, etaDust(inward(w, 0.075)).x); },
    // V838: dust, shade, mottle, streak.
    (w) => { const d = v838Dust(w).toVar(); return vec4(d.x, v838Dust(inward(w, 0.085)).x, d.z, d.y); },
    // The Crab: filaments, synchrotron billows, ionisation, shade.
    (w) => {
      const rt = vec3(w.x.mul(0.82).add(w.y.mul(0.57)), w.x.mul(-0.57).add(w.y.mul(0.82)), w.z).toVar();
      const fe = crabFil(w).toVar();
      const sh = crabFil(inward(w, 0.075)).x;
      // Worley-eroded synchrotron billows fill the hollow interior.
      const sb = worley(rt.mul(2.5).add(1.5)).x.mul(0.62).add(hn(rt.mul(3.2).add(3.1)).mul(0.38));
      const syn = smoothstep(0.76, 0.22, sb).mul(exp(fe.y.mul(fe.y).mul(-1.6))).mul(smoothstep(0.98, 0.42, fe.y));
      // Hubble's layers: seafoam O III inside, gold S II, rust H-alpha outside.
      const ion = clamp(fe.y.sub(0.34).mul(0.75).add(hn(rt.mul(1.3).add(vec3(4.2, -1.8, 2.5))).sub(0.44).mul(0.42)).add(rt.y.mul(0.14)), 0, 1);
      return vec4(fe.x, syn, ion, sh);
    },
    // The Ring: gas, shell place, fill, shade.
    (w) => { const d = ringGas(w).toVar(); return vec4(d.x, d.y, d.z, ringGas(inward(w, 0.085)).x); },
    // Gaia BH1: dust, shade, wisp, colour.
    (w) => { const d = gaiaDust(w).toVar(); return vec4(d.x, gaiaDust(inward(w, 0.09)).x, d.y, d.z); },
  ];

  const blank = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1);
  blank.needsUpdate = true;
  const baked: Record<number, { rt; next: number; quad; m }> = {};
  // The grid's one texture node: its value swaps to the shown nebula's atlas.
  const tAtlas = texture(new THREE.Texture());

  return {
    /** The atlas node to sample, set by ready(). */
    tAtlas,
    /** Bakes one row of layers for kind k; true once its atlas is whole. */
    step(k: number): boolean {
      let b = baked[k];
      if (!b) {
        const rt = new THREE.RenderTarget(SIZE, SIZE, { depthBuffer: false });
        rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
        rt.texture.generateMipmaps = false;
        const m = new THREE.NodeMaterial();
        m.fragmentNode = Fn(() => {
          // The texel's tile is its layer; its place in the tile is x and y.
          const px = screenUV.mul(SIZE), tile = floor(px.div(NB_N));
          const layer = tile.y.mul(G).add(tile.x).toVar();
          If(layer.lessThan(uL0).or(layer.greaterThanEqual(uL1)), () => { Discard(); });
          const w = vec3(fract(px.div(NB_N)), layer.add(0.5).div(NB_N)).mul(2).sub(1).mul(k === 3 ? 1.5 : 1.4);
          return KIND[k](w);
        })();
        b = baked[k] = { rt, next: 0, quad: new THREE.QuadMesh(m), m };
      }
      if (b.next >= NB_N) { tAtlas.value = b.rt.texture; return true; }
      uL0.value = b.next;
      uL1.value = b.next = Math.min(NB_N, b.next + G);
      const prev = renderer.getRenderTarget(), clear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(b.rt);
      b.quad.render(renderer);
      renderer.setRenderTarget(prev);
      renderer.autoClear = clear;
      if (b.next < NB_N) return false;
      b.m.dispose();
      tAtlas.value = b.rt.texture;
      return true;
    },
    /** A trilinear read at p in 0 to 1 on each axis: two bilinear layers, blended. */
    read(p) {
      const zf = clamp(p.z.mul(NB_N).sub(0.5), 0, NB_N - 1).toVar();
      const k0 = floor(zf).toVar(), k1 = min(k0.add(1), NB_N - 1), t = zf.sub(k0);
      // The read stays half a texel inside its tile: no bleed from the next layer.
      const xy = clamp(p.xy, 0.5 / NB_N, 1 - 0.5 / NB_N).toVar();
      const at = (k) => vec2(k.mod(G), floor(k.div(G))).add(xy).div(G);
      return mix(tAtlas.sample(at(k0)).level(0), tAtlas.sample(at(k1)).level(0), t);
    },
  };
}
