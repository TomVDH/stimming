// The cutaway of a diorama: a wall that faces the camera sinks, and rises when it no longer does.
// What runs on past the block fades to the dark. It goes shorter on the camera's side, so that it never hides the block.
// WebGL2, three.js 0.170 to 0.187: GLSL that patches a built-in material. Front: cut-fx.ts.
import { Color, DoubleSide, FrontSide, MathUtils, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, Vector3, Vector4 } from 'three';
import type { Material, WebGLProgramParametersWithUniforms } from 'three';
import type { Part } from '../vehicles/index.js';
import { CUTAWAY_FX } from './cut-fx.js';
import type { Kind } from './parts.js';

export type Way = 'left' | 'right' | 'back' | 'front';
/** A storey of the walls: its foot and its top. It holds what lies under below; the last one holds the rest. */
export interface Storey { below?: number; foot: number; top: number }
/** A tube that lies level: the angle from the x axis to it, and the height of its axis. side is -1 when it goes back to the right. */
export interface Tube { turn: number; y: number; side: 1 | -1 }
/** The diorama's shape for the cut. x0, x1, back and front are the block's ends; the lines fade from there. */
export interface CutPlace {
  /** The background, in linear light. */
  dark: Color;
  x0: number; x1: number; back: number; front: number;
  /** Each way out of the block: how far it shows, and how far when it faces the camera. */
  ways: Record<Way, readonly [far: number, near: number]>;
  /** The look-at height where the lines start to run on, and where they are long: at the sides and back, then at the front. */
  high: readonly [number, number];
  highFront: readonly [number, number];
  storeys: Storey[];
  /** The earth's top, and the height that it sinks to. */
  earth: readonly [top: number, foot: number];
  /** Lines under this height stay short from afar on the camera's side. z is their middle. */
  under?: { y: number; z: number };
  /** Tubes that show their inside. They cross x = 0 at under.z. */
  tubes?: { tubeA: Tube; tubeB: Tube };
  values?: Record<string, number>;
}
type Shader = Pick<WebGLProgramParametersWithUniforms, 'uniforms' | 'vertexShader' | 'fragmentShader'>;

// A line keeps its full light over this part of its way out.
const LIT = 0.5;
// An open wall leaves a stub of this height.
const STUB = 0.25;
// Two walls never flicker at the angle: a wall shuts this many degrees later.
const LATCH = 3;
const RAD = Math.PI / 180;
const WALLS = [['front', 0], ['right', 90], ['back', 180], ['left', 270]] as const;
const n = (v: number) => v.toFixed(4);

const PLACE = '#include <project_vertex>\nvP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;';
const PAINT = 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uDark, gone);', CLEAR = 'gl_FragColor.a *= 1.0 - gone;';
// The room that the paint mirrors gets no shade of its own, so the light at the spot dims it.
const SHADE = `float open = smoothstep(0.05, 1.1, dot(irradiance, vec3(0.3, 0.6, 0.1)));
radiance *= open;
iblIrradiance *= open;
#ifdef USE_CLEARCOAT
clearcoatRadiance *= open;
#endif`;
const LAST = { body: PAINT, glass: PAINT + CLEAR, pad: CLEAR };

/** Makes the cut for one diorama. values holds the knobs of CUTAWAY_FX. */
export function makeCut({ dark, x0, x1, back, front, ways, high, highFront, storeys, earth, under, tubes, values = { ...CUTAWAY_FX.defaults } }: CutPlace) {
  /** Each wall's opening: 0 is shut, 1 is down to its stub. */
  const open = { front: { value: 1 }, back: { value: 0 }, left: { value: 0 }, right: { value: 0 } };
  /** How far the lines show past the block: to the left, right, back and front. */
  const uReach = { value: new Vector4(ways.left[0], ways.right[0], ways.back[0], ways.front[0]) };
  // The background skips the tone map, so its colour goes in as the screen shows it.
  const uDark = { value: new Color().copyLinearToSRGB(dark) };
  /** The light on a cut face. It goes down with the day. */
  const uCut = { value: 1 };

  /** GLSL: gone runs to 1 where a part at vP fades to the dark past the block. It needs uReach. */
  const fade = `  vec2 way = vP.x < 0.0 ? vec2(uReach.x, ${n(-x0)}) : vec2(uReach.y, ${n(x1)});
${under ? `  // From afar, the tubes on the camera's side stay short, or they float in the dark.
  if (vP.y < ${n(under.y)}) {
    vec2 eye = cameraPosition.xz - vec2(0.0, ${n(under.z)});
    way.x = mix(way.x, min(way.x, way.y + 1.5), smoothstep(0.45, 0.85, sign(vP.x) * eye.x / length(eye)) * smoothstep(60.0, 120.0, length(eye)));
  }
` : ''}  float gone = smoothstep(mix(way.y, way.x, ${LIT}), way.x, abs(vP.x));
  gone = max(gone, smoothstep(mix(${n(-back + 1)}, uReach.z, ${LIT}), uReach.z, -vP.z));
  gone = max(gone, smoothstep(mix(${n(front + 0.02)}, uReach.w, ${LIT}), uReach.w, vP.z));
`;
  // A wall sinks to its stub, storey by storey.
  const sink = `
  vec2 storey = ${storeys.map(({ below, foot, top }) => `${below === undefined ? '' : `vP.y < ${n(below)} ? `}vec2(${n(foot)}, ${n(top)})`).join(' : ')};
  if (vP.y > mix(storey.y + 0.01, storey.x + ${n(STUB)}, uOpen)) discard;`;
  // The earth sinks out of sight and leaves no stub.
  const dig = `
  if (vP.y > mix(${n(earth[0] + 0.01)}, ${n(earth[1])}, uOpen)) discard;`;
  // The half of a tube that faces the camera goes. The axis lies level.
  const halve = `
  vec3 out3 = vP - vec3(0.0, uAxis.y, ${n(under?.z ?? 0)}), eye3 = cameraPosition - vP, ax = vec3(uAxis.x, 0.0, uAxis.z);
  out3 -= ax * dot(out3, ax);
  eye3 -= ax * dot(eye3, ax);
  if (dot(normalize(out3), normalize(eye3)) > 0.12) discard;`;

  /** Makes the material of one kind of part. dress adds the host's surfaces. Its shader has vP, the point in metres. */
  function paint(k: Kind, dress?: (m: MeshStandardMaterial) => void) {
    const ground = k === 'earth', wall = ground || k in open, tube = tubes && (k === 'tubeA' || k === 'tubeB') ? tubes[k] : null;
    const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: wall || tube ? DoubleSide : FrontSide });
    // A pane lets the view through.
    if (k === 'pane') Object.assign(m, { transparent: true, opacity: 0.35, depthWrite: false });
    const own: Record<string, { value: unknown }> = { uDark, uReach, uCut };
    if (wall) own.uOpen = open[ground ? 'back' : k as Way];
    if (tube) own.uAxis = { value: new Vector3(Math.cos(tube.turn), tube.y, tube.side * Math.sin(tube.turn)) };
    // What hides or fades a point. The pass that traces the shadows' edges uses it too.
    const cut = m.userData.cut = (s: Shader) => {
      Object.assign(s.uniforms, own);
      s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = `varying vec3 vP;\nuniform vec3 uDark;\nuniform vec4 uReach;\nuniform float uCut;\n${wall ? 'uniform float uOpen;' : ''}${tube ? 'uniform vec3 uAxis;' : ''}\n` + s.fragmentShader
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
${fade}  if (gone > 0.995) discard;${ground ? dig : wall ? sink : ''}${tube ? halve : ''}`);
    };
    m.onBeforeCompile = s => {
      cut(s);
      s.fragmentShader = s.fragmentShader
        // A cut shows the inside of the far faces: one flat tone reads as solid.
        .replace('#include <opaque_fragment>', `${wall || tube ? 'if (!gl_FrontFacing) outgoingLight = uCut * vec3(0.3, 0.29, 0.27);\n' : ''}#include <opaque_fragment>`)
        .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uDark, gone);');
    };
    dress?.(m);
    m.customProgramCacheKey = () => ground ? 'earth' : wall ? 'wall' : tube ? 'tube' : 'solid';
    return m;
  }
  /** The material that casts the block's shadow. What the front cut hides casts none into the block. */
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  depth.onBeforeCompile = s => {
    s.uniforms.uReach = uReach;
    s.vertexShader = 'varying float vZ;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvZ = (modelMatrix * vec4(transformed, 1.0)).z;');
    s.fragmentShader = 'varying float vZ;\nuniform vec4 uReach;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vZ > uReach.w) discard;');
  };

  /** Adds the shade of the block and the fade at its edge to a vehicle's material: the dress of makeVehicles(). What the front cut hides casts no shadow into the block. */
  function dress(m: Material, part: Part) {
    const own = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => {
      own.call(m, s, r);
      Object.assign(s.uniforms, { uDark, uReach });
      s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <project_vertex>', PLACE);
      s.fragmentShader = 'varying vec3 vP;\nuniform vec3 uDark;\nuniform vec4 uReach;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', part === 'shadow'
        ? '#include <clipping_planes_fragment>\nif (vP.z > uReach.w) discard;'
        : `#include <clipping_planes_fragment>\n${fade}  if (gone > 0.995) discard;`);
      if (part === 'body' || part === 'glass') s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `${SHADE}\n#include <lights_fragment_end>`);
      if (part !== 'shadow') s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', `#include <colorspace_fragment>\n${LAST[part]}`);
    };
    m.customProgramCacheKey = () => `${key}|diorama ${part}`;
  }

  /** Makes a plain material of its own, for copies or for one mesh, sink with the earth and fade past the block. */
  function ground(m: Material) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uDark, uReach, uOpen: open.back });
      s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
vec4 stands = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
stands = instanceMatrix * stands;
#endif
vP = (modelMatrix * stands).xyz;`);
      s.fragmentShader = 'varying vec3 vP;\nuniform vec3 uDark;\nuniform vec4 uReach;\nuniform float uOpen;\n' + s.fragmentShader
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${fade}  if (gone > 0.995) discard;${dig}`)
        .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>\n${PAINT}`);
    };
    m.customProgramCacheKey = () => 'diorama ground';
  }

  const wants = { front: false, right: false, back: false, left: false };
  const reach = (way: Way, facing: number, from = 0.45, to = 0.85) => MathUtils.lerp(ways[way][0], ways[way][1], MathUtils.smoothstep(facing, from, to));
  /** Moves each wall on by dt seconds for a camera bearing in degrees and a look-at height. True while one moves. now skips the way. */
  function step(az: number, at: number, dt: number, now = false): boolean {
    let moving = false;
    for (const [side, normal] of WALLS) {
      const lean = Math.asin(Math.cos((az - normal) * RAD)) / RAD;
      wants[side] = lean > values.angle - (wants[side] ? LATCH : 0);
      const u = open[side], goal = wants[side] ? 1 : 0;
      if (u.value === goal) continue;
      const by = now ? 1 : dt / values.time;
      u.value = goal ? Math.min(1, u.value + by) : Math.max(0, u.value - by);
      moving ||= u.value !== goal;
    }
    const short = 1 - MathUtils.smoothstep(at, ...high), arm = 1 - MathUtils.smoothstep(at, ...highFront), s = Math.sin(az * RAD) * short, c = Math.cos(az * RAD);
    // The front arm would hide the cut face, so it goes first.
    uReach.value.set(reach('left', -s), reach('right', s), reach('back', -c * short), reach('front', c * arm, 0.1, 0.4));
    return moving;
  }
  return { values, open, uReach, uDark, uCut, fade, paint, dress, ground, depth, step };
}
export type Cut = ReturnType<typeof makeCut>;
