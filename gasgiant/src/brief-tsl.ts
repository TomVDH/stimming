// The briefing's light on WebGPU, before the exposure and the film: grade, light pool, haze, and the sun over the planet's rim.
import type { RenderTarget, Texture, WebGPURenderer } from 'three/webgpu';
import { makeFlare } from '../../shared/flare-tsl.js';
import { SUN, type BriefShot } from './brief.js';
import { R } from './world.js';
import { makeWords } from './words.js';

export function makeTitle(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const { uniform, float, vec2, vec3, vec4, texture, Fn, uv, mix, exp, dot, clamp, smoothstep, length, max, normalize, sqrt, fwidth, If } = T;
  const U = { exp: uniform(1), asp: uniform(1), haze: uniform(0), grey: uniform(0), pool: uniform(0),
    rim: uniform(new G.Vector2()),
    sun: uniform(new G.Vector2()), flare: uniform(new G.Vector4()),
    // The eye from the planet's centre, in radii, and its axes.
    crest: uniform(0), eye: uniform(new G.Vector3()), fwd: uniform(new G.Vector3()), right: uniform(new G.Vector3()), up: uniform(new G.Vector3()), ray: uniform(new G.Vector3()),
    // The text's strip, its light and heat, and the storm's share. The flash box; its light and opening, and the text's light.
    strip: uniform(new G.Vector4(0, 0, 1, 1)), ink: uniform(new G.Vector2()), deck: uniform(0), box: uniform(new G.Vector4(0, 0, 1, 1)), gate: uniform(new G.Vector3()) };
  const words = makeWords(G);
  const p = uv(), source = texture(new G.Texture(), p);
  const grey = vec3(dot(source.rgb, vec3(0.2126, 0.7152, 0.0722)));
  const d = p.sub(U.rim).mul(vec2(U.asp, 1));
  // The pool falls off from the mark, and the shade in it deepens.
  const relief = smoothstep(0.1, 0.62, clamp(grey.r.mul(U.exp), 0, 1.5));
  const pool = mix(1, exp(dot(d, d).mul(-4)).mul(0.9).add(0.1).mul(relief.mul(0.8).add(0.2)), U.pool);
  const tone = mix(source.rgb, grey.mul(vec3(1.03, 1, 0.94)), U.grey), graded = tone.mul(pool);
  // Haze before the lens spreads the rim's light.
  const veil = vec3(0.95, 0.9, 0.82).mul(exp(dot(d, d).mul(-5)).mul(0.6).add(0.12)).mul(U.haze);
  // The sun behind the air at the planet's rim, in exposed light.
  const crest = Fn(() => {
    const q = p.mul(2).sub(1), rd = normalize(U.fwd.add(U.right.mul(q.x)).add(U.up.mul(q.y))).toVar();
    // Height over the rim in km, and the angle from the sun.
    const h = length(U.eye.sub(rd.mul(dot(U.eye, rd)))).sub(1).mul(R).toVar(), th = length(rd.sub(U.ray)).toVar();
    const open = smoothstep(fwidth(h).negate(), fwidth(h), h), a = max(h, 0).toVar();
    // Thin air reddens the disc as it sinks.
    const air = exp(vec3(0.5, 1.3, 2.7).mul(exp(a.div(160).negate())).negate());
    const s = clamp(th.div(SUN), 0, 1), edge = max(fwidth(th), float(SUN).mul(0.2));
    const disc = smoothstep(edge.negate(), edge, float(SUN).sub(th)).mul(sqrt(s.mul(s).oneMinus().max(0)).mul(0.65).add(0.35));
    // Forward scatter keeps the rim's light close to the sun.
    const near = exp(th.div(0.018).negate()).add(exp(th.div(0.06).negate()).mul(0.06));
    const glow = vec3(1, 0.6, 0.3).mul(exp(a.div(70).negate())).add(vec3(0.32, 0.5, 0.78).mul(exp(a.div(260).negate()).mul(0.3)))
      .add(vec3(0.42, 0.3, 0.72).mul(exp(a.div(850).negate()).mul(0.06)));
    const rim = glow.mul(open).add(vec3(1, 0.55, 0.26).mul(exp(h.min(0).div(80))).mul(open.oneMinus())).mul(near).mul(7);
    const face = graded.mul(U.exp).mul(smoothstep(-2600, -300, h).oneMinus()).mul(0.6);
    return disc.mul(open).mul(air).mul(vec3(1, 0.93, 0.82)).mul(14).add(rim).add(face);
  });
  // The shared flare: a soft glare, a thin line and the aperture's faint spikes.
  const F = makeFlare(T);
  // The crest draws the disc. WGSL still needs a width above 0 for it.
  const flare = Fn(() => F.lens(p, U.sun, U.asp, vec3(1, 0.86, 0.68), U.asp.min(1).mul(0.36), U.flare.xyz, vec4(0, 0.01, 0, 0), vec4(6, 0.35, 0.5, 0),
    U.flare.w, vec4(4, 0.9, 7, 1), vec4(0, 0.25, 0.5, 1), vec4(1.3, 0, 90, 0.26)))();
  // The text takes the light of its shot.
  const at = p.sub(U.strip.xy).div(U.strip.zw), page = texture(words.map(0), at);
  const lettered = Fn(([base]: any) => {
    const inside = at.x.greaterThan(0).and(at.x.lessThan(1)).and(at.y.greaterThan(0)).and(at.y.lessThan(1)).select(1, 0);
    const letter = page.r.mul(inside).toVar(), heat = U.ink.y;
    // The flash box: shut, or open from its middle out. Its edges are as soft as the lens.
    const q = p.sub(U.box.xy).abs(), soft = vec2(float(0.0016).div(U.asp), 0.0016);
    const shut = smoothstep(U.box.zw.sub(soft), U.box.zw.add(soft), q).oneMinus();
    const open = smoothstep(U.box.z.mul(U.gate.y).sub(soft.x), U.box.z.mul(U.gate.y).add(soft.x), q.x);
    const box = shut.x.mul(shut.y).mul(open).mul(U.gate.x.min(1)).toVar();
    // Inside the landed box the letters are cut out. Outside it they hold the light.
    const cutOut = box.mul(letter.mul(U.ink.x).oneMinus()), held = box.oneMinus().mul(letter).mul(U.ink.x);
    const beam = exp(q.x.div(U.box.z).pow(2).mul(-0.7)).mul(U.gate.x);
    const bright = cutOut.mul(beam).mul(1.5).add(held.mul(heat.mul(1.6).add(1))).add(page.g.mul(inside).mul(heat).mul(box.oneMinus()).mul(0.35)).mul(U.gate.z);
    // The box throws light on the picture round it.
    const out = q.sub(U.box.zw).max(0).mul(vec2(U.asp, 1)), spill = exp(length(out).mul(-7)).mul(U.gate.x).toVar();
    // Over space the letters glow. On the night side the sun lights them.
    const far = p.sub(U.sun).mul(vec2(U.asp, 1)), share = U.flare.x.div(U.flare.x.add(1));
    const sunlit = vec3(1, 0.8, 0.56).mul(exp(length(far).mul(-2.2)).mul(share).mul(1.5).add(0.07));
    const glow = mix(vec3(0.62, 0.64, 0.66), sunlit, U.crest);
    // Over the storm the box and the letters open the shade on the lit cloud.
    const lit = tone.mul(U.exp).toVar(), cloud = lit.mul(lit.g.mul(6).clamp(0.5, 2.2)).add(0.02);
    const shone = mix(cloud.mul(heat.mul(held).add(1)), lit.mul(beam).mul(2), box);
    const space = base.mul(spill.mul(1.5).add(1)).add(glow.mul(bright.add(spill.mul(0.04))));
    return mix(space, mix(base.add(lit.mul(spill).mul(0.35)), shone, cutOut.add(held).mul(U.gate.z).min(1)), U.deck);
  });
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  // The exposure pass follows, so the haze and the flare divide by it.
  // Only the sun's shot pays for the rim and the flare.
  const whole = Fn(() => {
    const light = graded.mul(U.exp).toVar();
    If(U.crest.greaterThan(0.5), () => { light.assign(crest().add(flare)); });
    return (lettered as any)(light.add(veil)).div(U.exp);
  });
  material.fragmentNode = vec4(whole(), 1);
  const quad = new G.QuadMesh(material);
  return {
    draw(from: Texture, out: RenderTarget, { look, eye, sun }: BriefShot, exposure: number, flare: number[]) {
      source.value = from;
      U.exp.value = exposure;
      U.asp.value = out.width / out.height;
      U.haze.value = look.haze;
      U.grey.value = look.grey;
      U.pool.value = look.pool;
      U.rim.value.set(0.5 + 0.5 * look.rim[0], 0.5 + 0.5 * look.rim[1]);
      U.sun.value.set(0.5 + 0.5 * look.sun[0], 0.5 + 0.5 * look.sun[1]);
      U.crest.value = look.sun[2] < 0 ? 0 : 1;
      U.eye.value.set(eye.uCam[0] / R, eye.uCam[1] / R + 1, eye.uCam[2] / R);
      U.fwd.value.fromArray(eye.uFwd);
      U.right.value.fromArray(eye.uRight);
      U.up.value.fromArray(eye.uUp);
      U.ray.value.fromArray(sun);
      // A thin sliver still flares.
      const [veil, streak, ghost, spike] = flare.map(k => k * Math.sqrt(Math.max(0, look.sun[2])));
      const said = look.words, [x, y, wide, tall] = words.box(said.n, U.asp.value);
      page.value = words.map(said.n);
      U.strip.value.set(...words.place(said.n, U.asp.value));
      U.ink.value.set(said.ink, said.heat);
      U.box.value.set(x, y, wide + said.wide * (1 - wide), tall * said.tall);
      U.gate.value.set(said.box * flare[5], said.split, flare[4]);
      U.deck.value = look.pool;
      U.flare.value.set(veil, streak, ghost, spike);
      renderer.setRenderTarget(out);
      quad.render(renderer);
    },
    dispose() { material.dispose(); words.dispose(); },
  };
}
