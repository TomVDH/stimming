// The shared vehicles: cars, vans, a bicycle, buses, trolleybuses, a tram, seven trains, a subway train, two metros, a light train, an intercity train, a shunter, a freight train and a ferry, at true size.
// WebGL2, three.js 0.170 to 0.187. Units are metres. This file loads all the models.
// A toy with cars only imports car.js by itself.
//
// Use:
//   const V = makeVehicles({ keep: o => o, add: o => scene.add(o), room: plainRoom(renderer), values });
//   const cabs = V.body('trainCab', 2), cars = V.cars('sedan', 8);
//   cabs.set(matrix, { near: 1 }); cabs.done();      // each frame: set each copy, then done
import { Color, InstancedBufferAttribute, InstancedMesh, MeshStandardMaterial, PMREMGenerator, Vector2 } from 'three';
import type { Camera, Group, Material, Matrix4, Mesh, PerspectiveCamera, Texture, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { cityBike, farBike } from './bike.js';
import { bendyFront, bendyRear, cityBus } from './bus.js';
import { coach, coachFront, coachRear, rapidFront, rapidRear, trolleyPoles } from './coach.js';
import { blink, CARS, makeCar } from './car.js';
import type { Signal } from './car.js';
import { makeKit, MIRROR } from './kit.js';
import type { Body, Look, Place } from './kit.js';
import { doubleCab, doubleMid } from './doubledeck.js';
import { commuterCab, commuterCoach, commuterLoco } from './commuter.js';
import { corridorCab, corridorCoach, corridorLoco } from './corridor.js';
import { ferry } from './ferry.js';
import { container, dieselLoco, hopper, tankCar, wellCar } from './freight.js';
import { lightCab, lightMate } from './lighttrain.js';
import { metroCab, metroMid } from './metro.js';
import { firstMetroCar } from './firstmetro.js';
import { hstCab, hstMid, hstPower } from './highspeed.js';
import { icCoach, icLoco } from './intercity.js';
import { blueCab, blueMid, bluePower, blueTwin } from './bluehst.js';
import { redEnd, redMid, redPower } from './redhst.js';
import { CAR_PAINTS, carPaint, RARE, rareCar } from './sizes.js';
import type { BodyId, CarKind, Livery } from './sizes.js';
import { BUS_SPRINGS, SPRINGS } from './springs.js';
import type { Sway } from './springs.js';
import { subCab, subMid } from './subway.js';
import { makeBeams } from './beams.js';
import { makeBoxes } from './trace.js';
import type { MirrorArea } from './trace.js';
import { capped } from './rig-tsl.js';
import { shunter } from './shunter.js';
import { trainCab, trainMid } from './train.js';
import { tramCab, tramFold, tramHung, tramMid } from './tram.js';
import { VEHICLES_FX } from './vehicles-fx.js';

export { CAR_PAINTS, carPaint, VEHICLES } from './sizes.js';
export type { Body, Dress, Part, Place } from './kit.js';

// Each body's builder. wire is the height of the wire over the rails or the road. The tram, the buses, the subway train and the one-floor train take a livery.
const BODIES: Record<BodyId, (wire?: number, livery?: Livery) => void> = { cityBike, farBike, cityBus, bendyFront, bendyRear, tramCab, tramHung, tramMid, tramFold, trainCab, trainMid, icLoco, icCoach, hstCab, hstMid, hstPower, doubleCab, doubleMid, subCab, subMid, metroCab, metroMid, firstMetroCar, shunter, coach, coachFront, coachRear, rapidFront, rapidRear, trolleyPoles, dieselLoco, wellCar, container, hopper, tankCar, redPower, redEnd, redMid, blueCab, blueMid, blueTwin, bluePower, ferry, commuterCab, commuterCoach, commuterLoco, lightCab, lightMate, corridorLoco, corridorCoach, corridorCab };

/** A plain room for metal, paint and glass to mirror. */
export function plainRoom(renderer: WebGLRenderer): Texture {
  const pmrem = new PMREMGenerator(renderer), walls = new RoomEnvironment();
  // Newer three.js puts its room lower, which moves the highlights on the paint.
  walls.position.y = 0;
  const room = pmrem.fromScene(walls, 0.04).texture;
  pmrem.dispose();
  return room;
}

// This seed leaves the front wheels straight.
const SEED = 58;
// The shared car's own colour names the bright metal.
const CHROME = 0x969a9f;
// The rare car has its own paint: metallic phthalo green.
const RARE_PAINT = 0x0a4638;
// The close-up model shows when the car takes this share of the picture's height.
const CLOSE = 0.1;
// The tail lamps' light: on the move, then with the brakes on.
const DIM = 0.12, FULL = 0.6;
// A copy with less than no light has its head lamps off too.
const OFF = -1;
// The street paints, as colours.
const STREET = CAR_PAINTS.map(p => new Color(p.hex));
/** One car for this frame. way is how far it has driven, and turns its wheels. sway is its body on the springs. signal blinks its indicators.
 * paint is a colour, or a number from 0 to 1.
 * The number picks a street paint.
 * The rare car keeps its own paint.
 * dark: all lamps are off, for a car that is parked. The rare car takes no dark. */
export interface CarState { way: number; sway: Pick<Sway, 'y' | 'pitch' | 'roll'>; brake: boolean; paint: Color | number; signal?: Signal; dark?: boolean }
/** set adds one car for this frame; done draws the cars that set added. */
export interface Cars { length: number; wb: number; track: number; set: (m: Matrix4, state: CarState) => void; done: () => void }

/** Makes the materials of all the bodies at once. values holds the knobs of VEHICLES_FX.
 * mirror is where they drive, for a toy that traces their reflections and shadows (trace.ts). */
export function makeVehicles({ values = { ...VEHICLES_FX.defaults }, mirror, ...rest }: Omit<Place, 'boxes'> & { values?: Record<string, number>; mirror?: MirrorArea }) {
  const boxes = mirror ? makeBoxes(mirror) : null, place: Place = { ...rest, boxes };
  const look: Look = { mirror: { value: 0 }, inside: { value: 0 }, lamps: { value: 0 }, glass: { value: 0 }, tint: { value: 0 }, damp: { value: 0 } }, trace = { value: 0 }, beam = { value: 0 }, springs = { ...SPRINGS }, busSprings = { ...BUS_SPRINGS };
  /** Takes the values again after a change. */
  const tune = () => {
    for (const k of ['mirror', 'inside', 'lamps', 'glass', 'tint'] as const) look[k].value = values[k];
    trace.value = values.trace;
    beam.value = values.beam ?? 0;
    for (const k of ['rate', 'damp', 'high'] as const) springs[k] = values[k];
    Object.assign(busSprings, { rate: values.busRate, damp: values.busDamp, high: values.busHigh });
  };
  tune();
  const make = makeKit(look, place);

  function dressCar(m: Material) {
    const own = m.onBeforeCompile, key = m.customProgramCacheKey();
    if (m instanceof MeshStandardMaterial) {
      m.envMap = place.room;
      // Clear covers mirror nothing sharp: what lies under them does.
      if (!m.transparent) m.userData.mirror = 'sharp';
      m.userData.move ??= own;
      m.onBeforeCompile = (s, r) => {
        own.call(m, s, r);
        s.uniforms.uMirror = look.mirror;
        s.fragmentShader = 'uniform float uMirror;\n' + s.fragmentShader.replace('#include <lights_fragment_maps>', `${MIRROR}\n#ifdef USE_CLEARCOAT\nclearcoatRadiance *= uMirror;\n#endif`);
      };
      m.customProgramCacheKey = () => `${key}|mirror`;
      place.dress?.(m, m.transparent ? 'glass' : 'body');
    } else place.dress?.(m, 'pad');
  }

  return {
    values, tune,
    /** How wet the rain makes a ship, 0 to 1. */
    damp: look.damp!,
    /** The rare car's kind, on the pages that have it, or null. The toy gives it to one car of its traffic, and calls cars(rare, 1). */
    rare: rareCar(),
    /** The uniform uTrace of mirror.ts: the strength of the traced reflections. */
    trace,
    /** The vehicles as trace.ts knows them, for rays, or null. */
    boxes,
    /** The springs' feel, for stepSway(): a car's, then a bus's. */
    springs, busSprings,
    /** Makes the light that count vehicles throw on the road ahead (beams.ts). */
    beams: (count: number) => makeBeams(place, beam, count),
    /** Makes count copies of one body. wire: the wire's height over the rails, where the toy has its own. livery: the colours.
     * parked: the copies never move, so set them once. They cast no shadow, and no ray meets them. */
    body: (id: BodyId, count: number, { wire, livery, parked }: { wire?: number; livery?: Livery; parked?: boolean } = {}): Body => make(count, () => BODIES[id](wire, livery), parked, id === 'ferry'),
    /** Makes count cars of one kind. The rare kind is heavy: one is enough. */
    cars(kind: CarKind, count: number): Cars {
      // The rare car is the close-up model. Rays meet its far model, so the traced picture stays cheap.
      const rare = kind === RARE.kind, turns = { value: new Vector2() }, calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const { group, body, wb, track, length } = capped(() => makeCar(place.keep, { kind, paint: rare ? RARE_PAINT : 0xffffff, finish: rare ? 'metal' : 'gloss', seed: SEED, rig: true, far: !rare, lamps: look.lamps, signals: turns }));
      const spots = new InstancedBufferAttribute(new Float32Array(16 * count), 16), tint = new InstancedBufferAttribute(new Float32Array(3 * count), 3);
      const ride = new InstancedBufferAttribute(new Float32Array(4 * count), 4), glow = new InstancedBufferAttribute(new Float32Array(count), 1);
      // Each copy's indicators: the light of the left ones, then of the right ones.
      const turn = new InstancedBufferAttribute(new Float32Array(2 * count), 2), side = new Vector2();
      /** Makes the copies of one model. They share their places. painted: the material that takes each copy's paint. */
      const copies = (from: Group, painted: Material | null) => (from.children as Mesh[]).map(o => {
        o.updateMatrix();
        const g = o.geometry.applyMatrix4(o.matrix), mat = o.material as Material, m = new InstancedMesh(g, mat, count);
        g.setAttribute('ride', ride);
        g.setAttribute('glow', glow);
        g.setAttribute('turn', turn);
        m.instanceMatrix = spots;
        if (mat === painted && !CARS[kind].steel) m.instanceColor = tint;
        m.renderOrder = o.renderOrder;
        if (mat instanceof MeshStandardMaterial) {
          m.receiveShadow = true;
          // The small parts lie on the body or under it.
          m.castShadow = !mat.transparent && 'hub' in g.attributes && g.attributes.position.count > 150 && mat.color.getHex() !== CHROME;
          m.customDepthMaterial = o.customDepthMaterial;
        }
        // The copies spread over the whole road, so one sphere never fits them.
        m.frustumCulled = false;
        return m;
      });
      const meshes = copies(group, rare ? null : body);
      let n = 0, drawn = 0;
      // The rare car is the close-up model near the eye, and the far model from a distance. The far model casts the shadow and meets the rays, so the close one costs only where it shows.
      const far = rare ? capped(() => makeCar(place.keep, { kind, paint: RARE_PAINT, finish: 'metal', seed: SEED, rig: true, far: true, lamps: look.lamps })) : null, plain = far ? copies(far.group, null) : meshes;
      if (far) {
        const close = (eye: Camera) => { const e = spots.array, c = eye.matrixWorld.elements, away = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]); return length * (eye as PerspectiveCamera).projectionMatrix.elements[5] / 2 / Math.max(1, away) > CLOSE; };
        // A pass draws one of the two. The count comes back after it, for the shadow and the rays.
        for (const [list, near] of [[meshes, true], [plain, false]] as const) for (const m of list) {
          m.onBeforeRender = (_r, _s, eye) => { m.count = close(eye) === near ? drawn : 0; };
          m.onAfterRender = () => { m.count = drawn; };
          if (near) m.castShadow = false;
        }
        meshes.push(...plain);
      }
      for (const m of meshes) { dressCar(m.material as Material); place.add(m); }
      // The close model has many small mirrors. Only its paint takes traced reflections.
      if (rare) for (const m of meshes) if (m.material !== body) delete (m.material as Material).userData.mirror;
      boxes?.add(plain.filter(m => m.material instanceof MeshStandardMaterial).map(mesh => ({ mesh, paint: !!mesh.instanceColor, casts: mesh.castShadow ? Infinity : 0 })), { of: ride, at: 1 });
      // All parts of a car share one shadow material.
      place.dress?.(group.children[0].customDepthMaterial!, 'shadow');
      if (far) place.dress?.(far.group.children[0].customDepthMaterial!, 'shadow');
      return {
        length, wb, track,
        set(m, { way, sway, brake, paint, signal = 'off', dark = false }) {
          m.toArray(spots.array, 16 * n);
          ride.setXYZW(n, way, sway.y, sway.pitch, sway.roll);
          glow.setX(n, dark && !rare ? OFF : brake ? FULL : DIM);
          const t = performance.now() / 1000;
          if (rare) { blink(turns.value, signal, t, calm); n++; return; }
          // No two cars blink in step.
          blink(side, signal, t + 0.37 * n, calm);
          turn.setXY(n, side.x, side.y);
          (typeof paint === 'number' ? STREET[carPaint(paint)] : paint).toArray(tint.array, 3 * n++);
        },
        done() {
          drawn = n;
          for (const m of meshes) m.count = n;
          spots.needsUpdate = tint.needsUpdate = ride.needsUpdate = glow.needsUpdate = turn.needsUpdate = true;
          n = 0;
        },
      };
    },
  };
}
export type Vehicles = ReturnType<typeof makeVehicles>;
