# Shader use: which toys use which card

Written by `node tools/benchuse.mjs` from `shaderbench/data.json` (2026-12-28). Do not edit by hand.
Main shelf: a toy with a version that is not archived. The counts come from a text audit; treat them as leads.

- **Calls it**: the toy calls the module in its own code. The audit knows the call pattern of some modules only; a dash means it cannot tell.
- **Loads it**: the toy loads the file, directly or through another shared file. This number is always the larger one.
- **Own copy**: the toy holds code that looks like this module's, written by hand. Debt to remove.

## Cards by use

| Card | Family | Calls it, main shelf | Calls it, all | Loads it, main shelf | Own copies |
|---|---|---|---|---|---|
| [Flash guard](../../shaderbench/?m=guard) | light | 45 | 107 | 47 | 6 |
| [Grade](../../shaderbench/?m=grade) | post | 8 | 17 | 27 | 16 |
| [Glow](../../shaderbench/?m=glow) | light | 16 | 44 | 19 | 4 |
| [Film](../../shaderbench/?m=film) | film | – | – | 14 | 0 |
| [Daytime](../../shaderbench/?m=daytime) | sky | 8 | 17 | 9 | 10 |
| [Lens](../../shaderbench/?m=lens) | light | 4 | 7 | 9 | 5 |
| [Weather](../../shaderbench/?m=weather) | sky | – | – | 7 | 0 |
| [World precipitation](../../shaderbench/?m=precip) | sky | 1 | 2 | 7 | 5 |
| [Smoke](../../shaderbench/?m=smoke) | fire | 1 | 10 | 6 | 12 |
| [Clouds](../../shaderbench/?m=clouds) | sky | 6 | 7 | 6 | 12 |
| [Water](../../shaderbench/?m=water) | water | – | – | 5 | 3 |
| [Pane drops](../../shaderbench/?m=glass) | glass | – | – | 5 | 0 |
| [Fog](../../shaderbench/?m=fog) | sky | – | – | 5 | 0 |
| [Volume noise](../../shaderbench/?m=noise) | matter | – | – | 4 | 0 |
| [Surfaces](../../shaderbench/?m=surfaces) | matter | – | – | 3 | 0 |
| [Spacecraft camera](../../shaderbench/?m=probe) | film | – | – | 3 | 0 |
| [Scene GI](../../shaderbench/?m=probegi) | light | – | – | 2 | 0 |
| [Burnt-in titles](../../shaderbench/?m=burnin) | film | – | – | 2 | 0 |
| [Gobo](../../shaderbench/?m=gobo) | light | – | – | 2 | 0 |
| [Sky and weather](../../shaderbench/?m=skyweather) | system | – | – | 1 | 0 |
| [Screen-space GI and reflections](../../shaderbench/?m=screenlight) | light | – | – | 1 | 0 |
| [Fire](../../shaderbench/?m=fire) | fire | – | – | 1 | 12 |
| [Baked light](../../shaderbench/?m=bakedlight) | light | – | – | 1 | 0 |
| [Caustics](../../shaderbench/?m=caustics) | water | – | – | 1 | 0 |
| [Pollen film](../../shaderbench/?m=pollen) | water | – | – | 1 | 0 |
| [Photon2D](../../shaderbench/?m=photon2d) | matter | – | – | 1 | 0 |
| [CRT screen](../../shaderbench/?m=crt) | film | – | – | 1 | 0 |
| [Leaf litter](../../shaderbench/?m=litter) | matter | – | – | 1 | 0 |
| [Opal](../../shaderbench/?m=opal) | matter | – | – | 1 | 0 |
| [Fluid 3D](../../shaderbench/?m=fluid3d) | fire | – | – | 0 | 0 |
| [Jet exhaust](../../shaderbench/?m=jet) | fire | – | – | 0 | 0 |
| [Billows](../../shaderbench/?m=billows) | fire | – | – | 0 | 0 |
| [Explosion](../../shaderbench/?m=explosion) | fire | – | – | 0 | 0 |
| [Surge](../../shaderbench/?m=surge) | fire | – | – | 0 | 0 |
| [Vehicles](../../shaderbench/?m=vehicles) | matter | – | – | 0 | 0 |
| [Compact sedan](../../shaderbench/?m=compact) | matter | – | – | 0 | 0 |
| [Cutaway](../../shaderbench/?m=cutaway) | matter | – | – | 0 | 0 |
| [Block surfaces](../../shaderbench/?m=blockskin) | matter | – | – | 0 | 0 |
| [Block light](../../shaderbench/?m=blocklight) | light | – | – | 0 | 0 |
| [Traced shadows](../../shaderbench/?m=blockshade) | light | – | – | 0 | 0 |
| [Lamp shadows](../../shaderbench/?m=lampshade) | light | – | – | 0 | 0 |
| [Block screen light](../../shaderbench/?m=blockscreen) | light | – | – | 0 | 0 |
| [Puddle mirror](../../shaderbench/?m=puddlemirror) | water | – | – | 0 | 0 |
| [Block rain](../../shaderbench/?m=blockrain) | sky | – | – | 0 | 0 |
| [Fountain](../../shaderbench/?m=fountain) | water | – | – | 0 | 0 |
| [Block water](../../shaderbench/?m=blockwater) | water | – | – | 0 | 0 |
| [Far ridge](../../shaderbench/?m=farridge) | sky | – | – | 0 | 0 |
| [Wet ground](../../shaderbench/?m=wetground) | water | – | – | 0 | 0 |
| [Far lights](../../shaderbench/?m=farlights) | light | – | – | 0 | 0 |
| [Reflection probe](../../shaderbench/?m=reflectprobe) | light | – | – | 0 | 0 |
| [Bokeh](../../shaderbench/?m=bokeh) | light | – | – | 0 | 0 |
| [Wet pane](../../shaderbench/?m=wetpane) | system | – | – | 0 | 0 |
| [Picture chain](../../shaderbench/?m=picture) | system | – | – | 0 | 0 |
| [Operator camera](../../shaderbench/?m=operator) | film | – | – | 0 | 0 |

## Cards that few toys use

A card that two or fewer main-shelf toys load, or call where the audit can tell. Each needs a reason to stay: a toy that will use it, or a system it is part of.

| Card | Main-shelf toys | Other toys | Part of |
|---|---|---|---|
| Smoke | Whiteout | Cloud in a bottle, Cooling towers, Glowing pickle, Hurricane eye, Lava coast, Mirror ball, Ship launch, Steel line, Superconductor track | no system |
| Burnt-in titles | S 4417 b, Star Chart | none | no system |
| Scene GI | Caustic pool, Rose window | Transit hub | no system |
| Screen-space GI and reflections | Dépanneur | East Van | no system |
| Baked light | Dépanneur | none | no system |
| Bokeh | none | none | no system |
| Fluid 3D | none | Steelworks, Volcano | no system |
| Billows | none | Volcano | Smoke, gas and fire |
| Explosion | none | Volcano | Smoke, gas and fire |
| Surge | none | Volcano | no system |
| Fire | Fire | Cooling towers | Smoke, gas and fire |
| Jet exhaust | none | Jet hover, Night catapult | Smoke, gas and fire |
| Vehicles | none | Transit hub | no system |
| Compact sedan | none | East Van | no system |
| Cutaway | none | Transit hub | no system |
| Block surfaces | none | Transit hub | no system |
| Block light | none | Transit hub | no system |
| Traced shadows | none | Transit hub | no system |
| Lamp shadows | none | Transit hub | no system |
| Block screen light | none | Transit hub | no system |
| Puddle mirror | none | Transit hub | no system |
| Block rain | none | Transit hub | no system |
| Fountain | none | Transit hub | no system |
| Block water | none | Transit hub | Sea |
| Far ridge | none | Transit hub | no system |
| Gobo | Leaf shadows, S 4417 b | none | no system |
| Sky and weather | Observatory | East Van, Transit hub, Volcano | Sky and weather |
| Wet pane | none | none | Wet pane |
| Picture chain | none | none | Picture chain |
| Caustics | Caustic pool | none | no system |
| Pollen film | Caustic pool | none | no system |
| Wet ground | none | Transit hub | Sky and weather |
| Far lights | none | East Van | no system |
| Reflection probe | none | East Van | no system |
| Photon2D | Prism | none | no system |
| CRT screen | Sonar | none | no system |
| Leaf litter | Caustic pool | none | no system |
| Opal | Opal turn | none | no system |
| World precipitation | Whiteout | Volcano | Sky and weather |
| Operator camera | none | none | no system |

## Own copies still in toys

A toy named here draws a shared effect with its own code. Main-shelf toys only.
Clouds, Smoke and Fire share one search pattern, so their lists are the same: read them as one lead.

| Card | Toys with an own copy |
|---|---|
| Glow | Dijkstra, Lichtenberg burn, Star trails, Wind map |
| Grade | Chladni plate, Fake Cash, Googly eyes, Kaleidoscope, Marbling, Neon Hum, Plasma globe, Wafer hunt |
| Lens | Planetarium, Window seat |
| Flash guard | Beer pour, Frietkot, Galaxy, S 4417 b, Spark wheel |
| Daytime | Beach walker, Dépanneur, Observatory, Railgun, Rain on glass, S 4417 b, Tornado alley |
| Clouds | Ink Water, Rose window, Smoke ring cannon, Tornado alley, Window seat |
| Smoke | Ink Water, Rose window, Smoke ring cannon, Tornado alley, Window seat |
| Fire | Ink Water, Rose window, Smoke ring cannon, Tornado alley, Window seat |
| Water | Caustic pool |
| World precipitation | Deep Field, Fireworks, Pop field, Window seat |

## Toys with shader code of their own

Main-shelf toys by the count of hand-written shader materials and compiles in their folder. A high count is a lead for an effect that could move to `shared/`; it is not a verdict.

| Toy | Count |
|---|---|
| Railgun | 46 |
| Train Ride | 35 |
| Frietkot | 31 |
| Parcel sorter | 25 |
| Sonder | 21 |
| Tablecloth yank | 18 |
| Flare stack | 17 |
| Observatory | 16 |
| Fruit slice | 15 |
| Fireworks | 12 |
| Lit motorway | 12 |
| Night vision | 12 |
| Albedo | 9 |
| TV tree | 9 |
| Beach walker | 8 |
| Window seat | 8 |
| Balloon letters | 7 |
| Leaky condo | 7 |
| Ice breach | 6 |
| Jellyfish tank | 6 |
| Fake Cash | 5 |
| Pea pod | 5 |
| Bread Machine | 4 |
| Ferrofluid | 4 |
| Prism | 3 |
| Bubble wand | 2 |
| Glass | 2 |
| Lathe | 2 |
| Pendulum wave | 2 |
| Pop field | 2 |
| Soap cutting | 2 |
| Subway | 2 |
| Wave machine | 2 |
| Cloud chamber | 1 |
| Chladni plate | 1 |
| Domino Day | 1 |
| Döner | 1 |
| Googly eyes | 1 |
| Crinkle foil | 1 |
| Kaleidoscope | 1 |

## How cards combine

A system is a named set of modules that work as one effect. A toy joins the modules it uses; the rest cost nothing.

### Sky and weather (`shared/system-skyweather.ts`)

Drivers: daytime, weather. Modules: daytime, weather, clouddeck, sea, precip, glass, wetground, fog.

| Module | Takes | Gives |
|---|---|---|
| Daytime | nothing | hour, sun, moon, key, keyColour, keyLevel, ambient, day, night, stars, lamps, cloudLight |
| Clouds | cover, time, cloudTravel, cloudLight | nothing |
| Pane drops | paneRain, paneWet, paneMist, dt, wind, paneSpeed, paneWet, paneMist, paneSpeed, dt | nothing |
| Weather | nothing | time, storm, fog, wind, windSteady, windDirection, cover, cloudTravel, rain, wet, paneRain, paneMist, rings, lakeSwell, lakeChop, lakeSets, haze, fogDensity, fogHeight, visibility, sunShare |
| Sky and weather | cover, time, cloudTravel, cloudLight, storm, dt, wind, rain, paneRain, paneMist, wet, key, keyColour, ambient | cover, time, cloudTravel, cloudLight, storm, dt, wind, rain, paneRain, paneMist, wet, key, keyColour, ambient |
| Water | storm, seaState, seaTime, lakeSwell, lakeChop, lakeSets, rings | nothing |
| Wet ground | wet, rain, time | nothing |
| Fog | key, keyColour, ambient, wind, time | nothing |
| World precipitation | dt, wind, rain | nothing |

### Smoke, gas and fire (`shared/system-smokefire.ts`)

Drivers: daytime, weather. Modules: daytime, weather, fire, jet, billows, explosion.

| Module | Takes | Gives |
|---|---|---|
| Daytime | nothing | hour, sun, moon, key, keyColour, keyLevel, ambient, day, night, stars, lamps, cloudLight |
| Billows | key, keyColour, ambient | nothing |
| Explosion | key, keyColour, ambient, wind | nothing |
| Fire | wind | nothing |
| Jet exhaust | wind | nothing |
| Weather | nothing | time, storm, fog, wind, windSteady, windDirection, cover, cloudTravel, rain, wet, paneRain, paneMist, rings, lakeSwell, lakeChop, lakeSets, haze, fogDensity, fogHeight, visibility, sunShare |

### Picture chain (`shared/system-picture.ts`)

Drivers: daytime, weather. Modules: daytime, weather, post3, colour, film, lens.

| Module | Takes | Gives |
|---|---|---|
| Grade | exposure | nothing |
| Lens | key, keyColour, keyLevel, sunShare | nothing |
| Daytime | nothing | hour, sun, moon, key, keyColour, keyLevel, ambient, day, night, stars, lamps, cloudLight |
| Film | nothing | nothing |
| Weather | nothing | time, storm, fog, wind, windSteady, windDirection, cover, cloudTravel, rain, wet, paneRain, paneMist, rings, lakeSwell, lakeChop, lakeSets, haze, fogDensity, fogHeight, visibility, sunShare |
| Picture chain | filming, exposure, key, keyColour, keyLevel, sunShare | filming, exposure, key, keyColour, keyLevel, sunShare |

### Wet pane (`shared/system-wetpane.ts`)

Drivers: weather. Modules: weather, glass, wetglass.

| Module | Takes | Gives |
|---|---|---|
| Pane drops | paneRain, paneWet, paneMist, dt, wind, paneSpeed, paneWet, paneMist, paneSpeed, dt | nothing |
| Weather | nothing | time, storm, fog, wind, windSteady, windDirection, cover, cloudTravel, rain, wet, paneRain, paneMist, rings, lakeSwell, lakeChop, lakeSets, haze, fogDensity, fogHeight, visibility, sunShare |
| Wet pane | paneRain, paneWet, paneMist, dt, wind, paneSpeed | paneRain, paneWet, paneMist, dt, wind, paneSpeed |

### Sea (`shared/system-seastate.ts`)

Drivers: weather. Modules: weather, sea, water, blockwater.

| Module | Takes | Gives |
|---|---|---|
| Block water | seaTime, lakeSwell, lakeChop, lakeSets, rings, key, keyColour, ambient, lamps | nothing |
| Weather | nothing | time, storm, fog, wind, windSteady, windDirection, cover, cloudTravel, rain, wet, paneRain, paneMist, rings, lakeSwell, lakeChop, lakeSets, haze, fogDensity, fogHeight, visibility, sunShare |
| Water | storm, seaState, seaTime, lakeSwell, lakeChop, lakeSets, rings | nothing |

### Cards outside a system

No system joins these yet. The table holds what each front states: its role, the scene values it takes, and the modules it works with.

| Card | Role | Takes | Works with |
|---|---|---|---|
| Glow | Pass | nothing | Flash guard |
| Flash guard | Part | nothing | Glow, CRT screen |
| Smoke | Part | nothing | Explosion |
| Volume noise | Part | nothing | Cloud deck, Billows |
| Spacecraft camera | Pass | nothing | no other module |
| Burnt-in titles | Pass | nothing | no other module |
| Scene GI | Effect | nothing | no other module |
| Screen-space GI and reflections | Pass | nothing | no other module |
| Baked light | Effect | lamps, ambient | Screen-space GI and reflections |
| Bokeh | Pass | nothing | no other module |
| Fluid 3D | Part | nothing | Billows, Explosion |
| Surge | Effect | key, keyColour, ambient, time | Daytime, Explosion, Volume noise |
| Compact sedan | Bundle | lamps | Vehicles, Reflection probe, Daytime, Surfaces |
| Cutaway | Part | nothing | Block surfaces, Block light, Vehicles |
| Block surfaces | Part | wet, rain, time, lamps | Wet ground |
| Block light | Effect | key, keyColour, ambient, lamps | Scene GI, Vehicles |
| Traced shadows | Pass | key | Block light, Vehicles, People |
| Lamp shadows | Pass | lamps | Traced shadows, Block light, Vehicles, People |
| Block screen light | Pass | wet | Block light, Puddle mirror, Vehicles |
| Puddle mirror | Pass | wet, rain, time, ambient | Block surfaces, Block light, Wet ground |
| Block rain | Effect | dt, rain, wind, ambient, lamps | Block light, Puddle mirror, Wet ground, World precipitation |
| Fountain | Effect | dt, wind, key, keyColour, ambient, lamps | Block light, Block rain, Puddle mirror, World precipitation |
| Far ridge | Effect | ambient, cover | Cutaway, Block rain, Weather, Daytime |
| Gobo | Part | sun | no other module |
| Caustics | Part | key | Water |
| Pollen film | Part | dt | Water, Leaf litter, Caustics |
| Far lights | Effect | lamps, time | Daytime, Surfaces, Screen-space GI and reflections, Fog |
| Reflection probe | Effect | nothing | Screen-space GI and reflections, Daytime, Surfaces, Vehicles |
| Surfaces | Part | wet, key | Daytime, Wet ground, Screen-space GI and reflections |
| Photon2D | Effect | nothing | no other module |
| CRT screen | Effect | nothing | Flash guard |
| Leaf litter | Part | wet, key | Weather, Daytime, Caustics, Wet ground |
| Opal | Part | key | no other module |
| Operator camera | Driver | dt | Lens, Film |

No wiring yet: Vehicles.
