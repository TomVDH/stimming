// The wake of a boat on level water: white water behind it, the V of waves, and the smooth lane that stays.
// The trail lies as a ribbon in a small map from above, and water.ts reads that map. Knobs: water-fx.ts.
// The waves are Lord Kelvin's: a ship's own waves keep its speed, so they stand 19.5 degrees to each side.
// WebGL2, three.js 0.170 to 0.187.
import { BufferGeometry, Camera, Color, DynamicDrawUsage, Float32BufferAttribute, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, ShaderMaterial, Vector2, Vector4, WebGLRenderTarget } from 'three';
import type { WebGLRenderer } from 'three';

/** Where the boat's middle was: age seconds ago, with the unit vector of its way over the water, and its speed in m/s.
 * push is how hard its propellers work besides that, 0 to 1, as at a start or a stop. */
export interface Trace { x: number; z: number; u: number; v: number; speed: number; age: number; push?: number }
/** The boat: its length, its width, and how far each hull lies from its middle line. 0 is a boat with one hull. */
export interface Boat { long: number; wide: number; hull: number }

// The points across the ribbon, and the most points along it.
const ACROSS = 13, MOST = 72;
const G = 9.81;
const VERTEX = /* glsl */`
attribute vec2 aAt, aWay;
attribute vec4 aRun;
attribute vec3 aSide;
uniform vec2 uLo, uSize;
varying vec2 vWay;
varying vec4 vRun;
varying vec3 vSide;
void main() {
  vWay = aWay; vRun = aRun; vSide = aSide;
  gl_Position = vec4((aAt - uLo) / uSize * 2.0 - 1.0, 0.0, 1.0);
}`;
// vRun: metres behind the middle, age, speed, and the turns of the waves since the bow, in radians.
// vSide: metres to the right of the way, the push, and how much of the wake is left near the trail's end.
const FRAGMENT = /* glsl */`
uniform vec3 uBoat;
uniform float uCell, uLife;
varying vec2 vWay;
varying vec4 vRun;
varying vec3 vSide;
void main() {
  float behind = vRun.x, age = vRun.y, speed = max(vRun.z, 0.02), side = abs(vSide.x), bow = behind + 0.5 * uBoat.x, stern = behind - 0.5 * uBoat.x;
  float k0 = ${G.toFixed(2)} / (speed * speed), size = uBoat.x / 34.0;
  vec2 back = -normalize(vWay), out2 = vec2(-back.y, back.x) * -sign(vSide.x), slope = vec2(0.0);
  // The waves. Each point sees two of them: one that follows the boat, and one that runs out from it.
  float r = side / max(bow, 0.01);
  if (bow > 0.0 && r < 0.3536) {
    float q = sqrt(max(1.0 - 8.0 * r * r, 0.0)), high = 0.34 * speed * speed / 25.0 * exp(-age / 24.0) * sqrt(uBoat.x / (uBoat.x + bow)) * smoothstep(0.0, 0.35 * uBoat.x, bow);
    // They are highest at the edge of the V.
    float edge = exp(-pow((r - 0.31) / 0.06, 2.0));
    for (int i = 0; i < 2; i++) {
      float t = (1.0 + (i == 0 ? -q : q)) / (4.0 * max(r, 0.002)), sec2 = 1.0 + t * t, c = inversesqrt(sec2), s = t * c, k = k0 * sec2;
      float seen = 1.0 - smoothstep(0.7, 1.6, k * uCell * 2.0);
      slope += high * k * seen * (i == 0 ? 0.35 + 0.65 * edge : 0.25 + 0.95 * edge) * cos((vRun.w * c + k0 * side * s) * sec2) * (back * c + out2 * s);
    }
    slope *= 1.0 - smoothstep(0.33, 0.3536, r);
  }
  // White water: a band behind each hull. The bands spread, and close to one.
  float work = clamp(speed / (4.5 * sqrt(size)), 0.0, 1.2) + 0.6 * vSide.y, spread = (1.1 + 0.55 * sqrt(age)) * size + 0.02 * age, line = uBoat.z * exp(-age / 14.0);
  float band = exp(-pow((side - line) / spread, 2.0)), foam = 1.55 * band * work * exp(-age / uLife) * smoothstep(-2.5 * size, 1.0 * size, stern);
  // Along the hull the bow wave breaks, and it falls away from the side.
  float wash = exp(-pow((side - 0.5 * uBoat.y - 0.3 * size - 0.09 * max(bow, 0.0)) / ((0.35 + 0.05 * bow / size) * size + 0.01), 2.0));
  foam += 0.75 * wash * work * work * smoothstep(0.0, 2.0 * size, bow) * exp(-bow / (0.75 * uBoat.x));
  // The lane behind the boat stays smooth for a while.
  float calm = exp(-pow(side / (0.62 * uBoat.y + 0.07 * age), 4.0)) * exp(-age / (1.8 * uLife)) * smoothstep(-2.0 * size, 3.0 * size, stern) * clamp(work, 0.0, 1.0);
  gl_FragColor = vec4(slope, min(foam, 1.6), calm) * vSide.z;
}`;

/** Makes the map for one boat on the water between the corners lo and hi, in x and z. cell is the size of a texel in metres. */
export function makeWake(renderer: WebGLRenderer, { lo, hi, cell, boat }: { lo: readonly [number, number]; hi: readonly [number, number]; cell: number; boat: Boat }) {
  const size = new Vector2(hi[0] - lo[0], hi[1] - lo[1]), wide = Math.ceil(size.x / cell), high = Math.ceil(size.y / cell);
  const target = new WebGLRenderTarget(wide, high, { type: HalfFloatType, depthBuffer: false, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true });
  const life = { value: 20 };
  const g = new BufferGeometry(), n = MOST * ACROSS, make = (w: number) => { const a = new Float32BufferAttribute(new Float32Array(n * w), w); a.setUsage(DynamicDrawUsage); return a; };
  const at = make(2), way = make(2), run = make(4), side = make(3), index: number[] = [];
  for (let i = 0; i + 1 < MOST; i++) for (let k = 0; k + 1 < ACROSS; k++) { const a = i * ACROSS + k; index.push(a, a + 1, a + ACROSS, a + 1, a + ACROSS + 1, a + ACROSS); }
  g.setIndex(index);
  for (const [name, a] of [['aAt', at], ['aWay', way], ['aRun', run], ['aSide', side], ['position', make(3)]] as const) g.setAttribute(name, a);
  const mesh = new Mesh(g, new ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, depthTest: false, depthWrite: false, blending: NoBlending, side: 2,
    uniforms: { uLo: { value: new Vector2(...lo) }, uSize: { value: size }, uBoat: { value: [boat.long, boat.wide, boat.hull] }, uCell: { value: cell }, uLife: life },
  }));
  mesh.frustumCulled = false;
  const eye = new Camera(), was = new Color();
  /** Where the map lies: its low corner, then one over its size. */
  const place = new Vector4(lo[0], lo[1], 1 / size.x, 1 / size.y);
  let on = false;
  /** Draws the wake of a trail, the newest place first. An empty trail, or one that has died out, takes the wake away. True while there is one. */
  function draw(trail: readonly Trace[], seconds: number): boolean {
    life.value = seconds;
    on = trail.some(p => (p.speed > 0.15 || (p.push ?? 0) > 0.1) && p.age < 4 * seconds);
    if (!on) return false;
    const first = trail[0], ahead = [0.5 * boat.long + 0.12 * boat.long, 0.5 * boat.long, 0.25 * boat.long].map((d): Trace & { s: number } => ({ ...first, x: first.x + first.u * d, z: first.z + first.v * d, age: 0, s: -d }));
    let s = 0, turns = 0;
    const list = [...ahead, ...trail.slice(0, MOST - ahead.length).map((p, i) => { if (i) s += Math.hypot(p.x - trail[i - 1].x, p.z - trail[i - 1].z); return { ...p, s }; })];
    const oldest = list[list.length - 1].age || 1;
    list.forEach((p, i) => {
      const left = Math.min(1, 4 * (1 - p.age / oldest));
      // The turns count from the bow, with the speed that the boat had at each place.
      const from = Math.max(p.s, -0.5 * boat.long), last = i ? Math.max(list[i - 1].s, -0.5 * boat.long) : from;
      turns += (from - last) * G / Math.max(p.speed, 0.3) ** 2;
      const half = 0.62 * boat.wide + 0.4 * Math.max(0, p.s + 0.5 * boat.long) + 0.06 * boat.long;
      for (let k = 0; k < ACROSS; k++) {
        const j = i * ACROSS + k, t = 2 * k / (ACROSS - 1) - 1, y = half * t;
        at.setXY(j, p.x - p.v * y, p.z + p.u * y);
        way.setXY(j, p.u, p.v);
        run.setXYZW(j, p.s, p.age, p.speed, turns);
        side.setXYZ(j, y, p.push ?? 0, left);
      }
    });
    g.setDrawRange(0, (list.length - 1) * (ACROSS - 1) * 6);
    for (const a of [at, way, run, side]) a.needsUpdate = true;
    const to = renderer.getRenderTarget(), clear = renderer.autoClear, alpha = renderer.getClearAlpha();
    renderer.getClearColor(was);
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = true;
    renderer.setRenderTarget(target);
    renderer.render(mesh, eye);
    renderer.setRenderTarget(to);
    renderer.setClearColor(was, alpha);
    renderer.autoClear = clear;
    return true;
  }
  return { texture: target.texture, place, draw, get on() { return on; } };
}
export type Wake = ReturnType<typeof makeWake>;
