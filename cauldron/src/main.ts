// Soup cauldron, the three.js build: the entry point.
import { initPage } from '../../shared/stim.js';
import { createView } from './view.ts';

initPage({ id: 'cauldron' });

const view = await createView(document.getElementById('view') as HTMLCanvasElement);
// The QA hook: the console reads the view from here.
(window as unknown as { __cauldron: unknown }).__cauldron = view;
await view.start();
