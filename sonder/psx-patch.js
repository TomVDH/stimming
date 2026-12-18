// @ts-check
// Sonder `?psx`: flat gouache rooms, by exact line changes to the room, sky and far shaders.
// A shader without the marker line passes through unchanged.
// A room shader that lost a line logs it and keeps its own line.

// Figures in flat colour by height: shoes, trousers, top, skin, hair.
const CLOTHES = /* glsl */`
vec3 psDress(float who, float y, float h) {
  // Seated figures have their head lower.
  bool sit = who > 12.5 && who < 14.5 || who > 15.5 && who < 16.5 || who > 26.5 && who < 28.5 || who > 35.5 && who < 37.5;
  float top = sit ? 1.06 : 1.44, belt = sit ? 0.62 : 0.86;
  float a = fract(h * 7.31), b = fract(h * 13.7), k = fract(h * 29.3);
  vec3 skin = k < 0.3 ? vec3(0.78, 0.42, 0.28) : k < 0.6 ? vec3(0.50, 0.24, 0.13) : k < 0.8 ? vec3(0.24, 0.10, 0.05) : vec3(0.82, 0.50, 0.36);
  vec3 shirt = a < 0.2 ? vec3(0.75, 0.06, 0.04) : a < 0.4 ? vec3(0.05, 0.28, 0.50) : a < 0.6 ? vec3(0.82, 0.46, 0.04) : a < 0.8 ? vec3(0.08, 0.34, 0.14) : vec3(0.82, 0.78, 0.66);
  vec3 legs = b < 0.4 ? vec3(0.03, 0.06, 0.16) : b < 0.7 ? vec3(0.22, 0.10, 0.05) : vec3(0.30, 0.32, 0.30);
  vec3 hair = fract(h * 41.0) < 0.6 ? vec3(0.03, 0.02, 0.02) : fract(h * 53.0) < 0.5 ? vec3(0.45, 0.20, 0.05) : vec3(0.40, 0.38, 0.36);
  return y < 0.09 ? vec3(0.04, 0.02, 0.02) : y < belt ? legs : y < top ? shirt : y < top + 0.19 ? skin : hair;
}
`;
const PAINT = /* glsl */`
// Eight wall paints and five floors, flat and bright.
vec3 psWall(float h) {
  float k = floor(h * 8.0);
  return k < 1.0 ? vec3(0.05, 0.33, 0.31) : k < 2.0 ? vec3(0.83, 0.26, 0.04) : k < 3.0 ? vec3(0.80, 0.48, 0.04) : k < 4.0 ? vec3(0.66, 0.07, 0.04)
    : k < 5.0 ? vec3(0.12, 0.42, 0.66) : k < 6.0 ? vec3(0.10, 0.33, 0.09) : k < 7.0 ? vec3(0.86, 0.40, 0.38) : vec3(0.82, 0.74, 0.52);
}
vec3 psFloor(float h) {
  float k = floor(h * 5.0);
  return k < 1.0 ? vec3(0.28, 0.09, 0.04) : k < 2.0 ? vec3(0.06, 0.22, 0.10) : k < 3.0 ? vec3(0.04, 0.13, 0.30) : k < 4.0 ? vec3(0.42, 0.06, 0.04) : vec3(0.55, 0.30, 0.04);
}
// Stronger colour, the brightness unchanged.
vec3 psVivid(vec3 c, float k) { return max(mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, k), 0.0); }
// Three flat tones of light, and the lamp's hue at a third.
vec3 psFlat(vec3 light, float on) {
  float l = dot(light, vec3(0.3, 0.55, 0.15));
  float s = l < 0.10 ? 0.34 : l < 0.32 ? 0.62 : 0.92;
  return mix(vec3(0.010, 0.020, 0.045), mix(vec3(1.0), light / max(l, 1e-3), 0.3) * s, clamp(on * 1.4, 0.0, 1.0));
}
// Wall and furniture points land on 6 cm squares, like a small texture.
vec3 psTexel(vec3 q, vec3 n) { vec3 s = (floor(q / 0.06) + 0.5) * 0.06; return mix(s, q, step(0.5, abs(n))); }
`;

/** @type {[string, string][]} */
export const ROOM_EDITS = [
  ['vec3 rmRoom(vec3 p, vec3 d, vec4 own,', `${CLOTHES}${PAINT}vec3 rmRoom(vec3 p, vec3 d, vec4 own,`],
  ['if (mf > -0.5) { q = p + d * tf; n = nf; }', 'if (mf > -0.5) { q = p + d * tf; n = nf; }\n    q = psTexel(q, n);'],
  ['vec3 alb, glow = vec3(0.0);', 'paint = psWall(rmHash(vec2(seed, 61.3)));\n  vec3 alb, glow = vec3(0.0);'],
  ['c = alb * light + glow * (hit >= rmSillFrom && hit < rmSillTo && rmSillOwn > 0.5 ? max(on, mix(0.75, 1.0, on) * uRoomK * uMains) : on);\n', `if (mf < -0.5 && n.y > 0.5) alb = psFloor(rmHash(vec2(seed, 62.9)));
    c = psVivid(alb, mf > -0.5 ? 1.7 : 1.15) * psFlat(light, on) * (abs(n.x) > 0.5 ? 0.72 : 1.0) + glow * (hit >= rmSillFrom && hit < rmSillTo && rmSillOwn > 0.5 ? max(on, mix(0.75, 1.0, on) * uRoomK * uMains) : on);\n`],
  ['vec3 fc = cloth * fl + tint * 0.1 * smoothstep(-0.03, 0.0, fd.x) * on;', 'vec3 fc = (fir ? vec3(0.03, 0.22, 0.07) : psDress(who, f.y - floorY, rmHash(vec2(seed, 99.0)))) * mix(vec3(0.05, 0.08, 0.12), vec3(0.95), on);'],
];
/** @type {[string, string][]} */
export const FOLK_EDITS = [
  ['void main() {', `${CLOTHES}void main() {`],
  ['gl_FragColor = vec4(c, a);', `float psW = floor(vFc.x + 0.5);
  c = psDress(psW, vOff.y, fract(psW * 0.618 + vFc.z * 0.37)) * mix(0.22, 0.5, vFc.z) * vec3(0.85, 1.0, 1.1) + vec3(2.4, 1.5, 0.7) * f.y;
  gl_FragColor = vec4(c, a);`],
];
/**
 * Every lit material: the surface's own colour in two flat tones of blue night light.
 * The lamps' light on it stays.
 */
const SHELL = /* glsl */`
  vec3 psN = inverseTransformDirection(normal, viewMatrix);
  float psL = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
  // Pale concrete goes cream; dark metal and glass go blue green.
  vec3 psT = mix(vec3(0.72, 1.0, 1.12), vec3(1.5, 1.05, 0.82), smoothstep(0.12, 0.3, psL));
  vec3 psC = mix(vec3(psL), diffuseColor.rgb, 1.8);
  outgoingLight = max(psC, 0.0) * (abs(psN.y) > 0.6 ? 0.10 : psN.z > 0.5 ? 0.24 : 0.15) * psT * PS_SOLID + totalEmissiveRadiance;
#include <opaque_fragment>`;
/** @type {[string, string][]} */
export const GLASS_EDITS = [
  // Panes mirror one flat blue green, not the detailed city.
  ['vec4 rmG = rmGlass(vRoomP, rmD, uRoomGrid, uSheen);', 'vec4 rmG = vec4(0.010, 0.034, 0.042, 0.12);'],
];
/** @type {[string, string][]} */
export const SKY_EDITS = [
  ['gl_FragColor = vec4(c, d.y > 0.0 ? uSolid : 1.0);', `// Flat bands of blue green, no stars or gradients.
  float psB = floor(clamp(d.y * 1.6, 0.0, 1.0) * 5.0 + 0.5) / 5.0;
  c = mix(vec3(0.030, 0.120, 0.135), vec3(0.006, 0.030, 0.070), psB) + vec3(0.02, 0.05, 0.05) * step(0.5, cl.a);
  gl_FragColor = vec4(c, d.y > 0.0 ? uSolid : 1.0);`],
];

/** @param {string} src @param {[string, string][]} edits @param {string} name */
function apply(src, edits, name) {
  for (const [from, to] of edits) {
    if (src.split(from).length !== 2) { console.warn(`sonder psx: ${name} lost a line: ${from.slice(0, 70)}`); continue; }
    src = src.replace(from, () => to);
  }
  return src;
}
/** @param {string} src */
export function patchGLSL(src) {
  src = src.replace(/\r\n/g, '\n');
  if (src.includes('#include <lights_fragment_begin>') && src.includes('#include <opaque_fragment>')) {
    const room = src.includes('vec4 rmW = rmWindow(');
    src = src.replace('#include <opaque_fragment>', () => SHELL.replace('PS_SOLID', room ? '(1.0 - rmW.a)' : '1.0'));
    if (room) src = apply(src, GLASS_EDITS, 'the glass');
  }
  if (src.includes('vec3 rmRoom(') && src.includes('rmFurnish(seed')) return apply(src, ROOM_EDITS, 'the room shader');
  if (src.includes('rmFolk(floor(vFc.x')) return apply(src, FOLK_EDITS, 'the balcony figures');
  if (src.includes('uCloudGlow') && src.includes('skClouds(d')) return apply(src, SKY_EDITS, 'the sky');
  return src;
}
