// The glass: physical materials, and the older shell and lacing shaders.
import * as THREE from 'three';
import { GLASS_RAIN } from '../shared/glassrain.js';
import { WET_GLASS } from '../shared/wetglass.js';
import { NOISE, ROOM, PROF, LAMP_POS } from './room.js';

// Snow globe's recipe: clear transmission, a thick wall, colour dispersion.
// The bowl is a thin shell; the foot and the stem are solid.
// The glass's edge: a faint Fresnel rim, warm toward the key light.
// After Snow globe's shell (snow/index.html, RIM_FS).
const RIM_VS = `
varying vec3 vN, vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const RIM_FS = `
uniform vec3 uCool, uLamp, uKeyD;
uniform float uK, uGYb;
varying vec3 vN, vW;
void main() {
  vec3 V = normalize(cameraPosition - vW), N = normalize(vN);
  float f = pow(clamp(1.0 - abs(dot(N, V)), 0.0, 1.0), 5.0);
  // The rim light belongs to the bowl: on the thin stem it fills the whole width and reads as a glow.
  f *= smoothstep(uGYb - 0.6, uGYb + 0.6, vW.y);
  vec3 c = mix(uCool, uLamp, smoothstep(-0.3, 0.6, dot(N, uKeyD))) * f * uK;
  gl_FragColor = vec4(c, 1.0);
}`;
// uLamp is the toy's shared lamp uniform.
export function rimMaterial(uLamp, uGYb) {
  return new THREE.ShaderMaterial({
    vertexShader: RIM_VS, fragmentShader: RIM_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uCool: { value: new THREE.Vector3(0.55, 0.68, 0.9) }, uLamp, uKeyD: { value: new THREE.Vector3(-0.5, 0.5, 0.72).normalize() }, uK: { value: 0.28 }, uGYb },
  });
}
export function glassMaterials(env, u) {
  const base = {
    color: 0xffffff, metalness: 0, roughness: 0.055, transmission: 1, ior: 2, dispersion: 0,
    specularIntensity: 0.36, envMap: env, envMapIntensity: 1.15,
    attenuationColor: new THREE.Color(0.9, 0.97, 0.94), attenuationDistance: 6,
  };
  // Both faces draw: the far wall refracts and reflects for real, as the near wall does.
  // The thickness is the bowl's lens strength, not the wall's.
  // Values from Tom's Dev tuning, 2026-11-29: a high IOR, a weak lens.
  const shell = new THREE.MeshPhysicalMaterial({ ...base, thickness: 0.1, side: THREE.DoubleSide,
    attenuationColor: new THREE.Color(0.9, 0.95, 0.93), attenuationDistance: 10 });
  // The wall trace's controls, shared by the shell and the foot.
  const trace = { uTrace: { value: 0.48 }, uBehind: { value: 9.1 }, uGtDs: { value: 0.14 }, uRimLoc: { value: 0 }, uEnvCut: { value: 0 }, uEnvSoft: { value: 0.04 } };
  if (u) wetWall(shell, u);
  // The foot and the stem are solid, clear glass.
  const solid = new THREE.MeshPhysicalMaterial({ ...base, thickness: 2, envMapIntensity: 1.02, attenuationDistance: 44 });
  // The studio turn sets where the softboxes lie on the bowl.
  for (const m of [shell, solid]) m.envMapRotation.y = 0;
  if (u) {
    const wet = shell.onBeforeCompile;
    shell.onBeforeCompile = sh => { wet(sh); traceWall(sh, u, trace); };
    solid.customProgramCacheKey = () => 'beer-glass-solid';
    solid.onBeforeCompile = sh => traceWall(sh, u, trace);
  }
  return { shell, solid, trace };
}

// The real wall: each view ray goes through the glass profile, face to face.
// The ray bends where it enters, crosses the glass, and bends where it leaves.
// Then it runs on through the air to the next glass or to uBehind cm.
// The profile texture holds the outer and inner radius and their slopes.
const TRACE = `
const vec2 LAMP_P = vec2(${LAMP_POS[0].toFixed(2)}, ${LAMP_POS[1].toFixed(2)});
uniform sampler2D uGP;
uniform float uGH, uGtYb, uTrace, uBehind, uGtDs, uRimLoc, uEnvCut, uEnvSoft;
vec4 gtProf(float y) { return texture2D(uGP, vec2(y / 26.0, 0.5)); }
// True where a point in the glass frame lies in the glass.
bool gtIn(vec3 p) {
  if (p.y < 0.0 || p.y > uGH) return false;
  vec4 g = gtProf(p.y);
  float r = length(p.xz);
  return r < g.x && r >= g.y;
}
// The glass's outward normal at a surface point.
vec3 gtNormal(vec3 p) {
  if (p.y < 0.03) return vec3(0.0, -1.0, 0.0);
  vec4 g = gtProf(p.y);
  float r = length(p.xz);
  vec3 rh = vec3(p.x, 0.0, p.z) / max(r, 1e-4);
  // Slopes over half a centimetre: the sampled outline has small bumps.
  vec4 s = (gtProf(p.y + uGtDs) - gtProf(max(p.y - uGtDs, 0.0))) / (2.0 * uGtDs);
  // The inner wall faces the bowl; the outer wall faces the room.
  if (g.y > 0.0 && r < 0.5 * (g.x + g.y)) return normalize(-rh + vec3(0.0, s.y, 0.0));
  return normalize(rh - vec3(0.0, s.x, 0.0));
}
bool gtDone = false;
vec3 gtExit, gtDir, gtN;
float gtLen = 0.0, gtAir = 0.0, gtIor = 1.5;
void gtTrace(vec3 n, vec3 v, float ior, mat4 mm) {
  gtDone = true;
  gtIor = ior;
  mat4 inv = inverse(mm);
  vec3 p = (inv * vec4(vWorldPosition, 1.0)).xyz;
  vec3 d = normalize(mat3(inv) * refract(-v, normalize(n), 1.0 / ior));
  // Thin bowl glass takes fine steps; the solid stem takes coarse ones.
  float h = p.y > uGtYb ? 0.05 : 0.1;
  p += d * 0.004;
  gtExit = p; gtDir = d; gtN = -d;
  for (int b = 0; b < 3; b++) {
    vec3 a = p, c = p;
    bool left = false;
    for (int k = 0; k < 80; k++) {
      c = a + d * h;
      if (!gtIn(c)) { left = true; break; }
      a = c;
      gtLen += h;
    }
    if (!left) break;
    for (int k = 0; k < 8; k++) {
      vec3 m = 0.5 * (a + c);
      if (gtIn(m)) a = m; else c = m;
    }
    vec3 N = gtNormal(c);
    gtExit = c; gtDir = d; gtN = N;
    // Light leaves the glass, unless it meets the face too steeply.
    if (dot(refract(d, N, ior), refract(d, N, ior)) > 0.0) break;
    d = reflect(d, N);
    p = a;
  }
  // Into the room, the ray runs uBehind cm.
  // Into the bowl, it runs to the far wall or out of the mouth.
  vec3 t = refract(gtDir, gtN, ior);
  if (dot(t, t) < 1e-6) t = reflect(gtDir, gtN);
  gtAir = uBehind;
  // Out through the underside, the ray meets the table at once.
  if (gtN.y < -0.5) gtAir = 0.02;
  vec4 ge = gtProf(gtExit.y);
  if (ge.y > 0.0 && length(gtExit.xz) < 0.5 * (ge.x + ge.y)) {
    vec3 q = gtExit;
    for (int k = 1; k <= 40; k++) {
      q += t * 0.3;
      // A radius test cannot step over the thin far wall.
      if (q.y > uGH || length(q.xz) >= gtProf(q.y).y) { gtAir = 0.3 * float(k); break; }
    }
  }
}
vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
  vec3 old = getVolumeTransmissionRay0(n, v, thickness, ior, modelMatrix);
  if (uTrace < 0.001) return old;
  if (!gtDone) gtTrace(n, v, ior, modelMatrix);
  // All colours leave at one angle: the wall shows no colour fringes.
  vec3 t = refract(gtDir, gtN, gtIor);
  if (dot(t, t) < 1e-6) t = reflect(gtDir, gtN);
  vec3 end = (modelMatrix * vec4(gtExit + normalize(t) * gtAir, 1.0)).xyz;
  return mix(old, end - vWorldPosition, uTrace);
}
float gtAtt(vec3 ray) { return mix(length(ray), gtLen, uTrace); }
`;
// Puts the wall trace in place of three's one-step transmission ray.
function traceWall(sh, u, trace) {
  sh.uniforms.uGP = u.uGP;
  sh.uniforms.uGH = u.uGH;
  sh.uniforms.uGtYb = u.uGYb;
  Object.assign(sh.uniforms, trace);
  const chunk = THREE.ShaderChunk.transmission_pars_fragment
    .replace('vec3 getVolumeTransmissionRay(', 'vec3 getVolumeTransmissionRay0(')
    .replace('float applyIorToRoughness(', TRACE + '\nfloat applyIorToRoughness(')
    .replaceAll('volumeAttenuation( length( transmissionRay )', 'volumeAttenuation( gtAtt( transmissionRay )');
  sh.fragmentShader = sh.fragmentShader.replace('#include <transmission_pars_fragment>', chunk)
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
// The edge reflects the studio only where a light faces it: a local rim, not a ring.
{
  // A softer read of the studio: its softboxes' honeycomb grids melt into soft panels.
  #if defined( RE_IndirectSpecular ) && defined( USE_ENVMAP )
  radiance = getIBLRadiance(geometryViewDir, geometryNormal, max(material.roughness, uEnvSoft));
  #endif
  vec3 rv = reflect(-geometryViewDir, geometryNormal);
  vec3 kd = normalize((viewMatrix * vec4(-20.0, 18.0, 18.0, 0.0)).xyz);
  vec3 ld = normalize((viewMatrix * vec4(LAMP_P.x, LAMP_P.y, -70.0, 0.0)).xyz);
  float lit = max(smoothstep(0.2, 0.85, dot(rv, kd)), smoothstep(0.2, 0.85, dot(rv, ld)));
  float edge = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 2.0);
  radiance *= mix(1.0, 0.2 + 0.8 * lit, edge * uRimLoc);
  // A dark bar: only the studio's lights reflect; its grey walls do not.
  float lum = dot(radiance, vec3(0.3, 0.59, 0.11));
  if (uEnvCut > 0.001) radiance *= smoothstep(uEnvCut, uEnvCut * 3.0, lum);
}`);
}
// The cold wall below the beer level: fog, beads and runs from the shared wet pane.
// The drops bend the normal, so the real refraction and the studio show them.
function wetWall(mat, u) {
  mat.customProgramCacheKey = () => 'beer-wet-wall';
  mat.onBeforeCompile = sh => {
    for (const k of ['uCold', 'uLevel', 'uGYb', 'uFlow', 'uWetT', 'uLamp', 'uKey']) sh.uniforms[k] = u[k];
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vL;
uniform float uCold, uLevel, uGYb, uFlow, uWetT;
uniform vec3 uLamp, uKey;
${GLASS_RAIN}
${WET_GLASS}
WgPane wgP;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
wgP = WgPane(vec2(0.0), 0.0, 0.0, 0.0, 0.0, 0.0);
float wgWet = uCold * smoothstep(uLevel + 0.9, uLevel - 0.2, vL.y) * smoothstep(uGYb - 1.6, uGYb + 0.3, vL.y);
if (wgWet > 0.003) {
  float wgBeads = smoothstep(0.1, 0.6, uWetT), wgRuns = smoothstep(0.45, 1.0, uWetT);
  vec2 wgPw = vec2(atan(vL.x, vL.z) * max(length(vL.xz), 0.5), vL.y) * 0.01;
  wgP = wgPane(wgPw, 0.5, vec2(0.0, -1.0), uFlow, wgWet * wgBeads, 0.0, 0.55 + 0.45 * wgBeads, wgWet * (0.2 - 0.08 * wgRuns), 0.25 * wgBeads, -1.0);
  if (wgRuns < 0.01) wgP.clear = 0.0;
  // Bend the normal along the wall's arc and its height.
  vec3 wgUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  vec3 wgT = normalize(cross(wgUp, normal)), wgB = cross(normal, wgT);
  normal = normalize(normal - (wgT * wgP.off.x + wgB * wgP.off.y) * 60.0);
  // Fog frosts the wall.
  // A light frost only: a rough wall blurs wide, and smears any bright thing behind it
  // (the bottle's white label) over the whole wet bowl.
  roughnessFactor = mix(roughnessFactor, 0.1, wgP.fog);
}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
// The bowl is a lens, as Snow globe's dome is: it bends the room across its whole body.
// The bend fades at the silhouette, where a flat-screen lens smears the picture.
float wgNdv = abs(dot(normal, normalize(vViewPosition)));
// With no transmission the material has no thickness field.
#ifdef USE_TRANSMISSION
material.thickness *= pow(wgNdv, 0.6);
// A drop is a thick lens.
material.thickness += wgP.cover * 2.5;
#endif`)
      .replace('#include <opaque_fragment>', `outgoingLight *= 1.0 - 0.7 * wgP.rim;
// The wall seen edge-on is dark: a line inside the bright outline.
outgoingLight *= 1.0 - 0.3 * smoothstep(0.5, 0.25, wgNdv) * smoothstep(0.06, 0.2, wgNdv);
outgoingLight += (uLamp * 0.05 + uKey * 0.015) * wgP.fog * 0.9 + (uKey * 2.4 + uLamp * 0.8) * wgP.spec;
#include <opaque_fragment>`);
  };
}

/* ---------- the glass ---------- */
// The glass shell lies over the beer: thin walls bend the scene a little,
// the studio reflects in it, and cold mist blurs it, after the Train ride pane.
export const GLASS_VS = `
varying vec3 vW, vN, vL;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vL = position; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const GLASS_BACK_FS = NOISE + ROOM + PROF + `
uniform vec3 uKey;
varying vec3 vW, vN, vL;
void main() {
  // Only the far half of the wall; the near half is the front pass's.
  if (dot(vW.xz, cameraPosition.xz) > 0.0) discard;
  vec3 v = normalize(cameraPosition - vW), n = -normalize(vN);
  if (dot(n, v) < 0.0) n = -n;
  float edge = 1.0 - max(dot(n, v), 0.0);
  float F = 0.04 + 0.96 * pow(edge, 5.0);
  vec3 col = studio(vW, reflect(-v, n)) * F * 0.35 + uLamp * pow(edge, 7.0) * 0.12;
  // The far lip: a fine line across the back of the rim.
  col += uKey * 0.18 * smoothstep(uGH - 0.2, uGH - 0.02, vL.y);
  gl_FragColor = vec4(col, 1.0);
}`;
// Lacing: foam left on the glass at each old foam line.
// Each ring is a height (cm) and a strength that fades with age.
export const LACE = `
uniform vec4 uLace[6];   // height, strength, age (s), seed
float laceAt(vec2 q) {
  float s = 0.0;
  for (int i = 0; i < 6; i++) {
    vec4 L = uLace[i];
    if (L.y < 0.01) continue;
    float d = q.y - L.x;
    if (d > 0.4 || d < -2.6) continue;
    // The lower edge hangs in scallops; a few drips run further down.
    float scal = 0.55 + 0.25 * abs(sin(q.x * 1.9 + L.w)) + 0.3 * noise(vec2(q.x * 0.5, L.w));
    float drip = scal + 1.1 * smoothstep(0.72, 0.95, noise(vec2(q.x * 0.9, L.w + 9.0))) * smoothstep(0.0, 8.0, L.z);
    float band = smoothstep(-drip - 0.08, -drip + 0.06, d) * smoothstep(0.14, 0.0, d - 0.1 * noise(vec2(q.x * 0.8, L.w + 3.0)));
    // A net of bubble walls; the films between them burst with age.
    vec2 x = q / (0.2 + 0.08 * noise(q * 0.7 + L.w)) + L.w * 7.0;
    vec4 F = voro(x);
    float net = 1.0 - smoothstep(0.05, 0.16, F.y - F.x);
    float film = step(hash(floor(x + F.zw) + L.w), 0.7 - 0.45 * smoothstep(0.0, 30.0, L.z)) * smoothstep(0.75, 0.35, F.x);
    // Large holes open where the sheet tore as the beer fell.
    float holes = smoothstep(0.42, 0.62, fbm(q * vec2(0.55, 1.1) + L.w * 5.0));
    s = max(s, band * L.y * max(net, film * 0.6) * (1.0 - 0.85 * holes));
  }
  return s;
}
`;
export const GLASS_FS = NOISE + ROOM + PROF + GLASS_RAIN + WET_GLASS + LACE + `
uniform sampler2D uScene;
uniform vec2 uRes;
uniform vec3 uKey, uSigma, uFoamCol;
uniform float uLevel, uCold, uFlow, uCmUv, uWetT;
uniform vec4 uMetal;
uniform sampler2D uLogoTex;
uniform vec3 uLogo;     // centre height (cm), width (cm), on or off
uniform vec3 uLogoCol;
varying vec3 vW, vN, vL;
// The scene blurred in a disc: what fog on the glass shows.
vec3 discBlur(vec2 at, float rr) {
  vec3 b = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 12.0) * rr;
    b += texture2D(uScene, at + vec2(cos(a), sin(a) * uRes.x / uRes.y) * r).rgb;
  }
  return b / 12.0;
}
void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
  if (dot(n, v) < 0.0) n = -n;
  vec2 uv = gl_FragCoord.xy / uRes;
  float c = max(dot(n, v), 0.0), edge = 1.0 - c;
  // The foot, stem and base are solid glass; the bowl is a thin wall.
  float solid = 1.0 - smoothstep(-0.05, 0.05, vW.y - uGYb);
  // The thin wall shifts the view a little, most at the silhouette.
  // Solid glass bends it hard; at the edges red and blue part a little.
  vec2 nv = (viewMatrix * vec4(n, 0.0)).xy;
  vec2 off = nv * (0.0015 + 0.014 * pow(edge, 3.0) + 0.06 * solid * (0.3 + edge));
  // Condensation: the shared wet pane, wrapped round the outer wall.
  // p runs along the wall's arc and up its height, in metres.
  float rr = length(vL.xz);
  vec2 pw = vec2(atan(vL.x, vL.z) * max(rr, 0.5), vL.y) * 0.01;
  // Cold beer chills the wall below its level; the head chills it a little.
  float wet = uCold * smoothstep(uLevel + 0.9, uLevel - 0.2, vL.y) * smoothstep(uGYb - 1.6, uGYb + 0.3, vL.y);
  WgPane wg = WgPane(vec2(0.0), 0.0, 0.0, 0.0, 0.0, 0.0);
  if (wet > 0.003) {
    // Fog forms first; beads grow; then runs slip down and wipe tracks.
    float beads = smoothstep(0.1, 0.6, uWetT), runs = smoothstep(0.45, 1.0, uWetT);
    wg = wgPane(pw, 0.5, vec2(0.0, -1.0), uFlow, wet * beads, 0.0, 0.55 + 0.45 * beads, wet * (0.2 - 0.08 * runs), 0.25 * beads, -1.0);
    if (runs < 0.01) wg.clear = 0.0;
    // A drop displaces the view by about four of its radii.
    off -= wg.off * 100.0 * uCmUv * vec2(uRes.y / uRes.x, 1.0);
  }
  float disp = 0.05 + 0.02 * solid;
  vec3 through = vec3(texture2D(uScene, uv - off * (1.0 - disp)).r, texture2D(uScene, uv - off).g, texture2D(uScene, uv - off * (1.0 + disp)).b);
  if (wet > 0.003) {
    vec3 bok = wg.fog > 0.02 ? discBlur(uv - off, 0.014) : through;
    vec3 veil = uLamp * 0.05 + uKey * 0.015;
    vec3 glint = uKey * 2.4 + uLamp * 0.8;
    through = wgView(wg, through, bok, 0.0, vec3(1.0), veil, glint);
  }
  // Seen edge-on the wall bends light away: a narrow dark band inside the silhouette.
  through *= 1.0 - 0.15 * smoothstep(0.75, 0.94, edge) * (1.0 - smoothstep(0.95, 1.0, edge));
  // Thick or grazing glass shows its faint green.
  through *= mix(vec3(1.0), vec3(0.88, 0.95, 0.92), max(solid * 0.35, pow(edge, 4.0) * 0.4));
  // Solid glass is darker at its edges, where light leaves it at a slant.
  through *= 1.0 - 0.25 * solid * smoothstep(0.3, 0.9, edge);
  // Light trapped in solid glass glows at its edges.
  // Clear solid glass: a light lift, and the stem squeezes the lamp into a centre streak.
  through += uLamp * solid * (0.03 + 0.04 * pow(edge, 3.0));
  float stem = solid * step(1.2, vL.y) * pow(c, 5.0);
  through += uLamp * stem * 0.3;
  // The thick base pipes light down from the beer above it.
  float piped = solid * step(uGYb + 0.3, uLevel) * smoothstep(uGYb - 2.0, uGYb, vW.y);
  through += uLamp * exp(-uSigma * 2.5) * 0.35 * piped * (0.6 + 0.4 * c);
  // Lacing on the inner wall, above the beer: lit foam, backlit by the lamp.
  if ((1.0 - solid) > 0.5 && vL.y > uLevel + 0.05) {
    float la = laceAt(vec2(atan(vL.x, vL.z) * max(rr, 0.5), vL.y));
    vec3 lc = uFoamCol * (0.16 + 0.3 * max(dot(n, normalize(KEY_DIR)), 0.0)) + uLamp * uFoamCol * 0.22;
    through = mix(through, lc, la * 0.85);
  }
  float F = 0.04 + 0.96 * pow(edge, 5.0);
  vec3 col = through * (1.0 - F) + studio(vW, reflect(-v, n)) * F;
  // The silhouette catches the backlight as a fine bright line.
  col += uLamp * pow(edge, 7.0) * 0.22;
  // A soft warm rim light wraps the bowl.
  col += uLamp * 0.1 * pow(edge, 3.0) * (1.0 - solid);
  // The inner wall shows as a second faint line inside the silhouette.
  float inner = smoothstep(0.8, 0.85, edge) * (1.0 - smoothstep(0.87, 0.91, edge)) * (1.0 - solid);
  col += (through * 0.5 + uLamp * 0.04) * inner;
  // The lip is a rounded bead: a crisp highlight on top, a darker band just under it.
  // The printed logo wraps the glass: u runs along the wall's arc, v up its height.
  if (uLogo.z > 0.5 && vL.z > 0.0) {
    float arc = atan(vL.x, vL.z) * length(vL.xz);
    vec2 q = vec2(arc / uLogo.y + 0.5, (vL.y - uLogo.x) / (uLogo.y * 0.5) + 0.5);
    if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
      float a = texture2D(uLogoTex, q).a;
      // Ceramic print: matt ink, lit by the key, glowing a little with the lamp behind.
      float diff = 0.3 + 0.7 * max(dot(n, normalize(KEY_DIR)), 0.0);
      vec3 ink = uLogoCol * (0.1 + 0.7 * diff) + uLamp * uLogoCol * 0.12;
      col = mix(col, ink, a * 0.9);
    }
  }
  // A silver or gold rim: a band of metal, lit by the key and the lamp.
  if (uMetal.a > 0.5) {
    float band = smoothstep(uGH - 0.42, uGH - 0.36, vL.y);
    vec3 mt = uMetal.rgb * (0.1 + studio(vW, reflect(-v, n)) * 0.7 + uLamp * 0.25 * pow(edge, 2.0) + uKey * 0.12);
    col = mix(col, mt, band * 0.92);
  }
  float lipTop = smoothstep(uGH - 0.12, uGH - 0.02, vL.y);
  float lipBand = smoothstep(uGH - 0.32, uGH - 0.2, vL.y) * (1.0 - smoothstep(uGH - 0.16, uGH - 0.1, vL.y));
  col *= 1.0 - 0.25 * lipBand;
  col += (uKey * 0.9 + uLamp * 0.3) * lipTop * (0.5 + 0.5 * edge);
  // A faint stem-and-foot sparkle where the solid glass catches the key light.
  col += uKey * 0.25 * solid * pow(max(dot(reflect(-v, n), normalize(KEY_DIR)), 0.0), 30.0);
  // The foot's rounded rim catches the lamp as a soft line.
  // The foot's outer edge: a bright ring where the disc ends.
  float footR = max(gp(0.1).x, gp(0.4).x);
  float fr = footR - length(vL.xz);
  float rimFoot = solid * step(vL.y, 1.1) * smoothstep(0.16, 0.04, fr) * smoothstep(-0.02, 0.03, fr);
  col += (uLamp * 0.3 + uKey * 0.25) * rimFoot;
  gl_FragColor = vec4(safe(col), 1.0);
}`;

// The print and the metal rim band: ink on the outer wall, facing the viewer.
const PRINT_FS = `
uniform sampler2D uLogoTex;
uniform vec3 uLogo, uLogoCol, uLamp, uKey;
uniform vec4 uMetal;
uniform float uGH;
varying vec3 vW, vN, vL;
const vec3 KEY = vec3(-0.5, 0.5, 0.72);
void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW), k = normalize(KEY);
  float a = 0.0;
  vec3 col = vec3(0.0);
  if (uLogo.z > 0.5 && vL.z > 0.0) {
    float arc = atan(vL.x, vL.z) * length(vL.xz);
    vec2 q = vec2(arc / uLogo.y + 0.5, (vL.y - uLogo.x) / (uLogo.y * 0.5) + 0.5);
    if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
      a = texture2D(uLogoTex, q).a * 0.9;
      float diff = 0.3 + 0.7 * max(dot(n, k), 0.0);
      col = uLogoCol * (0.1 + 0.7 * diff) + uLamp * uLogoCol * 0.12;
      // A z of 3 marks a full-colour print: the art's own colours.
      if (uLogo.z > 2.5) {
        vec4 t = texture2D(uLogoTex, q);
        col = pow(t.rgb, vec3(2.2)) * (0.15 + 0.75 * diff) + uLamp * 0.04;
        a = t.a * 0.95;
      }
      // A z of 2 marks a metal print: the badge mesh draws it.
      else if (uLogo.z > 1.5) a = 0.0;
    }
  }
  if (uMetal.a > 0.5) {
    float band = smoothstep(uGH - 0.42, uGH - 0.36, vL.y);
    float edge = 1.0 - max(dot(n, v), 0.0);
    float glint = pow(max(dot(reflect(-v, n), k), 0.0), 24.0);
    vec3 mt = uMetal.rgb * (0.18 + 0.5 * max(dot(n, k), 0.0) + uKey * 1.6 * glint + uLamp * 0.25 * edge * edge);
    col = mix(col, mt, band);
    a = max(a, band);
  }
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
}`;
// Lacing: foam left on the inner wall above the beer.
const LACE_FS = NOISE + LACE + `
uniform vec3 uFoamCol, uLamp;
uniform float uLevel;
varying vec3 vW, vN, vL;
const vec3 KEY = vec3(-0.5, 0.5, 0.72);
void main() {
  if (vL.y < uLevel + 0.05) discard;
  float rr = length(vL.xz);
  float la = laceAt(vec2(atan(vL.x, vL.z) * max(rr, 0.5), vL.y)) * 0.85;
  if (la < 0.004) discard;
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
  if (dot(n, v) < 0.0) n = -n;
  vec3 lc = uFoamCol * (0.16 + 0.3 * max(dot(n, normalize(KEY)), 0.0)) + uLamp * uFoamCol * 0.22;
  gl_FragColor = vec4(lc, la);
}`;
// A metal print: lacquered metal, lit by the lights and the studio map.
// Metal keeps its colour in its reflections; the clear coat adds the gloss.
export function badgeMaterial(env, u) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.08,
    envMap: env, envMapIntensity: 0.75, transparent: true, depthWrite: false });
  m.envMapRotation.y = -0.4;
  m.customProgramCacheKey = () => 'beer-badge';
  // Bump height: the raised print's strength, in cm.
  m.userData.bump = { value: 0.008 };
  // The dark border: its width in cm, and its colour against the letters.
  m.userData.edge = { value: 0.05 };
  m.userData.edgeK = { value: 0.12 };
  m.onBeforeCompile = sh => {
    for (const k of ['uLogoTex', 'uLogo', 'uLogoCol']) sh.uniforms[k] = u[k];
    sh.uniforms.uLogoBump = m.userData.bump;
    sh.uniforms.uLogoEdge = m.userData.edge;
    sh.uniforms.uLogoEdgeK = m.userData.edgeK;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uLogoTex;\nuniform vec3 uLogo, uLogoCol;\nuniform float uLogoBump, uLogoEdge, uLogoEdgeK;\nvarying vec3 vL;')
      .replace('#include <color_fragment>', `#include <color_fragment>
// The print wraps the wall: u runs along the arc, v up the height.
float lgA = 0.0, lgH = 0.0, lgB = 0.0;
if (vL.z > 0.0) {
  vec2 q = vec2(atan(vL.x, vL.z) * length(vL.xz) / uLogo.y + 0.5, (vL.y - uLogo.x) / (uLogo.y * 0.5) + 0.5);
  if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
    lgA = texture2D(uLogoTex, q).a;
    // A blurred read is the print's height: a soft raised edge.
    lgH = texture2D(uLogoTex, q, 2.5).a;
    // The border: the mask grown by uLogoEdge cm, less the letters.
    float grown = 0.0;
    vec2 e = uLogoEdge * vec2(1.0, 2.0) / uLogo.y;
    for (int i = 0; i < 12; i++) {
      float t = float(i) * 0.5236;
      grown = max(grown, texture2D(uLogoTex, q + vec2(cos(t), sin(t)) * e).a);
    }
    lgB = clamp(grown - lgA, 0.0, 1.0);
    lgH = max(lgH, grown * 0.6);
  }
  // The box edges fade out, so no filter edge shows as a line.
  float box = smoothstep(0.0, 0.04, q.y) * smoothstep(1.0, 0.96, q.y) * smoothstep(0.0, 0.02, q.x) * smoothstep(1.0, 0.98, q.x);
  lgA *= box;
  lgB *= box;
}
float lgT = max(lgA, lgA + lgB);
if (lgT < 0.004) discard;
float lgBf = lgB / lgT;
// The border is a darker, rougher metal.
diffuseColor = vec4(mix(uLogoCol, uLogoCol * uLogoEdgeK, lgBf), lgT);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.55, lgBf);`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
// The border has no lacquer: its reflections stay dark.
material.clearcoat *= 1.0 - lgBf;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
// The print stands a little proud of the glass: its edges bend the normal.
{
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec2 dh = vec2(dFdx(lgH), dFdy(lgH)) * uLogoBump;
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1);
  normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2));
}`)
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>
// The lacquer follows the raised print.
clearcoatNormal = normal;`)
      .replace('#include <opaque_fragment>', `// Bright studio light keeps the metal's hue: the colour scales, not to white.
float lgM = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
if (lgM > 0.9) outgoingLight *= 0.9 / lgM;
#include <opaque_fragment>`);
  };
  return m;
}
// u is the toy's glass uniform set.
export function decalMaterials(u) {
  const base = { vertexShader: GLASS_VS, transparent: true, depthWrite: false, uniforms: u };
  return {
    print: new THREE.ShaderMaterial({ ...base, fragmentShader: PRINT_FS }),
    lace: new THREE.ShaderMaterial({ ...base, fragmentShader: LACE_FS, side: THREE.DoubleSide }),
  };
}
