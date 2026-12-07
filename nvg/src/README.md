# Night vision (`nvg/src/`)

| File | Role |
|---|---|
| `main.ts` | Page shell, input handling, tube layout, camera mode, sound, render loop |
| `atmos.ts` | Shared height fog, sky dome, star field, additive point emitters, material helpers |
| `field.ts` | Moonless field place: terrain, grass, pines, pylons, radio masts, traffic, deer |
| `harbour.ts` | Harbour place: planar water mirror, quay, gantry cranes, freighter, lighthouse, flares |
| `apartment.ts` | Apartment place: 3 a.m. room, blinds, dust motes, cat with eyeshine, pet camera |
| `raid.ts` | Raid place: blacked-out city, anti-aircraft tracers, flak puffs, searchlights, flares |

`../tube.js` stays JavaScript in `nvg/` because Railgun's sight (`railgun/src/view/sight.ts`) and `lab/railgun-sight` import it directly from there.
