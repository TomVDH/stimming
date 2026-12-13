// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The bloom chain in TSL: halves down, then tents back up.
// K: shared/glow.js bloomChain, DOWN and UP, tap for tap.
// It runs on WebGPU and on WebGL2 through the same TSL.
// The toy passes the three/webgpu and three/tsl namespaces.

export interface BloomOptions { threshold?: number; cap?: number; levels?: number; falloff?: number; knee?: number }

export function makeBloom(THREE, TSL, renderer, max = 5) {
  const { Fn, float, max: maxN, min: minN, select, texture, uniform, vec2, vec3, vec4, clamp, screenUV } = TSL;
  const target = () => new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  const mips = Array.from({ length: max }, target), ups = Array.from({ length: max - 1 }, target);
  // One material per step; each reads its source through a texture node.
  const ph = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  ph.needsUpdate = true;

  // The flash guard: broken light makes no blot.
  const safe = c => clamp(c, 0, 6e4);
  const downs = mips.map(() => {
    const src = texture(ph), tex = uniform(new THREE.Vector2()), thr = uniform(0), cap = uniform(6), knee = uniform(0);
    const tap = (x, y) => safe(src.sample(screenUV.add(vec2(x, y).mul(tex))).rgb);
    const shade = Fn(() => {
      const s = tap(0, 0).mul(0.125)
        .add(tap(-2, 2).add(tap(2, 2)).add(tap(-2, -2)).add(tap(2, -2)).mul(0.03125))
        .add(tap(0, 2).add(tap(-2, 0)).add(tap(2, 0)).add(tap(0, -2)).mul(0.0625))
        .add(tap(-1, 1).add(tap(1, 1)).add(tap(-1, -1)).add(tap(1, -1)).mul(0.125)).toVar();
      // Keeps the light above thr; cap stops a flash from blowing it out.
      const c = minN(s, vec3(cap)).toVar();
      const br = maxN(c.r, maxN(c.g, c.b)).toVar();
      const hard = c.mul(maxN(br.sub(thr), 0)).div(maxN(br, 1e-4));
      // A soft knee: light eases in over thr ± knee × thr.
      const k = thr.mul(knee), q = clamp(br.sub(thr).add(k), 0, k.mul(2));
      const soft = c.mul(maxN(q.mul(q).div(k.mul(4).add(1e-5)), br.sub(thr))).div(maxN(br, 1e-4));
      return vec4(select(thr.lessThanEqual(0), s, select(knee.greaterThan(0), soft, hard)), 1);
    });
    const m = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
    m.colorNode = shade();
    return { quad: new THREE.QuadMesh(m), src, tex, thr, cap, knee };
  });
  const upsM = ups.map(() => {
    const src = texture(ph), add = texture(ph), tex = uniform(new THREE.Vector2()), gain = uniform(1), w = uniform(1);
    const tap = (x, y) => src.sample(screenUV.add(vec2(x, y).mul(tex))).rgb;
    const shade = Fn(() => {
      const s = tap(0, 0).mul(4)
        .add(tap(-1, 0).add(tap(1, 0)).add(tap(0, -1)).add(tap(0, 1)).mul(2))
        .add(tap(-1, -1).add(tap(1, -1)).add(tap(-1, 1)).add(tap(1, 1)));
      return vec4(s.div(16).mul(gain).add(add.sample(screenUV).rgb.mul(w)), 1);
    });
    const m = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
    m.colorNode = shade();
    return { quad: new THREE.QuadMesh(m), src, add, tex, gain, w };
  });
  const sz = (t, w, h) => { if (t.width !== w || t.height !== h) t.setSize(w, h); };

  return {
    // Runs the chain on a w x h source. Returns the bloom texture, at half size.
    render(src, w, h, { threshold = 0.8, cap = 6, levels = max, falloff = 0, knee = 0 }: BloomOptions = {}) {
      const n = Math.max(2, Math.min(max, levels));
      const r = 1 - Math.min(1, Math.max(0, falloff)), wt = Array.from({ length: n }, (_, i) => r ** i);
      const sum = wt.reduce((a, b) => a + b, 0);
      for (let i = 0; i < n; i++) wt[i] = falloff > 0 ? wt[i] * n / sum : 1;
      let fw = w, fh = h;
      for (let i = 0; i < n; i++) {
        fw = Math.max(1, fw >> 1); fh = Math.max(1, fh >> 1);
        sz(mips[i], fw, fh);
        if (i < n - 1) sz(ups[i], fw, fh);
      }
      let from = { tex: src, w, h };
      for (let i = 0; i < n; i++) {
        const d = downs[i];
        d.src.value = from.tex;
        d.tex.value.set(1 / from.w, 1 / from.h);
        // Only the first step takes the threshold.
        d.thr.value = i === 0 ? threshold : 0;
        d.cap.value = cap;
        d.knee.value = Math.min(1, Math.max(0, knee));
        renderer.setRenderTarget(mips[i]);
        d.quad.render(renderer);
        from = { tex: mips[i].texture, w: mips[i].width, h: mips[i].height };
      }
      for (let i = n - 2; i >= 0; i--) {
        const u = upsM[i], s = i === n - 2 ? mips[i + 1] : ups[i + 1];
        u.src.value = s.texture;
        u.add.value = mips[i].texture;
        u.tex.value.set(1 / s.width, 1 / s.height);
        // The first step brings up the widest level, so it takes that weight.
        u.gain.value = i === n - 2 ? wt[n - 1] : 1;
        u.w.value = wt[i];
        renderer.setRenderTarget(ups[i]);
        u.quad.render(renderer);
      }
      renderer.setRenderTarget(null);
      return ups[0].texture;
    },
    dispose() {
      for (const t of [...mips, ...ups]) t.dispose();
      for (const d of [...downs, ...upsM]) d.quad.material.dispose();
      ph.dispose();
    },
  };
}
