// The bicycles in the bike park. They never move.
import { Color, Matrix4 } from 'three';
import { FLOOR, PARKED } from '../dims.ts';
import { V } from './vehicles.ts';

/** The bicycles' paints. */
export const BIKE_PAINTS = [0x16181a, 0x1b2430, 0x5a1a18, 0x2e4a3a, 0x6f7376, 0x8a8f92, 0x274a63, 0x3a2c22, 0xa58a4a, 0x7c3b2a], tint = BIKE_PAINTS.map(c => new Color(c));
const { set, done } = V.body('cityBike', PARKED.length, { parked: true }), m = new Matrix4();
for (const { x, y, z, back, lean, tone } of PARKED) set(m.makeRotationY((back ? -1 : 1) * Math.PI / 2).multiply(new Matrix4().makeRotationX(lean)).setPosition(x, FLOOR.concourse + y, z), { paint: tint[tone % tint.length], leads: false });
done();
