// How busy the hub is at each hour of the day. Pure: no three.js here.

/** The hours that the Settings offer. The afternoon has the light that the hub was built in. */
export const HOURS = { dawn: 7.1, rush: 8.3, noon: 12.5, afternoon: 16.13, golden: 17.05, dusk: 19.6, night: 23 } as const;
export type Hour = keyof typeof HOURS;

const soft = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (h: number, at: number, wide: number) => Math.exp(-(((h - at) / wide) ** 2) / 2);
/** The working day, 0 to 1, and the two rush hours, 0 to 1. */
const day = (h: number) => soft(4.8, 7.6, h) * (1 - soft(18.6, 23.4, h));
export const rush = (h: number) => Math.min(1, bell(h, 8.3, 0.6) + bell(h, 17.4, 0.55));
/** The people in the hub at an hour, and the cars and vans on its roads. More than 80 of them block the ring. */
export const peopleAt = (h: number) => Math.round(50 + 480 * day(h) + 250 * bell(h, 12.5, 0.8) + 3270 * rush(h));
export const carsAt = (h: number) => Math.round(8 + 54 * day(h) + 16 * rush(h));
/** The cyclists on the path at an hour. */
export const cyclistsAt = (h: number) => Math.round(3 + 8 * day(h) + 13 * rush(h));
/** How many hours pass in a second when the day runs by itself. speed is the hours a minute by day. The quiet night goes three times as fast. */
export const paceAt = (h: number, speed: number) => speed / 60 * (1 + 2 * (1 - soft(4, 5, h) * (1 - soft(23, 24, h))));
/** The most of each that an hour asks for. */
export const MOST = { people: 3800, cars: 80, cyclists: 24 };
