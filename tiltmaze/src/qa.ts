// Test hooks, under ?qa only.
import { wake } from './loop.ts';
import { peek, place } from './play.ts';
import { qs } from './setup.ts';

if (qs.has('qa')) {
  Object.assign(window, { __qa: { peek, place: (x: number, z: number) => { place(x, z); wake(); } } });
}
