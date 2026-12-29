// The briefing's light on WebGPU, before the exposure and the film: grade, light pool, haze, and the sun over the planet's rim.
import type { RenderTarget, Texture, WebGPURenderer } from 'three/webgpu';
import { makeFlare } from '../../shared/flare-tsl.js';
import { fbm, h13 } from '../../shared/star/noise.js';
import { SUN, TALL, type BriefShot } from './brief.js';
import { R } from './world.js';

export function makeTitle(T: typeof import('three/tsl'), G: typeof import('three/webgpu'), renderer: WebGPURenderer) {
  const { uniform, float, vec2, vec3, vec4, texture, Fn, uv, mix, exp, dot, clamp, smoothstep, length, max, normalize, sqrt, fwidth, If } = T;
  const U = { exp: uniform(1), asp: uniform(1), haze: uniform(0), grey: uniform(0), pool: uniform(0),
    rim: uniform(new G.Vector2()), heat: uniform(0), warm: uniform(0), lamp: uniform(1),
    sun: uniform(new G.Vector2()), world: uniform(new G.Vector3()), speck: uniform(new G.Vector3()), mote: uniform(new G.Vector3()), flare: uniform(new G.Vector4()),
    // The eye from the planet's centre, in radii, and its axes.
    crest: uniform(0), eye: uniform(new G.Vector3()), fwd: uniform(new G.Vector3()), right: uniform(new G.Vector3()), up: uniform(new G.Vector3()), ray: uniform(new G.Vector3()),
    // The dark at the picture's foot.
    dim: uniform(0),
    // A turn in the exposure: its way in the frame, and the share of the time the camera stood. The picture's last line.
    drag: uniform(new G.Vector3(0, 0, 1)), ends: uniform(-1) };
  const clock = uniform(0);
  // The project's types are r170. The runtime has `sample`.
  const p = uv(), source: any = texture(new G.Texture(), p);
  // A camera that turned while its shutter was open draws each light as a path.
  const seen = Fn(() => {
    const still = source.rgb.toVar();
    If(U.drag.z.lessThan(1), () => {
      const start = h13(vec3(T.screenCoordinate.xy, 5)).toVar(), path = vec3(0).toVar(), N = 40;
      for (let i = 0; i < N; i++) path.addAssign(source.sample(p.sub(U.drag.xy.mul(start.add(i).div(N)))).rgb);
      still.assign(mix(path.div(N), still, U.drag.z));
    });
    // The rest of the picture never came.
    return still.mul(smoothstep(U.ends.sub(0.004), U.ends.add(0.004), p.y));
  })();
  const grey = vec3(dot(seen, vec3(0.2126, 0.7152, 0.0722)));
  const d = p.sub(U.rim).mul(vec2(U.asp, 1));
  // The pool falls off from the mark, and the shade in it deepens.
  const relief = smoothstep(0.1, 0.62, clamp(grey.r.mul(U.exp), 0, 1.5));
  const pool = mix(1, exp(dot(d, d).mul(-4)).mul(0.9).add(0.1).mul(relief.mul(0.8).add(0.2)), U.pool);
  // Infrared prints: black, dark red, orange.
  const hot = clamp(grey.r.mul(U.exp), 0, 1.2), ember = vec3(hot.pow(0.9).mul(0.5), hot.pow(1.6).mul(0.2), hot.pow(2.6).mul(0.07)).div(U.exp);
  const tone = mix(mix(seen, grey.mul(vec3(1.03, 1, 0.94)), U.grey), ember, U.warm), graded = tone.mul(pool);
  // Haze before the lens spreads the rim's light.
  const veil = vec3(0.95, 0.9, 0.82).mul(exp(dot(d, d).mul(-5)).mul(0.6).add(0.12)).mul(U.haze);
  // The storm's heat: a burnt core, its spill, and the mirror's four struts at an angle.
  const turn = 0.52, h = vec2(d.x.mul(Math.cos(turn)).add(d.y.mul(Math.sin(turn))), d.y.mul(Math.cos(turn)).sub(d.x.mul(Math.sin(turn))));
  const strut = (across: any, along: any, wide = 0.0045, long = 0.05) => exp(across.abs().div(-wide)).mul(exp(along.abs().div(-long)));
  // The white picture has a small core and long thin spikes.
  const white = exp(dot(d, d).div(-0.00016)).mul(6).add(exp(length(d).div(-0.028)).mul(0.7)).add(strut(h.x, h.y, 0.0026, 0.12).add(strut(h.y, h.x, 0.0026, 0.12)).mul(3));
  const burn = mix(vec3(white), vec3(1, 0.86, 0.6).mul(exp(dot(d, d).div(-0.0004)).mul(4)).add(vec3(1, 0.42, 0.12).mul(exp(length(d).div(-0.05)).mul(0.55)))
    .add(vec3(1, 0.7, 0.4).mul(strut(h.x, h.y).add(strut(h.y, h.x)).mul(1.3))), U.warm).mul(U.heat);
  // The sun behind the air at the planet's rim, in exposed light.
  const crest = Fn(() => {
    const q = p.mul(2).sub(1), rd = normalize(U.fwd.add(U.right.mul(q.x)).add(U.up.mul(q.y))).toVar();
    // Height over the rim in km, and the angle from the sun.
    const h = length(U.eye.sub(rd.mul(dot(U.eye, rd)))).sub(1).mul(R).toVar(), th = length(rd.sub(U.ray)).toVar();
    const open = smoothstep(fwidth(h).negate(), fwidth(h), h), a = max(h, 0).toVar();
    // Thin air reddens the disc as it sinks.
    const air = exp(vec3(0.5, 1.3, 2.7).mul(exp(a.div(160).negate())).negate());
    // The picture's place round the star, in star radii. r is 1 on the star's edge.
    const off = rd.sub(U.ray), P = vec2(dot(off, normalize(U.right)), dot(off, normalize(U.up))).div(SUN).toVar();
    const way = normalize(P.add(1e-4)), lump = fbm(vec3(way.mul(1.1), 3.7)).sub(0.45);
    const r = length(P.mul(vec2(1, 1 / TALL))).mul(lump.mul(0.22).add(1)).toVar();
    // Vast cells: gold where they rise, rust where they sink.
    const mu = sqrt(r.mul(r).oneMinus().max(0)).toVar(), skin = vec3(P, mu);
    const cell = smoothstep(0.3, 0.62, fbm(skin.mul(2.1).add(vec3(1.7, clock.mul(0.004), 0))).mul(0.62).add(fbm(skin.mul(5.3).add(4.1)).mul(0.38)));
    // The corona's rays hold along each radius and thin out with it.
    const ray = fbm(vec3(way.mul(2.6), clock.mul(0.006))).toVar(), fine = fbm(vec3(way.mul(9), 6.3));
    const crown = ray.mul(ray).mul(ray).mul(3.4).add(0.2).mul(fine.mul(0.8).add(0.6)).mul(r.max(1).pow(-3.4)).mul(smoothstep(0.96, 1.04, r));
    // The dust ring, by Star Chart's numbers for WOH G64: 1.35 rad round, 0.62 as wide as tall, 2.3 radii out.
    const g = P.sub(vec2(0.05, -0.05)), ey = g.y.mul(Math.cos(1.35)).sub(g.x.mul(Math.sin(1.35)));
    const pl = vec2(g.x.mul(Math.cos(1.35)).add(g.y.mul(Math.sin(1.35))), ey.div(0.62)), rho = length(pl).toVar();
    const clump = fbm(vec3(pl.div(rho.max(0.1)).mul(3), rho.mul(3.9))).mul(1.5).add(0.55);
    const belt = smoothstep(2.07, 2.23, rho).mul(exp(rho.sub(2.23).max(0).div(-0.69)));
    // The near half glows brighter. The star hides the far half.
    const dust = belt.mul(clump).mul(smoothstep(0, -1.14, ey).mul(0.5).add(0.75)).mul(ey.greaterThan(0).and(r.lessThan(1)).select(0, 1)).toVar();
    const dusty = mix(vec3(0.62, 0.17, 0.03), vec3(1, 0.5, 0.2), dust.min(1)).mul(dust);
    const edge = max(fwidth(r), 0.03), disc = smoothstep(edge.negate(), edge, r.oneMinus()).mul(mu.mul(0.6).add(0.4));
    const heat = mix(vec3(0.5, 0.12, 0.02), vec3(1, 0.66, 0.26), cell).mul(cell.mul(1.6).add(0.35));
    // Forward scatter keeps the rim's light close to the sun.
    const near = exp(th.div(0.018).negate()).add(exp(th.div(0.06).negate()).mul(0.06));
    const glow = vec3(1, 0.6, 0.3).mul(exp(a.div(70).negate())).add(vec3(0.32, 0.5, 0.78).mul(exp(a.div(260).negate()).mul(0.3)))
      .add(vec3(0.42, 0.3, 0.72).mul(exp(a.div(850).negate()).mul(0.06)));
    const rim = glow.mul(open).add(vec3(1, 0.55, 0.26).mul(exp(h.min(0).div(80))).mul(open.oneMinus())).mul(near).mul(7);
    const face = graded.mul(U.exp).mul(smoothstep(-2600, -300, h).oneMinus()).mul(0.6);
    const star = heat.mul(disc).mul(1.5).add(vec3(1, 0.46, 0.16).mul(crown).mul(1.25)).add(dusty.mul(0.8));
    // From far off the planet is one bright point, and the sky's stars show past the corona.
    const w = length(p.sub(U.world.xy).mul(vec2(U.asp, 1))), point = smoothstep(0.0062, 0.004, w).mul(0.75).add(exp(w.div(-0.008)).mul(0.22));
    const afar = vec3(0.8, 0.9, 1).mul(point).add(graded.mul(U.exp).mul(smoothstep(8, 10, r))).mul(U.world.z);
    const shade = smoothstep(0.075, 0.115, length(P.sub(U.speck.xy))).oneMinus().mul(U.speck.z).oneMinus();
    return star.mul(U.lamp).mul(shade).mul(open).mul(air).add(rim).add(face).add(afar);
  });
  // The shared flare: a soft glare, a thin line and the aperture's faint spikes.
  const F = makeFlare(T);
  // The crest draws the disc. WGSL still needs a width above 0 for it.
  const flare = Fn(() => F.lens(p, U.sun, U.asp, vec3(0.52, 0.36, 0.2), U.asp.min(1).mul(0.36), U.flare.xyz, vec4(0, 0.01, 0, 0), vec4(6, 0.35, 0.5, 0),
    U.flare.w, vec4(4, 0.9, 7, 1), vec4(0, 0.25, 0.5, 1), vec4(1.3, 0, 90, 0.26)))();
  const material = new G.NodeMaterial();
  material.depthTest = material.depthWrite = false;
  // The exposure pass follows, so the haze and the flare divide by it.
  // Only the sun's shot pays for the rim and the flare.
  const whole = Fn(() => {
    const light = graded.mul(U.exp).toVar();
    If(U.crest.greaterThan(0.5), () => { light.assign(crest().add(flare)); });
    // One faint star: a small core in a weak skirt.
    const m = length(p.sub(U.mote.xy).mul(vec2(U.asp, 1))), lone = vec3(1, 0.93, 0.8).mul(exp(m.mul(m).div(-0.0000045)).mul(0.9).add(exp(m.div(-0.006)).mul(0.12))).mul(U.mote.z);
    return light.add(veil).add(burn).add(lone).mul(smoothstep(0.1, 0.66, p.y).oneMinus().mul(U.dim).oneMinus()).div(U.exp);
  });
  material.fragmentNode = vec4(whole(), 1);
  const quad = new G.QuadMesh(material);
  return {
    draw(from: Texture, out: RenderTarget, { look, eye, sun }: BriefShot, exposure: number, flare: number[]) {
      clock.value = performance.now() / 1000;
      source.value = from;
      U.exp.value = exposure;
      U.asp.value = out.width / out.height;
      U.haze.value = look.haze;
      U.grey.value = look.grey;
      U.heat.value = look.heat;
      U.warm.value = look.warm;
      U.lamp.value = look.lamp;
      U.pool.value = look.pool;
      U.dim.value = look.dim;
      const [dx, dy, stood] = look.drag ?? [0, 0, 1];
      U.drag.value.set(dx / 2, dy / 2, stood);
      U.ends.value = look.ends == null ? -1 : 0.5 + 0.5 * look.ends;
      U.rim.value.set(0.5 + 0.5 * look.rim[0], 0.5 + 0.5 * look.rim[1]);
      U.sun.value.set(0.5 + 0.5 * look.sun[0], 0.5 + 0.5 * look.sun[1]);
      U.world.value.set(0.5 + 0.5 * look.world[0], 0.5 + 0.5 * look.world[1], look.world[2]);
      U.speck.value.set(look.speck?.[0] ?? 9, look.speck?.[1] ?? 9, look.speck ? 1 : 0);
      U.mote.value.set(0.5 + 0.5 * (look.mote?.[0] ?? 9), 0.5 + 0.5 * (look.mote?.[1] ?? 9), look.mote?.[2] ?? 0);
      U.crest.value = look.sun[2] < 0 ? 0 : 1;
      U.eye.value.set(eye.uCam[0] / R, eye.uCam[1] / R + 1, eye.uCam[2] / R);
      U.fwd.value.fromArray(eye.uFwd);
      U.right.value.fromArray(eye.uRight);
      U.up.value.fromArray(eye.uUp);
      U.ray.value.fromArray(sun);
      // A thin sliver still flares.
      const [veil, streak, ghost, spike] = flare.map(k => k * Math.sqrt(Math.max(0, look.sun[2])));
      U.flare.value.set(veil, streak, ghost, spike);
      renderer.setRenderTarget(out);
      quad.render(renderer);
    },
    dispose() { material.dispose(); },
  };
}
