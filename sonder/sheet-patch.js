// @ts-check
// Points Sonder's own room shader and balcony builder at one named item.
// Each change must find its line once, or the sheet stops with that line's text.

import { REC } from '../shared/megacity/near/layout.js';
import { ART_N } from '../shared/megacity/near/art.js';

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
// One room's record, as the layout module packs it.
uniform vec4 uRec[${REC}];
// Picture, feature wall, ceiling, frame; paint, pattern, clock, star colour.
uniform vec4 uArt, uPick;
`;

/** The room shader, with the layout record and each choice from the seed replaced by a uniform. @param {string} src */
export const patchRoom = src => patch(src, [
  ['vec4 rmRec(int i) { return texelFetch(tLayout, rmAt + ivec2(i, 0), 0); }', `${UNIFORMS}vec4 rmRec(int i) { return uRec[i]; }`],
  ['rmUse > 5.5 ? 65.0 : 67.0 + rmShop);', 'uRec[6].w);'],
  ['float tone = floor(rmKey(3.1) * 12.0)', 'float tone = uPick.x'],
  ['float dStyle = rmKey(48.9), dCol = rmKey(49.3);', 'float dStyle = uPick.w, dCol = uPick.y;'],
  ['float cn = rmKey(43.7);', 'float cn = uArt.z;'],
  ['float oc = rmKey(44.7);', 'float oc = uArt.z;'],
  ['float own = rmKey(43.9),', 'float own = uPick.y,'],
  ['float fwH = rmKey(45.1)', 'float fwH = uArt.y'],
  ['fh = rmHash(vec2(seed, 41.9))', 'fh = uPick.y'],
  ['rmKey(12.4) + ai.x', `(uArt.x + 0.5) / ${ART_N}.0 + ai.x`],
  ['fk = rmPick(seed, 12.8)', 'fk = uArt.w'],
  ['if (rmHash(vec2(seed, 12.6)) < 0.45 && dot', 'if (uPick.z > 0.5 && dot'],
  ['h2 = rmHash(vec2(wi + 3.7, seed)), h3 = rmHash(vec2(seed, wi + 8.3));', 'h2 = fract(seed * 0.1), h3 = uPick.w;'],
  ['float rmHall(float seed, float on) {', 'float rmHall(float seed, float on) {\n  if (seed > -1.0) return 1.0;'],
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
