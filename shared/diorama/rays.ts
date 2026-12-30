// All that traces rays or mirrors a diorama, in small pictures that are drawn before the frame:
// the wet street's mirror, the edges of the shadows on the block, and what the vehicles mirror.
import { Vector3 } from 'three';
import type { DirectionalLight, Mesh, PerspectiveCamera, Scene, Vector4, WebGLRenderer } from 'three';
import { TRACE } from '../vehicles/trace.js';
import { makeRayPass } from '../vehicles/mirror.js';
import type { RayPass } from '../vehicles/mirror.js';
import type { MirrorArea } from '../vehicles/trace.js';
import type { Vehicles } from '../vehicles/index.js';
import { FOLK_GLSL } from './folk.js';
import type { Folk } from './folk.js';
import { f, FINE, NEAR_GLSL } from './lit.js';
import { LEVEL } from './level.js';
import type { Lit } from './lit.js';
import { TONES } from './parts.js';
import type { Parts } from './parts.js';
import type { Probes } from './probes.js';
import type { Puddle } from './puddle.js';
import type { Rain } from './rain.js';
import { makeScreen } from './screen.js';
import type { Shade } from './shade.js';
import { LAMPFINE, makeLampShade } from './lampshade.js';
import type { LampShade } from './lampshade.js';
import type { Soft } from './soft.js';

/** How far the shadow map looks round a point for an edge, in its texels of 6 cm. */
export const EDGE = 3;
// A sun or a moon weaker than this throws no shadow that rays would make better.
const WEAK = 0.9;
/** GLSL: the light from all that lies in direction d, blurred. It follows the soft light's GLSL. */
export const DIM_GLSL = `${NEAR_GLSL}vec3 mirSoft(vec3 p, vec3 d) { return softAt(p + d * 1.5, d) * ${f(0.36 / Math.PI)}; }`;
// What a vehicle mirrors: plain tones, with the soft light and the sun.
const TONE = /* glsl */`
uniform vec3 uKey, uKeyC;
vec3 mirLight(vec3 p, vec3 n, vec3 tone) {
  float face = dot(n, uKey);
  vec3 e = softAt(p, n) + lampAt(p, n);
  if (face > 0.0) e += uKeyC * face * fieldSun(p, n, uKey, 0.05);
  return tone * e * ${f(1 / Math.PI)};
}
${DIM_GLSL}
`;
/** What the rays need from the host. look is the point in view, and mid the middle of the block. area is where the vehicles drive.
 * screen holds the knobs of BLOCKSCREEN_FX, and lampshade those of LAMPSHADE_FX: without it the street lamps throw no shadows of people and vehicles. No part and no vehicle stands over the height top. flare makes the lamps' faces some times as bright, for the puddles. */
export interface RayPlace {
  renderer: WebGLRenderer; scene: Scene; camera: PerspectiveCamera; key: DirectionalLight; look: Vector3;
  lit: Lit; soft: Soft; gi: Probes; folk: Folk; shade: Shade; puddle: Puddle; rain: Rain;
  parts: Parts; uReach: { value: Vector4 }; vehicles: Vehicles; area: MirrorArea; mid: Vector3; top: number; flare: (times: number) => void; screen?: Record<string, number>; lampshade?: Record<string, number>;
}
/** Makes the rays. Await build() once the block and the vehicles stand, then add() with the meshes, and draw() before each frame. */
export function makeRays({ renderer, scene, camera, key, look, lit, soft, gi, folk, shade, puddle, rain, parts, uReach, vehicles, area, mid, top, flare, screen: knobs, lampshade }: RayPlace) {
  const { uniforms, sunlight, tellPixel } = lit, V = vehicles;
  /** The contact shade and the reflections from the picture itself, for the levels of level.ts. */
  const screen = makeScreen({ renderer, camera, wet: () => [puddle.uniforms.uWet.value.x, puddle.values.still], values: knobs });
  /** The street lamps' shadows of people and vehicles, for a place that gives their knobs. */
  const lamps: LampShade | null = lampshade ? makeLampShade({ soft, folk, boxes: V.boxes!, values: lampshade }) : null;
  let cars: RayPass;
  /** Gives the rays the block and the vehicles. sun is the GLSL of the field. The uniforms are for the materials that mirror sharply. */
  async function build(sun: string) {
    // Flat paint casts nothing, and flowers and sprays of leaves are too small for a ray. The reflections show the big parts.
    const names = Object.keys(TONES), thin = parts.solid.solid!, tone = thin.geometry.attributes.aTone, no = ['cream', 'ochre', 'lilac', 'paint', 'road', 'bed', 'cycle', 'spray'].map(k => names.indexOf(k));
    V.boxes!.fixed([{ geometry: thin.geometry, keep: i => !no.includes(tone.getX(i)) }], parts.solid.big ? [parts.solid.big] : []);
    await V.boxes!.bakeSoft();
    if (lamps?.build()) screen.lamps(`${TRACE}${FOLK_GLSL}${sun}${soft.lampGlsl}${lamps.glsl}`, { ...V.boxes!.uniforms, ...folk.uniforms, ...lamps.uniforms, uReach, uField: uniforms.uField, uSoft: uniforms.uSoft, uLampK: uniforms.uLampK });
    cars = makeRayPass(renderer, { area, glsl: `${sun}${soft.glsl}${TONE}`, uniforms: { ...uniforms, ...V.boxes!.uniforms, ...sunlight, uReach }, values: V.values });
    return cars.uniforms;
  }
  /** Adds the meshes that mirror sharply, the block that takes the traced shadows, and all the vehicles. */
  function add(sharp: Mesh[], block: Mesh[], moved: Mesh[] = []) {
    screen.add(block, 1);
    screen.add(moved, 2);
    for (const m of sharp) cars.add(m);
    shade.block(block, { ...V.boxes!.uniforms, ...folk.uniforms, ...sunlight, uReach, uPix: uniforms.uPix, uSunWide: uniforms.uSunWide }, EDGE, top, NEAR_GLSL);
  }
  const ready = () => Promise.all([cars?.ready(scene, camera), cars && shade.ready(scene), screen.ready(scene)]);

  /** Tells the rays where the sun stands, or stops them while it moves. */
  function sun(on: boolean) {
    known = on;
    if (!on) return;
    sides();
    V.boxes!.sun(side, rise);
    V.boxes!.update();
    folk.sun(side, rise, mid);
    table.copy(to);
    begun = null;
  }
  // The way to the sun and the two sides of its plane, now and when the tables were made.
  const to = new Vector3(), side = new Vector3(), rise = new Vector3(), table = new Vector3();
  let begun: Vector3 | null = null;
  // True while the tables fit the sun.
  let known = false;
  function sides() {
    to.copy(key.position).sub(key.target.position).normalize();
    side.set(0, 1, 0).cross(to).normalize();
    rise.crossVectors(to, side);
  }
  /** Keeps the rays with a sun that moves slowly: a little work each frame. */
  function follow() {
    if (key.intensity <= WEAK) return;
    known = true;
    if (!begun) { sides(); begun = to.clone(); }
    if (!V.boxes!.follow(side, rise, 3)) return;
    folk.sun(side, rise, mid);
    table.copy(begun);
    begun = null;
  }

  /** Turns the dear light off for the mirror view, and gives back how to turn it on. */
  function plain() {
    const { lamps } = V.values, { uFull, uGi } = uniforms, was = uFull.value, gave = uGi.value;
    // A near lamp is far brighter than the screen shows. From afar its mirror image is a speck, so it gets no more.
    const k = 1 - Math.min(1, Math.max(0, (camera.position.distanceTo(look) - 40) / 110));
    screen.off();
    if (gi.softReady()) uFull.value = uGi.value = 0;
    rain.hide(true);
    flare(1 + 8 * k);
    V.values.lamps = lamps * (1 + 6 * k);
    V.tune();
    return () => { V.values.lamps = lamps; V.tune(); flare(1); rain.hide(false); uFull.value = was; uGi.value = gave; };
  }
  /** Draws the small pictures. With no level and GI and ray tracing off it draws none, and the materials read none. still is true for a view that stands by itself. */
  function draw(still = false) {
    const on = !!uniforms.uFull.value && !!cars, pix = tellPixel();
    const level = LEVEL.now, seen = !on && LEVEL.has('ssr');
    puddle.draw(plain, on ? 'mirror' : seen ? 'screen' : 'none', still);
    // Nothing on the block stands nearer to a high eye than this.
    const eye = Math.max(0, camera.position.y - top) * pix, near = eye < FINE;
    const cast = (level === 'high' || level === 'medium' || (level === 'low' && on)) && eye < LAMPFINE && !!lamps?.step(uniforms.uLampK.value > 0);
    screen.draw(scene, level === 'low' ? { shade: LEVEL.has('ao'), mirror: seen, lamps: cast, steps: 14, share: 0.35 } : { shade: LEVEL.has('ao'), mirror: seen, lamps: cast });
    if (!on) return;
    // The tables serve while the sun stands within 1.5 degrees of where they were made.
    shade.draw(scene, near && known && uniforms.uLow.value < 1 && key.intensity > WEAK && table.dot(sunlight.uKey.value) > 0.9996);
    cars.draw(scene, camera, near);
  }
  return { build, add, ready, sun, follow, draw, screen, lamps };
}
export type Rays = ReturnType<typeof makeRays>;
