// The Pitch slider is logarithmic: 0 is 40 hertz, 1000 is 400 hertz.
import { reduced } from '../../shared/stim.js';
import { game } from './state.ts';
import { stage, ui } from './main.ts';
export const toHz = (v: number) => 40 * 10 ** (v / 1000);
export const fromHz = (f: number) => Math.round(1000 * Math.log10(f / 40));
// The handlers bind once the scope exists.
export const act: { mode: (v: string) => void; pitch: (v: number) => void; shuffle: () => void; clear: () => void; reset: () => void; look: () => void; phos: (v: string) => void } = { mode() {}, pitch() {}, shuffle() {}, clear() {}, reset() {}, look() {}, phos() {} };
export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
/* ---------- state ---------- */
// The phosphor choice comes back on the next visit.
export const PHOS_KEY = 'stimming.scope.phosphor';

export const fail = (): never => { (stage.querySelector('.fail') as HTMLElement).hidden = false; ui.hideControls(); throw new Error('no webgl2'); };
// The figure turns while spin is on and a solid or knot is up.
export const drifting = () => game.spinOn && !reduced() && (game.mode === 'knot' ? !!game.knot : !!game.pen && !game.pen.flat);
