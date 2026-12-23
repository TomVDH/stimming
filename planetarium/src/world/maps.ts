// The maps load one world at a time: a planet with its moons, on its first visit.
// A body whose maps fail keeps its grey globe; the next visit tries again.
import { TextureLoader, type Texture } from 'three/webgpu';
import { WORLDS, homeOf, type WorldId } from './bodies.ts';

// Fills a map that its material holds already. An empty map draws no picture.
export async function fillMap(map: Texture, file: string): Promise<void> {
  const t = await new TextureLoader().loadAsync(`./maps/${file}.webp`);
  map.image = t.image;
  map.needsUpdate = true;
}

export type MapLoads = Partial<Record<WorldId, () => Promise<unknown>>>;

// loads: each body's own load, which also dresses its globe.
export function makeMaps(loads: MapLoads) {
  const asked = new Map<WorldId, Promise<void>>(), stood = new Set<WorldId>();
  const family = (id: WorldId) => (Object.keys(WORLDS) as WorldId[]).filter(k => homeOf(k) === homeOf(id) && loads[k]);
  const one = (id: WorldId) => {
    let p = asked.get(id);
    if (!p) {
      p = loads[id]!().then(() => { stood.add(id); }, err => { console.warn(`Planetarium: ${WORLDS[id].name} maps`, err); asked.delete(id); });
      asked.set(id, p);
    }
    return p;
  };
  return {
    // True once each map of the world and its moons stands.
    ready: (id: WorldId) => family(id).every(k => stood.has(k)),
    // Loads what the world and its moons still miss; a failure settles too.
    visit: async (id: WorldId) => { await Promise.all(family(id).map(one)); },
  };
}
