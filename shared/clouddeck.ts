// Shared cloud deck: a layer of cloud as a volume, marched along each view ray.
// The shapes and light follow Window seat's deck: dome cells on a cover map, billows, a short light march.
// The march draws at part size and blends with its last frames, so few steps read smooth.
// The shader works in kilometres; the host gives metres and its own light.
// Testbeds: Albedo first, then Flare Stack and Tarp wrap. Plan: docs/plans/clouddeck.md.
//
// Use:
//   import * as THREE from 'three';
//   const deck = makeCloudDeck(THREE);
//   deck.cover(weather(k).clouds);            // 0 is a clear sky, 1 a full deck
//   deck.u.uCdSunC.value.set(...);            // and uCdSun, uCdSkyC, uCdFogC, uCdHaze: the host's light and air
//   deck.u.uCdTone.value = 2.5;               // only for a host with no frame curve
//   deck.render(renderer, camera);            // each frame, before the scene draws
//   // The sky shader reads deck.texture() at gl_FragCoord.xy / drawing size:
//   //   vec4 cl = texture(uCdTex, uv);  c = sky * cl.a + cl.rgb;
//   // Cloud shadow: set the map's square, then shaders add SHADE_GLSL and deck.shadeU.
//   deck.shadeBox(cx, cz, size);              // metres, round the ground the camera sees
//   //   lit = sunC * max(dot(N, sun), 0.0) * cdShade(worldPos, sun) + ...
import type * as Three from 'three';
import type { Camera, Mesh, Texture, WebGLRenderer, WebGLRenderTarget } from 'three';
import { volTex } from './volnoise.js';
import type { VolThree } from './volnoise.js';

/** The three.js classes that makeCloudDeck() needs. Pass the three.js namespace. */
export type DeckThree = VolThree & Pick<typeof Three, 'BackSide' | 'HalfFloatType' | 'Matrix4' | 'Mesh' | 'RGBAFormat' | 'Scene' | 'ShaderMaterial' | 'SphereGeometry' | 'Vector2' | 'Vector3' | 'Vector4' | 'WebGLRenderTarget'>;

/** The deck's shape in metres, and its cost. */
export interface DeckOptions {
  /** The flat base of the cells, in metres above the sea. */
  base?: number;
  /** The highest a dome can stand, in metres. */
  top?: number;
  /** Steps along a ray. */
  steps?: number;
  /** Steps toward the sun, at each cloud sample. */
  lightSteps?: number;
  /** The march's size, as a share of the drawing buffer. */
  scale?: number;
  /** The new frame's share in the blend with the last frames. */
  blend?: number;
}

/** The deck as GLSL. It declares its uniforms; the march's main() comes after it. */
export const DECK_GLSL = /* glsl */`
precision highp sampler3D;
uniform sampler3D uVol;
uniform vec3 uCdSun, uCdSunC, uCdSkyC, uCdFogC;
uniform float uCdCut, uCdTime, uCdBase, uCdTop, uCdHaze, uCdHazeH, uCdTone;
uniform int uCdSteps, uCdLightSteps;
const float CD_R = 6371.0, CD_SIG = 9.0;
// The sun's gain: a thick cloud's lit face nearly matches a white wall in the sun.
// The three scatter orders sum to 1.75 at the surface.
const float CD_SUN = 0.6;
// The shared noise sits high; these stretch it to Window seat's spread.
float cdR(float x) { return clamp((x - 0.56) / 0.35, 0.0, 1.0); }
vec4 cdN(vec3 p, float tile) { return texture(uVol, p / tile); }
// A smooth read: plain linear reads show the texels as flat facets.
vec4 cdS(vec3 uv) {
  vec3 q = uv * 64.0 + 0.5, i = floor(q), f = fract(q);
  return texture(uVol, (i + f * f * (3.0 - 2.0 * f) - 0.5) / 64.0);
}
// Cover on the map, about 0.2 to 0.8, from two slices turned at odd angles and scales.
float cdCover(vec2 w) {
  vec2 a = mat2(0.825, -0.565, 0.565, 0.825) * w / 70.0, b = mat2(-0.32, -0.947, 0.947, -0.32) * w / 27.2;
  float c = cdS(vec3(a, 0.13)).r * 0.65 + cdS(vec3(b, 0.44)).r * 0.35;
  return 0.2 + (c - 0.6) * 2.4;
}
// Round lumps at three sizes; they rise slowly, so the tops boil.
// The big lumps bulge the sides, so a cell seen from the ground is no flat wall.
float cdBillow(vec2 w, float y) {
  vec4 m = cdN(vec3(w.x * 0.8 - w.y * 0.6, y - uCdTime * 0.008, w.x * 0.6 + w.y * 0.8), 2.6);
  return smoothstep(0.3, 0.7, m.b) * 0.8 + m.g * 0.4 - 0.58;
}
float cdBillowFine(vec2 w, float y) {
  vec4 m = cdN(vec3(w.x * 0.47 + w.y * 0.88, y * 1.1 - uCdTime * 0.014, w.y * 0.47 - w.x * 0.88) + 3.7, 0.8);
  return m.g * 0.6 + m.b * 0.4 - 0.48;
}
// The last main sample's shape, for the crease light: depth in the dome, lump size, depth with lumps.
float gCdSh = 0.0, gCdA = 1.0, gCdFb = 0.0;
// Density at p (map x, height, map z, in km), 0 to 1.
// Each cell is a dome with a flat base; billows break its surface.
float cdDens(vec3 p, bool fine, float soft) {
  vec2 w = p.xz + vec2(uCdTime * 0.012, uCdTime * 0.004);
  float c = smoothstep(uCdCut - 0.1, uCdCut + 0.14, cdCover(w));
  if (c <= 0.0) return 0.0;
  // More cover makes bigger, closer cells.
  float loc = clamp((cdR(cdS(vec3(w.x, 3.1, w.y) / 7.0).r) - (1.0 - c)) / max(c, 0.05), 0.0, 1.0);
  // A round dome: loc falls in a straight line from the cell's middle.
  // The depth is measured round the dome, not straight down.
  // So the billows bulge the sides too, and the walls do not stand as flat curtains.
  float H = (uCdTop - uCdBase) * (0.27 + 0.6 * c), hz = 1.0 - loc, v = (p.y - uCdBase + 0.1) / max(H, 0.05);
  // Depth inside, in km: the dome above, the flat base below.
  float sh = min((1.0 - sqrt(hz * hz + v * v)) * H, (p.y - uCdBase) * 1.5);
  float A = 0.25 + 0.45 * loc;
  if (sh < -A * 0.55) return 0.0;
  float fb = sh + A * cdBillow(w, p.y);
  if (fine) fb += A * 0.4 * cdBillowFine(w, p.y);
  gCdSh = sh; gCdA = A; gCdFb = fb;
  // The base stays flat: no billow hangs below it.
  return smoothstep(0.0, soft, fb) * smoothstep(uCdBase - 0.04, uCdBase + 0.06, p.y);
}
// Optical depth toward the sun, in growing steps.
float cdLight(vec3 p) {
  float od = 0.0, st = 0.15;
  for (int j = 0; j < 6; j++) {
    if (j >= uCdLightSteps) break;
    p += uCdSun * st;
    od += cdDens(p, false, 0.2) * st;
    st *= 1.9;
  }
  return od;
}
// Two Henyey-Greenstein lobes: a strong forward one and a soft back one.
float cdHg(float mu, float g) { float g2 = g * g; return (1.0 - g2) / pow(1.0 + g2 - 2.0 * g * mu, 1.5); }
// Where a ray from height e reaches height h on the curved earth, in km.
float cdReach(float dy, float e, float h) { return CD_R * (-dy + sqrt(dy * dy + 2.0 * (h - e) / CD_R)); }
// The haze between the eye at height e and a point at height y, t km away: what share it covers.
float cdAir(float t, float e, float y) {
  float H = uCdHazeH, dh = (y - e) * 1000.0;
  float dense = abs(dh) > 1.0 ? H * (exp(-e * 1000.0 / H) - exp(-y * 1000.0 / H)) / dh : exp(-e * 1000.0 / H);
  return 1.0 - exp(-uCdHaze * t * 1000.0 * dense);
}
float cdHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// The deck along ray d from eye o (km). rgb is the light it sends; a is what passes through.
// j is this frame's jitter, 0 to 1.
vec4 cdMarch(vec3 o, vec3 d, float j) {
  if (d.y < -0.005) return vec4(0.0, 0.0, 0.0, 1.0);
  float t0 = cdReach(d.y, o.y, uCdBase), t1 = cdReach(d.y, o.y, uCdTop + 0.4);
  // Past 160 km the haze has the deck.
  if (t0 > 160.0) return vec4(0.0, 0.0, 0.0, 1.0);
  t1 = min(t1, t0 + 60.0);
  int N = uCdSteps;
  // Steps start short and grow, so far cloud reaches the horizon.
  float len = t1 - t0, ds = min(len / float(N), 0.3);
  float grow = clamp(pow(max(len / (ds * float(N)), 1.0), 1.7 / float(N)), 1.0, 1.3);
  float t = t0 + ds * fract(cdHash(gl_FragCoord.xy) + j);
  float mu = dot(d, uCdSun), phase = mix(cdHg(mu, 0.72), cdHg(mu, -0.2), 0.35) + 1.5;
  vec3 col = vec3(0.0), last = vec3(0.0);
  float T = 1.0;
  // Near cloud, the march backs up and takes short steps, so edges come out sharp.
  // Only long steps count against N; short ones end soon, as T falls.
  int near = 0, k = 0;
  for (int i = 0; i < 96; i++) {
    if (k >= N || t > t1) break;
    float st = near > 0 ? ds * 0.3 : ds;
    vec3 p = o + d * t;
    p.y += t * t / (2.0 * CD_R);
    // Near edges are crisp; far ones soften with the pixel.
    float dn = cdDens(p, t < 20.0, 0.18 + 0.012 * t);
    float dSh = gCdSh, dA = gCdA, dFb = gCdFb;
    if (dn > 0.002) {
      if (near == 0) { near = 6; t -= ds * 0.7; continue; }
      near = 6;
      float h01 = clamp((p.y - uCdBase) / max(uCdTop - uCdBase, 0.1), 0.0, 1.0);
      // Beer's law in three scatter orders; each goes deeper at half the light.
      // The sum fades smoothly from the lit skin into the core, with no hard step.
      float od = cdLight(p) * CD_SIG;
      float Tl = exp(-od) + 0.5 * exp(-od * 0.3) + 0.25 * exp(-od * 0.1);
      // Powder: thin edges facing away from the light look dark.
      float powder = 1.0 - exp(-CD_SIG * dn * 0.6);
      vec3 S = uCdSunC * Tl * phase * mix(1.0, powder, 0.4) * CD_SUN;
      // Lump crowns catch the sky; creases deep in a dome do not. The base sees less sky.
      float crease = clamp(0.7 - 1.4 * dSh / max(dA, 0.05), 0.15, 1.2);
      float open = exp(-3.0 * max(dFb, 0.0)) * crease;
      S += uCdSkyC * (0.5 + 0.5 * h01) * (0.4 + 0.8 * open);
      // A host with no frame curve sets uCdTone: the white rolls off and the shade lifts.
      // Window seat's frame curve does the same: 1 - exp(-3.2c).
      if (uCdTone > 0.0) S = 1.0 - exp(-S * uCdTone);
      S = mix(S, uCdFogC, cdAir(t, o.y, p.y));
      float a = 1.0 - exp(-CD_SIG * dn * st);
      col += T * S * a;
      T *= 1.0 - a;
      last = S;
      if (T < 0.02) break;
    } else if (near > 0) near--;
    t += st;
    if (near == 0) { ds *= grow; k++; }
  }
  // The rest of a long path takes a soft density and the last light.
  if (T >= 0.02 && t < t1) {
    float tm = 0.5 * (t + t1);
    vec3 p = o + d * tm;
    p.y += tm * tm / (2.0 * CD_R);
    float a = 1.0 - exp(-CD_SIG * 0.35 * cdDens(p, false, 0.6) * (t1 - t));
    col += T * last * a;
    T *= 1.0 - a;
  }
  return vec4(col, T);
}`;

/**
 * The cloud shadow for a host's shaders, with deck.shadeU as its uniforms.
 * cdShade(p, sun) gives 1 in full sun and near 0 under a thick cloud; p is in metres.
 * The map holds the shadow where the sun's ray meets the deck's base, so every height reads it.
 */
export const SHADE_GLSL = /* glsl */`
uniform sampler2D uCdShade;
uniform vec4 uCdShadeBox;
uniform float uCdShadeBase;
float cdShade(vec3 p, vec3 sun) {
  vec2 uv = (p.xz + sun.xz * (uCdShadeBase - p.y) / max(sun.y, 0.05) - uCdShadeBox.xy) / uCdShadeBox.z;
  // Past the map's edge, the shadow fades to the cover's mean.
  vec2 e = min(uv, 1.0 - uv);
  return mix(uCdShadeBox.w, texture(uCdShade, uv).r, smoothstep(0.0, 0.05, min(e.x, e.y)));
}`;

// The ball sits on the far plane, so no near plane clips it.
const VS = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
  gl_Position.z = gl_Position.w;
}`;
// The shadow map: each texel marches up the sun's ray from the deck's base.
// The tail lets some light through thick cloud, as it scatters.
const SHADE_VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const SHADE_FS = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec4 uCdShadeBox;
${DECK_GLSL}
void main() {
  vec2 q = (uCdShadeBox.xy + vUv * uCdShadeBox.z) / 1000.0;
  vec3 s = uCdSun;
  float ds = (uCdTop + 0.4 - uCdBase) / max(s.y, 0.05) / 10.0, od = 0.0;
  vec3 p = vec3(q.x, uCdBase, q.y) + s * ds * 0.5;
  for (int i = 0; i < 10; i++) { od += cdDens(p, false, 0.3) * ds; p += s * ds; }
  float T = max(exp(-CD_SIG * od), 0.3 * exp(-CD_SIG * od * 0.15));
  gl_FragColor = vec4(T, T, T, 1.0);
}`;

// The march blends with the last frames: a moving jitter, so the steps' noise averages out.
const FS = /* glsl */`
precision highp float;
varying vec3 vDir;
uniform sampler2D uCdLast;
uniform vec2 uCdRes;
uniform float uCdBlend, uCdJit;
${DECK_GLSL}
void main() {
  vec4 now = cdMarch(cameraPosition / 1000.0, normalize(vDir), uCdJit);
  gl_FragColor = mix(texture(uCdLast, gl_FragCoord.xy / uCdRes), now, uCdBlend);
}`;

/**
 * Makes a cloud deck. The host sets the light and air in `u`, the cover with cover(),
 * and calls render() once a frame before the scene draws.
 */
export function makeCloudDeck(three: DeckThree, opts: DeckOptions = {}) {
  const { base = 1400, top = 3600, steps = 40, lightSteps = 4, scale = 0.5, blend = 0.1 } = opts;
  const v3 = () => ({ value: new three.Vector3() });
  const u = {
    uVol: { value: null as Texture | null },
    /** The direction to the sun, and the sun's light on a white wall that faces it. */
    uCdSun: v3(), uCdSunC: v3(),
    /** The sky's light, the haze colour, the haze per metre at sea level, and its scale height in metres. */
    uCdSkyC: v3(), uCdFogC: v3(), uCdHaze: { value: 1 / 20000 }, uCdHazeH: { value: 600 },
    /** The tone curve's strength: 0 is off, for a host with its own curve. */
    uCdTone: { value: 0 },
    /** The cover map's cut: high is a clear sky, low a full deck. cover() sets it. */
    uCdCut: { value: 0.8 },
    /** The clock in seconds; the deck drifts with it. */
    uCdTime: { value: 0 },
    uCdBase: { value: base / 1000 }, uCdTop: { value: top / 1000 },
    uCdSteps: { value: steps }, uCdLightSteps: { value: lightSteps },
    uCdLast: { value: null as Texture | null }, uCdRes: { value: new three.Vector2(1, 1) },
    uCdBlend: { value: 1 }, uCdJit: { value: 0 },
  };
  const mesh: Mesh = new three.Mesh(new three.SphereGeometry(1, 32, 16), new three.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, uniforms: u, side: three.BackSide, depthTest: false, depthWrite: false,
  }));
  mesh.frustumCulled = false;
  const scene = new three.Scene();
  scene.add(mesh);
  // The shadow map: 256 texels a side, on the square that shadeBox() sets.
  const shadeT = new three.WebGLRenderTarget(256, 256, { depthBuffer: false });
  /** The shadow's uniforms, for the host's materials with SHADE_GLSL. */
  const shadeU = {
    uCdShade: { value: shadeT.texture as Texture },
    /** The map's corner x and z, its size, all in metres, and the shadow past its edge. */
    uCdShadeBox: { value: new three.Vector4(0, 0, 1, 1) },
    uCdShadeBase: { value: base },
  };
  const shadeQuad: Mesh = new three.Mesh(new three.PlaneGeometry(2, 2), new three.ShaderMaterial({
    vertexShader: SHADE_VS, fragmentShader: SHADE_FS, uniforms: { ...u, uCdShadeBox: shadeU.uCdShadeBox }, depthTest: false, depthWrite: false,
  }));
  const flat = new three.Camera();
  // The map redraws each fourth frame: the cloud moves a few metres in that time.
  let shadeOn = false, shadeAge = 0;
  // Two targets: one holds the last frames, the march writes the other.
  let a: WebGLRenderTarget | null = null, b: WebGLRenderTarget | null = null, frame = 0, part = scale;
  const size = new three.Vector2(), seen = new three.Matrix4(), seenP = new three.Matrix4();
  const make = (w: number, h: number) => new three.WebGLRenderTarget(w, h, { type: three.HalfFloatType, format: three.RGBAFormat, depthBuffer: false });
  return {
    u,
    // The cut runs from 0.86, clear, to 0.34; the last part closes the gaps overhead.
    // At 0.6 the low sky looks overcast, but four tenths of the ground still gets sun.
    /** Sets the cover: 0 is a clear sky, 1 a full deck. */
    cover(c: number) {
      const k = Math.min(1, Math.max(0, c));
      u.uCdCut.value = 0.86 - 0.27 * k - 0.25 * k ** 4;
      shadeU.uCdShadeBox.value.w = 1 - 0.85 * k;
      shadeAge = 0;
    },
    shadeU,
    /** Sets the shadow map's square: its middle x and z, and its size, in metres. */
    shadeBox(cx: number, cz: number, size: number) {
      shadeU.uCdShadeBox.value.set(cx - size / 2, cz - size / 2, size, shadeU.uCdShadeBox.value.w);
      shadeOn = true;
      shadeAge = 0;
    },
    /** Sets the march's size, as a share of the drawing buffer, and its steps. */
    quality(share: number, n: number) { part = share; u.uCdSteps.value = n; frame = 0; },
    /** Starts the blend again, as after a cut or a jump in the weather. */
    reset() { frame = 0; },
    /** The deck for this frame: rgb is its light, a what passes through. */
    texture(): Texture | null { return b ? b.texture : null; },
    /** Marches the deck for this frame. Call it before the scene draws. */
    render(renderer: WebGLRenderer, camera: Camera) {
      if (!u.uVol.value) u.uVol.value = volTex(three, renderer);
      renderer.getDrawingBufferSize(size);
      const w = Math.max(1, Math.round(size.x * part)), h = Math.max(1, Math.round(size.y * part));
      if (!a || !b || a.width !== w || a.height !== h) { a?.dispose(); b?.dispose(); a = make(w, h); b = make(w, h); frame = 0; }
      // A moved camera starts the blend again.
      if (!seen.equals(camera.matrixWorld) || !seenP.equals(camera.projectionMatrix)) { seen.copy(camera.matrixWorld); seenP.copy(camera.projectionMatrix); frame = 0; }
      [a, b] = [b, a];
      u.uCdLast.value = a.texture;
      u.uCdRes.value.set(w, h);
      // The first frames take an even share, so a new view clears fast.
      // Then each new frame takes a tenth: the grain averages over about twenty frames.
      u.uCdBlend.value = Math.max(blend, 1 / (frame + 1));
      // The golden ratio walks the jitter evenly over the step.
      u.uCdJit.value = (frame * 0.618034) % 1;
      frame++;
      const keep = renderer.getRenderTarget();
      renderer.setRenderTarget(b);
      renderer.render(scene, camera);
      if (shadeOn && shadeAge++ % 4 === 0) { renderer.setRenderTarget(shadeT); renderer.render(shadeQuad, flat); }
      renderer.setRenderTarget(keep);
    },
    dispose() {
      a?.dispose(); b?.dispose(); shadeT.dispose();
      for (const m of [mesh, shadeQuad]) { m.geometry.dispose(); (m.material as Three.Material).dispose(); }
    },
  };
}
export type CloudDeck = ReturnType<typeof makeCloudDeck>;
