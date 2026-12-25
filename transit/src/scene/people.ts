// The people as the shared flat silhouettes, on cards that turn to the lens.
import { DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { FIG_CARD_VS, FIG_GLSL, figureCards } from '../../../shared/figures.js';
import { reduced } from '../../../shared/stim.js';
import { MOST, peopleAt } from '../busy.ts';
import { makeCrowd } from '../crowd.ts';
import { opensAt } from '../hour.ts';
import { placeCyclists, RIDERS } from './cyclists.ts';
import { folkDone, folkPut, folkStart } from './folk.ts';
import { FADE, uDark, uReach } from './grey.ts';
import { rail, riders, SEATS } from './rail.ts';
import { BUS_SEATS, busRiders, road } from './traffic.ts';
import { scene } from './world.ts';

// The last cards are for the people who ride in the trains, trams and buses, and for the cyclists.
// A phone shows half the crowd.
const SHARE = matchMedia('(pointer: coarse)').matches ? 0.5 : 1;
const COUNT = Math.round(MOST.people * 1.25 * SHARE), CARDS = COUNT + SEATS + BUS_SEATS + RIDERS;
export const crowd = makeCrowd(COUNT, rail.all, road, 5, peopleAt(opensAt()) * SHARE);
/** Fills or empties the hub, as crowd.busy() does. */
export const busyPeople = (n: number, how: 'now' | 'fade' | 'walk') => crowd.busy(n * SHARE, how);

const cards = figureCards({ InstancedBufferGeometry, InstancedBufferAttribute, PlaneGeometry },
  Array.from({ length: CARDS }, (_, i) => crowd.all[i % COUNT]).map(p => ({ x: p.x, y: p.y, z: p.z, s: p.size, build: p.build, pose: p.pose, seed: p.seed, flip: 1 })));
const spot = cards.getAttribute('aPos'), form = cards.getAttribute('aVar'), stride = new InstancedBufferAttribute(new Float32Array(CARDS * 3), 3);
cards.setAttribute('aWalk', stride);

/** The ink and its rim. The Dev sheet (?dev) edits them. */
export const INK = { body: { value: 0.012 }, rim: { value: 0.16 } };
const uTime = { value: 0 }, uDim = { value: 1 };
/** The people's own light: 1 by day, and less in the dark. */
export const dim = (k: number) => { uDim.value = k; };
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
  uniforms: { uReach, uDark, uTime, uBody: INK.body, uRim: INK.rim, uDim },
  alphaToCoverage: true,
  // A card is flat, so its front must cast the shadow.
  shadowSide: DoubleSide,
  vertexShader,
  fragmentShader: `${FIGURE}
uniform vec3 uDark;
uniform float uBody, uRim, uDim;
void main() {
  float d = figure(), aa = max(fwidth(d), 0.004), a = smoothstep(aa, -aa, d) * vWalk.z;
${FADE}
  if (a < 0.02 || gone > 0.995) discard;
  gl_FragColor = vec4(uDim * vec3(uBody + uRim * smoothstep(-0.05, 0.0, d)), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uDark, gone);
}`,
});
// In the shadow pass the view matrix is the light's, so the card turns to the light.
const depth = new ShaderMaterial({
  uniforms: { uReach, uTime },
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
export function placePeople(az: number) {
  const a = az * Math.PI / 180, rx = Math.cos(a), rz = -Math.sin(a), still = reduced();
  let n = 0;
  folkStart(CARDS);
  for (const p of crowd.all) {
    if (p.state === 'away') continue;
    // Nobody crosses the arms or holds a can on the move.
    const pose = p.gait > 0.5 && (p.pose === 2 || p.pose === 4) ? 0 : p.pose;
    spot.setXYZW(n, p.x, p.y, p.z, p.size);
    form.setXYZW(n, p.build, pose, p.seed, p.dx * rx + p.dz * rz < 0 ? -1 : 1);
    if (p.seen > 0.5) folkPut(n, p.x, p.y, p.z, p.size, p.build, pose, p.seed, p.ph, still ? 0 : p.gait);
    stride.setXYZ(n++, p.ph, still ? 0 : p.gait, p.seen);
  }
  const ride = (k: number, x: number, y: number, z: number, dx: number, dz: number, drives = false) => {
    const p = crowd.all[k];
    // A driver is an adult with the arms down.
    const size = drives ? 1 : p.size, build = drives ? 0 : p.build, pose = drives || p.pose === 2 || p.pose === 4 ? 0 : p.pose;
    spot.setXYZW(n, x, y, z, size);
    folkPut(n, x, y, z, size, build, pose, p.seed, 0, 0);
    form.setXYZW(n, build, pose, p.seed, dx * rx + dz * rz < 0 ? -1 : 1);
    stride.setXYZ(n++, 0, 0, 1);
  };
  riders(ride);
  busRiders((k, x, y, z, dx, dz, drives) => ride(SEATS + k, x, y, z, dx, dz, drives));
  placeCyclists((x, y, z, dx, dz, rides, ph, gait, seen, build) => {
    // One who stands or walks holds the handlebar.
    const step = rides ? -1 : still ? 0 : gait, pose = rides ? 0 : 15;
    spot.setXYZW(n, x, y, z, 1);
    form.setXYZW(n, build, pose, 0.3, dx * rx + dz * rz < 0 ? -1 : 1);
    if (seen > 0.5) folkPut(n, x, y, z, 1, build, pose, 0.3, ph, step);
    stride.setXYZ(n++, ph, step, seen);
  });
  cards.instanceCount = n;
  uTime.value = crowd.t;
  folkDone(crowd.t);
  spot.needsUpdate = form.needsUpdate = stride.needsUpdate = true;
}
