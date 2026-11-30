// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The ripples: a wave field over the soup, 256², stepped at 120 Hz.
// r height, g last height, b set (a slow dent stiff soup holds). The same maths as RIP_FS.
import { Fn, If, Loop, float, int, vec2, vec4, uniform, uniformArray, texture, screenCoordinate, clamp, floor, fract, sin, dot, mix, exp } from 'three/tsl';
import { DataUtils, HalfFloatType, LinearFilter, NodeMaterial, QuadMesh, RenderTarget, RGBAFormat, Vector4, type Texture, type WebGPURenderer } from 'three/webgpu';
import { FE } from '../sim/fluid.ts';

export const RN = 256;
// An impulse: soup x, z, radius, amplitude.
export type Imp = [number, number, number, number];

export function createRipples(renderer: WebGPURenderer) {
  const make = () => {
    const rt = new RenderTarget(RN, RN, { type: HalfFloatType, format: RGBAFormat, depthBuffer: false });
    rt.texture.minFilter = rt.texture.magFilter = LinearFilter;
    return rt;
  };
  const rip = [make(), make()];
  let ri = 0, acc = 0;
  const tR = texture(rip[0].texture), tD = texture(rip[0].texture);
  const U = { time: uniform(0), shiver: uniform(0), boil: uniform(0), stiff: uniform(1), ni: uniform(0, 'int') };
  const I = new Array(16).fill(0).map(() => new Vector4());
  const uI = uniformArray(I, 'vec4');
  // The boil's plumes in soup units; far away while none come.
  const PL = new Array(4).fill(0).map(() => new Vector4(99, 99, 0, 0));
  const uPl = uniformArray(PL, 'vec4');
  const hsh = (q) => fract(sin(dot(q, vec2(127.1, 311.7))).mul(43758.5453));
  const tx = 1 / RN;

  const stepM = new NodeMaterial();
  stepM.fragmentNode = Fn(() => {
    const uv = floor(screenCoordinate.xy).add(0.5).div(RN), p = uv.mul(2).sub(1).mul(FE), o = vec4(0).toVar();
    If(dot(p, p).lessThanEqual(0.99), () => {
      const c = tR.sample(uv).xyz;
      const L = tR.sample(uv.sub(vec2(tx, 0))).xyz, R = tR.sample(uv.add(vec2(tx, 0))).xyz;
      const B = tR.sample(uv.sub(vec2(0, tx))).xyz, T0 = tR.sample(uv.add(vec2(0, tx))).xyz;
      // Thick soup is slow and heavy: waves crawl, ring less and dents hold.
      const T = clamp(tD.sample(uv).w.sub(1).mul(0.3), 0, 1);
      const kv = mix(1, 0.82, T), c2 = mix(1, 0.3, T).mul(0.42);
      const h = c.x.add(c.x.sub(c.y).mul(kv)).add(c2.mul(L.x.add(R.x).add(B.x).add(T0.x).sub(c.x.mul(4)))).mul(mix(0.98, 0.996, T)).toVar();
      // The heat drives the surface: a fine shiver everywhere, heaves over the plumes.
      const tk = floor(U.time.mul(12));
      h.addAssign(U.shiver.mul(hsh(floor(uv.mul(90)).add(tk.mul(13.1))).sub(0.5)));
      const up = float(0).toVar();
      for (let i = 0; i < 4; i++) { const d = p.sub(uPl.element(i).xy); up.addAssign(exp(dot(d, d).div(-0.04))); }
      h.addAssign(U.boil.mul(up).mul(hsh(floor(uv.mul(20)).add(tk.mul(7.3))).sub(0.5)));
      // Set: a slow shape that stiff soup holds; it levels out and sinks back.
      const st = T.mul(U.stiff);
      const z = mix(c.z, L.z.add(R.z).add(B.z).add(T0.z).mul(0.25), mix(0.25, 0.02, st)).toVar();
      z.mulAssign(float(1).sub(float(1).div(mix(0.25, 6, st).mul(120))));
      Loop(16, ({ i }) => {
        If(int(i).lessThan(U.ni), () => {
          const m = uI.element(i), d = p.sub(m.xy), rr = m.z.mul(m.z), g = exp(dot(d, d).div(rr).negate());
          // Thick soup rings less; it holds the dent, with the soup heaped round it.
          h.addAssign(m.w.mul(g).mul(float(1).sub(st.mul(0.6))));
          z.addAssign(m.w.mul(st).mul(5).mul(g.sub(exp(dot(d, d).div(rr.mul(4)).negate()).mul(0.25))));
        });
      });
      o.assign(vec4(clamp(h, -0.2, 0.2), c.x, clamp(z, -0.06, 0.06), 1));
    });
    return o;
  })();
  const zero = new NodeMaterial();
  zero.fragmentNode = vec4(0);
  const quad = new QuadMesh();
  const pass = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); quad.render(renderer); };

  const api = {
    tex: (): Texture => rip[ri].texture,
    async compile() {
      for (const m of [stepM, zero]) { quad.material = m; renderer.setRenderTarget(rip[1]); await renderer.compileAsync(quad, quad.camera); }
      renderer.setRenderTarget(null);
    },
    clear() { pass(zero, rip[0]); pass(zero, rip[1]); renderer.setRenderTarget(null); },
    // 120 Hz substeps, at most six a frame, at least one while impulses wait.
    // heat: 0 to 1 (0 while draining); dye: this step's colour field.
    // plumes: the boil's hot spots in soup units; without them, no heaves.
    step(dt: number, time: number, heat: number, imps: Imp[], dye: Texture, plumes?: { x: number; z: number }[]) {
      acc += dt;
      let steps = Math.min(6, Math.floor(acc * 120));
      if (steps < 1 && imps.length) steps = 1;
      acc = Math.max(0, acc - steps / 120);
      const bk = heat < 0.04 ? 0 : 1;
      U.shiver.value = 0.00003 * (0.4 + heat) * bk;
      U.boil.value = plumes ? 0.0005 * heat * heat * heat * bk : 0;
      for (let i = 0; i < 4; i++) { const q = plumes?.[i]; PL[i].set(q ? q.x : 99, q ? q.z : 99, 0, 0); }
      uPl.array = PL;
      tD.value = dye;
      for (let s = 0; s < steps; s++) {
        const n = s === 0 ? Math.min(16, imps.length) : 0;
        for (let i = 0; i < n; i++) I[i].set(...imps[i]);
        if (s === 0) imps.splice(0, n);
        uI.array = I;
        U.ni.value = n;
        U.time.value = time + s / 120;
        tR.value = rip[ri].texture;
        pass(stepM, rip[1 - ri]);
        ri = 1 - ri;
      }
      renderer.setRenderTarget(null);
    },
    // QA: the highest wave and how many texels are not numbers.
    async probe() {
      const raw = await renderer.readRenderTargetPixelsAsync(rip[ri], 0, 0, RN, RN);
      const px = raw instanceof Uint16Array ? Float32Array.from(raw, DataUtils.fromHalfFloat) : raw;
      let peak = 0, bad = 0;
      for (let k = 0; k < px.length; k += 4) { if (!Number.isFinite(px[k])) bad++; else peak = Math.max(peak, Math.abs(px[k])); }
      return { peak, bad };
    },
  };
  return api;
}
export type Ripples = ReturnType<typeof createRipples>;
