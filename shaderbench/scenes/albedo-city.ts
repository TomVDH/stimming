// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Albedo's white city for WebGPURenderer: the toy's day material as nodes.
// Light is linear here, with no tone curve; the toy writes display values.
import { BufferAttribute, Color, DoubleSide, FrontSide, Mesh, NodeMaterial, SRGBColorSpace } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { makeEdgeCity } from '../../shared/edgecity/city.js';
import { landGeometry, onIsland, streetsOnIsland } from './island.js';

const { Discard, Fn, If, abs, attribute, clamp, dot, exp, float, floor, fract, fwidth, length, max, min, mix, mod, normalize, positionWorld, pow, reflect, select, sin, smoothstep, step, varying, vec2, vec3, vec4 } = TSL;

// A colour as the eye names it, in linear light.
const srgb = (r, g, b) => { const c = new Color().setRGB(r, g, b, SRGBColorSpace); return vec3(c.r, c.g, c.b); };
const h2 = p => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));

/** How much air lies from the eye to P: an exponential layer H metres high. */
export const airTo = (P, cam, H) => {
  const dh = P.y.sub(cam.y), flat = abs(dh).lessThan(1), d = select(flat, 1, dh);
  const scale = float(H).negate(), e0 = exp(cam.y.div(scale));
  return length(P.sub(cam)).mul(select(flat, e0, e0.sub(exp(P.y.div(scale))).mul(H).div(d)));
};

/**
 * Builds the city and its land.
 * w gives the world: cam, keyD, keyC, fill(N), bounce, lampK, px, skyAt(dir), hazeAt(dir, clear), clear(P), shade(P).
 * The alpha carries the distance in km, for the light shafts.
 */
export function makeCity(w, streets) {
  const kept = [], keep = o => { kept.push(o); return o; };
  const city = makeEdgeCity({ uFogC: {}, uSky: {}, uCam: {} }, keep, {
    seed: 2207, land: onIsland, cores: [[6400, 1100, 1500, 1000], [8200, 4600, 1300, 560]], megas: 4, megaCone: [-0.3, 0.55],
    streets: streets && streetsOnIsland(streets),
  });

  const aCol = attribute('aCol', 'vec4'), aInfo = attribute('aInfo', 'vec3'), aNrm = attribute('aNrm', 'vec4').xyz;
  // A strut or a lamp thinner than a pixel swells to one, and dims to match.
  const P0 = attribute('position', 'vec3'), px = w.px.mul(0.55).mul(length(P0.sub(w.cam)));
  const swollen = P0.add(aNrm.mul(select(aInfo.x.greaterThan(0), max(px.sub(aInfo.x), 0), 0)));
  const cover = varying(select(aInfo.x.greaterThan(0), clamp(aInfo.x.div(px), 0, 1), 1));
  const vN = varying(aNrm), vCol = varying(aCol), vInfo = varying(aInfo);

  const SODIUM = srgb(1, 0.72, 0.4);
  const ACCENTS = [srgb(0.95, 0.5, 0.12), srgb(0.16, 0.42, 0.86), srgb(1, 0.72, 0.1), srgb(0.84, 0.16, 0.1)];

  const shade = Fn(() => {
    const kind = floor(vCol.a.mul(4.05).add(0.5)).toVar();
    const lamp = kind.greaterThan(2.5).and(kind.lessThan(3.5));
    // A lamp shows only once lit; by day a swollen far lamp reads as a grey dot.
    Discard(lamp.and(w.lampK.lessThan(0.05)));
    const P = positionWorld, toP = P.sub(w.cam), V = normalize(toP).toVar();
    // Opposite box faces share their winding. Face the normal toward the eye.
    const N = normalize(vN).mul(select(dot(vN, V).greaterThan(0), -1, 1)).toVar();
    const sun = w.shade(P, N).toVar();
    // The street screens the sky. Only the roofs see the full upper hemisphere.
    const open = smoothstep(-10, 180, P.y).mul(0.55).add(0.45);
    const lit = w.keyC.mul(max(dot(N, w.keyD), 0)).mul(sun)
      .add(w.fill(N).mul(max(N.y, 0).mul(0.65).add(0.35)).mul(open))
      // A wall sees a narrow strip of sunlit pavement. Recesses see less.
      .add(w.bounce.mul(float(1).sub(N.y)).mul(sun.mul(0.12).add(0.09))).toVar();
    // Every part goes white; the bench colour keeps a faint tone.
    const tone = dot(vCol.rgb, vec3(0.299, 0.587, 0.114));
    const c = mix(vec3(0.56), vec3(0.8), smoothstep(0.1, 0.7, tone)).mul(lit).toVar();
    // Accents: two building tones in eleven take a strong flat colour.
    const t = floor(select(kind.lessThan(0.5), vCol.r, vCol.g).mul(255).add(0.5)).toVar(), m = mod(t, 11);
    const accent = kind.lessThan(1.5).and(t.greaterThan(200)).and(m.lessThan(0.5).or(abs(m.sub(6)).lessThan(0.5))).toVar();
    const k = mod(t.div(11), 4);
    const acc = select(k.lessThan(0.5), ACCENTS[0], select(k.lessThan(1.5), ACCENTS[1], select(k.lessThan(2.5), ACCENTS[2], ACCENTS[3]))).toVar();
    // A shaded face takes half the sky's blue, so a yellow stays yellow.
    const grey = vec3(dot(lit, vec3(0.2126, 0.7152, 0.0722)));
    If(accent, () => { c.assign(acc.mul(mix(grey, lit, 0.5))); });
    // At night the streets light the lower walls; the glow fades with height.
    const em = SODIUM.mul(w.lampK).mul(0.02).mul(exp(max(P.y.sub(3), 0).div(-40))).mul(float(1).sub(max(N.y, 0))).toVar();
    If(lamp, () => {
      // A far lamp keeps a floor of light, so it reads as a point.
      c.assign(vec3(0));
      // The vertex colour names the lamp; sodium carries 0.62 in red.
      em.assign(vCol.rgb.div(0.6235).mul(6).mul(w.lampK).mul(max(cover.mul(cover), 0.22)));
    }).ElseIf(kind.greaterThan(3.5), () => {
      // A street: pale concrete and a white dashed line.
      const dash = step(abs(vInfo.y), 0.3).mul(step(fract(vInfo.z.div(14)), 0.4));
      c.assign(mix(vec3(0.3), vec3(0.76), dash).mul(lit));
      // At night a sodium pool lies under each lamp, 30 m apart.
      const off = fract(vInfo.z.div(30)).sub(0.5).mul(30);
      em.assign(SODIUM.mul(w.lampK).mul(exp(off.mul(off).div(-45)).mul(0.22).add(0.02)));
    }).ElseIf(kind.greaterThan(1.5), () => {
      // Sheeting: white cloth; each slab edge draws a faint line.
      c.assign(vec3(0.72).mul(lit).mul(step(0.14, fract(P.y.div(3.6))).mul(0.15).add(0.85)));
    }).ElseIf(kind.greaterThan(0.5).and(abs(N.y).lessThan(0.5)), () => {
      // Ribbon windows, with white bands between; full glazing keeps thin mullions.
      const glazed = floor(vCol.r.mul(255).add(0.5)).equal(2);
      const g = vec2(vInfo.y.div(select(glazed, 1.5, 3)), vInfo.z.div(3.6)).toVar(), f = fract(g), fw = fwidth(g);
      const ribbon = step(0.04, f.x).mul(step(f.x, 0.96)).mul(step(0.42, f.y)).mul(step(f.y, 0.88));
      const wall = step(0.05, f.x).mul(step(f.x, 0.95)).mul(step(0.08, f.y)).mul(step(f.y, 0.96));
      const sharp = clamp(float(1.6).sub(max(fw.x, fw.y).mul(2.4)), 0, 1).toVar();
      // Far off, the grid goes to its mean.
      const pane = mix(select(glazed, 0.8, 0.42), select(glazed, wall, ribbon), sharp).toVar();
      // No pane hangs quite true: each one tips the sky a little.
      const tip = vec2(h2(floor(g).add(t)), h2(floor(g).add(t).add(17))).sub(0.5).mul(0.03).mul(sharp);
      const Rr = reflect(V, normalize(N.add(vec3(tip.x, tip.y, tip.x.negate())))).toVar();
      const fres = pow(float(1).sub(max(dot(N, V.negate()), 0)), 5).mul(0.88).add(0.12);
      // A pane that looks down mirrors the white streets.
      const seen = mix(w.bounce.mul(0.6), w.skyAt(normalize(vec3(Rr.x, max(Rr.y, 0.004), Rr.z))), smoothstep(-0.08, 0.02, Rr.y));
      // The low sun flashes in the panes that face it.
      const flash = w.keyC.mul(exp(float(1).sub(dot(Rr, w.keyD)).mul(-2600)).mul(40)).mul(sun);
      const glass = seen.mul(vec3(0.82, 0.95, 1)).mul(fres.mul(0.76).add(0.12)).add(flash.mul(fres)).toVar();
      If(accent, () => { glass.assign(mix(acc.mul(dot(glass, vec3(0.2126, 0.7152, 0.0722))).mul(1.6), glass, fres.mul(0.5))); });
      // At night the glass shows dark rooms, so lit rooms stand out.
      glass.mulAssign(mix(1, 0.4, w.lampK));
      c.assign(mix(c, glass, pane));
      // At night a hash lights a share of rooms, 3 m wide and one floor high.
      const rg = vec2(vInfo.y.div(3), vInfo.z.div(3.6)).toVar(), rw = fwidth(rg);
      const r = h2(floor(rg).add(vCol.g.mul(31))), share = h2(vec2(t, 7)).mul(0.14).add(0.06);
      const room = mix(srgb(1, 0.76, 0.48), srgb(0.8, 0.9, 1), step(0.875, fract(r.mul(7.3))));
      // Past three rooms a pixel the points give way to their mean.
      const fine = clamp(float(4).sub(max(rw.x, rw.y)), 0, 1);
      em.addAssign(room.mul(0.8).mul(w.lampK).mul(mix(share.mul(0.6), step(float(1).sub(share), r).mul(mix(0.6, pane, fine)), fine)));
    });
    // The haze takes the sky's own light, low on the same bearing.
    const clear = w.clear(P).toVar(), fogC = w.hazeAt(V, clear).toVar();
    // Lights shine through the haze better than lit walls do.
    const col = mix(fogC, c, clear).add(em.mul(clear.mul(0.8).add(0.2)));
    // A swollen strut fades toward the haze behind it; a lamp keeps its floor.
    return vec4(mix(fogC, col, select(lamp, 1, cover)), length(toP).div(1000));
  });

  const material = side => {
    const m = keep(new NodeMaterial());
    m.positionNode = swollen;
    m.fragmentNode = shade();
    m.side = side;
    return m;
  };
  const mat = material(DoubleSide);
  // The land is one-sided: a mirror under the water never shows its underside.
  const landMat = material(FrontSide);
  for (const g of landGeometry()) city.group.add(new Mesh(keep(g), landMat));
  for (const m of city.group.children) {
    if (m.material !== landMat) m.material = mat;
    m.onBeforeRender = () => {};
    // WebGPU reads a vertex part in steps of four bytes: a normal takes a fourth.
    const g = m.geometry, n = g.attributes.normal, out = new Int8Array(n.count * 4), k = n.array instanceof Int8Array ? 1 : 127;
    for (let i = 0; i < n.count; i++) for (let j = 0; j < 3; j++) out[i * 4 + j] = Math.round(n.array[i * 3 + j] * k);
    g.setAttribute('aNrm', new BufferAttribute(out, 4, true));
    g.deleteAttribute('normal');
  }
  return { group: city.group, tris: city.tris, lantern: city.lantern, dispose: () => kept.splice(0).forEach(o => o.dispose()) };
}
