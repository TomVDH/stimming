// @ts-nocheck: the pinned TSL types are 0.170; the runtime is 0.186.1.
// Disc bokeh on WebGPURenderer: the TSL twin of BOKEH in shared/bokeh.js.
// The same golden-angle taps, blades, hot weight and rim, so both paths match.
// The caller passes the three/tsl and three/webgpu namespaces.
// This file imports no three.js code. It runs on WebGPU and on the WebGL2 backend.
//
// Use:
//   const bk = makeBokeh(TSL, GPU, renderer, scene, camera);
//   bk.set(knobs);   // DEV_ROWS.bokeh
//   bk.render();     // in place of renderer.render(scene, camera)
//
// Part: bokehGather(T, tex, uv, rad, o) gathers one disc from any texture node.
// Pass: makeBokeh takes its disc size from depth, as a lens does.
// The gather runs at a share of the frame (Resolution) and mixes in by blur size.
// Edges drops taps from sharp near things, so they do not bleed into the blur behind.
// A gather cannot spread a blurred near thing over a sharp far one.
import { DEV_ROWS } from './devrows.js';

/** Taps in one disc: the same count as BOKEH. */
export const BOKEH_TAPS = 48;

export type Knobs = Record<string, number>;
export type GatherOpts = {
  blades: any; hotT: any; hotW: any; rim: any;
  /** An extra weight per tap: tap uv and tap ring share in, a float node out. */
  weightAt?: (tuv: any, rk: any) => any;
};

/**
 * Gathers one disc round uv: the TSL form of bokeh() in shared/bokeh.js.
 * @param rad The disc radius in uv units, per axis: divide x by the aspect.
 */
export function bokehGather(T: any, tex: any, uvN: any, rad: any, o: GatherOpts) {
  const { Fn, Loop, vec2, vec3, float, fract, dot, sqrt, cos, sin, mod, max, mix, smoothstep, select, screenCoordinate } = T;
  return Fn(() => {
    const acc = vec3(0).toVar(), ws = float(0).toVar();
    // A small turn per pixel breaks the tap rings without visible grain.
    const rot = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).mul(0.5);
    const s = float(6.2832).div(max(o.blades, 1));
    Loop(BOKEH_TAPS, ({ i }) => {
      const k = float(i);
      const rk = sqrt(k.add(0.5).div(BOKEH_TAPS));
      const a = k.mul(2.39996).add(rot);
      // Below 2.5 blades the disc stays round.
      const blade = select(o.blades.lessThan(2.5), float(1), cos(s.mul(0.5)).div(cos(mod(a, s).sub(s.mul(0.5)))));
      const tuv = uvN.add(vec2(cos(a), sin(a)).mul(rk.mul(blade)).mul(rad));
      const c = tex.sample(tuv).rgb;
      const hot = max(max(c.r, max(c.g, c.b)).sub(o.hotT), 0);
      let w = hot.mul(hot).mul(o.hotW).add(1).mul(mix(float(1), smoothstep(0.7, 1, rk).mul(1.6).add(0.4), o.rim));
      if (o.weightAt) w = w.mul(o.weightAt(tuv, rk));
      acc.addAssign(c.mul(w));
      ws.addAssign(w);
    });
    return acc.div(max(ws, 1e-4));
  })();
}

export type Bokeh = {
  /** The pipeline that draws the frame. */
  pipe: any;
  /** Sets DEV_ROWS.bokeh knobs, plus show (0 frame, 1 blur map) and cut (the clean share, left). */
  set(k: Knobs): void;
  /** Draws one frame. */
  render(): void;
  /** Sets the frame's width over height. */
  aspect(a: number): void;
  dispose(): void;
};

/** Builds the depth bokeh pass over a scene. */
export function makeBokeh(T: any, G: any, renderer: any, scene: any, camera: any): Bokeh {
  const { pass, rtt, uniform, vec2, vec3, vec4, float, abs, max, mix, step, saturate, smoothstep, screenUV, perspectiveDepthToViewZ } = T;
  const k: Knobs = Object.fromEntries(DEV_ROWS.bokeh.rows.map(r => [r[0], r[5]]));
  const u: Record<string, any> = Object.fromEntries(Object.entries(k).map(([n, v]) => [n, uniform(v)]));
  const show = uniform(0), cut = uniform(0), asp = uniform(16 / 9);
  const near = uniform(camera.near), far = uniform(camera.far);

  const beauty = pass(scene, camera);
  const color = beauty.getTextureNode();
  const depth = beauty.getTextureNode('depth');
  // The blur share at a uv: 0 at Focus, 1 at Range metres off it.
  const cocAt = (uvN: any) => saturate(abs(perspectiveDepthToViewZ(depth.sample(uvN).r, near, far).negate().sub(u.focus)).div(max(u.range, 0.01)));
  const coc = cocAt(screenUV);
  const rad = vec2(u.radius.div(asp), u.radius).mul(coc);
  // A tap counts where its own disc would reach the centre.
  const weightAt = (tuv: any, rk: any) => mix(float(1), saturate(cocAt(tuv).sub(rk.mul(coc)).mul(8).div(max(coc, 0.01)).add(1)), u.edge);
  const gather = bokehGather(T, color, screenUV, rad, { blades: u.blades, hotT: u.hotT, hotW: u.hotW, rim: u.rim, weightAt });
  const blurT = rtt(gather, null, null, { resolutionScale: k.res });
  const sharp = color.sample(screenUV).rgb;
  const frame = mix(sharp, blurT.sample(screenUV).rgb, smoothstep(0.02, 0.25, coc));
  const shown = mix(frame, vec3(coc), step(0.5, show));
  const pipe = new G.RenderPipeline(renderer, vec4(mix(shown, sharp, step(screenUV.x, cut)), 1));

  return {
    pipe,
    set(next) {
      for (const [n, v] of Object.entries(next)) {
        if (typeof v !== 'number') continue;
        if (u[n]) { u[n].value = v; k[n] = v; }
        if (n === 'res') blurT.setResolutionScale(v);
      }
      if (typeof next.show === 'number') show.value = next.show;
      if (typeof next.cut === 'number') cut.value = next.cut;
    },
    render() {
      near.value = camera.near;
      far.value = camera.far;
      pipe.render();
    },
    aspect(a) { asp.value = a; },
    dispose() { blurT.dispose?.(); beauty.dispose?.(); pipe.dispose?.(); },
  };
}
