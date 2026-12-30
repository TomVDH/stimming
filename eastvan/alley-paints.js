// The alley's materials: the shared Surfaces, with this place's own numbers from eastvan/blender/build.py.
// One material draws a whole family. Each face names its paint, and a table holds the numbers.
import { TURF, makeOutdoor } from '../shared/surfaces-outdoor.js';
import { makeWaterTSL } from '../shared/water-tsl.js';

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
      // A lamp comes on at dusk. Other emission shows all day.
      row(4, m.lamp ? 1 : 0);
    } else if (m.kind === 'shingle') { row(0, ...m.color, 1); row(6, m.moss ?? 1); } else if (m.kind === 'polewood') row(0, m.sawn ?? 0);
    else if (m.kind === 'leaf') { row(0, ...m.a, 1); row(3, ...m.b, 1); row(5, m.shade ?? 0.55); }
    else if (m.kind === 'boards') { row(0, ...m.color, m.rough); row(6, 0, m.pitch, m.upright ? 1 : 0, m.wear); }
    else if (m.kind === 'shakes' || m.kind === 'planks') row(0, ...m.color, 0.88);
    else if (m.kind === 'tower') {
      row(0, ...m.glass, m.shine); row(1, ...m.warm.map(c => c * 0.5), 0); row(3, ...(m.wall ?? [0, 0, 0]), m.wall ? 0.65 : 0);
      row(4, ...m.hole); row(5, m.bay, m.floor, m.slab, m.by_floor ? 1 : 0); row(6, m.lit, m.balcony, 0, 0);
    } else if (m.kind === 'facade') { row(0, 0.03, 0.04, 0.05, 0.12); row(1, 1, 0.62, 0.3, 0); row(4, 0.2, 0.82, 0.3, 0.8); row(5, 2.7, 3.1, 0, 0); row(6, 0.035, 0, 0, 0); }
    else if (m.kind === 'warehouse') { row(0, 0.02, 0.026, 0.03, 0.15); row(4, 0.3, 0.66, 3.3 / 60, 4.6 / 60); row(5, 5.5, 60, 0, 0); row(6, 0, 0, 1, 0); }
  });
  return { data: t, width: w, height: ROWS };
}

/** The materials by family. u.key is the unit direction to the light that casts shadows, u.glow the strength of lit windows, u.lamp that of the lamps. u.rain, u.time and u.ring draw the rain's rings in the puddles. S takes the knobs of SURFACES_FX. */
export function makePaints(G, T, materials, u, values, { twinkle = null, shingles, sprigs }) {
  const { abs, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, cross, float, fwidth, hash, instanceIndex, int, ivec2, length, max, mix, normalView, normalize, positionGeometry, positionView, positionWorld, smoothstep, step, textureLoad, uniform, uv, varying, vec2, vec3, vec4, viewportSize } = T;
  const S = makeOutdoor(T, { values, G });
  const { data, width, height } = paintTable(materials);
  const table = new G.DataTexture(data, width, height, G.RGBAFormat, G.FloatType);
  table.needsUpdate = true;
  const id = varying(attribute('mat', 'float')), row = r => textureLoad(table, ivec2(int(id.add(0.5)), r));
  const p = positionWorld, m = uv(), base = row(0), glow = row(1), how = row(2);
  /** One material from a surface: its colour, its roughness and what else it has. */
  const make = ({ color, roughness, bump, specular, emissive }, more = {}) => {
    const mat = new (specular || more.specularIntensityNode ? G.MeshPhysicalNodeMaterial : G.MeshStandardNodeMaterial)();
    return Object.assign(mat, { side: G.DoubleSide, colorNode: color, roughnessNode: roughness }, bump && { normalNode: bump }, specular && { specularIntensityNode: specular }, emissive && { emissiveNode: emissive }, more);
  };

  const pole = c => make(c, { ...(c.metalness && { metalnessNode: c.metalness }), ...(c.ao && { aoNode: c.ao }) });
  const paint = make(S.wornPaint({ p, color: base.rgb, vary: how.x, scale: how.y, bump: how.z }), { roughnessNode: base.a, metalnessNode: glow.a, emissiveNode: glow.rgb.mul(mix(u.glow, u.lamp, row(4).x)), specularIntensityNode: clamp(how.w.mul(2), 0, 1) });
  // Leaves and their bark share one material, so a plant is one draw.
  const plant = map => {
    const b = row(3), is = b.a, bark = S.wornPaint({ p, color: base.rgb, vary: how.x, scale: how.y });
    const color = mix(base.rgb, b.rgb, hash(instanceIndex));
    const c = map ? S.leafCard({ color, map, uv: m, key: u.key, crown: true }) : S.leaves({ color, shade: base.rgb.mul(row(5).x), sun: cameraViewMatrix.mul(vec4(u.key, 0)).xyz });
    return make({ color: mix(bark.color, c.color, is), roughness: float(1), specular: float(1).sub(is).mul(0.5), bump: normalize(mix(normalView, c.bump, is)) }, {
      // Screen light skips see-through paint: thin blades would turn black.
      transparent: true, forceSinglePass: true,
      ...(map && { maskNode: is.lessThan(0.5).or(c.mask) }),
    });
  };
  const leaf = plant(null), cards = plant(sprigs);
  /** Old paint, rubber or metal for a shared model. o: colour, vary, scale, rough, metal. */
  // The numbers are uniforms, so all coats share one shader.
  const coat = ({ color, vary = 0.2, scale = 1.5, rough = 0.7, metal = 0 }) => make({ ...S.wornPaint({ p, color: uniform(new G.Vector3(...color)), vary: uniform(vary), scale: uniform(scale) }), roughness: uniform(rough) }, { metalnessNode: uniform(metal) });
  // A wire is a flat strip that faces the eye and takes a round normal.
  const wire = (() => {
    const at = positionGeometry, side = attribute('side', 'float'), eye = cameraPosition.sub(at), over = normalize(cross(attribute('way', 'vec3'), eye));
    // A far wire keeps one pixel of width and gives way to the sky by its cover.
    const pixel = length(eye).mul(2).div(viewportSize.y.mul(cameraProjectionMatrix.mul(vec4(0, 1, 0, 0)).y)), half = attribute('thick', 'float'), wide = max(half, pixel.mul(0.5));
    const s = varying(side, 'vWireSide'), across = varying(over, 'vWireOver'), cover = varying(half.div(wide), 'vWireCover');
    const round = across.mul(s).add(normalize(cameraPosition.sub(positionWorld)).mul(s.mul(s).oneMinus().max(0).sqrt()));
    return make({ color: base.rgb, roughness: base.a, bump: normalize(cameraViewMatrix.mul(vec4(round, 0)).xyz) }, {
      positionNode: at.add(over.mul(side).mul(wide)), metalnessNode: glow.a, opacityNode: cover, transparent: true, forceSinglePass: true, depthWrite: false,
    });
  })();
  // Drops lay rings in the standing water. Far rings blur it instead.
  const W = makeWaterTSL(T);
  const asphalt = (() => {
    const c = S.asphalt({ p, off: abs(m.x) });
    const { slope, sig2 } = W.rings(p.xz, u.time, length(fwidth(p.xz)), u.rain, u.ring, 2, vec2(0), float(0));
    const tilt = cameraViewMatrix.mul(vec4(slope.x, 0, slope.y, 0)).xyz.mul(c.wet).mul(step(0.001, u.rain));
    return make({ ...c, bump: normalize(c.bump.sub(tilt)), roughness: max(c.roughness, sig2.mul(2).mul(c.wet).sqrt().sqrt()) });
  })();
  const boards = row(6);
  // This place's own land: turf near, the town's roofs, then forest and snow on the hills, and the sea.
  const ground = (() => {
    const P = vec3(p.x, p.z.negate(), p.y), far = length(positionView), sea = step(0.5, varying(attribute('sea', 'float'))), n = S.noises(P, [...TURF, [0.02, 0, 4], [0.004, 0, 6]]), turf = S.turf({ p, n });
    const town = mix(vec3(0.022, 0.030, 0.017), vec3(0.052, 0.050, 0.044), smoothstep(0.4, 0.6, n(3)));
    const hill = n(4).toVar(), snow = smoothstep(1130, 1290, p.y.add(hill.mul(420))).mul(0.85);
    const wood = mix(mix(vec3(0.014, 0.026, 0.02), vec3(0.05, 0.062, 0.042), smoothstep(0.4, 0.62, hill)), vec3(0.75, 0.78, 0.84), snow);
    const land = mix(mix(turf.color, town, smoothstep(90, 260, far)), wood, smoothstep(7000, 7600, far));
    // The inlet: the shared Water's chop. Waves under a pixel roughen it, so a low sun lays a wide path; gusts leave smooth and rough lanes.
    const gust = S.noise(vec3(p.x.mul(0.0021), p.z.mul(0.0052), u.time.mul(0.004)), 3), { slope, sig2 } = W.waves(p.xz, u.time, length(fwidth(p.xz)), float(0.04), smoothstep(0.3, 0.7, gust).mul(0.75).add(0.25), float(0.6), 5);
    const wave = cameraViewMatrix.mul(vec4(W.normal(slope), 0)).xyz;
    return make({ color: mix(land, vec3(0.012, 0.026, 0.034), sea), roughness: mix(1, clamp(sig2.mul(2).max(1e-5).sqrt().sqrt(), 0.10, 0.6), sea), specular: mix(0.12, 1, sea), bump: normalize(mix(normalView, wave, sea)) });
  })();
  // Towers and sheds share one material: how.z of row 6 is 1 for a shed.
  const wall = (() => {
    const body = row(3), grid = row(5), k = row(6), tone = varying(attribute('tone', 'vec3')), shed = k.z;
    const c = S.towerWall({
      uv: m, wall: mix(mix(tone, mix(body.rgb, tone, 0.35), step(0.01, body.a)), S.ribbedMetal({ uv: m, color: tone }).color, shed), glass: base.rgb, gloss: base.a,
      grid: grid.xy, hole: row(4), key: tone.x.mul(97), lit: k.x, warm: glow.rgb.mul(shed.oneMinus()).mul(u.glow), offices: grid.w, slab: grid.z, balcony: k.y,
      twinkle: twinkle && (seed => twinkle.at(seed, length(positionView))),
    });
    return make(c);
  })();
  return {
    set: S.set, coat, paint, leaf, cards, wire, ground, wall,
    boards: make(S.siding({ p, uv: m, color: base.rgb, pitch: boards.y, stand: boards.z, wear: boards.w, rough: base.a })),
    shakes: make(S.shakes({ uv: m, color: base.rgb })), bricks: make(S.brick({ uv: m })), planks: make(S.planks({ p, color: base.rgb })),
    // The poles are close to the eye, so they take the full wood, zinc and paint of East Van Alley.
    shingle: pole(S.shingles({ uv: m, maps: shingles, color: base.rgb.mul(0.72), moss: row(6).x.mul(0.7) })), polewood: pole(S.poleTimber({ q: m, sawn: base.x })), zinc: pole(S.zinc({ p })), cans: pole(S.enamel({ q: m })),
    asphalt, gravel: make(S.gravel({ p })),
  };
}
