// Load order: gun/gun runs first.
import './gun.ts';
import * as THREE from 'three';
import { reduced } from '../../../shared/stim.js';
import { state } from '../state.ts';
import { rnd, scene } from '../setup.ts';
import { AX, AX_UP, barrelPt, yUp } from '../world/axis.ts';
import { U } from '../world/uniforms.ts';
import { HEAD } from '../sky/atmosphere.ts';
import { GROUND_C } from '../world/ground.ts';
import { PBR } from './gun.ts';
import { FLAP } from './flap.ts';
import { bq } from '../play/shot.ts';

/* ---------- the spent case: thrown from the breech before the gun parks ---------- */
// A brass case, 64 m long; it lies where it lands until Reset.
const CASE_GEO = new THREE.LatheGeometry([[0, 0], [13.5, 0], [13.5, 2.5], [12, 3.6], [12, 52], [10, 57], [10, 64], [8.6, 64], [8.6, 60]].map(([x, y]) => new THREE.Vector2(x, y - 32)), 28);
export const caseMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uCaseHeat: { value: 0 }, uBrass: { value: new THREE.Vector3(0.8, 0.6, 0.3) }, uGroundC: { value: new THREE.Vector3(...GROUND_C) } },
  vertexShader: /* glsl */`varying vec3 vP, vN, vO;
  void main() { vO = position; vP = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */`varying vec3 vP, vN, vO;
  uniform vec3 uBrass; uniform float uCaseHeat;
  ${HEAD}
  ${PBR}
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
    // Brass is metal at the base; soot turns the mouth to a rough dielectric.
    float tarn = k3fbm(vO * 0.08), soot = smoothstep(14.0, 32.0, vO.y + 6.0 * tarn);
    float metal = 1.0 - soot, rough = mix(0.32 + 0.2 * tarn, 0.85, soot);
    vec3 alb = vec3(0.03, 0.028, 0.025);
    vec3 F0 = mix(vec3(0.04), uBrass * (0.8 + 0.3 * tarn), metal);
    float vis = sunVis(vP);
    vec3 col = pbrLight(alb, metal, rough, F0, N, V, uSun, uSunC * 2.4 * vis) + pbrSky(alb, metal, rough, F0, N, V, 1.0);
    col += (keyLight(N) + blastLight(vP)) * (alb * (1.0 - metal) + F0 * metal * 0.5);
    // A dull red glow at the base fades in a few seconds.
    col += vec3(0.8, 0.12, 0.02) * uCaseHeat * uCaseHeat * 0.6 * (1.0 - soot);
    gl_FragColor = vec4(k2haze(col, vP), 1.0);
  }`,
});
export const caseMesh = new THREE.Mesh(CASE_GEO, caseMat);
caseMesh.visible = false;
scene.add(caseMesh);
// p, v: place and speed. w: spin axis times rate. lt: landing time.
state.spent = null;
// The case is 64 m long: stylised gravity, as the debris has, reads as weight.
const CASE_G = 38;
export function ejectCase() {
  if (reduced()) return;
  // The case leaves the housing's flank, back and up, toward the eye's side.
  // A heavy case leaves slowly and turns slowly: a shove, not a flick.
  // It leaves through the flap's port.
  const p = barrelPt(FLAP.a, FLAP.x + 3, FLAP.u - FLAP.h / 2, new THREE.Vector3());
  const side = new THREE.Vector3(state.CY, 0, -state.SY), back = AX.clone().negate();
  const v = side.multiplyScalar(150 + 25 * rnd()).addScaledVector(back, 70 + 10 * rnd()).addScaledVector(AX_UP, 95);
  // Tip the mouth over the base. A smaller roll catches the light on the brass.
  const w = new THREE.Vector3(state.CY, 0, -state.SY)
    .addScaledVector(AX_UP, 0.28 * (rnd() - 0.5)).addScaledVector(AX, 0.25 + 0.2 * rnd())
    .multiplyScalar(1.05 + 0.35 * rnd());
  caseMesh.quaternion.setFromUnitVectors(yUp, AX).multiply(new THREE.Quaternion().setFromAxisAngle(yUp, rnd() * 6));
  state.spent = { t0: state.simT, p, v, w, lt: -1, bounce: 0 };
  caseMesh.position.copy(p); caseMesh.visible = true;
  caseMat.uniforms.uCaseHeat.value = 1;
}
const spinQ = new THREE.Quaternion(), contactQ = new THREE.Quaternion(), restQ = new THREE.Quaternion();
const axis = new THREE.Vector3(), flat = new THREE.Vector3();
export function stepCase(dt: number) {
  if (!state.spent) return;
  const s = state.spent, u = caseMat.uniforms;
  u.uCaseHeat.value *= Math.exp(-dt / 3);
  if (s.lt >= 0 && s.bounce >= 2) return;
  if (s.lt < 0) {
    s.p.addScaledVector(s.v, dt);
    s.p.y -= 0.5 * CASE_G * dt * dt;
    s.v.y -= CASE_G * dt;
    spinQ.setFromAxisAngle(bq.copy(s.w).normalize(), s.w.length() * dt);
    caseMesh.quaternion.premultiply(spinQ);
  } else {
    // The first rim strike kills most of the speed. Settle over one low hop.
    const t = Math.min(1, (state.simT - s.lt) / 0.8);
    s.p.addScaledVector(s.v, dt * (1 - t));
    caseMesh.quaternion.slerpQuaternions(contactQ, restQ, THREE.MathUtils.smoothstep(t, 0, 1));
    if (t === 1) s.bounce = 2;
  }
  // The lower rim touches first, even if the case is nearly upright.
  axis.copy(yUp).applyQuaternion(caseMesh.quaternion);
  const radial = Math.hypot(axis.x, axis.z);
  const base = 32 * axis.y + 13.5 * radial, shoulder = -20 * axis.y + 12 * radial;
  const h = Math.max(base, shoulder, -32 * axis.y + 10 * radial);
  if (s.lt < 0 && s.p.y <= h) {
    s.lt = state.simT; s.bounce = 1;
    s.v.multiplyScalar(0.2); s.v.y = 0;
    contactQ.copy(caseMesh.quaternion);
    flat.set(axis.x, 0, axis.z);
    if (flat.lengthSq() < 1e-6) flat.set(1, 0, 0);
    restQ.setFromUnitVectors(axis, flat.normalize()).multiply(contactQ);
    const rim = h === base ? -32 : h === shoulder ? 20 : 32;
    state.caseDust = { t0: s.lt, P: s.p.clone().addScaledVector(axis, rim).setY(0) };
  }
  if (s.lt >= 0) {
    const age = Math.min(0.8, state.simT - s.lt);
    s.p.y = h + 0.5 * CASE_G * age * (0.8 - age);
  }
  caseMesh.position.copy(s.p);
}
