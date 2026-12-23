// The city: Edge City, or the Megacity to compare, drawn in Albedo's white daylight.
// Both share the Megacity's night shader; this file swaps in a day one.
import { DoubleSide, FrontSide, Mesh, ShaderMaterial, UniformsLib, UniformsUtils } from 'three';
import type { Group } from 'three';
import { makeMegacity } from '../../shared/megacity/city.js';
import { makeEdgeCity } from '../../shared/edgecity/city.js';
import { SHADE_GLSL } from '../../shared/clouddeck.js';
import { landGeometry, onIsland } from './island.ts';
import { U } from './setup.ts';
import { deck, LIGHT_GLSL, LIGHT_U } from './sky.ts';

const FS = /* glsl */`
uniform vec3 uKeyD, uKeyC, uBounce, uFogL;
uniform float uAccent, uLampK, uFogD, uFogH;
varying vec3 vP;
varying vec3 vN;
varying float vUp;
varying vec4 vCol;
varying vec3 vInfo;
${LIGHT_GLSL}
${SHADE_GLSL}
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  #include <packing>
  #include <shadowmap_pars_fragment>
  uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
#endif
// Colours as the eye names them, in linear light.
const vec3 SODIUM = vec3(1.0, 0.479, 0.133);
const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float kind = floor(vCol.a * 4.05 + 0.5);
  // A lamp shows only once lit; by day a swollen far lamp reads as a grey dot.
  bool lamp = kind > 2.5 && kind < 3.5;
  if (lamp && uLampK < 0.05) discard;
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), toP = vP - uCam, V = normalize(toP);
  // The tower shadows and the cloud shadow take the sun.
  float sun = cdShade(vP, uKeyD);
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow light = directionalLightShadows[0];
    vec4 coord = directionalShadowMatrix[0] * vec4(vP + N * light.shadowNormalBias, 1.0);
    sun *= getShadow(directionalShadowMap[0], light.shadowMapSize, light.shadowIntensity, light.shadowBias, light.shadowRadius, coord);
  #endif
  // Low walls see less sky: the street fills the rest with its own bounce.
  float open = smoothstep(-10.0, 90.0, vP.y) * 0.45 + 0.55;
  vec3 lit = uKeyC * max(dot(N, uKeyD), 0.0) * sun + fillAt(N) * (N.y * 0.4 + 0.6) * open + uBounce * (0.5 - 0.5 * N.y) * (sun * 0.3 + 0.7);
  // Every part goes white; the bench colour keeps a faint tone.
  float tone = dot(vCol.rgb, vec3(0.299, 0.587, 0.114));
  vec3 c = mix(vec3(0.56), vec3(0.8), smoothstep(0.1, 0.7, tone)) * lit;
  // Accents: two building tones in eleven take a strong flat colour.
  // White parts carry the tone in red, glass in green.
  float t = floor((kind < 0.5 ? vCol.r : vCol.g) * 255.0 + 0.5), m = mod(t, 11.0);
  bool accent = uAccent > 0.5 && kind < 1.5 && t > 200.0 && (m < 0.5 || abs(m - 6.0) < 0.5);
  float k = mod(t / 11.0, 4.0);
  vec3 acc = k < 0.5 ? vec3(0.890, 0.214, 0.0137) : k < 1.5 ? vec3(0.0222, 0.147, 0.708) : k < 2.5 ? vec3(1.0, 0.479, 0.0100) : vec3(0.674, 0.0222, 0.0100);
  // A shaded face takes half the sky's blue, so a yellow stays yellow.
  if (accent) c = acc * mix(vec3(dot(lit, LUM)), lit, 0.5);
  // At night the streets light the lower walls; the glow fades with height.
  vec3 em = SODIUM * uLampK * 0.02 * exp(-max(vP.y - 3.0, 0.0) / 40.0) * (1.0 - max(N.y, 0.0));
  if (lamp) {
    // A far lamp keeps a floor of light, so it reads as a point.
    c = vec3(0.0);
    // In Edge City the vertex colour names the lamp; sodium carries 0.62 in red.
    em = (uAccent > 0.5 ? vCol.rgb / 0.6235 : SODIUM) * 6.0 * uLampK * max(vInfo.x * vInfo.x, 0.22);
  } else if (kind > 3.5) {
    // A street: pale concrete and a white dashed line.
    float dash = step(abs(vInfo.y), 0.3) * step(fract(vInfo.z / 14.0), 0.4);
    c = mix(vec3(0.3), vec3(0.76), dash) * lit;
    // At night a sodium pool lies under each lamp, 30 m apart.
    float off = (fract(vInfo.z / 30.0) - 0.5) * 30.0;
    em = SODIUM * uLampK * (exp(-off * off / 45.0) * 0.22 + 0.02);
  } else if (kind > 1.5) {
    // Sheeting: white cloth; each slab edge draws a faint line.
    c = vec3(0.72) * lit * (0.85 + 0.15 * step(0.14, fract(vP.y / 3.6)));
  } else if (kind > 0.5 && abs(N.y) < 0.5) {
    // Ribbon windows, with white bands between; full glazing keeps thin mullions.
    bool glazed = floor(vCol.r * 255.0 + 0.5) == 2.0;
    vec2 g = vec2(vInfo.y / (glazed ? 1.5 : 3.0), vInfo.z / 3.6), f = fract(g), fw = fwidth(g);
    float ribbon = step(0.04, f.x) * step(f.x, 0.96) * step(0.42, f.y) * step(f.y, 0.88);
    float wall = step(0.05, f.x) * step(f.x, 0.95) * step(0.08, f.y) * step(f.y, 0.96);
    float sharp = clamp(1.6 - max(fw.x, fw.y) * 2.4, 0.0, 1.0);
    // Far off, the grid goes to its mean.
    float pane = mix(glazed ? 0.8 : 0.42, glazed ? wall : ribbon, sharp);
    // No pane hangs quite true: each one tips the sky a little.
    vec2 tip = (vec2(h2(floor(g) + t), h2(floor(g) + t + 17.0)) - 0.5) * 0.03 * sharp;
    vec3 R = reflect(V, normalize(N + vec3(tip.x, tip.y, -tip.x)));
    float fres = 0.12 + 0.88 * pow(1.0 - max(dot(N, -V), 0.0), 5.0);
    // A pane that looks down mirrors the white streets.
    vec3 seen = mix(uBounce * 0.6, cloudy(normalize(vec3(R.x, max(R.y, 0.004), R.z))), smoothstep(-0.08, 0.02, R.y));
    // The low sun flashes in the panes that face it.
    vec3 flash = uKeyC * exp((1.0 - dot(R, uKeyD)) * -2600.0) * 40.0 * sun;
    vec3 glass = seen * vec3(0.82, 0.95, 1.0) * (fres * 0.6 + 0.34) + flash * fres;
    if (accent) glass = mix(acc * dot(glass, LUM) * 1.6, glass, fres * 0.5);
    // At night the glass shows dark rooms, so lit rooms stand out.
    glass *= mix(1.0, 0.4, uLampK);
    c = mix(c, glass, pane);
    // At night a hash lights a share of rooms, 3 m wide and one floor high.
    vec2 rg = vec2(vInfo.y / 3.0, vInfo.z / 3.6), rw = fwidth(rg);
    float r = h2(floor(rg) + vCol.g * 31.0), share = 0.06 + 0.14 * h2(vec2(t, 7.0));
    vec3 room = mix(vec3(1.0, 0.539, 0.196), vec3(0.604, 0.787, 1.0), step(0.875, fract(r * 7.3)));
    // Past three rooms a pixel the points give way to their mean.
    float fine = clamp(4.0 - max(rw.x, rw.y), 0.0, 1.0);
    em += room * 0.8 * uLampK * mix(share * 0.6, step(1.0 - share, r) * mix(0.6, pane, fine), fine);
  }
  // The haze takes the sky's own light, low on the same bearing.
  vec3 clear = clearAt(vP), fogC = hazeAt(V, clear);
  // Lights shine through the haze better than lit walls do.
  vec3 col = mix(fogC, c, clear) + em * (clear * 0.8 + 0.2);
  // The fog layer lies low: a tall tower stands out of it.
  float dh = vP.y - uCam.y, Hf = uFogH, df = abs(dh) > 1.0 ? Hf * (exp(-uCam.y / Hf) - exp(-vP.y / Hf)) / dh : exp(-uCam.y / Hf);
  col = mix(col, uFogL, 1.0 - exp(-uFogD * length(toP) * df));
  // A swollen strut fades toward the haze behind it; a lamp keeps its floor.
  gl_FragColor = vec4(mix(fogC, col, lamp ? 1.0 : vInfo.x), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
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
  const uniforms = { ...UniformsUtils.clone(UniformsLib.lights), ...city.u, ...U, ...LIGHT_U, ...deck.shadeU, uAccent: { value: edge ? 1 : 0 } };
  const material = { vertexShader: night.vertexShader, fragmentShader: FS, uniforms, lights: true };
  const mat = keep(new ShaderMaterial({ ...material, side: DoubleSide }));
  for (const m of meshes) { m.material = mat; m.castShadow = m.receiveShadow = true; }
  // The land is one-sided: the mirror, seen from below the water, never shows its underside.
  const landMat = keep(new ShaderMaterial({ ...material, side: FrontSide }));
  for (const g of landGeometry()) city.group.add(new Mesh(keep(g), landMat));
  return { group: city.group, free: () => { kept.splice(0).forEach(o => o.dispose()); } };
}
