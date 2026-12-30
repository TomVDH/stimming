// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Sources for a gas on WebGPU: the parts of a blast that put smoke, heat and speed into fluid3d-tsl.ts.
// Each is one part with its own numbers in u, so a toy takes only those that it needs:
//   fireBall     a ball of hot smoke that pushes out once
//   groundDust   a disc of dust on the ground, for the ring that runs out and the stem that rises
//   ventJet      a jet from a nozzle
//   waterColumn  a hollow column of water
// Lengths are in world units, and `unit` is the length that the shapes are made for.
//
// Use, in the hooks of createFluid3D():
//   const dust = groundDust(TSL, THREE, { unit });
//   emit: (v, x) => { dust.push(v, x); },
//   dye: x => { const more = dust.feed(x); ... }        // the smoke that comes in during this step

/** 1 up to `full`, then down to 0 at `none`. */
const fade = (T, full, none, x) => T.smoothstep(full, none, x).oneMinus();

/** A ball of hot smoke. feed() gives { smoke, heat }: smoke fills the ball up to u.smoke, and heat is what the ball holds. */
export function fireBall(T, G) {
  const { vec3, float, If, length, max, min, mix, normalize, pow, uniform } = T;
  const u = {
    at: uniform(new G.Vector3()), radius: uniform(1), on: uniform(0),
    // Its push outward, its heat and its smoke.
    out: uniform(0), heat: uniform(0), smoke: uniform(0),
    // How flat it is, how much it breaks into rays and lumps, and its push upward.
    flat: uniform(1), ragged: uniform(0), lift: uniform(0),
  };
  // A chemical fireball is lumpy; a nuclear one is round.
  const reach = (P, noise) => {
    const d = P.sub(u.at).mul(vec3(1, u.flat, 1)).toVar(), r = length(d).toVar();
    If(u.ragged.greaterThan(0), () => {
      const n = d.div(max(r, 1)).toVar();
      r.divAssign(mix(float(1), noise(n.mul(2.6).add(4)).mul(0.75).add(0.62).add(noise(n.mul(7).add(9)).sub(0.5).mul(0.35)), min(u.ragged, 1)));
    });
    return r;
  };
  return {
    u,
    push(v, { P, noise }) {
      If(u.on.greaterThan(0), () => {
        const d = P.sub(u.at).toVar(), k = fade(T, u.radius.mul(0.6), u.radius, reach(P, noise)).mul(u.on);
        // Thrown dirt goes out in rays, some fast and some slow.
        const ray = mix(float(1), pow(noise(normalize(d.add(1e-3)).mul(5.5).add(11)), 2).mul(2.6).add(0.25), u.ragged).toVar();
        v.assign(mix(v, d.div(max(u.radius, 1)).mul(u.out).mul(ray).add(vec3(0, u.lift.mul(ray), 0)), k.mul(0.5)));
      });
    },
    feed({ P, noise, ash }) {
      const smoke = float(0).toVar(), heat = float(0).toVar();
      If(u.on.greaterThan(0), () => {
        const r = reach(P, noise);
        smoke.assign(max(u.smoke.mul(u.on).mul(fade(T, u.radius.mul(0.6), u.radius, r)).sub(ash), 0));
        // The fire reaches past the smoke, so the ball's skin glows.
        heat.assign(u.heat.mul(u.on).mul(fade(T, u.radius.mul(0.95), u.radius.mul(1.35), r)));
      });
      return { smoke, heat };
    },
  };
}

/** Dust on the ground round a point. feed() gives the dust that rises in this step. */
export function groundDust(T, G, { unit }) {
  const { If, float, length, max, uniform } = T;
  const u = { at: uniform(new G.Vector3()), radius: uniform(1), depth: uniform(unit * 2.5), amount: uniform(0), push: uniform(0) };
  const layer = P => fade(T, u.radius.mul(0.5), u.radius, length(P.xz.sub(u.at.xz))).mul(fade(T, float(0), u.depth, P.y.sub(u.at.y)));
  return {
    u,
    push(v, { P, dt }) {
      If(u.push.notEqual(0), () => {
        const d = P.xz.sub(u.at.xz), k = d.div(max(length(d), unit)).mul(u.push).mul(layer(P)).mul(dt).toVar();
        v.x.addAssign(k.x); v.z.addAssign(k.y);
      });
    },
    feed({ P, dt, time, noise }) {
      const more = float(0).toVar();
      If(u.amount.greaterThan(0), () => { more.assign(u.amount.mul(layer(P)).mul(noise(P.div(unit).mul(0.35).add(time.mul(0.3))).mul(1.2).add(0.4)).mul(dt)); });
      return more;
    },
  };
}

/** A jet from a nozzle. feed() gives { smoke, heat } for this step; only the nozzle loads the gas. */
export function ventJet(T, G, { unit }) {
  const { If, dot, float, length, mix, uniform } = T;
  const u = { at: uniform(new G.Vector3()), axis: uniform(new G.Vector3(0, 1, 0)), radius: uniform(1), length: uniform(0), speed: uniform(0), heat: uniform(0), smoke: uniform(0) };
  // 1 on the axis, 0 outside.
  const core = P => {
    const d = P.sub(u.at).toVar(), t = dot(d, u.axis).toVar();
    return { t, k: fade(T, u.radius.mul(0.35), u.radius, length(d.sub(u.axis.mul(t)))).mul(t.greaterThan(-unit).and(t.lessThan(u.length)).select(float(1), float(0))) };
  };
  return {
    u,
    push(v, { P }) { If(u.length.greaterThan(0), () => { v.assign(mix(v, u.axis.mul(u.speed), core(P).k.mul(0.9))); }); },
    feed({ P, dt }) {
      const smoke = float(0).toVar(), heat = float(0).toVar();
      If(u.length.greaterThan(0), () => {
        const { t, k } = core(P), load = k.mul(fade(T, float(unit), float(3 * unit), t)).mul(2.5).mul(dt).toVar();
        smoke.assign(load.mul(u.smoke)); heat.assign(load.mul(u.heat));
      });
      return { smoke, heat };
    },
  };
}

/** A hollow column of water. feed() gives its spray for this step, and swell() its push up through the solid ground. */
export function waterColumn(T, G, { unit }) {
  const { If, abs, float, length, max, mix, smoothstep, uniform, vec3 } = T;
  const u = {
    at: uniform(new G.Vector3()), radius: uniform(1), wall: uniform(1), speed: uniform(0), smoke: uniform(0),
    // How high the water has been thrown, in units, and how far the column leans out for each unit of height.
    top: uniform(5), flare: uniform(0),
    // How much the crown curls out, 0 to 1.
    crown: uniform(0),
  };
  const sheet = (P, top) => {
    const h = P.y.sub(u.at.y).div(unit).toVar();
    // The column leans out a little. Its crown curls out to three radii.
    const lean = h.mul(0.012).add(1).add(smoothstep(0.55, 1, h.div(u.top)).mul(2).mul(u.crown));
    return fade(T, u.wall.mul(0.3), u.wall, abs(length(P.xz.sub(u.at.xz)).sub(u.radius.mul(lean)).sub(h.mul(u.flare)))).mul(fade(T, float(top).mul(0.7), float(top), h));
  };
  return {
    u,
    push(v, { P }) {
      If(u.speed.greaterThan(0), () => {
        const d = P.xz.sub(u.at.xz), way = d.div(max(length(d), unit)).mul(u.speed).mul(u.flare.add(0.05).add(smoothstep(0.72, 1, P.y.sub(u.at.y).div(unit).div(u.top)).mul(u.crown.add(1).mul(0.75)))).toVar();
        v.assign(mix(v, vec3(way.x, u.speed, way.y), sheet(P, u.top).mul(0.8)));
      });
    },
    feed({ P, dt, time, noise }) {
      const more = float(0).toVar();
      If(u.smoke.greaterThan(0), () => { more.assign(u.smoke.mul(sheet(P, 5)).mul(noise(P.div(unit).mul(0.6).add(time)).add(0.5)).mul(dt)); });
      return more;
    },
    swell: P => max(u.speed, 0).div(4 * unit).mul(sheet(P, 5)),
  };
}
