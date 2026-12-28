// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The cosmic web: matter grown into threads and knots, drawn as points.
// The field tiles all space; the camera flies through it in 3D.
// Only a few cells of depth show, fading to black, so the voids stay dark.
// The tile splits into sub-boxes; only the boxes the camera sees draw.
// Far sub-boxes draw a thinner share of their points, by distance squared.
// The web stops at the edge of the observable universe.
import { float, int, uint, ivec2, vec3, vec4, uniform, uv, varying, instanceIndex, textureLoad, cameraPosition, exp, max, clamp, step, mix, length } from 'three/tsl';
import { AdditiveBlending, Box3, DataTexture, FloatType, Frustum, Group, Matrix4, NearestFilter, RGBAFormat, Sprite, SpriteNodeMaterial, Vector3 } from 'three/webgpu';
import type { PerspectiveCamera } from 'three/webgpu';
import type { Web } from '../objects.ts';
import { bakeField, rng, type Field } from './webfield.ts';
import { breathe } from '../build.ts';

// The tile in Mpc; real voids are 20 to 60 Mpc across.
const TILE = 500;
// Sub-boxes along the tile.
const S = 8;
// The most sub-boxes drawn at once.
const EW = 4096;
// The deepest the web shows, in Mpc; deeper, the threads stack into grey.
const DEPTH = 450;
// A near galaxy brightens up to this many times a far one.
const NEAR_MAX = 1.5;
// Galaxies this far from Earth, in Mpc, show at full redness.
const REDDEN = 15000;
// A particle's splat, in Mpc across: the strands read as smoke.
const SPLAT = 3;
// The points texture width.
const TW = 1024;

const sstep = (a, b, x) => { const t = clamp(x.sub(a).div(float(b).sub(a)), 0, 1); return t.mul(t).mul(t.mul(-2).add(3)); };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// update: picks the sub-boxes the camera sees and the light, once a frame.
export type Band = { d1: number; d2: number; d3: number };
export type WebView = { group: Group; U: Record<string, { value: unknown }>; count: number; update: (cam: PerspectiveCamera, band: Band, pxRad: number) => void };

// count: the particles in the tile; cap: the most sprites one frame may draw.
export function createWeb(spec: Web, count: number, seed: number, cap = count): WebView {
  const L = TILE, sub = L / S, TH = Math.ceil(count / TW);
  const tex = (F: Float32Array, w: number, h: number) => {
    const t = new DataTexture(F, w, h, RGBAFormat, FloatType);
    t.minFilter = t.magFilter = NearestFilter;
    t.needsUpdate = true;
    return t;
  };
  // A: place on the tile and density over the mean. B: brightness and two tints.
  const tA = tex(new Float32Array(TW * TH * 4), TW, TH), tB = tex(new Float32Array(TW * TH * 4), TW, TH);
  // Per sub-box drawn: its first instance, first point, the share kept; and its tile's corner.
  const entData = new Float32Array(EW * 4).fill(1e30), offData = new Float32Array(EW * 4);
  const tE = tex(entData, EW, 1), tO = tex(offData, EW, 1);
  let field: Field | null = null, lumMean = 0.1;

  // g: the light per point. r0: inside it every point shows. reach: the depth shown.
  // d1: galaxies fade in to d1 from the eye. fog: the depth's falloff, in reaches.
  const U = {
    px: uniform(0.001), splat: uniform(SPLAT), halo: uniform(0.5), core: uniform(0.12), fade: uniform(1), mean: uniform(0.06), fog: uniform(0.25),
    g: uniform(1), r0: uniform(1000), d1: uniform(30), reach: uniform(DEPTH), R: uniform(spec.edge),
  };

  // Each instance finds its sub-box by a binary search with step masks.
  const ii = float(instanceIndex);
  let e = float(0);
  for (let b = EW / 2; b >= 1; b /= 2) e = e.add(step(textureLoad(tE, ivec2(int(e.add(b)), 0)).x, ii).mul(b));
  const ent = textureLoad(tE, ivec2(int(e), 0)), off = textureLoad(tO, ivec2(int(e), 0));
  const slot = ii.sub(ent.x), pi = uint(ent.y.add(slot));
  const at = ivec2(int(pi.mod(uint(TW))), int(pi.div(uint(TW))));
  const a = textureLoad(tA, at), b = textureLoad(tB, at);
  const pos = off.xyz.add(a.xyz);

  const r = max(length(pos.sub(cameraPosition)), 1e-3);
  // The last points of a thinned sub-box fade, so none pops.
  const keep = clamp(ent.z.sub(slot).div(ent.z.mul(0.15).add(1)), 0, 1);
  const near = clamp(U.r0.div(r).mul(U.r0.div(r)), 1, NEAR_MAX);
  const inBall = clamp(U.R.sub(length(pos)).div(U.R.mul(0.02)), 0, 1);
  // Galaxies fade in as they pass the eye and fade into the dark with depth.
  const depth = sstep(U.d1.mul(0.25), U.d1, r).mul(sstep(U.reach, U.reach.mul(0.6), r)).mul(exp(r.div(U.reach.mul(U.fog)).negate()));
  const dens = a.w, lum = b.x;
  // Thin threads glow violet; dense knots hold warm old galaxies.
  const knot = sstep(5, 45, dens);
  const tint = mix(mix(vec3(0.42, 0.24, 1.0), vec3(0.62, 0.4, 1.0), b.y), mix(vec3(1.0, 0.86, 0.7), vec3(1.0, 0.95, 0.88), b.z), knot);
  // Far from Earth, light is stretched red on its way.
  const red = mix(vec3(1), vec3(1.0, 0.6, 0.38), clamp(length(pos).div(REDDEN), 0, 0.85));
  const on = keep.mul(inBall).mul(depth).mul(U.fade);
  // Points in dense threads burn brighter than stray ones.
  const dw = clamp(dens.div(10), 0.08, 4);
  const vCol = varying(tint.mul(red).mul(dw).mul(near).mul(U.g).mul(on));
  // Each particle is a soft splat of fixed size in space, so near strands are thick.
  // The splat keeps its light as it grows, so near strands stay faint.
  const npx = clamp(U.splat.div(r.mul(U.px)), 1.5, 28);
  const vNpx = varying(npx), vHalo = varying(U.halo.mul(2.25).div(npx.mul(npx))), vCore = varying(lum.mul(U.core));

  const m = new SpriteNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });
  m.sizeAttenuation = false;
  m.positionNode = pos;
  m.scaleNode = npx.mul(U.px).mul(step(1e-4, on));
  // A soft halo of matter; galaxies add a sharp core about a pixel wide.
  m.colorNode = (() => {
    const d = uv().sub(0.5).length().mul(2), pd = d.mul(vNpx).mul(0.5).div(0.7);
    return vec4(vCol, exp(d.mul(d).mul(-4.5)).mul(vHalo).add(exp(pd.mul(pd).negate()).mul(vCore)));
  })();
  const points = new Sprite(m);
  points.count = 0;
  points.frustumCulled = false;
  points.renderOrder = 3;
  const group = new Group();
  group.add(points);

  // The field grows in a worker; the points show once it lands.
  bakeField(L, count, seed, S, async (f) => {
    const A = tA.image.data as Float32Array, B = tB.image.data as Float32Array, rand = rng(seed + 7);
    A.set(f.pos);
    let s = 0;
    for (let j = 0; j < f.n; j++) {
      // This worker can finish during a galaxy turn.
      if (j % 65536 === 0) await breathe();
      // Most points are faint matter; a few are bright galaxies.
      const l = Math.pow(rand(), 10);
      B[j * 4] = l; B[j * 4 + 1] = rand(); B[j * 4 + 2] = rand();
      s += l;
    }
    lumMean = s / Math.max(1, f.n);
    tA.needsUpdate = tB.needsUpdate = true;
    field = f;
  });

  const Rb = spec.edge;
  const fr = new Frustum(), m4 = new Matrix4(), bx = new Box3(), lo = new Vector3(), hi = new Vector3(), cp = new Vector3();
  const boxes: { ox: number; oy: number; oz: number; s: number; d: number; n: number }[] = [];
  const update = (cam: PerspectiveCamera, band: Band, pxRad: number) => {
    if (!field) { points.count = 0; return; }
    cam.updateMatrixWorld();
    fr.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    cp.copy(cam.position);
    const reach = Math.min(band.d3, DEPTH), st = field.start;
    // Tile k spans k L - L/2 to k L + L/2 on each axis.
    const span = (c: number) => [Math.floor((c - reach) / L + 0.5), Math.floor((c + reach) / L + 0.5)];
    const [x0, x1] = span(cp.x), [y0, y1] = span(cp.y), [z0, z1] = span(cp.z);
    boxes.length = 0;
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const ox = (x - 0.5) * L, oy = (y - 0.5) * L, oz = (z - 0.5) * L;
      for (let s = 0; s < S * S * S; s++) {
        const n = st[s + 1] - st[s];
        if (!n) continue;
        const sx = s % S, sy = Math.floor(s / S) % S, sz = Math.floor(s / (S * S));
        lo.set(ox + sx * sub, oy + sy * sub, oz + sz * sub); hi.set(lo.x + sub, lo.y + sub, lo.z + sub);
        bx.set(lo, hi);
        const d = bx.distanceToPoint(cp);
        if (d > reach || !fr.intersectsBox(bx)) continue;
        if (Math.hypot(lo.x + sub / 2, lo.y + sub / 2, lo.z + sub / 2) - 0.87 * sub > Rb) continue;
        boxes.push({ ox, oy, oz, s, d, n });
        if (boxes.length >= EW) break;
      }
    }
    // r0: as far as the cap allows every point to show.
    const share = (bb: { d: number }, r0: number) => Math.min(1, (r0 / Math.max(bb.d, 1e-3)) ** 2);
    const total = (r0: number) => boxes.reduce((n, bb) => n + Math.ceil(bb.n * share(bb, r0)), 0);
    let a0 = 1, a1 = reach;
    if (total(a1) <= cap) a0 = a1;
    else for (let n = 0; n < 22; n++) { const mid = Math.sqrt(a0 * a1); if (total(mid) <= cap) a0 = mid; else a1 = mid; }
    const r0 = a0;
    let inst = 0;
    entData.fill(1e30);
    boxes.forEach((bb, i) => {
      const k = bb.n * share(bb, r0);
      entData.set([inst, st[bb.s], k, 0], i * 4);
      offData.set([bb.ox, bb.oy, bb.oz, 0], i * 4);
      inst += Math.ceil(k);
    });
    tE.needsUpdate = tO.needsUpdate = true;
    points.count = inst;
    U.r0.value = r0;
    // Near strands pass close by the eye, large and soft.
    const d1 = Math.min(band.d1, reach * 0.05);
    U.d1.value = d1;
    U.reach.value = reach;
    U.px.value = pxRad;
    // The mean light per pixel stays near U.mean, whatever the zoom.
    // It counts the points along the middle ray, with the depth's own fades.
    const fog = U.fog.value as number;
    let path = 0;
    for (let n = 0, stp = reach / 64; n < 64; n++) {
      const rr = (n + 0.5) * stp;
      path += ss(d1 * 0.25, d1, rr) * ss(reach, reach * 0.6, rr) * Math.exp(-rr / (reach * fog)) * Math.min(rr, r0) ** 2 * stp;
    }
    // A point's light in px squared: the halo's and the mean core's.
    const kS = (U.halo.value as number) * 2.25 * Math.PI / 18 + (U.core.value as number) * lumMean * Math.PI * 0.49;
    U.g.value = (U.mean.value as number) / (field.n / (L * L * L) * pxRad * pxRad * Math.max(path, 1) * kS);
  };
  return { group, U, count, update };
}
