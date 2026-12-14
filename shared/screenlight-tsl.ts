// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.186.1.
// Screen light on WebGPURenderer: bounce light, contact shade and reflections from the frame.
// Built on three.js 0.186.1's own nodes: SSGINode, GTAONode, SSRNode and TRAANode.
// The toy passes the three/tsl and three/webgpu namespaces and the four node factories.
// This file imports no three.js code. It runs on WebGPU and on the WebGL2 backend.
//
// Use:
//   const [{ ssgi }, { ao }, { ssr }, { traa }] = await Promise.all([...]); // examples/jsm/tsl/display/
//   const sl = makeScreenLight(TSL, GPU, renderer, scene, camera, { ssgi, ao, ssr, traa });
//   sl.set({ gi: 'ssgi', ssr: 'mirror' }, giKnobs, ssrKnobs);
//   sl.render(); // once a frame, in place of renderer.render(scene, camera)
//
// Models:
//   GI: SSGI (bounce light and shade in one pass), GTAO (shade only, on indirect light), Off.
//   SSR: Mirror (one ray, blurred by roughness), Stochastic (GGX rays, needs smoothing), Off.
// The knobs are DEV_ROWS.gi and DEV_ROWS.ssr. A model change rebuilds the graph.
import { DEV_ROWS } from './devrows.js';

export type GIModel = 'ssgi' | 'gtao' | 'off';
export type SSRModel = 'mirror' | 'stochastic' | 'off';
/** What the frame shows: the lit frame, or one term alone. */
export type ScreenView = 'lit' | 'shade' | 'bounce' | 'reflect';
export type Knobs = Record<string, number>;

export type ScreenLight = {
  /** The pipeline that draws the frame. */
  readonly pipe: unknown;
  /**
   * Sets the models and the knobs. Missing knobs take their DEV_ROWS default.
   * @param models gi and ssr pick a model; view picks the shown term; cut is the clean frame's share, 0 to 1.
   */
  set(models: { gi?: GIModel; ssr?: SSRModel; view?: ScreenView; cut?: number }, gi?: Knobs, ssr?: Knobs): void;
  /** Draws one frame. */
  render(): void;
  dispose(): void;
};

type Nodes = { ssgi: Function; ao: Function; ssr: Function; traa: Function };

/** The module defaults of one DEV_ROWS group, by key. */
const defaults = (mod: string): Knobs => Object.fromEntries(DEV_ROWS[mod].rows.map(r => [r[0], r[5]]));

export function makeScreenLight(T, G, renderer, scene, camera, nodes: Nodes): ScreenLight {
  const { pass, mrt, output, normalView, diffuseColor, metalness, roughness, velocity, vec2, vec3, vec4, float, uniform, uv, mix, step, sample, screenUV, packNormalToRGB, unpackRGBToNormal, builtinAOContext } = T;
  const pipe = new G.RenderPipeline(renderer);
  const cut = uniform(0), shadeOn = uniform(1), bounceOn = uniform(1);
  let gi: GIModel = 'off', sr: SSRModel = 'off', view: ScreenView = 'lit';
  let gk = defaults('gi'), rk = defaults('ssr');
  let built = '', parts: Record<string, any> = {};

  // The 8-bit attachments save bandwidth; normals and material need no more.
  const narrow = (p, name) => { p.getTexture(name).type = G.UnsignedByteType; };
  const normalOf = tex => sample(u => unpackRGBToNormal(tex.sample(u)));

  const dispose = () => {
    for (const k of ['pre', 'beauty', 'giPass', 'aoPass', 'ssrPass', 'traaPass']) parts[k]?.dispose?.();
    parts = {};
  };

  // Builds the graph for the models and the view now set.
  const build = () => {
    dispose();
    const beauty = pass(scene, camera);
    const out: Record<string, unknown> = { output, velocity };
    // SSGI reads the beauty pass's own normals; GTAO needs a pre-pass, as it feeds the beauty's ambient.
    if (gi !== 'gtao') out.normal = packNormalToRGB(normalView);
    if (gi === 'ssgi') out.diffuseColor = diffuseColor;
    if (sr !== 'off') out.metalrough = vec2(metalness, roughness);
    beauty.setMRT(mrt(out));
    if (out.normal) narrow(beauty, 'normal');
    if (out.diffuseColor) narrow(beauty, 'diffuseColor');
    if (out.metalrough) narrow(beauty, 'metalrough');
    const color = beauty.getTextureNode('output');
    const depth = beauty.getTextureNode('depth');
    const vel = beauty.getTextureNode('velocity');
    let normal = out.normal ? normalOf(beauty.getTextureNode('normal')) : null;
    parts.beauty = beauty;

    let lit = color.rgb, shade = float(1), bounce = vec3(0), reflect = vec3(0);
    if (gi === 'gtao') {
      // The pre-pass draws only normals and depth; transparent things stay out.
      const pre = pass(scene, camera);
      pre.transparent = false;
      pre.setMRT(mrt({ output: packNormalToRGB(normalView) }));
      narrow(pre, 'output');
      const preNormal = normalOf(pre.getTextureNode());
      const aoPass = nodes.ao(pre.getTextureNode('depth'), preNormal, camera);
      shade = mix(float(1), aoPass.getTextureNode().sample(screenUV).r, shadeOn);
      // The shade darkens indirect light only: sun and lamps still reach the corner.
      beauty.contextNode = builtinAOContext(shade);
      normal = preNormal;
      parts.pre = pre;
      parts.aoPass = aoPass;
    } else if (gi === 'ssgi') {
      const giPass = nodes.ssgi(color, depth, normal, camera);
      // TRAA after the composite does the temporal work.
      giPass.useTemporalFiltering = true;
      // Shade and bounce switch apart: each off leaves the other.
      shade = mix(float(1), giPass.getAONode(), shadeOn);
      bounce = beauty.getTextureNode('diffuseColor').rgb.mul(giPass.getGINode().rgb).mul(bounceOn);
      lit = color.rgb.mul(shade).add(bounce);
      parts.giPass = giPass;
    }
    if (sr !== 'off') {
      const mr = beauty.getTextureNode('metalrough');
      const ssrPass = nodes.ssr(color, depth, normal, {
        stochastic: sr === 'stochastic', metalnessNode: mr.r, roughnessNode: mr.g,
        reflectNonMetals: rk.nonMetal > 0.5, binaryRefine: rk.refine > 0.5, camera,
      });
      // SSR gives premultiplied colour, so it adds.
      reflect = ssrPass.rgb;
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

  return {
    pipe,
    set(models, giKnobs, ssrKnobs) {
      gi = models.gi ?? gi;
      sr = models.ssr ?? sr;
      view = models.view ?? view;
      cut.value = models.cut ?? cut.value;
      if (giKnobs) gk = { ...defaults('gi'), ...giKnobs };
      if (ssrKnobs) rk = { ...defaults('ssr'), ...ssrKnobs };
      // A model, a view or smoothing on or off changes the graph.
      const key = [gi, sr, view, (gk.taa ?? 1) > 0.5].join();
      if (key !== built) { built = key; build(); }
      apply();
    },
    render() {
      if (!built) { built = [gi, sr, view, true].join(); build(); apply(); }
      pipe.render();
    },
    dispose() { dispose(); pipe.dispose?.(); },
  };
}
