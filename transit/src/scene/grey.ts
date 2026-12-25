// The block's parts: part lists, one tone a part, the fade to the dark and the cuts.
import { Color, DoubleSide, FrontSide, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, Vector3, Vector4, type WebGLProgramParametersWithUniforms } from 'three';
import { bend, makeParts, TONES } from '../../../shared/diorama/parts.js';
import type { Kind } from '../../../shared/diorama/parts.js';
import { makeCurbs } from '../../../shared/diorama/curb.js';
import { BLOCK, FLOOR, SIDE, SQUARE_BACK, STATION, SUB, UNDER } from '../dims.ts';
import { dressSkin } from './skin.ts';
import { DARK, scene } from './world.ts';

export type { Tone } from '../../../shared/diorama/parts.js';

/** Each wall's opening: 0 is shut, 1 is down to its stub. cut.ts moves them. */
export const OPEN = { front: { value: 1 }, back: { value: 0 }, left: { value: 0 }, right: { value: 0 } };
/** How far the lines show past the block: to the left, right, back and front. */
export const uReach = { value: new Vector4(80, 78, 60, 30) };
// A line keeps its full light over this part of its way out.
const LIT = 0.5;
// The background skips the tone map, so its colour goes in as the screen shows it.
export const uDark = { value: new Color().copyLinearToSRGB(DARK) };
/** The light on a cut face. It goes down with the day. */
export const uCut = { value: 1 };
// An open wall leaves a stub of this height.
const STUB = 0.25;
const n = (v: number) => v.toFixed(4);

/** GLSL: gone runs to 1 where a part at vP fades to the dark past the block. It needs uReach. */
export const FADE = `  vec2 way = vP.x < 0.0 ? vec2(uReach.x, ${n(-BLOCK.x0)}) : vec2(uReach.y, ${n(BLOCK.x1)});
  // From afar, the tubes on the camera's side stay short, or they float in the dark.
  if (vP.y < ${n(UNDER.street)}) {
    vec2 eye = cameraPosition.xz - vec2(0.0, ${n(SUB.z)});
    way.x = mix(way.x, min(way.x, way.y + 1.5), smoothstep(0.45, 0.85, sign(vP.x) * eye.x / length(eye)) * smoothstep(60.0, 120.0, length(eye)));
  }
  float gone = smoothstep(mix(way.y, way.x, ${LIT}), way.x, abs(vP.x));
  gone = max(gone, smoothstep(mix(${n(-SQUARE_BACK + 1)}, uReach.z, ${LIT}), uReach.z, -vP.z));
  gone = max(gone, smoothstep(mix(${n(BLOCK.front + 0.02)}, uReach.w, ${LIT}), uReach.w, vP.z));
`;
// A wall sinks to its stub, storey by storey: subway, concourse, street hall, viaduct edge.
const SINK = `
  vec2 storey = vP.y < ${n(UNDER.concourse + 0.1)} ? vec2(${n(FLOOR.subB - SUB.rise)}, ${n(UNDER.concourse)})
    : vP.y < ${n(UNDER.street + 0.1)} ? vec2(${n(FLOOR.concourse)}, ${n(UNDER.street)}) : vP.y < ${n(UNDER.station + 0.1)} ? vec2(${n(FLOOR.pavement)}, ${n(UNDER.station)}) : vec2(${n(FLOOR.station - STATION.rise)}, ${n(FLOOR.station + 0.4)});
  if (vP.y > mix(storey.y + 0.01, storey.x + ${n(STUB)}, uOpen)) discard;`;
// The earth sinks out of sight and leaves no stub.
const DIG = `
  if (vP.y > mix(${n(UNDER.street + 0.01)}, ${n(BLOCK.base - 1)}, uOpen)) discard;`;
// The half of a tube that faces the camera goes. The axis lies level.
const HALVE = `
  vec3 out3 = vP - vec3(0.0, uAxis.y, ${n(SUB.z)}), eye3 = cameraPosition - vP, ax = vec3(uAxis.x, 0.0, uAxis.z);
  out3 -= ax * dot(out3, ax);
  eye3 -= ax * dot(eye3, ax);
  if (dot(normalize(out3), normalize(eye3)) > 0.12) discard;`;

function paint(k: Kind) {
  const earth = k === 'earth', wall = earth || k in OPEN, tube = k === 'tubeA' || k === 'tubeB';
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: wall || tube ? DoubleSide : FrontSide });
  const side = k === 'tubeA' ? SIDE.A : SIDE.B, floor = k === 'tubeA' ? FLOOR.subA : FLOOR.subB;
  // The shelters' panes let the view through.
  if (k === 'pane') Object.assign(m, { transparent: true, opacity: 0.35, depthWrite: false });
  const own: Record<string, { value: unknown }> = { uDark, uReach, uCut };
  if (wall) own.uOpen = OPEN[earth ? 'back' : k as keyof typeof OPEN];
  if (tube) own.uAxis = { value: new Vector3(Math.cos(SUB.turn), floor - SUB.rise + SUB.up, side * Math.sin(SUB.turn)) };
  // What hides or fades a point. The pass that traces the shadows' edges uses it too.
  const cut = m.userData.cut = (s: Pick<WebGLProgramParametersWithUniforms, 'uniforms' | 'vertexShader' | 'fragmentShader'>) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = `varying vec3 vP;\nuniform vec3 uDark;\nuniform vec4 uReach;\nuniform float uCut;\n${wall ? 'uniform float uOpen;' : ''}${tube ? 'uniform vec3 uAxis;' : ''}\n` + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
${FADE}  if (gone > 0.995) discard;${earth ? DIG : wall ? SINK : ''}${tube ? HALVE : ''}`);
  };
  m.onBeforeCompile = s => {
    cut(s);
    s.fragmentShader = s.fragmentShader
      // A cut shows the inside of the far faces: one flat tone reads as solid.
      .replace('#include <opaque_fragment>', `${wall || tube ? 'if (!gl_FrontFacing) outgoingLight = uCut * vec3(0.3, 0.29, 0.27);\n' : ''}#include <opaque_fragment>`)
      .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uDark, gone);');
  };
  dressSkin(m, Object.keys(TONES));
  m.customProgramCacheKey = () => earth ? 'earth' : wall ? 'wall' : tube ? 'tube' : 'solid';
  return m;
}
// What the front cut hides casts no shadow into the block.
const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
depth.onBeforeCompile = s => {
  s.uniforms.uReach = uReach;
  s.vertexShader = 'varying float vZ;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvZ = (modelMatrix * vec4(transformed, 1.0)).z;');
  s.fragmentShader = 'varying float vZ;\nuniform vec4 uReach;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vZ > uReach.w) discard;');
};
/** The block's parts: shared/diorama/parts.ts. Each part goes to these, and weld() makes the meshes. */
export const BLOCK_PARTS = makeParts({ scene, front: BLOCK.front, paint, depth });
export const { tones: GREY, blocks: BLOCKS, solid: SOLID, into, add, box, slab, plate, prism, escalator, piece, mapBig, weld } = BLOCK_PARTS;
/** Lays a curb along a pavement's edge. */
export const curb = makeCurbs(BLOCK_PARTS, FLOOR.pavement);
export { bend };
