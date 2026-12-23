// The briefing's light pass on WebGPU, before the exposure and the film.
// The text is light on the clouds: it takes their relief and their shade.
import type { RenderTarget, Texture, WebGPURenderer } from 'three/webgpu';
import type { BriefLook } from './brief.js';

export function makeTitle(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const { uniform, vec2, vec3, vec4, float, texture, uv, mix, exp, dot, clamp, smoothstep } = T;
  const canvas = document.createElement('canvas');
  const ink = new G.CanvasTexture(canvas);
  ink.flipY = false;
  ink.generateMipmaps = true;
  ink.minFilter = G.LinearMipmapLinearFilter;
  const U = { exp: uniform(1), asp: uniform(1), text: uniform(0), haze: uniform(0), grey: uniform(0), pool: uniform(0), rim: uniform(new G.Vector2()) };
  const p = uv(), e = 0.004;
  const taps = [vec2(0), vec2(e, 0), vec2(-e, 0), vec2(0, e), vec2(0, -e)].map(o => texture(new G.Texture(), p.add(o)));
  const lum = (c: typeof taps[number]) => dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)).mul(U.exp);
  const here = clamp(lum(taps[0]), 0, 1.5);
  // The clouds' slope moves the letters' edges.
  const slope = vec2(lum(taps[1]).sub(lum(taps[2])), lum(taps[3]).sub(lum(taps[4])));
  const at = clamp(p.add(clamp(slope, -1, 1).mul(0.006)), 0, 1);
  // The scene holds its south row first; the canvas holds its north.
  const q = vec2(at.x, float(1).sub(at.y));
  const letters = texture(ink, q, 1).r.mul(U.text);
  const spill = texture(ink, q, 4).r.add(texture(ink, q, 6).r).mul(0.5).mul(U.text);
  const d = p.sub(U.rim).mul(vec2(U.asp, 1));
  // The pool falls off from the mark, and the shade in it deepens.
  const fall = mix(1, exp(dot(d, d).mul(-5)).mul(0.94).add(0.06), U.pool);
  const relief = smoothstep(0.1, 0.62, here);
  const pool = fall.mul(mix(1, relief.mul(0.9).add(0.1), U.pool));
  const grey = mix(taps[0].rgb, vec3(dot(taps[0].rgb, vec3(0.2126, 0.7152, 0.0722))).mul(vec3(1.03, 1, 0.94)), U.grey).mul(pool);
  const bone = vec3(1, 0.95, 0.86);
  // Lit cloud answers most; the night side keeps a low floor.
  const answer = fall.mul(relief.mul(0.6).add(here.mul(0.7)));
  const lit = bone.mul(letters.mul(answer.add(0.09)).add(spill.mul(answer.mul(0.25).add(0.012))));
  // Haze before the lens spreads the rim's light.
  const veil = vec3(0.95, 0.9, 0.82).mul(exp(dot(d, d).mul(-5)).mul(0.6).add(0.12)).mul(U.haze);
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  material.fragmentNode = vec4(grey.add(lit.add(veil).div(U.exp)), taps[0].a);
  const quad = new G.QuadMesh(material);
  let drawn = '';
  return {
    draw(scene: Texture, out: RenderTarget, look: BriefLook, exposure: number, write: (c: HTMLCanvasElement) => void) {
      const { width: w, height: h } = out, k = Math.min(1, 1600 / Math.max(w, h));
      const key = [look.text, w, h].join();
      if (key !== drawn) {
        drawn = key;
        // A new size needs a new texture.
        ink.dispose();
        canvas.width = Math.round(w * k);
        canvas.height = Math.round(h * k);
        write(canvas);
        ink.needsUpdate = true;
      }
      for (const t of taps) t.value = scene;
      U.exp.value = exposure;
      U.asp.value = w / h;
      U.text.value = look.text ? 1 : 0;
      U.haze.value = look.haze;
      U.grey.value = look.grey;
      U.pool.value = look.pool;
      U.rim.value.set(0.5 + 0.5 * look.rim[0], 0.5 + 0.5 * look.rim[1]);
      renderer.setRenderTarget(out);
      quad.render(renderer);
    },
    dispose() { material.dispose(); ink.dispose(); },
  };
}
