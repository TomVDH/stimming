// The stage colour and the exposure.
// The tone map runs on the whole frame, so the stage colour goes through it backwards first.
import { Color, Matrix3, Vector3 } from 'three';
import { renderer } from '../setup.ts';

const STAGE = new Color(0x15171a);
/** The stage colour before the tone map. */
export const back = new Color();

// The two matrices of three.js's ACES curve, turned round.
const into = new Matrix3(0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777).invert();
const out = new Matrix3(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602).invert();
// The curve is a ratio of two squares, so its inverse is a root.
const undo = (y: number) => {
  const a = y * 0.983729 - 1, b = y * 0.432951 - 0.0245786, c = y * 0.238081 + 0.000090537;
  return (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a);
};
const v = new Vector3();
/** Sets the exposure. The stage colour stays the same on the screen. */
export function setExposure(e: number) {
  renderer.toneMappingExposure = e;
  v.set(STAGE.r, STAGE.g, STAGE.b).applyMatrix3(out);
  v.set(undo(v.x), undo(v.y), undo(v.z)).applyMatrix3(into).multiplyScalar(0.6 / e);
  back.setRGB(v.x, v.y, v.z);
}
setExposure(1);
