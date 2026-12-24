// The hub's scene: haze, lights, the building and the blockout.
// day.ts sets the colours and strengths for the hour.
import { Color, DirectionalLight, FogExp2, HemisphereLight, Scene } from 'three';
import { lightHall } from '../hall/env.ts';
import { buildMegaLines } from './megalines.ts';
import { buildFall } from './fallbox.ts';
import { buildWalk } from './walkbox.ts';
import { buildCat } from './catskin.ts';
import { buildSneeze } from './sneezebox.ts';
import { buildShell } from './shell.ts';
import { dressHub } from './skins.ts';
import { fillAir } from './air.ts';
import { buildTrack } from './track.ts';
import { buildDocks, isDoorBay } from './docks.ts';
import { buildInduction } from './induct.ts';
import { buildParcels } from './parcels.ts';
import { buildTierBoxes } from './tierboxes.ts';
import { buildTowers } from './towers.ts';
import { buildCages } from './cages.ts';
import { buildDrops } from './drops.ts';
import { buildVans, isGateBay } from './vans.ts';
import { buildSigns } from './signs.ts';

const HAZE = 0x1a2230;

export const scene = new Scene();
scene.background = new Color(HAZE);
scene.fog = new FogExp2(HAZE, 0.0017);
lightHall(scene);
scene.environmentIntensity = 0.55;
export const fill = new HemisphereLight(0xbfd2f8, 0x4a3a28, 1.3);
export const key = new DirectionalLight(0xfff0dc, 2.6);
key.position.set(-30, 60, 20);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
key.shadow.bias = -0.00012;
key.shadow.normalBias = 0.12;
key.shadow.radius = 2;
scene.add(fill, key, key.target);

buildShell(scene, (side, at) => isDoorBay(side, at) || isGateBay(side, at));
buildDocks(scene);
buildInduction(scene);
buildTrack(scene);
buildParcels(scene);
buildTowers(scene);
buildTierBoxes(scene);
buildMegaLines(scene);
buildCages(scene);
buildDrops(scene);
buildVans(scene);
buildSigns(scene);
buildFall(scene);
buildWalk(scene);
buildCat(scene);
buildSneeze(scene);
dressHub(scene);
fillAir(scene);
