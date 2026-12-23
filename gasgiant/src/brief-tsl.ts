// The briefing's board on WebGPU, before the exposure and the film.
// Each still is graded and filtered once, then it stays in its cell.
import type { RenderTarget, Texture, WebGPURenderer } from 'three/webgpu';
import { makeBand } from '../../shared/probecam-tsl.js';
import { bandFlat, bandUniforms, probeBand } from '../../shared/probecam.js';
import type { BriefLook } from './brief.js';

export function makeTitle(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const { uniform, vec2, vec3, vec4, float, texture, uv, mix, exp, log, pow, dot, clamp, smoothstep, floor, fract, sin, step, length, Fn, Discard } = T;
  const U = { exp: uniform(1), asp: uniform(1), high: uniform(1), haze: uniform(0), grey: uniform(0), pool: uniform(0), ring: uniform(0),
    rim: uniform(new G.Vector2()), cell: uniform(new G.Vector4()), size: uniform(new G.Vector2()), fresh: uniform(0), tear: uniform(0), tick: uniform(0),
    unit: uniform(1), trace: uniform(0), marks: uniform(1), wedge: uniform(0), rows: uniform(4) };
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
  const light = pow(float(1).sub(exp(graded.mul(U.exp).add(veil).negate())), vec3(1 / 2.2));
  // Pixels in the still, from its bottom left. A mark's line is one unit wide.
  const wide = U.asp.mul(U.high), px = p.mul(vec2(wide, U.high));
  const line = (d: ReturnType<typeof float>, w = 0.5) => float(1).sub(smoothstep(U.unit.mul(w), U.unit.mul(w).add(1), d));
  const span = (x: ReturnType<typeof float>, a: number | ReturnType<typeof float>, b: number | ReturnType<typeof float>) => step(a, x).mul(step(x, b));
  // Ten grey steps stand beside a filtered still. The filter colours them too.
  const wx = px.x.sub(U.high.mul(0.05)).div(U.high.mul(0.035)), wy = p.y.sub(0.25).mul(2);
  const wedge = span(wx, 0, 1).mul(span(wy, 0, 1)).mul(U.wedge).mul(U.marks);
  // A dark edge parts the steps from a cloud of the same grey.
  const rim = U.unit.mul(1.5), out = wx.sub(0.5).abs().sub(0.5).mul(U.high.mul(0.035)).max(wy.sub(0.5).abs().sub(0.5).mul(U.high.mul(0.5)));
  const base = mix(light, vec3(0), step(out, rim).mul(U.wedge).mul(U.marks));
  // The band weighs display light.
  const picture = band.node(mix(base, vec3(floor(wy.mul(10)).div(9).mul(0.85)), wedge));
  // Small crosses at even steps, as on a probe camera's plate. The trace clears its own strip.
  const pitch = U.high.div(U.rows), grid = fract(px.sub(vec2(wide, U.high).mul(0.5)).div(pitch)).sub(0.5).abs().mul(pitch);
  const crosses = line(grid.x.min(grid.y)).mul(step(grid.x.max(grid.y), U.unit.mul(6))).mul(0.5)
    .mul(float(1).sub(U.trace.mul(step(p.y, 0.2))));
  // The trace reads the picture row through the mark.
  const row0 = [0, 2].map(o => texture(new G.Texture(), vec2(clamp(p.x.add(U.unit.mul(o).div(wide)), 0, 1), U.rim.y)));
  const [hereY, nextY] = row0.map(t => pow(float(1).sub(exp(dot(t.rgb, vec3(0.2126, 0.7152, 0.0722)).mul(U.exp).negate())), 1 / 2.2).mul(0.13).add(0.105).mul(U.high));
  const slope = nextY.sub(hereY).div(U.unit.mul(2)), within = span(p.x, 0.06, 0.94);
  const curve = line(px.y.sub(hereY).abs().div(slope.mul(slope).add(1).sqrt()), 0.7).mul(within).mul(0.7);
  // The curve's base carries a scale. Each fifth step is longer.
  const cut = p.x.sub(0.06).div(0.88).mul(50), near = floor(cut.add(0.5)), under = U.high.mul(0.1).sub(px.y);
  const long = step(fract(near.div(5).add(0.05)), 0.1).mul(5).add(4).mul(U.unit);
  const scale = line(cut.sub(near).abs().mul(wide.mul(0.88 / 50))).mul(span(under, 0, long)).max(line(under.abs())).mul(within).mul(0.5);
  // Two short lines at the sides show the row that is read.
  const ends = line(px.y.sub(U.rim.y.mul(U.high)).abs()).mul(step(0.965, p.x.sub(0.5).abs().add(0.5))).mul(0.7);
  // A thin ring marks the storm. It keeps one width in every cell.
  const off = length(d).mul(2).sub(U.ring).abs().mul(U.high).mul(0.5);
  const ring = float(1).sub(smoothstep(0.7, 1.7, off)).mul(step(0.001, U.ring)).mul(0.85);
  // Four short lines stand off the ring.
  const arm = d.abs().mul(U.high), reach = length(d).mul(2).sub(U.ring);
  const arms = line(arm.x.min(arm.y)).mul(span(reach, 0.04, 0.13)).mul(step(0.001, U.ring)).mul(0.85);
  const marks = crosses.max(arms).max(curve.max(scale).max(ends).mul(U.trace)).mul(U.marks);
  const marked = mix(picture, vec3(0.9, 0.87, 0.8), ring.max(marks));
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
      for (const tap of [...taps, ...row0]) tap.value = source;
      U.cell.value.fromArray(look.cell);
      U.size.value.set(w, h);
      U.fresh.value = look.fresh ? 1 : 0;
      U.tear.value = look.tear;
      U.tick.value = look.tick % 97;
      U.exp.value = exposure;
      U.asp.value = w * cw / (h * ch);
      U.high.value = h * ch;
      U.ring.value = look.ring;
      U.unit.value = Math.max(1, h / 900);
      // A small cell takes fewer crosses.
      U.rows.value = ch > 0.6 ? 4 : 2;
      U.trace.value = look.trace;
      U.marks.value = look.marks;
      U.wedge.value = look.band ? 1 : 0;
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
