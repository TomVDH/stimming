# frietkot: split plan
Status: active · Bean: `stimming-k9wn`

```split
types => types.ts
(top) => util.ts
sauces and neon => palette.ts
the shack's measures => world/measures.ts
light => world/light.ts
the square => world/square.ts
the bus stop and the bins => world/busstop.ts
surfaces => world/surfaces.ts
fryer => shack/fryer.ts
spatter => shack/spatter.ts
the boil => shack/boil.ts
neon script => shack/neonscript.ts
neon => shack/neon.ts
the far side of the square => world/farside.ts
sky => sky/sky.ts
the light shaft => sky/shaft.ts
steam => fx/steam.ts
weather => sky/weather.ts
people => people/people.ts
moths => fx/moths.ts
the cone => shack/cone.ts
K2: bloom => post/bloom.ts
K2: grade => post/grade.ts
tilt-shift => post/tiltshift.ts
post chain => post/chain.ts
camera and size => view/camera.ts
sound => sound/sound.ts
bar => ui/bar.ts
ready => loop.ts
```

## File map

- `types.ts`: types.
- `util.ts`: (top).
- `palette.ts`: sauces and neon.
- `world/measures.ts`: the shack's measures.
- `world/light.ts`: light.
- `world/square.ts`: the square.
- `world/busstop.ts`: the bus stop and the bins.
- `world/surfaces.ts`: surfaces.
- `shack/fryer.ts`: fryer.
- `shack/spatter.ts`: spatter.
- `shack/boil.ts`: the boil.
- `shack/neonscript.ts`: neon script.
- `shack/neon.ts`: neon.
- `world/farside.ts`: the far side of the square.
- `sky/sky.ts`: sky.
- `sky/shaft.ts`: the light shaft.
- `fx/steam.ts`: steam.
- `sky/weather.ts`: weather.
- `people/people.ts`: people.
- `fx/moths.ts`: moths.
- `shack/cone.ts`: the cone.
- `post/bloom.ts`: K2: bloom.
- `post/grade.ts`: K2: grade.
- `post/tiltshift.ts`: tilt-shift.
- `post/chain.ts`: post chain.
- `view/camera.ts`: camera and size.
- `sound/sound.ts`: sound.
- `ui/bar.ts`: bar.
- `loop.ts`: ready.

## Why this shape

The split follows the toy's parts, not kinds of code. Each target file owns the parts listed against it. Only main.ts runs code at load. A value one file reads at load from another goes to values.ts; a let more than one file writes goes to state.ts. Modules chain their first import to the module before them, so load order stays fixed. The recipe and tools live in [../reference/split-tool.md](../reference/split-tool.md).
