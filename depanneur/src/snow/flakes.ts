// The falling snow: flakes in the world, lit by the street lamps and the shop.
// shared/precipfield-tsl.ts draws each flake; this file places the crowd and its lights.
import { AdditiveBlending, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, PlaneGeometry, Scene, Vector2, Vector3, type Node } from 'three/webgpu';
import * as TSL from 'three/tsl';
import { makePrecipFieldTSL } from '../../../shared/precipfield-tsl.js';
import { PF_KINDS } from '../../../shared/precipfield.js';
import { fxPreset } from '../../../shared/fx-presets.js';
import { CUT, LAMPS } from '../measures.ts';
import { ok } from '../color.ts';
import { BEAMS, LEVEL, SODIUM, TUBES, rgb, round } from '../light.ts';
import type { Sky } from '../sky.ts';
import type { Fog } from '../fog.ts';

type N = any;
const { abs, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, distance, dot, float, inverseSqrt, length, max, min, normalize, objectGroup, positionGeometry, select, smoothstep, uniform, varying, vec2, vec3, vec4 } = TSL as unknown as Record<string, N>;

// Boxes of flakes along the line of sight: metres from the lens, edge, count.
const BOXES: [number, number, number][] = [[4.2, 6, 620], [12, 15, 6000], [27, 32, 11000]];
/** A flake is under one pixel: this gain keeps its light in view. */
const GAIN = 380;
/** The lens is sharp at the shop's door, in metres. */
const FOCUS = 18;
const { fall, radius, radiusVar, flutter, rate, rateVar, lobe, expo } = PF_KINDS.snow;

/** The shared module's values for this toy. */
export const FALL: Record<string, number> = { fall, radius, radiusVar, flutter, rate, rateVar, lobe, expo, ...fxPreset('depanneur', 'precip') };
/** The toy's own gain on the flakes' light. */
export const LIGHT = { gain: 1 };

export interface Flakes {
  scene: Scene;
  /** Moves the flakes. wind is in metres a second; amount is 0 to 1; expo is in seconds. */
  step(dt: number, wind: Vector2, amount: number, expo: number): void;
  size(w: number, h: number): void;
  /** Stands the snow before a camera at pos that looks at aim. */
  frame(pos: [number, number, number], aim: [number, number, number]): void;
}

export function createFlakes(sky: Sky, fog: Fog): Flakes {
  const P: N = makePrecipFieldTSL(TSL), scene = new Scene(), group = new Group();
  const U: Record<string, N> = Object.fromEntries(Object.entries({ ...FALL, ...LIGHT }).map(([k, v]) => [k, uniform(v)]));
  const res: N = uniform(new Vector2(1, 1)), t: N = uniform(0), air: N = uniform(new Vector3());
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

  const view = normalize(cameraPosition.sub(p)).toVar();
  // The cloud over the city gives every flake some light.
  let lit: N = rgb(ok(0.5, 0.03, 30), 0.035).mul(LEVEL.sky);
  const from = (x: number, y: number, z: number, c: N, mask: (dir: N) => N) => {
    const d = p.sub(vec3(x, y, z)), d2 = dot(d, d), dir = d.mul(inverseSqrt(max(d2, 0.01)));
    lit = lit.add(c.mul(mask(dir)).mul(P.point(float(1), d2, 0.6, 0.03)).mul(P.phase(dot(dir, view), U.lobe)));
  };
  for (const l of LAMPS) from(l.x, 6.3, l.z, rgb(SODIUM, 110).mul(LEVEL.street), dir => smoothstep(0.42, 0.75, dir.y.negate()).mul(round(p, l)));
  // A flake shines in a beam and goes dark in the shadow of a bar.
  for (const { from: at, pane, cast } of BEAMS) from(at.x, at.y, at.z, rgb(ok(0.95, 0.02, 180), pane.k * 0.5).mul(LEVEL.shop).mul(TUBES), () => cast(p));

  const perM = res.y.mul(cameraProjectionMatrix.mul(vec4(0, 1, 0, 0)).y).div(c1.w.mul(2));
  const rad = U.radius.add(U.radiusVar.mul(seed.x)).mul(big).mul(perM);
  const w = P.width(rad, P.coc(c1.w, float(FOCUS), float(0.006), res.y), 6);
  const s = P.streak(P.px(c0, res), P.px(c1, res), w, P.planeCorner(positionGeometry.xy), res, float(0.5));
  const q = varying(s.q, 'vFlakeQ'), len = varying(s.len, 'vFlakeL'), wide = varying(s.w, 'vFlakeW');
  // The flakes nearest the lens stay faint: they are only blur.
  const clear = float(1).sub(sky.haze(p)).mul(fog.seen(vec2(c1.x.div(c1.w).mul(0.5).add(0.5), c1.y.div(c1.w).mul(-0.5).add(0.5)), distance(cameraPosition, p))).mul(smoothstep(0.8, 9, c1.w).mul(0.65).add(0.35)), col = varying(lit.mul(fade).mul(clear).mul(P.spread(rad, s.len, s.w)).mul(U.gain).mul(GAIN), 'vFlakeC');
  const mat = new MeshBasicNodeMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, depthTest: false, side: DoubleSide, fog: false });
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

  return {
    scene,
    size(wide, high) { res.value.set(wide, high); },
    frame(pos, aim) {
      const eye = new Vector3(...pos), ahead = new Vector3(...aim).sub(eye).normalize();
      for (const { mesh, far } of boxes) (mesh.userData.mid as Vector3).copy(eye).addScaledVector(ahead, far);
    },
    step(dt, wind, amount, streak) {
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
