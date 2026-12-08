// The tray icons: one shaded mono icon per kind of world.
// One ink in three flat tones on a 64 unit square, lit from the top left.
import type { WorldId } from '../world/bodies.ts';

const I = 'currentColor';
let uid = 0;

// A body: a pale disc, a mid disc and a bright cap.
const body = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${I}" opacity="0.28"/>`
  + `<circle cx="${x - r * 0.18}" cy="${y - r * 0.18}" r="${r * 0.7}" fill="${I}" opacity="0.5"/>`
  + `<circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.38}" fill="${I}" opacity="0.9"/>`;
// Half a tilted ring: the far half draws before the body, the near half after it.
const ring = (x: number, y: number, rx: number, ry: number, rot: number, near: boolean) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M${-rx} 0 A${rx} ${ry} 0 0 ${near ? 0 : 1} ${rx} 0" stroke="${I}" stroke-width="3" opacity="${near ? 0.85 : 0.35}"/></g>`;
// Cloud bands across a disc, over its shading.
const bands = (x: number, y: number, r: number) => {
  const id = `pl-g${uid++}`;
  let s = '';
  for (let i = 1; i < 7; i += 2) s += `<rect x="${x - r}" y="${y - r + i * r * 2 / 7}" width="${2 * r}" height="${r * 2 / 7}" fill="${I}" opacity="0.22"/>`;
  return `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath>${body(x, y, r)}<g clip-path="url(#${id})">${s}</g>`;
};

// Crater rims on the shaded side of a body.
const craters = (c: [number, number, number][]) =>
  c.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="${I}" stroke-width="1.8" opacity="0.55"/>`).join('');

const DRAW: Record<WorldId, () => string> = {
  // A small cratered body, a long cliff across it.
  mercury: () => body(32, 32, 17) + craters([[39, 38, 4], [29, 44, 2.6], [43, 28, 2.2]]) + `<path d="M21 27 Q29 33 25 44" stroke="${I}" stroke-width="2" opacity="0.45"/>`,
  // The dark Y lies on its side in the cloud deck.
  venus: () => body(32, 32, 20) + `<path d="M17 33 H30 Q38 32 45 23 M30 33 Q38 34 45 43" stroke="${I}" stroke-width="3" opacity="0.4"/>`,
  earth: () => body(32, 32, 21),
  // The north cap, and Valles Marineris across the middle.
  mars: () => body(32, 32, 19) + `<ellipse cx="31" cy="15.5" rx="6.5" ry="2.4" fill="${I}" opacity="0.95"/>` + `<path d="M20 35 Q29 31.5 41 34.5" stroke="${I}" stroke-width="2.4" opacity="0.5"/>`,
  // The Great Red Spot sits below the bands' middle.
  jupiter: () => bands(32, 32, 22) + `<ellipse cx="38" cy="40" rx="5.5" ry="3.2" fill="${I}" opacity="0.7"/>`,
  saturn: () => ring(32, 32, 30, 8, -14, false) + bands(32, 32, 15) + ring(32, 32, 30, 8, -14, true),
  // The ring stands near upright: the world lies on its side.
  uranus: () => ring(32, 32, 28, 10, 76, false) + body(32, 32, 16) + ring(32, 32, 28, 10, 76, true),
  // The dark spot, a bright cloud along its south edge.
  neptune: () => bands(32, 32, 19) + `<ellipse cx=\"26\" cy=\"36\" rx=\"5.5\" ry=\"3\" stroke=\"${I}\" stroke-width=\"2\" opacity=\"0.85\"/>` + `<path d=\"M22 41.5 H31\" stroke=\"${I}\" stroke-width=\"1.8\" opacity=\"0.9\"/>`,
  // The pale heart on a small dark body.
  pluto: () => body(32, 32, 16) + `<path d="M33 40 C27 36 25 32 28 29.5 C30 28 32.5 29 33 31 C33.5 29 36 28 38 29.5 C41 32 39 36 33 40 Z" fill="${I}" opacity="0.9"/>`,
  moon: () => body(32, 32, 19) + craters([[40, 38, 4.5], [30, 45, 3], [45, 27, 2.5]]),
  // A thin haze shell stands off the disc.
  titan: () => `<circle cx="32" cy="32" r="23" stroke="${I}" stroke-width="1.6" opacity="0.45"/>` + body(32, 32, 19),
  // Pele's ring and two volcano spots on a bright disc.
  io: () => body(32, 32, 19) + `<circle cx="37" cy="38" r="5.5" stroke="${I}" stroke-width="2" opacity="0.6"/>` + `<circle cx="37" cy="38" r="1.6" fill="${I}" opacity="0.9"/><circle cx="25" cy="41" r="2.2" fill="${I}" opacity="0.9"/><circle cx="43" cy="26" r="1.7" fill="${I}" opacity="0.9"/>`,
  // Lines cross a pale disc: Europa's cracked ice.
  europa: () => body(32, 32, 19) + `<path d="M15 26 C24 30 36 24 49 31 M17 41 C27 35 38 44 48 38 M27 14 C31 24 28 40 34 50" stroke="${I}" stroke-width="1.8" opacity="0.75" fill="none"/>`,
  // Two dark patches and a bright ray crater on a grey disc: Ganymede's old ground and Tros.
  ganymede: () => body(32, 32, 19) + `<path d="M20 24 C26 17 36 18 38 25 C34 31 24 32 20 24Z M33 42 C39 36 46 38 47 43 C43 49 36 48 33 42Z" fill="${I}" opacity="0.45"/><circle cx="26" cy="40" r="2.4" fill="${I}" opacity="0.9"/><path d="M26 40 L16 46 M26 40 L20 32 M26 40 L33 35 M26 40 L24 52" stroke="${I}" stroke-width="1.2" opacity="0.7"/>`,
  // Rings round a bright centre on a dark disc: Callisto's Valhalla.
  callisto: () => body(32, 32, 19) + `<circle cx="27" cy="29" r="11" stroke="${I}" stroke-width="1.4" opacity="0.55"/><circle cx="27" cy="29" r="6.5" stroke="${I}" stroke-width="1.4" opacity="0.7"/><circle cx="27" cy="29" r="2" fill="${I}" opacity="0.9"/><circle cx="43" cy="42" r="2.2" fill="${I}" opacity="0.9"/><circle cx="41" cy="22" r="1.6" fill="${I}" opacity="0.9"/>`,
  // A pale disc with wisps across it and two craters: Rhea's icy face.
  rhea: () => body(32, 32, 19) + `<path d="M18 38 C26 33 34 40 46 33 M22 27 C30 25 36 28 44 24" stroke="${I}" stroke-width="1.4" opacity="0.5" fill="none"/><circle cx="39" cy="40" r="3.5" stroke="${I}" stroke-width="1.6" opacity="0.8"/><circle cx="25" cy="44" r="2.2" fill="${I}" opacity="0.9"/>`,
  // Bright cliffs as pale arcs across a bright disc: Dione's wisps.
  dione: () => body(32, 32, 19) + `<path d="M17 36 C25 28 38 30 47 22 M19 44 C28 38 38 41 46 35 M24 22 C30 26 29 32 36 34" stroke="${I}" stroke-width="1.5" opacity="0.6" fill="none"/><circle cx="40" cy="43" r="2.6" fill="${I}" opacity="0.9"/>`,
  // A bright disc with a fountain of jets from its south pole.
  enceladus: () => body(32, 26, 16) + `<path d="M32 44 L32 58 M27 44 L21 56 M37 44 L43 56 M24 42 L14 50 M40 42 L50 50" stroke="${I}" stroke-width="1.8" opacity="0.8"/>`,
  // A grey disc with a dark cap and a canyon across its middle: Charon's Mordor and its chasma.
  charon: () => body(32, 32, 19) + `<path d="M15 25 C22 17 42 17 49 25 C42 22 22 22 15 25 Z" fill="${I}" opacity="0.75"/><path d="M15 36 C24 33 30 40 38 35 C43 33 46 36 49 35" stroke="${I}" stroke-width="1.8" opacity="0.7" fill="none"/>`,
  // A bright disc with one big ring crater off centre: Herschel on Mimas.
  mimas: () => body(32, 32, 19) + `<circle cx="38" cy="29" r="8" stroke="${I}" stroke-width="1.8" opacity="0.7" fill="none"/><circle cx="38" cy="29" r="1.8" fill="${I}" opacity="0.8"/><circle cx="24" cy="41" r="2" fill="${I}" opacity="0.8"/><circle cx="29" cy="46" r="1.4" fill="${I}" opacity="0.8"/>`,
  // A pale disc with a dark streak pair and a rounded cap: Triton's cantaloupe and its plume streaks.
  triton: () => body(32, 32, 19) + `<path d="M20 38 C24 33 28 36 31 31 C34 36 38 33 43 38" stroke="${I}" stroke-width="1.6" opacity="0.6" fill="none"/><path d="M28 22 L33 29 M38 20 L36 27" stroke="${I}" stroke-width="2" opacity="0.8"/><circle cx="25" cy="44" r="2" fill="${I}" opacity="0.9"/><circle cx="39" cy="45" r="2.4" fill="${I}" opacity="0.9"/>`,
  // A lump, longer than wide, with Stickney's crater at one end.
  phobos: () => `<g transform="rotate(-24 32 32) translate(32 32) scale(1.18 0.82) translate(-32 -32)">${body(32, 32, 18)}</g>` + craters([[18.5, 38, 6.5]]),
  // A glow round the world: it shines by its own heat.
  kelt9b: () => `<circle cx="32" cy="32" r="27" stroke="${I}" stroke-width="3" opacity="0.3"/>` + body(32, 32, 20),
  // A coal-dark disc in outline; a dim ember where its star stands.
  tres2b: () => `<circle cx="32" cy="32" r="21" fill="${I}" opacity="0.1" stroke="${I}" stroke-width="2.5" stroke-opacity="0.6"/><circle cx="25" cy="27" r="6" fill="${I}" opacity="0.4"/>`,
  // A bright disc with a glint: its clouds mirror its star.
  ltt9779b: () => body(32, 32, 20) + `<circle cx="25" cy="25" r="3.5" fill="${I}"/>`,
  // An egg drawn long toward its star.
  wasp12b: () => `<ellipse cx="34" cy="32" rx="23" ry="18" fill="${I}" opacity="0.85"/><circle cx="7" cy="32" r="3" fill="${I}" opacity="0.5"/>`,
};

// A world's icon as an SVG string.
export function glyph(id: WorldId, cls = 'pl-glyph') {
  return `<svg class="${cls}" viewBox="0 0 64 64" fill="none" stroke-linecap="round" aria-hidden="true" focusable="false">${DRAW[id]()}</svg>`;
}
