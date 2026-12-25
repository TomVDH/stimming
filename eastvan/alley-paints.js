// The alley's paints in TSL. The numbers come from eastvan/blender/build.py.
// One material draws a whole family. Each face names its paint, and a table holds the numbers.
const ROWS = 7;

/** One column for each paint. */
export function paintTable(materials) {
  const w = materials.length, t = new Float32Array(w * ROWS * 4);
  materials.forEach((m, i) => {
    const row = (r, ...v) => v.forEach((x, k) => { t[(r * w + i) * 4 + k] = x; });
    if (m.kind === 'plain') {
      row(0, ...m.color, m.rough);
      row(1, ...(m.emit ? m.emit[0].map(c => c * m.emit[1]) : [0, 0, 0]), m.metal);
      row(2, m.vary, m.scale, m.bump, m.shine);
    } else if (m.kind === 'cans') { row(0, 0.33, 0.35, 0.36, 0.42); row(2, 0.2, 5, 0, 0.5); }
    else if (m.kind === 'leaf') { row(0, ...m.a, 1); row(3, ...m.b, 1); }
    else if (m.kind === 'boards') { row(0, ...m.color, m.rough); row(6, 0, m.pitch, m.upright ? 1 : 0, m.wear); }
    else if (m.kind === 'shakes' || m.kind === 'planks') row(0, ...m.color, 0.88);
    else if (m.kind === 'tower') {
      row(0, ...m.glass, m.shine); row(1, ...m.warm.map(c => c * 0.5), 0); row(3, ...(m.wall ?? [0, 0, 0]), m.wall ? 0.65 : 0);
      row(4, ...m.hole); row(5, m.bay, m.floor, m.slab, m.by_floor ? 1 : 0); row(6, m.lit, 0, 0, 0);
    } else if (m.kind === 'facade') { row(0, 0.03, 0.04, 0.05, 0.12); row(1, 1, 0.62, 0.3, 0); row(4, 0.2, 0.82, 0.3, 0.8); row(5, 2.7, 3.1, 0, 0); row(6, 0.035, 0, 0, 0); }
    else if (m.kind === 'warehouse') { row(0, 0.02, 0.026, 0.03, 0.15); row(4, 0.3, 0.66, 3.3 / 60, 4.6 / 60); row(5, 5.5, 60, 0, 0); row(6, 0, 0, 1, 0); }
  });
  return { data: t, width: w, height: ROWS };
}

export function makePaints(G, T, materials, u) {
  const { Fn, abs, attribute, cameraViewMatrix, clamp, cross, dFdx, dFdy, dot, exp, float, floor, fract, fwidth, hash, instanceIndex, int, ivec2, length, max, min, mix, mx_cell_noise_float, mx_noise_float, mx_worley_noise_vec2, normalLocal, normalView, normalize, positionView, positionWorld, sign, smoothstep, step, textureLoad, uv, varying, vec2, vec3, vec4 } = T;
  const { data, width, height } = paintTable(materials);
  const table = new G.DataTexture(data, width, height, G.RGBAFormat, G.FloatType);
  table.needsUpdate = true;
  const id = varying(attribute('mat', 'float')), row = r => textureLoad(table, ivec2(int(id.add(0.5)), r));
  // Blender's axes, so its scales hold: z is up.
  const P = vec3(positionWorld.x, positionWorld.z.negate(), positionWorld.y);
  // Blender's noise: 0 to 1, about 0.5 in the middle.
  const noise = (p, octaves = 3, rough = 0.55) => {
    let s = float(0), a = 1, all = 0;
    for (let o = 0, k = 1; o < octaves; o++, k *= 2, a *= rough) { s = s.add(mx_noise_float(p.mul(k)).mul(a)); all += a; }
    return s.div(all * 2).add(0.5);
  };
  const ramp = (f, lo, hi) => (lo < hi ? smoothstep(lo, hi, f) : float(1).sub(smoothstep(hi, lo, f)));
  const cell = (a, b = 0, c = 0) => mx_cell_noise_float(vec3(a, b, c).add(0.5));
  // Detail fades before it is smaller than a pixel.
  const calm = size => float(1).sub(smoothstep(0.35, 1.1, length(fwidth(positionWorld)).div(size)));
  // The surface normal, tipped by a height in metres.
  const tip = h => {
    const x = dFdx(positionView), y = dFdy(positionView), N = normalView;
    const a = cross(y, N), b = cross(N, x), det = dot(x, a);
    return normalize(abs(det).mul(N).sub(sign(det).mul(dFdx(h).mul(a).add(dFdy(h).mul(b)))));
  };
  const make = (parts, Kind = G.MeshStandardNodeMaterial) => Object.assign(new Kind(), { side: G.DoubleSide }, parts);

  /* ---------- plain paint ---------- */
  const paint = (() => {
    const base = row(0), glow = row(1), how = row(2);
    const k = ramp(noise(P.mul(how.y)), 0.3, 0.7);
    return make({
      colorNode: base.rgb.mul(mix(how.x.mul(-2.2).add(1), 1, k)), roughnessNode: base.a, metalnessNode: glow.a, emissiveNode: glow.rgb, specularIntensityNode: clamp(how.w.mul(2), 0, 1),
      normalNode: tip(noise(P.mul(how.y).mul(9), 2).mul(how.z).mul(0.02).mul(calm(0.03))),
    }, G.MeshPhysicalNodeMaterial);
  })();

  /* ---------- leaves, petals, grass and bark ---------- */
  const leaf = (() => {
    const a = row(0), b = row(3), how = row(2), is = b.a;
    const tone = mix(a.rgb, b.rgb, hash(instanceIndex)), face = mx_cell_noise_float(normalLocal.mul(61)).mul(0.5);
    const bark = a.rgb.mul(mix(how.x.mul(-2.2).add(1), 1, ramp(noise(P.mul(how.y), 2), 0.3, 0.7)));
    // A thin leaf glows when the sun is behind it: its normal always turns to the sun.
    const L = cameraViewMatrix.mul(vec4(u.sun, 0)).xyz, N = normalView, side = dot(N, L);
    return make({ colorNode: mix(bark, mix(tone, a.rgb.mul(0.55), face).mul(0.62), is), roughnessNode: float(1), specularIntensityNode: float(1).sub(is).mul(0.5), normalNode: normalize(mix(N, N.mul(sign(side.add(1e-4))), is)) }, G.MeshPhysicalNodeMaterial);
  })();

  /* ---------- siding, shingles, shakes, brick ---------- */
  const lines = (coord, size) => {
    const q = coord.div(size), w = fwidth(q), on = float(1).sub(smoothstep(0.12, 0.45, w));
    return { f: fract(q), row: floor(q), on };
  };
  const boards = (() => {
    const base = row(0), how = row(6), m = uv(), { f, row: n, on } = lines(mix(m.y, m.x, how.z), how.y);
    const dirt = ramp(noise(P.mul(1.3), 4), 0.35, 0.75);
    let c = mix(base.rgb, base.rgb.mul(0.6), mix(float(0.5), cell(n), on).mul(0.35));
    c = mix(c, vec3(0.16, 0.13, 0.1), dirt.mul(how.w));
    c = mix(c, vec3(0.03), mix(float(0.06), ramp(f, 0.12, 0), on).mul(0.75));
    return make({ colorNode: c, roughnessNode: base.a, normalNode: tip(f.mul(0.004).mul(on)) });
  })();
  const courses = (w, h, joint, low, high, mortar, rough, relief) => {
    const m = uv(), v = lines(m.y, h), x = m.x.div(w).add(v.row.mod(2).mul(0.5)), on = v.on.mul(float(1).sub(smoothstep(0.12, 0.45, fwidth(x))));
    const fx = fract(x), gap = max(step(fx, joint / w), step(v.f, joint / h));
    const tone = mix(low, high, mix(float(0.5), cell(floor(x), v.row), on));
    return make({ colorNode: mix(tone, mortar, mix(float(joint / w + joint / h), gap, on)), roughnessNode: float(rough), ...(relief && { normalNode: tip(v.f.mul(0.01).mul(v.on)) }) });
  };
  const shake = row(0).rgb;
  const shakes = courses(0.14, 0.17, 0.006, shake.mul(0.62), min(shake.mul(1.25), 1), shake.mul(0.12), 0.9, true);
  const bricks = courses(0.21, 0.075, 0.008, vec3(0.24, 0.07, 0.04), vec3(0.14, 0.045, 0.03), vec3(0.28, 0.25, 0.22), 0.9, false);

  /* ---------- wood ---------- */
  const planks = (() => {
    const c = row(0).rgb, grain = noise(P.mul(vec3(30.8, 30.8, 1.54)), 3), tone = ramp(noise(P.mul(vec3(5.1, 5.1, 0)), 1), 0.3, 0.7);
    return make({ colorNode: mix(mix(c.mul(0.62), c.mul(1.15), tone), c.mul(0.35), ramp(grain, 0.45, 0.7).mul(0.55)), roughnessNode: float(0.88), normalNode: tip(grain.mul(0.0035).mul(calm(0.02))) });
  })();
  const polewood = (() => {
    const along = (a, b) => P.mul(vec3(a, a, b));
    const fibre = noise(along(54, 2.1), 3), streak = noise(along(9, 0.22), 3);
    const check = ramp(abs(noise(along(13, 0.3), 2).sub(0.5)), 0.022, 0.004).mul(ramp(noise(along(5, 0.9), 1), 0.45, 0.6));
    let c = mix(vec3(0.085, 0.052, 0.032), vec3(0.19, 0.165, 0.14), ramp(streak, 0.4, 0.68));
    c = mix(mix(c, vec3(0.05, 0.033, 0.022), ramp(fibre, 0.4, 0.7).mul(0.5)), vec3(0.008, 0.006, 0.005), check);
    return make({ colorNode: c, roughnessNode: float(0.9), normalNode: tip(fibre.mul(0.3).sub(check).mul(0.007).mul(calm(0.03))) });
  })();

  /* ---------- the lane ---------- */
  const asphalt = (() => {
    const flat = P.xy, off = abs(uv().x), big = noise(P.mul(0.35), 4);
    const near = calm(0.02).toVar(), chip = mx_worley_noise_vec2(flat.mul(75)), shade = cell(floor(P.x.mul(75)), floor(P.y.mul(75)));
    let c = mix(vec3(0.020, 0.0215, 0.0245), vec3(0.036, 0.0375, 0.0415), ramp(big, 0.35, 0.65));
    c = mix(c, vec3(0.105), mix(float(0.16), ramp(shade, 0.62, 0.95), near).mul(0.6));
    c = mix(c, vec3(0.008), mix(float(0.25), ramp(chip.x, 0.35, 0.62), near).mul(0.6));
    // Long cracks, and a fine net where the surface is worn.
    const wander = flat.add(vec2(noise(P.mul(1.1), 3), noise(P.mul(1.1).add(9), 3)));
    const far = mx_worley_noise_vec2(wander.mul(0.42)), fine = mx_worley_noise_vec2(flat.add(vec2(noise(P.mul(5), 2), noise(P.mul(5).add(5), 2)).mul(0.5)).mul(4.6));
    const worn = ramp(noise(P.mul(0.28), 2), 0.56, 0.64).mul(ramp(off, 0.9, 2));
    const crack = max(ramp(far.y.sub(far.x), 0.020, 0.004).mul(ramp(noise(P.mul(0.5), 2), 0.5, 0.62)), ramp(fine.y.sub(fine.x), 0.12, 0.03).mul(worn)).toVar();
    c = mix(c, vec3(0.006), crack.mul(0.85));
    c = mix(c, vec3(0.013, 0.0135, 0.015), ramp(abs(off.sub(0.95)), 0.42, 0.05).mul(0.45));
    c = mix(c, vec3(0.005), ramp(noise(P.mul(1.9), 2), 0.70, 0.76).mul(ramp(off, 0.8, 1.8)).mul(0.8));
    const edge = ramp(off.add(noise(P.mul(1.6), 3).mul(1.5)), 3.4, 4.0);
    c = mix(c, mix(vec3(0.030, 0.028, 0.026), vec3(0.10, 0.096, 0.09), cell(floor(P.x.mul(30)), floor(P.y.mul(30)))), edge);
    // Old rain stands in the low middle, and the asphalt round it is damp.
    const pool = noise(P.mul(0.55), 3), mid = ramp(off, 1.6, 0.2);
    const wet = ramp(pool, 0.535, 0.560).mul(mid).toVar(), damp = ramp(pool, 0.44, 0.545).mul(mid).toVar();
    c = mix(mix(c, vec3(0.0065, 0.007, 0.008), damp.mul(0.72)), vec3(0.010), wet.mul(0.8));
    const h = chip.x.mul(-0.55).mul(near).sub(crack).mul(0.0066).mul(float(1).sub(wet));
    return make({ colorNode: c, roughnessNode: clamp(float(0.95).sub(damp.mul(0.38)).sub(wet.mul(0.54)), 0.03, 1), specularIntensityNode: clamp(damp.mul(0.24).add(wet.mul(0.8)).add(0.04), 0, 1), normalNode: tip(h) }, G.MeshPhysicalNodeMaterial);
  })();
  const gravel = (() => {
    const s = mx_worley_noise_vec2(P.xy.mul(34)), near = calm(0.04);
    let c = mix(vec3(0.045, 0.042, 0.039), vec3(0.15, 0.145, 0.138), cell(floor(P.x.mul(34)), floor(P.y.mul(34))));
    c = mix(c, vec3(0.012, 0.010, 0.008), ramp(s.x, 0.3, 0.62).mul(near));
    c = mix(c, vec3(0.050, 0.036, 0.023), ramp(noise(P.mul(1.4), 3), 0.45, 0.65).mul(0.65));
    return make({ colorNode: c, roughnessNode: float(1), specularIntensityNode: float(0.08), normalNode: tip(s.x.mul(-0.018).mul(near)) }, G.MeshPhysicalNodeMaterial);
  })();

  /* ---------- grass near, town and forest far, and the sea ---------- */
  const ground = (() => {
    const far = length(positionView), sea = step(0.5, varying(attribute('sea', 'float')));
    let grass = mix(vec3(0.030, 0.050, 0.012), vec3(0.070, 0.082, 0.022), ramp(noise(P.mul(0.9), 3), 0.35, 0.65));
    grass = mix(grass, vec3(0.040, 0.029, 0.019), ramp(noise(P.mul(0.25), 3), 0.55, 0.7));
    grass = mix(grass, vec3(0.012, 0.017, 0.006), ramp(noise(P.mul(38), 2), 0.42, 0.62).mul(0.6).mul(calm(0.05)));
    const town = mix(vec3(0.022, 0.030, 0.017), vec3(0.052, 0.050, 0.044), ramp(noise(P.mul(0.02), 4), 0.4, 0.6));
    const hill = noise(P.mul(0.004), 6).toVar();
    const snow = ramp(positionWorld.y.add(hill.mul(420)), 1130, 1290).mul(0.85);
    const wood = mix(mix(vec3(0.014, 0.026, 0.02), vec3(0.05, 0.062, 0.042), ramp(hill, 0.4, 0.62)), vec3(0.75, 0.78, 0.84), snow);
    const land = mix(mix(grass, town, ramp(far, 90, 260)), wood, ramp(far, 7000, 7600));
    return make({ colorNode: mix(land, vec3(0.03, 0.055, 0.075), sea), roughnessNode: mix(1, 0.18, sea), specularIntensityNode: mix(0.12, 1, sea) }, G.MeshPhysicalNodeMaterial);
  })();

  /* ---------- city walls ---------- */
  const wall = (() => {
    const glass = row(0), warm = row(1), body = row(3), hole = row(4), grid = row(5), how = row(6), tone = varying(attribute('tone', 'vec3'));
    const m = uv(), q = m.div(grid.xy).toVar(), f = fract(q), n = floor(q).toVar(), w = fwidth(q).toVar();
    // The share of a pixel that is window: far off, the grid becomes one even tone.
    const band = (x, lo, hi, s) => mix(smoothstep(lo.sub(s), lo.add(s), x).mul(float(1).sub(smoothstep(hi.sub(s), hi.add(s), x))), hi.sub(lo), smoothstep(0.5, 1.4, s.mul(2)));
    const pane = band(f.x, hole.x, hole.y, w.x.mul(0.5)).mul(band(f.y, hole.z, hole.w, w.y.mul(0.5))).toVar();
    const shed = how.z, key = tone.x.mul(97), pick = cell(n.x, n.y, key);
    const room = step(how.x.oneMinus(), pick), office = step(0.93, cell(3, n.y, key)).mul(step(0.45, pick));
    const on = mix(room, office, grid.w).mul(shed.oneMinus()).mul(step(0.001, how.x.add(grid.w)));
    let c = mix(tone, mix(body.rgb, tone, 0.35), step(0.01, body.a));
    c = mix(c, vec3(0.60, 0.59, 0.56), step(f.y, grid.z));
    const rib = lines(m.x, 0.6);
    c = mix(c, mix(mix(tone, vec3(0.03), mix(float(0.16), step(rib.f, 0.16), rib.on).mul(0.35)), vec3(0.06, 0.05, 0.045), ramp(m.y, 2.2, 0).mul(0.4)), shed);
    // Every third bay is a balcony, so it sits in shade.
    const deep = step(fract(n.x.div(3)), 0.2).mul(step(0.01, grid.z));
    const g = mix(glass.rgb, glass.rgb.mul(0.45), max(deep, cell(n.x, n.y, 9).mul(0.5)));
    return make({ colorNode: mix(c, g, pane), roughnessNode: mix(0.78, glass.a, pane), emissiveNode: warm.rgb.mul(on).mul(pane) });
  })();

  return { paint, leaf, boards, shakes, bricks, planks, polewood, asphalt, gravel, ground, wall };
}
