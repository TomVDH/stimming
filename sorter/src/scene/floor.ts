// The concrete floor with its worn paint.
import { Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { CAGE_COLOUR } from '../belts.ts';
import { scene } from './world.ts';
import { fleck, paint, rnd } from './tex.ts';
import { CAGE_SIZE, CAGES, INK_CSS } from './cages.ts';

// The floor side in scene units, and in canvas pixels.
const SIDE = 48;
const PX = 2048;
const U = PX / SIDE;
const at = (v: number) => (v + SIDE / 2) * U;

const map = paint(PX, PX, g => {
  g.fillStyle = '#53514e'; g.fillRect(0, 0, PX, PX);
  // Broad stains, then fine grit.
  for (let i = 0; i < 260; i++) {
    const x = rnd() * PX, y = rnd() * PX, r = 20 + rnd() * 150;
    const blot = g.createRadialGradient(x, y, 0, x, y, r);
    blot.addColorStop(0, rnd() < 0.6 ? 'rgba(20,18,16,0.16)' : 'rgba(160,160,155,0.08)');
    blot.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = blot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  fleck(g, PX, PX, 70000, 1, 0.1);
  g.fillStyle = 'rgba(0,0,0,0.22)';
  for (let v = -SIDE / 2; v < SIDE / 2; v += 4) { g.fillRect(at(v + 1.7), 0, 2, PX); g.fillRect(0, at(v + 2.9), PX, 2); }
  // Cart wheels leave long curved marks.
  g.strokeStyle = 'rgba(10,10,10,0.08)'; g.lineWidth = 4;
  for (let i = 0; i < 36; i++) {
    const x = at((rnd() - 0.5) * 16), y = at((rnd() - 0.5) * 16);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (rnd() - 0.5) * 300, y + (rnd() - 0.5) * 300, x + (rnd() - 0.5) * 380, y + (rnd() - 0.5) * 380);
    g.stroke();
  }
  // The walkway line round the work bay.
  g.strokeStyle = 'rgba(214,212,200,0.55)'; g.lineWidth = 0.11 * U;
  g.strokeRect(at(-4.7), at(-6.6), 9.4 * U, 12.8 * U);
  // Each cage stands in a bay of its colour.
  CAGES.forEach((c, i) => {
    const s = (CAGE_SIZE + 0.42) * U, x = at(c.x) - s / 2, y = at(c.z) - s / 2;
    g.fillStyle = INK_CSS[CAGE_COLOUR[i]];
    g.globalAlpha = 0.3; g.fillRect(x, y, s, s);
    g.globalAlpha = 0.9; g.strokeStyle = INK_CSS[CAGE_COLOUR[i]]; g.lineWidth = 0.14 * U; g.strokeRect(x, y, s, s);
    g.globalAlpha = 1;
    // Wear scratches the paint.
    for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(83,81,78,${rnd() * 0.8})`; g.fillRect(x - 4 + rnd() * s, y - 4 + rnd() * s, 2 + rnd() * 6, 2); }
  });
});

const floor = new Mesh(new PlaneGeometry(SIDE, SIDE), new MeshStandardMaterial({ map, roughness: 0.82 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
