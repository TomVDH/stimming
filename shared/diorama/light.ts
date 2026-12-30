// The light on every material of a diorama: bounced light, sun shadows and reflections, behind one switch.
// WebGL2, three.js 0.170 to 0.187: it patches each MeshStandardMaterial in the scene. Front: light-fx.ts.
import { type Material, type Mesh, MeshStandardMaterial, type Scene, ShaderChunk, type Vector4 } from 'three';
import { MIRROR_READ, mirrorBlur, mirrorUse } from '../vehicles/mirror.js';
import type { Vehicles } from '../vehicles/index.js';
import type { Cover } from './cover.js';
import { f, NEAR_GLSL } from './lit.js';
import type { Lit, Uniforms } from './lit.js';
import type { Parts } from './parts.js';
import type { Probes } from './probes.js';
import type { Rain } from './rain.js';
import type { GraphicsFlags } from '../graphics.js';
import { LEVEL, LIGHTING } from './level.js';
import type { Level } from './level.js';
import { DIM_GLSL, EDGE } from './rays.js';
import type { Rays } from './rays.js';
import { SCREEN_READ } from './screen.js';
import { SHADE_READ } from './shade.js';
import type { Shade } from './shade.js';
import type { Soft } from './soft.js';
import type { Solids } from './solid.js';

/** The parts of the light, and the host's scene. solids makes the field, once the block stands.
 * cover is the picture from above, for a place that has one. effects are shaders of their own that need the sun's shadow and the lamps: each gets the GLSL of fieldSun() and lampAt(). */
export interface LightPlace { scene: Scene; parts: Parts; uReach: { value: Vector4 }; lit: Lit; soft: Soft; gi: Probes; shade: Shade; rays: Rays; rain: Rain; vehicles: Vehicles; solids: () => Solids; cover?: Cover; effects?: readonly { build: (glsl: string, uniforms: Uniforms) => void }[] }
/** Joins the parts of the light. */
export function makeLight({ scene, parts, uReach, lit: { uniforms }, soft, gi, shade, rays, rain, vehicles, solids, cover, effects = [] }: LightPlace) {
  // What the viewer wants. The uniforms follow it as soon as the soft light can take over.
  const wanted = { gi: true, rays: true };
  let built = false;
  function apply() {
    if (built && !(wanted.gi && wanted.rays) && !gi.softReady()) return;
    uniforms.uGi.value = wanted.gi ? 1 : 0;
    uniforms.uFull.value = wanted.rays ? 1 : 0;
    parts.mapBig(!wanted.rays || uniforms.uLow.value > 0);
    gi.soften();
  }
  /** One switch for bounced light, traced shadows and all reflections. Off, the soft light and the shadow map take their place. */
  function setFull(on: boolean) { wanted.gi = wanted.rays = on; apply(); }
  /** Sets the switches of graphics.ts one by one. */
  function setLight(flags: GraphicsFlags) {
    LEVEL.light = flags;
    wanted.gi = LEVEL.has('gi');
    wanted.rays = LEVEL.has('rays');
    apply();
  }
  /** Sets the level of detail, and with it all the switches. Low: the soft light, the shadow map and few rays through the picture.
   * Medium: contact shade and more rays. High: bounced light, traced shadows and traced reflections, with contact shade. */
  function setLevel(level: Level) { LEVEL.set(level); setLight(LIGHTING[level]); }
  /** Tells how low the sun stands: 0 is high, 1 is low. */
  function lowSun(k: number) {
    uniforms.uLow.value = k;
    parts.mapBig(!uniforms.uFull.value || k > 0);
  }
  let solid: Solids;
  async function build() {
    cover?.draw(parts.meshes);
    const { later } = await gi.build(solid);
    built = true;
    const done = later.then(apply).catch(err => console.warn('Diorama: no soft light', err));
    // The page waits for the soft light only when it opens with it.
    if (!(wanted.gi && wanted.rays)) await done;
  }
  /** Builds the light again after a lost context. */
  const relit = () => build();

  /** Builds the field and the probes, and lights every lit material with them. Call it once, when all parts and vehicles stand and before the first compile. */
  async function lightUp() {
    solid = solids();
    const mirror = await rays.build(solid.sun);
    const own = { uField: uniforms.uField, uSoft: uniforms.uSoft, uLampK: uniforms.uLampK };
    rain.build(`${solid.field}${soft.lampGlsl}`, own);
    for (const e of effects) e.build(`${solid.sun}${soft.lampGlsl}`, own);
    await build().catch(err => { parts.mapBig(true); uniforms.uFull.value = uniforms.uGi.value = 0; throw err; });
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
    if (uFar > 0.5) directLight.color *= fieldSun(giP, giN, inverseTransformDirection(directLight.direction, viewMatrix), uSunWide);
  }`)}
vec2 giSeen = screenShade(vViewPosition.z);
irradiance = ((uGi > 0.5 ? giAt(giP, giN) * PI : softAt(giP, giN)) + lampAt(giP, giN) * giSeen.y) * giSeen.x;`;
    const seen = new Set<Material>(), sharp: Mesh[] = [], block: Mesh[] = [], moved: Mesh[] = [];
    scene.traverse(o => {
      const list = (o as Mesh).material;
      if (!Array.isArray(list) && list?.userData.mirror === 'sharp') sharp.push(o as Mesh);
      if (!Array.isArray(list) && list?.userData.mirror && list.userData.move) moved.push(o as Mesh);
      if (!Array.isArray(list) && list?.userData.cut && !list.transparent) block.push(o as Mesh);
      for (const m of Array.isArray(list) ? list : list ? [list] : []) {
        if (!(m instanceof MeshStandardMaterial) || seen.has(m)) continue;
        seen.add(m);
        const was = m.onBeforeCompile, name = m.customProgramCacheKey(), look = m.userData.mirror as 'sharp' | 'soft' | undefined, shiny = !!look;
        m.onBeforeCompile = (s, r) => {
          was.call(m, s, r);
          Object.assign(s.uniforms, uniforms, shade.uniforms, rays.screen.uniforms, { uReach }, shiny ? { ...mirror, uTrace: vehicles.trace } : null);
          s.fragmentShader = s.fragmentShader.replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${solid.sun}${soft.glsl}uniform float uSunWide, uFull, uGi, uLow, uFar;\n${SCREEN_READ}${gi.glsl()}${look === 'soft' ? `uniform float uTrace;\n${DIM_GLSL}` : shiny ? MIRROR_READ + DIM_GLSL : NEAR_GLSL + SHADE_READ}`).replace('#include <lights_fragment_begin>', lights(shiny));
          if (shiny) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `if (uFull > 0.5) {${look === 'soft' ? mirrorBlur('giP', 'giN') : mirrorUse('giP', 'giN')}}
// The picture itself is the mirror. Where a ray finds nothing, the soft light shows.
else if (uScreenK.y > 0.0 && uScreenAt.x > 0.5 && uTrace > 0.0 && material.roughness < 0.45) {
  vec4 seen = screenMirror(vViewPosition.z, vec2(0.0));
  vec3 mir = mix(mirSoft(giP, inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix)), seen.rgb, seen.a) * 2.0 * uMirror;
  float share = uTrace * (1.0 - smoothstep(0.35, 0.45, material.roughness))${look === 'soft' ? ' * 0.6' : ''};
  radiance = mix(radiance, mir, share);
#ifdef USE_CLEARCOAT
  clearcoatRadiance = mix(clearcoatRadiance, mir, share);
#endif
}
#include <lights_fragment_end>`);
        };
        m.customProgramCacheKey = () => `${name}|glow`;
        m.needsUpdate = true;
      }
    });
    rays.add(sharp, block, moved);
  }
  return { setFull, setLight, setLevel, lowSun, relit, lightUp, screen: rays.screen, lampshade: rays.lamps };
}
export type Light = ReturnType<typeof makeLight>;
