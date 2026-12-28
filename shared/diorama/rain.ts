// The rain on a diorama: precipfield.js drops over the whole block, and a second, denser crowd round the point in view.
// The sky and the lamps light them. No drop falls under a roof. WebGL2, three.js 0.170 to 0.187. Front: rain-fx.ts.
import { AdditiveBlending, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import type { HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { PRECIPFIELD, pfMotion, pfRain } from '../precipfield.js';
import type { Cover } from './cover.js';
import { BLOCKRAIN_FX } from './rain-fx.js';

/** What the rain needs from the host. look is the point in view. lo and size are the room of the drops in metres.
 * roofs is roofGlsl() of skin.ts, and top the height over which nothing keeps the rain off. With a cover from cover.ts, that takes the place of both.
 * far and near are the most drops: over the block, and round the point in view. values holds the knobs of BLOCKRAIN_FX. */
export interface RainPlace { renderer: WebGLRenderer; scene: Scene; camera: PerspectiveCamera; fill: HemisphereLight; look: Vector3; lo: Vector3; size: Vector3; roofs: string; top: number; cover?: Cover; far?: number; near?: number; values?: Record<string, number> }
// The room of the near drops, in metres.
const ROOM = 26;
const v3 = (v: Vector3) => `vec3(${v.toArray().map(x => x.toFixed(2)).join(', ')})`;
/** Makes the rain. Nothing falls before build(). */
export function makeRain({ renderer, scene, camera, fill, look, lo, size, roofs, top, cover, far: FAR = 26000, near: NEAR = 9000, values = { ...BLOCKRAIN_FX.defaults } }: RainPlace) {
  const own = { uLoN: { value: new Vector3() }, uVel: { value: new Vector3() }, uDrift: { value: new Vector2() }, uFall: { value: 0 }, uKind: { value: new Vector4() }, uSky: { value: new Vector3() }, uGain: { value: new Vector2() }, uFrame: { value: new Vector2() }, uLampGain: { value: 0 } };
  let drops: Mesh<InstancedBufferGeometry, ShaderMaterial> | null = null;
  /** Makes the drops. light is the GLSL that has field() and lampAt(), and uniforms its own. */
  function build(light: string, uniforms: Record<string, { value: unknown }>) {
    const quad = new PlaneGeometry(1, 1), geo = new InstancedBufferGeometry();
    geo.index = quad.index;
    geo.setAttribute('position', quad.attributes.position);
    geo.instanceCount = 0;
    drops = new Mesh(geo, new ShaderMaterial({
      uniforms: { ...uniforms, ...own, ...cover?.uniforms }, transparent: true, blending: AdditiveBlending, depthWrite: false,
      vertexShader: /* glsl */`
${PRECIPFIELD}
${light}
${cover?.glsl ?? roofs}
uniform vec3 uLoN, uVel, uSky;
uniform vec2 uDrift, uGain, uFrame;
uniform float uFall, uLampGain;
// Fall speed, drop radius, its spread, exposure.
uniform vec4 uKind;
varying vec2 vQ;
varying vec3 vCol;
varying float vLen, vW;
void main() {
  gl_Position = pfOff;
  float id = float(gl_InstanceID);
  // Every fourth drop belongs to the near crowd.
  bool near = gl_InstanceID % 4 == 3;
  vec3 r = pfHash3(id * 1.37 + 0.5), size = near ? vec3(${ROOM.toFixed(1)}) : ${v3(size)};
  // The speed must not follow the height at the start, or the drops gather in layers.
  float spd = 0.85 + 0.3 * pfH1(id * 0.731 + 5.3);
  vec3 p = pfPlace(r, near ? uLoN : ${v3(lo)}, size, uDrift * spd, uFall * spd, vec3(0.0)), vel = vec3(uVel.x, -uKind.x, uVel.z) * spd;
  // A roof over the drop keeps it out.
  ${cover ? 'if (covered(p)) return;' : `if (roofed(p)) return;
  float t = 0.0;
  for (int i = 0; i < 9 && p.y + t < ${top.toFixed(1)}; i++) {
    float h = field(p + vec3(0.0, t, 0.0));
    if (h < 0.05) return;
    t += max(h, 0.4);
  }`}
  mat4 pv = projectionMatrix * viewMatrix;
  vec4 c1 = pv * vec4(p, 1.0), c0 = pv * vec4(p - vel * uKind.w, 1.0);
  if (c1.w < 0.6 || c0.w < 0.6) return;
  vec3 rad = uSky + uLampGain * lampAt(p, vec3(0.0));
  float px = uFrame.y * projectionMatrix[1][1] / (2.0 * c1.w), rad0 = (uKind.y + uKind.z * r.x) * px;
  PfStreak s = pfStreak(pfPx(c0, uFrame), pfPx(c1, uFrame), pfWidth(rad0, 0.0, 26.0), pfPlaneCorner(position.xy), uFrame, c1.z / c1.w);
  vQ = s.q; vLen = s.len; vW = s.w;
  float edge = near ? smoothstep(${(ROOM / 2).toFixed(1)}, ${(ROOM / 2 - 5).toFixed(1)}, length((p - uLoN - ${(ROOM / 2).toFixed(1)}).xz)) : 1.0;
  // A streak is never thinner than a pixel, so a far one gets less light in its place.
  vCol = rad * edge * (near ? uGain.y : uGain.x) * clamp(rad0 * 10.0, 0.5, 1.0);
  gl_Position = s.pos;
}`,
      fragmentShader: /* glsl */`
${PRECIPFIELD}
varying vec2 vQ;
varying vec3 vCol;
varying float vLen, vW;
void main() {
  float a = pfCover(vQ, vLen, vW);
  if (a <= 0.0) discard;
  gl_FragColor = vec4(vCol * a, 1.0);
}`,
    }));
    drops.frustumCulled = drops.visible = false;
    drops.renderOrder = 5;
    scene.add(drops);
  }
  const move = pfMotion();
  /** Moves the rain on by dt seconds. rain is how hard it falls, 0 to 1, and wind its way in m/s. */
  function step(dt: number, rain: number, wind: { x: number; z: number }) {
    if (!drops) return;
    drops.visible = rain > 0.01;
    if (!drops.visible) return;
    const kind = pfRain(rain), s = move(dt, wind, kind);
    own.uVel.value.set(s.vx, 0, s.vz);
    own.uDrift.value.set(s.x, s.z);
    own.uFall.value = s.fall;
    own.uKind.value.set(kind.fall, kind.radius, kind.radiusVar, kind.expo);
    const e = renderer.toneMappingExposure, k = fill.intensity * e / (1 + 2.4 * fill.color.g * fill.intensity * e);
    own.uSky.value.set(fill.color.r, fill.color.g, fill.color.b).multiplyScalar(k);
    drops.geometry.instanceCount = Math.min(FAR + NEAR, Math.round((FAR + NEAR) * values.amount * Math.min(1, kind.count / 2.6)));
    own.uLampGain.value = values.lamps;
    // A close view thins the far crowd, and a far view has no use for the near one.
    const d = camera.position.distanceTo(look);
    own.uGain.value.set(values.wide, values.near * Math.min(1, Math.max(0, (110 - d) / 60)));
    own.uLoN.value.copy(look).lerp(camera.position, Math.max(0, 1 - 11 / Math.max(d, 1))).subScalar(ROOM / 2);
    renderer.getDrawingBufferSize(own.uFrame.value);
  }
  /** Hides the drops from a view that must not have them, and shows them again. */
  const hide = (on: boolean) => { if (drops) drops.layers.mask = on ? 0 : 1; };
  return { values, build, step, hide };
}
export type Rain = ReturnType<typeof makeRain>;
