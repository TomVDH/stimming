// Load order: view/camera runs first.
import './camera.ts';
import { Color } from 'three';
import { dayAt } from '../../../shared/daytime.js';
import { HEMI, SUN } from '../world/ground.ts';
import { setMist } from '../water/mist.ts';

// One light: a fall morning at nine, under a broken overcast.
const HOUR = 9;
const CLOUD = 0.45;

const d = dayAt(HOUR);
SUN.position.set(d.sun[0] * 20, Math.max(0.15, d.sun[1]) * 20, d.sun[2] * 20);
SUN.color.setRGB(d.light[0], d.light[1], d.light[2]);
// Cloud cuts the sun more than the sky.
SUN.intensity = 1.3 * d.level * (1 - 0.65 * CLOUD);
const tint = new Color();
HEMI.color.copy(tint.setRGB(d.ambient[0], d.ambient[1], d.ambient[2])).lerp(tint.setRGB(0.55, 0.6, 0.58), 0.5 + 0.4 * CLOUD);
HEMI.intensity = 1.5 * (0.35 + 0.65 * d.day);
setMist(CLOUD);
