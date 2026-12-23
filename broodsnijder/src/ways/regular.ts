import * as THREE from 'three';
import { col, S, tween } from '../util.ts';
import { vars } from '../state.ts';
import { TOP } from '../values.ts';
import { loafZ } from '../machine/pose.ts';
import { hover } from '../input.ts';
import { markTwinkle } from '../fx/screen.ts';
import { spawnCrumb, V } from '../fx/crumbs.ts';
import { back, io, out } from '../arrivals.ts';
export function buildHook() {
  const steel = new THREE.MeshStandardMaterial({ color: col(0.6, 0.01, 250), metalness: 1, roughness: 0.35 });
  vars.hookSet = new THREE.Group();
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.009, 8, 20, Math.PI * 1.5), steel);
  hook.rotation.set(0, 0, Math.PI * 0.75);
  hook.position.y = 0.02;
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 3, 6), steel);
  chain.position.y = 0.06 + 1.5;
  vars.hookSet.add(hook, chain);
  vars.hookSet.traverse(o => { o.castShadow = true; });
  vars.hookSet.visible = false;
  vars.scene.add(vars.hookSet);
}
// The four regular ways in besides the hop. Each ends with the loaf in the cradle, square.
export async function putOnBy(way: string) {
  const ep = vars.epoch;
  S.mode = 'placing';
  const g = vars.loaf.group, from = g.position.clone(), to = new THREE.Vector3(0, TOP, loafZ(0));
  g.rotation.order = 'ZYX';
  if (way === 'toss') {
    // Thrown from the board in a high arc, turning twice end over end; it lands, bounces once, and sits.
    S.take = 'tossCam';
    await tween(1.05, k => { g.position.lerpVectors(from, to, k); g.position.y += Math.sin(k * Math.PI) * 1.0; g.rotation.set(0, 0, k * Math.PI * 4); }, v => v);
    if (ep !== vars.epoch) return;
    S.jolt = 0.5;
    for (let i = 0; i < 8; i++) spawnCrumb(to.z, 1);
    await tween(0.3, k => { g.position.copy(to); g.position.y += Math.sin(k * Math.PI) * 0.07; g.rotation.set(0, 0, 0); }, v => v);
  } else if (way === 'shove') {
    // It hops to the far edge of the deck, then is shoved in across it, skids, and rocks to a stop.
    S.take = 'shoveCam';
    const edge = new THREE.Vector3(-0.44, TOP, to.z);
    await tween(0.45, k => { g.position.lerpVectors(from, edge, k); g.position.y += Math.sin(k * Math.PI) * 0.6; }, io);
    if (ep !== vars.epoch) return;
    await tween(0.2, () => {});
    if (ep !== vars.epoch) return;
    S.jolt = 0.3;
    await tween(0.5, k => { g.position.lerpVectors(edge, to, out(k)); g.rotation.set(0, 0, Math.sin(k * 14) * 0.06 * (1 - k)); }, v => v);
  } else if (way === 'hook') {
    // A hook on a chain lowers it from high over the frame, swaying, and lets go just above the cradle.
    S.take = 'hookCam';
    S.loafOn = 0;
    const high = new THREE.Vector3(0, TOP + 1.5, to.z);
    g.position.copy(high);
    S.loafOn = 1; S.hookOn = 1;
    await tween(1.6, k => { g.position.lerpVectors(high, new THREE.Vector3(0, TOP + 0.05, to.z), io(k)); g.position.x = Math.sin(k * 9) * 0.06 * (1 - k); g.rotation.set(0, 0, Math.sin(k * 9 + 0.5) * 0.08 * (1 - k)); }, v => v);
    if (ep !== vars.epoch) return;
    await tween(0.25, () => {});
    if (ep !== vars.epoch) return;
    // It lets go: the loaf drops the last bit, and the hook goes back up.
    S.hookOn = 0; S.jolt = 0.35;
    g.position.copy(to); g.rotation.set(0, 0, 0);
    await tween(0.35, () => {});
  } else if (way === 'blink') {
    // Gone from the board with a twinkle; a beat later it pops into the cradle with another.
    markTwinkle(V.copy(from).setY(from.y + 0.15));
    await tween(0.3, k => { S.tw = k; S.grow = 1 - k; }, v => v);
    if (ep !== vars.epoch) return;
    S.tw = 0; S.loafOn = 0;
    S.take = 'blinkCam';
    await tween(0.45, () => {});
    if (ep !== vars.epoch) return;
    g.position.copy(to); g.rotation.set(0, 0, 0); S.loafOn = 1;
    markTwinkle(V.copy(to).setY(TOP + 0.2));
    await tween(0.35, k => { S.tw = k; S.grow = back(k); }, v => v);
    S.tw = 0; S.grow = 1;
  }
  if (ep !== vars.epoch) return;
  S.hookOn = 0; S.grow = 1; S.loafOn = 1;
  g.position.copy(to); g.rotation.set(0, 0, 0);
  S.take = '';
  S.p = 0;
  S.mode = 'loaded';
  hover();
}
