// Robot car park: the start. It loads the picked garage, and the garage loads the rest.
import './setup.ts';
import { picked } from './pick.ts';
import { fail, markReady } from './setup.ts';

const LOAD = { tower: () => import('./tower/index.ts'), shaft: () => import('./shaft/index.ts'), silo: () => import('./silo/index.ts'), screw: () => import('./screw/index.ts'), barge: () => import('./barge/index.ts'), paternoster: () => import('./paternoster/index.ts'), carousel: () => import('./carousel/index.ts'), library: () => import('./library/index.ts'), field: () => import('./field/index.ts'), stacker: () => import('./stacker/index.ts'), pencil: () => import('./pencil/index.ts'), sky: () => import('./sky/index.ts') };
try {
  await LOAD[picked()]();
} catch (err) {
  console.error(err);
  fail();
  markReady();
}
