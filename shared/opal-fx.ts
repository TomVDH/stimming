// Opal's front: the numbers of opalLook() in opal.js, and no renderer.
// The defaults are black opal.
import type { FxSpec } from './fx-spec.js';

const D = { play: 1, pin: 1, width: 1, cell: 1, warp: 1, edge: 1, trans: 0.68, bodyR: 0.011, bodyG: 0.014, bodyB: 0.024, milk: 1, vein: 0, iron: 1, red: 0.34, green: 0.4, dead: 0.16 };

export const OPAL_FX = {
  id: 'opal', role: 'part', takes: { key: 'opalInside(…, lightDir, …)' }, group: 'Opal', defaults: D,
  units: {
    play: [1, '\u00d7', 2], pin: [1, '\u00d7', 2], width: [1, '\u00d7', 2], cell: [1, '\u00d7', 2], warp: [1, '\u00d7', 2], edge: [1, '\u00d7', 2], milk: [1, '\u00d7', 2], iron: [1, '\u00d7', 2],
    trans: [100, ' %', 0], vein: [100, ' %', 0], red: [100, ' %', 0], green: [100, ' %', 0], dead: [100, ' %', 0],
  },
  neutral: { play: 0, pin: 0, milk: 0 },
  rows: [
    ['play', 'Play of colour', 0, 2.5, 0.01, D.play, 'How bright the flashing domains are.'],
    ['pin', 'Pinfire', 0, 2.5, 0.01, D.pin, 'The small bright points.'],
    ['width', 'Flash width', 0.3, 2.5, 0.01, D.width, 'How wide a flash is; wide flashes show more of a domain at once.'],
    ['cell', 'Domain size', 1, 3, 0.01, D.cell, 'The size of the domains; large cells make a honeycomb.'],
    ['warp', 'Domain warp', 0, 2, 0.01, D.warp, 'How far the domain borders wander.'],
    ['edge', 'Domain borders', 0.2, 3, 0.01, D.edge, 'How wide the dull border between domains is.'],
    ['trans', 'Transparency', 0.3, 1, 0.01, D.trans, 'How much light passes each colour layer; low hides the deep layers.'],
    ['bodyR', 'Body R', 0, 1, 0.001, D.bodyR, 'The red of the stone\u2019s body.'],
    ['bodyG', 'Body G', 0, 1, 0.001, D.bodyG, 'The green of the stone\u2019s body.'],
    ['bodyB', 'Body B', 0, 1, 0.001, D.bodyB, 'The blue of the stone\u2019s body.'],
    ['milk', 'Crown haze', 0, 3, 0.01, D.milk, 'The blue haze in the crown.'],
    ['vein', 'Vein coverage', 0, 1, 0.01, D.vein, 'Above 0 the opal shows only in veins; the rest is ironstone.'],
    ['iron', 'Ironstone', 0, 3, 0.01, D.iron, 'How bright the ironstone between the veins is.'],
    ['red', 'Red share', 0, 1, 0.01, D.red, 'The share of domains that flash red.'],
    ['green', 'Green share', 0, 1, 0.01, D.green, 'The share of domains that flash green; blue fills the rest.'],
    ['dead', 'Potch share', 0, 0.8, 0.01, D.dead, 'The share of domains with no order, which do not flash.'],
  ],
  sections: [
    ['Flash', ['play', 'pin', 'width']],
    ['Domains', ['cell', 'warp', 'edge', 'red', 'green', 'dead']],
    ['Body', ['trans', 'bodyR', 'bodyG', 'bodyB', 'milk']],
    ['Ironstone', ['vein', 'iron']],
  ],
} as const satisfies FxSpec;
