/* ---------- the clockwork ---------- */
// What a clockwork loaf is full of: gears and springs that fly out, and a cuckoo on a stick.
import * as THREE from 'three';
import { AIM } from './ring.ts';
import { col, S } from '../util.ts';
import { type WorkBit } from '../types.ts';
import { vars } from '../state.ts';
import { TOP } from '../values.ts';
import { V } from '../fx/crumbs.ts';
export const works: { bits: WorkBit[]; air: number; bird: THREE.Group } = { bits: [], air: 0, bird: null as unknown as THREE.Group };
// Throws every gear and spring out of the loaf at (x, y, z).
export function throwWorks(x: number, y: number, z: number) {
  for (const b of works.bits) {
    b.m.visible = true; b.on = 1;
    b.m.position.set(x + (Math.random() - 0.5) * 0.5, y + Math.random() * 0.1, z + (Math.random() - 0.5) * 0.1);
    b.v.set((Math.random() - 0.5) * 1.8, 1.2 + Math.random() * 1.8, 0.2 + Math.random() * 1.5);
    b.w.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16);
    b.m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
  }
  works.air = works.bits.length;
}
// Lets every stuck part go: it falls off and bounces to rest.
export function dropWorks() {
  for (const b of works.bits) {
    if (b.on !== 4 && b.on !== 3) continue;
    b.on = 1;
    b.v.set((Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 1.4, 0.3 + Math.random() * 1.2);
  }
  works.air = works.bits.length;
}
export function clearWorks() { for (const b of works.bits) { b.m.visible = false; b.on = 0; } works.air = 0; }

export function buildWorks() {
  const brass = new THREE.MeshStandardMaterial({ color: col(0.72, 0.11, 86), metalness: 1, roughness: 0.34 });
  const steel = new THREE.MeshStandardMaterial({ color: col(0.8, 0.01, 250), metalness: 1, roughness: 0.3 });
  // A gear: a toothed disc with a hole.
  const gear = (teeth: number) => {
    const sh = new THREE.Shape();
    for (let i = 0; i < teeth * 4; i++) {
      const a = (i / (teeth * 4)) * Math.PI * 2, r = i % 4 < 2 ? 0.036 : 0.028;
      if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.009, 0, Math.PI * 2, true);
    sh.holes.push(hole);
    return new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false });
  };
  // A spring: a short helix of steel wire.
  const helix = new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.8) * 0.014, i * 0.0016, Math.sin(i * 0.8) * 0.014)));
  const geos = [gear(10), gear(8), gear(12), new THREE.TubeGeometry(helix, 80, 0.0025, 6)];
  for (let i = 0; i < 22; i++) {
    const spring = i % 5 === 4, m = new THREE.Mesh(spring ? geos[3] : geos[i % 3], spring ? steel : brass);
    m.scale.setScalar(spring ? 1.2 : 0.6 + (i % 4) * 0.28);
    m.castShadow = true; m.visible = false;
    vars.scene.add(m);
    works.bits.push({ m, v: new THREE.Vector3(), w: new THREE.Vector3(), on: 0, r: spring ? 0.02 : 0.036 * m.scale.x });
  }
  // The cuckoo: a small yellow bird on a brass stick.
  const bird = new THREE.Group(), yellow = new THREE.MeshStandardMaterial({ color: col(0.86, 0.17, 95), roughness: 0.6 });
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 8), brass);
  stick.position.y = -0.2;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), yellow);
  body.scale.set(0.9, 0.9, 1.3);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), yellow);
  head.position.set(0, 0.035, 0.04);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.03, 8), new THREE.MeshStandardMaterial({ color: col(0.66, 0.19, 45), roughness: 0.5 }));
  beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.033, 0.075);
  const eyeG = new THREE.SphereGeometry(0.005, 8, 6), eyeM = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(eyeG, eyeM); e.position.set(sx * 0.016, 0.045, 0.058); bird.add(e); }
  bird.add(stick, body, head, beak);
  bird.traverse(o => { o.castShadow = true; });
  bird.visible = false;
  vars.scene.add(bird);
  works.bird = bird;
}
// Moves the parts in the air: they bounce on the deck or the board, and come to rest.
export function stepWorks(dt: number) {
  if (!works.air) return false;
  for (const b of works.bits) {
    if (b.on === 3 || b.on === 4) {
      // A part on its way to the magnet speeds up as it nears; a stuck part rides the loaf.
      const p = b.m.position, g = vars.loaf.group;
      AIM.copy(b.to!).add(g.position);
      if (b.on === 4) { p.copy(AIM); continue; }
      if ((b.wait! -= dt) > 0) continue;
      b.sp! += dt * 7;
      const d = p.distanceTo(AIM), go = b.sp! * dt;
      b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt;
      if (d <= go + 0.01) { p.copy(AIM); b.on = 4; S.jolt = Math.max(S.jolt, 0.16); }
      else p.addScaledVector(V.copy(AIM).sub(p).normalize(), go);
      continue;
    }
    if (b.on !== 1) continue;
    const p = b.m.position;
    b.v.y -= 6 * dt;
    p.addScaledVector(b.v, dt);
    b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt; b.m.rotation.z += b.w.z * dt;
    // The deck holds a part that is over it; past its edge the part falls to the board.
    const floor = (Math.abs(p.x) < 0.5 && p.z < 0.47 && p.z > -0.47 && p.y > TOP - 0.05 ? TOP : 0) + 0.006;
    if (p.y < floor) {
      p.y = floor;
      if (b.v.y < -0.5) { b.v.y *= -0.38; b.v.x *= 0.6; b.v.z *= 0.6; b.w.multiplyScalar(0.5); }
      else { b.on = 2; works.air--; b.m.rotation.set(Math.PI / 2, 0, b.m.rotation.z); }
    }
  }
  return true;
}
// Pulls every gear and spring in from all round, onto the loaf. A part sticks where it lands.
export function pullWorks() {
  works.bits.forEach((b, i) => {
    const a = (i / works.bits.length) * Math.PI * 2;
    b.m.visible = true; b.on = 3;
    b.m.position.set(Math.cos(a) * (1.6 + Math.random() * 0.8), TOP + 0.2 + Math.random() * 1.0, vars.loaf.group.position.z + Math.sin(a) * (1.0 + Math.random() * 0.6) + 0.5);
    // to: where on the loaf it sticks, in the loaf's own space.
    b.to = new THREE.Vector3((Math.random() - 0.5) * 0.56, 0.05 + Math.random() * 0.18, (Math.random() < 0.5 ? -1 : 1) * 0.125);
    if (Math.random() < 0.4) b.to.set((Math.random() - 0.5) * 0.56, 0.23, (Math.random() - 0.5) * 0.14);
    b.wait = Math.random() * 0.7; b.sp = 0;
    b.w.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
  });
  works.air = works.bits.length;
}
