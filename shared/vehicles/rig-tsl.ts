// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.1.
// The shared cars on WebGPURenderer: the rig of car.ts in TSL (stimming-fuc0).
// The wheels roll and the body leans from the same hub, axle and ride attributes.
// The toy passes the three/tsl and three/webgpu namespaces.
//
//   const car = capped(() => makeCar(keep, { kind: 'sedan', rig: true }));
//   const body = rigCar(TSL, GPU, car, { place }); // body: the paint, as a node material
//   // Give each geometry with a hub a per-instance attribute, ride:
//   // the way forward in metres, then the body's height, pitch and roll.
//   // With lamps, the headlamps and the tail lamps glow, brake and blink:
//   rigCar(TSL, GPU, car, { lamps: { level, stop, turn } });
//   // The close-up sedan has its own lamps: bulbs, a third brake light, a reversing lamp.
//
// Call it before a mesh matrix goes into its geometry or after; it reads the raw points.
import { Matrix4, ShapeUtils } from 'three';
import { swayMatrix } from './car.js';
import { lookMaterial, lookOf } from './looks-tsl.js';

// The body turns about this height; car.ts holds the number.
const ROLL_Y = swayMatrix(new Matrix4(), { y: 0, pitch: 1, roll: 0 }).elements[12];
// The lamps' light; car.ts has the same numbers for WebGL.
const HEAD = [1, 0.92, 0.79], TAIL = [0.63, 0.008, 0.004], STOP = [1.1, 0.012, 0.006], BLINK = [1, 0.24, 0.01];
// The settings that a car's material uses.
const KEYS = ['roughness', 'metalness', 'clearcoat', 'clearcoatRoughness', 'map', 'transparent', 'opacity', 'depthWrite', 'side', 'vertexColors'];

/**
 * Runs make() and gives each extruded side the faces that three.js 0.170 cuts.
 * three.js 0.186 cuts them from the shrunk outline, which crosses itself over a wheel arch.
 */
export function capped(make) {
  const { isClockWise, triangulateShape } = ShapeUtils;
  let whole = null;
  // ExtrudeGeometry tests the whole outline first, then edits that same array.
  ShapeUtils.isClockWise = pts => isClockWise.call(ShapeUtils, whole = pts);
  ShapeUtils.triangulateShape = (pts, holes) => triangulateShape.call(ShapeUtils, whole?.length === pts.length ? whole : pts, holes);
  try { return make(); } finally { Object.assign(ShapeUtils, { isClockWise, triangulateShape }); }
}

/** A node material with the settings of a plain one. */
function twin(G, m) {
  const n = new G[m.isMeshPhysicalMaterial ? 'MeshPhysicalNodeMaterial' : m.isMeshStandardMaterial ? 'MeshStandardNodeMaterial' : 'MeshBasicNodeMaterial']();
  for (const k of KEYS) if (m[k] !== undefined && k in n) n[k] = m[k];
  n.color.copy(m.color);
  return n;
}

/**
 * Gives a car from makeCar() node materials that read the rig. Returns the paint's new material.
 * @param T three/tsl. @param G three/webgpu.
 * @param car What makeCar() returns, made with rig: true.
 * @param o.place A mat4 node: the car's place, for a geometry with its own instances. Without it the mesh's matrix places the car.
 * @param o.ride A vec4 node in place of the ride attribute.
 * @param o.lamps Lights the headlamps and the tail lamps. Each value is a node or a number.
 *   level: how far the lamps are on, 0 to 1. stop: the stop lamps, 0 to 1; they show by day.
 *   turn: a vec2, the light of the left and the right indicators, 0 to 1; blink() of car.ts makes them.
 *   power: the indicators' share of the lamps' strength. head, tail, brake: a light of the toy's own, as { r, g, b }.
 *   back: the close-up sedan's reversing lamps, 0 to 1. It takes no power, head, tail or brake.
 * @param o.looks true: the metallic paint, the lamp ribs and the plastic of looks-tsl.ts, as on WebGL2.
 *   An object gives the settings of lookMaterial() too.
 * @param o.still true: the toy moves the parts itself, so the points stay as they are.
 */
export function rigCar(T, G, car, { place = null, ride = T.attribute('ride', 'vec4'), lamps = null, looks = false, still: parked = false } = {}) {
  const { Fn, attribute, cos, cross, dot, float, length, materialColor, max, mat3, mix, normalGeometry, normalLocal, positionGeometry, pow, sin, smoothstep, step, vec2, vec3, vec4, vertexColor } = T;
  const at = p => (place ? place.mul(vec4(p, 1)).xyz : p);
  const still = Fn(() => at(positionGeometry))();
  const moves = Fn(() => {
    const hub = attribute('hub', 'vec3').toVar(), axle = attribute('axle', 'vec3').toVar(), r = ride.toVar();
    // 1 on a wheel, 0 on the body, whose hub is 0.
    const wheel = step(1e-5, hub.y).toVar();
    // The hub stands one wheel radius over the road.
    const a = r.x.div(hub.y.max(1e-5)).negate().mul(wheel).toVar(), c = cos(a).toVar(), s = sin(a).toVar();
    const turn = v => {
      const roll = v.mul(c).add(cross(axle, v).mul(s)).add(axle.mul(dot(axle, v)).mul(c.oneMinus()));
      // The angles are small, so a shear stands for the turn.
      const lean = v.add(vec3(v.y.negate().mul(r.z), v.x.mul(r.z).add(v.z.mul(r.w)), v.y.negate().mul(r.w)));
      return mix(lean, roll, wheel);
    };
    const mid = mix(vec3(0, ROLL_Y, 0), hub, wheel).toVar();
    const n = turn(normalGeometry);
    normalLocal.assign((place ? mat3(place).mul(n) : n).normalize());
    return at(mid.add(turn(positionGeometry.sub(mid))).add(vec3(0, r.y.mul(wheel.oneMinus()), 0)));
  })();
  const rgb = (c, own) => (c ? vec3(c.r, c.g, c.b) : vec3(...own));
  /** The light of a plain car's lamp material: head or tail. */
  const glow = lamp => {
    const { level = 0, stop = 0, turn = vec2(0, 0), power = 1, head, tail, brake } = lamps;
    const hub = attribute('hub', 'vec3'), p = positionGeometry;
    // The headlamps share their metal with the wheels, whose hub is over 0.
    const own = step(hub.y, 1e-5);
    // A body point's hub.x and hub.z hold the indicator's place in the lamp:
    // out from this |z|, or under this height.
    const part = max(step(hub.x, p.z.abs()), step(p.y, hub.z));
    // The car's right side is +z.
    const on = mix(turn.x, turn.y, step(0, p.z)).mul(part).mul(own);
    const steady = lamp === 'tail' ? max(rgb(tail, TAIL).mul(level), rgb(brake, STOP).mul(stop)) : rgb(head, HEAD).mul(level).mul(own);
    // A lit indicator replaces the lamp's own light there.
    return mix(steady, vec3(...BLINK).mul(float(power).mul(0.25).add(0.9)), on);
  };
  /**
   * The light of one lamp material of the close-up sedan, and how far the lit lamp darkens its own colour.
   * CLOSE_LAMPS of car.ts has the same numbers for WebGL.
   */
  const shine = part => {
    const { level = 0, stop = 0, turn = vec2(0, 0), back = 0 } = lamps;
    const p = positionGeometry, tone = vertexColor().rgb, side = p.z.abs(), on = float(level), brake = float(stop), rear = float(back);
    // The car's right side is +z.
    const blinks = mix(turn.x, turn.y, step(0, p.z));
    const bell = (d, k) => d.mul(d).div(-k).exp();
    const from = (x, y, z) => length(vec3(p.xy, side).sub(vec3(x, y, z)));
    const between = (v, a, b) => step(a, v).mul(step(v, b));
    // The red lamps: lit is their strength, and reach is how far this place is from the bulb.
    const outer = smoothstep(0.57, 0.62, side), lit = max(on.mul(0.24), brake), bulb = mix(vec2(0.848, 0.455), vec2(0.855, 0.66), outer);
    const reach = length(vec2(p.y.sub(bulb.x), side.sub(bulb.y).mul(0.6)));
    const red = step(tone.g.mul(2), tone.r), busy = max(on, brake).min(1), front = step(0, p.x);
    const backUp = length(vec2(p.y.sub(0.75), side.sub(0.44).mul(0.6)));
    // The headlamp's mirror: bright round the bulb.
    if (part === 'mirror') return { light: vec3(1, 0.88, 0.7).mul(on).mul(bell(from(1.83, 0.64, 0.595), 0.0022).mul(1.5).add(bell(from(1.83, 0.64, 0.595), 0.02).mul(0.2)).add(0.05)) };
    if (part === 'back') {
      // A deep red, with a bulb in each bowl. The inner lamps are dimmer as tail lights.
      const rib = pow(tone.r.mul(0.6), 2.2).min(1.3), share = mix(mix(0.5, 1, brake), 1, outer);
      const light = vec3(1, 0.012, 0.004).mul(rib).mul(bell(reach, 0.0034).mul(0.8).add(0.26)).add(vec3(1, 0.2, 0.04).mul(1.6).mul(bell(reach, 0.00022)));
      // Beside a lit lamp the eye sees less light from outside.
      return { light: light.mul(red).mul(lit).mul(share), dim: busy.mul(0.9).oneMinus() };
    }
    if (part === 'white') {
      // The pale strip: its outer half is the indicator, its inner half the reversing lamp.
      const near = length(vec2(p.y.sub(0.748), side.sub(0.69).mul(0.6))), signal = blinks.mul(smoothstep(0.585, 0.6, side));
      // The pale plastic is bright here, so a lit indicator takes the place of its colour.
      return { dim: signal.mul(0.9).oneMinus(), light: vec3(0.05, 0.0015, 0.0008).mul(lit).mul(smoothstep(0.735, 0.79, p.y))
        .add(vec3(0.95, 0.22, 0.005).mul(signal).mul(bell(near, 0.0011).mul(1.5).add(0.35)))
        .add(vec3(1, 0.93, 0.8).mul(rear).mul(smoothstep(0.57, 0.585, side).oneMinus()).mul(bell(backUp, 0.0012).mul(1.3).add(0.1))) };
    }
    if (part === 'cover') {
      // Old plastic scatters the light, so each cover glows as a whole.
      const light = vec3(1, 0.86, 0.66).mul(on).mul(front).mul(between(p.y, 0.55, 1)).mul(bell(from(1.93, 0.64, 0.595), 0.012).mul(0.2).add(0.05))
        .add(vec3(1, 0.01, 0.004).mul(front.oneMinus()).mul(red).mul(lit).mul(bell(reach, 0.005).mul(0.09).add(0.03)))
        .add(vec3(1, 0.93, 0.8).mul(rear).mul(step(p.x, -1.9)).mul(between(p.y, 0.7, 0.8)).mul(red.oneMinus()).mul(outer.oneMinus()).mul(bell(backUp, 0.002).mul(0.16).add(0.02)));
      return { light, dim: busy.mul(0.85).mul(front.oneMinus()).mul(red).oneMinus() };
    }
    if (part === 'amber') {
      // The parking light shines behind the amber cover. The lamp in the bumper blinks.
      return { light: vec3(1, 0.34, 0.03).mul(on).mul(front).mul(between(p.y, 0.57, 0.72)).mul(step(0.8, tone.r)).mul(bell(from(1.79, 0.645, 0.745), 0.0016).mul(0.9).add(0.12))
        .add(vec3(0.35, 0.07, 0.002).mul(blinks).mul(front).mul(step(p.y, 0.5))) };
    }
    // The small parts: the amber lamps in the bumper, and the third brake light under the rear window.
    const mid = length(vec2(p.y.sub(0.4), side.sub(0.5).mul(0.5)));
    // A black part has no red, so it stays dark.
    const third = step(p.x, -1.6).mul(step(1, p.y)).mul(step(side, 0.12)).mul(step(tone.g.mul(10).add(1e-4), tone.r));
    return { light: vec3(0.95, 0.2, 0.004).mul(blinks).mul(step(1.9, p.x)).mul(between(p.y, 0.36, 0.44)).mul(step(0.5, tone.r)).mul(step(tone.g, 0.4)).mul(bell(mid, 0.0012).mul(0.8).add(0.3))
      .add(vec3(1.7, 0.03, 0.012).mul(brake).mul(third).mul(bell(p.z, 0.004).mul(0.45).add(0.55))) };
  };
  // K: two lamps with the same kind of shader hold each other's light, and a number picks one. So Windows compiles one shader for both.
  // A plain part holds the light of the first pair with both numbers at 0, and its own glow. The windows hold the amber lamp's.
  const PAIRS = [['mirror', 'signal'], ['back', 'white'], ['amber']];
  const joint = (lamp, pair = PAIRS.find(p => p.includes(lamp))) => {
    if (!pair || !looks) return shine(lamp);
    const { materialEmissive, uniform } = T, both = pair.map(name => ({ ...shine(name), on: uniform(+(name === lamp)) }));
    const light = both.reduce((sum, { light, on }) => sum.add(light.mul(on)), vec3(0));
    return pair !== PAIRS[1] ? { light: light.add(materialEmissive) } : { light, dim: both.reduce((all, { dim, on }) => all.mul(mix(1, dim, on)), float(1)) };
  };
  const made = new Map();
  for (const o of car.group.children) {
    const m = o.material;
    if (!made.has(m)) {
      // lookMaterial() keeps the pictures and the glow of a part too.
      const n = looks && (lookOf(m) || (parked && m.isMeshStandardMaterial)) ? lookMaterial(T, G, m, looks === true ? {} : looks) : twin(G, m);
      if (!parked) n.positionNode = o.geometry.attributes.hub ? moves : still;
      const lamp = m.userData.lamp;
      if (lamp) n.userData.lamp = lamp;
      if (lamp && lamps) {
        if (lamp === 'head' || lamp === 'tail') n.emissiveNode = glow(lamp);
        else {
          const { light, dim } = joint(lamp);
          n.emissiveNode = light;
          if (dim) n.colorNode = materialColor.mul(dim);
        }
      } else if (parked && looks && lamps) {
        const pair = lookOf(m)?.clear && !lookOf(m).through ? PAIRS[2] : !lookOf(m) && !m.transparent && PAIRS[0];
        if (pair) n.emissiveNode = joint(null, pair).light;
      }
      made.set(m, n);
      m.dispose();
    }
    o.material = made.get(m);
    // The shadow pass reads positionNode, so it needs no material of its own.
    o.customDepthMaterial = undefined;
  }
  return made.get(car.body);
}
