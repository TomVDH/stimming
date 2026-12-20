// @ts-check
// Sonder `?psx`: a 1990s console night, by exact line changes to the room shader.
// A shader without the marker line passes through unchanged.
// A room shader that lost a line logs it and keeps its own line.

const TEXEL = /* glsl */`
// Wall and furniture points land on 8 cm squares, like a small texture.
vec3 psTexel(vec3 q, vec3 n) { vec3 s = (floor(q / 0.08) + 0.5) * 0.08; return mix(s, q, step(0.5, abs(n))); }
// Light in six steps: one flat tone a polygon, with hard edges between.
vec3 psSteps(vec3 c) {
  float l = max(c.r, max(c.g, c.b));
  return l < 1e-4 ? c : c * (ceil(sqrt(l) * 6.0) / 6.0) * (ceil(sqrt(l) * 6.0) / 6.0) / l;
}
`;

/** @type {[string, string][]} */
export const ROOM_EDITS = [
  ['vec3 rmRoom(vec3 p, vec3 d, vec4 own,', `${TEXEL}vec3 rmRoom(vec3 p, vec3 d, vec4 own,`],
  ['if (mf > -0.5) { q = p + d * tf; n = nf; }', 'if (mf > -0.5) { q = p + d * tf; n = nf; }\n    q = psTexel(q, n);'],
  ['c = alb * light + glow * (hit >= rmSillFrom && hit < rmSillTo && rmSillOwn > 0.5 ? max(on, mix(0.75, 1.0, on) * uRoomK * uMains) : on);\n', 'c = alb * psSteps(light) + glow * (hit >= rmSillFrom && hit < rmSillTo && rmSillOwn > 0.5 ? max(on, mix(0.75, 1.0, on) * uRoomK * uMains) : on);\n'],
];
/** @type {[string, string][]} */
export const GLASS_EDITS = [
  // That console drew no reflections: a pane keeps one dark tone.
  ['vec4 rmG = rmGlass(vRoomP, rmD, uRoomGrid, uSheen);', 'vec4 rmG = vec4(0.004, 0.006, 0.010, 0.1);'],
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
  if (src.includes('vec4 rmW = rmWindow(')) src = apply(src, GLASS_EDITS, 'the glass');
  if (src.includes('vec3 rmRoom(') && src.includes('rmFurnish(seed')) src = apply(src, ROOM_EDITS, 'the room shader');
  return src;
}
