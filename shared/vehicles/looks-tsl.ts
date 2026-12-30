// @ts-nocheck: the TSL types are 0.170; the runtime is 0.187.0.
// The looks of the shared cars on WebGPURenderer.
// car.ts holds an older version of the paint and the tail lamps in GLSL.
// metal: metal flakes and pigment under a clear coat.
// ribs: the small round bars on the back of a lamp.
// through: tail lamp plastic that passes light.
// clear: a cover or a window whose reflection hides what is behind it.
// worn: road dust, rust, oil and hands on the parts below the car and in the cabin.
// The tread and the pearl finish are WebGL2 only. The worn looks are WebGPU only.
//
//   const car = makeCar(keep, { kind: 'compact', finish: 'metal' });
//   dressCar(TSL, GPU, car); // each marked part gets a node material
//
// Set the colours and the roughness of the plain materials before the call.
// rigCar() of rig-tsl.ts takes looks: true for a car that rolls its wheels.

const SKIP = new Set(['uuid', 'version', 'type', 'name', 'userData', 'onBeforeCompile', 'customProgramCacheKey', '_listeners']);

/** The car's marks for one material, or null. car.ts writes them. */
export const lookOf = m => m.userData.look ?? null;

/** Metal flakes. Each flake leans its own way. Flakes under a pixel become roughness. */
function metal(T, n, rough, share) {
  const { cameraViewMatrix, clamp, diffuseColor, dot, exp2, float, floor, fract, fwidth, length, log2, materialNormal, max, min, mix, normalView, positionGeometry, positionViewDirection, saturate, smoothstep, step, vec3, vec4 } = T;
  const hash = q => {
    const a = fract(q.mul(vec3(0.1031, 0.1030, 0.0973))), p = a.add(dot(a, a.yxz.add(33.33)));
    return fract(p.xxy.add(p.yxx).mul(p.zyx));
  };
  // xyz: the lean of the flake at this place. w: how shiny it is, 0 to 1.
  const flake = cell => { const h = hash(floor(positionGeometry.div(cell)).add(317)); return vec4(h.mul(2).sub(1), h.x.mul(h.y)); };
  const px = max(length(fwidth(positionGeometry)), 1e-6), lod = log2(max(px, 0.0002)), size = exp2(floor(lod));
  const near = float(1).sub(smoothstep(0.0002, 0.0011, px)), flakes = mix(flake(size), flake(size.mul(2)), smoothstep(0, 1, fract(lod)));
  n.normalNode = materialNormal.add(cameraViewMatrix.mul(vec4(flakes.xyz, 0)).xyz.mul(0.10).mul(near)).normalize();
  const own = n.setupVariants;
  n.setupVariants = function (builder) {
    own.call(this, builder);
    // The flakes lie flat, so the paint is bright from the front.
    // From the side it is dark.
    const tint = diffuseColor.rgb, grey = dot(tint, vec3(0.2126, 0.7152, 0.0722)).toVar(), face = saturate(dot(normalView, positionViewDirection)).toVar();
    const flop = mix(mix(vec3(0.40, 0.34, 0.52), vec3(1.70, 1.60, 1.85), smoothstep(0, 0.58, face)), vec3(3.5, 3.2, 3.5), smoothstep(0.58, 1, face)).toVar();
    // A few large flakes glint.
    const glint = step(0.78, flakes.w).mul(near).toVar();
    const pure = max(vec3(0), mix(vec3(grey), tint, 1.06)).mul(mix(1, 0.42, smoothstep(0.05, 0.6, grey)));
    // At share 0 the paint is a plain colour with no flakes.
    const mirror = mix(vec3(0.04), min(vec3(0.95), pure.mul(flop).mul(glint.add(1)).add(0.006)), share).toVar();
    T.metalness.assign(0);
    T.diffuseContribution.assign(mix(tint, tint.mul(flop).mul(0.07), share));
    T.specularColor.assign(mirror);
    T.specularColorBlended.assign(mirror);
    // Light bends down in the coat, so it never grazes the flakes.
    T.specularF90.assign(0.12);
    T.roughness.assign(clamp(mix(float(rough), mix(float(rough).sub(0.04), float(rough).sub(0.17), glint), near), 0.12, 1));
  };
}

/** Ribs, up and across. Ribs under a pixel become roughness. The uv holds millimetres. */
function ribs(T, n) {
  const { abs, diffuseColor, dFdx, dFdy, float, fract, fwidth, materialNormal, materialRoughness, mix, positionView, pow, sign, smoothstep, uv, vec2 } = T;
  const at = uv(), place = at.div(vec2(2.8, 4.2)), wide = fwidth(place), blur = smoothstep(vec2(0.25), vec2(0.7), wide);
  const lean = fract(place).sub(0.5).mul(vec2(0.15, 0.2)).mul(blur.oneMinus());
  const px = dFdx(positionView), py = dFdy(positionView), rx = dFdx(at), ry = dFdy(at);
  const turn = sign(rx.x.mul(ry.y).sub(rx.y.mul(ry.x)));
  const along = px.mul(ry.y).sub(py.mul(rx.y)).mul(turn).add(1e-9).normalize(), up = py.mul(rx.x).sub(px.mul(ry.x)).mul(turn).add(1e-9).normalize();
  n.normalNode = materialNormal.add(along.mul(lean.x)).add(up.mul(lean.y)).normalize();
  n.roughnessNode = mix(materialRoughness, float(0.6), blur.x.add(blur.y).mul(0.5));
  // Each rib is bright on its back and dark in the valley beside it.
  // The level ribs are the strong ones.
  const crest = pow(abs(fract(place).sub(0.5)).mul(2), vec2(3)).oneMinus(), own = n.setupDiffuseColor;
  n.setupDiffuseColor = function (builder) {
    own.call(this, builder);
    diffuseColor.rgb.mulAssign(mix(1, crest.y.mul(0.42).add(0.74), blur.y.oneMinus()).mul(mix(1, crest.x.mul(0.15).add(0.9), blur.x.oneMinus())));
  };
}

/** A long path through the plastic leaves a deeper colour. shell: the part is the outer cover. */
function depth(T, n, shell) {
  const { diffuseColor, dot, max, mix, normalView, positionGeometry, positionViewDirection, pow, step, vec3 } = T;
  const own = n.setupDiffuseColor;
  n.setupDiffuseColor = function (builder) {
    own.call(this, builder);
    // The tail lamps lie behind this place.
    const rear = step(positionGeometry.x, -1.5), c = diffuseColor;
    const path = max(dot(normalView, positionViewDirection), 0.28).reciprocal().sub(1).mul(rear).toVar(), red = step(c.g.mul(2), c.r);
    c.rgb.mulAssign(pow(mix(vec3(0.93), vec3(0.96, 0.5, 0.52), red), vec3(path.mul(shell ? 1 : 0.7))));
    // The back lies deep in a box, so it is darker than the drawn colour.
    if (!shell) c.rgb.mulAssign(mix(vec3(1), mix(vec3(0.27), vec3(0.25, 0.17, 0.2), red), rear));
    // The cover is clear, so little of its own colour lies on the lamp as milk.
    if (shell) c.rgb.mulAssign(mix(0.45, 0.2, rear));
    if (shell) c.a.assign(pow(c.a.oneMinus(), path.mul(1.4).add(1)).oneMinus());
  };
}

/**
 * Light in and on clear plastic and glass.
 * through: a wide soft glow in the plastic's own colour lies round each highlight,
 * and light from behind comes out through a thin edge.
 * gain: both faces of a pane mirror the sky. cover: a reflection hides what is behind it.
 * box: the prisms at the back send light best to an eye in front of them.
 */
function glow(T, n, { through, gain, most = 0.5, cover, box }) {
  const { diffuseColor, dot, min, mix, normalView, positionGeometry, positionViewDirection, pow, property, saturate, step, vec3, vec4 } = T;
  // Each light adds its share here.
  const passed = property('vec3', 'carPassed'), shine = property('float', 'carShine');
  const model = n.setupLightingModel, out = n.setupOutput;
  n.setupLightingModel = function (builder) {
    const L = model.call(this, builder), { start, direct, finish } = L;
    L.start = function (b) {
      passed.assign(vec3(0));
      start.call(this, b);
      const { directDiffuse, indirectDiffuse, indirectSpecular } = b.context.reflectedLight;
      if (gain !== 1) indirectSpecular.assign(min(indirectSpecular.mul(gain), vec3(most)));
      if (box) {
        const face = pow(saturate(dot(normalView, positionViewDirection)), 2).toVar(), rear = step(positionGeometry.x, -1.5);
        directDiffuse.mulAssign(mix(1, mix(0.45, 1.1, face), rear));
        indirectDiffuse.mulAssign(mix(1, mix(0.55, 0.9, face), rear));
      }
    };
    if (through) L.direct = function (light, b) {
      direct.call(this, light, b);
      const { lightDirection: to, lightColor, reflectedLight } = light, nl = dot(normalView, to).toVar(), half = saturate(dot(normalView, to.add(positionViewDirection).normalize()));
      const round = saturate(nl.add(0.5).div(1.5)).sub(saturate(nl)).mul(0.5).add(pow(half, 5).mul(1.1).mul(saturate(nl.mul(4).add(0.6))));
      const behind = pow(saturate(dot(positionViewDirection, to.add(normalView.mul(0.4)).normalize().negate())), 4).mul(2);
      const share = lightColor.mul(round.add(behind)).mul(step(positionGeometry.x, -1.5)).toVar();
      passed.addAssign(share);
      reflectedLight.directDiffuse.addAssign(share.mul(diffuseColor.rgb).mul(diffuseColor.rgb).div(Math.PI));
    };
    L.finish = function (b) {
      const { directSpecular, indirectSpecular } = b.context.reflectedLight;
      shine.assign(cover ? saturate(dot(directSpecular.add(indirectSpecular), vec3(0.4))) : 0);
      finish.call(this, b);
    };
    return L;
  };
  n.setupOutput = function (builder, node) {
    if (box) return out.call(this, builder, node);
    const c = node.toVar(), a = saturate(c.a.add(min(dot(passed, vec3(0.33)), 1).mul(0.12)));
    return out.call(this, builder, vec4(c.rgb, mix(a, 1, shine)));
  };
}

// Each look. size: how large its patches are. tone, share: the dirt's colour and how much of it shows. rough, metal: what lies under it.
// clean, spot, keep: what the part's own colour is multiplied by, outside and inside a patch. add: roughness in a patch. fine: one grain with no edge, for carpet.
const WEAR = {
  under: { size: 5, tone: [0.074, 0.066, 0.056], share: 0.55, rough: 0.92, metal: 0 }, pipe: { size: 26, tone: [0.135, 0.070, 0.038], share: 0.8, rough: 0.95, metal: 0 }, cast: { size: 17, tone: [0.085, 0.076, 0.064], share: 0.66, rough: 0.74, metal: 0.45 },
  bolt: { size: 40, tone: [0.13, 0.095, 0.070], share: 0.5, rough: 0.75, metal: 0.5 }, gum: { size: 12, tone: [0.080, 0.071, 0.060], share: 0.4, rough: 0.92, metal: 0 },
  used: { size: 3, edge: [0.30, 0.70], clean: [0.81, 0.79, 0.75], spot: [0.78, 0.76, 0.715], add: 0.06 }, pile: { size: 190, fine: 1, clean: [0.76, 0.76, 0.76], spot: [0.4, 0.4, 0.4], keep: 1 },
};

/** Wear in patches that belong to the part, so they do not move when the car moves. */
function wear(T, G, n, kind, amount) {
  const { diffuseColor, dot, float, floor, fract, materialMetalness, materialRoughness, min, mix, positionGeometry, smoothstep, vec3 } = T;
  const hash = q => { const p = fract(q.mul(0.3183099).add(vec3(0.71, 0.113, 0.419))).mul(17); return fract(p.x.mul(p.y).mul(p.z).mul(p.x.add(p.y).add(p.z))); };
  const grit = x => {
    const i = floor(x).toVar(), f0 = fract(x).toVar(), f = f0.mul(f0).mul(vec3(3).sub(f0.mul(2))).toVar(), at = (a, b, c) => hash(i.add(vec3(a, b, c)));
    return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), f.x), mix(at(0, 1, 0), at(1, 1, 0), f.x), f.y), mix(mix(at(0, 0, 1), at(1, 0, 1), f.x), mix(at(0, 1, 1), at(1, 1, 1), f.x), f.y), f.z);
  };
  // The numbers are uniforms, so the text of all these shaders is equal and three.js links it once. Windows needs seconds for each program.
  const { size, tone = [0, 0, 0], share = 0, rough = 0, metal = 0, edge = [0.26, 0.82], clean = [1, 1, 1], spot = [1, 1, 1], keep = 0, add = 0, fine = 0 } = WEAR[kind];
  const four = (...v) => T.uniform(new G.Vector4(...v)), dust = four(...tone, share), under = four(rough, metal, tone[0] ? 1 : 0, add), form = four(size, ...edge, fine), bare = four(...clean, 0), worn = four(...spot, keep);
  const p = positionGeometry.mul(form.x), cloud = grit(p).mul(mix(0.6, 1, form.w)).add(grit(p.mul(2.3).add(3.7)).mul(mix(0.4, 0, form.w))).toVar();
  const dirt = mix(smoothstep(form.y, form.z, cloud), cloud, form.w).mul(amount).toVar();
  n.roughnessNode = min(float(1), mix(materialRoughness, under.x, dirt.mul(under.z)).add(dirt.mul(under.w)));
  n.metalnessNode = mix(materialMetalness, under.y, dirt.mul(under.z));
  const own = n.setupDiffuseColor;
  n.setupDiffuseColor = function (b) {
    own.call(this, b);
    const plain = mix(vec3(1), bare.xyz, amount).toVar(), c = diffuseColor.rgb;
    c.assign(mix(c.mul(mix(plain, worn.xyz.add(plain.mul(worn.w)), dirt)), dust.xyz, dirt.mul(dust.w)));
  };
}

/** The name of a setting in a shader's key. A node keeps its value out of the key. */
const keyOf = v => (typeof v === 'number' ? v : v.uuid);

/**
 * A node material with the settings and the look of a plain one from makeCar().
 * Each setting is a number or a node, so a toy can move it live.
 * rough: the roughness of metallic paint from afar.
 * metalShare: 1 is the metallic paint, 0 a plain colour.
 * paneShine: how strongly the windows mirror, in place of the car's own 2.2.
 * wearShare: 0 is a car with no dust, rust or worn patches.
 */
export function lookMaterial(T, G, m, { rough = 0.37, metalShare = 1, paneShine = null, wearShare = 1 } = {}) {
  const look = lookOf(m), n = new G[m.isMeshPhysicalMaterial ? 'MeshPhysicalNodeMaterial' : 'MeshStandardNodeMaterial']();
  for (const k of Object.keys(m)) if (!SKIP.has(k)) n[k] = m[k];
  // A physical material keeps these behind an accessor.
  for (const k of ['clearcoat', 'alphaTest']) if (m[k] !== undefined) n[k] = m[k];
  n.name = m.name;
  n.userData = { ...m.userData };
  if (!look) return n;
  const pane = m.name === 'glass' ? paneShine : null;
  if (look.metal) metal(T, n, rough, T.float(metalShare));
  if (look.worn) wear(T, G, n, look.worn, T.float(wearShare));
  if (look.ribs) ribs(T, n);
  if (look.through) depth(T, n, look.through === 'shell');
  if (look.through === 'shell') n.roughnessNode = T.mix(0.15, 0.1, T.step(T.positionGeometry.x, -1.5));
  // K: windows and clear lenses differ in numbers only, so the numbers are uniforms and one shader serves both. A gain of 1 has no upper limit.
  const lens = look.clear && !look.through, gain = pane ?? (lens ? T.uniform(look.clear) : look.clear) ?? 1, most = lens ? T.uniform(look.clear === 1 && !pane ? 1e6 : 0.5) : 0.5;
  if (look.clear || look.through) glow(T, n, { through: look.through === 'shell', gain, most, cover: !!look.clear, box: look.through === 'back' });
  // Two looks never share a program.
  const key = JSON.stringify([look, keyOf(rough), keyOf(metalShare), keyOf(wearShare), pane && keyOf(pane)]), own = n.customProgramCacheKey;
  n.customProgramCacheKey = function () { return own.call(this) + key; };
  return n;
}

/** Gives each marked part of a car from makeCar() its node material. Returns the car. */
export function dressCar(T, G, car, o = {}) {
  const made = new Map();
  car.group.traverse(({ material: m }) => { if (m && lookOf(m) && !made.has(m)) made.set(m, lookMaterial(T, G, m, o)); });
  car.group.traverse(part => { if (made.has(part.material)) part.material = made.get(part.material); });
  for (const m of made.keys()) m.dispose();
  car.body = made.get(car.body) ?? car.body;
  return car;
}
