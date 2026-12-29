// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// Fire inside smoke on WebGPU: the light that hot gas gives off, for billows-tsl.ts.
// The colours are Fire's wood ramp. `detail` breaks them into burning fuel: bright sheets with soot between.
//
// Use:
//   const flame = createFlame(TSL, THREE);
//   createBillows({ ..., flame });
//   flame.u.level.value = 1.8;        // 0 is no fire
// A caller with a march of its own calls heat(dye) and then light({ ... }) at each step.

export function createFlame(T, G) {
  const { Fn, If, abs, clamp, dot, float, min, mix, pow, smoothstep, step, uniform, vec2, vec3 } = T;
  const u = {
    // How bright, and the heat at which the gas starts to glow.
    level: uniform(1), from: uniform(2.5), detail: uniform(0),
    // The ramp's hot, middle and cool colours, as linear RGB.
    hot: uniform(new G.Vector3(1, 0.86, 0.5)), middle: uniform(new G.Vector3(0.9, 0.28, 0.01)), cool: uniform(new G.Vector3(0.75, 0.03, 0.01)),
  };
  const ramp = Fn(([t]) => {
    const c = mix(vec3(0), u.cool, smoothstep(0.05, 0.35, t)).toVar();
    c.assign(mix(c, u.middle, smoothstep(0.35, 0.65, t)));
    return mix(c, u.hot, smoothstep(0.65, 1, t));
  });
  // Tongues of fire that ride the gas: 0 is a dark gap full of soot, 1 is the bright heart.
  const tongues = ([a, b], weights, noise) => {
    const fa = noise(a.mul(1.7)).r.toVar(), fb = noise(b.mul(1.7)).r.toVar();
    const ga = noise(a.mul(4.6).add(fa.mul(0.2))).g.toVar(), gb = noise(b.mul(4.6).add(fb.mul(0.2))).g.toVar();
    const h = vec2(noise(a.mul(11).add(ga.mul(0.12))).g, noise(b.mul(11).add(gb.mul(0.12))).g);
    // Bright sheets stand where the noise folds.
    const f = vec2(fa, fb).sub(0.74).mul(2.6).add(float(0.2).sub(abs(vec2(ga, gb).mul(2).sub(1))).mul(1.5)).add(float(0.2).sub(abs(h.mul(2).sub(1))).mul(0.7));
    return clamp(dot(f, weights).add(0.45), 0, 1);
  };
  return {
    u, ramp,
    /** How much a dye sample glows, 0 to 1. */
    heat: s => clamp(s.g.sub(u.from).mul(0.3), 0, 1).mul(step(0.001, u.level)),
    /** The light of one step: hot is heat(), n the lobe (0 in a crease), den and al the smoke's density and cover, across the step in units. */
    light({ hot, n, den, al, across, at, weights, noise }) {
      // It is strongest in the hot core and in the creases.
      const rag = smoothstep(0.3, 0.7, float(1.05).sub(n)).toVar(), body = den.add(0.15).toVar();
      const c = ramp(hot).mul(pow(hot, 1.1)).mul(0.9).mul(u.level).mul(body).mul(rag.mul(1.2).add(0.25)).toVar();
      If(u.detail.greaterThan(0), () => {
        const k = clamp(hot.mul(1.3).mul(tongues(at, weights, noise)), 0, 1).toVar();
        // Burning fuel: deep red at the edges, orange in the body, yellow only in the bright heart.
        const fuel = mix(mix(vec3(0.8, 0.07, 0.008), vec3(1, 0.26, 0.035), smoothstep(0.1, 0.45, k)), vec3(1, 0.56, 0.15), smoothstep(0.5, 1, k));
        c.assign(mix(c, fuel.mul(k.mul(k).mul(1.55).add(0.14)).mul(smoothstep(0.05, 0.28, k)).mul(u.level).mul(min(body, 1.25)), u.detail));
      });
      // The hot core glows even where the smoke is thin.
      return c.mul(al.add(across.mul(0.21).mul(smoothstep(0.3, 0.9, hot)).mul(rag)));
    },
  };
}
