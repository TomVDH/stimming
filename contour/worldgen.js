// Contour map worker: cuts a sheet from the planet off the main thread.
// It takes { id, world, seed } and posts the arrays a world generate fills.

import { makeTerrain } from './terrain.js?v=20261213c';

const T = makeTerrain();
self.onmessage = e => {
  const { id, world, seed } = e.data;
  T.generate(seed, 'world', null, { world });
  const h = T.h.slice(), wet = T.wet.slice(), rock = T.rock.slice();
  self.postMessage({ id, world, seed, h, wet, rock }, [h.buffer, wet.buffer, rock.buffer]);
};
