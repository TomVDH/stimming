// ?stair: today's stair, shop front and street objects, and the Blender ones, from the same camera.
// B swaps them. C goes to the next close view.
import { HemisphereLight } from 'three/webgpu';
import { GLOW, bakedFront, type Baked } from './scene/baked.ts';
import type { Shop } from './scene/shop.ts';
import { stateAt } from './night/shift.ts';
import type { Street } from './scene/street.ts';
import type { Shot, View } from './view.ts';

export const TRIAL = new URLSearchParams(location.search).has('stair');

const near = .3, far = 90;
const CLOSE: Shot[] = [
  { id: 'shop-door', label: 'Shop', pos: [2.2, 1.7, 5.2], aim: [-1.6, 1.75, -.4], fov: 44, width: 4.6, loose: .3, near, far },
  { id: 'shop-window', label: 'Window', pos: [-3.6, 1.6, 4.4], aim: [-4, 1.9, 0], fov: 46, width: 3, loose: .3, near, far },
  { id: 'shop-step', label: 'Door', pos: [1.6, 2.4, 2.6], aim: [-1, 1.5, -1.1], fov: 52, width: 2.6, loose: .3, near, far },
  { id: 'shop-over', label: 'Canopy', pos: [3.4, 5.6, 6.4], aim: [-2, 2.9, -.6], fov: 40, width: 7, loose: .3, near, far },
  { id: 'hydrant', label: 'Hydrant', pos: [-5.9, 1.35, 5], aim: [-7.6, .75, 2.75], fov: 36, width: 1.8, loose: .3, near, far },
  { id: 'lamp', label: 'Lamp and sign', pos: [-6.6, 2.1, 8.8], aim: [-10.6, 3.1, 3], fov: 46, width: 5, loose: .3, near, far },
  { id: 'trees', label: 'Trees', pos: [-9.8, 1.8, 9.4], aim: [-16.4, 4, 2.6], fov: 50, width: 8, loose: .3, near, far },
  { id: 'bags', label: 'Bags', pos: [4.7, 1.5, -1.6], aim: [2.4, .55, -4], fov: 42, width: 2.4, loose: .3, near, far },
  { id: 'crates', label: 'Crates', pos: [2.1, 1.2, -.9], aim: [.2, .6, -2.5], fov: 40, width: 1.6, loose: .3, near, far },
  { id: 'car', label: 'Red car', pos: [7.6, 1.6, -3.4], aim: [4.5, .6, -8], fov: 44, width: 4, loose: .3, near, far },
  { id: 'cars', label: 'Grey car', pos: [-9.6, 1.6, 8.6], aim: [-14.4, .6, 4.5], fov: 44, width: 4, loose: .3, near, far },
  { id: 'stair-far', label: 'Stair', pos: [-4.6, 2.6, 8.6], aim: [-7.5, 2.35, .8], fov: 36, width: 5, loose: .3, near, far },
  { id: 'stair-left', label: 'Under the stair', pos: [-9.4, 1.6, 7.4], aim: [-7.2, 1.9, .8], fov: 40, width: 5, loose: .3, near, far },
  { id: 'stair-near', label: 'Treads', pos: [-5.2, 1.5, 4.6], aim: [-6.5, 1.1, 1.4], fov: 40, width: 2.6, loose: .3, near, far },
  { id: 'stair-top', label: 'Landing', pos: [-7.4, 5.3, 4.4], aim: [-8.4, 3.9, .8], fov: 42, width: 3, loose: .3, near, far },
];

export function startTrial(view: View, street: Street, shop: Shop, baked: Baked, hour: () => number, home: () => Shot) {
  const trial = bakedFront(street.group, [street.stairs, street.things, street.cars, shop.shell], shop.group, baked, view.backend === 'webgpu');
  const sky = view.scene.children.find((o): o is HemisphereLight => o instanceof HemisphereLight);
  view.onFrame(() => {
    const { sign, neon } = stateAt(hour());
    GLOW.sign.value = sign;
    GLOW.neon.value = neon;
    if (sky) GLOW.sky.value = sky.intensity;
    trial.tell();
  });
  let at = -1;
  const bar = document.createElement('div'), swap = document.createElement('button'), move = document.createElement('button');
  bar.style.cssText = 'position:fixed;left:24px;top:24px;z-index:50;display:flex;gap:8px';
  for (const b of [swap, move]) {
    b.style.cssText = 'min-height:44px;padding:0 16px;border:0;background:#fff;color:#000;font:600 15px system-ui;cursor:pointer';
    b.addEventListener('pointerdown', e => e.stopPropagation());
  }
  const say = () => { swap.textContent = trial.blender ? 'Blender (B)' : 'Today (B)'; move.textContent = `${CLOSE[at]?.label ?? 'Street'} (C)`; };
  const flip = () => { trial.set(!trial.blender); say(); view.wake(); };
  const next = () => { at = at + 1 >= CLOSE.length ? -1 : at + 1; view.cut(CLOSE[at] ?? home()); say(); };
  swap.onclick = flip; move.onclick = next;
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.('input, select, textarea')) return;
    if (e.key === 'b' || e.key === 'B') flip();
    if (e.key === 'c' || e.key === 'C') next();
  });
  bar.append(swap, move);
  document.body.append(bar);
  say();
  // The end of the intro cuts to the street: this goes back to the picked view.
  return Object.assign(trial, { again: () => { if (CLOSE[at]) view.cut(CLOSE[at]); } });
}
