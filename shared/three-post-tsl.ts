// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.186.1.
// TSL twins of bokehPass, bloomPass and filmGrade in three-post.ts, for WebGPURenderer.
// Setting names and defaults match three-post.ts.
// The caller passes the three/webgpu and three/tsl namespaces.
// This file imports no three.js code. It runs on WebGPU and on the WebGL2 backend.
//
// Use:
//   const dof = bokehPass(THREE, TSL, color, depth, camera);
//   dof.set(focus, aperture); dof.setSize(w, h);        // drawing buffer pixels
//   const base = TSL.convertToTexture(dof.node);
//   const glow = bloomPass(THREE, TSL, BloomNode, base, { strength, radius, threshold, renderer });
//   const grade = filmGrade(THREE, TSL, base.add(glow), { tint, vig, vigIn, grain });
import { BLOOM_DEFAULTS, BOKEH_DEFAULTS, GRADE_DEFAULTS, lensDirt } from './three-post.js';
import { quality } from './stim.js';

const LUM = [0.2126, 0.7152, 0.0722];

/**
 * A linear grade before tone mapping: split tone, contrast, vignette, grain.
 * @param {any} THREE @param {any} TSL @param {any} node
 * @param {{ tint: number[], vig: number, vigIn: number, grain: number }} look
 */
export function filmGrade(THREE, TSL, node, { tint, vig, vigIn, grain }) {
  const { Fn, uniform, vec2, vec3, vec4, float, uint, floor, dot, max, mix, pow, smoothstep, sqrt, length, screenUV, screenSize, screenCoordinate } = TSL;
  const uniforms = { uTint: uniform(new THREE.Vector3(...tint)), uVig: uniform(vig), uVigIn: uniform(vigIn), uGrain: uniform(grain),
    uSeed: uniform(0), uCell: uniform(GRADE_DEFAULTS.cell),
    uCon: uniform(GRADE_DEFAULTS.con), uSat: uniform(GRADE_DEFAULTS.sat), uBri: uniform(GRADE_DEFAULTS.bri) };
  const u = uniforms, L = vec3(...LUM);
  const h = p => {
    let n = uint(p.x).mul(uint(1597334677)).bitXor(uint(p.y).mul(uint(3812015801))).mul(uint(1597334677));
    n = n.bitXor(n.shiftRight(uint(16))).mul(uint(2246822519));
    n = n.bitXor(n.shiftRight(uint(13)));
    return float(n).div(4294967295);
  };
  const out = Fn(() => {
    let c = node.rgb.add(u.uTint);
    const l0 = dot(c, L);
    c = c.mul(mix(vec3(0.9, 0.97, 1.12), vec3(1.1, 1, 0.88), smoothstep(0, 0.5, sqrt(max(l0, 0)))));
    const l1 = max(dot(c, L), 1e-5);
    c = c.mul(pow(l1.div(0.18), u.uCon));
    const lc = dot(c, L);
    c = max(mix(vec3(lc), c, u.uSat), 0).mul(u.uBri);
    c = c.mul(mix(vec3(0.94, 0.98, 1.06), vec3(1.04, 1, 0.95), smoothstep(0.02, 0.6, lc)));
    c = c.add(vec3(0.004, 0.0045, 0.006).mul(float(1).sub(smoothstep(0, 0.05, lc))));
    const q = screenUV.sub(0.5).mul(vec2(screenSize.x.div(screenSize.y), 1));
    c = c.mul(float(1).sub(u.uVig.mul(smoothstep(u.uVigIn, 1.1, length(q)))));
    const lum = dot(c, L);
    const gp = floor(screenCoordinate.xy.div(u.uCell)).add(vec2(u.uSeed.mul(37), u.uSeed.mul(91)));
    c = c.mul(float(1).add(h(gp).sub(0.5).mul(u.uGrain).mul(float(1.2).sub(smoothstep(0, 0.3, lum).mul(0.6))).mul(2)));
    return vec4(max(c, 0), 1);
  })();
  return { node: out, uniforms };
}

/**
 * The toy's bloom on three's BloomNode: soft knee, round layers, B-spline upsample, dirt, halation.
 * @param {any} THREE @param {any} TSL @param {any} BloomNode @param {any} input
 * @param {{ strength: number, radius: number, threshold: number, renderer: any, dirt?: number, halation?: boolean, knee?: number }} o
 */
export function bloomPass(THREE, TSL, BloomNode, input, o) {
  const { Fn, Loop, int, uv, uniform, uniformArray, array, texture, textureSize, vec2, vec3, vec4, float, floor, fract, mix, add } = TSL;
  const dirt = lensDirt(THREE), uDirtK = uniform(o.dirt ?? BLOOM_DEFAULTS.dirt);
  // UnrealBloomPass in three 0.170 has these kernel radii.
  const RADII = [3, 5, 7, 9, 11];
  class Toy extends BloomNode {
    _getSeparableBlurMaterial(context, at) {
      const r = RADII[[6, 10, 14, 18, 22].indexOf(at)], sg = r / 2.5;
      const w = Array.from({ length: r }, (_, i) => Math.exp(-0.5 * i * i / (sg * sg)));
      const sum = w[0] + 2 * w.slice(1).reduce((a, b) => a + b, 0);
      const colorTexture = texture(null), invSize = uniform(new THREE.Vector2()), direction = uniform(new THREE.Vector2()), weights = array(w);
      const material = new THREE.NodeMaterial();
      material.contextNode = context;
      material.fragmentNode = Fn(() => {
        const s = colorTexture.sample(uv()).rgb.mul(w[0]).toVar();
        Loop({ start: int(1), end: int(r), type: 'int', condition: '<' }, ({ i }) => {
          const off = direction.mul(invSize).mul(float(i));
          s.addAssign(add(colorTexture.sample(uv().add(off)).rgb, colorTexture.sample(uv().sub(off)).rgb).mul(weights.element(i)));
        });
        return vec4(s.div(sum), 1);
      })();
      return Object.assign(material, { colorTexture, direction, invSize });
    }
    // Full size on High, 0.7 on Standard, half on phones; the pass halves once more.
    setSize(w, h) {
      const css = w / o.renderer.getPixelRatio();
      this.setResolutionScale(0.5 * (css < 640 ? 0.5 : quality() === 'high' ? 1 : 0.7));
      super.setSize(w, h);
    }
    dispose() { super.dispose(); dirt.dispose(); }
    setup(builder) {
      const out = super.setup(builder);
      const tints = uniformArray(this.bloomTintColors), factors = [1, 0.8, 0.6, 0.4, 0.2];
      // A cubic B-spline read of each mip keeps the glow round.
      const bsw = v => {
        const n = vec4(1, 2, 3, 4).sub(v), s = n.mul(n).mul(n);
        const x = s.x, y = s.y.sub(s.x.mul(4)), z = s.z.sub(s.y.mul(4)).add(s.x.mul(6));
        return vec4(x, y, z, float(6).sub(x).sub(y).sub(z)).div(6);
      };
      const bic = (t, at) => {
        const ts = vec2(textureSize(t)), p0 = at.mul(ts).sub(0.5), fp = fract(p0), p = p0.sub(fp);
        const xc = bsw(fp.x), yc = bsw(fp.y);
        const c = p.xxyy.add(vec2(-0.5, 1.5).xyxy), w = vec4(xc.xz.add(xc.yw), yc.xz.add(yc.yw));
        const k = c.add(vec4(xc.yw, yc.yw).div(w)).div(ts.xxyy);
        const sx = w.x.div(w.x.add(w.y)), sy = w.z.div(w.z.add(w.w));
        return mix(mix(t.sample(k.yw), t.sample(k.xw), sx), mix(t.sample(k.yz), t.sample(k.xz), sx), sy);
      };
      this._compositeMaterial.fragmentNode = Fn(() => {
        let sum = vec3(0);
        for (let i = 0; i < 5; i++) {
          const f = float(factors[i]), k = mix(f, float(1.2).sub(f), this.radius);
          sum = sum.add(bic(this[`_textureNodeBlur${i}`], uv()).rgb.mul(tints.element(i)).mul(k));
        }
        return vec4(sum.mul(this.strength).mul(vec3(1).add(texture(dirt, uv()).rgb.mul(uDirtK))), 1);
      })();
      this._compositeMaterial.needsUpdate = true;
      return out;
    }
  }
  const glow = new Toy(input, o.strength, o.radius, o.threshold);
  glow.smoothWidth.value = o.knee ?? BLOOM_DEFAULTS.knee;
  if (o.halation ?? BLOOM_DEFAULTS.halation) { glow.bloomTintColors[3].set(1, 0.72, 0.55); glow.bloomTintColors[4].set(1, 0.55, 0.38); }
  return glow;
}

/**
 * Depth of field with real discs: half frame, tile map, sunflower gather, mend.
 * @param {any} THREE @param {any} TSL @param {any} color Texture node, linear. @param {any} depth Texture node.
 * @param {any} camera @param {{ max?: number, samples?: number }} [o]
 */
export function bokehPass(THREE, TSL, color, depth, camera, { max = BOKEH_DEFAULTS.max, samples = BOKEH_DEFAULTS.samples } = {}) {
  const { Fn, Loop, int, rtt, uniform, screenUV, screenSize, vec2, vec3, vec4, float, abs, clamp, dot, sqrt, log2, mod, cos, sin, min, mix, smoothstep, select, floor } = TSL;
  const N = Math.round(samples);
  const uNear = uniform(camera.near), uFar = uniform(camera.far), uFocus = uniform(10), uAperture = uniform(0.01), uBlades = uniform(BOKEH_DEFAULTS.blades), uPunch = uniform(BOKEH_DEFAULTS.punch);
  const half = () => screenSize.mul(0.5);
  const tiles = () => screenSize.div(32);
  // The signed circle in full pixels: negative in front of the focus.
  const coc = d => {
    const z = uNear.mul(uFar).div(uFar.sub(d.mul(uFar.sub(uNear))));
    return clamp(uAperture.mul(screenSize.y).mul(float(1).sub(uFocus.div(z))), screenSize.y.mul(-max), screenSize.y.mul(max));
  };
  // screenSize is the target's own size inside rtt, so passes read the frame's size here.
  const full = uniform(new THREE.Vector2(1, 1)), halfSize = uniform(new THREE.Vector2(1, 1));
  const cocAt = d => {
    const z = uNear.mul(uFar).div(uFar.sub(d.mul(uFar.sub(uNear))));
    return clamp(uAperture.mul(full.y).mul(float(1).sub(uFocus.div(z))), full.y.mul(-max), full.y.mul(max));
  };
  const halve = Fn(() => {
    const acc = vec4(0).toVar(), best = float(0).toVar();
    for (let i = 0; i < 4; i++) {
      const at = screenUV.add(vec2((i & 1) - 0.5, (i >> 1) - 0.5).div(full));
      const c = cocAt(depth.sample(at).r), w = float(0.02).add(abs(c));
      acc.addAssign(vec4(clamp(color.sample(at).rgb, vec3(0), vec3(24)), 1).mul(w));
      best.assign(select(abs(c).greaterThan(abs(best)), c, best));
    }
    return vec4(acc.rgb.div(acc.a), best);
  })();
  const halfT = rtt(halve, null, null, { resolutionScale: 0.5, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const tile = Fn(() => {
    const m = float(0).toVar();
    Loop(64, ({ i }) => {
      const x = float(mod(i, int(8))), y = float(i.div(int(8)));
      m.assign(TSL.max(m, abs(halfT.sample(screenUV.add(vec2(x, y).sub(3.5).mul(2).div(halfSize))).level(0).a)));
    });
    return vec4(m);
  })();
  const tileT = rtt(tile, null, null, { resolutionScale: 1 / 32, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  // Not bokehGather(): its 48 taps leave grainy discs at a large blur.
  // Lab, aperture 0.06: mean difference 1.90 of 255, against 0.53 here.
  const gather = Fn(() => {
    const c0 = halfT.sample(screenUV).level(0);
    const R = float(0).toVar();
    for (let i = 0; i < 9; i++) R.assign(TSL.max(R, tileT.sample(screenUV.add(vec2((i % 3) - 1, Math.floor(i / 3) - 1).div(halfSize.div(16)))).r));
    const gap = R.mul(Math.sqrt(3.14159 / N)), lod = clamp(log2(TSL.max(gap.mul(0.6), 1)), 0, 2.5), soft = TSL.max(0.7, gap.mul(0.6)), own = abs(c0.a);
    const acc = c0.rgb.toVar(), sum = float(1).toVar(), front = float(0).toVar();
    Loop(N, ({ i }) => {
      const k = float(i), a = k.mul(2.399963), s = float(6.283185).div(TSL.max(uBlades, 1));
      const f = sqrt(k.add(0.5).div(N)).mul(select(uBlades.greaterThan(2.5), cos(s.mul(0.5)).div(cos(mod(a, s).sub(s.mul(0.5)))), float(1)));
      const r = f.mul(R), at = screenUV.add(vec2(cos(a), sin(a)).mul(r).div(full));
      const sc = halfT.sample(at).level(0).a, c = halfT.sample(at).level(lod).rgb;
      const as = select(sc.greaterThan(c0.a), min(abs(sc), own), abs(sc));
      const w = smoothstep(r.sub(soft), r.add(soft), as).toVar();
      front.addAssign(select(sc.lessThan(-1), w, float(0)));
      w.mulAssign(float(1).add(uPunch.mul(TSL.max(0, dot(c, vec3(...LUM)).sub(0.6)))));
      acc.addAssign(c.mul(w));
      sum.addAssign(w);
    });
    return select(R.lessThan(0.6), vec4(c0.rgb, 0), vec4(acc.div(sum), clamp(front.div(N).mul(2), 0, 1)));
  })();
  const blurT = rtt(gather, null, null, { resolutionScale: 0.5 });
  const node = Fn(() => {
    const c = color.sample(screenUV), b = vec4(0).toVar();
    for (let i = 0; i < 9; i++) {
      const x = (i % 3) - 1, y = Math.floor(i / 3) - 1;
      b.addAssign(blurT.sample(screenUV.add(vec2(x, y).mul(0.75).div(halfSize))).mul((2 - Math.abs(x)) * (2 - Math.abs(y))));
    }
    b.divAssign(16);
    const k = TSL.max(smoothstep(0.7, 2.6, abs(cocAt(depth.sample(screenUV).r))), b.a);
    return vec4(mix(c.rgb, b.rgb, k), c.a);
  })();
  return {
    node,
    /** focus: metres from the eye. aperture: the blur at infinity, a share of the frame's height. */
    set(focus, aperture) { uFocus.value = focus; uAperture.value = aperture; },
    look(blades, punch) { uBlades.value = blades; uPunch.value = punch; },
    setSize(w, h) { full.value.set(w, h); halfSize.value.set(Math.ceil(w / 2), Math.ceil(h / 2)); },
    dispose() { for (const t of [halfT, tileT, blurT]) t.renderTarget.dispose(); },
  };
}
