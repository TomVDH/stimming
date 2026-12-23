/* ---------- sparks ---------- */
import { S } from '../util.ts';
import { vars } from '../state.ts';
import { TOP } from '../values.ts';
import { frozen } from '../main.ts';
import { endGrab, grab } from '../input.ts';
import { LOAF_H, SLICES, T } from '../loaf.ts';
import { M4, Q, SC, V } from './crumbs.ts';
export function writeSparks() {
  const k = vars.sparks;
  for (let i = 0; i < k.n; i++) {
    const sz = k.life[i] > 0 ? 0.0036 * Math.min(1, k.life[i] * 2.5) : 0;
    M4.compose(V.set(k.p[i * 3], k.p[i * 3 + 1], k.p[i * 3 + 2]), Q.identity(), SC.set(sz, sz, sz));
    k.im.setMatrixAt(i, M4);
  }
  k.im.instanceMatrix.needsUpdate = true;
}
// The sparks leave the blade line, at the top of the loaf.
// ember: slow sparks that drift up from the loaf, where it is now.
export function spawnSparks(count: number, ember: false | number = false) {
  const k = vars.sparks;
  for (let c = 0; c < count; c++) {
    const i = k.head;
    k.head = (k.head + 1) % k.n;
    if (k.life[i] <= 0) k.live++;
    k.life[i] = 0.5 + Math.random() * 0.6;
    k.p.set([(Math.random() - 0.5) * SLICES * T, TOP + LOAF_H * (0.55 + Math.random() * 0.4), 0.01], i * 3);
    k.v.set([(Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 1.8, 0.3 + Math.random() * 1.6], i * 3);
    if (ember) {
      k.life[i] = 0.8 + Math.random() * 1.1;
      k.p[i * 3 + 2] = vars.loaf.group.position.z + (Math.random() - 0.5) * 0.2 * ember;
      k.v.set([(Math.random() - 0.5) * 0.5 * ember, 0.5 + Math.random() * 1.1 * ember, (Math.random() - 0.5) * 0.5 * ember], i * 3);
    }
  }
}
export function stepSparks(dt: number) {
  const k = vars.sparks;
  if (!k.live) return;
  for (let i = 0; i < k.n; i++) {
    if (k.life[i] <= 0) continue;
    const j = i * 3;
    // Embers are light: they fall slowly.
    k.v[j + 1] -= (vars.BREAD.hot ? 1.6 : 5) * dt;
    k.p[j] += k.v[j] * dt; k.p[j + 1] += k.v[j + 1] * dt; k.p[j + 2] += k.v[j + 2] * dt;
    k.life[i] -= dt;
    if (k.life[i] <= 0 || k.p[j + 1] < TOP) { k.life[i] = 0; k.live--; }
  }
  writeSparks();
}
// The loaf stops the blades dead: sparks, a jolt, and the lever kicks back.
export function jam() {
  // A sponge springs back up with a wobble.
  if (vars.BREAD.spongy) S.wob = 1;
  S.gate++; S.kick = true; S.jolt = 1; S.pull++;
  spawnSparks(frozen ? 14 : 46);
  if (grab.lever) endGrab();
}
