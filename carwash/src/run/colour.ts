// Load order: signs runs first.
import '../signs.ts';
import { linFit } from '../../../shared/stim.js';

// Every light is an OKLCH token, fitted into sRGB, in linear light.
export const PAL = { sod: linFit(0.74, 0.16, 58) };
export const scale = (c: number[], k: number) => c.map(x => x * k);
// Each arch's lamp: soak, foam, mitters, wrap, top, rinse, wax, spot, blower.
// Old tubes, one gone green; bulbs in wire cages at the brushes and the blower.
export const BULB = linFit(0.8, 0.13, 65), TUBE = linFit(0.93, 0.03, 200), OLD = linFit(0.9, 0.055, 145);
export const ARCH_C = [TUBE, OLD, BULB, BULB, BULB, OLD, TUBE, BULB, BULB];
export const ARCH_K = [0.9, 0.85, 0.85, 1.2, 1.4, 0.9, 0.75, 0.7, 1.1];
export const archU = new Float32Array(27), mistU = new Float32Array(9).fill(0.0025);
// The tunnel's own fill: a dim wash off the walls.
export const zoneU = new Float32Array([...TUBE, ...OLD, ...BULB, ...TUBE, ...BULB].map(x => x * 0.55));
// White suds, a touch warm or cool; brush cloth in faded navy, brick and oatmeal.
export const dyeU = new Float32Array([...linFit(0.95, 0.02, 85), ...linFit(0.93, 0.015, 230), ...linFit(0.9, 0.025, 70)]);
export const clothU = new Float32Array([...linFit(0.42, 0.06, 255), ...linFit(0.45, 0.1, 28), ...linFit(0.72, 0.03, 80)]);
// Each run's suds take one tint: warm, plain or cool. They stay white.
const SUDS = [[1, 0.965, 0.9], [1, 1, 1], [0.93, 0.97, 1]];
export const sudsU = new Float32Array(SUDS[1]);
let sudsAt = 1;
// At Proceed: a tint that differs from the last run's.
export function pickRun() {
  sudsAt = (sudsAt + 1 + Math.floor(Math.random() * 2)) % 3;
  sudsU.set(SUDS[sudsAt]);
}
export function mix3(a: number[], b: number[], k: number) { return a.map((v, i) => v + (b[i] - v) * k); }
