# Cloud deck: one shared volume of cloud

Status: steps 1 and 2 built and passed (Tom, 2026-12-06: "very impressive") · Bean: `stimming-tmuk`

Tom, 2026-12-06: "weather looks kind of waful -- how do we do it in window seat and train ride and railgun and calaen oetc", "and tornado alley!", then "Shared module".
Albedo is the first host. Flare Stack and Tarp wrap are the next testbeds, each in its own chat.

## Sources

| Toy | Its clouds | What the module takes |
|---|---|---|
| Window seat (`window/src/shader.ts`) | A true-scale deck, marched: dome cells on a cover map, billows, a short light march | The shapes and the light: `deckDens`, `deckLight`, Beer with a slow tail, powder, two HG lobes, crease sky light |
| Tornado alley | A distance-field deck seen from below, at a third of the size, with history | The part-size march with history |
| Flare Stack (`flarestack/src/scene/sky.ts`) | A volume slab, 900 to 2600 m | The composite: `sky * a + rgb` |
| Railgun, Calaeno, Train Ride | Cards, a Window seat port, a 2D sheet | Nothing |

## The module: `shared/clouddeck.ts`

Strict TypeScript, three.js 0.170 passed in. The build writes `shared/clouddeck.js`.
Since 2026-12-20 (`stimming-bsdj`) it is the WebGL2 twin of `clouddeck-tsl.ts`: the same shapes, light and API. Tom: "All of the improvements that we've brought into the albedo scene on the card lab need to make their way to the toy as well".

```ts
import * as THREE from 'three';
const deck = makeCloudDeck(THREE, renderer, { sky: { glsl, u } }); // glsl defines cdSky(d) and holds SKYBAKE_GLSL
deck.set({ cover: weather(k).clouds, high: 0.3 });   // any of CLOUDDECK_FX's keys
deck.light({ dir, gain, night, haze, hazeKm, smoke });
deck.move(wx.time, wx.travel);                       // wx = makeConditions(); without travel the deck drifts by itself
deck.view(camera);                                   // each frame, before the scene
// Host shaders take OVER_GLSL and deck.overU: cdOver(c, uv) on screen, cdMirror(c, dir) along any ray
deck.shadeBox(cx, cz, 26000);                        // the shadow map's square, in metres
// Lit materials add SHADE_GLSL and deck.shadeU: sun * cdShade(worldPos, sunDir)
```

```mermaid
flowchart LR
  W[weather k] -->|cover| C[deck.set]
  L[host light] -->|sun, gain, haze, smoke| U[deck.light]
  B[atmosphere-gl sbSun] -->|sun by height| M
  C --> M[march at part size]
  U --> M
  H[last frames] --> M
  M -->|rgb, a| O[cdOver: the frame]
  M2[small dome march] -->|rgb, a| R[cdMirror: mirrors, fill light]
```

### Choices

1. The march works in kilometres on a curved earth. Far cloud fades into the host's haze colour by height.
2. Albedo marches at half size with 34 steps on High, a third with 24 on Standard. It blends each new frame with the last frames: the first frames take an even share, then each new frame a tenth, so the grain averages over about twenty frames. A moved camera starts the blend again. Tom, 2026-12-06: "cloud denoising etc -- we had better before".
3. Near cloud, the march backs up and takes short steps. Edges come out sharp, and steps do not show.
4. The dome depth is measured round the dome, not straight down. The billows bulge the sides, so a cell seen from the ground is no flat wall.
5. A thick cloud's lit face nearly matches a white wall in the sun (`CD_SUN`). The sun's light goes in three scatter orders, each deeper at half the light, so the lit skin fades smoothly into the core. The shaded parts take four tenths of the sky's blue. Tom, 2026-12-06: "a lil les cackey -- bit better colour blending". A flatter, bluer try made the clouds flat white blobs that popped; it went back.
6. `cover()` maps 0 to 1 onto a cut of 0.86 to 0.34. Past 0.6 the low sky already looks overcast, but four tenths of the ground still gets sun; the last part of the curve closes the gaps overhead.
7. The host blends the deck so the canvas keeps its alpha of 1. A low alpha lets the white page show through.
8. The cloud shadow is a 256 texel map. Each texel marches 10 steps up the sun's ray from the deck's base. A shader reads it where its own sun ray meets the base, so a roof and a street read the same map. It redraws each fourth frame.
9. In shadow, the city loses its sun. The lab bay shades the sun glint. The toy's FFT sea does not yet sample the cloud shadow for glints.
10. Retired with the WebGL2 twin: every host is linear and ends with ACES. Before: a host with no frame curve set `uCdTone`. Each sample's light goes through `1 - exp(-k c)`, as Window seat's frame does: the white rolls off and the shade lifts. Albedo draws raw light and sets 2.5: a cloud as bright as a white wall stays as bright. With no curve, the lit side clipped to flat cream and the cores went black. Tom, 2026-12-06: "blending SO off".

### Cost

About 3 to 5 ms a frame at High in the desktop pane; a storm costs most.

## Steps

| Step | What | State |
|---|---|---|
| 1 | The module at part size with history; Albedo's 2D sheet goes from the sky | Passed |
| 2 | Cloud shadows fall on the city and the sea; a storm puts the city under the deck | Passed |
| 3 | The storm end: a low ragged deck from below, with `stimming-ficy` W1 | Open |
| 4 | Flare Stack and Tarp wrap adopt it, each in its own chat | Open |
| 5 | An `shaderbench/` card | Open |

## Albedo's use

- `albedo/src/sky.ts` makes the deck over `shared/atmosphere-gl.ts`'s sky. The toy and the lab take their light and shadow box from `shared/bay-light.ts`. The Clouds card's Afternoon look and Albedo comparison start at 0.254 cover. The module default remains 0.30.
- The water's mirror and the terrace's fill light read `cdMirror`, the small map of the whole sky.
- `lightNow()` sets the shadow map's square: 26 km round the city, moved toward the sun by the deck's height. `city.ts`, `terrace.ts`, `rain.ts` and `shafts.ts` read `cdShade`.
