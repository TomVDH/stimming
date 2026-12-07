// The ends and the roof: the dusk window, the skylight and the thrower's gallery.
import { BoxGeometry, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { DECK, ROOM } from '../glide.ts';
import { brass, clear, iron, oak, stone, wall } from './materials.ts';
import { box, mirrorBox } from './parts.ts';
import { dusk, paper } from './textures.ts';
import { scene } from './world.ts';

// The far end is one tall window onto the evening.
const sky = new MeshBasicMaterial({ map: dusk(), fog: false, color: 0xcfc8c8 });
const view = new Mesh(new PlaneGeometry(15, 17).rotateY(-Math.PI / 2), sky);
view.position.set(ROOM.x1 + 0.35, 8.5, 0);
const under = view.clone();
under.scale.y = -1;
under.position.y = -8.5;
scene.add(view, under);
for (let z = -7.5; z <= 7.5; z += 2.5) box(0.14, 17, 0.1, iron, ROOM.x1 + 0.25, 8.5, z);
for (let y = 0; y <= 17; y += 3.4) box(0.14, 0.1, 15, iron, ROOM.x1 + 0.25, y, 0);
box(0.4, 4, 18, wall, ROOM.x1 + 0.4, 19, 0);

// The wall behind the thrower.
box(0.4, 22, 18, wall, ROOM.x0 - 0.4, 11, 0);

// Steel ribs carry a glass roof.
const roof = new Mesh(new PlaneGeometry(ROOM.x1 - ROOM.x0, 18).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: 0x2c3d66, fog: false }));
roof.position.set((ROOM.x0 + ROOM.x1) / 2, ROOM.top + 1.6, 0);
scene.add(roof);
for (let x = ROOM.x0 + 2; x < ROOM.x1; x += 4.4) box(0.16, 0.4, 18, iron, x, ROOM.top + 1.4, 0);

// The gallery: a stone slab with an oak lip, one column and a glass guard behind.
const wide = DECK.x - ROOM.x0, mid = (DECK.x + ROOM.x0) / 2;
box(wide, 0.5, 5, stone, mid, DECK.top - 0.25, 0, true);
box(0.05, 0.1, 5.02, oak, DECK.x, DECK.top - 0.05, 0);
box(wide, 0.1, 0.05, oak, mid, DECK.top - 0.05, 2.5);
box(0.5, DECK.top - 0.5, 0.5, stone, DECK.x - 0.6, (DECK.top - 0.5) / 2, -1.9, true);
box(0.74, 0.3, 0.74, stone, DECK.x - 0.6, 0.15, -1.9, true);
mirrorBox(0.5, DECK.top, 0.5, DECK.x - 0.6, DECK.top / 2, -1.9);
box(wide, 0.92, 0.03, clear, mid, DECK.top + 0.5, -2.35);
box(wide, 0.09, 0.14, oak, mid, DECK.top + 1.02, -2.35, true);
for (const x of [DECK.x - 0.05, DECK.x - 1.4, DECK.x - 2.8]) box(0.06, 1, 0.07, iron, x, DECK.top + 0.5, -2.35, true);

// A side table holds the rest of the writing pad.
const tx = -1.5, tz = -1.1, top = DECK.top + 0.78;
box(0.8, 0.05, 0.6, oak, tx, top, tz, true);
for (const dx of [-0.34, 0.34]) for (const dz of [-0.24, 0.24]) box(0.04, 0.76, 0.04, iron, tx + dx, DECK.top + 0.39, tz + dz, true);
const pad = new Mesh(new BoxGeometry(0.34, 0.07, 0.44), new MeshBasicMaterial({ map: paper(), color: 0x8f8a80 }));
pad.position.set(tx - 0.1, top + 0.06, tz);
pad.rotation.y = 0.3;
scene.add(pad);
// A brass cup of pencils.
box(0.1, 0.14, 0.1, brass, tx + 0.24, top + 0.09, tz - 0.12, true);
for (const [dx, lean] of [[-0.02, 0.02], [0.03, -0.01]]) box(0.014, 0.2, 0.014, oak, tx + 0.24 + dx, top + 0.22, tz - 0.12 + lean);
