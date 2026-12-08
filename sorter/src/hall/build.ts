// The scene: haze, lights and every part of the hall.
// daylight.ts sets the colours and strengths for the hour.
import { Color, DirectionalLight, FogExp2, HemisphereLight, Scene } from 'three';
import { lightHall } from './env.ts';
import { buildLanes } from './lanes.ts';
import { buildStructure } from './structure.ts';
import { buildParcels } from './parcels.ts';
import { buildArms } from './arms.ts';
import { buildBus } from './bus.ts';
import { buildArchitecture } from './architecture.ts';
import { buildRoof } from './roof.ts';

const HAZE = 0x1a2230;

export const scene = new Scene();
scene.background = new Color(HAZE);
scene.fog = new FogExp2(HAZE, 0.0046);
lightHall(scene);
scene.environmentIntensity = 0.55;
export const fill = new HemisphereLight(0xbfd2f8, 0x4a3a28, 1.3);
export const key = new DirectionalLight(0xfff0dc, 2.6);
key.position.set(-30, 60, 20);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
key.shadow.bias = -0.0006;
key.shadow.normalBias = 0.12;
key.shadow.radius = 2;
scene.add(fill, key, key.target);

buildStructure(scene);
buildRoof(scene);
buildArchitecture(scene);
buildLanes(scene);
buildBus(scene);
buildParcels(scene);
buildArms(scene);
