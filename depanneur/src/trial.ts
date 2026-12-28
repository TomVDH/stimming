// ?stair: today's curved stair and the Blender one, from the same camera.
// B swaps them. C goes to the next close view.
import { HemisphereLight } from 'three/webgpu';
import { GLOW, bakedStair, type Baked } from './scene/bakedstair.ts';
import { stateAt } from './night/shift.ts';
import type { Street } from './scene/street.ts';
import type { Shot, View } from './view.ts';

export const TRIAL = new URLSearchParams(location.search).has('stair');

const near = .3, far = 90;
const CLOSE: Shot[] = [
  { id: 'stair-far', label: 'Stair', pos: [-4.6, 2.6, 8.6], aim: [-7.5, 2.35, .8], fov: 36, width: 5, loose: .3, near, far },
  { id: 'stair-left', label: 'Under the stair', pos: [-9.4, 1.6, 7.4], aim: [-7.2, 1.9, .8], fov: 40, width: 5, loose: .3, near, far },
  { id: 'stair-near', label: 'Treads', pos: [-5.2, 1.5, 4.6], aim: [-6.5, 1.1, 1.4], fov: 40, width: 2.6, loose: .3, near, far },
  { id: 'stair-top', label: 'Landing', pos: [-7.4, 5.3, 4.4], aim: [-8.4, 3.9, .8], fov: 42, width: 3, loose: .3, near, far },
];

export function startTrial(view: View, street: Street, baked: Baked, hour: () => number, home: () => Shot) {
  const trial = bakedStair(street.group, street.stairs, baked, view.backend === 'webgpu');
  const sky = view.scene.children.find((o): o is HemisphereLight => o instanceof HemisphereLight);
  view.onFrame(() => {
    GLOW.sign.value = stateAt(hour()).sign ? 1 : 0;
    if (sky) GLOW.sky.value = sky.intensity;
  });
  let at = -1;
  const bar = document.createElement('div'), swap = document.createElement('button'), move = document.createElement('button');
  bar.style.cssText = 'position:fixed;left:24px;top:24px;z-index:50;display:flex;gap:8px';
  for (const b of [swap, move]) {
    b.style.cssText = 'min-height:44px;padding:0 16px;border:0;background:#fff;color:#000;font:600 15px system-ui;cursor:pointer';
    b.addEventListener('pointerdown', e => e.stopPropagation());
  }
  const say = () => { swap.textContent = trial.blender ? 'Blender stair (B)' : "Today's stair (B)"; move.textContent = `${CLOSE[at]?.label ?? 'Street'} (C)`; };
  const flip = () => { trial.set(!trial.blender); say(); view.wake(); };
  const next = () => { at = at + 1 >= CLOSE.length ? -1 : at + 1; view.cut(CLOSE[at] ?? home()); say(); };
  swap.onclick = flip; move.onclick = next;
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'b' || e.key === 'B') flip();
    if (e.key === 'c' || e.key === 'C') next();
  });
  bar.append(swap, move);
  document.body.append(bar);
  say();
  // The end of the intro cuts to the street: this goes back to the picked view.
  return Object.assign(trial, { again: () => { if (CLOSE[at]) view.cut(CLOSE[at]); } });
}
