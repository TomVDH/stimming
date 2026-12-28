// Level water on a diorama's block: a harbour, a canal or a basin.
// The waves are the lake's of water.js. The mirror is a second view of puddle.ts, at the water's height.
// WebGL2, three.js 0.170. Front: water-fx.ts.
import { Color, Matrix4, Mesh, Shape, ShaderMaterial, ShapeGeometry, Vector2, Vector3 } from 'three';
import type { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { Signals } from '../signals.js';
import { WATER } from '../water.js';
import { WETGROUND_FX } from '../wetground-fx.js';
import { WET_GROUND } from '../wetground.js';
import { LEVEL as DETAIL } from './level.js';
import { LEVEL, makePuddle } from './puddle.js';
import type { Puddle } from './puddle.js';
import { BLOCKWATER_FX } from './water-fx.js';

/** What the water needs from the host. level is its height, and outline its edge in x and z.
 * colour is the light that comes back out of deep water, as a share of what falls in.
 * again draws a frame once the mirror stands. values holds the knobs of BLOCKWATER_FX. */
export interface WaterPlace { renderer: WebGLRenderer; scene: Scene; camera: PerspectiveCamera; key: DirectionalLight; fill: HemisphereLight; level: number; outline: readonly (readonly [x: number, z: number])[]; colour?: Color; again?: () => void; values?: Record<string, number> }

const FRAGMENT = /* glsl */`
varying vec3 vP;
uniform vec3 uSun, uSunC, uSky, uDeep, uRight, uAhead;
uniform float uTime, uSwell, uChop, uSets, uRings, uRingSize, uFocal, uMirrorFocal, uShow, uSkyGain, uGlitter, uLampGain;
uniform sampler2D uMirrorT;
uniform mat4 uMirrorM;
// The clouds: pale at the horizon, and deeper overhead.
vec3 skyAt(float up) { return uSky * uSkyGain * mix(vec3(1.22, 1.16, 1.08), vec3(0.62, 0.74, 0.92), sqrt(clamp(up, 0.0, 1.0))); }
void main() {
  vec3 way = vP - cameraPosition;
  float far = length(way), sig2, foot;
  vec3 d = way / far;
  foot = wtFoot(far, -d.y, uFocal);
  vec2 slope = wtWaves(vP.xz, uTime, foot, uSwell, uChop, uSets, sig2);
  slope += wtRings(vP.xz, uTime, foot, uRings, uRingSize, sig2);
  vec3 n = wtNormal(slope), r = reflect(d, n);
  r.y = abs(r.y);
  float F = wtFresnel(d, n), sun = fieldSun(vP, vec3(0.0, 1.0, 0.0), uSun, 0.05);
  // Beside a hull or a wall less sky reaches the water.
  float open = smoothstep(-0.6, 3.0, field(vP + vec3(0.0, 1.2, 0.0)));
  vec3 below = uDeep * 0.3183 * (uSunC * max(uSun.y, 0.0) * sun + uSky * mix(0.35, 1.0, open) + uLampGain * lampAt(vP, vec3(0.0, 1.0, 0.0)));
  vec3 seen = skyAt(r.y);
  if (uShow > 0.0) {
    vec4 c = uMirrorM * vec4(vP, 1.0);
    vec2 at = c.xy / c.w, size = vec2(textureSize(uMirrorT, 0));
    // A wave turns the ray, so a high thing moves more than one at the water. A small mip keeps that way without steps.
    float high = textureLod(uMirrorT, clamp(at, 0.002, 0.998), 5.0).a;
    vec2 lean = vec2(dot(slope, uRight.xz), dot(slope, uAhead.xz) * max(-d.y, 0.1));
    at += lean * 2.0 * uMirrorFocal * high / size;
    vec3 scene = wdMirror(uMirrorT, at, vec2(0.0), sqrt(2.0 * sqrt(sig2)), 0.35, uMirrorFocal);
    // Where the mirror holds only sky, the sky's own shades show.
    float bare = smoothstep(0.96, 0.999, textureLod(uMirrorT, clamp(at, 0.002, 0.998), 1.0).a);
    seen = mix(seen, mix(scene, seen, bare), uShow);
  }
  // The sun as a lobe that holds its energy, whatever the waves do. It rolls off, so a bright path keeps the waves' shapes.
  vec3 glint = uGlitter * uSunC * sun * wtGlint(r, uSun, sig2, 0.03) * ${(1 / (2 * Math.PI * 0.03 * 0.03)).toFixed(1)};
  glint /= 1.0 + 0.15 * max(glint.r, max(glint.g, glint.b));
  gl_FragColor = vec4(mix(below, seen + glint, F), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Makes the water. Give it to makeLight() as an effect, and beside() to makeRays() as the puddle. */
export function makeWater({ renderer, scene, camera, key, fill, level, outline, colour = new Color(0.03, 0.062, 0.062), again = () => {}, values = { ...BLOCKWATER_FX.defaults } }: WaterPlace) {
  // The view reads share, keep and sky from the water's own knobs.
  const view = makePuddle({ renderer, scene, camera, fill, street: [level - LEVEL, 0, 0], values: { ...WETGROUND_FX.defaults, mirror: 1 }, picture: values });
  view.uniforms.uWet.value.x = 1;
  const own = {
    uSun: { value: new Vector3() }, uSunC: { value: new Vector3() }, uSky: { value: new Vector3() }, uDeep: { value: new Vector3() }, uRight: { value: new Vector3() }, uAhead: { value: new Vector3() },
    uTime: { value: 0 }, uSwell: { value: 0.006 }, uChop: { value: 0.08 }, uSets: { value: 0.5 }, uRings: { value: 0 }, uRingSize: { value: 0.6 }, uFocal: { value: 1 }, uMirrorFocal: { value: 1 }, uShow: { value: 0 }, uSkyGain: { value: 1 }, uGlitter: { value: 1 }, uLampGain: { value: 1 },
    uMirrorT: view.uniforms.uMirror2, uMirrorM: view.uniforms.uMirrorAt as { value: Matrix4 },
  };
  const waves = { swell: 0.006, chop: 0.08, sets: 0.5, rings: 0 }, frame = new Vector2();
  let mesh: Mesh<ShapeGeometry, ShaderMaterial> | null = null, asked = false, shown = true;
  /** Takes the light, the lens and the knobs. */
  function tell() {
    const to = renderer.getRenderTarget(), high = to ? to.height : renderer.getDrawingBufferSize(frame).y;
    own.uFocal.value = high * camera.projectionMatrix.elements[5] / 2;
    own.uMirrorFocal.value = view.uniforms.uWetMore.value.z;
    camera.matrixWorld.extractBasis(own.uRight.value, own.uAhead.value, own.uAhead.value);
    own.uAhead.value.setY(0).negate().normalize();
    own.uSun.value.copy(key.position).sub(key.target.position).normalize();
    own.uSunC.value.setFromColor(key.color).multiplyScalar(key.intensity);
    own.uSky.value.setFromColor(fill.color).multiplyScalar(fill.intensity);
    own.uDeep.value.setFromColor(colour).multiplyScalar(values.deep);
    own.uSwell.value = waves.swell * values.waves;
    own.uChop.value = waves.chop * values.waves;
    own.uSets.value = waves.sets;
    own.uRings.value = waves.rings;
    own.uRingSize.value = values.ringSize;
    own.uSkyGain.value = values.sky;
    own.uGlitter.value = values.glitter;
    own.uLampGain.value = values.lamps;
  }
  /** Makes the surface. light is the GLSL that has field(), fieldSun() and lampAt(), and uniforms its own. */
  function build(light: string, uniforms: Record<string, { value: unknown }>) {
    const flat = new ShapeGeometry(new Shape(outline.map(([x, z]) => new Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, level, 0);
    mesh = new Mesh(flat, new ShaderMaterial({
      uniforms: { ...uniforms, ...own },
      vertexShader: 'varying vec3 vP;\nvoid main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
      fragmentShader: `${WATER}${WET_GROUND}${light}${FRAGMENT}`,
    }));
    mesh.visible = shown;
    mesh.onBeforeRender = tell;
    scene.add(mesh);
  }
  /** Draws the mirror view, with the light that plain() leaves on. how and still are those of puddle.ts.
   * The picture on the screen never holds the undersides that water shows. So the view is drawn at Medium too, and only Low goes without. */
  function draw(plain: () => () => void, how: 'mirror' | 'screen' | 'none', still: boolean) {
    own.uShow.value = 0;
    if (!mesh || !shown || how === 'none' || DETAIL.now === 'low' || !values.mirror) return;
    // The first frame starts the shaders of the mirror view, beside the page.
    if (!asked) { asked = true; void view.ready(again); }
    mesh.visible = false;
    view.draw(plain, 'mirror', still);
    mesh.visible = true;
    own.uShow.value = view.uniforms.uWet.value.w > 0 ? values.mirror : 0;
  }
  /** The street's puddles with this water beside them: makeRays() then draws both mirrors. */
  const beside = (puddle: Puddle): Puddle => ({ ...puddle, draw(plain, how, still) { puddle.draw(plain, how, still); draw(plain, how, still); } });
  /** Shows the water, or takes it away. */
  function show(on: boolean) { shown = on; if (mesh) mesh.visible = on; }
  /** Takes the signals of system-seastate.ts. */
  function take({ seaTime = 0, lakeSwell = 0, lakeChop = 0, lakeSets = 0, rings = 0 }: Signals) {
    own.uTime.value = seaTime;
    Object.assign(waves, { swell: lakeSwell, chop: lakeChop, sets: lakeSets, rings });
  }
  return { values, build, beside, take, show };
}
export type Water = ReturnType<typeof makeWater>;
