// The things the press crushes, and the one on the bed now.
import type { Object3D } from 'three';
import { canLoad, CAN, layout, LIP } from './can.ts';
import { makePress } from './ram.ts';
import type { Thing } from './ram.ts';
import { WOOD, woodLoad } from './wood.ts';
import { BALL, ballElastic, ballLoad } from './ball.ts';
import { GLASS, glassElastic, glassLoad } from './glass.ts';
import { BRICK, brickElastic, brickLoad } from './brick.ts';
import { SLUG, slugLoad } from './copper.ts';
import { CLAY, clayLoad } from './clay.ts';
import { CAKE, cakeBack, cakeLoad } from './cake.ts';
import { CASE, crtElastic, crtLoad } from './crt.ts';
import { RADIO, radioElastic, radioLoad } from './radio.ts';
import { PHONE, phoneElastic, phoneLoad } from './phone.ts';
import { ALARM, alarmElastic, alarmLoad } from './alarm.ts';
import { TOAST, toastElastic, toastLoad } from './toaster.ts';
import { KEYS, keysElastic, keysLoad } from './keyboard.ts';
import { canMesh, newCan, shape } from './scene/canmesh.ts';
import { newWood, shapeWood, stepWood, woodGroup } from './scene/woodmesh.ts';
import { ballMesh, newBall, shapeBall, stepBall } from './scene/ballmesh.ts';
import { glassGroup, newGlass, shapeGlass, stepGlass } from './scene/glassmesh.ts';
import { brickGroup, newBrick, shapeBrick, stepBrick } from './scene/brickmesh.ts';
import { newSlug, shapeSlug, slugMesh } from './scene/coppermesh.ts';
import { clayMesh, newClay, shapeClay } from './scene/claymesh.ts';
import { cakeMesh, newCake, shapeCake, stepCake } from './scene/cakemesh.ts';
import { crtGroup, newCrt, shapeCrt, stepCrt } from './scene/crtmesh.ts';
import { newRadio, radioGroup, shapeRadio, stepRadio } from './scene/radiomesh.ts';
import { newPhone, phoneGroup, shapePhone, stepPhone } from './scene/phonemesh.ts';
import { alarmGroup, newAlarm, shapeAlarm, stepAlarm } from './scene/alarmmesh.ts';
import { newToaster, shapeToaster, stepToaster, toasterGroup } from './scene/toastermesh.ts';
import { keysGroup, newKeys, shapeKeys, stepKeys } from './scene/keyboardmesh.ts';
import { alarmSwatch, ballSwatch, brickSwatch, cakeSwatch, canSwatch, claySwatch, crtSwatch, glassSwatch, keyboardSwatch, phoneSwatch, radioSwatch, slugSwatch, toasterSwatch, woodSwatch } from './ui/swatches.ts';

// A thing: its load model, its mesh, and how it shows a crush.
export interface Kind extends Thing {
  id: string;
  name: string;
  about: string;
  mesh: Object3D;
  preview: () => HTMLCanvasElement;
  fresh: () => void;
  show: (d: number) => void;
  // Frame work of its own, such as flying bits. Returns true while busy.
  step: (dt: number, face: number) => boolean;
}

const can: Kind = {
  id: 'can', name: 'Drink can', about: 'Folds ring by ring from the top.',
  h: CAN.h + LIP, load: d => canLoad(d, layout()), spring: 0.01,
  mesh: canMesh, preview: canSwatch, fresh: newCan, show: shape, step: () => false,
};
const wood: Kind = {
  id: 'wood', name: 'Wood block', about: 'Splits along the grain and bows apart.',
  h: WOOD.h, load: woodLoad, spring: 0.006,
  mesh: woodGroup, preview: woodSwatch, fresh: newWood, show: shapeWood, step: stepWood,
};
const ball: Kind = {
  id: 'ball', name: 'Rubber ball', about: 'Squashes flat and springs back, until it bursts.',
  h: 2 * BALL.r, load: ballLoad, spring: 0.004, elastic: ballElastic,
  mesh: ballMesh, preview: ballSwatch, fresh: newBall, show: shapeBall, step: stepBall,
};
const glass: Kind = {
  id: 'glass', name: 'Glass tumbler', about: 'Holds still, then shatters.',
  h: GLASS.h, load: glassLoad, spring: 0.002, elastic: glassElastic,
  mesh: glassGroup, preview: glassSwatch, fresh: newGlass, show: shapeGlass, step: stepGlass,
};
const brick: Kind = {
  id: 'brick', name: 'Brick', about: 'Cracks, then crumbles to rubble.',
  h: BRICK.h, load: brickLoad, spring: 0.003, elastic: brickElastic,
  mesh: brickGroup, preview: brickSwatch, fresh: newBrick, show: shapeBrick, step: stepBrick,
};
const slug: Kind = {
  id: 'slug', name: 'Copper slug', about: 'Barrels out and flattens to a disc.',
  h: SLUG.h, load: slugLoad, spring: 0.004,
  mesh: slugMesh, preview: slugSwatch, fresh: newSlug, show: shapeSlug, step: () => false,
};
const clay: Kind = {
  id: 'clay', name: 'Clay block', about: 'Flows out flat, with a lip that splits.',
  h: CLAY.h, load: clayLoad, spring: 0.002,
  mesh: clayMesh, preview: claySwatch, fresh: newClay, show: shapeClay, step: () => false,
};
const cake: Kind = {
  id: 'cake', name: 'Sponge cake', about: 'Squashes flat and only half comes back.',
  h: CAKE.h, load: cakeLoad, spring: 0, back: cakeBack,
  mesh: cakeMesh, preview: cakeSwatch, fresh: newCake, show: shapeCake, step: stepCake,
};
const crt: Kind = {
  id: 'crt', name: 'CRT television', about: 'The case cracks, then the tube implodes.',
  h: CASE.h, load: crtLoad, spring: 0.004, elastic: crtElastic,
  mesh: crtGroup, preview: crtSwatch, fresh: newCrt, show: shapeCrt, step: stepCrt,
};
const radio: Kind = {
  id: 'radio', name: 'Transistor radio', about: 'The case splits, then the battery shoots out.',
  h: RADIO.h, load: radioLoad, spring: 0.005, elastic: radioElastic,
  mesh: radioGroup, preview: radioSwatch, fresh: newRadio, show: shapeRadio, step: stepRadio,
};
const phone: Kind = {
  id: 'phone', name: 'Smartphone', about: 'The glass cracks, it folds in half, the battery smokes.',
  h: PHONE.h, load: phoneLoad, spring: 0.006, elastic: phoneElastic,
  mesh: phoneGroup, preview: phoneSwatch, fresh: newPhone, show: shapePhone, step: stepPhone,
};
const alarm: Kind = {
  id: 'alarm', name: 'Alarm clock', about: 'The bells crumple, the glass pops, the works burst out.',
  h: ALARM.h, load: alarmLoad, spring: 0.006, elastic: alarmElastic,
  mesh: alarmGroup, preview: alarmSwatch, fresh: newAlarm, show: shapeAlarm, step: stepAlarm,
};
const toaster: Kind = {
  id: 'toaster', name: 'Toaster', about: 'The shell dents, the lever snaps, the crumb tray shoots out.',
  h: TOAST.h, load: toastLoad, spring: 0.006, elastic: toastElastic,
  mesh: toasterGroup, preview: toasterSwatch, fresh: newToaster, show: shapeToaster, step: stepToaster,
};
const keyboard: Kind = {
  id: 'keyboard', name: 'Keyboard', about: 'The feet snap, the caps pop off, the case cracks in two.',
  h: KEYS.h, load: keysLoad, spring: 0.006, elastic: keysElastic,
  mesh: keysGroup, preview: keyboardSwatch, fresh: newKeys, show: shapeKeys, step: stepKeys,
};
export const KINDS: Kind[] = [can, wood, ball, glass, brick, slug, clay, cake, crt, radio, phone, alarm, toaster, keyboard];
export const kindOf = (id: string | null) => KINDS.find(k => k.id === id) ?? KINDS[0];

export const press = makePress();
export let thing: Kind = can;
let drawn = -1;

// A fresh one of the thing on the bed; the ram keeps its height.
export function fresh() {
  press.dmax = 0;
  press.F = 0;
  thing.fresh();
  drawn = 0;
}
// Put another kind of thing on the bed.
export function setKind(k: Kind) {
  thing.mesh.visible = false;
  // A fresh reset clears its flying bits off the bed.
  thing.fresh();
  thing = k;
  thing.mesh.visible = true;
  fresh();
}
// Bend the mesh only when the crush depth changed.
export function show(d: number) {
  if (Math.abs(d - drawn) < 1e-5) return;
  drawn = d;
  thing.show(d);
}
