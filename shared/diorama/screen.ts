// Contact shade and reflections from the picture itself, for a diorama's block and its vehicles.
// The shade is horizon-based (HBAO; Bavoil, Sainz and Dimitrov, 2008). The reflections march the depth of the picture (SSR).
// First the block and the vehicles draw their normals and their depth in a small picture. Then flat passes work from that.
// The street lamps' shadows of people and vehicles come from the same picture (lampshade.ts).
// A reflection takes its colour from the last frame, so it lags one frame behind. WebGL2, three.js 0.170. Front: screen-fx.ts.
import { Camera, DataTexture, FloatType, FramebufferTexture, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshNormalMaterial, NearestFilter, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget } from 'three';
import type { IUniform, Material, PerspectiveCamera, Texture, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';
import { makeLowPass } from '../vehicles/pass.js';
import { BLOCKSCREEN_FX } from './screen-fx.js';

// A small picture's texel: the normal in two numbers, the depth in metres, and 1 for the block or 2 for a vehicle.
const PACK = /* glsl */`
vec2 packN(vec3 n) { n /= abs(n.x) + abs(n.y) + abs(n.z); return n.z >= 0.0 ? n.xy : (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0); }
`;
const EYE = /* glsl */`
varying vec2 vAt;
uniform highp sampler2D uSeen;
uniform vec3 uX, uY, uZ;
uniform vec2 uLens;
vec3 openN(vec2 e) { vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y)); float t = max(-n.z, 0.0); n.xy -= vec2(n.x >= 0.0 ? t : -t, n.y >= 0.0 ? t : -t); return normalize(n); }
// The point at a place of the picture, from the eye.
vec3 from(vec2 at, float z) { return (uZ + uX * at.x / uLens.x + uY * at.y / uLens.y) * z; }
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;
/** The lamps' shadows. glsl gives lampOpen(p, n, own): own is true on a vehicle. */
const LAMPS = (glsl: string) => /* glsl */`#include <common>
${EYE}${glsl}
void main() {
  gl_FragColor = vec4(1.0);
  ivec2 size = textureSize(uSeen, 0);
  vec4 a = texelFetch(uSeen, ivec2(gl_FragCoord.xy), 0);
  // A texel's size in metres: a far one shows no shadow of a person.
  float near = 1.0 - smoothstep(0.2, 0.28, a.b * 2.0 / (uLens.y * float(size.y)));
  if (a.a < 0.5 || near <= 0.0) return;
  vec3 n = openN(a.rg);
  gl_FragColor.r = mix(1.0, lampOpen(cameraPosition + from(vAt, a.b) + n * 0.03, n, a.a > 1.5, grain(gl_FragCoord.xy)), near);
}`;
const FLAT = 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const WAYS = 4, LOOKS = 4;
const SHADE = /* glsl */`${EYE}
uniform float uReach1;
void main() {
  ivec2 me = ivec2(gl_FragCoord.xy), size = textureSize(uSeen, 0);
  vec4 a = texelFetch(uSeen, me, 0);
  gl_FragColor = vec4(1.0, a.b, 0.0, 1.0);
  if (a.a < 0.5) return;
  vec3 n = openN(a.rg), p = from(vAt, a.b) + n * (0.004 + 0.0006 * a.b);
  // The reach in texels. A far point looks at its near neighbours only.
  float wide = min(uReach1 * uLens.y * float(size.y) * 0.5 / a.b, 40.0);
  if (wide < 1.5) return;
  float turn = grain(gl_FragCoord.xy) * ${(Math.PI / 2).toFixed(5)}, first = grain(gl_FragCoord.yx + 17.0), sum = 0.0;
  for (int i = 0; i < ${WAYS}; i++) {
    float w = turn + float(i) * ${(2 * Math.PI / WAYS).toFixed(5)}, top = 0.12;
    vec2 way = vec2(cos(w), sin(w));
    for (int k = 0; k < ${LOOKS}; k++) {
      ivec2 q = me + ivec2(round(way * max(1.0, wide * (float(k) + first + 0.2) / ${LOOKS.toFixed(1)})));
      if (any(lessThan(q, ivec2(0))) || any(greaterThanEqual(q, size))) break;
      vec4 b = texelFetch(uSeen, q, 0);
      if (b.a < 0.5) continue;
      vec3 v = from((vec2(q) + 0.5) / vec2(size) * 2.0 - 1.0, b.b) - p;
      float d = length(v), rise = dot(v, n) / max(d, 1e-4), near = max(0.0, 1.0 - d * d / (uReach1 * uReach1));
      if (rise > top) { sum += (rise - top) * near; top = rise; }
    }
  }
  // A small reach fades out, so the shade goes softly with the distance.
  gl_FragColor.r = 1.0 - min(1.0, sum / ${WAYS.toFixed(1)} * 1.6) * smoothstep(1.5, 4.0, wide);
}`;
// The grain repeats over four texels, so a square of four by four takes it away.
const SOFTEN = /* glsl */`
uniform highp sampler2D uRaw;
uniform sampler2D uLampRaw;
void main() {
  ivec2 me = ivec2(gl_FragCoord.xy), top = textureSize(uRaw, 0) - 1;
  vec2 a = texelFetch(uRaw, me, 0).rg;
  float sum = 0.0, lamps = 0.0, all = 0.0;
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) {
    ivec2 q = clamp(me + ivec2(x, y), ivec2(0), top);
    vec2 b = texelFetch(uRaw, q, 0).rg;
    float w = max(0.0, 1.0 - abs(b.g - a.g) / (0.15 + 0.02 * a.g)) + 1e-4;
    sum += w * b.r;
    lamps += w * texelFetch(uLampRaw, q, 0).r;
    all += w;
  }
  gl_FragColor = vec4(sum / all, a.g, lamps / all, 1.0);
}`;
const MIRROR = /* glsl */`${EYE}
uniform sampler2D uLast;
uniform mat4 uThen;
uniform float uSteps, uFar, uWetNow, uStill, uHas;
void main() {
  gl_FragColor = vec4(0.0);
  vec4 a = texelFetch(uSeen, ivec2(gl_FragCoord.xy), 0);
  if (a.a < 0.5 || uHas < 0.5) return;
  vec3 n = openN(a.rg);
  // Dry ground and walls mirror nothing.
  if (a.a < 1.5 && (uWetNow < 0.02 || n.y < 0.9)) return;
  vec3 p = from(vAt, a.b), d = reflect(normalize(p), n);
  p += n * (0.02 + 0.002 * a.b);
  // The ray ends in front of the eye.
  float fall = dot(d, uZ), along = fall < 0.0 ? min(uFar, (a.b - 0.3) / -fall * 0.95) : uFar;
  vec3 q = p + d * along;
  float z0 = dot(p, uZ), z1 = max(dot(q, uZ), 0.05);
  vec2 s0 = vec2(dot(p, uX), dot(p, uY)) * uLens / z0, s1 = vec2(dot(q, uX), dot(q, uY)) * uLens / z1, way = s1 - s0;
  // Only the part of the way that lies in the picture gets steps.
  vec2 room = (sign(way) - s0) / (abs(way) + 1e-6) * sign(way + 1e-9);
  float end = clamp(min(room.x, room.y), 0.0, 1.0), was = 0.0, at = 0.0, zWas = z0;
  if (end <= 0.0) return;
  bool found = false;
  float first = grain(gl_FragCoord.xy);
  for (float i = 0.0; i < uSteps; i++) {
    float k = (i + 0.3 + 0.7 * first) / uSteps;
    at = end * k * mix(k, 1.0, 0.35);
    float z = 1.0 / mix(1.0 / z0, 1.0 / z1, at), there = textureLod(uSeen, (s0 + way * at) * 0.5 + 0.5, 0.0).b, over = z - there;
    if (there > 0.0 && over > 0.0 && over < 0.45 + 1.5 * abs(z - zWas)) { found = true; break; }
    was = at;
    zWas = z;
  }
  if (!found) return;
  for (int i = 0; i < 5; i++) {
    float mid = 0.5 * (was + at), z = 1.0 / mix(1.0 / z0, 1.0 / z1, mid), there = textureLod(uSeen, (s0 + way * mid) * 0.5 + 0.5, 0.0).b;
    if (there > 0.0 && z > there) at = mid; else was = mid;
  }
  vec2 s = s0 + way * at;
  vec4 hit = texelFetch(uSeen, ivec2((s * 0.5 + 0.5) * vec2(textureSize(uSeen, 0))), 0);
  float z = 1.0 / mix(1.0 / z0, 1.0 / z1, at);
  // The back of a thing gives no light.
  if (hit.a < 0.5 || abs(z - hit.b) > 0.5 + 0.02 * z || dot(openN(hit.rg), d) > 0.15) return;
  vec3 h = from(s, hit.b);
  // The last frame's own place for that point.
  vec4 c = uThen * vec4(h + cameraPosition, 1.0);
  vec2 uv = c.xy / c.w * 0.5 + 0.5, side = smoothstep(vec2(0.0), vec2(0.08), uv) * smoothstep(vec2(0.0), vec2(0.08), 1.0 - uv);
  float went = length(h - p), wide = (a.a > 1.5 ? 0.006 : uStill * uStill + 0.03) * went / (went + a.b) * float(textureSize(uLast, 0).y) * uLens.y;
  gl_FragColor = vec4(textureLod(uLast, uv, clamp(log2(max(wide, 1.0)), 0.0, 6.0)).rgb, side.x * side.y * (1.0 - smoothstep(0.7, 1.0, went / uFar)));
}`;
// The rays of one square of four by four stand in for each other. A ray that found nothing takes the light of its neighbours, by their share.
const JOIN = /* glsl */`
uniform highp sampler2D uSeen;
uniform sampler2D uRays;
void main() {
  ivec2 size = textureSize(uSeen, 0), me = ivec2(gl_FragCoord.xy) - ivec2(0, size.y);
  vec4 a = texelFetch(uSeen, me, 0), sum = vec4(0.0);
  float all = 0.0;
  if (a.a > 0.5) for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) {
    ivec2 q = clamp(me + ivec2(x, y), ivec2(0), size - 1);
    vec4 b = texelFetch(uSeen, q, 0), c = texelFetch(uRays, q, 0);
    float w = abs(b.a - a.a) < 0.5 ? max(0.0, 1.0 - abs(b.b - a.b) / (0.15 + 0.03 * a.b)) * max(0.0, 1.0 - 4.0 * dot(b.rg - a.rg, b.rg - a.rg)) : 0.0;
    sum += w * vec4(c.rgb * c.a, c.a);
    all += w;
  }
  gl_FragColor = sum.a > 0.0 ? vec4(sum.rgb / sum.a, sum.a / all) : vec4(0.0);
}`;
// The canvas holds what the screen shows. This turns it back into light, near enough for a reflection.
const KEEP = /* glsl */`
uniform sampler2D uShown;
uniform float uExpose;
varying vec2 vAt;
void main() {
  vec3 c = textureLod(uShown, vAt * 0.5 + 0.5, 0.0).rgb;
  c = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
  gl_FragColor = vec4(c / (1.0 - 0.88 * max(c.r, max(c.g, c.b))) / uExpose, 1.0);
}`;

/** GLSL that a lit material reads the pass with. z is the point's depth. uScreenAt.x is 0 while there is no picture.
 * uScreenK holds the strength of the shade, that of the reflections, and 1 while the lamps' shadows are drawn. */
export const SCREEN_READ = /* glsl */`
#define SCREEN_LIGHT
uniform highp sampler2D uScreen;
uniform vec2 uScreenAt;
uniform vec3 uScreenK;
// The four texels round a place, each by how well its depth fits this surface. half2 is 0 for the shade, and 1 for the reflections.
vec4 screenAt(float z, vec2 shift, int half2) {
  ivec2 n = textureSize(uScreen, 0) / ivec2(1, 2);
  vec2 at = (gl_FragCoord.xy + shift) / uScreenAt * vec2(n) - 0.5, b = floor(at), k = at - b, lean = vec2(dFdx(z), dFdy(z)), wide = uScreenAt / vec2(n);
  float room = 0.5 * (abs(lean.x) * wide.x + abs(lean.y) * wide.y) + 0.05 + 0.002 * z, all = 0.0;
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    ivec2 o = ivec2(i & 1, i >> 1), q = clamp(ivec2(b) + o, ivec2(0), n - 1);
    vec4 shade = texelFetch(uScreen, q, 0);
    vec2 w = mix(1.0 - k, k, vec2(o));
    float v = (w.x * w.y + 0.002) * step(abs(shade.g - z - dot(lean, (vec2(o) - k) * wide + shift)), room);
    sum += v * (half2 == 0 ? shade : texelFetch(uScreen, q + ivec2(0, n.y), 0));
    all += v;
  }
  return all > 0.0 ? sum / all : half2 == 0 ? vec4(1.0, 0.0, 1.0, 0.0) : vec4(0.0);
}
// x is the contact shade, and y how much of the street lamps' light gets past the people and the vehicles.
vec2 screenShade(float z) {
  if (uScreenAt.x < 1.0 || uScreenK.x + uScreenK.z <= 0.0) return vec2(1.0);
  vec4 c = screenAt(z, vec2(0.0), 0);
  return vec2(uScreenK.x > 0.0 ? pow(c.r, 1.6 * uScreenK.x) : 1.0, uScreenK.z > 0.0 ? c.b : 1.0);
}
// rgb is the light, and a tells how sure it is.
vec4 screenMirror(float z, vec2 shift) { vec4 c = screenAt(z, shift, 1); return vec4(c.a > 0.0 ? c.rgb : vec3(0.0), c.a * uScreenK.y); }
`;

/** What one frame needs of the pass. steps and share stand in for the knobs. */
export interface ScreenWant { shade: boolean; mirror: boolean; lamps?: boolean; steps?: number; share?: number }
/** Makes the pass. wet gives how wet the ground is and the puddles' roughness. values holds the knobs of BLOCKSCREEN_FX. */
export function makeScreen({ renderer, camera, wet, values = { ...BLOCKSCREEN_FX.defaults } }: { renderer: WebGLRenderer; camera: PerspectiveCamera; wet: () => readonly [number, number]; values?: Record<string, number> }) {
  let want: ScreenWant = { shade: false, mirror: false };
  const pass = makeLowPass(renderer, { layer: 9, share: () => want.share ?? values.share, exact: true });
  const near = { minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false } as const;
  const raw = new WebGLRenderTarget(4, 4, { type: HalfFloatType, ...near });
  const lampRaw = new WebGLRenderTarget(4, 4, near), white = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  white.needsUpdate = true;
  const rays = new WebGLRenderTarget(4, 4, { type: HalfFloatType, ...near });
  // The shade lies in the lower half, with each texel's depth. The reflections lie in the upper half.
  const both = new WebGLRenderTarget(4, 8, { type: FloatType, ...near });
  const last = new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, depthBuffer: false });
  let shown = new FramebufferTexture(4, 4);
  const eye = { uSeen: { value: pass.texture }, uX: { value: new Vector3() }, uY: { value: new Vector3() }, uZ: { value: new Vector3() }, uLens: { value: new Vector2() } };
  const own = { uReach1: { value: 1 }, uRaw: { value: raw.texture }, uLampRaw: { value: white as Texture }, uRays: { value: rays.texture }, uLast: { value: last.texture }, uThen: { value: new Matrix4() }, uSteps: { value: 1 }, uFar: { value: 1 }, uWetNow: { value: 0 }, uStill: { value: 0 }, uHas: { value: 0 }, uShown: { value: shown }, uExpose: { value: 1 } };
  const uniforms = { uScreen: { value: both.texture }, uScreenAt: { value: new Vector2() }, uScreenK: { value: new Vector3() } };
  const flat = new Scene(), lens = new Camera(), sheet = new Mesh(new PlaneGeometry(2, 2));
  sheet.frustumCulled = false;
  flat.add(sheet);
  const make = (fragmentShader: string, u: Record<string, IUniform>) => new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: FLAT, fragmentShader });
  const shade = make(SHADE, { ...eye, uReach1: own.uReach1 }), soften = make(SOFTEN, { uRaw: own.uRaw, uLampRaw: own.uLampRaw }), mirror = make(MIRROR, { ...eye, uLast: own.uLast, uThen: own.uThen, uSteps: own.uSteps, uFar: own.uFar, uWetNow: own.uWetNow, uStill: own.uStill, uHas: own.uHas }), join = make(JOIN, { uSeen: eye.uSeen, uRays: own.uRays }), keeper = make(KEEP, { uShown: own.uShown, uExpose: own.uExpose });

  let cast: ShaderMaterial | null = null;
  /** Takes the GLSL and the uniforms of the lamps' shadows. Call it before ready(). */
  const lamps = (glsl: string, u: Record<string, IUniform>) => { cast = make(LAMPS(glsl), { ...eye, ...u }); };

  /** Adds meshes. kind 1 is the block, whose material tells in userData.cut what is hidden. Kind 2 is a vehicle, whose material tells in userData.move how its points move. */
  function add(meshes: Mesh[], kind: 1 | 2) {
    for (const mesh of meshes) pass.add(mesh, from => {
      const m = new MeshNormalMaterial({ side: from.side }), way = from.userData[kind === 1 ? 'cut' : 'move'] as (s: WebGLProgramParametersWithUniforms, r: WebGLRenderer) => void;
      m.onBeforeCompile = (s, r) => {
        way.call(m, s, r);
        s.fragmentShader = PACK + s.fragmentShader.replace('gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );', `gl_FragColor = vec4(packN(normalize((vec4(normal, 0.0) * viewMatrix).xyz)), 1.0 / gl_FragCoord.w, ${kind}.0);`).replace('gl_FragColor.a = 1.0;', '');
      };
      m.customProgramCacheKey = () => `screen|${from.customProgramCacheKey()}`;
      return m;
    }, (mesh.material as Material).uuid);
  }
  const run = (m: ShaderMaterial, to: WebGLRenderTarget, y = 0, h = to.height) => {
    sheet.material = m;
    to.viewport.set(0, y, to.width, h);
    renderer.setRenderTarget(to);
    renderer.render(flat, lens);
  };
  /** Marks the picture as not drawn. Another view of the scene must not read it. */
  const off = () => { uniforms.uScreenAt.value.set(0, 0); };
  /** Draws the small pictures for this frame. */
  function draw(scene: Scene, now: ScreenWant) {
    want = { ...now, shade: now.shade && values.shade > 0, mirror: now.mirror && values.mirror > 0, lamps: now.lamps && !!cast };
    off();
    uniforms.uScreenK.value.set(0, 0, 0);
    if (!want.mirror) own.uHas.value = 0;
    if (!want.shade && !want.mirror && !want.lamps) return;
    pass.draw(scene, camera);
    if (!pass.frame.value.x) return;
    const { width, height } = pass.target, p = camera.projectionMatrix.elements;
    if (raw.width !== width || raw.height !== height) { raw.setSize(width, height); lampRaw.setSize(width, height); rays.setSize(width, height); both.setSize(width, height * 2); }
    camera.matrixWorld.extractBasis(eye.uX.value, eye.uY.value, eye.uZ.value);
    eye.uZ.value.negate();
    eye.uLens.value.set(p[0], p[5]);
    lens.position.setFromMatrixPosition(camera.matrixWorld);
    [own.uWetNow.value, own.uStill.value] = wet();
    own.uReach1.value = values.reach;
    own.uSteps.value = want.steps ?? values.steps;
    own.uFar.value = values.far;
    const clears = renderer.autoClear;
    renderer.autoClear = false;
    // The reflections take their depth from the lower half, so the shade's pass runs even without shade.
    run(shade, raw);
    own.uLampRaw.value = want.lamps ? lampRaw.texture : white;
    if (want.lamps) run(cast!, lampRaw);
    run(soften, both, 0, height);
    if (want.mirror) { run(mirror, rays); run(join, both, height, height); }
    renderer.setRenderTarget(null);
    renderer.autoClear = clears;
    uniforms.uScreenAt.value.copy(pass.frame.value);
    uniforms.uScreenK.value.set(want.shade ? values.shade : 0, want.mirror ? values.mirror : 0, want.lamps ? 1 : 0);
  }
  /** Keeps the frame on the canvas for the next reflections. Call it right after the scene is drawn. True when a frame is kept. */
  function keep() {
    if (!want.mirror) return false;
    const { width, height } = renderer.domElement, w = Math.max(4, width >> 1), h = Math.max(4, height >> 1);
    if (shown.image.width !== width || shown.image.height !== height) { shown.dispose(); shown = new FramebufferTexture(width, height); own.uShown.value = shown; last.setSize(w, h); }
    renderer.copyFramebufferToTexture(shown);
    own.uExpose.value = renderer.toneMappingExposure;
    run(keeper, last);
    renderer.setRenderTarget(null);
    own.uThen.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    own.uHas.value = 1;
    return true;
  }
  /** Builds the shaders of the pass beside the page. */
  async function ready(scene: Scene) {
    const list = [shade, soften, mirror, join, keeper, ...cast ? [cast] : []].map(m => { sheet.material = m; renderer.setRenderTarget(m === keeper ? last : both); return renderer.compileAsync(flat, lens); });
    renderer.setRenderTarget(null);
    await Promise.all([pass.ready(scene, camera), ...list]);
  }
  return { values, uniforms, lamps, add, draw, off, keep, ready };
}
export type Screen = ReturnType<typeof makeScreen>;
