// Test hooks: the console reads the toy from window.__planetarium.
import { state } from './state.ts';

export function exposeQA(parts: Record<string, unknown>) {
  (window as unknown as { __planetarium: unknown }).__planetarium = { state, ...parts };
}
