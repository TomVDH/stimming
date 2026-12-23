import * as THREE from 'three';
import { orbitOn } from '../ways/pigeons.ts';
import { vars } from '../state.ts';
import { TOP } from '../values.ts';
import { CRUMB_BROWN, CRUMB_PALE, TINT } from '../main.ts';
import { LOAF_H, SLICES, T } from '../loaf.ts';
export const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3();

export function writeCrumbs() {
  const c = vars.crumbs;
  for (let i = 0; i < c.n; i++) {
    const s = c.on[i] ? c.s[i] * c.sweep : 0;
    E.set(c.spin[i], c.spin[i] * 1.7, 0);
    M4.compose(V.set(c.p[i * 3], c.p[i * 3 + 1], c.p[i * 3 + 2]), Q.setFromEuler(E), SC.set(s, s * 0.6, s));
    c.im.setMatrixAt(i, M4);
  }
  c.im.instanceMatrix.needsUpdate = true;
}
// at: the z the crumb starts near. kick: how hard it flies.
export function spawnCrumb(at = 0.02, kick = 1) {
  const c = vars.crumbs, i = c.head;
  c.head = (c.head + 1) % c.n;
  if (c.on[i] === 1) c.air--;
  c.on[i] = 1; c.air++;
  c.s[i] = 0.0035 + Math.random() * 0.006;
  // A party loaf throws confetti: bright, and larger than a crumb.
  if (vars.BREAD.party) { TINT.setHSL(Math.random(), 0.9, 0.56); c.s[i] *= 1.5; }
  else if (vars.puffTint) { TINT.copy(vars.puffTint); c.s[i] *= vars.puffBig; }
  // A balloon loaf sheds scraps of yellow latex.
  else if (vars.BREAD.balloon) TINT.setRGB(0.95, 0.78 + Math.random() * 0.12, 0.12);
  // A clockwork loaf sheds brass filings.
  else if (vars.BREAD.clock) TINT.setRGB(0.8, 0.62 + Math.random() * 0.1, 0.22);
  // A moss loaf sheds spores.
  else if (vars.BREAD.moss) { TINT.setRGB(0.55 + Math.random() * 0.3, 0.8, 0.25); c.s[i] *= 0.6; }
  // A sponge loaf sheds yellow crumbs of foam.
  else if (vars.BREAD.spongy) TINT.setRGB(0.98, 0.86 + Math.random() * 0.1, 0.2);
  // A magnet loaf sheds iron filings.
  else if (vars.BREAD.magnet) { const v = 0.2 + Math.random() * 0.2; TINT.setRGB(v, v, v * 1.1); c.s[i] *= 0.7; }
  // A jelly loaf sheds red drops.
  else if (vars.BREAD.jelly) TINT.setRGB(0.75 + Math.random() * 0.2, 0.08, 0.14);
  // A rice cake sheds soft white crumbs.
  else if (vars.BREAD.rice) { const v = 0.94 + Math.random() * 0.05; TINT.setRGB(v, v, v * 0.98); }
  // An ice loaf sheds white chips.
  else if (vars.BREAD.icy) TINT.setRGB(0.82 + Math.random() * 0.16, 0.92 + Math.random() * 0.06, 1);
  else TINT.copy(CRUMB_PALE).lerp(CRUMB_BROWN, Math.random() < 0.3 ? 1 : Math.random() * 0.25);
  c.im.setColorAt(i, TINT);
  c.im.instanceColor!.needsUpdate = true;
  c.spin[i] = Math.random() * 6;
  c.p.set([(Math.random() - 0.5) * SLICES * T, TOP + 0.02 + Math.random() * LOAF_H * 0.9, at - 0.01 + Math.random() * 0.02 * kick * kick], i * 3);
  c.v.set([(Math.random() - 0.5) * 0.25 * kick, (0.2 + Math.random() * 0.5) * kick, (kick > 1 ? Math.random() - 0.35 : 0.15 + Math.random() * 0.55) * kick * 0.8], i * 3);
}
export function stepCrumbs(dt: number) {
  const c = vars.crumbs;
  if (!c.air) return;
  const zeroG = orbitOn() && !vars.voidOn;
  for (let i = 0; i < c.n; i++) {
    if (c.on[i] !== 1) continue;
    const k = i * 3;
    // In the orbit scene there is no weight: a crumb drifts off, and is gone once it is far.
    const space = zeroG;
    if (!space) c.v[k + 1] -= 6.5 * dt;
    c.p[k] += c.v[k] * dt; c.p[k + 1] += c.v[k + 1] * dt; c.p[k + 2] += c.v[k + 2] * dt;
    c.spin[i] += dt * (space ? 2 : 9);
    if (space) { if (Math.abs(c.p[k]) > 3 || c.p[k + 1] > TOP + 2.5 || Math.abs(c.p[k + 2]) > 3) { c.on[i] = 0; c.air--; } continue; }
    // A crumb lands on the chute, or on the counter past its lip.
    const floor = (Math.abs(c.p[k]) < 0.49 && c.p[k + 2] < 0.46 ? TOP : 0) + c.s[i] * 0.5;
    if (c.p[k + 1] <= floor) { c.p[k + 1] = floor; c.on[i] = 2; c.air--; }
  }
}
export function clearCrumbs() { vars.crumbs.on.fill(0); vars.crumbs.air = 0; vars.crumbs.sweep = 1; }
// Confetti falls from above the loaf.
export function rainConfetti(count: number) {
  const c = vars.crumbs, z = vars.loaf.group.position.z;
  for (let k = 0; k < count; k++) {
    const i = c.head;
    spawnCrumb(z, 1);
    c.p.set([(Math.random() - 0.5) * 0.9, TOP + 0.45 + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.3], i * 3);
    c.v.set([(Math.random() - 0.5) * 0.3, -Math.random() * 0.3, (Math.random() - 0.5) * 0.3], i * 3);
  }
}
