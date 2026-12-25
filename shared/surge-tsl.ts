// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Surge for WebGPU: a dense cloud that runs over the ground. This is the main version; surge.ts is the WebGL2 twin.
// It is an ash flow, a snow avalanche or a dust front. surge-map.ts says when the front reaches each place.
// There is no gas: the cloud's shape follows from the map and the time, so any moment can be drawn at once.
// The module imports no three.js. The toy passes the namespaces that it loads.
//
// Use:
//   const sg = createSurge({ THREE, TSL, renderer });
//   sg.set(values);                                        // SURGE_FX
//   sg.over(height, { x, z, size }, [[x0, z0]]);           // the ground, and where the cloud starts; again after a Run knob
//   sg.to(seconds);                                        // since the start; under 0 there is no cloud
//   const c = sg.march(eye, dir, tEnd);                    // inside Fn(): light, and cover in w. tEnd is where the ray stops
//   sg.shade(p)                                            // the sunlight that gets through the cloud to a point
// sg.u holds the light: sunDir, sun, sky; and a fire: fireAt, fire, reach.
import { SURGE, surgeKnobs } from './surge-fx.js';
import { surgeMap, WAKES } from './surge-map.js';
import { makeVolCube } from './volnoise-tsl.js';

/** The march's steps, and the most cells across the map. */
const STEPS = 100, CELLS = 192;

export function createSurge({ THREE, TSL, renderer, steps = STEPS, cells = CELLS }) {
  const { Fn, If, Loop, Break, Continue, vec2, vec3, vec4, float, uniform, texture, screenCoordinate, interleavedGradientNoise, smoothstep, mix, min, max, clamp, dot, exp, pow, length, normalize, sin, sqrt, step: edge } = TSL;
  const cube = makeVolCube(TSL, THREE, renderer, 64), noise = cube.read;
  const V3 = (...a) => uniform(new THREE.Vector3(...a)), V4 = () => uniform(new THREE.Vector4());
  const u = {
    time: uniform(-1), a: V4(), b: V4(), c: V4(), tint: V3(), steps: uniform(steps),
    // The low corner, one over the side, and the cells across.
    box: V4(),
    sunDir: V3(0, 1, 0), sun: V3(1, 1, 1), sky: V3(0.3, 0.3, 0.3), fireAt: V3(), fire: V3(), reach: uniform(1500),
  };
  const blank = new THREE.DataTexture(new Float32Array([1e4, 0, 0, 0]), 1, 1, THREE.RGBAFormat, THREE.FloatType);
  blank.needsUpdate = true;
  const sheet = texture(blank);
  let values = { ...SURGE }, place = null, map = null;

  const mapAt = p => sheet.sample(p.sub(u.box.xy).mul(u.box.z).mul(u.box.w.sub(1)).add(0.5).div(u.box.w)).level(0);

  // The cloud without its billows: metres inside it, age in seconds, and the lobes' own place.
  // A plain function: TSL writes it into its caller.
  const bodyAt = p => {
    const m = mapAt(p.xz).toVar(), v = max(length(m.zw), 1).toVar(), way = m.zw.div(v).toVar(), h = p.y.sub(m.y).toVar(), H = u.a.x;
    const n = noise(vec3(p.xz.div(1900), 0.37)).toVar(), power = smoothstep(...WAKES, v).toVar();
    // Tongues run ahead of the rest.
    const back = u.time.sub(m.x).mul(v).add(n.b.mul(0.6).add(n.r.mul(0.4)).sub(0.55).mul(4).mul(u.c.x).mul(power)).toVar();
    // The nose leans out over the ground, most at a third of its height.
    back.addAssign(sin(pow(clamp(h.div(H.mul(0.85)), 0, 1), 0.62).mul(3.1416)).mul(H).mul(0.55).mul(u.c.y).mul(power));
    const age = max(back.div(v), 0).toVar();
    // A tall head, a lower body, and heaps that grow behind it.
    const x = clamp(back.div(H.mul(1.1)), 0, 1).oneMinus().toVar(), ride = u.b.y.mul(v).mul(16).mul(exp(age.div(-16)).oneMinus()).toVar();
    const heap = noise(vec3(p.xz.sub(way.mul(ride)).div(1500), 0.83)).r;
    const top = H.mul(power).mul(sqrt(max(x.mul(x).oneMinus(), 0))).mul(mix(1, 0.72, smoothstep(1, 4, back.div(H)))).mul(u.c.z.mul(exp(age.div(-45)).oneMinus()).add(1)).mul(heap.mul(1.3).add(0.3)).mul(exp(age.div(u.b.w).mul(-0.45)));
    return { inside: min(top.sub(h), back).sub(power.oneMinus().mul(150)).toVar(), age, h, at: vec3(p.x.sub(way.x.mul(ride)), p.y.sub(u.b.z.mul(50).mul(exp(age.div(-50)).oneMinus())), p.z.sub(way.y.mul(ride))).toVar() };
  };
  // Metres inside with the billows on; the share of the big lobe, 0 in a crease; age; and height over the ground.
  const lobesAt = Fn(([p, fine]) => {
    const { inside, age, h, at } = bodyAt(p), q = at.div(u.a.y.mul(4)).toVar(), L = u.a.y;
    // Far from the cloud its billows do not matter.
    const big = float(0.5).toVar(), d = inside.toVar();
    If(d.greaterThan(L.mul(-2)), () => { big.assign(noise(q).b); });
    d.addAssign(big.sub(0.62).mul(L).mul(1.9).mul(u.a.z));
    If(fine.greaterThan(0).and(d.greaterThan(L.mul(-0.6))), () => {
      const s = noise(q.mul(2.9).add(0.31)).b.toVar();
      d.addAssign(s.sub(0.55).mul(L).mul(0.75).mul(u.a.w).mul(fine));
      d.addAssign(noise(q.mul(7.7).add(0.67)).g.sub(0.5).mul(L).mul(0.26).mul(u.a.w).mul(fine));
      big.assign(big.mul(0.7).add(s.mul(0.3)));
    });
    return vec4(d, big, age, h);
  });
  // How thick the cloud is, 0 to 1. An old cloud goes soft and thin.
  const thick = s => { const old = s.z.div(u.b.w); return smoothstep(0, u.a.y.mul(old.mul(1.6).add(0.14)), s.x).mul(exp(old.mul(old).mul(-1.2))); };
  // What stands between a point and the sun, in metres of full cloud.
  const between = Fn(([p]) => {
    const od = float(0).toVar(), far = u.a.y.mul(0.35).toVar(), was = float(0).toVar();
    Loop(3, () => {
      od.addAssign(thick(lobesAt(p.add(u.sunDir.mul(far)), float(0))).mul(far.sub(was)));
      was.assign(far); far.mulAssign(2.8);
    });
    return od;
  });
  const hg = (c, g) => float(1 - g * g).div(pow(max(c.mul(-2 * g).add(1 + g * g), 1e-3), 1.5));

  // One sample a turn. state: 0 outside, 1 to 4 halving the last step to find the edge, 5 inside.
  const march = Fn(([ro, rd, tEnd]) => {
    const col = vec3(0).toVar(), tr = float(1).toVar(), t = float(0).toVar(), low = float(0).toVar(), high = float(0).toVar(), state = float(0).toVar(), pace = float(1).toVar(), grain = interleavedGradientNoise(screenCoordinate).toVar();
    const mu = dot(rd, u.sunDir).toVar(), phase = hg(mu, 0.55).mul(0.5).add(hg(mu, -0.2).mul(0.5)).toVar();
    If(u.time.greaterThan(0), () => {
      Loop({ start: 0, end: u.steps, type: 'int', condition: '<' }, () => {
        If(t.greaterThan(tEnd).or(tr.lessThan(0.015)), () => { Break(); });
        // Later samples stand farther apart, so a grazing ray still reaches its end.
        pace.addAssign(0.03);
        const small = t.mul(0.0035).add(9).toVar(), p = ro.add(rd.mul(t)).toVar();
        const s = lobesAt(p, smoothstep(9000, 2500, t)).toVar(), d = thick(s).toVar(), hit = d.greaterThan(0.004).toVar();
        If(state.greaterThan(0.5).and(state.lessThan(4.5)), () => {
          If(hit, () => { high.assign(t); }).Else(() => { low.assign(t); });
          state.addAssign(1);
          t.assign(mix(low.add(high).mul(0.5), high.add(small.mul(grain)), edge(4.5, state)));
          Continue();
        });
        If(hit.not(), () => {
          // Outside: a step as long as the gap. The slope of the ground takes a share off.
          state.assign(0); low.assign(t);
          t.addAssign(max(s.x.negate().mul(0.72), small.mul(1.6).mul(pace)));
          Continue();
        });
        If(state.lessThan(0.5).and(t.greaterThan(0)), () => { high.assign(t); state.assign(1); t.assign(low.add(high).mul(0.5)); Continue(); });
        state.assign(5);
        const od = between(p).mul(u.b.x).toVar();
        // Light that bounces about inside comes out again, softer.
        const through = exp(od.negate()).mul(0.72).add(exp(od.mul(-0.22)).mul(0.28)).toVar();
        const open = smoothstep(0.3, 0.8, s.y).mul(0.85).add(0.15).mul(exp(max(s.x, 0).div(u.a.y).mul(-1.1))).mul(clamp(s.w.div(u.a.x), 0, 1).mul(0.55).add(0.45)).toVar();
        const light = u.sun.mul(through).mul(phase).add(u.sky.mul(open).mul(1.5)).toVar();
        const L = u.fireAt.sub(p).toVar();
        // The fire shapes the billows too: one tap toward it.
        If(u.fire.x.greaterThan(0), () => {
          const lee = exp(thick(lobesAt(p.add(normalize(L).mul(u.a.y).mul(0.45)), float(0))).mul(-1.6)).mul(1.1).add(0.3);
          light.addAssign(u.fire.mul(u.reach.mul(u.reach)).div(dot(L, L).add(u.reach.mul(u.reach))).mul(open.mul(0.8).add(0.2)).mul(lee));
        });
        // Thin cloud takes long steps, but never past a whole billow.
        const step = min(clamp(float(0.3).div(d.mul(u.b.x)), small.mul(1.1), max(small.mul(1.1), u.a.y.mul(s.z.div(u.b.w).mul(0.6).add(0.25)).mul(pace))), tEnd.sub(t).add(1)).toVar(), al = exp(d.mul(u.b.x).mul(step).negate()).oneMinus().toVar();
        col.addAssign(light.mul(u.tint).mul(tr).mul(al)); tr.mulAssign(al.oneMinus());
        low.assign(t); t.addAssign(step);
      });
    });
    return vec4(col, tr.oneMinus());
  });

  const api = {
    u, values,
    get map() { return map; },
    /** The front's own numbers: SURGE_FX. After a Run knob, call over() again. */
    set(v) {
      Object.assign(values, Object.fromEntries(Object.entries(v).filter(([k, x]) => k in SURGE && typeof x === 'number')));
      const k = surgeKnobs(values);
      u.a.value.set(...k.a); u.b.value.set(...k.b); u.c.value.set(...k.c); u.tint.value.set(...k.tint);
    },
    /** Works out the run over a ground: height(x, z) in a square, from each start as [x, z, delay]. */
    over(height = place?.height, box = place?.box, from = place?.from) {
      place = { height, box, from };
      map = surgeMap(height, { n: cells, ...box }, { from, speed: values.speed, release: values.release, friction: values.friction });
      const n = map.box.n, half = Uint16Array.from(map.data, THREE.DataUtils.toHalfFloat), old = sheet.value;
      const t = new THREE.DataTexture(half, n, n, THREE.RGBAFormat, THREE.HalfFloatType);
      t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
      sheet.value = t; old.dispose();
      u.box.value.set(map.box.x, map.box.z, 1 / map.box.size, n);
      return map;
    },
    /** Seconds since the cloud started. */
    to(seconds) { u.time.value = seconds; },
    /** The scene's light, from a system's signals. */
    take(now) {
      const key = now.key ?? now.sun;
      if (key) u.sunDir.value.set(...key);
      if (now.keyColour) u.sun.value.set(...now.keyColour).multiplyScalar(now.keyLevel ?? 1);
      if (now.ambient) u.sky.value.set(...now.ambient);
    },
    march: (ro, rd, tEnd = float(1e6)) => march(ro, rd, tEnd),
    shade: p => u.time.greaterThan(0).select(exp(between(p).mul(u.b.x).mul(-1)), float(1)),
    /** Bakes the noise. Call it once, before the first frame. */
    bake() { cube.bake(); },
    dispose() { cube.dispose(); sheet.value.dispose(); },
  };
  api.set({});
  return api;
}
