// The scene: haze, lights and every part of the hall.
import { Color, DirectionalLight, FogExp2, HemisphereLight, Scene } from 'three';
import { lightRoom } from '../env.ts';
import { copies, BOX, type Copy } from './parts.ts';
import { mats } from './surfaces.ts';
import { buildLanes } from './lanes.ts';
import { buildStructure } from './structure.ts';
import { buildParcels } from './parcels.ts';
import { buildArms } from './arms.ts';

const HAZE = 0x1a2230;

export const scene = new Scene();
scene.background = new Color(HAZE);
scene.fog = new FogExp2(HAZE, 0.0046);
lightRoom(scene);
scene.environmentIntensity = 0.55;
export const fill = new HemisphereLight(0xbfd2f8, 0x4a3a28, 1.3);
export const key = new DirectionalLight(0xfff0dc, 2.6);
key.position.set(-30, 60, 20);
scene.add(fill, key);

buildStructure(scene);
buildLanes(scene);
buildParcels(scene);
buildArms(scene);

// Overhead tube lights, in rows that run into the haze.
const tubes: Copy[] = [];
for (let z = -330; z < 10; z += 12) for (let x = -63; x <= 63; x += 18) tubes.push({ x, y: 38, z, sx: 0.5, sy: 0.18, sz: 6 });
copies(scene, BOX, mats.tube, tubes, { receive: false });
