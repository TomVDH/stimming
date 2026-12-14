// Contour map worker: cuts a sheet from the planet off the main thread.
// It takes { id, world, seed, pseed } and posts the arrays a world generate fills.
// It fills the lakes too, so the new sheet lands with its water in place.
// It takes { bake: [W, H], pseed } and posts the planet's height grid for the globe, as half floats.
// It keeps a copy of the stored sheets: { store, drop } adds and removes them; { clear } empties them.
// A cut lays the stored sheets over the planet; a front at a stored sheet's middle takes it back whole.
// After a store or a drop it posts the changed rows of the planet grid: { stamp: [j0, j1] }.

import { makeTerrain, N, bakePlanet, stampPlanet, findReuse, unpackRock, rowsOf, halfOf } from './terrain.js?v=20261213i';
import { fillLakes } from './fill.js?v=20261213i';

const T = makeTerrain();
// The planet seed, the unstamped grid, the stamped grid and its size.
let pseed = 0, base = null, grid = null, gw = 0, gh = 0, stored = [];
// Lays the stored sheets over rows j0 to j1 and posts them.
function stamp(j0, j1) {
  stampPlanet(base, grid, gw, gh, stored, j0, j1);
  const data = halfOf(grid.subarray(j0 * gw, (j1 + 1) * gw));
  self.postMessage({ stamp: [j0, j1], w: gw, pseed, data }, [data.buffer]);
}
self.onmessage = e => {
  const d = e.data;
  if (d.clear) { stored = []; return; }
  if (d.bake) {
    const [w, h] = d.bake;
    if (d.pseed !== pseed) { pseed = d.pseed; base = grid = null; gw = gh = 0; }
    const data = bakePlanet(w, h, pseed), g = data.slice();
    if (stored.length) stampPlanet(data, g, w, h, stored, 0, h - 1);
    if (w >= gw) { base = data; grid = g; gw = w; gh = h; }
    const half = halfOf(g);
    self.postMessage({ bake: [w, h], pseed, data: half }, [half.buffer]);
    return;
  }
  if (d.store || d.drop) {
    const bands = [];
    for (const id of d.drop || []) {
      const k = stored.findIndex(s => s.id === id);
      if (k >= 0) { bands.push(stored[k].world); stored.splice(k, 1); }
    }
    if (d.store) { stored.push(d.store); bands.push(d.store.world); }
    if (base && d.pseed === pseed) for (const w of bands) stamp(...rowsOf(w, gh));
    return;
  }
  const { id, seed } = d, ps = d.pseed || 0;
  let { world } = d, reuse = 0, sea = 0;
  const r = findReuse(stored, world);
  if (r) {
    // The stored sheet comes back whole, in its own frame, with its sea and its lakes.
    world = Float32Array.from(r.world); reuse = r.id; sea = r.sea || 0;
    T.adopt({ h: r.h, wet: T.wet, rock: unpackRock(r.rock) });
    T.setSea(sea, true);
  } else { T.setSea(0, false); T.generate(seed, 'world', null, { world, pseed: ps, stored }); }
  const h = T.h.slice(), wet = T.wet.slice(), rock = T.rock.slice();
  const f = fillLakes(T.h, N, 0, sea), lakes = { id: f.id, lakes: f.lakes, rivers: f.rivers, streams: f.streams };
  const bufs = [h.buffer, wet.buffer, rock.buffer, f.id.buffer];
  for (const v of f.rivers.concat(f.streams)) bufs.push(v.path.buffer, v.flow.buffer);
  self.postMessage({ id, world, seed, h, wet, rock, lakes, reuse, sea }, bufs);
};
