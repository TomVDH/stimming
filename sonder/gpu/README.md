# Sonder on WebGPU: the module contract

`../index.html` is the main page. `../next.html` forwards to it. `main.js` builds the towers, holds the camera and the cuts, and joins the modules.
Plan and file owners: `docs/plans/sonder-webgpu.md`.

## Open it

| Query | Effect |
|---|---|
| none | WebGPU; Firefox and browsers with no WebGPU take WebGL2 |
| `?gl`, `?gpu` | Forces one backend |
| `?stats` | Shows the backend, the medians of 120 frames, the draws and the triangles |
| `?bench` | Measures five views on the selected backend after room compilation |
| `?qa` | Puts the scene on `globalThis.__sonder` |
| `?hour=0` to `24` | Sets the clock; the opening is 21.8 |
| `?tower=0` to `4` | Picks the neighbours' kinds |

## A module

```js
// No three.js import: the page passes the namespaces.
export function makeSky(THREE, TSL, U, opts) {
  return { object, uniforms, update(dt, look) {}, dispose() {} };
}
```

| Field | Meaning |
|---|---|
| `object` | What `main.js` adds to the scene. A module that only dresses meshes gives `material` or `dress(tower)` instead. |
| `uniforms` | The module's own TSL uniform nodes, by name |
| `update(dt, look)` | Optional. Runs before each drawn frame. `dt` is seconds; `look` is the `LOOK` object of `main.js`. |
| `dispose()` | Frees the geometry, materials and textures the module made |

1. `THREE` is `three/webgpu`; `TSL` is `three/tsl`, 0.186.1.
2. Write shaders as TSL `Fn` on node materials. `ShaderMaterial`, `onBeforeCompile`, `glslFn` and `wgslFn` do not run on both backends.
3. A module never reads the page, the query or the renderer. Pass a renderer in `opts` when the module bakes a texture.
4. Build nodes once. Change a look through `.value`, never through a new node.
5. No per-frame allocation in `update`.

## The shared uniforms: `U`

`main.js` makes `U` with the WebGL toy's names. Each entry is a TSL uniform node, so it has `.value` too.
CPU code that takes the old `{ value }` records works with `U` as it is. A lab page makes its own `U` the same way.

| Name | Type | Meaning |
|---|---|---|
| `uFogC` | vec3 | Haze colour |
| `uAmb`, `uSky` | vec3 | Sky light on the towers |
| `uSheen` | color | The sky colour that glass mirrors |
| `uCam` | vec3 | The eye, in world metres |
| `uHazeD`, `uHazeH` | float | Haze density; haze height in metres |
| `uRoomT` | float | Scene seconds; it stops with reduced motion |

## Units and output

- World space is metres, y up. The hero stands at x 0, z -60; the opening view looks along -z.
- A material gives linear light with no tone mapping and no sRGB step. The renderer maps tones (ACES, exposure 1.5) until `post.js` takes over.
- A material that does its own haze sets `fog = false`. Other materials take the scene's `FogExp2`.
- The depth range is 10 to 12000 m, and `near` follows the camera.

## Towers

`near[i]` is what `makeVanTower` returns, with `slot` (its place in the room book), `homes` and `mains` from `dressTower` in `../field.js`.

| Part | Where | Now | Replaced by |
|---|---|---|---|
| Glass | `faces[k].mesh`, `faces[k].podium` false | Rooms and the mirrored city, on both backends | Done: B, `rooms-tsl.js`, `mirror.js` |
| Slabs, balcony things | children `slabs`, `decor`; attributes `aRoom`, `aLamp` | Room light. `rooms.dress` gives them node materials; their light multiplies `diffuseColor`, so grain goes in `colorNode` | Done: B, `rooms-tsl.js` |
| String lights | child `halos` (`aColor`, `aSize`, `aPhase`) | Hidden | D |
| Balcony figures | child `folk` (`aOff`, `aCell`) | Hidden | D, `folk.js` |
| Concrete and metal grain | `surfacePatch` in `vancouver.js` | Missing | Open: no slice owns it yet |

## The room book

- `book.texture`, `plan`, `shell` and `layouts` are plain `DataTexture`s: sample them with `TSL.texture` and `textureLoad`.
- Never call `book.flush(renderer)`: it makes raw WebGL calls. `book.flush()` with no renderer uploads the whole book (4 MB).
- `rooms.upload(renderer)` sends only the changed rows. Call it before each draw; the first call sends the whole book.
- `folk-tsl.js` draws the figures into `book.folkU`; `sonder/tv.js` draws the loops into `book.tvU`. Set both before `makeRooms`.
- The page opens on the light rooms. `furnished()` compiles the full ones off the main thread, then fades them in. `?lite` keeps the light ones.
- Each use of a room (living, bedroom, street, office) has its own full shader, from `uses.js`. `rooms.compile(towers, start)` compiles them all at once; three's own `compileAsync` takes one after the other.
- `rooms.dress` gives a face with several uses a material array, one for each geometry group. It also cuts the bent faces, which `splitGlass` leaves whole.
- `life.js` changes the book each frame, on the CPU. The cuts read it there, so they work with no rooms.

## The mirrored city

`mirror.js` draws the city round the hero into a cube; every near pane reflects it. The WebGL twin is `captureCity` in `../main.js`.

- Make the mirror before `makeRooms`: the glass compiles for a cube that a renderer drew.
- `reflect()` in `main.js` redraws it after `applyLook` or a neighbour's move, never each frame. It costs about 20 ms. A new change of the city sets `MIRROR.dirty`.
- A new object that the mirror must not show goes in `hide` in `cityOf()`. `uSolid` at 0 makes the sky's alpha 0: the glass reads it as open sky.
- The shaders compile behind the opening, so the mirror fades in with the full rooms.

## Light: the WebGL toy against this page

The toy has no shadow map, no GI, no screen-space occlusion and no contact shade under the slabs. Corner shade exists inside the rooms alone (`rmAo` in `rooms.js`), and it is here.

| Term of the toy | Where | Here |
|---|---|---|
| Sky light from above, city glow from below | `../main.js`, `hemi` in `applyLook` | Yes |
| Moon by night | `../main.js`, `moon` in `applyLook` | Yes |
| Room light on slabs and balcony things, balcony lamps | `slabPatch`, `decorPatch` in `rooms.js` | Yes |
| City mirror, pane lean, ghost, dust, frame sheen, teal glass | `rmGlass`, `rmCity` in `rooms.js`; `GLASS.teal` in `../main.js` | Yes |
| Street lamps on the lower floors: four point lights | `../street.js`; `makeStreet`, `street.set` in `../main.js` | Yes: the page uses the same module, since it holds no shader |
| Sun by day, brought round to the front | `../main.js`, `moon` in `applyLook` | Yes |
| Lamps drown by day | `DIM.day`, `glassSync` in `applyLook` | Yes |
| String lights go out by day | `halos`, `bulbs` in `applyLook` | Yes |
| The far Megacity and its two copies, also in the mirror | `makeMegacity` in `../field.js` | Missing |
| Rain on the window glass | `wetTile` in `../wetpane.js`, a trial with `?pane=sim` | Shader yes, rain tile no |
| Bloom, grade, bokeh | `../main.js`, `composer` | Slice E |

## Known gaps

- Each slice of the far ring compiles its own shader: three writes the count of an instanced mesh into its code. The 80 slices cost about 6 s of compile, and the mirror pays it again.
- At noon the sky (`sky.js`) is about a fifth brighter than the toy's. The sun and the sky light on the tower agree.
- On WebGL2 three waits a screen frame for each shader. A hidden pane draws few frames, so a load time read there is false.
- On WebGL2 the full rooms take about two minutes to compile from cold. The light rooms show until then.
- A press always ends slow TV. The WebGL toy lets a press work a window during the cuts.
- No taps on windows, sound, names, article, eggs, Film or Dev rows yet (slice F).

## Haze

The GLSL haze is `skHaze` in `shared/sky.js`. Slice C writes its one TSL twin and exports it from `sky.js` here; D imports that one.
