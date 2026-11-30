// The sky: a dome round the camera with the hour's palette and a cloud layer.
// The dome shows a marched cloud volume; the sea mirrors a flat sheet with the same cover.
import { BackSide, HalfFloatType, LinearFilter, Mesh, RGBAFormat, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, WebGLRenderTarget } from 'three';
import type { Camera, Texture, WebGLRenderer } from 'three';
import { SKY } from '../../../shared/sky.js';

const v3 = () => ({ value: new Vector3() });
// uSFlamePos and uSFlameCol: the two flare flames, for their light on the clouds.
export const skyU = {
  uSSun: v3(), uSZen: v3(), uSMid: v3(), uSBand: v3(), uSAnti: v3(), uSLit: v3(), uSShade: v3(), uSHor: v3(),
  uSStars: { value: 0 }, uSCover: { value: 0.7 }, uST: { value: 0 }, uSLight: { value: 1 },
  uSFlamePos: { value: [new Vector3(), new Vector3()] }, uSFlameCol: { value: [new Vector3(), new Vector3()] },
};
// The cloud layer's base and top, in metres.
const BASE = 900, TOP = 2600;
const f = (n: number) => n.toFixed(1);
// skyColor(dir, octaves) is the sky along a ray from the camera, with a flat cloud sheet.
export const SKYFN = /* glsl */`
uniform vec3 uSSun, uSZen, uSMid, uSBand, uSAnti, uSLit, uSShade, uSHor;
uniform float uSStars, uSCover, uST, uSLight;
uniform vec3 uSFlamePos[2], uSFlameCol[2];
${SKY}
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
  return air * (0.4 + 0.6 * uSCover);
}
vec3 skyColor(vec3 dir, int octaves) {
  vec3 d = normalize(vec3(dir.x, max(dir.y, 0.0), dir.z));
  vec3 c = skyBase(d);
  vec4 cl = skCloudsN(d, uSSun, uST, uSCover, uSLit, uSShade, octaves);
  // A thick deck is dark underneath.
  cl.rgb *= mix(1.0, 0.5, uSCover) * uSLight;
  // A flame lights the cloud base above it; the light stays in a patch over the flare.
  vec3 P = cameraPosition + d * (${f(BASE)} - cameraPosition.y) / max(d.y, 0.03);
  for (int i = 0; i < 2; i++) {
    vec3 q = P - uSFlamePos[i];
    float fall = pow(${f(BASE)} - uSFlamePos[i].y, 2.0) / dot(q, q);
    cl.rgb += uSFlameCol[i] * fall * fall;
  }
  c = mix(c, cl.rgb, cl.a);
  // The sky meets the fog colour at the horizon, so no seam shows.
  return mix(c, uSHor, exp(-d.y * 16.0)) + skyAir(d);
}`;

/* ---------- the cloud volume ---------- */
// A slab of cloud, marched along each view ray. rgb is the light; a is what passes through.
const CLOUD_FS = /* glsl */`
precision highp float;
varying vec3 vDir;
uniform int uSteps;
${SKYFN}
float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) {
  vec3 i = floor(p), u = fract(p);
  u = u * u * (3.0 - 2.0 * u);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), u.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), u.x), u.y),
             mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), u.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), u.x), u.y), u.z);
}
// The cloud's density at a point, 0 to 1. fine adds the small billows.
float cloud(vec3 p, bool fine) {
  float h = (p.y - ${f(BASE)}) / ${f(TOP - BASE)};
  if (h < 0.0 || h > 1.0) return 0.0;
  // The wind carries the layer; cover sets how much sky the cloud takes.
  vec2 q = p.xz * 0.00022 + vec2(uST * 0.0014, uST * 0.0005);
  float cov = skFbm(q, 3) / 0.875;
  float body = cov - mix(0.62, 0.18, uSCover);
  if (body <= 0.0) return 0.0;
  // Thick cloud stands tall; thin cloud stays a low sheet.
  float top = mix(0.25, 1.0, clamp(body * 2.5 * (0.5 + uSCover), 0.0, 1.0));
  float d = body * 4.0 * smoothstep(0.0, 0.1, h) * smoothstep(top, top * 0.55, h);
  if (fine && d > 0.0) {
    vec3 w = p * 0.0016 + vec3(uST * 0.004, 0.0, 0.0);
    d -= (n3(w) * 0.5 + n3(w * 2.7) * 0.3 + n3(w * 7.1) * 0.2) * 0.85 * (0.35 + 0.65 * h);
  }
  return clamp(d, 0.0, 1.0);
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
      vec3 c = mix(shade * (0.25 + 0.6 * h), lit * lining, beer);
      // A flame lights the cloud from below; the base takes most of it.
      for (int k = 0; k < 2; k++) {
        vec3 q = p - uSFlamePos[k];
        float fall = 640000.0 / (dot(q, q) + 160000.0);
        c += uSFlameCol[k] * fall * fall * 8.0 * exp(-h * 3.0);
      }
      // Far cloud fades into the air.
      c = mix(uSHor, c, exp(-t * 0.00007));
      float a = 1.0 - exp(-dn * dt * 0.012);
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
  c = mix(c, uSHor, exp(-d.y * 16.0)) + skyAir(d);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const domeU = { ...skyU, uCloudTex: { value: null as Texture | null }, uRes: { value: new Vector2(1, 1) } };
const cloudU = { ...skyU, uSteps: { value: 32 } };
const dome = new SphereGeometry(20000, 48, 24);
// The dome draws first and writes no depth, so everything else covers it.
export const sky = new Mesh(dome, new ShaderMaterial({
  vertexShader: VS, fragmentShader: FS, uniforms: domeU, side: BackSide, depthTest: false, depthWrite: false,
}));
sky.frustumCulled = false;
sky.renderOrder = -10;

// The march runs at half size in its own target; the dome reads it back.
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
  const w = Math.max(1, Math.round(size.x / 2)), h = Math.max(1, Math.round(size.y / 2));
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
