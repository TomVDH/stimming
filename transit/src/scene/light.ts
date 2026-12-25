// The light on every material: bounced light, sun shadows and reflections, behind one switch.
// solid.ts is the block as a field, soft.ts the lamps and the soft light, probes.ts the bounced light, and rays.ts all that traces or mirrors.
import { type Material, type Mesh, MeshStandardMaterial, ShaderChunk } from 'three';
import { MIRROR_READ, mirrorBlur, mirrorUse } from '../../../shared/vehicles/mirror.js';
import { mapBig, uReach } from './grey.ts';
import { f, NEAR_GLSL, uniforms } from './lit.ts';
import { makeProbes, probeGlsl, soften, softReady } from './probes.ts';
import { makeRain } from './rain.ts';
import { addRays, DIM_GLSL, EDGE, makeRays } from './rays.ts';
import { SHADE_READ, shadeUniforms } from './shade.ts';
import { LAMP_GLSL, SOFT_GLSL } from './soft.ts';
import { solids } from './solid.ts';
import { V } from './vehicles.ts';
import { scene } from './world.ts';

// What the viewer wants. uFull follows it as soon as the soft light can take over.
let wanted = true, built = false;
/** The one switch for bounced light, traced shadows and all reflections. Off, the soft light and the shadow map take their place. */
export function setFull(on: boolean) {
  wanted = on;
  if (built && !on && !softReady()) return;
  uniforms.uFull.value = on ? 1 : 0;
  mapBig(!on || uniforms.uLow.value > 0);
  soften();
}
/** Tells how low the sun stands: 0 is high, 1 is low. */
export function lowSun(k: number) {
  uniforms.uLow.value = k;
  mapBig(!uniforms.uFull.value || k > 0);
}
let solid: ReturnType<typeof solids>;
async function build() {
  const { later } = await makeProbes(solid);
  built = true;
  const done = later.then(() => setFull(wanted)).catch(err => console.warn('Transit hub: no soft light', err));
  // The page waits for the soft light only when it opens with it.
  if (!wanted) await done;
}
/** Builds the light again after a lost context. */
export const relit = () => build();

/** Builds the field and the probes, and lights every lit material with them. Call it once, before the first compile. */
export async function lightUp() {
  solid = solids();
  const mirror = makeRays(solid.sun);
  makeRain(`${solid.field}${LAMP_GLSL}`, { uField: uniforms.uField, uSoft: uniforms.uSoft, uLampK: uniforms.uLampK });
  await build().catch(err => { mapBig(true); uniforms.uFull.value = 0; throw err; });
  // Each lit material takes its bounced light and its sun shadow from here.
  // The big parts cast through the field. Vehicles and thin parts cast through their triangles, and people as figures.
  const chunk = ShaderChunk.lights_fragment_begin, at = /directLight\.color \*= \([^?]*\? getShadow\( directionalShadowMap[^;]*;/;
  if (!at.test(chunk)) throw new Error('no place for the traced sun');
  const lights = (shiny: boolean) => `vec3 giN = inverseTransformDirection(normal, viewMatrix), giP = cameraPosition - vViewPosition * mat3(viewMatrix);
// The size of a pixel here. A far one sees no more than the shadow map does.
float giFar = length(vViewPosition), giNear = mirNear(giFar);
${chunk.replace(at, all => `if (dot(normal, directLight.direction) <= 0.0) directLight.color = vec3(0.0);
else if (uFull > 0.5) {
  vec3 giL = inverseTransformDirection(directLight.direction, viewMatrix), giO = giP + giN * 0.015, giC = directLight.color;
  directLight.color = vec3(1.0);
${shiny ? '' : `  // The two ways mix pixel by pixel where they meet.
  bool rays = uShadeAt.x > 0.5 && giNear * (1.0 - uLow) > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
`}  ${shiny ? all : all.replace('directionalLightShadow.shadowRadius', `(rays ? ${f(EDGE)} : directionalLightShadow.shadowRadius)`)}
  float edge = directLight.color.g, sun = edge > 0.001 ? uLow < 1.0 ? mix(fieldSun(giP, giN, giL, uSunWide), 1.0, uLow) : 1.0 : 0.0;
${shiny ? '  sun *= edge;' : `  // A wide look in the map finds each edge. The small picture holds the rays that went out there.
#ifdef GUTTER
  if (rays && GUTTER) edge = min(edge, 0.99);
#endif
  if (rays && sun > 0.0 && edge > 0.0 && edge < 0.999) edge = shadeAt(giFar, edge);
  sun *= edge;`}
  directLight.color = giC * sun;
} else {
  ${all}
}`)}
irradiance = (uFull > 0.5 ? giAt(giP, giN) * PI : softAt(giP, giN)) + lampAt(giP, giN);`;
  const seen = new Set<Material>(), sharp: Mesh[] = [], block: Mesh[] = [];
  scene.traverse(o => {
    const list = (o as Mesh).material;
    if (!Array.isArray(list) && list?.userData.mirror === 'sharp') sharp.push(o as Mesh);
    if (!Array.isArray(list) && list?.userData.cut && !list.transparent) block.push(o as Mesh);
    for (const m of Array.isArray(list) ? list : list ? [list] : []) {
      if (!(m instanceof MeshStandardMaterial) || seen.has(m)) continue;
      seen.add(m);
      const was = m.onBeforeCompile, name = m.customProgramCacheKey(), look = m.userData.mirror as 'sharp' | 'soft' | undefined, shiny = !!look;
      m.onBeforeCompile = (s, r) => {
        was.call(m, s, r);
        Object.assign(s.uniforms, uniforms, shadeUniforms, { uReach }, shiny ? { ...mirror, uTrace: V.trace } : null);
        s.fragmentShader = s.fragmentShader.replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${solid.sun}${SOFT_GLSL}uniform float uSunWide, uFull, uLow;\n${probeGlsl()}${look === 'soft' ? `uniform float uTrace;\n${DIM_GLSL}` : shiny ? MIRROR_READ + DIM_GLSL : NEAR_GLSL + SHADE_READ}`).replace('#include <lights_fragment_begin>', lights(shiny));
        if (shiny) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `if (uFull > 0.5) {${look === 'soft' ? mirrorBlur('giP', 'giN') : mirrorUse('giP', 'giN')}}\n#include <lights_fragment_end>`);
      };
      m.customProgramCacheKey = () => `${name}|glow`;
      m.needsUpdate = true;
    }
  });
  addRays(sharp, block);
}
