// The briefing's light on WebGPU, before the exposure and the film: grade, light pool, haze and tear.
import type { RenderTarget, Texture, WebGPURenderer } from 'three/webgpu';
import type { BriefLook } from './brief.js';

export function makeTitle(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const { uniform, vec2, vec3, vec4, float, texture, uv, mix, exp, dot, clamp, smoothstep, floor, fract, sin, step } = T;
  const U = { exp: uniform(1), asp: uniform(1), haze: uniform(0), grey: uniform(0), pool: uniform(0),
    rim: uniform(new G.Vector2()), tear: uniform(0), tick: uniform(0) };
  // A tear moves a few uneven rows.
  const v = uv(), hash = (n: ReturnType<typeof float>, k: number) => fract(sin(n.mul(12.9898).add(U.tick.mul(78.233)).add(k)).mul(43758.5453));
  const row = floor(v.y.mul(11).add(sin(v.y.mul(23).add(U.tick)).mul(0.8)));
  const slip = step(0.6, hash(row, 1)).mul(hash(row, 2).sub(0.5)).mul(0.09).mul(U.tear);
  const p = v.add(vec2(slip, 0)), source = texture(new G.Texture(), clamp(p, 0, 1));
  const grey = vec3(dot(source.rgb, vec3(0.2126, 0.7152, 0.0722)));
  const d = p.sub(U.rim).mul(vec2(U.asp, 1));
  // The pool falls off from the mark, and the shade in it deepens.
  const relief = smoothstep(0.1, 0.62, clamp(grey.r.mul(U.exp), 0, 1.5));
  const pool = mix(1, exp(dot(d, d).mul(-4)).mul(0.9).add(0.1).mul(relief.mul(0.8).add(0.2)), U.pool);
  const graded = mix(source.rgb, grey.mul(vec3(1.03, 1, 0.94)), U.grey).mul(pool);
  // Haze before the lens spreads the rim's light.
  const veil = vec3(0.95, 0.9, 0.82).mul(exp(dot(d, d).mul(-5)).mul(0.6).add(0.12)).mul(U.haze);
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  // The exposure pass follows, so the haze divides by it.
  material.fragmentNode = vec4(graded.add(veil.div(U.exp)), 1);
  const quad = new G.QuadMesh(material);
  return {
    draw(from: Texture, out: RenderTarget, look: BriefLook, exposure: number) {
      source.value = from;
      U.exp.value = exposure;
      U.asp.value = out.width / out.height;
      U.haze.value = look.haze;
      U.grey.value = look.grey;
      U.pool.value = look.pool;
      U.rim.value.set(0.5 + 0.5 * look.rim[0], 0.5 + 0.5 * look.rim[1]);
      U.tear.value = look.tear;
      U.tick.value = look.tick % 97;
      renderer.setRenderTarget(out);
      quad.render(renderer);
    },
    dispose() { material.dispose(); },
  };
}
