# fireworks: split plan
Status: active · Bean: `stimming-k9wn`

```split
types => types.ts
(top) => util.ts
look knobs => tune.ts
burst lights over time => fx/lights.ts
burst lights => fx/lights.ts
K2: noise => sky/sky.ts
K2: sky => sky/sky.ts
K2: haze => sky/sky.ts
cloud deck => sky/sky.ts
sky dome => sky/sky.ts
land => world/land.ts
festival => world/festival.ts
snowfall => sky/snow.ts
barges => world/barges.ts
the crowd => world/festival.ts
K6: burst particles => fx/sparks.ts
smoke => fx/smoke.ts
sound => sound/sound.ts
water => world/water.ts
K2: bloom => post/bloom.ts
K2: orbs => post/orbs.ts
K2: grade => post/grade.ts
flares => post/flares.ts
post chain => post/chain.ts
shells => shells/patterns.ts
launch feel => shells/feel.ts
launch => shells/fire.ts
the bill => shells/bill.ts
the meteor shower => shells/meteors.ts
showtime => shells/show.ts
frame and draw => loop.ts
shell drawings => ui/bar.ts
bar => ui/bar.ts
weather => sky/weather.ts
ready => loop.ts
dev panel => ui/dev.ts
places => world/places.ts
finale hold => shells/finale.ts
city dimming => world/dimming.ts
slow TV => shells/slowtv.ts
your show => ui/yourshow.ts
dev look => ui/dev.ts
```

## File map

- `types.ts`: types.
- `util.ts`: (top).
- `tune.ts`: look knobs.
- `fx/lights.ts`: burst lights over time; burst lights.
- `sky/sky.ts`: K2: noise; K2: sky; K2: haze; cloud deck; sky dome.
- `world/land.ts`: land.
- `world/festival.ts`: festival; the crowd.
- `sky/snow.ts`: snowfall.
- `world/barges.ts`: barges.
- `fx/sparks.ts`: K6: burst particles.
- `fx/smoke.ts`: smoke.
- `sound/sound.ts`: sound.
- `world/water.ts`: water.
- `post/bloom.ts`: K2: bloom.
- `post/orbs.ts`: K2: orbs.
- `post/grade.ts`: K2: grade.
- `post/flares.ts`: flares.
- `post/chain.ts`: post chain.
- `shells/patterns.ts`: shells.
- `shells/feel.ts`: launch feel.
- `shells/fire.ts`: launch.
- `shells/bill.ts`: the bill.
- `shells/meteors.ts`: the meteor shower.
- `shells/show.ts`: showtime.
- `loop.ts`: frame and draw; ready.
- `ui/bar.ts`: shell drawings; bar.
- `sky/weather.ts`: weather.
- `ui/dev.ts`: dev panel.
- `world/places.ts`: places.
- `shells/finale.ts`: finale hold.
- `world/dimming.ts`: city dimming.
- `shells/slowtv.ts`: slow TV.
- `ui/yourshow.ts`: your show.
- `ui/dev.ts`: dev look.

## Why this shape

The split follows the toy's parts, not kinds of code. Each target file owns the parts listed against it. Only main.ts runs code at load. A value one file reads at load from another goes to values.ts; a let more than one file writes goes to state.ts. Modules chain their first import to the module before them, so load order stays fixed. The recipe and tools live in [../reference/split-tool.md](../reference/split-tool.md).
