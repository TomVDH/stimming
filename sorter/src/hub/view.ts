// The part of the hall that the camera sees. This file has no drawing code.
/** Run metres that a list of copies in view stays good for. */
export const AHEAD = 1;
/** The eye may move this far, in metres, and turn this far, in radians, on one list. */
export const SHIFT = 0.6, TURN = 0.045;
/** The metres that a copy and the eye can move on one list. */
export const SLACK = AHEAD + SHIFT;

/** What this file reads of a camera: its matrices. */
export interface Eye { matrixWorld: { elements: ArrayLike<number> }, projectionMatrix: { elements: ArrayLike<number> } }

/** The four sides of the picture, as planes that face inward. */
export class View {
  private side = new Float64Array(16);
  /** Takes the camera's place. wide moves each side out, in radians. */
  aim(eye: Eye, wide = 0): this {
    const m = eye.matrixWorld.elements, p = eye.projectionMatrix.elements, most = 1.55;
    const h = Math.min(most, Math.atan(1 / p[0]) + wide), v = Math.min(most, Math.atan(1 / p[5]) + wide);
    [[Math.cos(h), 0, h], [-Math.cos(h), 0, h], [0, Math.cos(v), v], [0, -Math.cos(v), v]].forEach(([a, b, turn], i) => {
      const c = -Math.sin(turn), at = i * 4;
      for (let k = 0; k < 3; k++) this.side[at + k] = a * m[k] + b * m[4 + k] + c * m[8 + k];
      this.side[at + 3] = -(this.side[at] * m[12] + this.side[at + 1] * m[13] + this.side[at + 2] * m[14]);
    });
    return this;
  }
  /** True when a ball of radius r can show in the picture. */
  sees(x: number, y: number, z: number, r: number): boolean {
    const s = this.side;
    return s[0] * x + s[1] * y + s[2] * z + s[3] > -r && s[4] * x + s[5] * y + s[6] * z + s[7] > -r
      && s[8] * x + s[9] * y + s[10] * z + s[11] > -r && s[12] * x + s[13] * y + s[14] * z + s[15] > -r;
  }
}
