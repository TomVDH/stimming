// A shader value only where a condition holds, else 0.
// The branch skips the work, so costly noise runs only where it shows.
import { Fn, If, float } from 'three/tsl';
import type { Node } from 'three/webgpu';
import type { F } from './tsl.ts';

export const onlyWhere = (cond: Node<'bool'>, make: () => F): F => Fn(() => {
  const v = float(0).toVar();
  If(cond, () => { v.assign(make()); });
  return v;
})();
