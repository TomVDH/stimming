// The thresholds past the hall of mirrors: one shows at a time, picked at random.
// None repeats until all are seen; the bag keeps between visits.
import { Group } from 'three/webgpu';
import { breathe } from '../build.ts';
import type { Camera, Data3DTexture, Vector3 } from 'three/webgpu';
import { createBubbles } from './beyond/bubbles.ts';
import { createRender } from './beyond/render.ts';
import { createFoam } from './beyond/foam.ts';
import { createHollow } from './beyond/hollow.ts';
import { createBranes } from './beyond/branes.ts';
import { createFirmament } from './beyond/firmament.ts';
import { createHole } from './beyond/hole.ts';
import { createGlobe } from './beyond/globe.ts';
import { createAeons } from './beyond/aeons.ts';
import { createZoo } from './beyond/zoo.ts';
import { createStudio } from './beyond/studio.ts';
import { createDragons } from './beyond/dragons.ts';
import { createDesk } from './beyond/desk.ts';

// R: our ball's radius; S: the hall's radius, both in Mpc. Scenes scale to S.
export type Ctx = { R: number; S: number; basis: { rt: Vector3; u: Vector3; d: Vector3 }; noise: Data3DTexture };
// fade: 0 to 1 past the mirrors. t: the scene clock in s. px: a pixel's angle in radians.
export type Threshold = {
  id: string;
  group: Group;
  // deep, if the scene has it: the zoom on to the far stop, 0 to 1.
  U: { fade: { value: number }; t: { value: number }; px: { value: number }; deep?: { value: number } };
  // Optional work once a frame, while the scene shows.
  frame?: (cam: Camera) => void;
  // Optional: runs once each time the scene is picked; t is the scene clock.
  enter?: (t: number) => void;
  // True: the hall of mirrors gives way as the scene comes in.
  hideMirror?: boolean;
};

const MAKERS = [createBubbles, createRender, createFoam, createHollow, createBranes, createFirmament, createHole, createGlobe, createAeons, createZoo, createStudio, createDragons, createDesk];

export type Bag = { load: () => string; save: (v: string) => void };

// force: a threshold id from ?beyond, for checks.
export async function createBeyond(ctx: Ctx, bag: Bag, force?: string | null) {
  const all: Threshold[] = [];
  for (const make of MAKERS) {
    await breathe();
    all.push(make(ctx));
  }
  const group = new Group();
  for (const s of all) group.add(s.group);
  let cur: Threshold | null = null, armed = true, last = '';
  const byId = (id: string) => all.find(s => s.id === id);
  const next = (): Threshold => {
    if (force && byId(force)) return byId(force)!;
    let left = bag.load().split(',').filter(id => byId(id));
    if (!left.length) {
      // A fresh bag: a shuffle that does not start with the last one shown.
      left = all.map(s => s.id);
      for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; }
      if (left.length > 1 && left[0] === last) left.push(left.shift()!);
    }
    const id = left.shift()!;
    bag.save(left.join(','));
    last = id;
    return byId(id)!;
  };
  // Each push past the mirrors picks again; the pick holds until the zoom comes back.
  const set = (fade: number, t: number, px: number, cam: Camera, deep = 0) => {
    if (fade <= 0) armed = true;
    else if (armed) { armed = false; cur = next(); cur.enter?.(t); }
    for (const s of all) s.group.visible = s === cur && fade > 0;
    if (!cur || fade <= 0) return;
    cur.U.fade.value = fade;
    cur.U.t.value = t;
    cur.U.px.value = px;
    if (cur.U.deep) cur.U.deep.value = deep;
    cur.frame?.(cam);
  };
  // Every scene shows for the first compile.
  const showAll = (on: boolean) => { for (const s of all) s.group.visible = on; };
  // scene: one threshold by id, for checks under ?dev.
  return { group, set, showAll, current: () => cur?.id ?? null, hidesMirror: () => !!cur?.hideMirror, ids: all.map(s => s.id), scene: byId };
}
