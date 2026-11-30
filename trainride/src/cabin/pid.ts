// Load order: cabin/window runs first.
import './window.ts';
import * as THREE from 'three';
import { state } from '../state.ts';
import { ROUTE } from '../route/load.ts';
import { TILE } from '../world/base.ts';
import { W, glass, scene } from './window.ts';
import { camX, dwell, express, speed, stopX, target } from '../ride/ride.ts';

/* Passenger display: the next stop, the line ahead and the clock. */
export const pid = Object.assign(document.createElement('canvas'), { width: 1280, height: 132 });
const pc2 = pid.getContext('2d')!;
export const tPid = new THREE.CanvasTexture(pid);
tPid.colorSpace = THREE.SRGBColorSpace;
tPid.anisotropy = 4;
W.tPid.value = tPid;
// Station distances are route metres; the line ends at Murg, under Quinten.
export const STN = ROUTE.meta.stations.map(([n, d]): [string, number] => [n.replace('Zürich Hauptbahnhof', 'Zürich HB'), d]);
state.pidKey = '';
document.fonts?.ready.then(() => { state.pidKey = ''; });
export function drawPid(s: number) {
  // The line stays quiet: a stop's name shows only while the train pulls in or waits.
  const st = stopX === null ? null : STN.find(([n, sv]) => Math.abs(((((sv - 1 - stopX!) % TILE) + TILE + TILE / 2) % TILE) - TILE / 2) < 2);
  const near = !express && (dwell > 0 || (stopX !== null && stopX - camX < 900 && speed < target * 0.9));
  const name = near && st ? st[0] : '';
  const key = name;
  if (key === state.pidKey) return;
  state.pidKey = key;
  const c = pc2, W2 = pid.width, H2 = 132;
  c.clearRect(0, 0, W2, H2);
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#6a6f76';
  c.font = '500 34px Gabarito, sans-serif';
  // Only the stop's name, centred, while the train pulls in.
  if (name) { c.textAlign = 'center'; c.fillText(name, W2 / 2, 90); }
  tPid.needsUpdate = true;
}
scene.add(glass);
