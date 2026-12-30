// @ts-nocheck: the TSL types are 0.170; the runtime is 0.187.0.
// The compact sedan of 2000, ready for a scene on WebGPURenderer and on its WebGL2 backend.
// It joins the near model, the metallic paint, the glass, the wear and the lamps in one call.
// The toy passes the three/tsl and three/webgpu namespaces.
//
//   await loadCompact();                     // without it the car has its first body
//   const sedan = makeCompact(TSL, GPU);
//   scene.add(sedan.group);                  // x forward, y up, the ground at 0
//   sedan.set({ coat: 0.3, lamps: 1 });      // the knobs of COMPACT_FX, live
//   sedan.step(seconds);                     // once a frame while an indicator blinks
//   probe.dress(sedan.coats, base);          // what it mirrors, from reflectprobe-tsl.ts
//
// Shape changes go through the car's Blender builders, never through this file.
import { Color, Vector2 } from 'three';
import { blink, makeCar } from './car.js';
import { COMPACT_FX } from './compact-fx.js';
import { compactNear } from './compactnear.js';
import { rigCar } from './rig-tsl.js';

export { loadCompact } from './compactnear.js';

/** The car's own paint: a deep phthalo green. */
export const COMPACT_GREEN = 0x0a4638;
/** The car's parts as objects of the caller's three.js. car.ts can hold another version, as on the Shader bench. */
function adopt(G, group) {
  if (group instanceof G.Group) return group;
  const own = new G.Group(), take = a => new G.BufferAttribute(a.array, a.itemSize, a.normalized);
  for (const part of group.children) {
    const g = new G.BufferGeometry();
    for (const [name, a] of Object.entries(part.geometry.attributes)) g.setAttribute(name, take(a));
    if (part.geometry.index) g.setIndex(take(part.geometry.index));
    const mesh = new G.Mesh(g, part.material);
    mesh.name = part.name;
    mesh.renderOrder = part.renderOrder;
    mesh.position.set(...part.position.toArray());
    mesh.quaternion.set(...part.quaternion.toArray());
    mesh.scale.set(...part.scale.toArray());
    own.add(mesh);
  }
  return own;
}
/** Gives the parts pictures of the caller's three.js, for the same reason. */
function pictures(G, coats) {
  const near = compactNear(), made = new Map(), loader = new G.TextureLoader();
  for (const m of coats) for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'aoMap']) {
    const old = m[k];
    if (!old || old instanceof G.Texture) continue;
    if (!made.has(old)) {
      // A picture that still loads has no image yet, so it loads again from the model's file.
      const from = m.name === 'seat' ? near?.leather?.[k === 'normalMap' ? 'bump' : 'wear'] : near?.face, t = !old.image && from ? loader.load(from) : new G.CanvasTexture(old.image);
      Object.assign(t, { colorSpace: old.colorSpace, anisotropy: old.anisotropy, wrapS: old.wrapS, wrapT: old.wrapT });
      made.set(old, t);
    }
    m[k] = made.get(old);
  }
}
/**
 * Gives the plain parts one shader: a part with no colours of its own gets white ones, and an empty place for a picture gets a white picture.
 * K: Windows compiles each shader for most of a second, and three.js writes one for each set of pictures.
 */
function alike(G, parts) {
  // One colour serves every corner: an instanced attribute stands still in a mesh that is drawn once.
  const white = size => new G.InstancedBufferAttribute(new Float32Array(size).fill(1), size), done = new Set();
  const blank = () => { const t = new G.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.colorSpace = G.SRGBColorSpace; t.minFilter = t.magFilter = G.LinearFilter; t.needsUpdate = true; return t; };
  // K: three.js reads one picture once, however many places hold it. That is another shader, so each place has its own.
  const empty = [blank(), blank()];
  for (const { geometry: g, material: m } of parts) {
    if (!m.isMeshStandardNodeMaterial || m.isMeshPhysicalNodeMaterial) continue;
    const { look } = m.userData, plain = !look && !m.transparent, clear = !!look?.clear && !look.through;
    if (!plain && !clear) continue;
    if (!g.attributes.color) g.setAttribute('color', white(clear ? 4 : 3));
    if (done.has(m)) continue;
    done.add(m);
    m.vertexColors = true;
    if (!plain) continue;
    if (m.map && m.map === m.emissiveMap) {
      // K: a copy says that its picture is ready, also while the file still loads. So it takes its version from the first.
      const first = m.map, twin = first.clone();
      Object.defineProperty(twin, 'version', { get: () => first.version, set() {} });
      empty.push(m.emissiveMap = twin);
    }
    m.map ??= empty[0];
    m.emissiveMap ??= empty[1];
  }
  return empty;
}
// The lamps' level at 100 %. Under it a lamp looks like a parking light.
const FULL = 3;
const WAYS = ['off', 'left', 'right', 'both'];

/**
 * @param o.paint The paint's colour, a number or a Color.
 * @param o.plate 'short' or 'long': the number plate.
 * @param o.rig true keeps the hub of each wheel in the geometry, for a toy that rolls the wheels itself.
 */
export function makeCompact(T, G, { paint = COMPACT_GREEN, plate = 'short', rig = false, keep = o => o } = {}) {
  const car = makeCar(keep, { kind: 'compact', paint, finish: 'metal', seed: 58, rig, plate });
  const { uniform } = T, turn = new Vector2(), knobs = { ...COMPACT_FX.defaults };
  const u = { rough: uniform(0), metalShare: uniform(1), paneShine: uniform(1), wearShare: uniform(1), level: uniform(0), stop: uniform(0), turn: uniform(new G.Vector2()), back: uniform(0) };
  const { rough, metalShare, paneShine, wearShare, level, stop, back } = u;
  car.body = rigCar(T, G, car, { still: true, looks: { rough, metalShare, paneShine, wearShare }, lamps: { level, stop, turn: u.turn, back } }) ?? car.body;
  const group = car.group = adopt(G, car.group);
  const coats = new Set(group.children.map(part => part.material).filter(m => m.isMeshStandardNodeMaterial)), pane = [...coats].find(m => m.name === 'glass');
  pictures(G, new Set(group.children.map(part => part.material)));
  const empty = alike(G, group.children);
  let time = 0;
  const wink = () => { blink(turn, WAYS[Math.round(knobs.signal)] ?? 'off', time, !time); u.turn.value.set(turn.x, turn.y); };

  const sedan = {
    ...car,
    /** The materials that mirror, for a reflection probe. */
    coats,
    knobs,
    /** Sets any of the knobs of COMPACT_FX. */
    set(v) {
      for (const k of Object.keys(knobs)) if (typeof v[k] === 'number') knobs[k] = v[k];
      // At 0 the coat's part of the shader goes, and it takes a new build to come back.
      Object.assign(car.body, { clearcoat: Math.max(knobs.coat, 0.001), clearcoatRoughness: knobs.haze });
      if (pane) Object.assign(pane, { roughness: knobs.paneSoft, metalness: knobs.paneMetal, opacity: knobs.paneDark });
      rough.value = knobs.soft;
      metalShare.value = knobs.metal;
      paneShine.value = knobs.paneShine;
      wearShare.value = knobs.wear;
      level.value = knobs.lamps * FULL;
      stop.value = knobs.brake;
      back.value = knobs.reverse;
      wink();
    },
    /** Paints the car. */
    colour(c) { car.body.color.set(c instanceof Color ? c.getHex() : c); },
    /** True while a lamp blinks, so the picture must go on. */
    get blinks() { return knobs.signal > 0; },
    /** Moves the indicators to a time in seconds. At 0 they stay lit. */
    step(seconds) { time = seconds; if (knobs.signal > 0) wink(); },
    dispose() { for (const part of group.children) part.geometry?.dispose(); for (const m of coats) m.dispose(); for (const t of empty) t.dispose(); },
  };
  sedan.set(knobs);
  return sedan;
}
