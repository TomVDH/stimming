// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The final image, as outPass in index.html: heat shimmer, depth blur, bloom, grade and film curve.
// The scene renders into a float target; this file owns the tone and the one sRGB step.
// Sources: shared/glow.js (bloom), shared/grade.js (grade), shared/output.js (film curve).
import {
  Fn, Loop, float, vec2, vec3, vec4, uvec2, uint, uniform, texture, uv, screenCoordinate, output, mrt,
  getViewPosition, mix, smoothstep, clamp, max, min, abs, sin, cos, sqrt, dot, length, pow, step, fract,
} from 'three/tsl';
import { BackSide, Color, DepthTexture, HalfFloatType, NodeMaterial, QuadMesh, RenderPipeline, RenderTarget, Vector2, type PerspectiveCamera, type Scene, type WebGPURenderer } from 'three/webgpu';
import { reduced } from '../../../shared/stim.js';
import { POT } from './stage.ts';
import { spikes } from '../spikes.ts';

export type Post = {
  render(): void;
  setSize(w: number, h: number, dpr: number): void;
  setFlick(k: number): void;
  setMacro(on: boolean): void;
  compile(): Promise<void>;
};

// The bloom chain runs five levels, as glowDetail gives at standard detail.
const LEVELS = 5;
// The depth blur's widest disc: 7 back-layer texels at half the CSS size.
const DOF = 7, BACK_K = 0.5;

export function createPost(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera): Post {
  const target = (count = 1, depth = false) => new RenderTarget(1, 1, { type: HalfFloatType, count, depthBuffer: depth });
  // The scene target: colour, the fire's own layer, and depth.
  const hdr = target(1, true);
  hdr.depthTexture = new DepthTexture(1, 1);
  // The fire's own layer: drawn after the scene, reading the scene's depth, premultiplied.
  const front = target();
  // The back layer: the scene without the fire, at half size, with its blur in alpha.
  const back = target();
  const mips = Array.from({ length: LEVELS }, () => target());
  const ups = Array.from({ length: LEVELS - 1 }, () => target());

  const U = {
    bloomK: uniform(0.55), exposure: uniform(1.15), seed: uniform(0), time: uniform(0), shimmer: uniform(0.8),
    asp: uniform(1), dof: uniform(new Vector2(1, 1)), backTexel: uniform(new Vector2(1, 1)),
    projInv: uniform(camera.projectionMatrixInverse), camWorld: uniform(camera.matrixWorld),
  };
  const tColor = texture(hdr.texture), tFront = texture(front.texture), tDepth = texture(hdr.depthTexture);
  const tBack = texture(back.texture), tBloom = texture(ups[0].texture);

  // The lens focuses on the pot; the floor softens with distance from it.
  // Only the floor and the haze past it blur; the pot, the soup and the things stay sharp.
  const ro = U.camWorld.mul(vec4(0, 0, 0, 1)).xyz;
  const macro = uniform(0);
  const floorAt = (u) => {
    const d = tDepth.sample(u);
    const p = U.camWorld.mul(vec4(getViewPosition(u, d, U.projInv), 1)).xyz;
    return vec3(p.y.lessThan(POT.GROUND + 0.05).or(d.greaterThanEqual(0.99999)).select(1, 0), length(p.sub(ro)), 0);
  };
  const cocAt = (u) => {
    const f = floorAt(u);
    const distance = abs(f.y.sub(length(ro)));
    const floorBlur = f.x.mul(smoothstep(0.6, 3.4, distance));
    return spikes.lens ? mix(floorBlur, smoothstep(0.14, 0.85, distance), macro) : floorBlur;
  };

  // The back layer: a four-tap box down to half size, the fire taken out.
  const backNode = Fn(() => {
    const u = uv(), o = U.backTexel.mul(0.25);
    const at = (x, y) => tColor.sample(u.add(o.mul(vec2(x, y)))).rgb;
    const c = at(-1, -1).add(at(1, -1)).add(at(-1, 1)).add(at(1, 1)).mul(0.25);
    return vec4(c, cocAt(u));
  })();

  // glow.js gwDown: a 13-tap downsample with no flicker and no squares.
  const gwDown = (t, texel) => {
    const at = (x, y) => t.sample(uv().add(vec2(x, y).mul(texel))).rgb;
    const a = at(-2, 2), b = at(0, 2), c = at(2, 2), d = at(-2, 0), e = at(0, 0), f = at(2, 0);
    const g = at(-2, -2), h = at(0, -2), i = at(2, -2), j = at(-1, 1), k = at(1, 1), l = at(-1, -1), m = at(1, -1);
    return e.mul(0.125).add(a.add(c).add(g).add(i).mul(0.03125)).add(b.add(d).add(f).add(h).mul(0.0625)).add(j.add(k).add(l).add(m).mul(0.125));
  };
  // glow.js gwBright: keeps the light above thr; cap stops a flash from blowing out.
  const gwBright = (s0, thr, cap) => {
    const s = min(s0, vec3(cap));
    const br = max(s.r, max(s.g, s.b));
    return s.mul(max(br.sub(thr), 0)).div(max(br, 1e-4));
  };
  // glow.js gwUp: a 9-tap tent that doubles a level and stays round.
  const gwUp = (t, texel) => {
    const at = (x, y) => t.sample(uv().add(vec2(x, y).mul(texel))).rgb;
    const s = at(0, 0).mul(4).add(at(-1, 0).add(at(1, 0)).add(at(0, -1)).add(at(0, 1)).mul(2))
      .add(at(-1, -1)).add(at(1, -1)).add(at(-1, 1)).add(at(1, 1));
    return s.div(16);
  };

  const quad = (node, name) => { const m = new NodeMaterial(); m.name = name; m.fragmentNode = node; return new QuadMesh(m); };
  const backQ = quad(backNode, 'Cauldron back');
  // Only the first step takes the threshold: 0.9, with a cap of 8, as today.
  const downTexel = mips.map(() => uniform(new Vector2(1, 1)));
  const downQ = mips.map((_, i) => {
    const src = texture(i === 0 ? hdr.textures[0] : mips[i - 1].texture);
    const s = gwDown(src, downTexel[i]);
    return quad(vec4(i === 0 ? gwBright(s, 0.9, 8) : s, 1), `Cauldron bloom down ${i}`);
  });
  const upTexel = ups.map(() => uniform(new Vector2(1, 1)));
  const upQ = ups.map((_, i) => {
    const src = texture(i === LEVELS - 2 ? mips[i + 1].texture : ups[i + 1].texture);
    return quad(vec4(gwUp(src, upTexel[i]).add(texture(mips[i].texture).sample(uv()).rgb), 1), `Cauldron bloom up ${i}`);
  });

  // grade.js gdHashU: an integer hash per pixel; float hashes draw faint stripes.
  const gdHash = (p) => {
    const q = uvec2(p);
    const n = q.x.mul(uint(1597334677)).bitXor(q.y.mul(uint(3812015801))).toVar();
    n.assign(n.mul(uint(1597334677)));
    n.assign(n.bitXor(n.shiftRight(uint(16))));
    n.assign(n.mul(uint(2246822519)));
    n.assign(n.bitXor(n.shiftRight(uint(13))));
    return float(n).div(4294967295.0);
  };
  const gdLuma = (c) => dot(c, vec3(0.2126, 0.7152, 0.0722));
  // output.js ouHash, for the dither.
  const ouHash = (p) => {
    const q0 = fract(vec3(p.x, p.y, p.x).mul(0.1031));
    const q = q0.add(dot(q0, q0.yzx.add(33.33)));
    return fract(q.x.add(q.y).mul(q.z));
  };
  const ouAces = (x) => clamp(x.mul(x.mul(2.51).add(0.03)).div(x.mul(x.mul(2.43).add(0.59)).add(0.14)), 0, 1);
  const ouSrgb = (c) => mix(c.mul(12.92), pow(c, vec3(1 / 2.4)).mul(1.055).sub(0.055), step(0.0031308, c));

  const finalNode = Fn(() => {
    const u0 = uv(), t = U.time;
    // GL's y runs up; three's uv runs down. gy is GL's y.
    const gy = u0.y.oneMinus();
    // Heat shimmer: hot air above the flames bends what lies behind it.
    const hot = tFront.sample(u0.add(vec2(0, 0.035))).rgb.add(tFront.sample(u0.add(vec2(0, 0.08))).rgb.mul(0.6));
    const heat = clamp(dot(hot, vec3(0.3, 0.5, 0.2)).mul(0.9), 0, 1).mul(U.shimmer);
    const wx = sin(gy.mul(90).sub(t.mul(7)).add(sin(u0.x.mul(37).add(t))));
    const wy = cos(u0.x.mul(70).add(t.mul(5)).add(sin(gy.mul(23))));
    const su = u0.add(vec2(wx, wy.negate()).mul(heat).mul(0.0018)).toVar();
    // The floor gathers a disc that grows away from the pot; the fire lies on top, sharp.
    const bk = tBack.sample(su).level(0);
    const col = bk.rgb.toVar(), wsum = float(1).toVar();
    Loop(12, ({ i }) => {
      const fi = float(i).add(0.5), ang = fi.mul(2.39996), rad = sqrt(fi.div(12)).mul(bk.a);
      const tp = tBack.sample(su.add(vec2(cos(ang), sin(ang)).mul(rad).mul(U.dof))).level(0);
      // A sharp neighbour does not smear into a blurred one.
      const w = smoothstep(0, 0.4, tp.a);
      col.addAssign(tp.rgb.mul(w));
      wsum.addAssign(w);
    });
    const fr = tFront.sample(su);
    const blurred = col.div(wsum).mul(float(1).sub(fr.a)).add(fr.rgb);
    const sharp = tColor.sample(su).rgb.mul(float(1).sub(fr.a)).add(fr.rgb);
    const mask = floorAt(su).x;
    const lit = mix(sharp, blurred, spikes.lens ? mix(mask, smoothstep(0, 0.35, bk.a), macro) : mask);
    // Bloom adds on top, at 0.55.
    const c0 = lit.add(tBloom.sample(su).rgb.mul(U.bloomK));
    // grade.js gdGrade: tint, vignette, then grain that eases off in the shadows.
    const px = screenCoordinate.xy;
    const c1 = c0.add(vec3(0.0012, 0.0008, 0.0006));
    const q = su.sub(0.5).mul(vec2(U.asp, 1));
    const c2 = c1.mul(float(1).sub(float(0.5).mul(smoothstep(0.42, 1.1, length(q)))));
    const n = gdHash(px.add(vec2(U.seed.mul(37), U.seed.mul(91))));
    const c3 = max(c2.mul(float(1).add(n.sub(0.5).mul(0.035).mul(mix(0.6, 1, smoothstep(0, 0.3, gdLuma(c2)))).mul(2))), 0);
    // output.js ouFilm: exposure, the film curve, sRGB, then half a step of dither.
    const c4 = ouSrgb(ouAces(c3.mul(U.exposure)));
    return vec4(c4.add(ouHash(px).sub(0.5).div(255)), 1);
  })();

  // The pipeline draws the last quad; its own tone map and sRGB stay off.
  const pipe = new RenderPipeline(renderer, finalNode);
  pipe.outputColorTransform = false;

  // The scene draws on layer 0; the fire and the steam on layer 1, into its own layer.
  // Every mesh with setDepth reads the scene's depth.
  const linked = new Set();
  const linkFire = () => { scene.traverse(o => { if (o.userData?.setDepth && !linked.has(o)) { o.userData.setDepth(hdr.depthTexture); linked.add(o); } }); };
  const drawScene = () => {
    linkFire();
    camera.layers.set(0);
    camera.layers.enable(2);
    renderer.setRenderTarget(hdr);
    renderer.render(scene, camera);
    const bg = scene.background, bgn = scene.backgroundNode;
    scene.background = null; scene.backgroundNode = null;
    camera.layers.set(1);
    renderer.setRenderTarget(front);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    camera.layers.set(0);
    camera.layers.enable(2);
    scene.background = bg; scene.backgroundNode = bgn;
  };
  const draw = (q, rt) => { renderer.setRenderTarget(rt); q.render(renderer); };
  const size = new Vector2();
  let seedN = 0, heat = 0.5;

  return {
    setMacro(on) { macro.value = on ? 1 : 0; },
    render() {
      linkFire();
      drawScene();
      draw(backQ, back);
      for (let i = 0; i < LEVELS; i++) draw(downQ[i], mips[i]);
      for (let i = LEVELS - 2; i >= 0; i--) draw(upQ[i], ups[i]);
      renderer.setRenderTarget(null);
      U.time.value = (performance.now() / 1000) % 600;
      U.shimmer.value = reduced() ? 0 : 0.4 + 0.8 * heat;
      U.seed.value = reduced() ? 0 : (seedN = (seedN + 1) % 64);
      pipe.render();
    },
    setSize(w, h, _dpr) {
      renderer.getDrawingBufferSize(size);
      const W = Math.max(1, size.x), H = Math.max(1, size.y);
      hdr.setSize(W, H);
      front.setSize(W, H);
      const bw = Math.max(1, Math.round(w * BACK_K)), bh = Math.max(1, Math.round(h * BACK_K));
      back.setSize(bw, bh);
      U.backTexel.value.set(1 / bw, 1 / bh);
      U.dof.value.set(DOF / bw, DOF / bh);
      U.asp.value = W / H;
      // Each level halves the one before; the up steps share the down steps' sizes.
      let lw = W, lh = H;
      for (let i = 0; i < LEVELS; i++) {
        downTexel[i].value.set(1 / lw, 1 / lh);
        lw = Math.max(1, lw >> 1); lh = Math.max(1, lh >> 1);
        mips[i].setSize(lw, lh);
        if (i < LEVELS - 1) ups[i].setSize(lw, lh);
        if (i > 0) upTexel[i - 1].value.set(1 / lw, 1 / lh);
      }
    },
    // k is the fire's light, fire.light().r: 0.35 + 1.1 x heat, with a flicker.
    setFlick(k) { heat = Math.min(1, Math.max(0, (k - 0.35) / 1.1)); },
    // Shaders compile for the scene target and its layers, before the first frame.
    async compile() {
      linkFire();
      camera.layers.enable(2);
      renderer.setRenderTarget(hdr);
      await renderer.compileAsync(scene, camera);
      // The fire's pass compiles too.
      camera.layers.set(1);
      renderer.setRenderTarget(front);
      await renderer.compileAsync(scene, camera);
      camera.layers.set(0);
      camera.layers.enable(2);
      renderer.setRenderTarget(null);
    },
  };
}
