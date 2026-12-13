// Storm Passage's foam and spray masks (github.com/heldeneye/storm-passage, MIT), loaded once for every user.
// Each map comes with an "on" uniform: 0 until the image loads, so shaders keep their drawn fallback.
import { LinearMipmapLinearFilter, RepeatWrapping, Texture, TextureLoader } from 'three';

type Map = { tex: Texture; on: { value: number } };
let maps: { foam: Map; spray: Map } | null = null;

function load(url: URL, repeat: boolean): Map {
  const m: Map = { tex: new Texture(), on: { value: 0 } };
  new TextureLoader().load(url.href, t => {
    if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4; }
    t.minFilter = LinearMipmapLinearFilter;
    m.tex.copy(t);
    m.tex.needsUpdate = true;
    m.on.value = 1;
  }, undefined, () => { m.on.value = 0; });
  return m;
}

/** The foam mask (tiles) and the spray plume mask; both start loading on the first call. */
export function stormMaps() {
  maps ??= {
    foam: load(new URL('./tex/storm-foam.jpg', import.meta.url), true),
    spray: load(new URL('./tex/storm-spray.jpg', import.meta.url), false),
  };
  return maps;
}
