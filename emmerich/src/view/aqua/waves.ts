// The Aqua wave source: live GPU cascades or baked loops, bound to the sea uniforms.
// It also gives the CPU the surface height, so floating things ride the drawn waves.
//
// createWaveSource({ renderer, mode, layout, url, uniforms, tweak, timeOf, patScale, rippleAt, iters, readback, readHz, held, eyeOf })
//   renderer   a WebGPURenderer, or a promise of one; loads wait for it.
//   mode       'gpu' (default) or 'bake'; .mode switches it for the next load.
//   layout     the GPU cascade layout (spectrum.js gpuLayout), or a function that returns it.
//   url        the folder of the bake files, with a trailing slash.
//   uniforms   the sea uniforms (toNodes or seaDefaults); .uniforms sets them later.
//   tweak()    GPU spectrum tweaks over every sea state.
//   timeOf()   the wave clock in seconds, for heightAt.
//   patScale() stretches every tile alike; 1 by default.
//   rippleAt(x, z) returns [height, calm] from the impact field.
//   iters      fixed-point steps that find the rest point under x, z; 2 by default.
//   readback   false skips the GPU height readback; heightAt then reads flat water.
//              'auto' reads back only while a caller asks heightAt each frame.
//              Only c0 and c1 read back; heightAt never reads c2.
//   readHz     readbacks per second at most; 0 reads every frame.
//   held       true pins the sideways push at the walls, as the host sea's held option does.
//   eyeOf()    the camera position; c1 fades with distance, as in the vertex shader.
// Returns { tiles, tilesB, live, mode, uniforms, wavesMs, load(name, onBytes), clear(), drop(keep),
//   use(a, b), setSeas(a, b), morph, update(t), rebuild(a, b), retweak(a, b), heightAt(x, z, k), dispose() }.
// Names are bake names: groups, calm, choppy, rough, soup, sh4.
import * as THREE from 'three/webgpu';
import { PRESETS, modesAll, gpuLayout, seedPairs } from './spectrum.ts';
import { liveCascade } from './livewaves.ts';
import { flatLayer } from './sea.ts';
import type { CascadeLook, Fold, LiveCascade } from './livewaves.ts';
import type { SpectrumSide } from './gpuspectrum.ts';
import type { CascadeSpec, Modes, SpectrumTweak } from './spectrum.ts';
import type { SeaUniforms } from './sea.ts';
import type { Blend } from './seamorph.ts';

// One cascade's tile, as the shader and the CPU read it.
export interface Tile {
  name?: string;
  // Metres per side, texels per side, frames, loop seconds.
  size: number;
  M?: number;
  F: number;
  T: number;
  // Frames that the CPU keeps; a missing one is F.
  Fh?: number;
  readonly hmax: number;
  tex: THREE.Texture;
  // 0 for a flat stand-in.
  live: number;
  flat?: boolean;
  // Live tiles: heights, and dx, dz pairs.
  hData?: Float32Array;
  dData?: Float32Array;
  liveCasc?: LiveCascade;
}
// A tile that the GPU rebuilds.
type LiveTile = Tile & { M: number; hData: Float32Array; dData: Float32Array; liveCasc: LiveCascade };
// One side of a systems blend.
export interface SystemsSide extends SpectrumSide {
  chop: number;
  foamShare: number;
  foamLife: number;
}
type OnBytes = (got: number, total: number) => void;
type Three = [number, number, number];
// One cascade of a bake file's head.
interface BakedCascade { size: number; M: number; F: number; T: number; hmax: number; offset: number; bytes: number }
interface BakedHead { cascades: (BakedCascade | undefined)[] }
export interface WaveSourceOpts {
  renderer?: THREE.WebGPURenderer | Promise<THREE.WebGPURenderer> | null;
  mode?: 'gpu' | 'bake';
  layout?: CascadeSpec[] | (() => CascadeSpec[]);
  url?: string;
  uniforms?: SeaUniforms | null;
  tweak?: () => SpectrumTweak;
  timeOf?: () => number;
  patScale?: () => number;
  rippleAt?: ((x: number, z: number) => readonly number[]) | null;
  iters?: number;
  readback?: boolean | 'auto';
  readHz?: number;
  held?: boolean;
  eyeOf?: (() => THREE.Vector3 | null | undefined) | null;
}
export type WaveSource = ReturnType<typeof createWaveSource>;

// One array texture per cascade: a layer per frame, RGBA = dx, h, dz, foam.
export function arrayTex(data: Uint16Array, M: number, F: number) {
  const t = new THREE.DataArrayTexture(data, M, M, F);
  t.format = THREE.RGBAFormat;
  t.type = THREE.HalfFloatType;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
// A flat 1 x 1 tile with no weight.
// All flat tiles share one texture; flat true keeps it from dispose.
export const flatTile = (): Tile => ({ size: 100, F: 1, T: 1, hmax: 0, tex: flatLayer(), live: 0, flat: true });
// Frees a bake tile's texture; live and flat tiles keep theirs.
export const freeTile = (c: Tile) => { if (!c.liveCasc && !c.flat) c.tex?.dispose(); };

// Reads a file through a stream; onBytes(got, total) reports each chunk.
// total is 0 when the server sends no length.
export async function fetchBytes(url: string, onBytes?: OnBytes): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const total = Number(res.headers.get('Content-Length')) || 0;
  if (!res.body) return res.arrayBuffer();
  const reader = res.body.getReader();
  let buf = new Uint8Array(total || 1 << 24), got = 0;
  for (let r = await reader.read(); !r.done; r = await reader.read()) {
    // A compressed or unsized body grows the buffer.
    if (got + r.value.length > buf.length) {
      const big = new Uint8Array(Math.max(buf.length * 2, got + r.value.length));
      big.set(buf.subarray(0, got));
      buf = big;
    }
    buf.set(r.value, got);
    got += r.value.length;
    onBytes?.(got, total);
  }
  return got === buf.length ? buf.buffer : buf.slice(0, got).buffer;
}

// Half floats to floats, for the bake textures.
const H2F = new Float32Array(65536);
for (let h = 0; h < 65536; h++) {
  const e = (h >> 10) & 31, m = h & 1023, sg = h >> 15 ? -1 : 1;
  H2F[h] = e === 0 ? sg * m * 2 ** -24 : e === 31 ? 0 : sg * (1 + m / 1024) * 2 ** (e - 15);
}
// Bilinear, wrapped dx, h and dz of one layer at uv, into out.
// GPU tiles keep heights in hData and dx, dz pairs in dData; bakes keep half-float RGBA.
// Floating things call it every frame, so it allocates nothing.
function texS(c: Tile, u: number, v: number, layer: number, out: Three): Three {
  const M = c.M ?? 1, x = u * M - 0.5, y = v * M - 0.5;
  const i0 = Math.floor(x), j0 = Math.floor(y), fx = x - i0, fy = y - j0;
  const ia = ((i0 % M) + M) % M, ib = (ia + 1) % M, ja = ((j0 % M) + M) % M, jb = (ja + 1) % M;
  const ra = (layer * M + ja) * M, rb = (layer * M + jb) * M;
  const k0 = ra + ia, k1 = ra + ib, k2 = rb + ia, k3 = rb + ib;
  const w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy;
  const hd = c.hData, dd = c.dData;
  if (hd) {
    out[1] = hd[k0] * w0 + hd[k1] * w1 + hd[k2] * w2 + hd[k3] * w3;
    out[0] = dd ? dd[k0 * 2] * w0 + dd[k1 * 2] * w1 + dd[k2 * 2] * w2 + dd[k3 * 2] * w3 : 0;
    out[2] = dd ? dd[k0 * 2 + 1] * w0 + dd[k1 * 2 + 1] * w1 + dd[k2 * 2 + 1] * w2 + dd[k3 * 2 + 1] * w3 : 0;
  } else {
    // A baked tile holds its half floats on the CPU.
    const d = (c.tex.image as { data: Uint16Array }).data;
    for (let q = 0; q < 3; q++) out[q] = H2F[d[k0 * 4 + q]] * w0 + H2F[d[k1 * 4 + q]] * w1 + H2F[d[k2 * 4 + q]] * w2 + H2F[d[k3 * 4 + q]] * w3;
  }
  return out;
}
// One cascade at uv for its phase: frames blend in time.
// Live waves show one layer, but the CPU may keep Fh frames.
const A3: Three = [0, 0, 0], B3: Three = [0, 0, 0];
function tapS(c: Tile, u: number, v: number, phase: number, out: Three): Three {
  out[0] = out[1] = out[2] = 0;
  if (!c.live) return out;
  const F = c.Fh ?? c.F;
  if (F === 1) return texS(c, u, v, 0, out);
  const f = (((phase % 1) + 1) % 1) * F, a = Math.floor(f), w = f - a;
  texS(c, u, v, a % F, A3);
  texS(c, u, v, (a + 1) % F, B3);
  for (let k = 0; k < 3; k++) out[k] = A3[k] * (1 - w) + B3[k] * w;
  return out;
}
// The fold limiter: the finite-difference step in metres and the least J allowed.
const FOLD_E = 1, FOLD_J = 0.25;
// Tile coordinates of x, z turned by c, sn and scaled to size.
const rotU = (c: number, sn: number, x: number, z: number, size: number) => (c * x - sn * z) / size;
const rotV = (c: number, sn: number, x: number, z: number, size: number) => (sn * x + c * z) / size;

export function createWaveSource({ renderer = null, mode = 'gpu', layout = gpuLayout(256), url = '', uniforms = null, tweak = () => ({}),
  timeOf = () => 0, patScale = () => 1, rippleAt = null, iters = 2, readback = true, readHz = 0, held = false, eyeOf = null }: WaveSourceOpts = {}) {
  let U = uniforms;
  let rend: THREE.WebGPURenderer | null = null;
  const ready = Promise.resolve(renderer).then((r) => { rend = r; return r; });
  // The live waves need a renderer; bakes and tests do without.
  async function rendererOf() {
    const r = await ready;
    if (!r) throw new Error('the live waves need a renderer');
    return r;
  }
  const layoutNow = () => (typeof layout === 'function' ? layout() : layout);
  let tiles = [0, 1, 2].map(flatTile), tilesB: Tile[] | null = null, morph = 0, kind = mode;
  // ---- GPU: one set of three live tiles; a sea state change only swaps their spectra.
  let gpuTiles: LiveTile[] | null = null;
  const gpuModes = new Map<string, Modes[]>();
  const wavesMs: Record<string, number> = {};
  const presetOf = (name: string) => (PRESETS[name] ? name : 'groups');
  const modesOf = (p: string): Modes[] => {
    let mds = gpuModes.get(p);
    if (!mds) gpuModes.set(p, mds = modesAll(p, layoutNow(), tweak()));
    return mds;
  };
  const tileOf = (md: Modes, L: LiveCascade): LiveTile => ({ name: md.name, size: md.size, M: md.M, T: md.T, F: 1, Fh: 1, get hmax() { return this.liveCasc.hmax; }, hData: L.hData, dData: L.dData, tex: L.tex, live: 1, liveCasc: L });
  // ---- systems path (hvc-pndt): each tile's spectrum comes from wave systems on the GPU.
  // The first setSystems call switches over; the Toy never calls it.
  let sysOn = false, lastSys: [SystemsSide, SystemsSide | null, number] | null = null, baseMds: Modes[] | null = null, sysSig = '', changedAt = 0, calAt = -Infinity, calBusy = false;
  // Per tile: the calibrated fold threshold and peak, and the eased threshold in use.
  const cal: (Fold | null)[] = [null, null, null], thrNow = [-10, -10, -10];
  // The next tile to calibrate; 3 means none.
  // The chop and foam share of this calibration round.
  let calK = 3, calMix: [number, number] = [0, 0];
  // Every compute kernel of the live tiles, the spectrum pass included.
  const kernelsOf = (list: LiveTile[]) => list.flatMap((c) => (c.liveCasc.spectrum ? [c.liveCasc.spectrum.kernel, ...c.liveCasc.kernels] : c.liveCasc.kernels));
  function newCascade(md: Modes, seeds: Float32Array | null = null) {
    const L = liveCascade(md, { seeds });
    L.readback = readback === true;
    return L;
  }
  function fitTile(c: LiveTile, md: Modes, seeds: Float32Array | null = null) {
    // The old cascade frees its kernels, buffers and texture.
    c.liveCasc.dispose(rend);
    const L = newCascade(md, seeds);
    Object.assign(c, { M: md.M, liveCasc: L, hData: L.hData, dData: L.dData, tex: L.tex });
  }
  async function gpuSea(name: string): Promise<Tile[]> {
    const r = await rendererOf(), t0 = performance.now(), mds = modesOf(presetOf(name));
    if (!gpuTiles) {
      // F = 1: the shader reads the one live layer; the CPU reads the latest heights.
      gpuTiles = mds.map((md) => tileOf(md, newCascade(md)));
      baseMds = mds;
      gpuTiles.forEach((c, k) => c.liveCasc.setSeas(mds[k]));
      // Async pipelines compile on Dawn workers; the GPU main thread keeps presenting.
      await r.compileComputeAsync(kernelsOf(gpuTiles));
    }
    for (let k = 0; k < 3; k++) if (mds[k].thr === undefined) await gpuTiles[k].liveCasc.calibrate(r, mds[k]);
    wavesMs[name] = Math.round(performance.now() - t0);
    return gpuTiles;
  }
  // ---- bakes: up to three cascades per file; a missing one is a flat tile.
  async function loadBake(name: string, onBytes?: OnBytes): Promise<Tile[]> {
    if (kind === 'gpu') return gpuSea(name);
    const [head, bin] = await Promise.all([fetch(`${url}${name}.json`).then((r) => r.json() as Promise<BakedHead>), fetchBytes(`${url}${name}.bin`, onBytes)]);
    return [0, 1, 2].map((k) => {
      const c = head.cascades[k];
      if (!c) return flatTile();
      return { ...c, tex: arrayTex(new Uint16Array(bin, c.offset, c.bytes / 2), c.M, c.F), live: 1 };
    });
  }
  // Seas load once and stay cached while in use; a pick of a cached sea is instant.
  const cache = new Map<string, Promise<Tile[]>>();
  // Binds two seas to the sea uniforms; b is null without a blend.
  function use(a: Tile[], b: Tile[] | null = null) {
    tiles = a; tilesB = b;
    if (!U) return;
    const B = tilesB ?? tiles;
    [U.uT0.value, U.uT1.value, U.uT2.value] = tiles.map((c) => c.tex);
    U.uSize.value.fromArray(tiles.map((c) => c.size)); U.uF.value.fromArray(tiles.map((c) => c.F));
    [U.uTB0.value, U.uTB1.value, U.uTB2.value] = B.map((c) => c.tex);
    U.uSizeB.value.fromArray(B.map((c) => c.size)); U.uFB.value.fromArray(B.map((c) => c.F));
  }
  // A sea name, or a blend { name: weight }, as one set of modes.
  // h0 is linear in the amplitudes, so a mixed spectrum is the blend on screen.
  function modesMix(a: string | Blend): Modes[] {
    if (typeof a === 'string') return modesOf(presetOf(a));
    const parts = Object.entries(a).map(([n, w]): [Modes[], number] => [modesOf(presetOf(n)), w]);
    if (parts.length === 1) return parts[0][0];
    return [0, 1, 2].map((k) => {
      const first = parts[0][0][k], spec = new Float32Array(first.spec.length);
      const m = { chop: 0, thr: 0, foamLife: 0, hmax: 0 };
      for (const [mds, w] of parts) {
        const md = mds[k];
        for (let i = 0; i < spec.length; i++) spec[i] += md.spec[i] * w;
        m.chop += md.chop * w; m.thr += (md.thr ?? -10) * w; m.foamLife += md.foamLife * w; m.hmax += (md.hmax ?? 0) * w;
      }
      return { ...first, ...m, spec };
    });
  }
  // The foam and peak numbers of one side for tile k.
  const lookOf = (S: SystemsSide, k: number): CascadeLook => ({ chop: S.chop, foamLife: S.foamLife, thr: thrNow[k], hmax: cal[k]?.hmax ?? 0 });
  // GPU: wave systems for a start side A and a target side B; m mixes them by energy.
  // A and B: { systems, damp, cut, chop, foamShare, foamLife }.
  function setSystems(A: SystemsSide, B: SystemsSide | null = null, m = 0): boolean {
    if (!gpuTiles) return false;
    if (!sysOn && baseMds) {
      sysOn = true;
      const seeds = seedPairs(layoutNow()), mds = baseMds;
      gpuTiles.forEach((c, k) => fitTile(c, mds[k], seeds[k]));
      use(gpuTiles, null);
    }
    lastSys = [A, B, m];
    const sig = JSON.stringify(lastSys);
    if (sig !== sysSig) { sysSig = sig; changedAt = performance.now(); }
    const Bs = B ?? A;
    gpuTiles.forEach((c, k) => { c.liveCasc.spectrum?.set(A, Bs, m); c.liveCasc.setSeas(lookOf(A, k), lookOf(Bs, k)); });
    return true;
  }
  // Starts a round that re-measures the fold threshold of every tile.
  function calibrateAll(now: number) {
    if (!lastSys) return;
    calAt = now; calK = 0;
    const [A, B, m] = lastSys, Bs = B ?? A;
    calMix = [A.chop + (Bs.chop - A.chop) * m, A.foamShare + (Bs.foamShare - A.foamShare) * m];
  }
  // Calibrates the next tile from this frame's fields; one readback per tile.
  // The next tile waits for a later frame; no frame carries two.
  function calibrateNext() {
    if (!gpuTiles || !rend) return;
    const k = calK++;
    calBusy = true;
    gpuTiles[k].liveCasc.calibrateNow(rend, ...calMix).then((c) => { cal[k] = c; }, () => {}).finally(() => { calBusy = false; });
  }
  // GPU: points the live tiles at a start and a target sea; morph blends them.
  // The start may be a blend of seas, so a change mid-morph keeps the sea on screen.
  function setSeas(a: string | Blend, b: string | null = null) {
    const A = modesMix(a), B = b ? modesOf(presetOf(b)) : A;
    gpuTiles?.forEach((c, k) => c.liveCasc.setSeas(A[k], B[k]));
  }

  // ---- CPU surface: mirrors the vertex shader in sea.js, from the same uniforms.
  // The vertex moves by c0 and c1 only; c2 shades the pixels.
  const S0: Three = [0, 0, 0], S1: Three = [0, 0, 0];
  // 'auto' readback: heightAt marks a request; update() reads back while requests come.
  let asked = false;
  // The time of the last readback start, in ms.
  let readAt = -Infinity;
  function setsAt(U: SeaUniforms, x: number, z: number, t: number) {
    const e = 0.5 + 0.25 * Math.sin(x * 0.0041 + z * 0.0017 - t * 0.05) + 0.25 * Math.sin(-x * 0.0013 + z * 0.0037 + 1.7 - t * 0.031);
    return 1 + (0.25 + 1.2 * e - 1) * U.uSets.value;
  }
  // Adds w times one sea's dx, h and dz at x, z into out.
  // f1 is the far fade on c1, as the vertex shader applies it.
  function cascS(U: SeaUniforms, cs: Tile[], t: number, x: number, z: number, w: number, f1: number, out: Three) {
    const A = U.uAmp.value, k = patScale();
    const z0 = cs[0].size * k, z1 = cs[1].size * k;
    const s0 = tapS(cs[0], x / z0, z / z0, (t / cs[0].T) % 1, S0), g = A.x * setsAt(U, x, z, t);
    const s1 = tapS(cs[1], rotU(0.8253, 0.5646, x, z, z1), rotV(0.8253, 0.5646, x, z, z1), (t / cs[1].T) % 1, S1), b = A.y * f1;
    out[0] += (s0[0] * g + s1[0] * b) * w;
    out[1] += (s0[1] * g + s1[1] * b) * w;
    out[2] += (s0[2] * g + s1[2] * b) * w;
  }
  // c1 fades out between 1800 and 3000 m from the eye, as in the vertex shader.
  function farFade(x: number, z: number) {
    const e = eyeOf?.();
    if (!e) return 1;
    const d = Math.hypot(x - e.x, e.y, z - e.z);
    const q = Math.min(1, Math.max(0, (3000 - d) / 1200));
    return q * q * (3 - 2 * q);
  }
  // Ripple height and calm before the impacts exist.
  const NO_RIPPLE = [0, 0], S: Three = [0, 0, 0];
  // The surface at rest point x, z: S holds the drawn dx, h and dz after calm.
  // k scales the waves, as the host's waveK does in the shader.
  // Returns the ripple height.
  function surfaceAt(U: SeaUniforms, x: number, z: number, k: number) {
    const t = timeOf(), W = U.uW.value;
    S[0] = S[1] = S[2] = 0;
    const f1 = farFade(x, z);
    cascS(U, tiles, t, x, z, W.x, f1, S);
    if (tilesB && W.y > 0.001) cascS(U, tilesB, t, x, z, W.y, f1, S);
    const r = rippleAt?.(x, z) ?? NO_RIPPLE;
    const c = (1 - 0.85 * Math.min(1, Math.max(0, r[1]))) * k;
    S[0] *= c; S[1] *= c; S[2] *= c;
    return r[0];
  }
  // shape(): crest lift, then the tanh softening; pinch scales the sideways push.
  function shapeY(U: SeaUniforms, h: number) {
    const el = U.uElev.value, sharp = U.uSharp.value;
    let y = h * el;
    const k = U.uSoft.value * el, ref = Math.max(U.uRef.value * el * 0.5, 0.1);
    const hn = Math.min(1.5, Math.max(-1.5, y / ref));
    y += sharp * ref * (hn > 0 ? 0.35 * hn * hn : 0.12 * hn * hn);
    return k > 0 ? Math.tanh(y / k) * k : y;
  }
  function pinchOf(U: SeaUniforms, h: number) {
    const el = U.uElev.value, ref = Math.max(U.uRef.value * el * 0.5, 0.1);
    const hn = Math.min(1.5, Math.max(-1.5, (h * el) / ref));
    const e = Math.min(1, Math.max(0, (hn + 0.2) / 1.2));
    return Math.max(1 + U.uSharp.value * 1.1 * e * e * (3 - 2 * e), 0.2);
  }
  // The slice holds the sideways push off its walls, as edgeFade() does.
  function edgeOf(U: SeaUniforms, x: number, z: number) {
    if (!held && !(U.uSlice.value > 0.5)) return 1;
    const e = Math.min(1, Math.max(0, (U.uHalf.value - Math.max(Math.abs(x), Math.abs(z))) / 40));
    return e * e * (3 - 2 * e);
  }
  // The drawn wave height at world x, z; k scales the waves there, 1 by default.
  // A vertex at rest point p lands at p plus its push, so p solves p + D(p) = x, z.
  // A few fixed-point steps find p; the height is the one drawn there.
  // Before the sea uniforms exist the water is flat.
  function heightAt(x: number, z: number, k = 1): number {
    if (!U) return 0;
    asked = true;
    // The fold limit at the first guess holds for the whole solve.
    const fold = foldOf(U, x, z, k);
    let px = x, pz = z;
    for (let i = 0; i < iters; i++) {
      const d = pushAt(U, px, pz, k);
      px = x - d[0] * fold;
      pz = z - d[1] * fold;
    }
    const rh = surfaceAt(U, px, pz, k);
    return shapeY(U, S[1]) + rh;
  }
  // The sideways push at rest point x, z: choppiness and crest lean, as the vertex shader adds them.
  function pushAt(U: SeaUniforms, x: number, z: number, k: number) {
    surfaceAt(U, x, z, k);
    const e = edgeOf(U, x, z), m = U.uLambda.value * pinchOf(U, S[1]) * e;
    const lean = (U.uLean?.value ?? 0) * S[1] * U.uElev.value * e, ld = U.uLeanDir?.value;
    return [S[0] * m + (ld ? lean * ld.x : 0), S[2] * m + (ld ? lean * ld.y : 0)];
  }
  // How much of the push stays: where it would fold the surface, it holds back until J is 0.25.
  function foldOf(U: SeaUniforms, x: number, z: number, k: number) {
    const a = pushAt(U, x, z, k), b = pushAt(U, x + FOLD_E, z, k), c = pushAt(U, x, z + FOLD_E, k);
    const J = (1 + (b[0] - a[0]) / FOLD_E) * (1 + (c[1] - a[1]) / FOLD_E) - ((c[0] - a[0]) / FOLD_E) * ((b[1] - a[1]) / FOLD_E);
    return Math.min(1, Math.max(0, (1 - FOLD_J) / Math.max(1 - J, 1e-3)));
  }

  // Rebuilds one live cascade; only c0 and c1 read back.
  function step(r: THREE.WebGPURenderer, c: Tile, k: number, back: boolean, due: boolean, t: number) {
    if (!c?.liveCasc) return;
    c.liveCasc.readback = back && k < 2;
    c.liveCasc.morph = morph;
    c.liveCasc.update(r, ((t % c.T) + c.T) % c.T, due);
  }

  return {
    // The sea uniforms; a host that builds them later sets them here.
    get uniforms(): SeaUniforms | null { return U; },
    set uniforms(u: SeaUniforms | null) { U = u; },
    get tiles() { return tiles; },
    // True once the live GPU tiles exist.
    get live() { return !!gpuTiles; },
    get tilesB() { return tilesB; },
    wavesMs,
    get mode(): 'gpu' | 'bake' { return kind; },
    // A switch applies to the next load; clear() drops the old ones.
    set mode(m: 'gpu' | 'bake') { kind = m === 'bake' ? 'bake' : 'gpu'; },
    // The tiles for one sea, cached; onBytes reports a bake's first download.
    load(name: string, onBytes?: OnBytes): Promise<Tile[]> {
      let p = cache.get(name);
      if (!p) cache.set(name, p = loadBake(name, onBytes));
      return p;
    },
    // Empties the cache; returns the old loads, so the caller can free bake textures.
    clear() { const old = [...cache.values()]; cache.clear(); return old; },
    // Frees every cached bake not named in keep; GPU tiles stay, all seas share them.
    async drop(keep: Set<string>) {
      if (kind === 'gpu') return;
      for (const [name, p] of cache) if (!keep.has(name)) { cache.delete(name); (await p).forEach(freeTile); }
    },
    use,
    setSeas,
    setSystems,
    // True once setSystems has switched the tiles to the systems path.
    get systems() { return sysOn; },
    // Compiles the live kernels off the GPU main thread.
    // Call it before the first update after a refit.
    async compile() {
      const r = await rendererOf();
      if (gpuTiles) await r.compileComputeAsync(kernelsOf(gpuTiles));
    },
    // 0 is the start sea, 1 the target sea.
    get morph(): number { return morph; },
    set morph(m: number) { morph = m; },
    // Rebuilds each live cascade's layer for wave time t.
    // Each live cascade updates once, even when both sets hold it.
    update(t: number) {
      if (!rend) return;
      const back = readback === 'auto' ? asked : readback;
      asked = false;
      const now = performance.now(), due = !readHz || now - readAt >= 1000 / readHz;
      if (back && due) readAt = now;
      for (let k = 0; k < 3; k++) {
        const c = tiles[k], b = tilesB?.[k];
        step(rend, c, k, back, due, t);
        if (b && b !== c) step(rend, b, k, back, due, t);
      }
      if (!sysOn || !lastSys) return;
      // Foam re-calibrates every 2 s while the systems change.
      if (!calBusy && calK > 2 && changedAt > calAt && now - calAt >= 2000) calibrateAll(now);
      if (!calBusy && calK < 3) calibrateNext();
      // The threshold eases, so the foam never pops.
      const [A, B] = lastSys;
      gpuTiles?.forEach((c, k) => {
        const now = cal[k];
        if (now?.thr === undefined || Math.abs(now.thr - thrNow[k]) < 1e-4) return;
        thrNow[k] = thrNow[k] < -5 ? now.thr : thrNow[k] + (now.thr - thrNow[k]) * 0.1;
        c.liveCasc.setSeas(lookOf(A, k), lookOf(B ?? A, k));
      });
    },
    // GPU: new spectra after a tweak or grid change; returns true when the tiles changed.
    // New tiles bind at once, so no frame samples a freed texture.
    async rebuild(a: string, b: string | null = null): Promise<boolean> {
      if (!gpuTiles) return false;
      const r = await rendererOf();
      gpuModes.clear();
      const A = modesOf(presetOf(a)), B = b ? modesOf(presetOf(b)) : A;
      const refit = gpuTiles[0].M !== A[0].M;
      if (sysOn) {
        // Systems mode keeps its spectra; a grid change refits with new seeds.
        baseMds = A;
        if (refit) { const seeds = seedPairs(layoutNow()); gpuTiles.forEach((c, k) => fitTile(c, A[k], seeds[k])); use(gpuTiles, null); }
        if (lastSys) { sysSig = ''; setSystems(...lastSys); }
        return refit;
      }
      if (refit) { gpuTiles.forEach((c, k) => fitTile(c, A[k])); use(gpuTiles, null); }
      for (const m of new Set([...A, ...B])) await gpuTiles[A.indexOf(m) >= 0 ? A.indexOf(m) : B.indexOf(m)].liveCasc.calibrate(r, m);
      setSeas(a, b);
      return refit;
    },
    // GPU: a new tweak with no jump.
    // The start keeps blend a under the old tweak.
    // The target is sea b under the new tweak.
    // The caller then runs the morph from 0 to 1.
    async retweak(a: string | Blend, b: string) {
      if (!gpuTiles) return;
      const r = await rendererOf();
      const A = modesMix(a);
      gpuModes.clear();
      const B = modesOf(presetOf(b));
      for (let k = 0; k < 3; k++) if (B[k].thr === undefined) await gpuTiles[k].liveCasc.calibrate(r, B[k]);
      gpuTiles.forEach((c, k) => c.liveCasc.setSeas(A[k], B[k]));
    },
    heightAt,
    // Frees every bake texture and the live tiles.
    // The source is unusable after.
    async dispose() {
      const loads = [...cache.values()];
      cache.clear();
      gpuTiles?.forEach((c) => c.liveCasc.dispose(rend));
      gpuTiles = null;
      tiles = [0, 1, 2].map(flatTile); tilesB = null;
      for (const p of loads) {
        const list = await p.catch((): Tile[] => []);
        list.forEach(freeTile);
      }
    },
  };
}
