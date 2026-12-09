// Load order: gun/arcs runs first.
import '../gun/arcs.ts';
import * as THREE from 'three';
import '../../../shared/flashguard-three.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { bloomPass, type Bloom } from '../../../shared/three-post.js';
import { state } from '../state.ts';
import { renderer, rnd } from '../setup.ts';

/* ---------- K2: bloom ---------- */
// Bloom on a float target; only bright sources cross the threshold.
// Lens dirt, drawn once: soft smudges, fine specks, a few hairs.
function makeDirt() {
  const c = document.createElement('canvas'), x = c.getContext('2d')!;
  c.width = 512; c.height = 320;
  x.fillStyle = '#000'; x.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 46; i++) {
    const px = rnd() * 512, py = rnd() * 320, r = 12 + rnd() * 60, g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(255,255,255,${0.04 + rnd() * 0.12})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
  }
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${0.1 + rnd() * 0.35})`; x.beginPath(); x.arc(rnd() * 512, rnd() * 320, 0.4 + rnd() * 1.4, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 0.7;
  for (let i = 0; i < 4; i++) { x.beginPath(); const sx = rnd() * 512, sy = rnd() * 320; x.moveTo(sx, sy); x.bezierCurveTo(sx + 40 * rnd(), sy + 30 * rnd(), sx + 60 * rnd(), sy - 20 * rnd(), sx + 90 * rnd(), sy + 10 * rnd()); x.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
export function makeBloom(strength: number, radius: number, threshold: number): Bloom {
  return bloomPass(THREE, UnrealBloomPass, {
    strength,
    radius,
    threshold,
    renderer,
    dirt: makeDirt(),
    scale: (_cssWidth, qualityScale) => state.rung >= 2 ? 0.5 : qualityScale,
  });
}
/* ---------- end K2 ---------- */
