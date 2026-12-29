// The briefing's old photographs of the star, on WebGPU: a sky survey's negative, a grainy print, an early digital picture.
// Every star keeps its place in all three. Only the planet's star moves.
import type { RenderTarget, WebGPURenderer } from 'three/webgpu';
import { h13, vn } from '../../shared/star/noise.js';
import type { BriefPhoto } from './brief.js';
import { HOME, SPAN, TALL, makeNotes } from './notes.js';
import { makePages } from './pages.js';
import { REEL_H, REEL_W, makeReel } from './reel.js';

// One frame height holds TALL dots. Star widths count in dots, and CELLS cells hold one star at most.
const CELLS = 18, FILL = 0.45;
// Per photograph: a star's width and light.
const WIDTH = [1.5, 1.15, 1], LIGHT = [1, 0.9, 1.1];
// The pictures of 1957 come from six places: a brown print, glass, a warm print, old film, a toned copy, green glass.
// `positive`: the sky is dark. `soak`: what the pen's ink takes from the light, or its own light on a dark picture.
const SOURCES = [
  { positive: 1, tint: [1.3, 0.94, 0.58], soak: [0.66, 0.6, 0.48], wide: 1.05, fog: 1.9 },
  { positive: 0, tint: [1, 1, 1], soak: [3, 2.7, 2.3], wide: 1, fog: 1 },
  { positive: 1, tint: [1.2, 0.98, 0.7], soak: [0.5, 0.48, 0.42], wide: 0.85, fog: 1.4 },
  { positive: 0, tint: [1.12, 1, 0.66], soak: [2.5, 2, 1.3], wide: 1.15, fog: 2.2 },
  { positive: 1, tint: [0.72, 0.96, 1.2], soak: [0.42, 0.45, 0.47], wide: 0.9, fog: 1 },
  { positive: 0, tint: [0.86, 1.04, 0.92], soak: [2.9, 2.8, 2.4], wide: 0.95, fog: 1.6 },
];

export function makePhoto(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const { uniform, float, vec2, vec3, vec4, texture, Fn, uv, mix, exp, abs, dot, floor, length, max, step, smoothstep } = T;
  const U = { asp: uniform(1), kind: uniform(0), wide: uniform(1), light: uniform(1), glow: uniform(0), fade: uniform(1), at: uniform(new G.Vector2()), plate: uniform(0), lamp: uniform(new G.Vector4(0.68, 0.3, 0.62, 0.68)), floor: uniform(0.08),
    positive: uniform(0), tint: uniform(new G.Vector3(1, 1, 1)), soak: uniform(new G.Vector3(2, 2, 2)), haze: uniform(1) };
  const notes = makeNotes(G), pages = makePages(T, G, renderer);
  // The marks on the picture: plain ink, red pen, the film's black edge.
  const marks = (q: any) => texture(notes.map, vec2(q.x.div(SPAN), q.y).add(0.5)).rgb.mul(step(abs(q.x), SPAN / 2));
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
    // Each exposure is a new plate, with its own fog.
    const fog = vn(vec3(q.mul(4).add(9), U.plate.mul(3.1).add(2.5))), fine = vn(vec3(q.mul(14).add(9), U.plate.mul(3.1).add(7.5)));
    const mark = marks(q).toVar();
    // The negative: starlight blackens a plate on a dim light table.
    const base = fog.mul(0.07).add(fine.mul(0.03)).mul(U.haze).add(0.5).sub(length(q.mul(vec2(1 / 1.6, 0.8))).mul(1.5).pow(3).mul(0.13));
    // The surface's tooth takes the pen unevenly, and the red soaks out round its stroke.
    const tooth = vn(vec3(q.mul(210), U.plate.add(4))).mul(0.6).add(vn(vec3(q.mul(38), U.plate.add(8))).mul(0.6)).toVar();
    const bled = texture(notes.map, vec2(q.x.div(SPAN), q.y).add(0.5)).level(float(3)).g.mul(step(abs(q.x), SPAN / 2));
    const red = mark.g.mul(tooth.add(0.32)).add(bled.mul(0.22)).toVar(), pen = mark.r.mul(tooth.mul(0.45).add(0.7)).toVar();
    // Ink on a clear picture stains its light, so the stars and the fog show through.
    const clear = U.tint.mul(base.mul(0.4)).mul(exp(light.mul(-1.7))).mul(exp(U.soak.mul(pen).add(vec3(0.4, 2.5, 2.2).mul(red)).negate()));
    // White ink and red wax lie on a dark print, and they take its lamp.
    const dark = U.tint.mul(fog.mul(0.016).mul(U.haze).add(0.014).add(fine.mul(0.008)).add(exp(light.mul(-1.5)).oneMinus().mul(0.56)));
    const survey = mix(clear, mix(mix(dark, U.soak, pen.mul(0.8).min(1)), vec3(0.56, 0.062, 0.042), red.mul(0.85).min(0.92)), U.positive);
    // The print: the mirror's struts draw a cross on the bright star.
    const arm = (across: any, along: any) => exp(abs(across).div(-1.1)).mul(exp(abs(along).div(U.glow.mul(8).add(24)).negate()));
    const cross = arm(dots.x, dots.y).add(arm(dots.y, dots.x)).mul(0.75);
    const print = fog.mul(0.03).add(0.02).add(exp(light.add(cross).mul(-1.5)).oneMinus().mul(0.62)).mul(mark.b.mul(-0.92).add(1)).max(mark.r.mul(0.42));
    // The chip: the star's full pixels bleed down their column.
    const bleed = step(abs(dots.x), 2).mul(step(dots.y, 4)).mul(exp(dots.y.min(0).div(160))).mul(U.glow.mul(0.2).add(0.22));
    const chip = exp(light.mul(-2.2)).oneMinus().mul(0.62).add(0.014).add(bleed.mul(0.7));
    const pick = mix(mix(survey, vec3(print), step(0.5, U.kind)), vec3(chip), step(1.5, U.kind));
    return vec4(pick.clamp(0, 1).pow(vec3(1 / 2.2)), 1);
  });
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  material.fragmentNode = picture();
  const quad = new G.QuadMesh(material);
  // The digital picture's pixels are too large for its data, so the data lies over it.
  const ink = new G.NodeMaterial();
  ink.depthTest = ink.depthWrite = false;
  ink.transparent = true;
  ink.fragmentNode = Fn(() => {
    const mark = marks(uv().sub(0.5).mul(vec2(U.asp, -1))).toVar(), text = mark.r.mul(0.5).toVar(), over = max(text, mark.b.mul(0.9));
    return vec4(vec3(0.86, 0.93, 0.95).mul(text.div(over.max(0.001))), over);
  })();
  const over = new G.QuadMesh(ink);
  // One lamp lights a paper from the upper right.
  const veil = new G.NodeMaterial();
  veil.depthTest = veil.depthWrite = false;
  veil.transparent = true;
  veil.fragmentNode = Fn(() => {
    const far = uv().sub(U.lamp.xy).div(U.lamp.zw);
    return vec4(0, 0, 0, exp(dot(far, far).mul(-0.75)).mul(0.86).add(U.floor).oneMinus());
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
    // The lamp flickers, and the old stock is dark at its corners.
    const lamp = h13(vec3(U.plate, 3, 9)).sub(0.5).mul(0.07).add(1), corner = length(at.sub(0.5)).mul(1.25).pow(3).mul(0.6).oneMinus();
    // Two scratches run down the film. Each one breaks and drifts.
    const line = (home: number, seed: number) => {
      const away = abs(at.x.sub(home).sub(vn(vec3(U.plate.mul(0.13), seed, 1)).mul(0.012))).mul(1400);
      return smoothstep(1.6, 0.3, away).mul(smoothstep(0.45, 0.7, vn(vec3(at.y.mul(3), U.plate.mul(0.37), seed))));
    };
    const film = smoothstep(0.02, 1.02, tone.pow(0.8)).mul(lamp).mul(corner).add(line(0.71, 4).mul(0.16)).sub(line(0.23, 8).mul(0.14));
    return vec4(vec3(film.clamp(0, 1).mul(U.fade)), 1);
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
    draw(out: RenderTarget, { kind, n, shift, home, glow, page, film, pace }: BriefPhoto) {
      U.asp.value = out.width / out.height;
      if (page) {
        const { how } = page;
        pages.draw(out, page.id, page.k, how);
        // Beside the text the lamp's light ends.
        U.lamp.value.fromArray(how === 1 ? [0.78, 0.4, 0.26, 0.56] : how === 3 ? [0.72, 0.48, 0.42, 0.7] : [0.68, 0.3, 0.62, 0.68]);
        U.floor.value = how > 0 && how < 4 ? 0 : 0.08;
        return lay(out, dusk);
      }
      if (film != null) {
        // Without the film, the last paper stays on show.
        if (!reel.show(film, pace)) return pages.draw(out, 6, 1);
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
      const from = SOURCES[kind ? 0 : n];
      U.wide.value = WIDTH[kind] * from.wide;
      U.positive.value = from.positive;
      U.tint.value.fromArray(from.tint);
      U.soak.value.fromArray(from.soak);
      U.haze.value = from.fog;
      U.light.value = LIGHT[kind];
      U.glow.value = glow;
      U.at.value.set(HOME[0] + shift / TALL, HOME[1]);
      renderer.setRenderTarget(out);
      quad.render(renderer);
    },
    /** Draws the digital picture's data over the finished picture. */
    caption(out: RenderTarget | null) { lay(out, over); },
  };
}
