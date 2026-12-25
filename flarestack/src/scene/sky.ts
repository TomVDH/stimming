// The sky: a dome round the camera with the hour's palette and a cloud layer.
// The dome shows a marched cloud volume; the sea mirrors a flat sheet with the same cover.
import { BackSide, HalfFloatType, LinearFilter, Mesh, RGBAFormat, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, WebGLRenderTarget } from 'three';
import type { Camera, Texture, WebGLRenderer } from 'three';
import { SKY } from '../../../shared/sky.js';
import * as THREE from 'three';
import { volTex } from '../../../shared/volnoise.js';

const v3 = () => ({ value: new Vector3() });
// uST is the sky's clock. uSGo is how far the wind has carried the clouds, in metres; uSSheet is the flat sheet's clock.
// uSFlamePos and uSFlameCol: the two flare flames, for their light on the clouds.
export const skyU = {
  uSSun: v3(), uSZen: v3(), uSMid: v3(), uSBand: v3(), uSAnti: v3(), uSLit: v3(), uSShade: v3(), uSHor: v3(),
  uSStars: { value: 0 }, uSCover: { value: 0.7 }, uST: { value: 0 }, uSSheet: { value: 0 }, uSGo: { value: new Vector2() }, uSLight: { value: 1 },
  uSFlamePos: { value: [new Vector3(), new Vector3()] }, uSFlameCol: { value: [new Vector3(), new Vector3()] },
  // uSBoltPos and uSBoltCol: the lightning flash, for its light inside the cloud.
  uSBoltPos: v3(), uSBoltCol: v3(),
  // uSHazeCol: the blast's light in the haze, round flame slot 1.
  uSHazeCol: v3(),
  // uSFogD and uSFogH: the fog layer's density per metre and its height, from weather().
  uSFogD: { value: 0 }, uSFogH: { value: 200 },
};
// The cloud layer's base and top, in metres.
export const BASE = 900;
const TOP = 2600;
const f = (n: number) => n.toFixed(1);
// skyColor(dir, octaves) is the sky along a ray from the camera, with a flat cloud sheet.
export const SKYFN = /* glsl */`
uniform vec3 uSSun, uSZen, uSMid, uSBand, uSAnti, uSLit, uSShade, uSHor;
uniform float uSStars, uSCover, uST, uSSheet, uSLight;
uniform vec2 uSGo;
uniform vec3 uSFlamePos[2], uSFlameCol[2];
uniform vec3 uSBoltPos, uSBoltCol, uSHazeCol;
uniform float uSFogD, uSFogH;
${SKY}
// The fog layer's share along a view ray, out to 20 km.
float skyFog(vec3 d) { return skHaze(cameraPosition, cameraPosition + d * 20000.0, uSFogD, uSFogH); }
// The sky behind the clouds.
vec3 skyBase(vec3 d) {
  vec3 c = skSky(d, uSSun, uSZen, uSMid, uSBand, uSAnti, uSStars * (1.0 - uSCover), uST);
  // An overcast sky loses its colour.
  return mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))) * 0.6, uSCover * 0.7);
}
// Wet air round each flame scatters its light: a tight core and a wide halo.
vec3 skyAir(vec3 d) {
  vec3 air = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    vec3 to = uSFlamePos[i] - cameraPosition;
    float near = max(dot(d, normalize(to)), 0.0);
    air += uSFlameCol[i] * (pow(near, 400.0) * 1.2 + pow(near, 60.0) * 0.12) * min(1.0, 900.0 / length(to));
  }
  // The blast lights the haze: a wide glow round it that fills the sky, thickest low down.
  float nb = max(dot(d, normalize(uSFlamePos[1] - cameraPosition)), 0.0);
  air += uSHazeCol * (pow(nb, 24.0) * 0.6 + pow(nb, 4.0) * 0.3 + 0.08) * (0.35 + 0.65 * exp(-max(d.y, 0.0) * 8.0));
  return air * (0.4 + 0.6 * uSCover);
}
vec3 skyColor(vec3 dir, int octaves) {
  vec3 d = normalize(vec3(dir.x, max(dir.y, 0.0), dir.z));
  vec3 c = skyBase(d);
  vec4 cl = skCloudsN(d, uSSun, uSSheet, uSCover, uSLit, uSShade, octaves);
  // A thick deck is dark underneath.
  cl.rgb *= mix(1.0, 0.5, uSCover) * uSLight;
  // A flame lights the cloud base above it; the light stays in a patch over the flare.
  vec3 P = cameraPosition + d * (${f(BASE)} - cameraPosition.y) / max(d.y, 0.03);
  for (int i = 0; i < 2; i++) {
    vec3 q = P - uSFlamePos[i];
    float fall = pow(${f(BASE)} - uSFlamePos[i].y, 2.0) / dot(q, q);
    cl.rgb += uSFlameCol[i] * fall * fall;
  }
  // A lightning flash lights a wide patch of the deck.
  vec3 lq = P - uSBoltPos;
  cl.rgb += uSBoltCol * 2250000.0 / (dot(lq, lq) + 2250000.0);
  c = mix(c, cl.rgb, cl.a);
  // The sky meets the fog colour at the horizon, so no seam shows.
  c = mix(c, uSHor, exp(-d.y * 16.0));
  return mix(c, uSHor, skyFog(d)) + skyAir(d);
}`;

// fogT(P): the light that gets through the fog layer from P to the eye, 0 to 1.
// It averages the layer's density at the two ends.
export const FOGT = /* glsl */`
uniform float uSFogD, uSFogH;
float fogT(vec3 P) {
  float h0 = max(cameraPosition.y, 0.0), h1 = max(P.y, 0.0);
  return exp(-length(P - cameraPosition) * uSFogD * 0.5 * (exp(-h0 / uSFogH) + exp(-h1 / uSFogH)));
}`;

/* ---------- the cloud volume ---------- */
// A slab of cloud, marched along each view ray. rgb is the light; a is what passes through.
const CLOUD_FS = /* glsl */`
precision highp float;
precision highp sampler3D;
varying vec3 vDir;
uniform int uSteps;
uniform sampler3D uVol;
${SKYFN}
// The cloud's density at a point, 0 to 1. fine carves the small billows.
// The shape comes from the baked Perlin-Worley volume, so every cloud has round, hard heads.
float cloud(vec3 p, bool fine) {
  float h = (p.y - ${f(BASE)}) / ${f(TOP - BASE)};
  if (h < 0.0 || h > 1.0) return 0.0;
  // The wind carries the layer.
  p.xz -= uSGo;
  vec3 w = p / 5200.0;
  // A slow, wide map makes some sky thick and some thin.
  float wide = skFbm(p.xz * 0.00007, 2) / 0.75;
  float cov = clamp(uSCover * 1.05 + (wide - 0.5) * 0.5, 0.0, 1.0);
  // Thick cloud stands tall; thin cloud stays a low sheet. The base is flat.
  float top = mix(0.3, 1.0, clamp(cov * 1.2 - 0.2 + (wide - 0.5), 0.0, 1.0));
  float prof = smoothstep(0.0, 0.07, h) * smoothstep(top, top * 0.45, h);
  // The noise sits high, so the cut runs from 0.85 for thin sky to 0.35 for a full deck.
  float cut = mix(0.85, 0.35, cov);
  float d = clamp((texture(uVol, w).r * prof - cut) / (1.0 - cut) * 2.2, 0.0, 1.0);
  if (fine && d > 0.0) {
    // Fine Worley cells eat the edges, most of all near the top.
    float e = (1.0 - texture(uVol, w * 5.3 + vec3(uST * 0.0015, 0.0, 0.0)).g) * mix(0.25, 0.5, h);
    d = clamp((d - e) / (1.0 - e), 0.0, 1.0);
  }
  return d;
}
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec3 d = normalize(vDir);
  if (d.y < 0.012) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float t0 = (${f(BASE)} - cameraPosition.y) / d.y, t1 = min((${f(TOP)} - cameraPosition.y) / d.y, t0 + 11000.0);
  float dt = (t1 - t0) / float(uSteps), t = t0 + dt * dither(gl_FragCoord.xy);
  // More light comes through toward the sun: the silver lining.
  float toSun = max(dot(d, uSSun), 0.0), lining = 1.0 + 2.5 * pow(toSun, 8.0);
  vec3 lit = uSLit * mix(1.0, 0.6, uSCover) * uSLight, shade = uSShade * mix(1.0, 0.45, uSCover) * uSLight;
  vec3 col = vec3(0.0);
  float T = 1.0;
  for (int i = 0; i < 40; i++) {
    if (i >= uSteps || T < 0.02) break;
    vec3 p = cameraPosition + d * t;
    float dn = cloud(p, true);
    if (dn > 0.001) {
      // Three steps toward the key light say how much cloud shades this point.
      float sh = cloud(p + uSSun * 120.0, false) + cloud(p + uSSun * 320.0, false) * 1.5 + cloud(p + uSSun * 700.0, false) * 2.0;
      float h = (p.y - ${f(BASE)}) / ${f(TOP - BASE)};
      float beer = exp(-sh * 1.3) * (1.0 - exp(-dn * 4.0 - 0.3));
      // Thin cloud overhead lets the sky's light down: the base is bright there, dark under thick cloud.
      float leak = exp(-cloud(p + vec3(0.0, 260.0, 0.0), false) * 2.4);
      vec3 c = mix(shade * (0.18 + 0.5 * h + 0.55 * leak), lit * lining, beer);
      // A flame lights the cloud from below; the base takes most of it.
      for (int k = 0; k < 2; k++) {
        vec3 q = p - uSFlamePos[k];
        // The cap keeps a light close under the base from a hot band; a rig flare stays under it.
        float fall = min(640000.0 / (dot(q, q) + 160000.0), 1.0);
        c += uSFlameCol[k] * fall * fall * 8.0 * exp(-h * 3.0);
      }
      // Lightning lights the cloud from inside: a soft ball of light, a kilometre wide.
      vec3 lq = p - uSBoltPos;
      c += uSBoltCol * 1440000.0 / (dot(lq, lq) + 1440000.0);
      // Far cloud fades into the air.
      c = mix(uSHor, c, exp(-t * 0.00007));
      float a = 1.0 - exp(-dn * dt * 0.02);
      col += T * a * c;
      T *= 1.0 - a;
    }
    t += dt;
  }
  gl_FragColor = vec4(col, T);
}`;
const VS = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
}`;
const FS = /* glsl */`
precision highp float;
varying vec3 vDir;
uniform sampler2D uCloudTex;
uniform vec2 uRes;
${SKYFN}
void main() {
  vec3 d = normalize(vec3(vDir.x, max(vDir.y, 0.0), vDir.z));
  vec4 cl = texture2D(uCloudTex, gl_FragCoord.xy / uRes);
  vec3 c = skyBase(d) * cl.a + cl.rgb;
  // The sky meets the fog colour at the horizon, so no seam shows.
  c = mix(c, uSHor, exp(-d.y * 16.0));
  c = mix(c, uSHor, skyFog(d)) + skyAir(d);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const domeU = { ...skyU, uCloudTex: { value: null as Texture | null }, uRes: { value: new Vector2(1, 1) } };
const cloudU = { ...skyU, uSteps: { value: 40 }, uVol: { value: null as Texture | null } };
const dome = new SphereGeometry(20000, 48, 24);
// The dome draws first and writes no depth, so everything else covers it.
export const sky = new Mesh(dome, new ShaderMaterial({
  vertexShader: VS, fragmentShader: FS, uniforms: domeU, side: BackSide, depthTest: false, depthWrite: false,
}));
sky.frustumCulled = false;
sky.renderOrder = -10;

// The march runs in its own target; the dome reads it back.
const cloudMesh = new Mesh(dome, new ShaderMaterial({
  vertexShader: VS, fragmentShader: CLOUD_FS, uniforms: cloudU, side: BackSide, depthTest: false, depthWrite: false,
}));
cloudMesh.frustumCulled = false;
const cloudScene = new Scene();
cloudScene.add(cloudMesh);
let target: WebGLRenderTarget | null = null;
const size = new Vector2();
// Draws the cloud volume for this frame; call it before the scene draws.
export function renderClouds(renderer: WebGLRenderer, camera: Camera) {
  renderer.getDrawingBufferSize(size);
  // The march draws at two thirds of the frame, so the billows keep their edges.
  if (!cloudU.uVol.value) cloudU.uVol.value = volTex(THREE, renderer);
  const w = Math.max(1, Math.round(size.x * 0.66)), h = Math.max(1, Math.round(size.y * 0.66));
  if (!target || target.width !== w || target.height !== h) {
    target?.dispose();
    target = new WebGLRenderTarget(w, h, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
    domeU.uCloudTex.value = target.texture;
  }
  domeU.uRes.value.copy(size);
  const keep = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(cloudScene, camera);
  renderer.setRenderTarget(keep);
}
