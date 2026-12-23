// The briefing's three old photographs of the star, on WebGPU: a sky survey's negative, a grainy print, an early digital picture.
// Every star keeps its place in all three. Only the planet's star moves.
import type { RenderTarget, WebGPURenderer } from 'three/webgpu';
import { h13, vn } from '../../shared/star/noise.js';
import type { BriefPhoto } from './brief.js';
import { HOME, SPAN, TALL, makeNotes } from './notes.js';
import { makePages } from './pages.js';
import { REEL_H, REEL_W, makeReel } from './reel.js';
import { makeLetters, type makeWords } from './words.js';

// One frame height holds TALL dots. Star widths count in dots, and CELLS cells hold one star at most.
const CELLS = 18, FILL = 0.45;
// Per photograph: a star's width and light.
const WIDTH = [1.5, 1.15, 1], LIGHT = [1, 0.9, 1.1];

export function makePhoto(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer, words: ReturnType<typeof makeWords>) {
  const { uniform, float, vec2, vec3, vec4, texture, Fn, uv, mix, exp, abs, dot, floor, length, max, step, smoothstep } = T;
  const U = { asp: uniform(1), kind: uniform(0), wide: uniform(1), light: uniform(1), glow: uniform(0), fade: uniform(1), at: uniform(new G.Vector2()), plate: uniform(0), marked: uniform(1) };
  const notes = makeNotes(G), pages = makePages(T, G, renderer);
  // The marks on the picture: plain ink, red pen, the film's black edge.
  const marks = (q: any) => texture(notes.map, vec2(q.x.div(SPAN), q.y).add(0.5)).rgb.mul(step(abs(q.x), SPAN / 2));
  const letters = makeLetters(T, G, words, vec2(uv().x, uv().y.oneMinus()));
  // A star's core and its faint skirt.
  const spot = (d: any, r: any) => {
    const k = dot(d, d).div(r.mul(r)).toVar();
    return exp(k.negate()).add(float(0.05).div(k.mul(k).mul(0.2).add(1)).mul(step(k, 25)));
  };
  const picture = Fn(() => {
    // Row zero is the foot of the picture, as in the exposure pass.
    const q = uv().sub(0.5).mul(vec2(U.asp, -1)).toVar(), own = q.sub(U.at).toVar(), dots = own.mul(TALL).toVar();
    const cell = floor(q.mul(CELLS)).toVar(), light = float(0).toVar();
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
      const id = vec3(cell.add(vec2(x + 64, y + 64)), 1).toVar(), size = h13(id.add(vec3(0, 0, 9))).pow(5).toVar();
      const place = cell.add(vec2(x, y)).add(vec2(h13(id.add(vec3(0, 0, 3))), h13(id.add(vec3(0, 0, 6))))).div(CELLS);
      light.addAssign(spot(q.sub(place), U.wide.mul(size.mul(1.5).add(0.7)).div(TALL)).mul(size.mul(1.4).add(0.12)).mul(step(h13(id), FILL)));
    }
    light.mulAssign(U.light);
    light.addAssign(spot(own, U.wide.mul(U.glow.mul(0.3).add(1)).mul(3.4 / TALL)).mul(U.light).mul(U.glow.add(1)).mul(3));
    const { fresh, sharp, halo, year } = letters.cover();
    // The briefing's letters are the brightest thing on the plate.
    const said = exp(sharp.mul(2.4).add(halo.mul(fresh).mul(0.6)).add(year.r.mul(1.7)).negate()).oneMinus().mul(0.88).toVar();
    // Each exposure is a new plate, with its own fog.
    const fog = vn(vec3(q.mul(4).add(9), U.plate.mul(3.1).add(2.5))), fine = vn(vec3(q.mul(14).add(9), U.plate.mul(3.1).add(7.5)));
    const mark = marks(q).toVar();
    // The negative: starlight blackens a plate on a dim light table.
    const base = fog.mul(0.07).add(fine.mul(0.03)).add(0.5).sub(length(q.mul(vec2(1 / 1.6, 0.8))).mul(1.5).pow(3).mul(0.13));
    const negative = base.mul(0.4).mul(exp(light.mul(-1.7))).mul(mark.r.mul(-0.86).add(1));
    // The print: the mirror's struts draw a cross on the bright star.
    const arm = (across: any, along: any) => exp(abs(across).div(-1.1)).mul(exp(abs(along).div(U.glow.mul(8).add(24)).negate()));
    const cross = arm(dots.x, dots.y).add(arm(dots.y, dots.x)).mul(0.75);
    const print = fog.mul(0.03).add(0.02).add(exp(light.add(cross).mul(-1.5)).oneMinus().mul(0.62)).mul(mark.b.mul(-0.92).add(1)).max(mark.r.mul(0.42));
    // The chip: the star's full pixels bleed down their column.
    const bleed = step(abs(dots.x), 2).mul(step(dots.y, 4)).mul(exp(dots.y.min(0).div(160))).mul(U.glow.mul(0.2).add(0.22));
    const chip = exp(light.mul(-2.2)).oneMinus().mul(0.62).add(0.014).add(bleed.mul(0.7));
    const pick = mix(mix(negative, print, step(0.5, U.kind)), chip, step(1.5, U.kind));
    const inked = mix(vec3(pick), vec3(0.36, 0.012, 0.01), mark.g.mul(0.95).mul(step(U.kind, 0.5)));
    // Letters do not go on the digital picture here.
    return vec4(mix(inked, vec3(0.9), said.mul(step(U.kind, 1.5))).clamp(0, 1).pow(vec3(1 / 2.2)), 1);
  });
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  material.fragmentNode = picture();
  const quad = new G.QuadMesh(material);
  // The digital picture's pixels are too large for letters, so they lie over it.
  const ink = new G.NodeMaterial();
  ink.depthTest = ink.depthWrite = false;
  ink.transparent = true;
  ink.fragmentNode = Fn(() => {
    const { fresh, sharp, halo, year } = letters.cover();
    const mark = marks(uv().sub(0.5).mul(vec2(U.asp, -1))).mul(U.marked);
    const text = sharp.mul(0.95).add(halo.mul(fresh).mul(0.2)).add(year.r.mul(0.85)).add(mark.r.mul(0.5)).min(1).toVar(), over = max(text, mark.b.mul(0.9));
    return vec4(vec3(0.86, 0.93, 0.95).mul(text.div(over.max(0.001))), over);
  })();
  const over = new G.QuadMesh(ink);
  // One lamp lights a paper from the upper right. The letters stand where its light falls off, and a tight shade lies round them.
  const veil = new G.NodeMaterial();
  veil.depthTest = veil.depthWrite = false;
  veil.transparent = true;
  veil.fragmentNode = Fn(() => {
    const { fresh, sharp, halo } = letters.cover();
    const text = sharp.mul(0.95).add(halo.mul(fresh).mul(0.2)).min(1).toVar(), far = uv().sub(vec2(0.68, 0.3)).div(vec2(0.62, 0.68)), near = uv().sub(vec2(0.32, 0.75)).div(vec2(0.3, 0.14));
    const clear = exp(dot(far, far).mul(-0.75)).mul(0.86).add(0.08).mul(exp(dot(near, near).pow(1.5).negate()).mul(-0.6).add(1)).mul(halo.mul(fresh.mul(0.3).add(0.7)).min(1).mul(-0.6).add(1));
    const cover = text.oneMinus().mul(clear).oneMinus().toVar();
    return vec4(vec3(0.9).mul(text.div(cover)), cover);
  })();
  const dusk = new G.QuadMesh(veil);
  // The observatory film. Its frame fills the picture, and a narrow picture keeps the dome.
  const reel = makeReel('observatory.mp4'), strip = new G.CanvasTexture(reel.canvas), DOME = 0.34;
  strip.generateMipmaps = false;
  strip.minFilter = G.LinearFilter;
  const cinema = new G.NodeMaterial();
  cinema.depthTest = cinema.depthWrite = false;
  cinema.fragmentNode = Fn(() => {
    const wide = U.asp.div(REEL_W / REEL_H).toVar(), at = uv().toVar();
    const x = mix(at.x.sub(0.5).mul(wide).add(max(wide.mul(0.5), DOME).min(wide.mul(0.5).oneMinus())), at.x, step(1, wide)), y = at.y.sub(0.5).div(wide.max(1)).add(0.5);
    const tone = texture(strip, vec2(x, y.oneMinus())).r;
    const { year } = letters.cover();
    // The lamp flickers, and the old stock is dark at its corners.
    const lamp = h13(vec3(U.plate, 3, 9)).sub(0.5).mul(0.07).add(1), corner = length(at.sub(0.5)).mul(1.25).pow(3).mul(0.6).oneMinus();
    // Two scratches run down the film. Each one breaks and drifts.
    const line = (home: number, seed: number) => {
      const away = abs(at.x.sub(home).sub(vn(vec3(U.plate.mul(0.13), seed, 1)).mul(0.012))).mul(1400);
      return smoothstep(1.6, 0.3, away).mul(smoothstep(0.45, 0.7, vn(vec3(at.y.mul(3), U.plate.mul(0.37), seed))));
    };
    const film = smoothstep(0.02, 1.02, tone.pow(0.8)).mul(lamp).mul(corner).add(line(0.71, 4).mul(0.16)).sub(line(0.23, 8).mul(0.14));
    return vec4(mix(vec3(film.clamp(0, 1)), vec3(0.9), exp(year.r.mul(-1.7)).oneMinus().mul(0.88)).mul(U.fade), 1);
  })();
  const screen = new G.QuadMesh(cinema);
  const lay = (out: RenderTarget | null, sheet: InstanceType<typeof G.QuadMesh>) => {
    renderer.setRenderTarget(out);
    renderer.autoClear = false;
    sheet.render(renderer);
    renderer.autoClear = true;
  };
  return {
    /** Draws a photograph in display colour. The shared probe camera adds the grain and the pixels. */
    draw(out: RenderTarget, { kind, n, shift, home, glow, words: said, year, page, film }: BriefPhoto, bright: number) {
      U.asp.value = out.width / out.height;
      U.marked.value = 1;
      letters.set(said, year, bright, U.asp.value);
      if (page) {
        pages.draw(out, page.id, page.k);
        return lay(out, dusk);
      }
      if (film != null) {
        // Without the film, the last paper stays on show.
        if (!reel.show(film)) return pages.draw(out, 6, 1);
        strip.needsUpdate = true;
        U.plate.value = Math.floor(film * 12);
        // Night falls, and the film ends in black.
        U.fade.value = 1 - G.MathUtils.smoothstep(film, 3.6, 4.2);
        renderer.setRenderTarget(out);
        return screen.render(renderer);
      }
      reel.load();
      notes.show(kind, n, home, U.asp.value);
      U.kind.value = kind;
      U.plate.value = n;
      U.wide.value = WIDTH[kind];
      U.light.value = LIGHT[kind];
      U.glow.value = glow;
      U.at.value.set(HOME[0] + shift / TALL, HOME[1]);
      renderer.setRenderTarget(out);
      quad.render(renderer);
    },
    /** Types the letters on between two exposures. Without `marked`, the caption has no marks. */
    type({ words: said, year }: Pick<BriefPhoto, 'words' | 'year'>, bright: number, asp: number, marked: boolean) {
      U.asp.value = asp;
      U.marked.value = marked ? 1 : 0;
      letters.set(said, year, bright, asp);
    },
    /** Draws the letters over a finished picture. */
    caption(out: RenderTarget | null) { lay(out, over); },
  };
}
