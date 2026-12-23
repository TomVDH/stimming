import { linFit } from '../../../shared/stim.js';
import { type Vec3 } from '../values.ts';
import { people, served } from '../people/people.ts';
import { SAUCES } from '../palette.ts';
import { coneFries, coneG, dollop, dollopMat } from '../main.ts';
export const coneState = { t: -1, taker: null };

export function fillCone(sauce: string) {
  const sc = SAUCES.find(o => o.value === sauce) ?? SAUCES[0];
  dollopMat.uniforms.uSauce.value.set(...linFit(...sc.lch) as Vec3);
  coneG.visible = true;
  coneState.t = 0;
  coneState.taker = null;
}
export function stepCone(dt: number) {
  if (coneState.t < 0) return;
  coneState.t += dt;
  const t = coneState.t;
  // The fries rise in, then the sauce drops and settles with a squash.
  coneFries.scale.y = Math.min(1, t / 0.5);
  coneFries.position.y = -0.1 * (1 - Math.min(1, t / 0.5));
  const td = Math.max(0, t - 0.7);
  const fall = Math.min(1, td / 0.25);
  dollop.visible = t > 0.7;
  dollop.position.y = 0.33 + 0.5 * (1 - fall) * (1 - fall);
  const squash = fall >= 1 ? 1 - 0.35 * Math.exp(-(td - 0.25) * 9) * Math.cos((td - 0.25) * 30) : 1;
  dollop.scale.set(1 / Math.sqrt(squash), squash * 0.75, 1 / Math.sqrt(squash));
  // Then it goes out: the first one waiting at the window takes it.
  if (t > 1.6) {
    const f = people.find(o => o.state === 'wait');
    if (f) { served(f); coneG.visible = false; coneState.t = -1; }
  }
}
