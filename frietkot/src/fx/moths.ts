/* ---------- moths ---------- */
// Moths hold a light at a fixed angle, so they spiral round it instead of flying straight in.
// Each one loops its lamp, darts in now and then, and drifts to another light after a while.
import { reduced } from '../../../shared/stim.js';
import { rnd } from '../palette.ts';
import { MOTH_LIGHTS, mothPos, moths, mothsOn } from '../main.ts';
export const MOTHS = 5;

export function stepMoths(dt: number) {
  if (!mothsOn) return;
  const calm = reduced();
  moths.forEach((m, i) => {
    m.ph += dt;
    m.flap += dt * (calm ? 6 : 38 + 6 * Math.sin(m.ph * 3));
    // Now and then a moth leaves for another light.
    if ((m.next -= dt) <= 0) { m.from = m.to; m.to = Math.floor(rnd() * MOTH_LIGHTS.length); m.mix = 0; m.next = 6 + rnd() * 12; }
    m.mix = Math.min(1, m.mix + dt * 0.6);
    // A sudden dart at the lamp, then out again.
    if (rnd() < dt * 0.25) m.dart = 1;
    m.dart = Math.max(0, m.dart - dt * 3);
    m.a += dt * m.w * (calm ? 0.3 : 1);
    const r = m.r0 * (0.6 + 0.4 * Math.sin(m.ph * 1.7 + i)) * (1 - 0.8 * m.dart);
    const a = MOTH_LIGHTS[m.from], b = MOTH_LIGHTS[m.to], u = m.mix * m.mix * (3 - 2 * m.mix);
    const cx = a[0] + (b[0] - a[0]) * u, cy = a[1] + (b[1] - a[1]) * u, cz = a[2] + (b[2] - a[2]) * u;
    // Erratic: the spiral wobbles in all three axes.
    m.p.set(cx + Math.cos(m.a) * r + 0.04 * Math.sin(m.ph * 11 + i),
            cy + Math.sin(m.a * 1.3) * r * 0.6 + 0.05 * Math.sin(m.ph * 7.3),
            cz + 0.15 + Math.sin(m.a) * r * 0.5);
    mothPos.array.set([m.p.x, m.p.y, m.p.z, m.flap], i * 4);
  });
  mothPos.needsUpdate = true;
}
