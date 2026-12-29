// The garage's own lights as one three.js light: the lamps, the beacon and the headlights.
// Hundreds of real lights cost too much, so each pixel works out the few that reach it.
import { Light } from 'three';
import { renderer } from '../setup.ts';
import { G, type N, T } from '../gpu.ts';
import { scene } from './world.ts';

/** The colours of a car's lamps: front and rear. */
export const WARM = 0xffe9c8, RED = 0xff2a14;

/** Adds light at the pixel: to is the way to the lamp in world space, color its light there. */
export type Add = (to: N, color: N) => void;
type Source = (p: N, add: Add, builder: N) => void;
const sources: Source[] = [];
/** Gives the garage one more kind of light. Call it before the first frame. */
export const shine = (s: Source) => { sources.push(s); };

class GarageLight extends Light {}
class GarageLightNode extends G.AnalyticLightNode {
  static get type() { return 'GarageLightNode'; }
  setup(builder: N) {
    // A value first read inside a branch is lost outside it, so the place gets its own variable.
    const p = T.positionWorld.toVar();
    const add: Add = (to, color) => builder.lightsNode.setupDirectLight(builder, this, { lightDirection: to.transformDirection(T.cameraViewMatrix), lightColor: color });
    for (const s of sources) s(p, add, builder);
  }
}
(renderer as N).library.addLight(GarageLightNode, GarageLight);
scene.add(new GarageLight());

/** three.js's fall of a lamp's light with distance d: a cut-off in metres and a power. */
export const fall = (d: N, cut: number, power: number) => d.pow(power).max(0.01).reciprocal().mul(d.div(cut).pow(4).oneMinus().clamp().pow(2));
