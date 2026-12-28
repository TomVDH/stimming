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
//
// Call it before a mesh matrix goes into its geometry or after; it reads the raw points.
import { Matrix4, ShapeUtils } from 'three';
import { swayMatrix } from './car.js';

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
 */
export function rigCar(T, G, car, { place = null, ride = T.attribute('ride', 'vec4'), lamps = null } = {}) {
  const { Fn, attribute, cos, cross, dot, float, max, mat3, mix, normalGeometry, normalLocal, positionGeometry, sin, step, vec2, vec3, vec4 } = T;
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
  /** The light of a lamp's material: head or tail. */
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
  const made = new Map();
  for (const o of car.group.children) {
    const m = o.material;
    if (!made.has(m)) {
      const n = twin(G, m);
      n.positionNode = o.geometry.attributes.hub ? moves : still;
      if (m.userData.lamp) {
        n.userData.lamp = m.userData.lamp;
        if (lamps) n.emissiveNode = glow(m.userData.lamp);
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
