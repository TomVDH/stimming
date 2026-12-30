// The falling snow: flakes in the world, lit by the street lamps and the shop.
// shared/precipfield-tsl.ts draws each flake; this file places the crowd and its lights.
import { AdditiveBlending, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, PlaneGeometry, Scene, Vector2, Vector3, type Material, type Node } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { makePrecipFieldTSL } from '../../../shared/precipfield-tsl.js';
import { PF_KINDS } from '../../../shared/precipfield.js';
import { fxPreset } from '../../../shared/fx-presets.js';
import { CUT, LAMPS } from '../measures.ts';
import { ok } from '../color.ts';
import { BEAMS, LEVEL, SODIUM, TUBES, rgb, round } from '../light.ts';
import type { Sky } from '../sky.ts';
import type { Fog } from '../fog.ts';
import { crystals, GLINT, type Site } from './crystals.ts';
import { placed } from './surface.ts';
import { createGust, type Gust } from './gust.ts';
import type { Snow } from './grid.ts';

type N = any;
const { abs, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, cameraWorldMatrix, distance, dot, float, inverseSqrt, length, max, min, mrt, normalize, objectGroup, positionGeometry, select, smoothstep, uniform, varying, vec2, vec3, vec4 } = TSL as unknown as Record<string, N>;

// Boxes of flakes along the line of sight: metres from the lens, edge, count.
const BOXES: [number, number, number][] = [[4.2, 6, 620], [12, 15, 6000], [27, 32, 11000]];
/** A flake is under one pixel: this gain keeps its light in view. */
const GAIN = 380;
const { fall, radius, radiusVar, flutter, rate, rateVar, lobe, expo } = PF_KINDS.snow;

/** The shared module's values for this toy. */
export const FALL: Record<string, number> = { fall, radius, radiusVar, flutter, rate, rateVar, lobe, expo, ...fxPreset('depanneur', 'precip') };
/** The toy's own gain on the flakes' light. */
export const LIGHT = { gain: 1 };

export interface Flakes {
  scene: Scene;
  glints: Mesh;
  /** The snow that blows in through the door. */
  gust: Gust;
  /** Moves the flakes. wind is in metres a second; amount is 0 to 1; expo is in seconds. */
  step(dt: number, wind: Vector2, amount: number, expo: number, gust: number, gustAt: (metres: number) => number): void;
  size(w: number, h: number): void;
  /** The eye stands in this shop: its walls hide the flakes. null: it stands in the street. */
  behind(shop: Group | null): void;
  frame(eye: Vector3, ahead: Vector3, distance: number): void;
}

// Both crowds see the same lamps, beam masks and shutters.
function lightAt(P: N, p: N, lobe: N, facet?: (dir: N) => N) {
  const view = normalize(cameraPosition.sub(p)).toVar();
  let lit: N = facet
    ? rgb(ok(.74, .025, 245), .42).mul(LEVEL.sky).mul(facet(vec3(0, -1, 0)))
    : rgb(ok(0.5, 0.03, 30), 0.035).mul(LEVEL.sky);
  const from = (x: number, y: number, z: number, c: N, mask: (dir: N) => N) => {
    const d = p.sub(vec3(x, y, z)), d2 = dot(d, d), dir = d.mul(inverseSqrt(max(d2, 0.01)));
    const beam = c.mul(mask(dir)).mul(P.point(float(1), d2, 0.6, 0.03)).mul(P.phase(dot(dir, view), lobe));
    lit = lit.add(facet ? beam.mul(facet(dir)) : beam);
  };
  for (const l of LAMPS) from(l.x, l.y, l.z, rgb(SODIUM, .75 * l.k).mul(LEVEL.street), dir => smoothstep(0.42, 0.75, dir.y.negate()).mul(round(p, l)));
  // A flake shines in a beam and goes dark in the shadow of a bar.
  for (const { from: at, pane, cast } of BEAMS) from(at.x, at.y, at.z, rgb(ok(0.95, 0.02, 180), pane.k * 0.5).mul(LEVEL.shop).mul(TUBES), () => cast(p));
  return lit;
}

export function createFlakes(sky: Sky, fog: Fog, snow: Snow, sites: Site[], webgpu: boolean): Flakes {
  const P: N = makePrecipFieldTSL(TSL), scene = new Scene(), group = new Group();
  const U: Record<string, N> = Object.fromEntries(Object.entries({ ...FALL, ...LIGHT }).map(([k, v]) => [k, uniform(v)]));
  const res: N = uniform(new Vector2(1, 1)), t: N = uniform(0), air: N = uniform(new Vector3()), focus = uniform(18);
  const own = (v: unknown, key: string): N => uniform(v).setGroup(objectGroup).onObjectUpdate(({ object }: { object: Mesh }, self: { value: unknown }) => { self.value = object.userData[key]; });
  const mid = own(new Vector3(), 'mid'), phase = own(new Vector3(), 'phase'), edge = own(1, 'edge');

  const seed = attribute('aSeed', 'vec3'), more = attribute('aMore', 'vec2');
  const ph = more.x.mul(6.283), speed = U.rate.add(U.rateVar.mul(more.y)), big = float(0.6).add(more.x.mul(0.8));
  const p = P.place(seed, mid.sub(edge.mul(0.5)), vec3(edge), phase.xz, phase.y, P.flutter(t, speed, ph, U.flutter)).toVar();
  const vel = air.add(P.flutterVel(t, speed, ph, U.flutter));
  const pv = cameraProjectionMatrix.mul(cameraViewMatrix), c1 = pv.mul(vec4(p, 1)).toVar(), c0 = pv.mul(vec4(p.sub(vel.mul(U.expo)), 1)).toVar();
  // No flake falls in or behind the buildings, or under the snow.
  const hid = p.x.lessThan(0.15).and(p.z.lessThan(0.15)).and(p.x.add(p.z).lessThan(-CUT + 0.2)).or(p.y.lessThan(0.05));
  const gone = c1.w.lessThan(0.8).or(c0.w.lessThan(0.8)).or(hid);
  // A flake fades at the faces of its box, so none pops.
  const e = abs(p.sub(mid)).div(edge.mul(0.5)), fade = float(1).sub(smoothstep(0.75, 1, max(e.x, max(e.y, e.z))));

  const lit = lightAt(P, p, U.lobe);

  const perM = res.y.mul(cameraProjectionMatrix.mul(vec4(0, 1, 0, 0)).y).div(c1.w.mul(2));
  const rad = U.radius.add(U.radiusVar.mul(seed.x)).mul(big).mul(perM);
  const w = P.width(rad, P.coc(c1.w, focus, float(0.006), res.y), 6);
  const s = P.streak(P.px(c0, res), P.px(c1, res), w, P.planeCorner(positionGeometry.xy), res, c1.z.div(c1.w));
  const q = varying(s.q, 'vFlakeQ'), len = varying(s.len, 'vFlakeL'), wide = varying(s.w, 'vFlakeW');
  // The flakes nearest the lens stay faint: they are only blur.
  const clear = float(1).sub(sky.haze(p)).mul(fog.seen(vec2(c1.x.div(c1.w).mul(0.5).add(0.5), c1.y.div(c1.w).mul(-0.5).add(0.5)), distance(cameraPosition, p))).mul(smoothstep(0.8, 9, c1.w).mul(0.65).add(0.35)), col = varying(lit.mul(fade).mul(clear).mul(P.spread(rad, s.len, s.w)).mul(U.gain).mul(GAIN), 'vFlakeC');
  const mat = new MeshBasicNodeMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false });
  mat.vertexNode = select(gone, P.off, s.pos) as Node;
  mat.fragmentNode = vec4(min(col.mul(P.cover(q, len, wide)), 4), 1) as Node;

  const boxes = BOXES.map(([far, size, count]) => {
    const g = new InstancedBufferGeometry(), plane = new PlaneGeometry(1, 1), a = new Float32Array(count * 3), b = new Float32Array(count * 2);
    for (let k = 0; k < a.length; k++) a[k] = Math.random();
    for (let k = 0; k < b.length; k++) b[k] = Math.random();
    g.index = plane.index;
    g.setAttribute('position', plane.getAttribute('position'));
    g.setAttribute('aSeed', new InstancedBufferAttribute(a, 3));
    g.setAttribute('aMore', new InstancedBufferAttribute(b, 2));
    const mesh = new Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.userData = { mid: new Vector3(), phase: new Vector3(), edge: size };
    group.add(mesh);
    return { g, mesh, far, size, count };
  });
  scene.add(group);
  // Black shapes of the shop: from inside, no flake shows in front of a wall or a poster.
  const walls = new Group(), black = new MeshBasicNodeMaterial({ color: 0, side: DoubleSide, fog: false });
  const gust = createGust(res, U.expo), from: Mesh[] = [];
  gust.mesh.visible = false;
  scene.add(walls, gust.mesh);

  // A second crowd sits against the real depth of the street.
  const field = crystals(snow, sites);
  const strength = uniform(GLINT.amount), size = uniform(GLINT.size), spread = uniform(GLINT.spread);
  const pos = new InstancedBufferAttribute(field.at, 4).setUsage(DynamicDrawUsage);
  const prev = new InstancedBufferAttribute(field.last, 4).setUsage(DynamicDrawUsage);
  const lift = new InstancedBufferAttribute(field.flight, 1).setUsage(DynamicDrawUsage);
  const g = new InstancedBufferGeometry(), plane = new PlaneGeometry(1, 1);
  g.index = plane.index;
  g.setAttribute('position', plane.getAttribute('position'));
  g.setAttribute('normal', plane.getAttribute('normal'));
  g.setAttribute('crystalAt', pos);
  g.setAttribute('crystalLast', prev);
  g.setAttribute('crystalLift', lift);
  g.setAttribute('facet', new InstancedBufferAttribute(field.facets, 4));
  g.instanceCount = sites.length;

  const here = attribute('crystalAt', 'vec4'), before = attribute('crystalLast', 'vec4');
  const facet = attribute('facet', 'vec4'), normal = normalize(facet.xyz).toVar();
  const flight = attribute('crystalLift', 'float');
  const eye = normalize(cameraPosition.sub(here.xyz)).toVar();
  // A fixed facet catches a light as the eye moves.
  const catchLight = (dir: N) => {
    const half = eye.sub(dir);
    const cos = dot(normal, half).mul(inverseSqrt(max(dot(half, half), 0.0001)));
    const glint = smoothstep(float(1).sub(max(spread, 0.0001)), 1, cos);
    // Airborne grains scatter the light as they turn.
    return select(flight.greaterThan(0), flight.mul(.25), glint.mul(glint));
  };
  const depth = cameraViewMatrix.mul(vec4(here.xyz, 1)).z.negate();
  const px = res.y.mul(cameraProjectionMatrix.mul(vec4(0, 1, 0, 0)).y).div(max(depth, 0.3).mul(2));
  // Only resting glints need a bright core in wide shots.
  const minScale = max(115, min(180, res.y.mul(.105)));
  const flying = flight.greaterThan(0);
  const glint = size.mul(facet.w).mul(max(px, minScale));
  // Subpixel powder spreads across neighbouring pixels without a hard rim.
  const powder = min(min(.84, max(.56, res.y.mul(.00058))), glint.mul(.45));
  // Only a turning sill crystal peaks above one.
  const sparkle = max(0, flight.sub(1)).mul(.5);
  const radius = select(flying, powder.add(sparkle.mul(.72)), glint).toVar();
  const width = P.width(radius, select(flying, float(.61), float(.48)), 1).toVar();
  const offset = cameraWorldMatrix.mul(vec4(positionGeometry.xy.mul(width.mul(2).div(px)), 0, 0)).xyz;
  const color = lightAt(P, here.xyz, float(0.24), catchLight).mul(strength).mul(21);
  const brightness = P.spread(radius, float(0), width).mul(float(1).sub(sky.haze(here.xyz)));
  const crystal = new MeshBasicNodeMaterial({
    transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false, alphaTest: 0.005,
  });
  crystal.positionNode = placed(() => here.xyz.add(offset), () => before.xyz.add(offset));
  const light = color.mul(brightness).toVar();
  // Roll off lamp highlights before neighbouring grains add together.
  const soft = light.div(light.mul(1.25).add(.8));
  crystal.colorNode = varying(select(flying, soft.mul(sparkle.mul(2).add(1)), min(light, 6)), 'vCrystalLight');
  const pixel = varying(positionGeometry.xy.mul(width.mul(2)), 'vCrystalPixel');
  crystal.opacityNode = P.cover(pixel, float(0), varying(width, 'vCrystalWidth')).mul(here.w);
  // A glint adds nothing to the snow's own colour and normal. On WebGL2 the picture is alone.
  if (webgpu) crystal.mrtNode = mrt({ normal: vec4(0), diffuseColor: vec4(0) });
  const glints = new Mesh(g, crystal);
  glints.frustumCulled = false;

  const next = new Vector3();
  return {
    scene, glints, gust,
    behind(shop) {
      walls.clear();
      from.length = 0;
      shop?.traverseVisible(o => {
        if (!(o instanceof Mesh) || (o.material as Material).transparent) return;
        const shape = new Mesh(o.geometry, black);
        shape.matrixAutoUpdate = false;
        walls.add(shape);
        from.push(o);
      });
    },
    size(wide, high) { res.value.set(wide, high); },
    frame(eye, ahead, distance) {
      focus.value = distance;
      // The door's shape follows the door.
      from.forEach((o, i) => walls.children[i].matrix.copy(o.matrixWorld));
      // Move the wrap bounds, not the snow. The vertical phase counts down.
      for (const { mesh, far } of boxes) {
        const { mid, phase } = mesh.userData as { mid: Vector3; phase: Vector3 };
        next.copy(eye).addScaledVector(ahead, far);
        phase.x += mid.x - next.x;
        phase.y += next.y - mid.y;
        phase.z += mid.z - next.z;
        mid.copy(next);
      }
    },
    step(dt, wind, amount, streak, gust, gustAt) {
      glints.visible = GLINT.amount > 0 && GLINT.count > 0 && GLINT.size > 0;
      if (glints.visible) {
        strength.value = GLINT.amount;
        size.value = GLINT.size;
        spread.value = GLINT.spread;
        field.step(dt, wind.x, wind.y, gust, GLINT, gustAt);
        pos.needsUpdate = prev.needsUpdate = lift.needsUpdate = true;
      }
      for (const k in FALL) U[k].value = FALL[k];
      U.gain.value = LIGHT.gain;
      U.expo.value = streak;
      t.value = (t.value + dt) % 1000;
      air.value.set(wind.x, -FALL.fall, wind.y);
      for (const { g, mesh, size, count } of boxes) {
        const at = mesh.userData.phase as Vector3;
        at.set((at.x + wind.x * dt) % size, (at.y + FALL.fall * dt) % size, (at.z + wind.y * dt) % size);
        g.instanceCount = Math.round(count * amount);
        mesh.visible = g.instanceCount > 0;
      }
    },
  };
}
