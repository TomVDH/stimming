// RenderPipeline: prepass, SSAO, scene with emissive, tilt-shift DOF, bloom, grade, vignette, AgX, FXAA.
import * as THREE from 'three/webgpu';
import { pass, mrt, output, emissive, normalView, packNormalToRGB, unpackRGBToNormal, sample, screenUV, builtinAOContext, vec3, vec4, float, uniform, cdl, renderOutput, context, perspectiveDepthToViewZ } from 'three/tsl';
import { ssao } from 'three/addons/tsl/display/SSAONode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { createImpactWash } from './impactwash.ts';
import { lensFlare } from './lensflare.ts';
import { fxLook } from './fxlook.ts';
import { prepassTargets } from './prepass.ts';
import { qualityFor } from '../engine/quality.ts';
import type { TierName } from '../engine/quality.ts';
import type { UF, V2, V4 } from './tsl.ts';
import type { PostFn, StyleKnobs } from './fxstyles/types.ts';

// What the last build applied.
interface Made {
  msaa: number;
  ao: boolean;
  prepass: number;
  aoSamples: number;
  fxaa: boolean;
}

// Cheaper versions on trial, each off by default.
// blur: tilt-shift buffers at a quarter of the frame, not half.
// ao: contact shadows and their prepass at half the frame.
// edges: FXAA in place of MSAA.
export interface Trial { blur: boolean; ao: boolean; edges: boolean }

// The blur targets of three's DOF node; its typings hide them.
interface DofParts {
  setSize(w: number, h: number): void;
  _CoCBlurredRT: THREE.RenderTarget;
  _blur64RT: THREE.RenderTarget;
  _blur16NearRT: THREE.RenderTarget;
  _blur16FarRT: THREE.RenderTarget;
}
// The blur radius stays; only the buffers shrink.
// three sizes the buffers in each frame, so the quarter size replaces that step.
function quarterBlur(node: DofParts) {
  const full = node.setSize;
  const small = [node._CoCBlurredRT, node._blur64RT, node._blur16NearRT, node._blur16FarRT];
  const set = small.map((rt) => rt.setSize);
  node.setSize = (w, h) => {
    // A size that flips twice a frame would rebuild each target.
    for (const rt of small) rt.setSize = () => {};
    full.call(node, w, h);
    small.forEach((rt, i) => { rt.setSize = set[i]; rt.setSize(Math.round(w / 4), Math.round(h / 4)); });
  };
}

type Output = ReturnType<typeof renderOutput> | ReturnType<typeof fxaa>;
// The effect nodes of the last build.
interface Refs {
  ao: ReturnType<typeof ssao> | null;
  glow: ReturnType<typeof bloom> | null;
  passes: THREE.PassNode[];
  nodes: { dispose?(): void }[];
  outputs: { tilt: Output; flat: Output } | null;
}

// The private pass and renderer fields that the warm-up copies.
interface PassParts {
  _cameraNear: UF;
  _cameraFar: UF;
  _layers: THREE.Layers | null;
  _mrt: THREE.MRTNode | null;
  _contextNodeCache: { version: number; context: THREE.ContextNode<unknown> } | null;
}
const partsOf = (p: THREE.PassNode) => p as unknown as PassParts;
type FlowContext = { getFlowContextData(): object };
interface RenderContexts { get(target: THREE.RenderTarget, mrt?: unknown, depth?: number): unknown }

// Objects on this layer skip the AO prepass: blades, sprites, rings, the reticle.
// The main camera enables it; the prepass sees layer 0 only.
export const NO_AO_LAYER = 2;

export function createPipeline(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, tier: TierName = 'high') {
  const u = {
    focus: uniform(400),
    band: uniform(28),
    bokeh: uniform(4),
    bloom: uniform(0.35),
    aoRadius: uniform(2.5),
    sat: uniform(1.3),
    vignette: uniform(0.2),
    vhs: uniform(0),
    // The blast flash spikes exposure for a moment.
    flash: uniform(0),
    // Seconds since the last impact, or 1e3 at rest.
    impactAge: uniform(1e3),
    // Bloom haze over the base bloom after an impact; 0 at rest.
    haze: uniform(0),
    // Tilt-shift blur on (1) or off (0); camera modes set it.
    dofOn: uniform(1),
  };
  const pipeline = new THREE.RenderPipeline(renderer);
  // The impact wash outlives tier rebuilds, so its uniforms keep their state.
  const wash = createImpactWash();
  const drawSize = new THREE.Vector2();
  pipeline.outputColorTransform = false;
  let enabled = true;
  let current: TierName = tier;
  // Effect nodes own their uniforms; render() copies our values into them.
  const refs: Refs = { ao: null, glow: null, passes: [], nodes: [], outputs: null };
  let dofWanted = true;
  // The style post function and its knobs.
  // A null post keeps the plain chain.
  let post: PostFn | null = null, postKnobs: StyleKnobs = {};
  // What the last build applied, for the tier dump hook.
  let made: Made | null = null;
  const trial: Trial = { blur: false, ao: false, edges: false };

  function build(name: TierName) {
    // A rebuild frees the last build's render targets first.
    for (const n of refs.nodes) n.dispose?.();
    refs.nodes = [];
    const q = qualityFor('toy', name);
    const fast = trial.edges && q.msaa > 0;
    const { ao, aoSamples } = q;
    const t = { ao, aoSamples, prepass: trial.ao ? Math.min(0.5, q.prepass) : q.prepass, msaa: fast ? 0 : q.msaa, fxaa: fast ? 1 : q.fxaa };
    made = { msaa: t.msaa, ao: Boolean(t.ao), prepass: t.ao ? t.prepass : 0, aoSamples: t.ao ? t.aoSamples : 0, fxaa: Boolean(t.fxaa) };
    const scenePass = pass(scene, camera, { samples: t.msaa });
    refs.passes = [scenePass];
    refs.nodes.push(scenePass);
    scenePass.setMRT(mrt({ output, emissive: vec4(emissive, output.a) }));
    let viewZ = scenePass.getViewZNode();
    // The pass whose depth the lens flare reads for cover.
    let depthPass = scenePass;
    if (t.ao) {
      // The prepass gives SSAO a resolved depth and packed normals.
      const pre = pass(scene, camera, { samples: 0 });
      refs.passes.push(pre);
      refs.nodes.push(pre);
      pre.setLayers(new THREE.Layers());
      // Screen copies skip this pass; its colour is normals.
      prepassTargets.add(pre.renderTarget);
      pre.setMRT(mrt({ output: packNormalToRGB(normalView) }));
      pre.getTexture('output').type = THREE.UnsignedByteType;
      pre.setResolutionScale(t.prepass);
      const preNormal = sample((uv) => unpackRGBToNormal(pre.getTextureNode().sample(uv)));
      const ao = ssao(pre.getTextureNode('depth'), preNormal, camera);
      ao.samples.value = t.aoSamples;
      // SSAO and its depth input must share one texel grid.
      // Half-scale AO on full-scale depth draws dark rows below mid-height.
      ao.resolutionScale = t.prepass;
      refs.ao = ao;
      refs.nodes.push(ao);
      // AO darkens only indirect light, so sunlit faces keep their colour.
      scenePass.contextNode = builtinAOContext(ao.getTextureNode().sample(screenUV).r);
      viewZ = pre.getViewZNode();
      depthPass = pre;
    }
    const tilt = dof(scenePass.getTextureNode(), viewZ, u.focus, u.band, u.bokeh.mul(u.dofOn));
    if (trial.blur) quarterBlur(tilt as unknown as DofParts);
    // The look rig holds the bloom radius and threshold.
    const glow = bloom(scenePass.getTextureNode('emissive'), 1, fxLook.bloomRadius, fxLook.bloomThreshold);
    const depthAt = (uv: V2) => perspectiveDepthToViewZ(depthPass.getTextureNode('depth').sample(uv), partsOf(depthPass)._cameraNear, partsOf(depthPass)._cameraFar);
    const flare = lensFlare(wash.u, depthAt);
    refs.nodes.push(tilt, glow);
    refs.glow = glow;
    if (!t.ao) refs.ao = null;
    const finish = (image: V4) => {
      // Slight slope and power add contrast; saturation restores toy colour.
      const graded = cdl(image.add(glow), vec3(1.04), vec3(0), vec3(1.08), u.sat);
      const vig = float(1).sub(screenUV.sub(0.5).length().smoothstep(0.35, 0.9).mul(u.vignette));
      const washed = wash.apply(graded.rgb.mul(vig).mul(u.flash.add(1))).add(flare);
      // The style post node recolours the HDR frame before tone mapping.
      const rgb = post ? post(washed, { uv: screenUV, impactAge: u.impactAge, impactPos: wash.u.pos, styleKnobs: postKnobs }) : washed;
      const ldr = renderOutput(vec4(rgb, 1));
      if (!t.fxaa) return ldr;
      const aa = fxaa(ldr);
      refs.nodes.push(aa);
      return aa;
    };
    // Without tilt-shift the blur passes are left out, not run at zero.
    // The flat output reads the prepass depth at zero weight.
    // That renders the prepass first, never from inside the scene pass,
    // which would re-enter the scene's render list.
    const outputs = { tilt: finish(tilt as unknown as V4), flat: finish(viewZ.mul(0).add(scenePass.getTextureNode())) };
    pipeline.outputNode = outputs[dofWanted ? 'tilt' : 'flat'];
    refs.outputs = outputs;
    pipeline.needsUpdate = true;
    current = name;
  }

  build(tier);

  return {
    u,
    wash: wash.u,
    get tier() { return current; },
    get made() { return made; },
    render() {
      if (!enabled) { renderer.render(scene, camera); return; }
      if (refs.ao) refs.ao.radius.value = u.aoRadius.value;
      if (refs.glow) refs.glow.strength.value = u.bloom.value + u.haze.value;
      renderer.getDrawingBufferSize(drawSize);
      wash.u.aspect.value = drawSize.x / Math.max(1, drawSize.y);
      pipeline.render();
    },
    setTier(name: TierName) { if (name !== current) build(name); },
    get trial(): Readonly<Trial> { return trial; },
    // Turns trial versions on or off; a change rebuilds the current tier.
    setTrial(next: Partial<Trial>) {
      const was = JSON.stringify(trial);
      Object.assign(trial, next);
      if (JSON.stringify(trial) !== was) build(current);
    },
    // A new post function rebuilds the current tier once.
    // Two styles can share one function, so new knobs rebuild it too.
    setPost(fn: PostFn | null | undefined, styleKnobs: StyleKnobs = {}) {
      const next = fn ?? null;
      const changed = next !== post || (next !== null && styleKnobs !== postKnobs);
      post = next;
      postKnobs = styleKnobs;
      if (changed) build(current);
    },
    // Tests read the live output node.
    get outputNode() { return pipeline.outputNode; },
    // Picks the output with or without the tilt-shift passes.
    setDof(on: boolean) {
      dofWanted = on;
      u.dofOn.value = on ? 1 : 0;
      const next = refs.outputs?.[on ? 'tilt' : 'flat'];
      if (next && pipeline.outputNode !== next) { pipeline.outputNode = next; pipeline.needsUpdate = true; }
    },
    // Compiles every material for each pass's exact target, MRT and context,
    // without blocking. A plain compileAsync matches none of them, so the
    // first frame would compile them all again, blocking. Mirrors PassNode.updateBefore.
    // Returns the compile time of each pass in ms.
    async warm() {
      const size = new THREE.Vector2(), ms = [];
      for (const p of refs.passes) {
        const t0 = performance.now();
        renderer.getDrawingBufferSize(size);
        p.setSize(size.width, size.height);
        const rt = renderer.getRenderTarget(), m = renderer.getMRT(), ctx = renderer.contextNode, mask = camera.layers.mask;
        const own = partsOf(p);
        if (own._layers !== null) camera.layers.mask = own._layers.mask;
        renderer.setRenderTarget(p.renderTarget);
        renderer.setMRT(own._mrt);
        if (p.contextNode !== null) {
          let cache = own._contextNodeCache;
          if (cache === null || cache.version !== p.version) {
            const flow = (n: unknown) => (n as FlowContext).getFlowContextData();
            cache = { version: p.version, context: context({ ...flow(renderer.contextNode), ...flow(p.contextNode) }) };
            own._contextNodeCache = cache;
          }
          renderer.contextNode = cache.context;
        }
        // A pass renders nested in the output quad, at call depth 1.
        // compileAsync keys its render context at depth 0, so nothing it built was reused.
        const contexts = (renderer as unknown as { _renderContexts: RenderContexts })._renderContexts, get = contexts.get;
        contexts.get = (t, mrt = null, depth = 0) => get.call(contexts, t, mrt, t === p.renderTarget && depth === 0 ? 1 : depth);
        try { await renderer.compileAsync(scene, camera); } finally {
          contexts.get = get;
          renderer.setRenderTarget(rt);
          renderer.setMRT(m);
          renderer.contextNode = ctx;
          camera.layers.mask = mask;
        }
        ms.push(Math.round(performance.now() - t0));
      }
      return ms;
    },
    setEnabled(on: boolean) { enabled = on; },
    get enabled() { return enabled; },
    dispose() { pipeline.dispose(); },
  };
}

export type Pipeline = ReturnType<typeof createPipeline>;
