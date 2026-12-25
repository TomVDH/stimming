// Daylight's front: the strengths of a diorama's lights by day and by night, and no renderer.
import type { FxSpec } from '../fx-spec.js';

const D = { sun: 3.6, sky: 1.5, rear: 0, lamps: 1, expose: 1.1, moon: 0.4, speed: 1 };
export const DAYLIGHT_FX = {
  id: 'daylight', group: 'Daylight', defaults: D,
  role: 'part',
  takes: { key: 'world.aimKey(dir)', keyColour: 'key.color', keyLevel: 'key.intensity', ambient: 'fill.color', day: 'cut.uCut', night: 'toneMappingExposure', lamps: 'uLampK', cover: 'key.intensity' },
  partners: ['daytime', 'weather'],
  neutral: { sun: 0, sky: 0, lamps: 0, expose: 0, moon: 0 },
  rows: [
    ['sun', 'Sun intensity', 0, 8, 0.05, D.sun, 'How strong the sun is at noon.'],
    ['sky', 'Sky intensity', 0, 8, 0.05, D.sky, 'How strong the light from the sky is by day.'],
    ['rear', 'Rear light', 0, 8, 0.05, D.rear, 'A plain light from behind the block, with no shadow.'],
    ['lamps', 'Lamp intensity', 0, 3, 0.01, D.lamps, 'How strong the street lamps are at night.'],
    ['expose', 'Night exposure', 0, 3, 0.01, D.expose, 'How much longer the exposure is at night.'],
    ['moon', 'Moonlight', 0, 2, 0.01, D.moon, 'How strong the moon is against the shared hour\'s own.'],
    ['speed', 'Day speed', 0.1, 30, 0.1, D.speed, 'How many hours pass in a minute when the day runs by itself.'],
  ],
  units: { speed: [1, ' h/min', 1] },
  sections: [['Day', ['sun', 'sky', 'rear', 'speed']], ['Night', ['lamps', 'expose', 'moon']]],
} as const satisfies FxSpec;
