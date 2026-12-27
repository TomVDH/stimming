# Bodies: what each toy draws today

State on 2026-12-27 · Bean: `stimming-96qv` · The standard: `docs/standards/bodies.md`

Written by hand. A change to a body's render in a toy updates its row in the same commit.

## The four toys

| Toy | Bodies | Renderer | Planet code |
|---|---|---|---|
| Planetarium | 9 planets and dwarfs, 13 moons, 4 far worlds | three 0.186.1 `WebGPURenderer`, TSL; WebGL2 backend as the fallback | `planetarium/src/world/`, one file per world |
| S 4417 b | One invented ringed giant | Its own frame graph on three's WebGPU renderer, with its own GLSL passes compiled to `gasgiant/gpu/*.json`; a WebGL2 path on the same sources | `gasgiant/src/world.ts`, `orbit.ts`, `map.ts`, `sky.ts`, `clouds.ts` |
| Star Chart | One ringed companion (J1407b) and Fomalhaut's dust belt | Its own renderer in `starchart/src/gpu/`; TSL by default (Tom, 2026-12-14) | `starchart/src/gpu/sky/ring.ts`, the `uRing` block |
| Deep Field | None | three 0.186.1 `WebGPURenderer`, TSL | None |

No planet code is in `shared/`. The toys import no planet code from each other.
Planetarium and S 4417 b share Film, the probe camera, Flare, the space rumble and the shell.

## Copies between the toys

Planetarium's giants began as ports of S 4417 b's code. Each port carries a K mark.

| Planetarium file | Ported from | What |
|---|---|---|
| `world/rings.ts` | `gasgiant/sky.js` | Light through a ring, forward scatter by dust, the planet's shadow on the rings |
| `world/saturn.ts` | `gasgiant/map.js` | The bands' filaments and the storm's spiral |
| `world/flow.ts` | `shared/fire.js` | The fluid: advection, curl, vorticity confinement, projection |
| `world/sun.ts` | Star Chart's `lensFlare`, `shared/flare.js` | The Sun's flare |
| `world/star/` | Star Chart's photosphere | A far world's star |
| `view/glow.ts` | `shared/glow.js` | The bloom chain |

So the two giants have one origin and two code lines. The shared modules join them again.

## Part by part

| Part | Planetarium | S 4417 b, orbit view | Star Chart (J1407b) | Gap from the standard |
|---|---|---|---|---|
| Record | `World` in `bodies.ts`: `rKm`, `flat`, `tilt`, `dayH`, `au`, `parent` | Loose constants in `world.ts`: `R` 70,000 km, `AXIS`, latitude −35° | Values in the star's row (`cx`, `cz`, `uRing3`) | S 4417 b and J1407b have no record |
| Globe | `globe.ts`: unit sphere, 160 × 80, flattened, axis fixed in space | A ray to a sphere per pixel in the `GLOBE` GLSL of `orbit.ts`; no mesh | A dark sphere with a lit crescent, in the ring shader | Two globes drawn in a full-frame shader |
| Star light | `SUN` in `view/view.ts`: a 60° phase angle on the full view | `SUN` in `world.ts` from azimuth 61.4°, elevation 10° | The star itself, in the scene | Each toy holds its own; no signal |
| Surface law | Per body: Lommel-Seeliger, half Lommel-Seeliger, Minnaert, physical, standard | Its own cloud shading, shared with the cloud march | A flat dark ball | S 4417 b's law is not named |
| Cloud deck | Profiles by latitude (`bands.ts`, `jupiterbands.ts`, `uranusbands.ts`, `neptunebands.ts`, `venusclouds.ts`); Jupiter wears Cassini's map | A 4,096 × 2,048 atlas (`BELTS_FS` in `orbit.ts`); the local storm map replaces it near the dive | None | The atlas is a second band painter |
| Flow | `flow.ts`: a stable fluid, 512 × 256, steps of 1800 true s; paint maps 2048 × 1024 | The atlas's own clock: ×7.5 in orbit, easing to ×1.5 | None | No fluid in S 4417 b's orbit view |
| Air | `airshell.ts` with a row in `airlooks.ts`; Earth: `air.ts` with Hillaire's tables | One band of haze on the sunlit edge, gold to teal by distance (`sky.ts`) | None | The haze is a look, not a scatter |
| Rings | `rings.ts`, `ringdata.ts`: a lit slab, the planet's shadow, glitter, the Keeler gap, the rings' shadow on the clouds | `sky.ts` and the ring profile in `world.ts`: seen from the unlit side, warm light through, the planet's blue light under; the A ring shades the storm | 37 ringlets, three gaps, Keplerian shimmer, a penumbra on the rings | Three ring shaders |
| Storm light | `storms.ts`: cells of 3° on the carried cloud, short flickering bursts | 60 cells fixed in the belts; stepped strobes; no more than three flash starts a second | None | Two cadences |
| Aurora | `aurora.ts`, Earth only | None | None | None |
| Moons | Points on the pull back; a sub-view per moon | None | None | None |
| Post | `view/post.ts`: depth of field on a moon, glow, shared Film | Its own passes, shared Film, Flare, Burn-in, probe camera | Its own final pass | Out of this standard |
| Dev rows | Per world, in `ui/bar.ts` | Per pass, in the toy | Per star, in the toy | No shared fronts for bodies |

## Looks to guard

Tom approved these. A move to a shared part compares against them side by side.

| Toy | Look |
|---|---|
| S 4417 b | The stepped storm strobes in the belts; the telescope picture of the intro; the ring shadow on the storm; the single haze band on the sunlit edge |
| Planetarium | Each world Tom committed ("Good, commit", "Looks right, commit"); Io; the icons |
| Star Chart | J1407b's eclipse of its star through the rings |

## The order of the move

1. Planet air (`stimming-mybi`).
2. Planet globe.
3. Planet bands.
4. Planet rings.
5. Planet system.
6. S 4417 b's orbit view takes the shared parts. Its dive stays its own.

Star Chart's J1407b stays as it is until Tom names it.
