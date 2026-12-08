// A press on a gate flips it at once; keys 1 and 2 do too.
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { flip } from './belts.ts';
import { state } from './state.ts';
import { canvas } from './setup.ts';
import { BELT_Y, camera } from './scene/world.ts';
import { GATES, lightGate, setGates } from './scene/gates.ts';
import { knock } from './scene/parcels.ts';
import { showTags, showTally } from './ui/hud.ts';

// The reach of a tap around a gate, in scene units.
const REACH = 1.6;
const ray = new Raycaster();
const ndc = new Vector2();
const deck = new Plane(new Vector3(0, 1, 0), -BELT_Y);
const hit = new Vector3();

function gateAt(e: PointerEvent): -1 | 0 | 1 {
  const b = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (!ray.ray.intersectPlane(deck, hit)) return -1;
  const far = GATES.map(g => Math.hypot(hit.x - g.at.x, hit.z - g.at.z));
  const i = far[0] < far[1] ? 0 : 1;
  return far[i] <= REACH ? i : -1;
}

export function bindInput(wake: () => void) {
  const turn = (i: 0 | 1) => {
    const w = state.world;
    const result = flip(w, i);
    setGates(w);
    const caught = w.jam[i];
    if (result === 'jam' && caught !== null) knock(caught, GATES[i].side);
    showTags();
    showTally();
    wake();
  };
  canvas.addEventListener('pointerdown', e => {
    wake();
    if (e.button !== 0) return;
    const i = gateAt(e);
    if (i >= 0) turn(i as 0 | 1);
  });
  canvas.addEventListener('pointermove', e => {
    const i = e.pointerType === 'mouse' ? gateAt(e) : -1;
    canvas.classList.toggle('over', i >= 0);
    lightGate(i);
    wake();
  });
  canvas.addEventListener('pointerleave', () => { canvas.classList.remove('over'); lightGate(-1); });
  window.addEventListener('keydown', e => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '1') turn(0);
    else if (e.key === '2') turn(1);
  });
}
