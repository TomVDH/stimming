// @ts-nocheck: the TSL types are 0.170; the runtime is 0.186.
// The room: flagstones round the coals, the dark hearth, the fire's light, a lamp.
// The floor is shaded by hand, as LAYER_FS in index.html does it.
import {
  Fn, If, float, vec2, vec3, vec4, uniform, texture, lights, positionWorld, cameraPosition, cameraViewMatrix,
  floor, fract, sqrt, dot, normalize, length, clamp, mix, smoothstep, max, min, pow, exp,
} from 'three/tsl';
import {
  CircleGeometry, DataTexture, DirectionalLight, Group, HalfFloatType, HemisphereLight, LinearFilter, Mesh,
  MeshStandardNodeMaterial, PointLight, RGBAFormat, type Scene, type Texture,
} from 'three/webgpu';
import { linFit } from '../../../shared/stim.js';
import { POT } from './stage.ts';
import { S3, gridOf } from './fire-solver.ts';
import { hash12, noise2 } from './tsl-common.ts';
import { ok } from '../color.ts';

export type Room = Group & { setFire(dye: Texture, flick: number): void };

const lin = (L: number, C: number, h: number) => vec3(...(linFit(L, C, h) as [number, number, number]));
// The Fire toy's wood ramp: end, mid, then start colour.
const RS = lin(0.93, 0.11, 95), RM = lin(0.72, 0.19, 52), RE = lin(0.6, 0.24, 30);
const woodRamp = (t) => mix(mix(RE.mul(smoothstep(0.05, 0.35, t)), RM, smoothstep(0.35, 0.65, t)), RS, smoothstep(0.65, 1, t));
// The lamp's direction, the same as the scene's key light today.
const LDIR = vec3(-0.1196, 0.6781, -0.718);
// The fire's colour at flicker 1, the same as fire.light().
const FIRE = [1, 0.42, 0.12];
// The coal bed's centre, as bedP() today.
const BED = vec3(0, POT.GROUND + 0.04, 0);

// Flagstones from one Voronoi pass.
// Out: x the height (joints at 0), yz the slope on the ground, w the stone's id packed in one float.
const stones = Fn(([P]) => {
  const p = P.mul(1.7);
  const c = floor(p), f = fract(p);
  const id = vec2(c).toVar(), q1 = vec2(1).toVar(), q2 = vec2(1).toVar();
  const d1 = float(8).toVar(), d2 = float(8).toVar();
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const g = vec2(i, j), cg = c.add(g);
    const o = vec2(hash12(cg), hash12(cg.add(17.3))).mul(0.8).add(0.1);
    const q = g.add(o).sub(f), d = dot(q, q);
    If(d.lessThan(d1), () => { d2.assign(d1); q2.assign(q1); d1.assign(d); q1.assign(q); id.assign(cg); })
      .ElseIf(d.lessThan(d2), () => { d2.assign(d); q2.assign(q); });
  }
  const s1 = sqrt(d1), s2 = sqrt(d2), edge = s2.sub(s1);
  // The slope of a distance to a seed points away from that seed.
  const ge = q1.div(max(s1, 1e-5)).sub(q2.div(max(s2, 1e-5)));
  // Rounded stone edges, a gentle dome, and a fine pitted grain.
  const x = clamp(edge.div(0.22), 0, 1), dome = noise2(id.mul(3.1)).mul(0.15).add(0.85), g0 = noise2(p.mul(9)).mul(0.08);
  const h = x.mul(x).mul(float(3).sub(x.mul(2))).mul(dome).add(g0);
  // The grain keeps a forward difference over 0.012 ground units.
  const gg = vec2(noise2(p.add(vec2(0.0204, 0)).mul(9)), noise2(p.add(vec2(0, 0.0204)).mul(9))).mul(0.08).sub(g0);
  const grad = ge.mul(x.mul(float(1).sub(x)).mul(6 / 0.22 * 1.7).mul(dome)).add(gg.div(0.012)).mul(0.25).toVar();
  // Each stone sits at its own slight tilt, so the light picks them out one by one.
  const tilt = vec2(hash12(id.add(3.7)), hash12(id.add(9.1))).sub(0.5).mul(0.9);
  grad.addAssign(tilt.mul(smoothstep(0, 0.6, x)));
  // The id packs as two whole numbers offset by 512, exact in a float.
  return vec4(h.mul(0.25), grad, id.x.add(512).mul(1024).add(id.y.add(512)));
});

export function createRoom(scene: Scene): Room {
  const room = new Group() as Room;
  // The solver's dye starts as one empty texel; setFire points it at the solver.
  const blank = new DataTexture(new Uint16Array(4), 1, 1, RGBAFormat, HalfFloatType);
  blank.minFilter = blank.magFilter = LinearFilter;
  blank.needsUpdate = true;
  const tD = texture(blank);
  const flick = uniform(1);
  const fireC = vec3(...FIRE).mul(flick);
  // The dark round the hearth, with a little firelit haze.
  const haze = fireC.mul(0.012).add(vec3(0.006, 0.005, 0.006));

  // One stone read feeds every slot of the floor's material.
  const P = positionWorld;
  const st = stones(P.xz);
  const sh = st.x;
  const idY = st.w.sub(floor(st.w.div(1024)).mul(1024));
  const sid = vec2(floor(st.w.div(1024)), idY).sub(512);
  // The bump normal carries all the stone texture.
  const n = normalize(vec3(st.y.mul(-0.06), 1, st.z.mul(-0.06)));
  const r = length(P.xz);
  // Each stone has its own tone, warm brown to cool slate; dark grit fills the joints.
  const alb = Fn(() => {
    const hs = hash12(sid);
    const a = mix(vec3(0.078, 0.066, 0.054), vec3(0.058, 0.062, 0.07), hash12(sid.add(5.3))).mul(hs.mul(0.5).add(0.72)).toVar();
    a.assign(mix(vec3(0.022, 0.02, 0.019), a, smoothstep(0.02, 0.12, sh)));
    // Pale ash drifts into the low ground between the stones.
    const ashN = noise2(P.xz.mul(7)).mul(0.6).add(noise2(P.xz.mul(23)).mul(0.4));
    a.assign(mix(a, vec3(0.11, 0.105, 0.1), smoothstep(0.55, 0.75, ashN).mul(float(1).sub(smoothstep(0.03, 0.1, sh))).mul(0.8)));
    // The floor darkens near the pot.
    return a.mul(mix(0.25, 1, smoothstep(0.5, 1.9, r)));
  })();

  const shade = Fn(() => {
    // The fire's root lights the floor; the lamp gives a faint fill.
    const Lv = BED.add(vec3(0, 0.45, 0)).sub(P);
    const d2 = dot(Lv, Lv), Lf = Lv.div(sqrt(d2));
    const nl = max(dot(n, Lf), 0);
    const v = normalize(cameraPosition.sub(P)), hh = normalize(Lf.add(v));
    const fire = fireC.mul(3.2).div(d2.mul(0.7).add(1));
    const g = alb.mul(fire.mul(nl).add(vec3(0.05, 0.048, 0.046).mul(max(dot(n, LDIR), 0))).add(0.012)).toVar();
    // Worn stone tops shine a little in the firelight.
    g.addAssign(fire.mul(pow(max(dot(n, hh), 0), 24)).mul(0.05).mul(smoothstep(0.08, 0.2, sh)));
    // Coals glow only where the solver's heat sits on the ground.
    const Tg = S3(tD, gridOf(P.add(vec3(0, 0.06, 0)))).y;
    g.addAssign(woodRamp(clamp(Tg.mul(0.4), 0, 1)).mul(min(Tg, 3)).mul(0.07).mul(smoothstep(0, 0.1, sh)));
    // Far stones fade into the haze.
    return mix(g, haze, float(1).sub(exp(max(r.sub(2.2), 0).mul(-0.35))));
  })();

  const mat = new MeshStandardNodeMaterial();
  mat.colorNode = alb;
  // The material takes a view-space normal.
  mat.normalNode = normalize(cameraViewMatrix.mul(vec4(n, 0)).xyz);
  // Worn tops are a little smoother than the joints.
  mat.roughnessNode = mix(0.95, 0.6, smoothstep(0.08, 0.2, sh));
  mat.metalnessNode = float(0);
  mat.emissiveNode = shade;
  // No scene light reaches the floor: the emissive is the whole look.
  mat.lightsNode = lights([]);
  // The floor fades into the haze itself, so the scene fog skips it.
  mat.fog = false;
  const ground = new Mesh(new CircleGeometry(30, 96), mat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = POT.GROUND;
  room.add(ground);

  // The back: the haze, a little brighter low down.
  const dir = normalize(positionWorld.sub(cameraPosition));
  scene.backgroundNode = haze.mul(float(1).sub(smoothstep(-0.6, 0.3, dir.y)).mul(0.6).add(0.4));

  // The fire's light lights the pot and the things, low under the belly.
  // The fire sets its colour each frame.
  const fireL = new PointLight(ok(0.75, 0.17, 50), 40, 0, 2);
  fireL.name = 'fireLight';
  fireL.position.set(0, POT.GROUND + 0.55, 0);
  room.add(fireL);
  // The lamp: a soft key from the upper back.
  const lamp = new DirectionalLight(ok(0.9, 0.03, 80), 2.5);
  lamp.position.set(-1.5, 6, -4);
  room.add(lamp);
  room.add(new HemisphereLight(ok(0.35, 0.03, 260), ok(0.2, 0.05, 40), 0.25));
  // Today only the far floor fades into the haze; nothing else takes fog.
  scene.fog = null;

  // Each frame: the solver's dye for the coal glow, and the fire's flicker.
  room.setFire = (dye, k) => {
    tD.value = dye;
    flick.value = k;
  };
  room.setFire(blank, 1);
  return room;
}
