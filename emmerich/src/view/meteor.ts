// Meteor view: the FX style draws the falling head and its trail.
import * as THREE from 'three/webgpu';
import { METEOR } from '../sim/meteor.ts';
import { heightAt } from '../sim/terrain.ts';
import { TICK } from '../sim/clock.ts';
import toy from './fxstyles/toy.ts';
import { getStyle, knobUniforms, slotFor, getShipped } from './fxstyles/index.ts';
import { createFxContext } from './particles.ts';
import { fxLook as L, LOOK_DEFAULTS } from './fxlook.ts';

// A rock without a strike radius draws at the medium size.
const MEDIUM_R = 100;

// The look rig holds the head light: peak candela, reach and colour.
// The reach keeps a pool of light sweeping, not the whole map.

// One meteor light lives for the whole session, like the blast light.
export function createMeteorLight() {
  return new THREE.PointLight(LOOK_DEFAULTS.meteorColour, 0, LOOK_DEFAULTS.meteorReach, 2);
}

export function createMeteorView(scene, world, { particles, light, now = () => world.time, style = getStyle('toy'), sky = null, fxLight = null, player = null }) {
  // Without a particle view the head builds and syncs its own inputs.
  const own = particles?.ctx ? null : createFxContext({ style, sky, fxLight });
  const shared = particles?.ctx ?? own.ctx;
  // Each live rock gets a head; heads read shared inputs and the style's knobs.
  const makeHead = () => (style.meteor ?? toy.meteor)({ styleKnobs: knobUniforms(style), knobs: shared.knobs, sun: shared.sun, fxLight: shared.fxLight, uTime: shared.uTime });
  const trail = style.trail ?? toy.trail;
  const burst = (name, o) => particles?.burst(name, o);
  const dir = new THREE.Vector3();
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  // One head slot per live rock: its meteor id, head, group and last point.
  const makeRock = () => {
    const head = makeHead();
    const g = new THREE.Group();
    for (const m of head.parts) g.add(m);
    group.add(g);
    return { id: -1, head, g, last: null };
  };
  // The first head exists from load, so the warm-up compiles it.
  const rocks = [makeRock()];
  const free = (r) => { r.id = -1; r.last = null; r.g.visible = false; };
  // Heads past the first are disposed once their rock lands.
  const trim = () => {
    while (rocks.length > 1 && rocks[rocks.length - 1].id === -1) {
      const r = rocks.pop();
      group.remove(r.g);
      r.head.dispose();
    }
  };

  return {
    group,
    get heads() { return rocks.filter((r) => r.id !== -1).length; },
    sync() {
      const t = now();
      if (own) { own.ctx.uTime.value = t; own.sync(); }
      const live = (world.meteors ?? []).filter((m) => !m.done);
      group.visible = live.length > 0;
      for (const r of rocks) if (r.id !== -1 && !live.some((m) => m.id === r.id)) free(r);
      trim();
      if (!live.length) { light.intensity = 0; return; }
      // The light rides the rock nearest its impact.
      let lead = null;
      for (const m of live) {
        let r = rocks.find((x) => x.id === m.id);
        if (!r) {
          r = rocks.find((x) => x.id === -1) ?? (rocks.push(makeRock()), rocks[rocks.length - 1]);
          r.id = m.id;
          r.last = null;
        }
        r.g.visible = true;
        // Each rock falls over its own approach time; heavy rocks fall slower.
        // A rock without an impact tick falls over the default approach.
        const approach = m.t1 === undefined ? METEOR.approach : Math.max(TICK, (m.t1 - m.t0) * TICK);
        const s = Math.min(1, Math.max(0, (t - m.t0 * TICK) / approach));
        const gy = heightAt(world.terrain, m.x, m.z);
        const x = m.from.x + (m.x - m.from.x) * s, y = m.from.y + (gy - m.from.y) * s, z = m.from.z + (m.z - m.from.z) * s;
        r.g.position.set(x, y, z);
        // Thicker air near the ground: the trail grows hotter and denser as it falls.
        const k = 0.25 + 0.75 * Math.pow(s, 1.4);
        if (!lead || s > lead.s) lead = { s, x, y, z, k };
        dir.set(m.x - m.from.x, gy - m.from.y, m.z - m.from.z).normalize();
        r.head.update({ k, t, dir, r: m.r ?? MEDIUM_R });
        if (!r.last) { r.last = [x, y, z]; continue; }
        const len = Math.hypot(x - r.last[0], y - r.last[1], z - r.last[2]);
        if (len < 0.5) continue;
        // An fx.json trail effect plays per segment; its counts are per metre.
        const slot = player && slotFor(style, getShipped(), 'trail');
        if (slot?.mode !== 'replace') trail({ x: r.last[0], y: r.last[1], z: r.last[2], to: [x, y, z], len, k, r: m.r ?? MEDIUM_R, left: approach * (1 - s) }, burst, toy);
        if (slot) player.play(slot.effect, { x: r.last[0], y: r.last[1], z: r.last[2], to: [x, y, z], perMetre: len });
        r.last = [x, y, z];
      }
      light.position.set(lead.x, lead.y, lead.z);
      light.intensity = L.meteorIntensity.value * lead.k;
      light.distance = L.meteorReach.value;
      light.color.copy(L.meteorColour.value);
    },
    // Reset rewinds time, so every rock slot frees and extra heads go.
    reset() {
      for (const r of rocks) free(r);
      trim();
      group.visible = false;
      light.intensity = 0;
    },
    dispose() {
      scene.remove(group);
      light.intensity = 0;
      for (const r of rocks) r.head.dispose();
    },
  };
}
