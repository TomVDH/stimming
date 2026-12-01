// Compile-only contracts for migrated icons and their shared helpers.
import type { IconDefinition } from '../shared/menu/types.js';
import * as domino from '../shared/menu/icons/domino.js';
import * as glass from '../shared/menu/icons/glass.js';
import * as fruit from '../shared/menu/icons/fruit.js';
import { context, el } from '../shared/menu/icons/kit.js';
import { mountIcon } from '../shared/menu/icons/mount.js';

declare const svg: SVGSVGElement;
const definitions: IconDefinition[] = [domino, glass, fruit];
for (const definition of definitions) definition.draw?.(svg);
const { kit } = context(svg, 'domino');
kit.poly([[0, 1], [2, 3]]);
kit.lg('gradient', [[0, '#fff'], [1, '#000', 0.5]]);
const path: SVGPathElement = el('path', { d: 'M0 0', opacity: 0.5 }, svg);
path.getTotalLength();
// @ts-expect-error Icons require SVG roots.
domino.draw(document.createElement('div'));
// @ts-expect-error A point has two coordinates.
kit.poly([[0, 1, 2]]);
// @ts-expect-error Gradient positions are numeric.
kit.lg('bad', [['start', '#fff']]);
const mounted = await mountIcon(svg, 'glass');
mounted.move([20, 30]);
// @ts-expect-error Pointer coordinates are numeric.
mounted.move(['20', 30]);
