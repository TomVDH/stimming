// GPU waves (hvc-ba5x): one FFT cascade built every frame in TSL compute.
// Output: a storage array texture (one layer) in the bake layout, RGBA = dx, h, dz, foam.
// Steps: evolve the spectrum to time t, inverse FFT rows then columns, pack.
// Two spectra A and B share one grid and one seed, so a sea state change is a true morph:
// the GPU mixes their amplitudes by uMorph, and every wave keeps its phase.
import * as THREE from 'three/webgpu';
import { freeBuffer } from '../internals.ts';
import { createGpuSpectrum } from './gpuspectrum.ts';
import { Fn, instancedArray, instanceIndex, uniform, uint, int, float, vec2, vec4, uvec2, cos, sin, clamp, max, mix, storageTexture } from 'three/tsl';
import type { Modes } from './spectrum.ts';
import type { Buf } from '../tsl.ts';

// Returns the k-th smallest value of a, as a full sort places it.
// It reorders a in place.
// A full sort of 262,144 floats costs about 30 ms; quickselect costs 3.
export function kth(a: Float32Array, k: number): number | undefined {
  let lo = 0, hi = a.length - 1;
  if (!(k >= lo && k <= hi)) return undefined;
  while (lo < hi) {
    // The pivot is an element, so both scans stop in range.
    const x0 = a[lo], x1 = a[(lo + hi) >> 1], x2 = a[hi];
    const x = x0 < x1 ? (x1 < x2 ? x1 : x0 < x2 ? x2 : x0) : (x0 < x2 ? x0 : x1 < x2 ? x2 : x1);
    let i = lo, j = hi;
    do {
      while (a[i] < x) i++;
      while (x < a[j]) j--;
      if (i <= j) { const t = a[i]; a[i] = a[j]; a[j] = t; i++; j--; }
    } while (i <= j);
    if (j < k) lo = i;
    if (k < i) hi = j;
  }
  return a[k];
}

// The foam and peak numbers of one sea; spec is its starting waves.
export interface CascadeLook {
  spec?: Float32Array;
  chop: number;
  foamLife: number;
  thr?: number;
  hmax?: number;
}
export interface Fold { thr: number | undefined; hmax: number }
export type LiveCascade = ReturnType<typeof liveCascade>;

// seeds: the seed pairs of this cascade; the GPU then builds its spectrum (hvc-pndt).
export function liveCascade(md: Modes, { seeds = null }: { seeds?: Float32Array | null } = {}) {
  const { M } = md, N = M * M, H = M / 2;
  const uT = uniform(0), uKeep = uniform(1), uMorph = uniform(0);
  const uChopA = uniform(md.chop), uChopB = uniform(md.chop), uThrA = uniform(-10), uThrB = uniform(-10);
  const specA = instancedArray(md.spec.slice(), 'vec4'), specB = instancedArray(md.spec.slice(), 'vec4'), kw = instancedArray(md.kw, 'vec4');
  // With seeds, the spectrum pass mixes the seas; specA and specB rest.
  const spectrum = seeds ? createGpuSpectrum(md, seeds, kw) : null;
  // Three complex fields per texel, packed two real fields each: (h, dx), (dz, dxx), (dzz, dxz).
  const P = instancedArray(3 * N, 'vec2'), Q = instancedArray(3 * N, 'vec2');
  const foam = instancedArray(N, 'float');
  // This frame's heights and sideways push, read back for the CPU float physics.
  const hNow = instancedArray(N, 'float'), dNow = instancedArray(N, 'vec2');
  const tex = new THREE.StorageArrayTexture(M, M, 1);
  tex.type = THREE.HalfFloatType;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = false;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;

  // h(k, t) = h0(k) e^{iwt} + conj(h0(-k)) e^{-iwt}, then the slope and stretch fields.
  // h0 is linear in the amplitudes, so mixing two spectra mixes their seas exactly.
  const evolve = Fn(() => {
    const i = instanceIndex, s = spectrum ? spectrum.spec.element(i) : mix(specA.element(i), specB.element(i), uMorph), q = kw.element(i);
    const ph = q.z.mul(uT), c = cos(ph), sn = sin(ph);
    const hr = s.x.mul(c).sub(s.y.mul(sn)).add(s.z.mul(c)).sub(s.w.mul(sn));
    const hi = s.x.mul(sn).add(s.y.mul(c)).sub(s.z.mul(sn).add(s.w.mul(c)));
    const ux = q.x.mul(q.w), uz = q.y.mul(q.w);
    const xx = q.x.mul(ux), zz = q.y.mul(uz), xz = q.x.mul(uz);
    // Pack a + i b: the inverse transform returns a in x and b in y.
    // i b for b = (br, bi) is (-bi, br).
    P.element(i).assign(vec2(hr.sub(ux.mul(hr).negate()), hi.add(ux.mul(hi))));
    P.element(i.add(uint(N))).assign(vec2(uz.mul(hi).sub(xx.mul(hi)), uz.mul(hr).negate().add(xx.mul(hr))));
    P.element(i.add(uint(2 * N))).assign(vec2(zz.mul(hr).sub(xz.mul(hi)), zz.mul(hi).add(xz.mul(hr))));
  })().compute(N, [64]);

  // One radix-2 Stockham pass: natural order in and out, no bit reversal.
  // Ns is the half span; rows when across is true, columns otherwise.
  const pass = (Ns: number, across: boolean, src: Buf<'vec2'>, dst: Buf<'vec2'>) => Fn(() => {
    const t = instanceIndex, per = uint(M * H);
    const base = t.div(per).mul(uint(N)), rem = t.mod(per);
    const line = rem.div(uint(H)), j = rem.mod(uint(H));
    const k = j.mod(uint(Ns)), out = j.sub(k).mul(uint(2)).add(k);
    const at = (a: THREE.Node<'uint'>) => (across ? base.add(line.mul(uint(M))).add(a) : base.add(a.mul(uint(M))).add(line));
    const a = src.element(at(j)), b = src.element(at(j.add(uint(H))));
    // Inverse transform: the twiddle turns counter-clockwise.
    const ang = float(k).mul(Math.PI / Ns), c = cos(ang), s = sin(ang);
    const bt = vec2(b.x.mul(c).sub(b.y.mul(s)), b.x.mul(s).add(b.y.mul(c)));
    dst.element(at(out)).assign(a.add(bt));
    dst.element(at(out.add(uint(Ns)))).assign(a.sub(bt));
  })().compute(3 * M * H, [64]);
  const passes = [];
  let src = P, dst = Q;
  for (const across of [true, false]) for (let Ns = 1; Ns < M; Ns *= 2) { passes.push(pass(Ns, across, src, dst)); [src, dst] = [dst, src]; }
  // An even pass count leaves the result in P.

  // Unpack, grow foam where the surface folds, and write the texture.
  const pack = Fn(() => {
    const i = instanceIndex, f0 = P.element(i), f1 = P.element(i.add(uint(N))), f2 = P.element(i.add(uint(2 * N)));
    const ch = mix(uChopA, uChopB, uMorph), thr = mix(uThrA, uThrB, uMorph);
    const jac = float(1).add(ch.mul(f1.y)).mul(float(1).add(ch.mul(f2.x))).sub(ch.mul(f2.y).mul(ch.mul(f2.y)));
    const fresh = clamp(thr.sub(jac).div(0.03), 0, 1);
    const fo = foam.element(i);
    fo.assign(max(fo.mul(uKeep), fresh));
    const st = storageTexture(tex, uvec2(i.mod(uint(M)), i.div(uint(M))), vec4(f0.y, f0.x, f1.x, fo));
    st.depthNode = int(0);
    st.toStack();
    hNow.element(i).assign(f0.x);
    dNow.element(i).assign(vec2(f0.y, f1.x));
  })().compute(N, [64]);
  const kernels = [evolve, ...passes, pack];

  // Spectrum upload: B is the target of a morph; A is where it starts.
  const put = (buf: Buf<'vec4'>, arr: Float32Array) => { buf.value.array.set(arr); buf.value.needsUpdate = true; };
  let lastT: number | null = null, life = [md.foamLife, md.foamLife], hm = [0, 0], reading = false;
  // hData holds h per texel; dData holds dx, dz pairs.
  const hData = new Float32Array(N), dData = new Float32Array(2 * N);
  // Two map-read buffers serve every readback; three r186 makes new ones without them.
  let rbH: THREE.ReadbackBuffer | null = null, rbD: THREE.ReadbackBuffer | null = null;
  // Copies one finished readback into the CPU arrays.
  function took() {
    if (!rbH?.buffer || !rbD?.buffer) return;
    const a = new Float32Array(rbH.buffer);
    hData.set(a);
    dData.set(new Float32Array(rbD.buffer));
    let m = 0;
    for (let i = 0; i < N; i += 7) m = Math.max(m, Math.abs(a[i]));
    self.hmax = self.hmax ? self.hmax * 0.97 + m * 0.03 : m;
  }
  // WebGL sets buffer without _mapped; release clears both.
  const held = (b: THREE.ReadbackBuffer) => (b as unknown as { _mapped?: boolean })._mapped || b.buffer;
  const free = () => { for (const b of [rbH, rbD]) if (b && held(b)) b.release(); reading = false; };
  // Calibration reads P through one map-read buffer and one scratch array.
  let rbP: THREE.ReadbackBuffer | null = null, pBusy = false, J: Float32Array | null = null;
  // Reads P back and returns fn of its floats.
  // A second read in flight takes a one-off buffer.
  // The copy queues before the first await.
  // So a caller may restore its state right after the call.
  async function withP<T>(renderer: THREE.WebGPURenderer, fn: (a: Float32Array) => T): Promise<T> {
    if (pBusy) return fn(new Float32Array(await renderer.getArrayBufferAsync(P.value)));
    pBusy = true;
    rbP ??= new THREE.ReadbackBuffer(P.value.array.byteLength);
    const rb = rbP;
    try {
      await renderer.getArrayBufferAsync(P.value, rb);
      // The read above filled the buffer.
      return fn(new Float32Array(rb.buffer as ArrayBuffer));
    } finally {
      if (held(rb)) rb.release();
      pBusy = false;
    }
  }
  // Returns the peak height and the fold threshold for a foam share.
  function fold(a: Float32Array, chop: number, share: number): Fold {
    let hx = 0;
    for (let i = 0; i < N; i += 7) hx = Math.max(hx, Math.abs(a[i * 2]));
    J ??= new Float32Array(N);
    for (let i = 0; i < N; i++) J[i] = (1 + chop * a[(N + i) * 2 + 1]) * (1 + chop * a[(2 * N + i) * 2]) - (chop * a[(2 * N + i) * 2 + 1]) ** 2;
    return { thr: kth(J, Math.floor(N * share)), hmax: hx };
  }
  const self = {
    tex, P, M, size: md.size, T: md.T, kernels, hData, dData, hmax: 0, spectrum,
    // False stops the CPU readback; hmax then eases to the calibrated seas.
    readback: true,
    // Rebuilds the tile for time t; foam fades by the real time step.
    // due false skips this frame's readback; hmax keeps its source.
    update(renderer: THREE.WebGPURenderer, t: number, due = true) {
      const L = life[0] + (life[1] - life[0]) * uMorph.value;
      uKeep.value = lastT === null ? 1 : Math.exp(-Math.max(0, t - lastT) / L);
      lastT = t;
      uT.value = t;
      // The spectrum pass runs only after a change.
      if (spectrum?.dirty) { renderer.compute(spectrum.kernel); spectrum.dirty = false; }
      renderer.compute(kernels);
      if (!self.readback) {
        // A readback toggle eases uRef, so the crest shape never steps.
        const cal = hm[0] + (hm[1] - hm[0]) * uMorph.value;
        self.hmax = self.hmax ? self.hmax + (cal - self.hmax) * 0.03 : cal;
        return;
      }
      // One readback at a time; the CPU heights trail the GPU by a frame or two.
      if (!due || reading) return;
      reading = true;
      rbH ??= new THREE.ReadbackBuffer(N * 4);
      rbD ??= new THREE.ReadbackBuffer(N * 8);
      Promise.all([renderer.getArrayBufferAsync(hNow.value, rbH), renderer.getArrayBufferAsync(dNow.value, rbD)])
        .then(took).catch(() => {}).finally(free);
    },
    // A and B spectra with their chop, foam threshold and foam life.
    setSeas(a: CascadeLook, b: CascadeLook = a) {
      // Without spec, only the foam and peak numbers change.
      if (a.spec) put(specA, a.spec);
      if (b.spec) put(specB, b.spec);
      uChopA.value = a.chop; uChopB.value = b.chop;
      uThrA.value = a.thr ?? -10; uThrB.value = b.thr ?? -10;
      life = [a.foamLife, b.foamLife];
      hm = [a.hmax ?? 0, b.hmax ?? 0];
    },
    // three r186 frees storage buffers only through a private store.
    dispose(renderer: THREE.WebGPURenderer | null) {
      for (const k of kernels) k.dispose();
      spectrum?.dispose(renderer);
      tex.dispose();
      for (const b of [specA, specB, kw, P, Q, foam, hNow, dNow]) if (renderer) freeBuffer(renderer, b.value);
      rbH?.dispose(); rbD?.dispose(); rbP?.dispose();
      rbH = rbD = rbP = null;
    },
    get morph() { return uMorph.value; },
    set morph(m) { uMorph.value = Math.min(1, Math.max(0, m)); },
    // The fold threshold and peak of the sea now, for the spectrum pass.
    // It reads the fields of the last update.
    // Call it right after update.
    calibrateNow(renderer: THREE.WebGPURenderer, chop: number, foamShare: number) {
      return withP(renderer, (a) => fold(a, chop, foamShare));
    },
    // The fold threshold that foams a sea's share of texels: one run at t = 0 and one readback.
    async calibrate(renderer: THREE.WebGPURenderer, m: Modes) {
      const keepA = Float32Array.from(specA.value.array), keepM = uMorph.value;
      put(specA, m.spec); uMorph.value = 0; uT.value = 0;
      renderer.compute(kernels);
      // The copy queues now.
      // So the live spectrum returns before the next frame.
      const back = withP(renderer, (a) => fold(a, m.chop, m.foamShare));
      put(specA, keepA); uMorph.value = keepM;
      // The peak height is at t = 0, on the readback's sample grid.
      Object.assign(m, await back);
      return m.thr;
    },
  };
  return self;
}
