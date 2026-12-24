// The light of the hall's lamps on every lit surface.
// There are too many lamps for scene lights, so each row counts as one long line of light.
// mega.ts gives the rows; skyMats.lamp draws the lamps.
import {
  BufferGeometry, Color, DoubleSide, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, OrthographicCamera, RedFormat,
  ShaderMaterial, Vector3, WebGLRenderTarget, type Material, type MeshStandardMaterial, type Scene, type WebGLRenderer,
} from 'three';
import { HALL, LOOPS } from './flow.ts';
import { CORE, DECK, GANTRY, LAMPS, MEGA } from './mega.ts';

/** The Dev sheet (?dev) edits these. bounce: the share that floors and walls send back. */
export const LAMPLIGHT = { gain: 1, bounce: 0.22, shade: 1 };
const WHITE = new Color(1, 0.96, 0.89);
// The floor plan that the shade map covers, in metres.
const PLAN = { x: 76, near: 52, far: HALL.far - 6, high: GANTRY.y - 0.6 };
const target = new WebGLRenderTarget(1024, 2816, { format: RedFormat, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
export const lamplight = {
  uLamp: { value: new Vector3() },
  // Bounce, then the shade's strength.
  uLampLook: { value: new Vector3() },
  uLampPlan: { value: target.texture },
};
// k: how far the lamps are on, 0 to 1.
export function setLamplight(k: number) {
  lamplight.uLamp.value.setFromColor(WHITE).multiplyScalar(30 * LAMPLIGHT.gain * k);
  lamplight.uLampLook.value.set(LAMPLIGHT.bounce, LAMPLIGHT.shade, 0);
}

const n = (v: number) => v.toFixed(4);
const row0 = GANTRY.first + LAMPS.gantry.long / 2, row1 = GANTRY.first - GANTRY.step * (GANTRY.count - 1) - LAMPS.gantry.long / 2;
// A lamp row keeps this much of its first wave along z.
const wave = (long: number, step: number) => { const a = Math.PI * long / step; return 2 * Math.sin(a) / a; };
// The height from one belt of a core to the next.
const { turns } = LAMPS.core, layer = (CORE.y1 - CORE.y0) / turns / CORE.strands;

const LAMP_GLSL = /* glsl */`
uniform vec3 uLamp, uLampLook;
uniform sampler2D uLampPlan;
float lpEnd(float u) { return 1.273 * u / sqrt(1.0 + 1.62 * u * u); }
// How much of a lamp at the way "to" the hall's own parts leave open.
float lpShade(vec3 P, vec3 N, vec2 to) {
  if (P.y > ${n(PLAN.high)} || uLampLook.y <= 0.0) return 1.0;
  vec2 q = P.xz + N.xz * 0.4, size = vec2(${n(2 * PLAN.x)}, ${n(PLAN.near - PLAN.far)});
  float lean = clamp(to.x / max(to.y, 0.5), -2.0, 2.0), y = max(P.y, 0.0) + 0.12, hid = 0.0, rise = 0.25;
  for (int i = 0; i < 3; i++) {
    vec2 uv = (q + vec2(lean * rise, 0.0) - vec2(${n(-PLAN.x)}, ${n(PLAN.far)})) / size;
    float top = textureLod(uLampPlan, uv, 1.2 + 0.5 * float(i)).r * ${n(PLAN.high)};
    hid = max(hid, clamp((top - y - rise) / (0.35 + 0.35 * rise), 0.0, 1.0));
    rise *= 3.6;
  }
  return 1.0 - uLampLook.y * hid;
}
// The shine of a small light in the way L, for F0 and for a grazing eye.
vec2 lpShine(vec3 N, vec3 V, vec3 L, float a) {
  vec3 H = normalize(L + V);
  float nh = max(dot(N, H), 0.0), lh = max(dot(L, H), 0.0), a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0;
  float s = a2 / (3.1416 * d * d * max(0.1, lh * lh) * (4.0 * a + 2.0)) * max(dot(N, L), 0.0), f = pow(1.0 - lh, 5.0);
  return vec2(s * (1.0 - f), s * f);
}
// A row of lamps along z. ends: its two ends from here; mid: its first lamp from here; beat: its wave.
// shine: how much of the shine to draw. It gives the diffuse light, then the two parts of the shine.
vec3 lpRow(vec3 N, vec3 V, vec2 to, vec2 ends, float mid, float beat, float a, float shine) {
  float r = sqrt(dot(to, to) + 0.05), c = to.y / r, x = r * 0.5236;
  if (c <= 0.0) return vec3(0.0);
  // A weak row fades to nothing, so far rows cost little.
  float e = c * c / r * 0.5 * (lpEnd(ends.y / r) - lpEnd(ends.x / r)) - 0.003;
  if (e <= 0.0) return vec3(0.0);
  float pool = max(0.0, 1.0 + beat * (1.0 + x + x * x / 6.0) * exp(-x) * cos(0.5236 * mid));
  vec3 sum = vec3(e * pool * (max(0.0, dot(N.xy, to) / r) + 0.25 * abs(N.z) + uLampLook.x), 0.0, 0.0);
  if (shine > 0.0) {
    // The place on the row that the eye sees in the surface.
    vec3 R = reflect(-V, N);
    float t = clamp(R.z * dot(to, R.xy) / (1.0 - R.z * R.z + 1e-3), max(ends.x, -90.0), min(ends.y, 90.0));
    vec3 L = vec3(to, t);
    float d2 = dot(L, L), d = sqrt(d2), soft = 0.6 + 2.0 * a * d;
    float off = abs(mod(t - mid + 6.0, 12.0) - 6.0);
    float lit = mix(2.2 * (1.0 - smoothstep(2.7 - 0.5 * soft, 2.7 + 0.5 * soft, off)), 1.0, clamp(soft / 7.0, 0.0, 1.0));
    sum.yz = lpShine(N, V, L / d, a) * to.y * to.y / d2 / d2 * min(3.0 * a * d, 14.0) * lit * shine;
  }
  return sum;
}
float lpEdge(float deck) { return ${n(DECK.edge)} + ${n(DECK.back)} * floor(deck / ${n(DECK.block)}); }
// The part of a deck lamp that a lower deck's edge leaves open.
float lpOver(vec2 to, float lampX, float down, float edge) {
  return to.y <= down ? 1.0 : smoothstep(-0.5, 0.7, edge - lampX + to.x * down / to.y);
}
vec3 lpHall(vec3 P, vec3 N, vec3 V, float a, float shine) {
  vec3 sum = vec3(0.0);
  // The gantry rows light the floor of the sorting hall.
  if (P.y < ${n(GANTRY.y - LAMPS.gantry.down)} && abs(P.x) < ${n(HALL.x + 0.5)}) for (int j = 0; j < 3; j++) {
    vec2 to = vec2(vec3(${LOOPS.map(n).join(', ')})[j] - P.x, ${n(GANTRY.y - LAMPS.gantry.down)} - P.y);
    vec3 row = lpRow(N, V, to, vec2(${n(row1)}, ${n(row0)}) - P.z, ${n(GANTRY.first)} - P.z, ${n(wave(LAMPS.gantry.long, GANTRY.step))}, a, shine);
    if (row.x > 0.0) sum += row * lpShade(P, N, to);
  }
  // Each deck's row lights the deck below it and the void. Both sides are alike, so x turns to one side.
  float side = P.x < 0.0 ? -1.0 : 1.0, ax = P.x * side;
  vec3 M = vec3(N.x * side, N.yz), W = vec3(V.x * side, V.yz);
  // The rows of one side share the shade of the first.
  float shade = -1.0, i = max(0.0, floor((P.y - ${n(DECK.first - LAMPS.deck.down)}) / ${n(DECK.rise)}) + 1.0);
  // The dock wall hides the lamps under the first deck.
  if (ax < ${n(HALL.x + 0.5)}) i = max(i, 1.0);
  for (int j = 0; j < 3; j++) {
    if (i > ${n(DECK.count - 0.5)}) break;
    float edge = lpEdge(i), lampX = edge + ${n(LAMPS.deck.in)}, block = floor(i / ${n(DECK.block)}) * ${n(DECK.block)}, open = 1.0;
    vec2 to = vec2(lampX - ax, ${n(DECK.first - LAMPS.deck.down)} + ${n(DECK.rise)} * i - P.y);
    if (ax < edge) {
      if (i > 0.5) open = lpOver(to, lampX, ${n(DECK.rise - LAMPS.deck.down)}, lpEdge(i - 1.0));
      if (block > 0.5) open *= lpOver(to, lampX, ${n(DECK.rise - LAMPS.deck.down)} + ${n(DECK.rise)} * (i - block), lpEdge(block - 1.0));
    }
    vec3 row = open > 0.0 ? lpRow(M, W, to, vec2(${n(MEGA.far)}, ${n(MEGA.near)}) - P.z, ${n(MEGA.near - LAMPS.deck.step / 2)} - P.z, ${n(wave(LAMPS.deck.long, LAMPS.deck.step))}, a, shine) : vec3(0.0);
    if (row.x > 0.0) {
      if (shade < 0.0) shade = lpShade(P, N, vec2(to.x * side, to.y));
      sum += row * open * shade;
    }
    // A slab hides the rows above it.
    if (ax > edge) break;
    i += 1.0;
  }
  // Each core has twelve columns of lamps, one under each belt.
  if (P.z < ${n(CORE.z[0] + CORE.r + 26)}) for (int j = 0; j < ${CORE.z.length}; j++) {
    vec2 q = vec2(P.x - ${n(CORE.x)}, vec3(${CORE.z.map(n).join(', ')})[j] - P.z);
    float far = length(q);
    if (abs(far - ${n(CORE.r)}) > 26.0) continue;
    float turn = atan(q.y, q.x) / 0.5235988, col = floor(turn);
    for (int k = 0; k < 2; k++) {
      float at = col * 0.5235988, y = ${n(CORE.y0 - LAMPS.core.down)} + ${n(layer)} * fract(0.5 * col);
      y += ${n(layer)} * max(0.0, ceil((P.y - y) / ${n(layer)}));
      vec3 L = vec3(cos(at) * ${n(CORE.r)} - q.x, y - P.y, q.y - sin(at) * ${n(CORE.r)});
      // The lamp points at the core, so its nearest part lights a place best.
      vec2 way = vec2(cos(at), -sin(at));
      L.xz += way * clamp(-dot(L.xz, way), -3.0, 3.0);
      float d2 = dot(L, L) + 1.0;
      if (y < ${n(CORE.y1)} && d2 < 1600.0) {
        L /= sqrt(d2);
        float e = 9.0 * L.y * L.y / d2;
        sum += e * vec3(max(0.0, dot(N, L)) + uLampLook.x, shine > 0.0 ? shine * lpShine(N, V, L, a) : vec2(0.0));
      }
      col += 1.0;
    }
  }
  return sum;
}
`;
const LAMP_MAIN = /* glsl */`
if (uLamp.g > 0.0) {
  // Metal has only its shine; a rough plain surface shows none.
  float metal = smoothstep(0.08, 0.2, material.specularColor.g), lampA = material.roughness;
  // Stains would break up a lamp's reflection in paint and glass.
  #ifndef USE_ROUGHNESSMAP
  lampA = mix(roughness, lampA, metal);
  #endif
  lampA = max(lampA * lampA, 0.02);
  float lampShine = max(metal, 1.0 - smoothstep(0.2, 0.3, lampA));
  vec3 lit = lpHall(cameraPosition + vAir, inverseTransformDirection(geometryNormal, viewMatrix), -normalize(vAir), lampA, lampShine);
  reflectedLight.directDiffuse += uLamp * lit.x * BRDF_Lambert(material.diffuseColor);
  reflectedLight.directSpecular += uLamp * (material.specularColor * lit.y + lit.z);
}
`;

// Puts the lamps' light on each lit material. air.ts gives them vAir, so it runs too.
export function lightLamps(scene: Scene) {
  const done = new Set<Material>();
  scene.traverse(o => {
    const m = (o as Mesh).material as MeshStandardMaterial;
    if (!m?.isMeshStandardMaterial || !m.fog || done.has(m)) return;
    done.add(m);
    const own = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile'), base = m.onBeforeCompile, key = own ? m.customProgramCacheKey() : '';
    m.onBeforeCompile = (shader, r) => {
      base.call(m, shader, r);
      Object.assign(shader.uniforms, lamplight);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${LAMP_GLSL}`)
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${LAMP_MAIN}`);
    };
    m.customProgramCacheKey = () => `${key}-lamp`;
  });
}

// Writes the height of each still part, seen from the gantry lamps.
const height = new ShaderMaterial({
  side: DoubleSide, blending: NoBlending,
  vertexShader: /* glsl */`
varying float vHigh;
void main() {
  vec4 p = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  #endif
  p = modelMatrix * p;
  vHigh = p.y / ${n(PLAN.high)};
  gl_Position = projectionMatrix * viewMatrix * p;
}`,
  fragmentShader: 'varying float vHigh;\nvoid main() { gl_FragColor = vec4(clamp(vHigh, 0.0, 1.0)); }',
});
// The parts that cast a shadow stand still, so one map serves all hours.
export function bakeShade(renderer: WebGLRenderer, scene: Scene) {
  const long = PLAN.near - PLAN.far;
  const eye = new OrthographicCamera(-PLAN.x, PLAN.x, long / 2, -long / 2, 0, PLAN.high + 1);
  // Up on the map is toward the near wall.
  eye.up.set(0, 0, 1);
  eye.position.set(0, PLAN.high, PLAN.far + long / 2);
  eye.lookAt(0, 0, eye.position.z);
  eye.layers.set(5);
  scene.traverse(o => { if ((o as Mesh).isMesh && o.castShadow && (o as Mesh).geometry instanceof BufferGeometry) o.layers.enable(5); });
  const { background, overrideMaterial } = scene, clear = renderer.getClearColor(new Color()), alpha = renderer.getClearAlpha();
  const { needsUpdate } = renderer.shadowMap;
  scene.background = null;
  scene.overrideMaterial = height;
  renderer.shadowMap.needsUpdate = false;
  renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, eye);
  renderer.setRenderTarget(null);
  renderer.setClearColor(clear, alpha);
  Object.assign(scene, { background, overrideMaterial });
  renderer.shadowMap.needsUpdate = needsUpdate;
}
