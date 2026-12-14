// Storm Passage's spray mask (github.com/heldeneye/storm-passage, MIT), loaded once for every user.
// The map comes with an "on" uniform: 0 until the image loads, so the shader keeps its drawn fallback.
import { LinearMipmapLinearFilter, Texture, TextureLoader } from 'three';

type Map = { tex: Texture; on: { value: number } };
let maps: { spray: Map } | null = null;

function load(url: URL): Map {
  const m: Map = { tex: new Texture(), on: { value: 0 } };
  new TextureLoader().load(url.href, t => {
    t.minFilter = LinearMipmapLinearFilter;
    m.tex.copy(t);
    m.tex.needsUpdate = true;
    m.on.value = 1;
  }, undefined, () => { m.on.value = 0; });
  return m;
}

/** The spray plume mask; it starts loading on the first call. */
export function stormMaps() {
  maps ??= { spray: load(new URL('./tex/storm-spray.jpg', import.meta.url)) };
  return maps;
}
