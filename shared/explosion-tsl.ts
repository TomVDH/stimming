// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Explosion for WebGPU: the director. It plays a kind's timeline (explosion-drive.ts) on parts that also work alone:
//   fluid3d-tsl.ts    moves the gas
//   sources-tsl.ts    the fire ball, the ground dust, the jet, the water column
//   billows-tsl.ts    the smoke: its lobes, light and shade
//   flame-tsl.ts      the fire in the smoke
//   mist-tsl.ts       the white rings, shrouds and dome
//   shockwave-tsl.ts  the front that bends the view, and its dust ring; the host's background pass draws it
// explosion.ts is the WebGL2 twin, with the same knobs (EXPLOSION_FX) and the same calls.
// The module imports no three.js. The toy passes the namespaces that it loads.
//
// Use:
//   const ex = createExplosion({ THREE, TSL, renderer, cells, cell, boxMin, unit });
//   await ex.compile();
//   scene.add(ex.mesh);                                 // or ex.march(eye, dir, tEnd) in a pass of your own
//   ex.set(kindValues('desert')); ex.fire('desert', { at: [0, 0, 0], power: 0.7 });
//   ex.tick(dt);                                        // each frame
// ex.sky, ex.sun, ex.sunDir and ex.bounce are the place's light; ex.light is the fire's own light, for the host's ground.
import { createBillows } from './billows-tsl.js';
import { createDrive } from './explosion-drive.js';
import { createFlame } from './flame-tsl.js';
import { createFluid3D } from './fluid3d-tsl.js';
import { createMist } from './mist-tsl.js';
import { createShockwave } from './shockwave-tsl.js';
import { fireBall, groundDust, ventJet, waterColumn } from './sources-tsl.js';

/** The kinds that need a part with no WebGPU version yet: a bursting wall, air drawn inward, paint, or dust with no air. */
export const NOT_YET = ['quarry', 'implosion', 'paint', 'moon', 'asteroid'];

export function createExplosion({ THREE, TSL, renderer, cells, cell, boxMin, floor = boxMin[1], unit = cell, noise = 96, soft = 2.5, pressure = 24 }) {
  const { If, float, max, min, mix, smoothstep, exp, uniform, vec2, vec3, vec4 } = TSL;
  const per = unit / cell, NF = vec3(...cells), size = cells.map(n => n * cell), center = boxMin.map((x, i) => x + size[i] / 2);
  const ball = fireBall(TSL, THREE), dust = groundDust(TSL, THREE, { unit }), jet = ventJet(TSL, THREE, { unit }), water = waterColumn(TSL, THREE, { unit });
  const flame = createFlame(TSL, THREE), wave = createShockwave(TSL, THREE), mist = createMist({ THREE, TSL, renderer, cells, cell, boxMin, unit, coarse: 1 });
  // The air: its wind, where the cloud stops rising, and the heat that freezing water gives off in the cap.
  const air = { wind: uniform(new THREE.Vector2()), lo: uniform(1e9), hi: uniform(2e9), stop: uniform(0), chill: uniform(0), boil: uniform(0), swell: uniform(0), cool: uniform(0), fall: uniform(0) };
  // The colours of the ground's dust and of mist, and the brown gas of a nuclear fire.
  const look = { dust: uniform(new THREE.Vector3()), mist: uniform(new THREE.Vector3()), nitro: uniform(0) };

  const gas = createFluid3D({
    THREE, TSL, renderer, cells, cell, boxMin, drift: 1 / 14, values: { weight: 0.4, turbFreq: 0.133 / unit, damping: 0.03, pressure },
    emit(v, x) {
      const { P, dt } = x, high = smoothstep(air.lo, air.hi, P.y);
      // The wind drags the gas; it grows with height.
      const blow = air.wind.mul(smoothstep(0, 42.857 * unit, P.y.sub(boxMin[1])).mul(0.75).add(0.25)), drag = exp(dt.mul(-0.12)).oneMinus();
      v.x.assign(mix(v.x, blow.x, drag)); v.z.assign(mix(v.z, blow.y, drag));
      // At the ceiling the gas stops rising and spreads sideways.
      v.y.mulAssign(min(dt.mul(air.stop).mul(high), 1).oneMinus());
      for (const part of [jet, ball, water, dust]) part.push(v, x);
    },
    // Dye: r smoke, g heat, b mist, a the part of the smoke that is dust.
    dye(x) {
      const { d, P, pc, dt, time, noise } = x, keep = max(air.fall.mul(dt).oneMinus(), 0).toVar();
      const ash = d.r.mul(keep).toVar(), heat = d.g.mul(max(air.cool.mul(dt).oneMinus(), 0)).toVar(), more = float(0).toVar();
      const blown = jet.feed(x);
      heat.addAssign(blown.heat); more.addAssign(blown.smoke);
      // At the ceiling the gas is as warm as the air, so it stays there.
      heat.mulAssign(min(dt.mul(air.chill).mul(smoothstep(air.lo, air.hi, P.y)), 1).oneMinus());
      // Water freezing in the cap gives off heat, in patches: each one pushes up a new tower.
      If(air.boil.greaterThan(0), () => {
        const high = smoothstep(0.55, 0.85, P.y.sub(floor).div(air.lo.sub(floor)));
        const spot = noise(P.div(unit).mul(0.17).add(vec3(0, time.mul(-0.05), time.mul(0.035)))).mul(0.65).add(noise(P.div(unit).mul(0.41).add(5).add(time.mul(0.04))).mul(0.35));
        const warm = air.boil.mul(high).mul(smoothstep(0.5, 0.72, spot)).mul(smoothstep(0.08, 0.5, ash)).toVar();
        heat.addAssign(max(warm.sub(heat), 0).mul(exp(dt.mul(-0.9)).oneMinus()));
        // The same water thickens the cloud, so the cap does not thin out as it grows.
        more.addAssign(warm.mul(0.11).mul(dt).mul(smoothstep(0.5, 1.6, ash).oneMinus()));
      });
      const burst = ball.feed({ ...x, ash });
      heat.assign(max(heat, burst.heat));
      // The fire warms the dust, so the updraft feeds the stem.
      const dirt = dust.feed(x);
      heat.addAssign(dirt.mul(0.8));
      more.addAssign(burst.smoke.add(dirt).add(water.feed(x)));
      const white = mist.feed({ ...x, was: d.b, heat });
      // Gas fades out before it meets the walls and the roof.
      const e = min(pc, NF.sub(pc)), fade = smoothstep(0, 4 * per, min(e.x, e.z)).mul(smoothstep(0, 4 * per, float(cells[1]).sub(pc.y)));
      return vec4(ash.add(more).clamp(0, 6), heat.clamp(0, 8), white, d.a.mul(keep).add(dirt).clamp(0, 6)).mul(fade);
    },
    // Hot smoke swells as it mixes with cold air.
    swell: (s, { P }) => air.swell.mul(min(s.g, 3)).mul(smoothstep(0.02, 0.3, s.r)).mul(smoothstep(4, 16, P.y.sub(boxMin[1]).div(unit))).add(water.swell(P)),
  });
  mist.ride(gas);

  const smoke = createBillows({
    THREE, TSL, renderer, gas, grid: cells, size, center, per, soft, floor, noise, flame,
    body: s => { const all = s.r.add(s.b); return vec2(all, s.b.div(max(all, 1e-4))); },
    tint({ s, soft: white }) {
      const c = mix(mix(smoke.u.tint, look.dust, s.a.div(max(s.r, 1e-3)).clamp(0, 1)), look.mist, white);
      // A fireball burns the air to brown nitrogen dioxide; it pales as the gas cools and water condenses.
      return c.mul(mix(vec3(1), vec3(0.74, 0.44, 0.22), look.nitro.mul(smoothstep(0.35, 2.6, s.g)).mul(white.oneMinus())));
    },
  });

  const drive = createDrive(THREE, { unit, floor, cell }, {
    gas(values) { gas.set(values); },
    lobes(values) { smoke.set({ ...values }); },
    move(dt) { feed(); sync(); gas.step(dt); mist.step(dt); smoke.step(dt); },
    wipe() { gas.clear(); mist.clear(); smoke.clear(); },
  });
  const { G, uniforms: L, shock } = drive;

  /** Hands the drive's numbers to the parts that move the gas. */
  function feed() {
    const a = G.uBall.value, k = G.uBallK.value, g = G.uGround.value, t = G.uTube.value, c = G.uCeil.value, [p, n, j] = [G.uJetP, G.uJetA, G.uJetK].map(q => q.value[0]);
    ball.u.at.value.set(a.x, a.y, a.z); ball.u.radius.value = a.w;
    ball.u.out.value = k.x; ball.u.heat.value = k.y; ball.u.smoke.value = k.z; ball.u.on.value = k.w;
    ball.u.flat.value = G.uShape.value.x; ball.u.ragged.value = G.uShape.value.y; ball.u.lift.value = G.uShape.value.z;
    for (const part of [dust, water, mist]) part.u.at.value.set(a.x, floor, a.z);
    dust.u.radius.value = g.x; dust.u.depth.value = g.y; dust.u.amount.value = g.z; dust.u.push.value = g.w;
    jet.u.at.value.set(p.x, p.y, p.z); jet.u.radius.value = p.w; jet.u.axis.value.set(n.x, n.y, n.z); jet.u.length.value = n.w;
    jet.u.speed.value = j.x; jet.u.heat.value = j.y; jet.u.smoke.value = j.z;
    water.u.radius.value = t.x; water.u.wall.value = t.y; water.u.speed.value = t.z; water.u.smoke.value = t.w; water.u.top.value = G.uTubeTop.value; water.u.crown.value = G.uCrown.value; water.u.flare.value = G.uFlare.value;
    mist.u.damp.value = G.uMoist.value; mist.u.dome.value.copy(G.uDome.value);
    air.wind.value.copy(G.uWind.value); air.lo.value = c.x; air.hi.value = c.y; air.stop.value = c.z; air.chill.value = c.w;
    air.boil.value = G.uBoil.value; air.swell.value = G.uSwell.value; air.cool.value = G.uCool.value; air.fall.value = G.uDiss.value;
  }
  const rgb = (to, from) => to.value.setRGB(from.value.x, from.value.y, from.value.z);
  /** Hands the light and the colours to the parts that draw. Call it before each picture. */
  function sync() {
    const s = smoke.u, m = L.uExSm.value, f = shock.uExFront.value;
    s.absorb.value = m.x; s.multi.value = m.y; s.powder.value = m.z; s.ambient.value = m.w; s.g.value = L.uExSmG.value;
    s.extinction.value = L.uExK.value.x; s.sunDir.value.copy(L.uExSunD.value); s.fireAt.value.copy(L.uExAt.value); s.reach.value = L.uExReach.value;
    for (const [to, from] of [[s.tint, L.uExTint], [s.sun, L.uExSun], [s.sky, L.uExSky], [s.bounce, L.uExBounce], [s.fire, L.uExGlow], [s.under, L.uExUnder]]) rgb(to, from);
    look.dust.value.copy(L.uExDust.value); look.mist.value.copy(L.uExSteam.value); look.nitro.value = L.uExNitro.value;
    flame.u.level.value = L.uExK.value.y; flame.u.from.value = L.uExK.value.z; flame.u.detail.value = L.uExTongue.value;
    flame.u.hot.value.copy(L.uExRampS.value); flame.u.middle.value.copy(L.uExRampM.value); flame.u.cool.value.copy(L.uExRampE.value);
    wave.u.at.value.set(f.x, f.y, f.z); wave.u.radius.value = f.w; wave.u.ground.value = shock.uExFrontY.value;
    wave.u.shell.value = shock.uExFrontK.value.x; wave.u.dust.value = shock.uExFrontK.value.y;
  }

  return Object.assign(drive, {
    gas, billows: smoke, flame, mist, wave, mesh: smoke.mesh, march: smoke.march, shade: smoke.shade, sync,
    /** The place's light, as Vector3s to set. */
    sun: L.uExSun.value, sky: L.uExSky.value, sunDir: L.uExSunD.value, bounce: L.uExBounce.value,
    /** Works out the shade again after a light moved, while the gas stands still. */
    relight() { sync(); smoke.light(); },
    /** Compiles the kernels off the critical path. Call it before the first shot. */
    async compile() { for (const part of [gas, mist, smoke]) await part.compile(); drive.start(); sync(); },
    dispose() { gas.dispose(); mist.dispose(); smoke.dispose(); },
  });
}
