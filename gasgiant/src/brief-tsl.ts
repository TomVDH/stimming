// The briefing's board on WebGPU, before the exposure and the film.
// Each still is graded and filtered once, then it stays in its cell.
import type { RenderTarget, Texture, WebGPURenderer } from 'three/webgpu';
import { makeBand } from '../../shared/probecam-tsl.js';
import { bandFlat, bandUniforms, probeBand } from '../../shared/probecam.js';
import type { BriefLook } from './brief.js';

export function makeTitle(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const { uniform, vec2, vec3, vec4, float, texture, uv, mix, exp, log, pow, dot, clamp, smoothstep, floor, fract, sin, step, length, Fn, Discard } = T;
  const U = { exp: uniform(1), asp: uniform(1), high: uniform(1), haze: uniform(0), grey: uniform(0), pool: uniform(0), ring: uniform(0),
    rim: uniform(new G.Vector2()), cell: uniform(new G.Vector4()), size: uniform(new G.Vector2()), fresh: uniform(0), tear: uniform(0), tick: uniform(0) };
  const band = makeBand(T, G), v = uv();

  // The still. The scene fills the frame, so the cell shrinks it: four taps smooth it.
  const p = v.sub(U.cell.xy).div(U.cell.zw), e = vec2(0.25).div(U.cell.zw.mul(U.size));
  const taps = [vec2(1, 1), vec2(-1, 1), vec2(1, -1), vec2(-1, -1)].map(o => texture(new G.Texture(), clamp(p.add(e.mul(o)), 0, 1)));
  const scene = taps[0].rgb.add(taps[1].rgb).add(taps[2].rgb).add(taps[3].rgb).mul(0.25);
  const grey = vec3(dot(scene, vec3(0.2126, 0.7152, 0.0722)));
  const d = p.sub(U.rim).mul(vec2(U.asp, 1));
  // The pool falls off from the mark, and the shade in it deepens.
  const relief = smoothstep(0.1, 0.62, clamp(grey.r.mul(U.exp), 0, 1.5));
  const pool = mix(1, exp(dot(d, d).mul(-4)).mul(0.9).add(0.1).mul(relief.mul(0.8).add(0.2)), U.pool);
  const graded = mix(scene, grey.mul(vec3(1.03, 1, 0.94)), U.grey).mul(pool);
  // Haze before the lens spreads the rim's light.
  const veil = vec3(0.95, 0.9, 0.82).mul(exp(dot(d, d).mul(-5)).mul(0.6).add(0.12)).mul(U.haze);
  // The band weighs display light.
  const picture = band.node(pow(float(1).sub(exp(graded.mul(U.exp).add(veil).negate())), vec3(1 / 2.2)));
  // A thin ring marks the storm. It keeps one width in every cell.
  const off = length(d).mul(2).sub(U.ring).abs().mul(U.high).mul(0.5);
  const ring = float(1).sub(smoothstep(0.7, 1.7, off)).mul(step(0.001, U.ring)).mul(0.85);
  const marked = mix(picture, vec3(0.9, 0.87, 0.8), ring);
  // A dark line parts the cells.
  const edge = p.min(vec2(1).sub(p)).mul(U.cell.zw).mul(U.size), inside = step(1.5, edge.x.min(edge.y));
  const lay = new G.NodeMaterial();
  lay.depthTest = lay.depthWrite = false;
  lay.fragmentNode = Fn(() => {
    Discard(p.x.lessThan(0).or(p.x.greaterThan(1)).or(p.y.lessThan(0)).or(p.y.greaterThan(1)).and(U.fresh.lessThan(0.5)));
    return vec4(marked.mul(inside), 1);
  })();

  // The board. A tear moves a few uneven rows of it.
  const hash = (n: ReturnType<typeof float>, k: number) => fract(sin(n.mul(12.9898).add(U.tick.mul(78.233)).add(k)).mul(43758.5453));
  const row = floor(v.y.mul(11).add(sin(v.y.mul(23).add(U.tick)).mul(0.8)));
  const slip = step(0.6, hash(row, 1)).mul(hash(row, 2).sub(0.5)).mul(0.09).mul(U.tear);
  const board = new G.RenderTarget(1, 1, { type: G.HalfFloatType, depthBuffer: false });
  const sheet = texture(board.texture, v.add(vec2(slip, 0)));
  const show = new G.NodeMaterial();
  show.depthTest = show.depthWrite = false;
  // The exposure pass makes display light again.
  const seen = pow(clamp(sheet.rgb, 0, 0.995), vec3(2.2));
  show.fragmentNode = vec4(log(float(1).sub(seen)).negate().div(U.exp), 1);
  const laid = new G.QuadMesh(lay), shown = new G.QuadMesh(show);
  let filter = '';
  band.set(null);
  return {
    draw(source: Texture, out: RenderTarget, look: BriefLook, exposure: number) {
      const { width: w, height: h } = out, [, , cw, ch] = look.cell;
      if (board.width !== w || board.height !== h) board.setSize(w, h);
      if (look.band !== filter) {
        filter = look.band;
        const b = probeBand(filter);
        // A single band comes out grey, so its own hue tints it.
        band.set(b ? bandUniforms(b, { ...bandFlat(b), tint: b.w ? 0.8 : 0 }) : null);
      }
      for (const tap of taps) tap.value = source;
      U.cell.value.fromArray(look.cell);
      U.size.value.set(w, h);
      U.fresh.value = look.fresh ? 1 : 0;
      U.tear.value = look.tear;
      U.tick.value = look.tick % 97;
      U.exp.value = exposure;
      U.asp.value = w * cw / (h * ch);
      U.high.value = h * ch;
      U.ring.value = look.ring;
      U.haze.value = look.haze;
      U.grey.value = look.grey;
      U.pool.value = look.pool;
      U.rim.value.set(0.5 + 0.5 * look.rim[0], 0.5 + 0.5 * look.rim[1]);
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(board);
      laid.render(renderer);
      renderer.autoClear = clear;
      renderer.setRenderTarget(out);
      shown.render(renderer);
    },
    dispose() { lay.dispose(); show.dispose(); board.dispose(); },
  };
}
