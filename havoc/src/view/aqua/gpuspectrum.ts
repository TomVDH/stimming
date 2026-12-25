// The GPU spectrum pass (hvc-pndt): starting waves of one cascade from wave systems.
// Up to four systems per side; a blend mixes sides A and B by energy.
// It writes the spec buffer that liveCascade's evolve reads.
import * as THREE from 'three/webgpu';
import { Fn, instancedArray, instanceIndex, uniform, uniformArray, float, vec2, vec4, exp, pow, sqrt, max, mix, select, length } from 'three/tsl';
import { systemParams } from './spectrum.ts';
import { freeBuffer } from '../internals.ts';
import type { CascadeSpec, WaveSystem } from './spectrum.ts';
import type { Buf, F } from '../tsl.ts';

const G = 9.81, MAX = 4;
// An empty slot adds nothing and keeps every power base at 1 or more.
const EMPTY = [new THREE.Vector4(0, 1, 1, 0), new THREE.Vector4(1, 0, 1, 0)];

// One side of a blend: its wave systems, back-wave damping and shortest wave.
export interface SpectrumSide {
  systems: WaveSystem[];
  damp?: number;
  cut?: number;
}

export function createGpuSpectrum({ M, size }: Pick<CascadeSpec, 'M' | 'size'>, seeds: Float32Array, kw: Buf<'vec4'>) {
  const N = M * M, dk = (2 * Math.PI) / size;
  const seed = instancedArray(seeds, 'vec4'), spec = instancedArray(N, 'vec4');
  // Two vec4 per system: (alpha, wp, gamma, dnorm), (cos dir, sin dir, s, 0).
  // Slots 0 to 3 are side A; 4 to 7 are side B.
  const slots = Array.from({ length: 2 * MAX }, () => EMPTY.map((v) => v.clone())).flat();
  const uSys = uniformArray<'vec4'>(slots, 'vec4');
  // Per side: (damp, cut factor, cos main, sin main).
  const sides = [new THREE.Vector4(), new THREE.Vector4()], uSide = uniformArray<'vec4'>(sides, 'vec4');
  const uMix = uniform(0), uDk = uniform((dk * dk) / 4);

  // Variance density for one side at wave number k, direction (ux, uz).
  // cos^(2s)(d / 2) = ((1 + cos d) / 2)^s, so no angle is needed.
  const density = (side: number, k: F, w: F, ux: F, uz: F) => {
    const dwdk = float(G / 2).div(w);
    let s: F = float(0);
    for (let n = 0; n < MAX; n++) {
      const a = uSys.element(side * 2 * MAX + n * 2), b = uSys.element(side * 2 * MAX + n * 2 + 1);
      const c = ux.mul(b.x).add(uz.mul(b.y));
      const sigma = select(w.lessThanEqual(a.y), float(0.07), float(0.09));
      // A square by product: pow has no negative base in WGSL.
      const d = w.sub(a.y), r = exp(d.mul(d).negate().div(sigma.mul(sigma).mul(a.y).mul(a.y).mul(2)));
      const shape = float(G * G).div(pow(w, float(5))).mul(exp(a.y.div(w).pow(4).mul(-1.25))).mul(pow(a.z, r));
      const spread = pow(max(c.add(1).mul(0.5), 0), b.z);
      s = s.add(a.x.mul(shape).mul(a.w).mul(spread));
    }
    const P = uSide.element(side), cMain = ux.mul(P.z).add(uz.mul(P.w));
    const damped = select(cMain.lessThan(0), s.mul(float(1).sub(P.x)), s);
    return damped.mul(dwdk).div(k).mul(exp(k.mul(P.y).pow(2).negate()));
  };

  const kernel = Fn(() => {
    const i = instanceIndex, q = kw.element(i), g = seed.element(i);
    const k0 = length(vec2(q.x, q.y)), live = k0.greaterThan(1e-6), k = max(k0, 1e-6);
    const w = sqrt(k.mul(G)), ux = q.x.div(k), uz = q.y.div(k);
    // The mirror -k turns every direction cosine around.
    const at = mix(density(0, k, w, ux, uz), density(1, k, w, ux, uz), uMix);
    const back = mix(density(0, k, w, ux.negate(), uz.negate()), density(1, k, w, ux.negate(), uz.negate()), uMix);
    const a = select(live, sqrt(max(at, 0).mul(uDk)), float(0)), b = select(live, sqrt(max(back, 0).mul(uDk)), float(0));
    spec.element(i).assign(vec4(g.x.mul(a), g.y.mul(a), g.z.mul(b), g.w.mul(b)));
  })().compute(N, [64]);

  // Writes one side's systems into its slots.
  function put(side: number, { systems, damp = 0, cut = 0.5 }: SpectrumSide) {
    if (systems.length > MAX) throw new Error(`at most ${MAX} systems per side, got ${systems.length}`);
    for (let n = 0; n < MAX; n++) {
      const [a, b] = [slots[side * 2 * MAX + n * 2], slots[side * 2 * MAX + n * 2 + 1]];
      const sys = systems[n];
      if (!sys) { a.copy(EMPTY[0]); b.copy(EMPTY[1]); continue; }
      const p = systemParams(sys);
      a.set(p.alpha, p.wp, p.gamma, p.dnorm);
      b.set(Math.cos(p.dir), Math.sin(p.dir), p.s, 0);
    }
    const main = systems[0]?.dir ?? 0;
    sides[side].set(damp, cut / (2 * Math.PI), Math.cos(main), Math.sin(main));
  }

  const self = {
    spec, kernel, dirty: true,
    // B is the blend target; m runs 0 to 1 and mixes the sides by energy.
    set(A: SpectrumSide, B: SpectrumSide | null = null, m = 0) {
      put(0, A);
      put(1, B ?? A);
      uMix.value = Math.min(1, Math.max(0, m));
      self.dirty = true;
    },
    dispose(renderer: THREE.WebGPURenderer | null) {
      kernel.dispose();
      for (const b of [seed, spec]) if (renderer) freeBuffer(renderer, b.value);
    },
  };
  return self;
}
