// Soup cauldron, the three.js build: the entry point.
import { initPage } from '../../shared/stim.js';
import { createView } from './view.ts';
import { createPot } from './scene/pot.ts';
import { createRoom } from './scene/room.ts';
import { createSoup } from './scene/soup.ts';

initPage({ id: 'cauldron' });

const view = await createView(document.getElementById('view') as HTMLCanvasElement);
view.scene.add(createRoom(view.scene), createPot(), createSoup());
// The QA hook: the console reads the view from here.
(window as unknown as { __cauldron: unknown }).__cauldron = view;
await view.start();
