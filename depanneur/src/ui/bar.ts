// @ts-nocheck: initPage's bar options are plain JS in shared/stim.js.
// The bar: the shared settings, and what the hand does.
import { initPage } from '../../../shared/stim.js';

const KEYS = [['drag', 'Shovel the snow'], ['arrows', 'Shovel with the keyboard']];

export const createBar = () => initPage({ id: 'depanneur', bar: { quality: true, keys: KEYS, help: KEYS } });
