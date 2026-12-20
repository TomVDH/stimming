// The city: Edge City, or the Megacity to compare, drawn in Albedo's white daylight.
// Both share the Megacity's night shader; this file swaps in a day one.
import { DoubleSide, FrontSide, Mesh, ShaderMaterial, UniformsLib, UniformsUtils } from 'three';
import type { Group } from 'three';
import { makeMegacity } from '../../shared/megacity/city.js';
import { makeEdgeCity } from '../../shared/edgecity/city.js';
import { SHADE_GLSL } from '../../shared/clouddeck.js';
import { landGeometry, onIsland } from './island.ts';
import { U } from './setup.ts';
import { deck } from './sky.ts';

const FS = /* glsl */`
uniform vec3 uFogC, uSky, uCam, uKeyD, uKeyC, uBounce, uGlass;
uniform float uHaze, uAccent, uLampK, uFogD, uFogH;
uniform vec3 uFogL;
varying vec3 vP;
varying vec3 vN;
varying float vUp;
varying vec4 vCol;
varying vec3 vInfo;
${SHADE_GLSL}
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  #include <packing>
  #include <shadowmap_pars_fragment>
  uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
#endif
const vec3 SODIUM = vec3(1.0, 0.5, 0.14);
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float kind = floor(vCol.a * 4.05 + 0.5);
  // A lamp shows only once lit; by day a swollen far lamp reads as a grey dot.
  bool lamp = kind > 2.5 && kind < 3.5;
  if (lamp && uLampK < 0.05) discard;
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), V = normalize(uCam - vP);
  // Cloud shadow takes the sun, and the bounce from the shaded streets round it.
  float sh = cdShade(vP, uKeyD);
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow light = directionalLightShadows[0];
    vec4 coord = directionalShadowMatrix[0] * vec4(vP + N * light.shadowNormalBias, 1.0);
    sh *= getShadow(directionalShadowMap[0], light.shadowMapSize, light.shadowIntensity, light.shadowBias, light.shadowRadius, coord);
  #endif
  vec3 lit = uKeyC * max(dot(N, uKeyD), 0.0) * sh + uSky * (0.6 + 0.4 * N.y) + uBounce * (0.5 - 0.5 * N.y) * mix(0.55, 1.0, sh);
  // Every part goes white; the bench colour keeps a faint tone.
  float tone = dot(vCol.rgb, vec3(0.299, 0.587, 0.114));
  vec3 c = mix(vec3(0.76), vec3(0.9), smoothstep(0.1, 0.7, tone)) * lit;
  // Accents: two building tones in eleven take a strong flat colour.
  // Red, orange, blue and yellow, as in a white city of running routes.
  // White parts carry the tone in red, glass in green.
  float t = floor((kind < 0.5 ? vCol.r : vCol.g) * 255.0 + 0.5), m = mod(t, 11.0);
  bool accent = uAccent > 0.5 && kind < 1.5 && t > 200.0 && (m < 0.5 || abs(m - 6.0) < 0.5);
  float k = mod(t / 11.0, 4.0);
  vec3 acc = k < 0.5 ? vec3(0.95, 0.5, 0.12) : k < 1.5 ? vec3(0.2, 0.5, 0.9) : k < 2.5 ? vec3(1.0, 0.72, 0.1) : vec3(0.86, 0.2, 0.14);
  // A shaded face takes half the sky's blue, so a yellow stays yellow.
  if (accent) c = acc * mix(vec3(dot(lit, vec3(0.3, 0.59, 0.11))), lit, 0.5);
  // At night the streets light the lower walls; the glow fades with height.
  vec3 em = SODIUM * uLampK * 0.05 * exp(-max(vP.y - 3.0, 0.0) / 40.0) * (1.0 - max(N.y, 0.0));
  if (lamp) {
    // A far lamp keeps a floor of light, so it reads as a point.
    c = vec3(0.0);
    em = SODIUM * 3.0 * uLampK * max(vInfo.x * vInfo.x, 0.22);
  } else if (kind > 3.5) {
    // A street: pale concrete and a white dashed line.
    float dash = step(abs(vInfo.y), 0.3) * step(fract(vInfo.z / 14.0), 0.4);
    c = mix(vec3(0.55), vec3(0.88), dash) * lit;
    // At night a sodium pool lies under each lamp, 30 m apart.
    float off = (fract(vInfo.z / 30.0) - 0.5) * 30.0;
    em = SODIUM * uLampK * (0.04 + 0.3 * exp(-off * off / 45.0));
  } else if (kind > 1.5) {
    // Sheeting: white cloth; each slab edge draws a faint line.
    c = vec3(0.86) * lit * (0.9 + 0.1 * step(0.14, fract(vP.y / 3.6)));
  } else if (kind > 0.5 && abs(vUp) < 0.5) {
    // Glass: ribbon windows take the sky; the bands between stay white.
    // Edge City's full glazing (red byte 2) keeps only thin mullions and floor lines.
    bool glazed = floor(vCol.r * 255.0 + 0.5) == 2.0;
    vec2 g = vec2(vInfo.y / (glazed ? 1.5 : 3.0), vInfo.z / 3.6), f = fract(g), fw = fwidth(g);
    float pane = glazed ? step(0.05, f.x) * step(f.x, 0.95) * step(0.08, f.y) * step(f.y, 0.96) : step(0.04, f.x) * step(f.x, 0.96) * step(0.42, f.y) * step(f.y, 0.88);
    // Far off, the grid goes to its mean.
    pane = mix(glazed ? 0.8 : 0.42, pane, clamp(1.6 - max(fw.x, fw.y) * 2.4, 0.0, 1.0));
    vec3 R = reflect(-V, N);
    float fres = 0.12 + 0.88 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
    vec3 glass = mix(uFogC, uGlass, smoothstep(0.0, 0.5, R.y)) * vec3(0.86, 0.96, 1.0) * mix(0.55, 1.0, fres);
    // Accent glass is tinted through; a low angle shows a grey glint.
    // A blue glint would turn a yellow pane green.
    if (accent) glass = mix(acc * mix(0.5, 0.9, fres), vec3(dot(glass, vec3(0.3, 0.59, 0.11))), fres * 0.6);
    // At night the glass shows dark rooms more than the haze, so lit rooms stand out.
    glass *= mix(1.0, 0.4, uLampK);
    c = mix(c, glass, pane);
    // At night a hash lights a share of rooms, 3 m wide and one floor high.
    // The share differs by building; seven rooms in eight glow warm, after Tarp wrap.
    // A deep warm holds its colour through the haze; Tarp wrap's peach goes pale.
    vec2 rg = vec2(vInfo.y / 3.0, vInfo.z / 3.6), rw = fwidth(rg);
    float r = h2(floor(rg) + vCol.g * 31.0), share = 0.06 + 0.14 * h2(vec2(t, 7.0));
    vec3 room = mix(vec3(1.0, 0.56, 0.2), vec3(0.62, 0.8, 1.0), step(0.875, fract(r * 7.3)));
    // Far rooms stay points of light up to three rooms a pixel; the city stands still, so they do not shimmer.
    float fine = clamp(4.0 - max(rw.x, rw.y), 0.0, 1.0);
    em += room * 0.95 * uLampK * mix(share * 0.6, step(1.0 - share, r) * mix(0.6, pane, fine), fine);
  }
  // Haze thins with height, so a high roof stands clear.
  float H = 600.0, dh = vP.y - uCam.y;
  float dense = abs(dh) > 1.0 ? H * (exp(-uCam.y / H) - exp(-vP.y / H)) / dh : exp(-uCam.y / H);
  float fog = 1.0 - exp(-uHaze * length(vP - uCam) * dense);
  // Lights shine through the haze better than lit walls do.
  vec3 col = mix(c, uFogC, fog) + em * (1.0 - fog * 0.8);
  // The fog layer lies low: a tall tower stands out of it.
  float Hf = uFogH, df = abs(dh) > 1.0 ? Hf * (exp(-uCam.y / Hf) - exp(-vP.y / Hf)) / dh : exp(-uCam.y / Hf);
  col = mix(col, uFogL, 1.0 - exp(-uFogD * length(vP - uCam) * df));
  // A swollen strut fades toward the haze behind it; a lamp keeps its floor.
  gl_FragColor = vec4(mix(uFogC, col, lamp ? 1.0 : vInfo.x), 1.0);
}`;

// Builds the city on the island, and the land under it.
// Edge City lines central Singapore's streets (Tom, 2026-12-06: "a street plan from singapore").
// The Megacity keeps its giants; its near district lies under water.
// free() releases this build's geometry and materials.
export function makeCity(edge: boolean, streets?: number[][]): { group: Group, free: () => void } {
  const kept: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(o: T) => { kept.push(o); return o; };
  // Edge City's main core stands 10 degrees right of the fan's axis, 6.5 km out; a lower one stands farther right.
  // The megastructures stand inside the frame of a wide screen.
  const city = edge
    ? makeEdgeCity(U, keep, { seed: 2207, land: onIsland, cores: [[6400, 1100, 1500, 1000], [8200, 4600, 1300, 560]], megas: 4, megaCone: [-0.3, 0.55], streets })
    : makeMegacity(U, keep, { districts: ['mid', 'tower', 'down', 'giant'], props: false, seed: 90210, land: onIsland });
  const meshes: Mesh[] = [];
  city.group.traverse(o => { if (o instanceof Mesh) meshes.push(o); });
  // The day material keeps the city's vertex shader and its uniform objects.
  const night = meshes[0].material as ShaderMaterial;
  // Accents read Edge City's tones; the Megacity's colours mean other things.
  const uniforms = { ...UniformsUtils.clone(UniformsLib.lights), ...city.u, ...U, ...deck.shadeU, uAccent: { value: edge ? 1 : 0 } };
  const material = { vertexShader: night.vertexShader, fragmentShader: FS, uniforms, lights: true };
  const mat = keep(new ShaderMaterial({ ...material, side: DoubleSide }));
  for (const m of meshes) { m.material = mat; m.castShadow = m.receiveShadow = true; }
  // The land is one-sided: the mirror, seen from below the water, never shows its underside.
  const landMat = keep(new ShaderMaterial({ ...material, side: FrontSide }));
  for (const g of landGeometry()) city.group.add(new Mesh(keep(g), landMat));
  return { group: city.group, free: () => { kept.splice(0).forEach(o => o.dispose()); } };
}
