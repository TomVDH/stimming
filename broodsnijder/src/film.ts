// The film finish for the cut shots: 24 pictures a second, ACES output, grain.
// The sum holds the sub-frames of one picture: that is the motion blur (Tom, 2026-11-30).
// The keep can blend one picture into the next; it is off (Tom, 2026-11-29: "take off the frame blending").
import * as THREE from 'three';

const VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Adds one sub-frame to the sum.
const ADD = /* glsl */`
uniform sampler2D tMap;
varying vec2 vUv;
void main() { gl_FragColor = vec4(texture2D(tMap, vUv).rgb, 1.0); }`;

// Makes one picture, in linear light: the mean of the sum, with a part of the last picture.
const BLEND = /* glsl */`
uniform sampler2D tSum, tLast;
uniform float uInv, uKeep;
varying vec2 vUv;
void main() { gl_FragColor = vec4(mix(texture2D(tSum, vUv).rgb * uInv, texture2D(tLast, vUv).rgb, uKeep), 1.0); }`;

// Shows the picture: vignette, ACES tone map, display colour, grain.
// The grain is Star Chart's (starchart/render.js): even gaussian noise, one CSS pixel per grain,
// a new field 24 times a second.
const OUT = /* glsl */`
uniform sampler2D tMap;
uniform float uVig, uGrain, uDpr, uTick, uMono, uFish, uAsp, uSepia, uPix;
uniform vec2 uRes;
uniform vec4 uTint;
varying vec2 vUv;
uvec3 pcg3(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
void main() {
  vec2 q = vUv - 0.5;
  // The fisheye: the middle of the picture swells and the edges crowd in.
  // r runs 0 to 1 from the centre to the corner; the source is read at tan(r a) / tan(a).
  vec2 uv = vUv;
  if (uFish > 0.001) {
    vec2 d = q * vec2(uAsp, 1.0);
    float rm = length(vec2(uAsp, 1.0) * 0.5), r = length(d) / rm, a = uFish * 1.25;
    d *= r > 0.0001 ? tan(r * a) / tan(a) / r : a / tan(a);
    uv = d / vec2(uAsp, 1.0) + 0.5;
  }
  // Fat pixels: every block of uPix screen pixels takes the colour at its centre.
  vec2 cell = floor(gl_FragCoord.xy / max(uPix, 1.0));
  if (uPix > 1.0) uv = (cell + 0.5) * uPix / uRes;
  vec3 c = texture2D(tMap, uv).rgb;
  // A freeze frame closes the vignette in.
  c *= 1.0 - dot(q, q) * uVig * (1.0 + 1.6 * uMono);
  // The freeze-frame grade: hard contrast, no colour but a red-warm cast.
  float lum = dot(c, vec3(0.3, 0.55, 0.15));
  // A colour cast over the whole picture: rgb is the cast, a is its strength.
  c = mix(c, c * uTint.rgb, uTint.a);
  // Sepia: old brown film stock, a little bleached, darker at the edges.
  c = mix(c, vec3(1.16, 0.9, 0.62) * pow(lum, 0.9) * 1.1, 0.88 * uSepia) * (1.0 - dot(q, q) * 0.9 * uSepia);
  // The tone breaks into four flat steps, as on a photocopy.
  float tone = smoothstep(0.012, 0.34, lum) * 1.4;
  tone = mix(tone, floor(tone * 4.0 + 0.5) / 4.0, 0.7);
  c = mix(c, vec3(1.0, 0.78, 0.68) * tone, uMono);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec2 gi = floor(gl_FragCoord.xy / max(1.0, uDpr));
  // An integer hash per grain and picture keeps full precision, so no pattern repeats.
  uvec3 gh = pcg3(uvec3(uvec2(gi), uint(uTick)));
  // Box-Muller turns two uniform draws into one true gaussian of unit spread.
  vec2 gu = (vec2(gh.xy >> 8u) + 0.5) / 16777216.0;
  float gr = clamp(sqrt(-2.0 * log(gu.x)) * cos(6.2831853 * gu.y), -4.0, 4.0);
  // A freeze frame is far grainier: the fine grain rises, and a coarse grain of three-pixel clumps joins it.
  uvec3 ch = pcg3(uvec3(uvec2(gi / 3.0), uint(uTick) + 77u));
  vec2 cu = (vec2(ch.xy >> 8u) + 0.5) / 16777216.0;
  float coarse = clamp(sqrt(-2.0 * log(cu.x)) * cos(6.2831853 * cu.y), -3.0, 3.0);
  // Print lines run across the frame.
  float lines = 0.5 + 0.5 * sin(gi.y * 2.0943951);
  gl_FragColor.rgb *= 1.0 - 0.16 * uMono * lines;
  gl_FragColor.rgb = clamp(gl_FragColor.rgb + gr * uGrain * (1.0 + 4.5 * uMono) + coarse * 0.05 * uMono, 0.0, 1.0);
  if (uPix > 1.0) {
    // A small palette: five steps a channel, with a two-by-two dither between steps. No grain.
    // (flat is a GLSL keyword, so the name is raw.)
    vec3 raw = texture2D(tMap, uv).rgb;
    gl_FragColor = vec4(raw, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float bayer = (mod(cell.x, 2.0) * 2.0 + mod(cell.x + cell.y, 2.0)) / 4.0 - 0.375;
    gl_FragColor.rgb = clamp(floor(gl_FragColor.rgb * 5.0 + 0.5 + bayer * 0.4) / 5.0, 0.0, 1.0);
  }
}`;

export const FPS = 24;
// The part of the last picture each new one keeps. 0: no frame blend.
const KEEP = 0;
// Star Chart's grain strength: 0.018 by 0.9.
const GRAIN = 0.0162;

/**
 * @param {THREE.WebGLRenderer} renderer
 * @returns {{ resize: (w: number, h: number, dpr: number) => void, add: (scene: THREE.Scene, camera: THREE.Camera) => void, addPanels: (scene: THREE.Scene, cams: THREE.PerspectiveCamera[]) => void, count: () => number, show: (hold?: boolean) => boolean, reset: () => void, grade: (mono: number) => void, lens: (fish: number) => void, sepia: (v: number) => void, pixel: (size: number) => void, tint: (r: number, g: number, b: number, k: number) => void }}
 */
export function makeFilm(renderer: THREE.WebGLRenderer) {
  const opts = { type: THREE.HalfFloatType, depthBuffer: false };
  // One buffer takes each sub-frame, with MSAA; one holds the sum; two hold this picture and the last.
  const shot = new THREE.WebGLRenderTarget(4, 4, { ...opts, depthBuffer: true, samples: 4 });
  const sum = new THREE.WebGLRenderTarget(4, 4, opts);
  let pic = new THREE.WebGLRenderTarget(4, 4, opts), last = new THREE.WebGLRenderTarget(4, 4, opts);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const stage = new THREE.Scene();
  stage.add(quad);
  const flat = { vertexShader: VERT, depthTest: false, depthWrite: false, toneMapped: false };
  const addMat = new THREE.ShaderMaterial({
    ...flat, fragmentShader: ADD, uniforms: { tMap: { value: shot.texture } }, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
  });
  const blendMat = new THREE.ShaderMaterial({
    ...flat, fragmentShader: BLEND, uniforms: { tSum: { value: sum.texture }, tLast: { value: null }, uInv: { value: 1 }, uKeep: { value: 0 } },
  });
  const outMat = new THREE.ShaderMaterial({
    ...flat, toneMapped: true, fragmentShader: OUT,
    uniforms: { tMap: { value: null }, uVig: { value: 0.55 }, uGrain: { value: GRAIN }, uDpr: { value: 1 }, uTick: { value: 0 }, uMono: { value: 0 }, uFish: { value: 0 }, uAsp: { value: 1 }, uSepia: { value: 0 }, uTint: { value: new THREE.Vector4(1, 1, 1, 0) }, uPix: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
  });
  // n: sub-frames in the sum. fresh: the sum must clear. cut: the last picture is another shot.
  let n = 0, fresh = true, cut = true, tick = 0;
  const pass = (mat: THREE.Material, target: THREE.WebGLRenderTarget | null) => {
    quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(stage, cam);
  };
  return {
    resize(w: number, h: number, dpr: number) {
      for (const t of [shot, sum, pic, last]) t.setSize(w, h);
      outMat.uniforms.uDpr.value = dpr;
      outMat.uniforms.uAsp.value = w / Math.max(1, h);
      outMat.uniforms.uRes.value.set(w, h);
      fresh = true; cut = true; n = 0;
    },
    // Draws the scene once and adds it to the sum.
    add(scene: THREE.Scene, camera: THREE.Camera) {
      if (fresh) {
        renderer.setRenderTarget(sum);
        renderer.setClearColor(0x000000, 1);
        renderer.clear();
        n = 0; fresh = false;
      }
      renderer.setRenderTarget(shot);
      renderer.render(scene, camera);
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      pass(addMat, sum);
      renderer.autoClear = auto;
      renderer.setRenderTarget(null);
      n++;
    },
    // Draws the scene once per camera, side by side in equal columns, and adds it to the sum: the manga panels.
    addPanels(scene: THREE.Scene, cams: THREE.PerspectiveCamera[]) {
      if (fresh) {
        renderer.setRenderTarget(sum);
        renderer.setClearColor(0x000000, 1);
        renderer.clear();
        n = 0; fresh = false;
      }
      const w = shot.width, h = shot.height, k = cams.length;
      shot.scissorTest = true;
      cams.forEach((c, i) => {
        const x0 = Math.round((i * w) / k), x1 = Math.round(((i + 1) * w) / k);
        shot.viewport.set(x0, 0, x1 - x0, h);
        shot.scissor.set(x0, 0, x1 - x0, h);
        c.aspect = (x1 - x0) / h;
        c.updateProjectionMatrix();
        renderer.setRenderTarget(shot);
        renderer.render(scene, c);
      });
      shot.viewport.set(0, 0, w, h);
      shot.scissor.set(0, 0, w, h);
      shot.scissorTest = false;
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      pass(addMat, sum);
      renderer.autoClear = auto;
      renderer.setRenderTarget(null);
      n++;
    },
    // Shows the next picture on the canvas and starts a new sum. False when the sum is empty.
    // hold: the grain keeps its last field, as on a held frame.
    show(hold = false) {
      if (!n) return false;
      blendMat.uniforms.uInv.value = 1 / n;
      blendMat.uniforms.tLast.value = last.texture;
      blendMat.uniforms.uKeep.value = cut ? 0 : KEEP;
      pass(blendMat, pic);
      outMat.uniforms.tMap.value = pic.texture;
      if (!hold) tick++;
      outMat.uniforms.uTick.value = tick % 100000;
      pass(outMat, null);
      [pic, last] = [last, pic];
      fresh = true; cut = false; n = 0;
      return true;
    },
    // How many sub-frames the sum holds.
    count() { return fresh ? 0 : n; },
    // Drops the sum and the last picture: a hard cut must not blend two shots.
    reset() { fresh = true; cut = true; n = 0; },
    // mono: 0 for the plain picture, 1 for the freeze-frame grade.
    grade(mono: number) { outMat.uniforms.uMono.value = mono; },
    // fish: 0 for a straight lens, 1 for a full fisheye.
    lens(fish: number) { outMat.uniforms.uFish.value = fish; },
    // sepia: 0 for full colour, 1 for brown film stock.
    sepia(v: number) { outMat.uniforms.uSepia.value = v; },
    // pixel: the block size in CSS pixels; 0 for a smooth picture.
    pixel(size: number) { outMat.uniforms.uPix.value = size * outMat.uniforms.uDpr.value; },
    // tint: a colour cast; k is its strength, 0 for none.
    tint(r: number, g: number, b: number, k: number) { outMat.uniforms.uTint.value.set(r, g, b, k); },
  };
}
