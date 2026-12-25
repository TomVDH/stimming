// The shared vehicles in the block: one set for the road and the rails, with the block's fade and its cut.
import type { Material } from 'three';
import { fxValues } from '../../../shared/fxrows.js';
import { SUBWAY } from '../dims.ts';
import { makeVehicles, plainRoom } from '../../../shared/vehicles/index.js';
import type { Part } from '../../../shared/vehicles/index.js';
import { VEHICLES_FX } from '../../../shared/vehicles/vehicles-fx.js';
import { moveSaved } from '../saved.ts';
import { renderer, TOY } from '../setup.ts';
import { FADE, uDark, uReach } from './grey.ts';
import { scene } from './world.ts';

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
/** Adds the shade of the block, and the fade at its edge. What the front cut hides casts no shadow into the block. */
function dress(m: Material, part: Part) {
  const own = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    own.call(m, s, r);
    Object.assign(s.uniforms, { uDark, uReach });
    s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <project_vertex>', PLACE);
    s.fragmentShader = 'varying vec3 vP;\nuniform vec3 uDark;\nuniform vec4 uReach;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', part === 'shadow'
      ? '#include <clipping_planes_fragment>\nif (vP.z > uReach.w) discard;'
      : `#include <clipping_planes_fragment>\n${FADE}  if (gone > 0.995) discard;`);
    if (part === 'body' || part === 'glass') s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `${SHADE}\n#include <lights_fragment_end>`);
    if (part !== 'shadow') s.fragmentShader = s.fragmentShader.replace('#include <colorspace_fragment>', `#include <colorspace_fragment>\n${LAST[part]}`);
  };
  m.customProgramCacheKey = () => `${key}|transit ${part}`;
}
/** Where the vehicles drive, for their reflections. The floors: the two subway lines, the street and the station. */
export const AREA = { lo: [-100, -140], hi: [100, 68], floors: SUBWAY ? [-19, -10, 6.5] : [6.5] } as const;
try { moveSaved(localStorage, TOY); } catch { /* storage is off */ }
/** The vehicles. The Dev sheet (?dev) edits V.values. */
export const V = makeVehicles({ keep: o => o, add: o => scene.add(o), room: plainRoom(renderer), dress, mirror: AREA, values: fxValues(VEHICLES_FX, TOY) });
