// The briefing's light on WebGPU, before the exposure and the film: grade, light pool, haze and the sun's flare.
import type { RenderTarget, Texture, WebGPURenderer } from 'three/webgpu';
import { makeFlare } from '../../shared/flare-tsl.js';
import type { BriefLook } from './brief.js';

export function makeTitle(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const { uniform, float, vec2, vec3, vec4, texture, Fn, uv, mix, exp, dot, clamp, smoothstep } = T;
  const U = { exp: uniform(1), asp: uniform(1), haze: uniform(0), grey: uniform(0), pool: uniform(0),
    rim: uniform(new G.Vector2()),
    sun: uniform(new G.Vector2()), flare: uniform(new G.Vector4()) };
  const p = uv(), source = texture(new G.Texture(), p);
  const grey = vec3(dot(source.rgb, vec3(0.2126, 0.7152, 0.0722)));
  const d = p.sub(U.rim).mul(vec2(U.asp, 1));
  // The pool falls off from the mark, and the shade in it deepens.
  const relief = smoothstep(0.1, 0.62, clamp(grey.r.mul(U.exp), 0, 1.5));
  const pool = mix(1, exp(dot(d, d).mul(-4)).mul(0.9).add(0.1).mul(relief.mul(0.8).add(0.2)), U.pool);
  const graded = mix(source.rgb, grey.mul(vec3(1.03, 1, 0.94)), U.grey).mul(pool);
  // Haze before the lens spreads the rim's light.
  const veil = vec3(0.95, 0.9, 0.82).mul(exp(dot(d, d).mul(-5)).mul(0.6).add(0.12)).mul(U.haze);
  // The shared flare: a warm anamorphic line, coated ghosts and the aperture's spikes.
  const F = makeFlare(T);
  // The scene draws the disc. WGSL still needs a width above 0 for it.
  const flare = Fn(() => F.lens(p, U.sun, U.asp, vec3(1, 0.86, 0.68), float(1), U.flare.xyz, vec4(0, 0.01, 0, 0), vec4(7, 0.35, 0.5, 0),
    U.flare.w, vec4(150, 0.55, 7, 1), vec4(1, 0.25, 0.5, 1), vec4(1.3, 0, 60, 0.3)))();
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  // The exposure pass follows, so the haze and the flare divide by it.
  material.fragmentNode = vec4(graded.add(veil.add(flare).div(U.exp)), 1);
  const quad = new G.QuadMesh(material);
  return {
    draw(from: Texture, out: RenderTarget, look: BriefLook, exposure: number, flare: number[]) {
      source.value = from;
      U.exp.value = exposure;
      U.asp.value = out.width / out.height;
      U.haze.value = look.haze;
      U.grey.value = look.grey;
      U.pool.value = look.pool;
      U.rim.value.set(0.5 + 0.5 * look.rim[0], 0.5 + 0.5 * look.rim[1]);
      U.sun.value.set(0.5 + 0.5 * look.sun[0], 0.5 + 0.5 * look.sun[1]);
      // A thin sliver still flares.
      const [veil, streak, ghost, spike] = flare.map(k => k * Math.sqrt(look.sun[2]));
      U.flare.value.set(veil, streak, ghost, spike);
      renderer.setRenderTarget(out);
      quad.render(renderer);
    },
    dispose() { material.dispose(); },
  };
}
