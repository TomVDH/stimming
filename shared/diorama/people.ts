// A diorama's people as the flat silhouettes of figures.ts, on cards that turn to the lens. WebGL2, three.js 0.170 to 0.187.
import { DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import type { Scene } from 'three';
import { FIG_CARD_VS, FIG_GLSL, figureCards } from '../figures.js';
import { reduced } from '../stim.js';
import type { Person } from './crowd.js';
import type { Cut } from './cut.js';
import type { Folk } from './folk.js';
import { FOLK_FX } from './folk-fx.js';

/** One more figure: who rides in a vehicle or on a bicycle. gait is -1 on a bicycle, and 0 to 1 on foot. pose 15 holds a handlebar. */
export interface Figure { x: number; y: number; z: number; dx: number; dz: number; size?: number; build?: number; pose?: number; seed?: number; ph?: number; gait?: number; seen?: number }
export type Put = (figure: Figure) => void;
/** What the people need from the host. count is the most cards. more puts the figures that are not in the crowd; still is true for reduced motion. */
export interface PeoplePlace { scene: Scene; cut: Cut; folk: Folk; crowd: { all: Person[]; readonly t: number }; count: number; more?: (put: Put, still: boolean) => void; values?: Record<string, number> }
/** Makes the cards. values holds the knobs of FOLK_FX. */
export function makePeople({ scene, cut, folk, crowd, count, more, values = { ...FOLK_FX.defaults } }: PeoplePlace) {
  const cards = figureCards({ InstancedBufferGeometry, InstancedBufferAttribute, PlaneGeometry },
    Array.from({ length: count }, (_, i) => crowd.all[i % crowd.all.length]).map(p => ({ x: p.x, y: p.y, z: p.z, s: p.size, build: p.build, pose: p.pose, seed: p.seed, flip: 1 })));
  const spot = cards.getAttribute('aPos'), form = cards.getAttribute('aVar'), stride = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
  cards.setAttribute('aWalk', stride);

  const uBody = { value: 0 }, uRim = { value: 0 };
  /** Takes the knobs again. */
  const tune = () => { uBody.value = values.body; uRim.value = values.rim; };
  tune();
  const uTime = { value: 0 }, uDim = { value: 1 };
  /** The people's own light: 1 by day, and less in the dark. */
  const dim = (k: number) => { uDim.value = k; };
  const vertexShader = `attribute vec3 aWalk;
varying vec3 vWalk;
varying vec3 vP;
${FIG_CARD_VS}
void main() {
  vWalk = aWalk;
  vP = figCard(aPos.xyz);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;
  const FIGURE = `varying vec3 vWalk;
varying vec3 vP;
varying vec2 vQ;
varying vec4 vVar;
uniform vec4 uReach;
uniform float uTime;
${FIG_GLSL}
float figure() {
  vec2 hand;
  // A gait under 0 is one who rides a bicycle.
  if (vWalk.y < -0.5) return rider(vQ, vWalk.x, hand);
  return walker(vQ, vWalk.x, vWalk.y, 0.0, -1.0, vVar.x, vVar.y, uTime, vVar.z, hand);
}`;
  const ink = new ShaderMaterial({
    uniforms: { uReach: cut.uReach, uDark: cut.uDark, uTime, uBody, uRim, uDim },
    alphaToCoverage: true,
    // A card is flat, so its front must cast the shadow.
    shadowSide: DoubleSide,
    vertexShader,
    fragmentShader: `${FIGURE}
uniform vec3 uDark;
uniform float uBody, uRim, uDim;
void main() {
  float d = figure(), aa = max(fwidth(d), 0.004), a = smoothstep(aa, -aa, d) * vWalk.z;
${cut.fade}
  if (a < 0.02 || gone > 0.995) discard;
  gl_FragColor = vec4(uDim * vec3(uBody + uRim * smoothstep(-0.05, 0.0, d)), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uDark, gone);
}`,
  });
  // In the shadow pass the view matrix is the light's, so the card turns to the light.
  const depth = new ShaderMaterial({
    uniforms: { uReach: cut.uReach, uTime },
    vertexShader,
    fragmentShader: `#include <packing>
${FIGURE}
void main() {
  if (vWalk.z < 0.5 || figure() > 0.0 || vP.z > uReach.w) discard;
  gl_FragColor = packDepthToRGBA(gl_FragCoord.z);
}`,
  });
  const people = new Mesh(cards, ink);
  people.customDepthMaterial = depth;
  people.castShadow = true;
  people.frustumCulled = false;
  scene.add(people);

  /** Draws each person where the crowd has them, for a camera at bearing az in degrees. */
  function draw(az: number) {
    const a = az * Math.PI / 180, rx = Math.cos(a), rz = -Math.sin(a), still = reduced();
    let n = 0;
    folk.start(count);
    for (const p of crowd.all) {
      if (p.state === 'away') continue;
      // Nobody crosses the arms or holds a can on the move.
      const pose = p.gait > 0.5 && (p.pose === 2 || p.pose === 4) ? 0 : p.pose;
      spot.setXYZW(n, p.x, p.y, p.z, p.size);
      form.setXYZW(n, p.build, pose, p.seed, p.dx * rx + p.dz * rz < 0 ? -1 : 1);
      if (p.seen > 0.5) folk.put(n, p.x, p.y, p.z, p.size, p.build, pose, p.seed, p.ph, still ? 0 : p.gait);
      stride.setXYZ(n++, p.ph, still ? 0 : p.gait, p.seen);
    }
    const put: Put = ({ x, y, z, dx, dz, size = 1, build = 0, pose = 0, seed = 0.3, ph = 0, gait = 0, seen = 1 }) => {
      spot.setXYZW(n, x, y, z, size);
      if (seen > 0.5) folk.put(n, x, y, z, size, build, pose, seed, ph, gait);
      form.setXYZW(n, build, pose, seed, dx * rx + dz * rz < 0 ? -1 : 1);
      stride.setXYZ(n++, ph, gait, seen);
    };
    more?.(put, still);
    cards.instanceCount = n;
    uTime.value = crowd.t;
    folk.done(crowd.t);
    spot.needsUpdate = form.needsUpdate = stride.needsUpdate = true;
  }
  return { values, tune, dim, draw };
}
export type People = ReturnType<typeof makePeople>;
