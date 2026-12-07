// The scene: haze, lights and every part of the hall.
import { Color, DirectionalLight, Fog, HemisphereLight, Scene } from 'three';
import { copies, BOX, type Copy } from './parts.ts';
import { mats } from './surfaces.ts';
import { buildLanes } from './lanes.ts';
import { buildStructure } from './structure.ts';
import { buildParcels } from './parcels.ts';
import { buildArms } from './arms.ts';

const HAZE = 0x1a2230;

export const scene = new Scene();
scene.background = new Color(HAZE);
scene.fog = new Fog(HAZE, 80, 420);
export const fill = new HemisphereLight(0xc4d4f4, 0x4a3c2c, 2.2);
export const key = new DirectionalLight(0xfff2e0, 1.5);
key.position.set(-6, 14, 8);
scene.add(fill, key);

buildStructure(scene);
buildLanes(scene);
buildParcels(scene);
buildArms(scene);

// Overhead tube lights, in rows that run into the haze.
const tubes: Copy[] = [];
for (let z = -330; z < 10; z += 12) for (let x = -63; x <= 63; x += 18) tubes.push({ x, y: 38, z, sx: 0.5, sy: 0.18, sz: 6 });
copies(scene, BOX, mats.tube, tubes, { receive: false });
