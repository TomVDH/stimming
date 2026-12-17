// @ts-check
// Points Sonder's own room shader and balcony builder at one named item.
// Each change must find its line once, or the sheet stops with that line's text.

/** @param {string} s @param {[string, string][]} edits @param {string} file */
function patch(s, edits, file) {
  for (const [from, to] of edits) {
    const n = s.split(from).length - 1;
    if (n !== 1) throw new Error(`Contact sheet: ${file} changed. Found ${n} times: ${from.slice(0, 90)}`);
    s = s.replace(from, () => to);
  }
  return s;
}

const UNIFORMS = /* glsl */`
// The item: place and row; hang, style, feature wall, ceiling; paint, pattern, flat piece, figure.
uniform vec4 uSet, uArt, uPick, uSill;
// The doorway: left, right, state. The clock.
uniform vec4 uDoor;
// The screen's centre, bottom, side, and 1 when present.
uniform vec4 uTvAt;
uniform float uFix, uDisco;
void sheetSet(float seed, float depth) {
  rmNB = 0; rmNS = 0; rmSeed = seed;
  rmQ0 = uSet;
  rmQ1 = rmQ2 = rmQ3 = rmQ4 = rmQ5 = rmQ6 = RM_NONE;
  rmDr = uDoor.xyz; rmTvA = uTvAt; rmDisco = vec4(0.0);
  if (uDisco > 0.5) { rmDisco = vec4((rmX0 + rmX1) * 0.5, rmCeil - 0.4, -depth * 0.5, 1.0); rmBall(rmDisco.xyz, 0.17, 12.0); }
}
`;

/** The room shader, with each choice from the seed replaced by a uniform. @param {string} src */
export const patchRoom = src => patch(src, [
  ['vec3 rmRoom(vec3 p, vec3 d, vec4 own,', `${UNIFORMS}vec3 rmRoom(vec3 p, vec3 d, vec4 own,`],
  ['  rmFurnish(fk, seed, depth);', '  sheetSet(seed, depth);'],
  ['  float lx = cx + (rmHash(vec2(seed, 5.3)) - 0.5) * hw;', '  if (uFix > -0.5) fix = uFix;\n  float lx = cx;'],
  ['float tone = floor(rmKey(3.1) * 5.0)', 'float tone = uPick.x'],
  ['float cn = rmKey(43.7);', 'float cn = uArt.w;'],
  ['float fwH = rmKey(45.1)', 'float fwH = uArt.z'],
  ['fh = rmHash(vec2(seed, 41.9))', 'fh = uPick.y'],
  ['float art = rmKey(11.9), has = step(0.25, rmHash(vec2(seed, 11.3)));', 'float art = uArt.x, has = step(-0.5, uArt.x);'],
  ['rmKey(12.4) + ai.x', '(uArt.y + 0.5) / 8.0 + ai.x'],
  ['if (rmHash(vec2(seed, 12.6)) < 0.45 && dot', 'if (uDoor.w > 0.5 && dot'],
  ['    if (fk < 1.5 && (hr < 0.35 || hr > 0.62 && hr < 0.82 || hr > 0.82)) continue;', ''],
  ['float id = hp < 0.2 ? 13.0 : hp < 0.35 ? 14.0 : hp < 0.45 ? 15.0 : hp < 0.6 ? 16.0 : hp < 0.7 ? 18.0 : -1.0;', 'float id = uPick.z;'],
  ['    if (fix > 16.5 && fix < 17.5) id = 9.0;', ''],
  ['who = on > 0.02 ? rmWho(seed + bay * 3.1) : -1.0;', 'who = uPick.w;'],
  ['(rmHash(vec2(seed, 98.0)) - 0.5) * max(hw * 2.0 - 2.0, 0.0)', '0.0'],
  ['h1 = rmHash(vec2(wi + 0.17, seed)), h2 = rmHash(vec2(wi + 3.7, seed)), h3 = rmHash(vec2(seed, wi + 8.3));', 'h1 = 0.0, h2 = 0.3, h3 = uSill.y;'],
  ['bool own = fract(h1 * 173.0) < 0.11;', 'bool own = uSill.x > 0.5;'],
  ['(own || h1 < 0.55)', '(uSill.x > -0.5 && uSill.x < 1.5 && wi == 1.0)'],
  ['floor(sqrt(h3) * -3.999 + 3.999)', 'uSill.y'],
  ['floor(h3 * 9.999)', 'uSill.y'],
  ['fract(h1 * 41.0) < 0.035', 'uSill.x > 1.5 && wi == 1.0'],
  ['float rmHall(float seed, float on) {', 'uniform float uBath;\nfloat rmHall(float seed, float on) {\n  if (seed > -1.0) return 1.0;'],
  ['bool inner = rmBkUse > 3.5;', 'bool inner = uBath > 2.5;'],
  ['bool guess = rmBkUse < 0.5, closet = rmBkUse > 2.5 && rmBkUse < 3.5;', 'bool guess = uBath < 0.5, closet = uBath > 1.5 && uBath < 2.5;'],
  ['bath = rmBkUse > 1.5 && rmBkUse < 2.5 || guess && rmUse > 1.5 && rmUse < 2.5 && rmHash(vec2(seed, 82.0)) < 0.5;', 'bath = uBath > 0.5 && uBath < 1.5;'],
], 'the room shader');

/** The balcony builder: a balcony with `show` or `lamp` holds that piece only. @param {string} src */
export const patchTower = src => patch(src.replace(/\r\n/g, '\n'), [
  ['if (b.face >= 0 && lr() < 0.15 && !close) {', 'if (b.show ? false : b.lamp != null || b.face >= 0 && lr() < 0.15 && !close) {'],
  ['kind = Math.floor(lr() * 3);\n', 'kind = b.lamp ?? Math.floor(lr() * 3);\n'],
  ['lit = lr() < 0.6;', 'lit = b.lamp != null || lr() < 0.6;'],
  ['    // Figures pick from their own numbers, so the props keep their places.', `    if (b.show || b.lamp != null) {
      if (b.show) (PROPS[b.show] ?? LIGHTS[b.show])(b, PROPS[b.show] ? 0 : b.width, 1.1);
      shine(b, p0, g0);
      continue;
    }
    // Figures pick from their own numbers, so the props keep their places.`],
], 'the balcony builder');
