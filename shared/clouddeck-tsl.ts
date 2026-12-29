// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Shared TSL: the cloud deck for WebGPURenderer (stimming-tjsk).
// The low deck has clouddeck.ts's shapes: dome cells on a cover map, broken by billows.
// Its light is new: each sample takes the sun that reaches its own height.
// So cloud near the sunset glows gold while the ground is dark.
// A thin high sheet, 7 km up, catches red light from below after the sun has gone.
//
//   const deck = makeCloudDeckTSL(THREE, TSL, renderer, { sky, skyAt });
//   deck.set({ cover: 0.35, high: 0.4 });   // any of CLOUDDECK_FX's keys
//   deck.light({ dir, gain: 20 * e, night: [r, g, b] });
//   deck.move(seconds, travel);
//   deck.view(camera, w, h);          // each frame, before the scene draws
//   c = deck.over(c, screenUV, d);    // the sky's colour with the cloud over it
//   c = deck.mirror(c, dir);          // the same for a reflection or a fill light
//   lit = lit.mul(deck.shade(P));     // the cloud's shadow at P, in metres
// The frame blends with the last ones: draw until deck.settled() is true.
// Distances in the shader are kilometres; the host gives metres.
import { FIT } from './air.js';
import { SMOKE } from './airmulti.js';
import { CLOUDDECK_FX, deckCut, deckStand, deckStep, deckTop, deckTravel } from './clouddeck-fx.js';
import { makeVolNoise } from './volnoise-tsl.js';

const R = 6371;

/**
 * sky is the host's sky bake: at(dir) and sunAt(h, mu).
 * skyAt(dir) gives the sky in the frame's own light; far cloud fades into it.
 */
export function makeCloudDeckTSL(G, T, renderer, { sky = null, skyAt = null, stormBase = null, steps = 34, lightSteps = 4, scale = 0.5, dome = [512, 144] } = {}) {
  const { Break, Fn, If, Loop, abs, asin, atan, clamp, cos, dot, exp, float, floor, fract, int, length, mat2, max, min, mix, normalize, pow, screenCoordinate, screenUV, select, sin, smoothstep, sqrt, step, texture, uniform, uv, vec2, vec3, vec4 } = T;
  const V = () => uniform(new G.Vector3()), look = { ...CLOUDDECK_FX.defaults };
  const u = {
    sun: V(), gain: uniform(1), night: V(), cut: uniform(0.8), high: uniform(0), time: uniform(0), from: uniform(new G.Vector2()), fromHigh: uniform(new G.Vector2()),
    base: uniform(look.base), top: uniform(look.top), sheet: uniform(look.sheet), dens: uniform(look.dens), eye: V(), haze: uniform(0), hazeKm: uniform(0.6), smoke: uniform(0),
    rx: V(), ry: V(), rz: V(), px: V(), py: V(), pz: V(), res: uniform(new G.Vector2(1, 1)),
    keep: uniform(0), keepDome: uniform(0), jit: uniform(0), box: uniform(new G.Vector4(0, 0, 1, 1)),
  };
  const vol = makeVolNoise(T, G, renderer);
  const bottom = () => stormBase ? stormBase.floor(u.base) : u.base;
  const stretch = x => clamp(x.sub(0.56).div(0.35), 0, 1);
  /* ---------- the low deck's shape ---------- */
  // three keeps a function's texture names from its first material.
  // So each pass calls shapes() for functions of its own.
  const shapes = () => {
    // Each shape is a real shader function: inlined copies make the compile slow.
    const fn = (name, type, inputs, f) => Fn(f).setLayout({ name, type, inputs: inputs.map(([n, t]) => ({ name: n, type: t })) });
    const read = fn('cdRead', 'vec4', [['p', 'vec3']], ([p]) => vol.read(p));
    // A smooth read: plain linear reads show the texels as flat facets.
    const soft = fn('cdSoft', 'vec4', [['p', 'vec3']], ([p]) => {
      const q = p.mul(64).add(0.5).toVar(), i = floor(q).toVar(), f = q.sub(i).toVar();
      return read(i.add(f.mul(f).mul(f.mul(-2).add(3))).sub(0.5).div(64));
    });
    // Cover on the map, about 0.2 to 0.8, from two slices turned at odd angles and scales.
    const coverAt = w => {
      const a = vec2(w.x.mul(0.825).add(w.y.mul(0.565)), w.x.mul(-0.565).add(w.y.mul(0.825))).div(70);
      const b = vec2(w.x.mul(-0.32).add(w.y.mul(0.947)), w.x.mul(-0.947).sub(w.y.mul(0.32))).div(27.2);
      return soft(vec3(a, 0.13)).r.mul(0.65).add(soft(vec3(b, 0.44)).r.mul(0.35)).sub(0.6).mul(2.4).add(0.2);
    };
    // Round lumps at two sizes; they rise slowly, so the tops boil.
    const billow = (w, y) => {
      const m = read(vec3(w.x.mul(0.8).sub(w.y.mul(0.6)), y.sub(u.time.mul(0.008)), w.x.mul(0.6).add(w.y.mul(0.8))).div(2.6)).toVar();
      return smoothstep(0.3, 0.7, m.b).mul(0.8).add(m.g.mul(0.4)).sub(0.58);
    };
    const billowFine = (w, y) => {
      const m = read(vec3(w.x.mul(0.47).add(w.y.mul(0.88)), y.mul(1.1).sub(u.time.mul(0.014)), w.y.mul(0.47).sub(w.x.mul(0.88))).add(3.7).div(0.8)).toVar();
      return m.g.mul(0.6).add(m.b.mul(0.4)).sub(0.48);
    };
    // Wisps tear the edges of near cloud.
    const wisp = (w, y) => read(vec3(w.x, y.mul(1.3).sub(u.time.mul(0.02)), w.y).add(1.3).div(0.27)).g.sub(0.5);
    // Density at p (x, height, z), 0 to 1, with the sample's depth in its dome, lump size and lumped depth.
    // fine adds small lumps, for the eye's march only; near sets its wisps.
    const shape = fine => ([p, edge, near]) => {
      const w = p.xz.add(u.from).toVar(), out = vec4(0, 0, 1, 0).toVar();
      const c = smoothstep(u.cut.sub(0.1), u.cut.add(0.14), coverAt(w)).toVar();
      If(c.greaterThan(0.001), () => {
        // More cover makes bigger, closer cells.
        const loc = clamp(stretch(soft(vec3(w.x, 3.1, w.y).div(7)).r).sub(c.oneMinus()).div(max(c, 0.05)), 0, 1).toVar();
        // The depth is measured round the dome, so the billows bulge its sides too.
        const base = stormBase ? stormBase.height(p, w, u.time, u.base, read).toVar() : u.base;
        const H = u.top.sub(base).mul(c.mul(0.6).add(0.27)).toVar(), hz = loc.oneMinus(), v = p.y.sub(base).add(0.1).div(max(H, 0.05));
        const sh = min(float(1).sub(sqrt(hz.mul(hz).add(v.mul(v)))).mul(H), p.y.sub(base).mul(1.5)).toVar(), A = loc.mul(0.45).add(0.25).toVar();
        If(sh.greaterThan(A.mul(-0.55)), () => {
          const fb = sh.add(A.mul(billow(w, p.y))).toVar();
          if (fine) {
            fb.addAssign(A.mul(0.4).mul(billowFine(w, p.y)));
            fb.addAssign(A.mul(0.3).mul(wisp(w, p.y)).mul(near));
          }
          out.assign(vec4(smoothstep(0, edge, fb).mul(smoothstep(base.sub(0.04), base.add(0.06), p.y)), sh, A, fb));
        });
      });
      return out;
    };
    const IN = [['p', 'vec3'], ['edge', 'float'], ['near', 'float']];
    const densEye = fn('cdEye', 'vec4', IN, shape(true)), densLight = fn('cdLight', 'vec4', IN, shape(false));
    // Optical depth toward the light, in growing steps.
    const depthTo = (p, dir) => {
      let od = float(0), st = 0.15, q = p, first = float(0);
      for (let j = 0; j < lightSteps; j++) {
        q = q.add(dir.mul(st));
        const probe = densLight(q, 0.2, 0);
        if (!j && stormBase) first = probe.w;
        od = od.add(probe.x.mul(st));
        st *= 1.9;
      }
      return { depth: od.mul(u.dens), first };
    };
    return { read, soft, densEye, densLight, depthTo };
  };

  /* ---------- the air ---------- */
  // Where a ray from the eye reaches height h on the curved Earth, in km.
  const reach = (dy, h) => sqrt(dy.mul(dy).add(h.sub(u.eye.y).mul(2 / R))).sub(dy).mul(R);
  // The air's mass from the eye to a point t km off at height y, for a layer of height H.
  const mass = (t, y, H) => {
    const e = u.eye.y, dh = y.sub(e), k = select(abs(dh).greaterThan(0.001), exp(e.div(-H)).sub(exp(y.div(-H))).mul(H).div(dh), exp(e.div(-H)));
    return t.mul(k);
  };
  // What the air lets through from there, by channel.
  const clearTo = (t, y) => {
    const hz = u.hazeKm, e = u.eye.y, dh = max(y.sub(e), 0.001);
    const low = t.mul(exp(e.div(hz).negate()).sub(exp(y.div(hz).negate()))).mul(hz).div(dh).mul(u.haze);
    return exp(vec3(...FIT.gas).mul(mass(t, y, 8)).add(mass(t, y, 1.2).mul(4.44e-3)).add(low).add(vec3(...SMOKE.ext).mul(mass(t, y, SMOKE.km)).mul(u.smoke).div(SMOKE.km)).negate());
  };
  // The sine of the light's height over a point's own horizon.
  const muAt = p => dot(normalize(vec3(p.x, p.y.add(R), p.z)), u.sun);
  const hg = (mu, g) => float(1 - g * g).div(pow(float(1 + g * g).sub(mu.mul(2 * g)), 1.5));
  const grain = p => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));

  /* ---------- the march ---------- */
  // The cloud along ray d. rgb is its light, a is what passes.
  const march = (d, N, fine) => {
    const { read, soft, densEye, densLight, depthTo } = shapes();
    const mu = dot(d, u.sun).toVar();
    const phase = mix(hg(mu, 0.72), hg(mu, -0.2), 0.35).add(1.5).toVar();
    const col = vec3(0).toVar(), Tr = float(1).toVar();
    // The sky that fills the shade: overhead, toward the light and away from it.
    const zen = skyAt(vec3(0, 1, 0)).toVar(), flat = normalize(vec3(u.sun.x, 0, u.sun.z).add(1e-5));
    const glow = skyAt(normalize(vec3(flat.x, 0.1, flat.z))).toVar(), away = skyAt(normalize(vec3(flat.x.negate(), 0.12, flat.z.negate()))).toVar();
    const topSky = zen.mul(0.6).add(glow.mul(0.2)).add(away.mul(0.2)).add(u.night).toVar();
    const lowSky = glow.mul(0.34).add(away.mul(0.34)).add(zen.mul(0.12)).add(u.night).toVar();
    const behind = skyAt(d).toVar();

    const t0 = reach(d.y, bottom()).toVar(), t1 = min(reach(d.y, u.top.add(0.4)), t0.add(60)).toVar();
    If(d.y.greaterThan(0.001).and(t0.lessThan(150)), () => {
      // Steps start short and grow, so far cloud reaches the horizon.
      const len = t1.sub(t0).toVar(), ds = min(len.div(N), 0.3).toVar();
      const grow = clamp(pow(max(len.div(ds.mul(N)), 1), 1.7 / N), 1, 1.3).toVar();
      const t = t0.add(ds.mul(fract(grain(screenCoordinate.xy).add(u.jit)))).toVar();
      const near = int(0).toVar(), k = int(0).toVar(), seen = float(0).toVar(), dist = float(0).toVar();
      Loop(88, () => {
        If(k.greaterThanEqual(N).or(t.greaterThan(t1)).or(Tr.lessThan(0.02)), () => { Break(); });
        // Near cloud the march takes short steps, so edges come out sharp.
        const st = select(near.greaterThan(0), ds.mul(0.3), ds).toVar();
        const p = u.eye.add(d.mul(t)).toVar();
        p.y.addAssign(t.mul(t).div(2 * R));
        const s = (fine ? densEye : densLight)(p, t.mul(0.008).add(0.1), exp(t.mul(-0.06))).toVar(), dn = s.x;
        If(dn.greaterThan(0.002).and(near.equal(0)), () => {
          near.assign(6);
          t.subAssign(ds.mul(0.7));
        }).Else(() => {
          If(dn.greaterThan(0.002), () => {
            near.assign(6);
            const h01 = clamp(p.y.sub(u.base).div(max(u.top.sub(u.base), 0.1)), 0, 1);
            // Beer's law in three scatter orders; each goes deeper at half the light.
            const probe = depthTo(p, u.sun), od = probe.depth.toVar();
            const Tl = exp(od.negate()).add(exp(od.mul(-0.3)).mul(0.5)).add(exp(od.mul(-0.1)).mul(0.16));
            // Powder: thin edges that face away from the light look dark.
            const powder = float(1).sub(exp(dn.mul(u.dens).mul(-0.6)));
            const key = sky.sunAt(p.y, muAt(p)).mul(u.gain);
            const S = key.mul(Tl).mul(phase).mul(mix(1, powder, 0.4)).mul(0.3).toVar();
            // Lump crowns catch the sky; creases deep in a dome do not.
            const crease = clamp(float(0.7).sub(s.y.mul(1.4).div(max(s.z, 0.05))), 0.15, 1.2);
            const open = exp(max(s.w, 0).mul(-3)).mul(crease);
            S.addAssign(mix(lowSky, topSky, h01).mul(open.mul(0.8).add(0.3)));
            if (stormBase) S.assign(stormBase.light(S, key, lowSky, s.w.sub(probe.first).div(0.15), u.sun.y, h01.oneMinus(), open, u.dens,
              { p, base: u.base, ray: d, sun: u.sun, od, phase }));
            const a = float(1).sub(exp(dn.mul(st).mul(u.dens).negate())), w = Tr.mul(a).toVar();
            col.addAssign(S.mul(w));
            dist.addAssign(t.mul(w));
            seen.addAssign(w);
            Tr.mulAssign(a.oneMinus());
          }).Else(() => {
            If(near.greaterThan(0), () => { near.subAssign(1); });
          });
          t.addAssign(st);
          If(near.equal(0), () => { ds.mulAssign(grow); k.addAssign(1); });
        });
      });
      // The air in front of the cloud, at its mean distance.
      const far = dist.div(max(seen, 1e-4)).toVar(), y = u.eye.y.add(d.y.mul(far)).add(far.mul(far).div(2 * R));
      const air = clearTo(far, y).toVar();
      col.assign(col.mul(air).add(behind.mul(air.oneMinus()).mul(seen)));
    });

    /* the high sheet */
    const th = reach(max(d.y, 0.004), u.sheet).toVar();
    If(u.high.greaterThan(0.001).and(d.y.greaterThan(0.004)), () => {
      const p = u.eye.add(d.mul(th)).toVar(), w = p.xz.add(u.fromHigh).toVar();
      // Streaks lie along the wind; ripples cross them.
      const q = vec2(w.x.mul(0.94).add(w.y.mul(0.34)), w.y.mul(0.94).sub(w.x.mul(0.34))).toVar();
      const fade = exp(th.mul(-0.011)).toVar();
      const sheetAt = (o, rip) => {
        const g = q.add(o).toVar(), warp = soft(vec3(g.div(61), 0.71)).b.sub(0.4);
        const big = stretch(soft(vec3(g.x.div(140), g.y.div(90), 0.27)).r), streak = stretch(soft(vec3(g.x.div(48), g.y.div(13).add(warp.mul(0.7)), 0.83)).r);
        // Rows of small puffs, as in a mackerel sky; far ones merge.
        const lump = read(vec3(g.x.div(9).add(warp.mul(2)), g.y.div(5), 0.39)).toVar(), dots = read(vec3(g.x.div(4.1).add(warp.mul(3)), g.y.div(2.3), 0.61)).toVar();
        const puffs = smoothstep(0.34, 0.74, lump.b.mul(0.6).add(mix(0.5, dots.b, fade).mul(0.5)).add(lump.g.mul(0.1))).toVar();
        // The puffs break the sheet's edges too.
        const body = smoothstep(float(0.98).sub(u.high.mul(0.8)), float(1.3).sub(u.high.mul(0.5)), big.mul(0.6).add(streak.mul(0.5)).add(puffs.sub(0.5).mul(0.34)));
        return rip ? body.mul(mix(0.55, mix(puffs, streak, 0.15).mul(1.45), fade.mul(0.85).add(0.1))) : body.mul(puffs.mul(0.6).add(0.3));
      };
      const b = sheetAt(vec2(0), true).toVar(), od = b.mul(2.1).toVar();
      // The light comes in edge-on at sunset: the near side of each lump shades the far side.
      const sl = vec2(u.sun.x.mul(0.94).add(u.sun.z.mul(0.34)), u.sun.z.mul(0.94).sub(u.sun.x.mul(0.34)));
      const block = sheetAt(sl.mul(1.1), false).mul(1.6).toVar();
      const lightIn = exp(block.negate()).mul(0.75).add(0.25);
      const key = sky.sunAt(u.sheet, muAt(p)).mul(u.gain);
      const ph = hg(mu, 0.75).mul(0.28).add(hg(mu, 0.2).mul(0.35)).add(0.55);
      // A sun under the sheet's own horizon lights it from below, full on the side we see.
      const under = mix(0.6, 0.34, smoothstep(-0.02, 0.07, muAt(p)));
      const S = key.mul(ph).mul(lightIn).mul(under).add(zen.mul(0.35).add(away.mul(0.2)).add(u.night.mul(0.6)));
      const slant = od.div(max(d.y, 0.16)).mul(0.55), a = float(1).sub(exp(slant.negate())).mul(smoothstep(0.004, 0.05, d.y)).toVar();
      const air = clearTo(th, u.sheet);
      col.addAssign(mix(behind, S, air).mul(a).mul(Tr));
      Tr.mulAssign(a.oneMinus());
    });
    return vec4(col, Tr);
  };

  /* ---------- the view, at part size ---------- */
  const target = (w, h, o = {}) => new G.RenderTarget(w, h, { type: G.HalfFloatType, depthBuffer: false, minFilter: G.LinearFilter, magFilter: G.LinearFilter, generateMipmaps: false, ...o });
  const flatMat = node => { const m = new G.NodeMaterial(); m.depthTest = m.depthWrite = false; m.fragmentNode = node; return m; };
  let a = target(1, 1), b = target(1, 1);
  const last = texture(a.texture), now = texture(b.texture);
  const quad = new G.QuadMesh(flatMat(Fn(() => {
    const s = screenUV;
    const d = normalize(u.rz.add(u.rx.mul(s.x.mul(2).sub(1))).add(u.ry.mul(float(1).sub(s.y.mul(2))))).toVar();
    const c = march(d, steps, true).toVar();
    // The cloud is far, so last frame's place for a ray needs the camera's turn only.
    const f = dot(d, u.pz), p = vec2(dot(d, u.px), dot(d, u.py)).div(max(f, 1e-4)), was = vec2(p.x.mul(0.5).add(0.5), float(0.5).sub(p.y.mul(0.5))).toVar();
    const inside = step(abs(was.x.sub(0.5)), 0.5).mul(step(abs(was.y.sub(0.5)), 0.5)).mul(step(0.001, f));
    return mix(c, last.sample(was).level(0), u.keep.mul(inside));
  })()));

  /* ---------- the whole sky, small, for mirrors and fill light ---------- */
  const domeOpt = { wrapS: G.RepeatWrapping };
  let da = target(dome[0], dome[1], domeOpt), db = target(dome[0], dome[1], domeOpt);
  const domeLast = texture(da.texture), domeNow = texture(db.texture);
  const domeQuad = new G.QuadMesh(flatMat(Fn(() => {
    const p = uv(), az = p.x.sub(0.5).mul(Math.PI * 2), e = p.y.mul(p.y).mul(Math.PI / 2);
    const d = vec3(sin(az).mul(cos(e)), sin(e), cos(az).mul(cos(e)).negate()).toVar();
    return mix(march(d, 18, false), domeLast.sample(p).level(0), u.keepDome);
  })()));
  const domeUV = d => vec2(atan(d.x, d.z.negate()).div(2 * Math.PI).add(0.5), sqrt(asin(clamp(d.y, 0, 1)).div(Math.PI / 2)));

  /* ---------- the shadow on the ground ---------- */
  const SHADE = 256, shadeT = target(SHADE, SHADE);
  const shadeQuad = new G.QuadMesh(flatMat(Fn(() => {
    const { densLight } = shapes();
    const q = u.box.xy.add(uv().mul(u.box.z)), up = max(u.sun.y, 0.05), ds = u.top.add(0.4).sub(bottom()).div(up).div(10).toVar();
    const p = vec3(q.x, bottom(), q.y).add(u.sun.mul(ds.mul(0.5))).toVar(), od = float(0).toVar();
    Loop(10, () => { od.addAssign(densLight(p, 0.3, 0).x.mul(ds)); p.addAssign(u.sun.mul(ds)); });
    // The tail lets some light through thick cloud, as it scatters.
    return vec4(vec3(max(exp(od.mul(u.dens).negate()), exp(od.mul(u.dens).mul(-0.15)).mul(0.3))), 1);
  })()));
  const shadeTex = texture(shadeT.texture);

  let frame = 0, tick = 0, domeFrame = 0, lit = false, shadeDue = true, first = true, w0 = 0, h0 = 0, most = 0.94;
  const X = new G.Vector3(), Y = new G.Vector3(), Z = new G.Vector3();
  const NEED = 28, DOME = 10;
  let gone = deckTravel(0);
  const stand = () => { const [x, z, hx, hz] = deckStand(look.pattern, gone); u.from.value.set(x, z); u.fromHigh.value.set(hx, hz); };
  const anew = () => { frame = 0; domeFrame = 0; shadeDue = true; };
  const paint = (q, t) => { renderer.setRenderTarget(t); q.render(renderer); };
  return {
    u,
    /** Sets any of CLOUDDECK_FX's keys; the rest keep their values. */
    set(next) {
      let moved = stormBase?.set(next) || first;
      for (const key of Object.keys(look)) if (next[key] !== undefined && next[key] !== look[key]) { look[key] = next[key]; moved = true; }
      if (!moved) return;
      const k = Math.min(1, Math.max(0, look.cover)), { base } = look;
      u.cut.value = deckCut(k);
      u.base.value = base; u.sheet.value = look.sheet; u.dens.value = look.dens;
      u.top.value = deckTop(k, base, look.top);
      u.box.value.w = 1 - 0.85 * k;
      u.high.value = Math.min(1, Math.max(0, look.high));
      stand();
      anew();
    },
    /** The light: its direction, its scale in the frame, a floor for night, and the air's haze and smoke. */
    light({ dir, gain, night = [0, 0, 0], haze = 0, hazeKm = 0.6, smoke = 0 }) {
      u.sun.value.set(...dir);
      u.gain.value = gain;
      u.night.value.set(...night);
      u.haze.value = haze; u.hazeKm.value = hazeKm; u.smoke.value = smoke;
      anew();
    },
    /** Sets the clock in seconds. travel is how far the wind has carried the cloud, from makeConditions(); without it the deck drifts by itself. */
    move(t, travel = deckTravel(t)) {
      const go = Math.max(Math.abs(t - u.time.value), deckStep(travel, gone));
      // Fast cloud keeps less of the last frame, so it does not smear.
      most = Math.max(0.7, 0.94 - 0.24 * go);
      if (!go) return;
      u.time.value = t; gone = { low: { ...travel.low }, high: { ...travel.high } }; stand(); domeFrame = Math.min(domeFrame, DOME - 1);
      shadeDue = true;
    },
    /** The shadow's square on the map: its middle and size, in metres. */
    shadeBox(x, z, size) { u.box.value.set((x - size / 2) / 1000, (z - size / 2) / 1000, size / 1000, u.box.value.w); shadeDue = true; },
    /** True when more frames would change nothing. */
    settled: () => frame >= NEED,
    /** True when the small map of the whole sky stands still. */
    domeSettled: () => domeFrame >= DOME,
    /** Draws the cloud for this camera, on a frame of w x h pixels. */
    view(camera, w, h) {
      vol.bake();
      const keep = renderer.getRenderTarget(), pw = Math.max(1, Math.round(w * scale)), ph = Math.max(1, Math.round(h * scale));
      if (pw !== w0 || ph !== h0) { a.setSize(pw, ph); b.setSize(pw, ph); w0 = pw; h0 = ph; frame = 0; }
      u.px.value.copy(X); u.py.value.copy(Y); u.pz.value.copy(Z);
      const e = camera.projectionMatrix.elements, tx = 1 / e[0], ty = 1 / e[5];
      camera.matrixWorld.extractBasis(X, Y, Z);
      Z.negate();
      u.rx.value.copy(X).multiplyScalar(tx); u.ry.value.copy(Y).multiplyScalar(ty); u.rz.value.copy(Z);
      X.multiplyScalar(1 / tx); Y.multiplyScalar(1 / ty);
      if (first) { u.px.value.copy(X); u.py.value.copy(Y); u.pz.value.copy(Z); first = false; }
      if (!u.px.value.equals(X) || !u.pz.value.equals(Z)) frame = Math.min(frame, 16);
      u.eye.value.set(camera.position.x / 1000, Math.max(camera.position.y, 1) / 1000, camera.position.z / 1000);
      // The grain turns every frame, or a moving camera would keep one pattern.
      u.jit.value = (tick++ % 1000 * 0.618034) % 1;
      if (domeFrame < DOME) {
        [da, db] = [db, da];
        domeLast.value = da.texture; domeNow.value = db.texture;
        u.keepDome.value = domeFrame ? Math.min(0.85, 1 - 1 / (domeFrame + 1)) : 0;
        paint(domeQuad, db);
        domeFrame++;
      }
      if (shadeDue) { paint(shadeQuad, shadeT); shadeDue = false; }
      [a, b] = [b, a];
      last.value = a.texture; now.value = b.texture;
      // The first frames take an even share; then each new one takes a tenth or less.
      u.keep.value = frame ? Math.min(most, 1 - 1 / (frame + 1)) : 0;
      paint(quad, b);
      frame++;
      renderer.setRenderTarget(keep);
    },
    /** A colour behind the cloud, with the cloud over it, at a place on the screen. */
    over: (c, at) => { const k = now.sample(at).level(0); return c.mul(k.a).add(k.rgb); },
    /** The same along any ray over the horizon, from the small map of the whole sky. */
    mirror: (c, d) => { const k = domeNow.sample(domeUV(d)).level(0); return c.mul(k.a).add(k.rgb); },
    /** 1 in full sun, near 0 under thick cloud, for a point in metres. */
    shade: P => {
      const q = P.div(1000), c = q.xz.add(u.sun.xz.mul(bottom().sub(q.y)).div(max(u.sun.y, 0.05))).sub(u.box.xy).div(u.box.z), e = min(c, c.oneMinus());
      // Past the map's edge, the shadow fades to the cover's mean.
      return mix(u.box.w, shadeTex.sample(vec2(c.x, c.y.oneMinus())).level(0).r, smoothstep(0, 0.05, min(e.x, e.y)));
    },
    dispose() {
      for (const t of [a, b, da, db, shadeT]) t.dispose();
      for (const q of [quad, domeQuad, shadeQuad]) q.material.dispose();
      vol.dispose();
    },
  };
}
