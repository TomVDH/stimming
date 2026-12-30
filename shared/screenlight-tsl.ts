// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.186.1.
// Screen light on WebGPURenderer: bounce light, contact shade and reflections from the frame.
// Built on three.js 0.186.1's own nodes: SSGINode, GTAONode, SSRNode, TRAANode and the denoisers.
// The toy passes the three/tsl and three/webgpu namespaces and the node factories.
// This file imports no three.js code. It runs on WebGPU and on the WebGL2 backend.
//
// Use:
//   const [{ ssgi }, { ao }, { ssr }, { traa }] = await Promise.all([...]); // examples/jsm/tsl/display/
//   const sl = makeScreenLight(TSL, GPU, renderer, scene, camera, { ssgi, ao, ssr, traa, denoise, temporalReproject, recurrentDenoise });
//   sl.set({ gi: 'ssgi', ssr: 'mirror' }, giKnobs, ssrKnobs);
//   await sl.ready(); // before the first frame: it compiles the scene's shaders side by side
//   sl.render(); // once a frame, in place of renderer.render(scene, camera)
//
// Models:
//   GI: SSGI (bounce light and shade in one pass), GTAO (shade only, on indirect light), Off.
//   SSR: Mirror (one ray, blurred by roughness), Stochastic (GGX rays, needs smoothing), Off.
// The knobs are GI_FX and SSR_FX. A model change rebuilds the graph.
// Denoise 1 is DenoiseNode: 16 spatial taps that stop at depth, normal and light edges.
// Denoise 2 is TemporalReprojectNode feeding RecurrentDenoiseNode: history plus 8 taps.
// GTAO has no velocity before the scene pass, so it takes the spatial filter.
// Both run before TRAA, so TRAA starts from a cleaner frame.
import { GI_FX, SSR_FX } from './screenlight-fx.js';
import { compileTogether, sendPictures } from './warmdraw.js';

export type GIModel = 'ssgi' | 'gtao' | 'off';
export type SSRModel = 'mirror' | 'stochastic' | 'off';
/** What the frame shows: the lit frame, or one term alone. */
export type ScreenView = 'lit' | 'shade' | 'bounce' | 'reflect';
export type Knobs = Record<string, number>;

export type ScreenLight = {
  /** The pipeline that draws the frame. */
  readonly pipe: unknown;
  /** The frame's depth texture node, for a later pass such as Bokeh. A new graph gives a new one, so read it after set(). */
  readonly depth: unknown;
  /**
   * GTAO only, else null: the words of the contact shade, with no shade in them, for another camera on the same scene.
   * That camera then uses the shaders that the frame has. Read it after ready() or set().
   */
  readonly unshaded: unknown;
  /**
   * Sets the models and the knobs. Missing knobs take their default.
   * @param models gi and ssr pick a model; view picks the shown term; cut is the clean frame's share, 0 to 1.
   */
  set(models: { gi?: GIModel; ssr?: SSRModel; view?: ScreenView; cut?: number }, gi?: Knobs, ssr?: Knobs): void;
  /**
   * Compiles the scene's shaders side by side, with no stop in the page. Await it before the first render().
   * Without it the first frame compiles them one by one and the page stands still: over a minute on Windows.
   * Set the size, the models and the camera first. Do not draw until it resolves.
   */
  ready(): Promise<void>;
  /** Draws one frame. */
  render(): void;
  dispose(): void;
};

type Nodes = { ssgi: Function; ao: Function; ssr: Function; traa: Function; denoise: Function; temporalReproject: Function; recurrentDenoise: Function };


/**
 * Keeps the shader of a picture that many materials read.
 * K: three.js marks such a picture's shader as old each time a material that reads it is written, then links it again in the next draw.
 * With 93 materials, Zen linked one small shader 93 times, half a second each.
 */
function buildOnce(image) {
  const first = image.setup, plain = Object.getPrototypeOf(Object.getPrototypeOf(image)).setup;
  let done = false;
  image.setup = function (builder) {
    if (done) return plain.call(this, builder);
    done = true;
    return first.call(this, builder);
  };
  return image;
}

export function makeScreenLight(T, G, renderer, scene, camera, nodes: Nodes): ScreenLight {
  const { convertToTexture, pass, mrt, output, normalView, diffuseColor, metalness, roughness, velocity, vec2, vec3, vec4, float, uniform, uv, mix, step, sample, screenUV, texture, context, packNormalToRGB, unpackRGBToNormal, builtinAOContext, abs, clamp, floor, select } = T;
  const pipe = new G.RenderPipeline(renderer);
  const cut = uniform(0), shadeOn = uniform(1), noShade = uniform(0), bounceOn = uniform(1);
  let gi: GIModel = 'off', sr: SSRModel = 'off', view: ScreenView = 'lit';
  let gk = { ...GI_FX.defaults }, rk = { ...SSR_FX.defaults };
  let built = '', parts: Record<string, any> = {}, unshaded: unknown = null;

  // The 8-bit attachments save bandwidth; normals and material need no more.
  const narrow = (p, name) => { p.getTexture(name).type = G.UnsignedByteType; };
  const normalOf = tex => sample(u => unpackRGBToNormal(tex.sample(u)));

  // Two numbers from 0 to 1 in one float: 12 bits each.
  const pack = (a, b) => floor(a.mul(4095).add(0.5)).mul(4096).add(floor(b.mul(4095).add(0.5)));
  const packed = v => pack(v.x, v.y);
  const unpack = v => { const a = floor(v.div(4096)); return vec2(a, v.sub(a.mul(4096))).div(4095); };
  // A direction folded into a square, and back.
  const fold = n => { const q = n.xy.div(abs(n.x).add(abs(n.y)).add(abs(n.z))); return select(n.z.lessThan(0), float(1).sub(abs(q.yx)).mul(select(q.greaterThanEqual(0), vec2(1), vec2(-1))), q).mul(0.5).add(0.5); };
  const unfold = f => { const q = f.mul(2).sub(1).toVar(), z = float(1).sub(abs(q.x)).sub(abs(q.y)).toVar(), t = clamp(z.negate(), 0, 1); return vec3(q.sub(select(q.greaterThanEqual(0), vec2(t), vec2(t.negate()))), z).normalize(); };

  const dispose = () => {
    for (const k of ['pre', 'beauty', 'giPass', 'aoPass', 'ssrPass', 'traaPass', 'dnShade', 'dnBounce', 'dnReflect', 'rpShade', 'rpBounce', 'rpReflect', 'blank']) parts[k]?.dispose?.();
    parts = {};
    unshaded = null;
  };

  // Builds the graph for the models and the view now set.
  const build = () => {
    dispose();
    const beauty = pass(scene, camera);
    // Windows compiles a WebGL2 shader for one image at its link, and again at its first draw when it writes more: one at a time, and the page stands still.
    // So on WebGL2 the scene pass writes the picture alone. The pre-pass packs the rest in one image: velocity, the normal, and metal with roughness.
    const one = gi === 'gtao' && renderer.backend?.isWebGLBackend === true;
    // With no model nothing reads more than the picture.
    const plain = one || (gi === 'off' && sr === 'off');
    const out: Record<string, unknown> = { output, velocity };
    // SSGI reads the beauty pass's own normals; GTAO needs a pre-pass, as it feeds the beauty's ambient.
    if (gi !== 'gtao') out.normal = packNormalToRGB(normalView);
    if (gi === 'ssgi') out.diffuseColor = diffuseColor;
    if (sr !== 'off') out.metalrough = vec2(metalness, roughness);
    if (!plain) beauty.setMRT(mrt(out));
    if (plain) delete out.normal;
    if (out.normal) narrow(beauty, 'normal');
    if (out.diffuseColor) narrow(beauty, 'diffuseColor');
    if (out.metalrough && !plain) narrow(beauty, 'metalrough');
    const color = beauty.getTextureNode('output');
    const depth = beauty.getTextureNode('depth');
    let vel = plain ? null : beauty.getTextureNode('velocity'), metalrough = plain || !out.metalrough ? null : beauty.getTextureNode('metalrough');
    let normal = out.normal ? normalOf(beauty.getTextureNode('normal')) : null;
    parts.beauty = beauty;
    // The temporal filter: reprojected history, then the recurrent filter, which feeds the history back.
    const recur = (raw, mode, key) => {
      const packed = beauty.getTextureNode('normal');
      const rp = nodes.temporalReproject(raw, depth, packed, vel, camera, { mode });
      const dn = nodes.recurrentDenoise(rp, camera, { depth, normal: packed, raw, mode });
      dn.alphaSource = 'none';
      rp.setHistoryTexture(dn);
      parts['rp' + key] = rp; parts['dn' + key] = dn;
      return dn;
    };

    let lit = color.rgb, shade = float(1), bounce = vec3(0), reflect = vec3(0);
    if (gi === 'gtao') {
      // The pre-pass draws only normals and depth; transparent things stay out.
      const pre = pass(scene, camera);
      pre.transparent = false;
      // It keeps normals and depth only, so its shaders leave the light out. They compile faster and draw the same.
      pre.lighting = Object.assign(new G.Lighting(), { enabled: false, shapeOnly: true });
      // The scene pass draws it in some frames and the mirror in others. Its own context stays the same, so each shader is built once.
      const own = context({});
      pre.contextNode = own;
      pre._getContextNode = () => own;
      const shape = pre.getTextureNode();
      let preNormal;
      if (one) {
        pre.setMRT(mrt({ output: vec4(velocity, packed(fold(normalView)), pack(metalness, roughness)) }));
        // The pass sets its own type at each build, and packed numbers need all 32 bits. A blend of two texels means nothing here.
        const image = pre.renderTarget.texture;
        Object.defineProperty(image, 'type', { get: () => G.FloatType, set() {} });
        image.minFilter = image.magFilter = G.NearestFilter;
        preNormal = sample(u => unfold(unpack(shape.sample(u).z)));
        vel = shape;
        metalrough = unpack(shape.w);
      } else {
        pre.setMRT(mrt({ output: packNormalToRGB(normalView) }));
        narrow(pre, 'output');
        preNormal = normalOf(shape);
      }
      const aoPass = nodes.ao(pre.getTextureNode('depth'), preNormal, camera);
      let raw = aoPass.getTextureNode();
      // The scene pass reads the shade per fragment, so the filtered shade goes to a texture first.
      if (gk.denoise >= 0.5) { parts.dnShade = nodes.denoise(raw, pre.getTextureNode('depth'), preNormal, camera); parts.shadeImage = raw = buildOnce(convertToTexture(parts.dnShade)); }
      shade = mix(float(1), raw.sample(screenUV).r, shadeOn);
      // The shade darkens indirect light only: sun and lamps still reach the corner.
      beauty.contextNode = builtinAOContext(shade);
      // The same words with a white picture and strength 0.
      const blank = new G.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      blank.minFilter = blank.magFilter = G.LinearFilter;
      blank.needsUpdate = true;
      parts.blank = blank;
      unshaded = builtinAOContext(mix(float(1), texture(blank, uv()).sample(screenUV).r, noShade));
      normal = preNormal;
      parts.pre = pre;
      parts.aoPass = aoPass;
    } else if (gi === 'ssgi') {
      const giPass = nodes.ssgi(color, depth, normal, camera);
      // TRAA after the composite does the temporal work.
      giPass.useTemporalFiltering = true;
      // Shade and bounce switch apart: each off leaves the other.
      let aoT = giPass.getAONode(), giT = giPass.getGINode();
      if (gk.denoise >= 1.5) {
        aoT = recur(aoT, 'diffuse', 'Shade'); giT = recur(giT, 'diffuse', 'Bounce');
      } else if (gk.denoise >= 0.5) {
        parts.dnShade = nodes.denoise(aoT, depth, normal, camera);
        parts.dnBounce = nodes.denoise(giT, depth, normal, camera);
        aoT = parts.dnShade; giT = parts.dnBounce;
      }
      // The sky has no surface; the temporal filter leaves it black, so it is masked.
      const surf = float(1).sub(step(0.99999, depth.r));
      shade = mix(float(1), aoT.r, shadeOn.mul(surf));
      bounce = beauty.getTextureNode('diffuseColor').rgb.mul(giT.rgb).mul(bounceOn).mul(surf);
      lit = color.rgb.mul(shade).add(bounce);
      parts.giPass = giPass;
    }
    if (sr !== 'off') {
      const mr = metalrough;
      const ssrPass = nodes.ssr(color, depth, normal, {
        stochastic: sr === 'stochastic', metalnessNode: mr.r, roughnessNode: mr.g,
        reflectNonMetals: rk.nonMetal > 0.5, binaryRefine: rk.refine > 0.5, camera,
      });
      // SSR gives premultiplied colour, so it adds.
      reflect = ssrPass.rgb;
      if (rk.denoise >= 1.5) reflect = recur(ssrPass, 'specular', 'Reflect').rgb;
      else if (rk.denoise >= 0.5) { parts.dnReflect = nodes.denoise(ssrPass, depth, normal, camera); reflect = parts.dnReflect.rgb; }
      lit = lit.add(reflect);
      parts.ssrPass = ssrPass;
    }
    const shown = view === 'shade' ? vec3(shade) : view === 'bounce' ? bounce : view === 'reflect' ? reflect : lit;
    let frame = vec4(shown, color.a);
    // GTAO, SSGI and GGX rays all leave noise that TRAA resolves over frames.
    const smooth = (gi !== 'off' || sr === 'stochastic') && (gk.taa ?? 1) > 0.5 && view === 'lit';
    if (smooth) {
      const traaPass = nodes.traa(frame, depth, vel, camera);
      traaPass.useSubpixelCorrection = false;
      frame = traaPass;
      parts.traaPass = traaPass;
    }
    // Left of cut shows the beauty pass alone.
    const clean = vec4(color.rgb, color.a);
    pipe.outputNode = mix(frame, clean, step(uv().x, cut));
    pipe.needsUpdate = true;
  };

  // Pushes the knobs into the nodes' uniforms.
  const apply = () => {
    const { giPass, aoPass, ssrPass } = parts;
    // Each filter takes its group's radius and its three edge stops.
    const tune = (dn, k, p) => { if (!dn) return; dn.radius.value = k[p + 'Radius']; dn.lumaPhi.value = k[p + 'Luma']; dn.depthPhi.value = k[p + 'Depth']; dn.normalPhi.value = k[p + 'Normal']; };
    tune(parts.dnShade, gk, 'dn');
    tune(parts.dnBounce, gk, 'dn');
    tune(parts.dnReflect, rk, 'rDn');
    shadeOn.value = gk.shadeOn > 0.5 ? 1 : 0;
    bounceOn.value = gk.bounceOn > 0.5 ? 1 : 0;
    if (giPass) {
      giPass.sliceCount.value = gk.slices;
      giPass.stepCount.value = gk.steps;
      giPass.radius.value = gk.radius;
      giPass.expFactor.value = gk.spread;
      giPass.thickness.value = gk.thick;
      giPass.backfaceLighting.value = gk.back;
      giPass.aoIntensity.value = gk.aoAmt;
      giPass.giIntensity.value = gk.giAmt;
    }
    if (aoPass) {
      aoPass.radius.value = gk.gRadius;
      aoPass.thickness.value = gk.gThick;
      aoPass.scale.value = gk.gScale;
      aoPass.distanceFallOff.value = gk.gFalloff;
      aoPass.samples.value = gk.gSamples;
      aoPass.resolutionScale = gk.gRes;
    }
    if (ssrPass) {
      ssrPass.quality.value = rk.quality;
      ssrPass.maxDistance.value = rk.reach;
      ssrPass.thickness.value = rk.rThick;
      ssrPass.intensity.value = rk.amount;
      ssrPass.screenEdgeFade.value = rk.edge;
      ssrPass.maxLuminance.value = rk.clamp;
      ssrPass.mirrorBias.value = rk.bias;
      ssrPass.resolutionScale = rk.res;
      // Both setters recompile only when the value changes.
      ssrPass.blurQuality = Math.round(rk.blur);
      ssrPass.binaryRefine = rk.refine > 0.5;
      ssrPass.reflectNonMetals = rk.nonMetal > 0.5;
    }
  };

  // TRAA gives the velocity its own projection while it draws, and that makes another shader of every material.
  // Its first frame misses that step. Without this each material compiles twice.
  const steady = () => {
    const own = parts.traaPass?._originalProjectionMatrix;
    if (own) velocity.setProjectionMatrix(own.copy(camera.projectionMatrix));
  };

  return {
    pipe,
    get depth() { return parts.beauty?.getTextureNode('depth') ?? null; },
    get unshaded() { return unshaded; },
    set(models, giKnobs, ssrKnobs) {
      gi = models.gi ?? gi;
      sr = models.ssr ?? sr;
      view = models.view ?? view;
      cut.value = models.cut ?? cut.value;
      if (giKnobs) gk = { ...GI_FX.defaults, ...giKnobs };
      if (ssrKnobs) rk = { ...SSR_FX.defaults, ...ssrKnobs };
      // A model, a view or smoothing on or off changes the graph.
      const key = [gi, sr, view, (gk.taa ?? 1) > 0.5, Math.round(gk.denoise), Math.round(rk.denoise)].join();
      if (key !== built) { built = key; build(); }
      apply();
    },
    async ready() {
      if (!built) { built = [gi, sr, view, true, Math.round(gk.denoise), Math.round(rk.denoise)].join(); build(); apply(); }
      await sendPictures(renderer, scene);
      const clear = renderer.transparent, plain = renderer.contextNode, lamps = renderer.lighting, culled = [];
      // A compile of the scene also draws the shade it reads, and that draw compiles one by one. The shade waits for the first frame.
      const held = [parts.pre, parts.aoPass, parts.shadeImage].filter(Boolean);
      for (const n of held) n.updateBefore = () => {};
      // Parts outside the first view compile too, so a turn of the camera never waits.
      scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
      steady();
      try {
        for (const p of [parts.pre, parts.beauty]) {
          if (!p) continue;
          // compileAsync() leaves out these three settings of the pass. Another setting means a second compile in the first frame.
          p.renderTarget.texture.type = renderer.getOutputBufferType();
          if (renderer.reversedDepthBuffer && p.renderTarget.depthTexture) p.renderTarget.depthTexture.type = G.FloatType;
          renderer.transparent = p.transparent;
          renderer.lighting = p.lighting ?? lamps;
          // The scene pass stands inside the full-screen draw, and the pre-pass inside the scene pass.
          await compileTogether(renderer, () => p.compileAsync(renderer), { depth: p === parts.pre ? 2 : 1 });
        }
      } finally {
        for (const n of held) delete n.updateBefore;
        velocity.setProjectionMatrix(null);
        renderer.transparent = clear;
        renderer.contextNode = plain;
        renderer.lighting = lamps;
        for (const o of culled) o.frustumCulled = true;
      }
    },
    render() {
      if (!built) { built = [gi, sr, view, true, Math.round(gk.denoise), Math.round(rk.denoise)].join(); build(); apply(); }
      steady();
      pipe.render();
      velocity.setProjectionMatrix(null);
    },
    dispose() { dispose(); pipe.dispose?.(); },
  };
}
