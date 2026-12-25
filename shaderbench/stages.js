// The Shader bench's standard stage (stimming-eop7): the dockyard diorama; ?stage=quay brings back the quay.
// Every stage has the same shape; ready resolves when its last part has loaded.
import { buildStage } from './stage.js';
import { buildDiorama } from './diorama.js';

// Read at load: the page rewrites its query later.
const PICK = new URLSearchParams(location.search).get('stage') === 'quay' ? 'quay' : 'dockyard';

/**
 * Builds the standard stage.
 * @param {typeof import('three')} THREE
 * @param {{ hour?: number }} [opts]
 */
export function standardStage(THREE, opts = {}) {
  if (PICK === 'quay') return { ...buildStage(THREE, opts), ready: Promise.resolve() };
  return buildDiorama(THREE, opts);
}
