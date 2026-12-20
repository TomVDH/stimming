// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The soup's surface: a disc the ripples raise, shaded as today's core look.
// Colour from the dye, a wet gloss, the room in its mirror,
// and the iron below seen through thin broth. The same maths as soupSurface and soupBody.
import {
  Fn, If, Loop, float, int, vec2, vec3, vec4, uniform, uniformArray, texture, positionLocal, positionWorld, positionView, cameraPosition, screenUV,
  viewportSharedTexture, viewportDepthTexture, perspectiveDepthToViewZ, cameraNear, cameraFar,
  clamp, mix, smoothstep, max, min, exp, pow, log, dot, normalize, length, reflect, refract, floor, fract, sin, cos, abs, mat2, sqrt, step, atan,
  reflector,
} from 'three/tsl';
import { linFit } from '../../../shared/stim.js';
import { hash12, noise2 } from './tsl-common.ts';
import { Color, Mesh, MeshBasicNodeMaterial, RingGeometry, Vector3, Vector4, type Texture } from 'three/webgpu';
import { soupR, POT } from './stage.ts';
import { FE } from '../sim/fluid.ts';
import { spikes } from '../spikes.ts';
import type { Dye } from './dye.ts';
import type { Ripples } from './ripples.ts';

// OKLab to linear sRGB, as lab2lin in index.html.
const lab2lin = (c) => {
  const l_ = c.x.add(c.y.mul(0.3963377774)).add(c.z.mul(0.2158037573));
  const m_ = c.x.sub(c.y.mul(0.1055613458)).sub(c.z.mul(0.0638541728));
  const s_ = c.x.sub(c.y.mul(0.0894841775)).sub(c.z.mul(1.291485548));
  const l = l_.mul(l_).mul(l_), m = m_.mul(m_).mul(m_), s = s_.mul(s_).mul(s_);
  return vec3(
    l.mul(4.0767416621).sub(m.mul(3.3077115913)).add(s.mul(0.2309699292)),
    l.mul(-1.2684380046).add(m.mul(2.6097574011)).sub(s.mul(0.3413193965)),
    l.mul(-0.0041960863).sub(m.mul(0.7034186147)).add(s.mul(1.707614701)),
  );
};
const KEY = new Vector3(-0.12, 0.45, -0.72).normalize();
const lin = (L: number, C: number, h: number) => vec3(...(linFit(L, C, h) as [number, number, number]));
// Skin folds: two ridged noises, warped.
const wrinkle = (q0) => {
  const q = q0.add(vec2(noise2(q0.mul(0.21)), noise2(q0.mul(0.21).add(5.2))).mul(4));
  const a = float(1).sub(abs(noise2(q).mul(2).sub(1)));
  const b = float(1).sub(abs(noise2(vec2(q.x.mul(0.8).sub(q.y.mul(0.6)), q.x.mul(0.6).add(q.y.mul(0.8))).mul(2.3).add(1.7)).mul(2).sub(1)));
  return a.mul(a).add(b.mul(b).mul(0.2));
};
// The most floating things the ring reads.
const MAXT = 24;
// The marks on the soup beyond its fields; main.ts fills them each frame.
// things: world x, z and the waterline radius of each floating thing.
// frost: world x, z, radius and strength of the ice patch.
// stone: the moonstone's world x, y, z and strength.
export type SoupMarks = {
  whirl?: number;
  foam?: number;
  things?: ArrayLike<readonly [number, number, number]>;
  frost?: readonly [number, number, number, number] | null;
  stone?: readonly [number, number, number, number] | null;
};

export function createSoup(dye: Dye, ripples: Ripples) {
  const wet = spikes.wet ? uniform(1) : null;
  const froth = spikes.boil ? uniform(0) : null;
  const U = {
    level: uniform(0), rs: uniform(soupR(0)), dip: uniform(0), funnel: uniform(0),
    keyDir: uniform(KEY), keyCol: uniform(new Vector3(1.2, 1.02, 0.82).multiplyScalar(0.8)),
    soupK: uniform(0.75 + 0.35 * 0.5), fire: uniform(new Vector3(1, 0.42, 0.12)), spin: uniform(0), time: uniform(0), tide: uniform(new Vector3()), hole: uniform(new Vector4(0, 0, 0, 1)),
    heat: uniform(0.5), bg: uniform(new Color(0, 0, 0)),
    nt: uniform(0, 'int'), frost: uniform(new Vector4()), stone: uniform(new Vector4()),
    // The tip: how far the soup moved, the rim's centre in the soup's frame, and the pot's up.
    shift: uniform(new Vector3()), rimC: uniform(new Vector3(0, POT.RY, 0)), up: uniform(new Vector3(0, 1, 0)),
  };
  const TH = new Array(MAXT).fill(0).map(() => new Vector4());
  const uTh = uniformArray(TH, 'vec4');
  // The mirror: a planar reflection of the scene at the soup's level.
  // Half resolution; the soup's own material hides while it renders.
  const R = reflector({ resolutionScale: 0.5, bounces: false });
  R.target.rotateX(-Math.PI / 2);
  // The mirror's camera sees layer 0 only: the things, the paddle and the rim, not the walls.
  const rb = R.reflector ?? R._reflectorBaseNode ?? R;
  if (rb.getVirtualCamera) { const gv = rb.getVirtualCamera.bind(rb); rb.getVirtualCamera = (cam) => { const v = gv(cam); v.layers.set(0); return v; }; }
  // The far side of the pot's inner ellipsoid along a ray from inside it.
  const RIv = vec3(...POT.RI), BC = vec3(0, POT.BCY, 0);
  const ellFar = (o, d) => {
    const oc = o.sub(BC).div(RIv), dd = d.div(RIv);
    const a = dot(dd, dd), b = dot(oc, dd), c = dot(oc, oc).sub(1);
    return b.negate().add(sqrt(max(b.mul(b).sub(a.mul(c)), 0))).div(a);
  };
  const tR = texture(ripples.tex()), tD = texture(dye.dye()), tA = texture(dye.aux()), tV = texture(dye.vel);
  const soupUV = (xz) => xz.div(U.rs).div(FE).mul(0.5).add(0.5);
  // The stir dips the middle and lifts the edge; the funnel deepens the centre.
  const dipAt = (r) => U.dip.mul(r.mul(r).sub(0.5)).sub(U.funnel.mul(float(1).div(r.mul(r).mul(14).add(1)).sub(0.19)));
  // The same scalloped bank lifts the surface and carries the foam.
  const bankAt = (p) => {
    const edge = length(p).div(U.rs);
    const patch = noise2(p.mul(5).add(U.time.mul(0.13))).sub(0.5);
    return froth.mul(smoothstep(0.96, 1.05, edge.add(froth.mul(0.19)).add(patch.mul(0.31))));
  };
  const surfH = (xz) => {
    const r = tR.sample(soupUV(xz)).level(0);
    // The moons tilt the surface.
    // A black hole pulls a dip.
    const hd = xz.sub(U.hole.xy), hole = U.hole.z.mul(exp(dot(hd, hd).div(U.hole.w.mul(U.hole.w)).negate()));
    return U.level.add(dipAt(min(length(xz).div(U.rs), 1))).add(r.x).add(r.z).add(dot(U.tide.xz, xz)).sub(hole);
  };
  // The room in the soup's mirror: a dark sky, the fire low down, the lamp.
  const env = (r, rough) => {
    const c = mix(vec3(0.04, 0.028, 0.03), vec3(0.008, 0.009, 0.02), smoothstep(-0.1, 0.6, r.y)).toVar();
    c.addAssign(U.fire.mul(0.1).mul(exp(max(r.y, 0).mul(-4))));
    c.assign(mix(c, U.fire.mul(0.15), smoothstep(0, -0.4, r.y)));
    const k = max(dot(r, U.keyDir), 0), sh = mix(400, 20, clamp(rough.mul(3), 0, 1));
    return c.add(U.keyCol.mul(pow(k, sh).mul(sh).mul(0.06).add(pow(k, 16).mul(0.04))));
  };
  // The room's soft fill: warm from below, cool from above.
  const skyAmb = (n) => mix(vec3(0.03, 0.02, 0.014), vec3(0.025, 0.028, 0.04), n.y.mul(0.5).add(0.5));
  // A lit opaque surface, as litSurf in index.html; rough and f0 are numbers.
  const litSurf = (n, v, alb, rough: number, f0: number) => {
    const h = normalize(U.keyDir.add(v));
    const nl = max(dot(n, U.keyDir), 0), nh = max(dot(n, h), 0);
    const sh = 2 / Math.max(rough ** 4, 1e-4) - 2;
    const F = pow(float(1).sub(max(dot(h, v), 0)), 5).mul(1 - f0).add(f0);
    const Fv = pow(float(1).sub(max(dot(n, v), 0)), 5).mul(1 - f0).add(f0);
    const c = alb.mul(U.keyCol.mul(nl).add(skyAmb(n).mul(3)));
    return c.add(U.keyCol.mul(pow(nh, sh).mul((sh + 8) / 25.13).mul(F).mul(nl))).add(env(reflect(v.negate(), n), float(rough)).mul(Fv));
  };
  // What the soup mirrors: the wall, the rim, the things and the paddle; else the room.
  // The ripple normal shifts the image; roughness blurs it over five taps.
  const mirror = (p, r, n, rough) => {
    const uv0 = R.uvNode.add(vec2(n.x, n.z).mul(0.25)), bl = rough.mul(0.06).add(0.002);
    const m = R.sample(uv0).rgb.mul(0.4).toVar();
    for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) m.addAssign(R.sample(uv0.add(vec2(i, j).mul(bl))).rgb.mul(0.15));
    // A ray that leaves the pot over the rim sees the room, unless something stands there.
    // Tipped, the rim's plane leans with the pot's up.
    const top = POT.RY + POT.RT, tw = ellFar(p, r), qw = p.add(r.mul(tw)), qy = dot(qw.sub(U.rimC), U.up).add(POT.RY);
    const inPot = smoothstep(top + 0.03, top - 0.03, qy);
    // The inner wall, as today: dark iron warmed by the fire, no dimples.
    const nw = normalize(qw.sub(BC).div(RIv.mul(RIv))).negate();
    const amb = mix(vec3(0.03, 0.02, 0.014), vec3(0.025, 0.028, 0.04), nw.y.mul(0.5).add(0.5));
    const wallC = vec3(0.016, 0.015, 0.014).mul(U.keyCol.mul(max(dot(nw, U.keyDir), 0)).add(amb.mul(3)).add(U.fire.mul(0.12)))
      .add(env(reflect(r, nw), float(0.35)).mul(0.05));
    const seen = smoothstep(0.003, 0.015, length(m.sub(U.bg)));
    return mix(mix(env(r, rough), wallC, inPot), m, seen);
  };

  const mat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: true });
  mat.positionNode = Fn(() => {
    const xz = positionLocal.xz.mul(U.rs);
    const height = surfH(xz);
    return vec3(xz.x, froth ? height.add(bankAt(xz).mul(0.045)) : height, xz.y);
  })();
  mat.colorNode = Fn(() => {
    // p is in the soup's own frame; the tip moves that frame, not the fields.
    const pW = positionWorld, p = pW.sub(U.shift), rd = normalize(pW.sub(cameraPosition)), uv = soupUV(p.xz);
    const dy = tD.sample(uv), ax = tA.sample(uv);
    const alb = max(lab2lin(dy.xyz.div(max(dy.w, 1e-3))), 0);
    const T = clamp(dy.w.sub(1).mul(0.3), 0, 1);
    // The normal: two ripple texels each way, smeared along the flow so glints streak.
    const e = U.rs.mul(FE * 4 / 256);
    const ex = vec2(e, 0), ez = vec2(0, e);
    const hx = surfH(p.xz.add(ex)).sub(surfH(p.xz.sub(ex))).toVar(), hz = surfH(p.xz.add(ez)).sub(surfH(p.xz.sub(ez))).toVar();
    const fv = tV.sample(uv).xy, sp = length(fv), st = smoothstep(0.05, 0.6, sp);
    const o = fv.div(max(sp, 1e-4)).mul(0.07).mul(st);
    for (const k of [-2, -1, 1, 2]) {
      const q = p.xz.add(o.mul(k));
      hx.addAssign(surfH(q.add(ex)).sub(surfH(q.sub(ex))).mul(st));
      hz.addAssign(surfH(q.add(ez)).sub(surfH(q.sub(ez))).mul(st));
    }
    const n = normalize(vec3(hx.negate(), e.mul(2).mul(st.mul(4).add(1)), hz.negate())).toVar();
    // A thin oil film calms the small ripples into a slick.
    const slick = smoothstep(0.02, 0.12, ax.y);
    n.assign(normalize(mix(n, vec3(0, 1, 0), slick.mul(0.65))));
    // Thick soup shows its swirls as low ridges.
    // A wide stencil keeps each step between two soups a soft slope.
    const e2 = 4 / 512;
    const dxp = tD.sample(uv.add(vec2(e2, 0))), dxm = tD.sample(uv.sub(vec2(e2, 0))), dzp = tD.sample(uv.add(vec2(0, e2))), dzm = tD.sample(uv.sub(vec2(0, e2)));
    // The thickness, not the raw weight, so a heavy pour gives no cliff.
    const thk = (d) => clamp(d.w.sub(1).mul(0.3), 0, 1);
    const wx = thk(dxp).sub(thk(dxm)), wz = thk(dzp).sub(thk(dzm));
    // Where two colours meet, the seam stands up a little: marbling, not a flat wash.
    const lit = (d) => d.x.div(max(d.w, 1e-3));
    const lx = lit(dxp).sub(lit(dxm)), lz = lit(dzp).sub(lit(dzm));
    // Fresh marbling stands up; it settles flat as it ages.
    const relief = mix(0.1, 1, smoothstep(0.05, 0.5, ax.w));
    n.assign(normalize(n.sub(vec3(wx, 0, wz).mul(0.05).add(vec3(lx, 0, lz).mul(T.mul(0.05).add(0.03))).mul(relief))));
    // The film's edge, and the skin's ramp, lips and folds.
    const axp = tA.sample(uv.add(vec2(e2, 0))), axm = tA.sample(uv.sub(vec2(e2, 0))), azp = tA.sample(uv.add(vec2(0, e2))), azm = tA.sample(uv.sub(vec2(0, e2)));
    const fedge = smoothstep(0.01, 0.06, length(vec2(axp.y.sub(axm.y), azp.y.sub(azm.y))));
    const skin = smoothstep(0.15, 0.45, ax.z);
    // A raft's torn edge stands up as a low lip.
    n.assign(normalize(n.sub(vec3(axp.z.sub(axm.z), 0, azp.z.sub(azm.z)).mul(0.5))));
    const wq = vec2(p.x.mul(0.87).sub(p.z.mul(0.5)), p.x.mul(0.5).add(p.z.mul(0.87))).mul(20);
    const w0 = wrinkle(wq), wxk = wrinkle(wq.add(vec2(0.12, 0))).sub(w0), wzk = wrinkle(wq.add(vec2(0, 0.12))).sub(w0);
    n.assign(normalize(n.sub(vec3(wxk, 0, wzk).mul(0.5).mul(skin.mul(skin)))));
    const v = rd.negate(), nv = max(dot(n, v), 0);
    const F = pow(float(1).sub(nv), 5).mul(0.98).add(0.02);
    // Light dies with depth: thin broth shows what lies under it; skin and fat close it up.
    const mx = max(max(alb.x, alb.y), max(alb.z, 1e-3));
    const dens = mix(9, 90, T).mul(skin.mul(5).add(1).add(smoothstep(0.3, 0.6, ax.y).mul(1.5)));
    const sig = dens.mul(log(clamp(alb.div(mx), 0.04, 1)).negate().mul(0.8).add(0.35));
    // How far the view runs under the surface before it meets the iron or a thing.
    const vz = perspectiveDepthToViewZ(viewportDepthTexture(), cameraNear, cameraFar);
    const tu = max(vz.div(normalize(positionView).z).sub(length(positionView)), 0);
    const below = viewportSharedTexture(screenUV).rgb;
    const Tr = exp(sig.mul(tu.mul(1.6)).negate());
    const fat = smoothstep(0.3, 0.42, ax.y);
    // The valleys stay matte. Broth wets the fold crests.
    const crest = wet ? smoothstep(0.52, 1.04, w0).mul(skin).mul(wet) : float(0);
    const matte = wet ? skin.sub(crest.mul(0.85)) : skin;
    const rough = mix(mix(0.045, 0.09, T).mul(float(1).sub(fat.mul(0.45))), 0.34, matte.mul(float(1).sub(fat)));
    // The body: lit from above and warm from its own heat.
    const body = alb.mul(U.keyCol.mul(0.4).mul(max(dot(n, U.keyDir), 0)).add(vec3(1, 0.82, 0.62).mul(U.soupK.mul(0.42))).add(vec3(0.02, 0.022, 0.03))).toVar();
    // Light through the moving surface gathers into bright, wavy lines below it.
    // Things under thin broth catch them; the iron takes them under the point.
    const qu = p.add(rd.mul(tu)), onThing = step(tu, ellFar(p, rd).sub(0.02));
    const cq = mix(p.xz, qu.xz, onThing).add(vec2(U.keyDir.x, U.keyDir.z).mul(0.08)), ce = 0.012;
    const lap = surfH(cq.add(vec2(ce, 0))).add(surfH(cq.sub(vec2(ce, 0)))).add(surfH(cq.add(vec2(0, ce)))).add(surfH(cq.sub(vec2(0, ce)))).sub(surfH(cq).mul(4));
    const foc = clamp(lap.mul(-900), -0.5, 1.5);
    // A slow net of ridges keeps a calm pot alive.
    const r1 = float(1).sub(abs(noise2(cq.mul(11).add(vec2(U.time.mul(0.21), U.time.mul(0.13)))).mul(2).sub(1)));
    const r2 = float(1).sub(abs(noise2(cq.mul(13).sub(vec2(U.time.mul(0.17), U.time.mul(-0.19)))).mul(2).sub(1)));
    const cz = foc.add(pow(r1.mul(r2), 4).mul(1.4)).mul(0.6).mul(float(1).sub(T));
    body.mulAssign(cz.mul(0.3).mul(float(1).sub(skin)).add(1));
    body.assign(body.mul(vec3(1).sub(Tr)).add(below.mul(cz.add(1)).mul(Tr)));
    // The fire glows up through the soup over the hot base.
    // The soup's hue filters the glow; thick soup hides it.
    const hot = exp(dot(p.xz, p.xz).div(-0.3)).mul(0.35);
    body.addAssign(U.fire.mul(mix(vec3(1), alb.div(mx), 0.6)).mul(hot).mul(exp(dens.mul(-0.05))).mul(0.22));
    // Small bubbles rise through thin broth: three depth slices, a bubble in some cells.
    // Each slice turns, scales and shifts its own grid, so no lattice shows.
    const rr = refract(rd, n, 0.75), hr = min(hot.mul(U.heat), 1).mul(0.6).mul(step(0.05, U.heat));
    for (const k of [0, 1, 2]) {
      const ds = 0.03 + 0.05 * k, an = 0.7 + 2.1 * k, ca = Math.cos(an), sa = Math.sin(an);
      const q = p.add(rr.mul(float(ds).div(max(rr.y.negate(), 0.2)))).xz.mul(11 + 3 * k);
      const g = vec2(q.x.mul(ca).sub(q.y.mul(sa)), q.x.mul(sa).add(q.y.mul(ca))).add(vec2(0.37 * k, 0.71 * k));
      const c = floor(g), f = fract(g).sub(0.5), h = hash12(c.add(31.7 * k));
      // The heat sets how many cells carry a bubble.
      const dep = float(1).sub(fract(U.time.mul(h.mul(0.6).add(0.5)).add(h.mul(7)))).mul(0.16);
      const on = exp(pow(dep.sub(ds).div(0.025), 2).negate()).mul(step(h, hr));
      // A bubble sits anywhere in its cell, clear of the cell's edge.
      const o = vec2(hash12(c.add(3.3)), hash12(c.add(9.1))).sub(0.5).mul(0.6);
      const rb = hash12(c.add(5.5)).mul(0.05).add(0.06), d = length(f.sub(o)).div(rb);
      // A soft disc, a faint rim and a soft sheen on the upper side.
      // Deeper bubbles blur more.
      const bb = exp(d.mul(d).mul(-2.2));
      const rim = smoothstep(1.35 + 0.15 * k, 0.8 - 0.15 * k, d).mul(smoothstep(0.3, 0.95, d));
      const gl = exp(pow(length(f.sub(o).sub(vec2(-0.3, 0.3).mul(rb))).div(rb), 2).mul(-6));
      body.addAssign(U.keyCol.mul(bb.mul(0.12).add(rim.mul(0.22)).add(gl.mul(0.3))).mul(on).mul(exp(sig.mul(-ds * 2))));
    }
    // A set skin is a matte film, paler and duller than the broth under it.
    body.assign(mix(body, body.mul(1.18).add(alb.mul(0.03)), skin.mul(0.6)));
    const skinC = mix(alb, lin(0.86, 0.04, 80), 0.3);
    const amb = skyAmb(n);
    const skinB = skinC.mul(U.keyCol.mul(0.55).mul(max(dot(n, U.keyDir), 0)).add(vec3(1, 0.85, 0.65).mul(U.soupK.mul(0.38))).add(amb.mul(2)));
    const col = mix(body, skinB, skin.mul(0.9)).toVar();
    // The gloss reads a touch stronger than true Fresnel, so the surface looks wet.
    const refl = mirror(p, reflect(rd, n), n, rough);
    col.addAssign(refl.mul(F.add(0.025 + 0.04)).mul(float(1).sub(matte.mul(0.85))));
    if (wet) {
      // The lamp's broad shoulder catches ripples outside its sharp reflection.
      const nh = clamp(dot(n, normalize(U.keyDir.add(v))), 0, 1);
      const sheen = pow(nh, 48).mul(0.14).add(pow(nh, 180).mul(0.42));
      const slope = smoothstep(0.008, 0.105, length(n.xz));
      const filmWet = float(1).sub(skin).mul(slope).mul(0.65).add(crest);
      col.addAssign(U.keyCol.mul(sheen).mul(filmWet).mul(float(1).sub(slick)).mul(wet));
    }
    // Fat floats in golden, glassy pools; thin oil shows a faint rainbow at a glance.
    const film = vec3(0.5).add(cos(vec3(0, 2.1, 4.2).add(ax.y.mul(2.2).add(float(1).sub(nv).mul(1.4)).mul(6.2832))).mul(0.5));
    col.addAssign(fat.mul(refl.mul(F.add(0.2)).mul(mix(vec3(1), film, 0.35)).add(alb.mul(vec3(1, 0.85, 0.4)).mul(0.05))));
    const thin = slick.mul(float(1).sub(fat));
    const bow = vec3(0.5).add(cos(vec3(0, 2.1, 4.2).add(ax.y.mul(6).add(float(1).sub(nv).mul(0.8)).mul(6.2832))).mul(0.5));
    col.addAssign(env(reflect(rd, n), float(0.015)).mul(F.add(0.05)).mul(mix(vec3(1, 0.82, 0.5), bow, 0.3)).mul(thin));
    // The film's edge shows as a fine bright line.
    col.addAssign(env(reflect(rd, normalize(n.add(vec3(0, 0.3, 0)))), float(0.03)).mul(fedge.mul(0.25)));
    // Glitter: tiny tilted flakes that flash toward the lamp.
    const gq = p.xz.mul(120), cell = floor(gq), gf = fract(gq).sub(0.5), gh = hash12(cell);
    const fnrm = normalize(n.add(vec3(hash12(cell.add(3.1)).sub(0.5), 0, hash12(cell.add(7.7)).sub(0.5)).mul(1.6)));
    const gs = pow(max(dot(reflect(v.negate(), fnrm), U.keyDir), 0), 40).mul(smoothstep(0.4, 0, length(gf))).mul(sin(U.time.mul(5).add(gh.mul(50))).mul(0.4).add(0.6)).mul(9);
    col.addAssign(lin(0.9, 0.12, 88).mul(gs).mul(gh.lessThan(ax.x.mul(0.5)).select(1, 0)));
    // Fat beads: round eyes of oil that turn with the soup; fresh beads are small.
    const fz = smoothstep(0.02, 0.2, ax.y).mul(float(1).sub(skin));
    const fresh = smoothstep(0.1, 0.6, ax.w);
    const sp2 = vec2(p.x.mul(cos(U.spin)).sub(p.z.mul(sin(U.spin))), p.x.mul(sin(U.spin)).add(p.z.mul(cos(U.spin))));
    const bc = vec3(0).toVar(), bw = float(0).toVar();
    for (const L of [0, 1]) {
      const sc = L === 0 ? 22 : 10;
      const grow = (L === 0 ? fresh : float(1).sub(fresh)).mul(fz.mul(0.4).add(0.6));
      const q = sp2.mul(sc).add(L * 17), ci = floor(q), cf = fract(q);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const g = vec2(i, j), id = ci.add(g);
        const h1 = hash12(id.add(3.7)), h2 = hash12(id.add(9.1)), h3 = hash12(id.add(5.3));
        const off = g.add(0.2).add(vec2(h1, h2).mul(0.6)).sub(cf);
        const r = hash12(id.add(1.9)).mul(0.26).add(0.14).mul(grow);
        const d = length(off).div(max(r, 1e-3));
        const on = h3.lessThan(fz.mul(0.75).add(0.15)).and(d.lessThan(1)).and(grow.greaterThan(0.02));
        const lo = off.negate().div(max(r, 1e-3));
        const bn = normalize(n.add(vec3(lo.x, 0, lo.y).mul(0.9).mul(d)));
        const bF = pow(float(1).sub(max(dot(bn, v), 0)), 5).mul(0.96).add(0.04);
        const hb = normalize(U.keyDir.add(v));
        const c = alb.mul(vec3(1.05, 0.88, 0.5)).mul(0.12).add(env(reflect(rd, bn), float(0.02)).mul(bF.add(0.08)))
          .add(U.keyCol.mul(pow(max(dot(bn, hb), 0), 300)).mul(3)).mul(float(1).sub(smoothstep(0.7, 0.95, d).mul(0.35)));
        const a = on.select(float(1).sub(smoothstep(0.92, 1, d)), 0);
        bc.assign(mix(bc, c, a)); bw.assign(max(bw, a));
      }
    }
    col.assign(mix(col, bc.add(col.mul(0.55)), bw.mul(0.85)));
    // A dark ring hugs each floating thing, then a thin bright lip.
    // ring is the distance to the nearest thing's waterline circle.
    const ring = float(1e3).toVar();
    Loop(MAXT, ({ i }) => {
      If(int(i).lessThan(U.nt), () => {
        const t = uTh.element(i);
        ring.assign(min(ring, length(p.xz.sub(t.xy)).sub(t.z)));
      });
    });
    ring.assign(max(ring, 0));
    col.mulAssign(float(1).sub(exp(ring.div(-0.02)).mul(0.45)));
    col.addAssign(env(reflect(rd, normalize(n.add(vec3(0, -0.6, 0)))), float(0.05)).mul(exp(ring.div(-0.006)).mul(0.4)));
    // The meniscus darkens the soup at the iron wall.
    const rw = length(p.xz).div(U.rs);
    col.mulAssign(float(1).sub(smoothstep(0.9, 1, rw).mul(0.6)));
    // A high boil leaves a pale foam line at the wall, in clumps.
    const fb = smoothstep(0.8, 0.95, rw).mul(float(1).sub(smoothstep(0.99, 1, rw))).mul(smoothstep(0.35, 0.9, U.heat));
    if (!froth) If(fb.greaterThan(0), () => {
      const cells = noise2(p.xz.mul(40));
      const clump = noise2(vec2(atan(p.z, p.x).mul(9).add(U.time.mul(0.05)), rw.mul(24))).add(cells.mul(0.25));
      const foam = fb.mul(smoothstep(0.35, 0.75, clump)).mul(mix(0.7, 1.2, T));
      const fc = alb.mul(0.6).add(vec3(0.3, 0.28, 0.25)).mul(U.keyCol.mul(0.5).mul(max(dot(n, U.keyDir), 0)).add(U.soupK.mul(0.35)).add(skyAmb(n).mul(2)));
      col.assign(mix(col, fc.mul(cells.mul(0.2).add(0.9)), clamp(foam, 0, 1).mul(0.9)));
    });
    if (froth) {
      If(rw.greaterThan(0.56), () => {
        const bank = bankAt(p.xz);
        const curl = vec2(noise2(p.xz.mul(7).add(U.time.mul(0.19))), noise2(p.xz.mul(9).sub(U.time.mul(0.14))));
        const q = p.xz.add(curl.mul(0.046)).mul(33);
        const id = floor(q), frac = fract(q);
        const nearest = float(4).toVar(), second = float(4).toVar(), delta = vec2(0).toVar(), seed = float(0).toVar();
        // Two nearby air pockets share a narrow wall of broth.
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const g = vec2(i, j), cell = id.add(g), h = hash12(cell);
          const d = frac.sub(g).sub(vec2(h, hash12(cell.add(19))).mul(0.84).add(0.08));
          const d2 = dot(d, d);
          second.assign(min(second, max(nearest, d2)));
          If(d2.lessThan(nearest), () => { nearest.assign(d2); delta.assign(d); seed.assign(h); });
        }
        const wall = float(1).sub(smoothstep(0.01, 0.095, sqrt(second).sub(sqrt(nearest))));
        const cycle = fract(U.time.mul(seed.mul(0.38).add(0.12)).add(seed.mul(29)));
        const cap = smoothstep(0, 0.3, cycle).mul(float(1).sub(smoothstep(0.94, 1, cycle)));
        const open = smoothstep(0.01, 0.26, seed).mul(cap);
        const lace = noise2(q.mul(4)).mul(0.42).add(noise2(q.mul(8)).mul(0.22));
        const edge = fb.mul(curl.y).mul(0.88);
        const cover = smoothstep(0.22, 0.53, bank.add(edge).mul(curl.x.mul(0.8).add(0.45)).add(lace.mul(0.24)));
        const milk = mix(alb.mul(0.66), vec3(1, 0.86, 0.65), 0.5).mul(lace.add(0.45));
        const membrane = mix(col.mul(0.76), milk, wall.mul(0.78).add(0.12));
        const glint = exp(dot(delta.add(vec2(0.09, 0.23)), delta.add(vec2(0.09, 0.23))).mul(-82));
        const filmCol = mix(milk, membrane.add(U.keyCol.mul(glint).mul(0.84)), open);
        col.assign(mix(col, filmCol, cover.mul(0.94)));
      });
    }
    // Frost: a pale crust of ice ferns that glints, with a ragged edge.
    If(U.frost.w.greaterThan(0), () => {
      const d = p.xz.sub(U.frost.xy), dl = length(d);
      const edge = U.frost.z.mul(noise2(vec2(atan(d.y, d.x).mul(2.5), 0).add(U.frost.xy.mul(7))).mul(0.3).add(0.82));
      const kf = smoothstep(edge, edge.sub(0.05), dl).mul(U.frost.w);
      If(kf.greaterThan(0), () => {
        const fern = noise2(p.xz.mul(45)).mul(0.6).add(noise2(p.xz.mul(120)).mul(0.4));
        const fn = normalize(vec3(noise2(p.xz.mul(90)).sub(0.5), 2.5, noise2(p.xz.mul(90).add(7)).sub(0.5)));
        const fa = mix(vec3(0.62, 0.72, 0.82), vec3(0.93, 0.96, 1), smoothstep(0.35, 0.75, fern));
        const fc = litSurf(fn, v, fa, 0.42, 0.04)
          .add(vec3(0.9, 0.95, 1).mul(pow(hash12(floor(p.xz.mul(260))), 60).mul(2).mul(max(dot(fn, U.keyDir), 0))));
        // The ice thins to clear at its edge, so the soup shows through.
        col.assign(mix(col, fc, kf.mul(mix(0.45, 0.95, smoothstep(edge.sub(0.02), edge.sub(0.12), dl)))));
      });
    });
    // The moonstone lights the soup from below, cold blue, slowly breathing.
    const sd = p.sub(U.stone.xyz);
    col.addAssign(lin(0.7, 0.13, 240).mul(U.stone.w).mul(exp(dot(sd, sd).div(-0.035))).mul(sin(U.time.mul(1.3)).mul(0.25).add(0.75)).mul(float(1).sub(T.mul(0.6))));
    return col;
  })();

  const geo = new RingGeometry(0, 1, 192, 96);
  geo.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.add(R.target);
  // The mirror tells the room from the things by the scene's background colour.
  mesh.onBeforeRender = (_r, scene) => { if (scene.background?.isColor) U.bg.value.copy(scene.background); };
  return {
    mesh,
    // Each frame: this step's fields, the level and the stir's dip.
    // The tip: the soup frame's shift, the rim's centre in that frame, and the pot's up.
    setTip(shift: [number, number, number], rimC: [number, number, number], up: [number, number, number]) {
      U.shift.value.set(...shift); U.rimC.value.set(...rimC); U.up.value.set(...up);
    },
    update(level: number, omega: number, flick: number, spin: number, time: number, tide: [number, number] = [0, 0], hole: [number, number, number, number] = [0, 0, 0, 1], heat = 0.5, marks: SoupMarks = {}) {
      U.heat.value = heat;
      if (froth) froth.value = marks.foam ?? 0;
      if (wet) wet.value = location.hash === '#dry' ? 0 : 1;
      // The floating things for the ring; extra things past MAXT are dropped.
      const th = marks.things ?? [], nt = Math.min(th.length, MAXT);
      for (let i = 0; i < nt; i++) TH[i].set(th[i][0], th[i][1], th[i][2], 0);
      uTh.array = TH;
      U.nt.value = nt;
      const f = marks.frost, st = marks.stone;
      U.frost.value.set(f?.[0] ?? 0, f?.[1] ?? 0, f?.[2] ?? 0, f && f[2] > 0 ? f[3] : 0);
      U.stone.value.set(st?.[0] ?? 0, st?.[1] ?? 0, st?.[2] ?? 0, st?.[3] ?? 0);
      R.target.position.y = level;
      U.tide.value.set(tide[0], 0, tide[1]);
      U.hole.value.set(hole[0], hole[1], hole[2], hole[3]);
      U.spin.value = spin; U.time.value = time;
      U.level.value = level;
      U.rs.value = soupR(level);
      U.dip.value = Math.min(omega * omega / 44, 0.2);
      U.funnel.value = Math.min(omega * omega * 0.006, 0.1) + (marks.whirl ?? 0) * 0.53;
      U.fire.value.set(flick, 0.42 * flick, 0.12 * flick);
      tR.value = ripples.tex(); tD.value = dye.dye(); tA.value = dye.aux();
    },
  };
}
