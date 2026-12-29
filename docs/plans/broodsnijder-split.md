# broodsnijder: split plan
Status: active · Bean: `stimming-k9wn`

```split
types => types.ts
(top) => util.ts
layout => layout.ts
state => util.ts
breads => breads.ts
shots => shots.ts
bar => ui/bar.ts
three => scene/three.ts
cards => scene/cards.ts
the trail => ways/trail.ts
the 8-bit stair => ways/stair.ts
arrivals => ways/arrivals.ts
the grave => ways/grave.ts
the ring => ways/ring.ts
the magic trick => ways/magic.ts
the claw => ways/claw.ts
the regular ways in => ways/regular.ts
the clockwork => ways/clockwork.ts
the pigeons => ways/pigeons.ts
the void => ways/void.ts
the anime scene => ways/anime.ts
camera => scene/camera.ts
tweens => util.ts
crumbs => fx/crumbs.ts
eyes => fx/eyes.ts
sparks => fx/sparks.ts
pose => machine/pose.ts
steps => machine/steps.ts
screen effects => fx/screen.ts
power, go and stop => machine/power.ts
review => qa.ts
pointer => input.ts
frame loop => loop.ts
life cycle => loop.ts
```

## File map

- `types.ts`: types.
- `util.ts`: (top); state; tweens.
- `layout.ts`: layout.
- `breads.ts`: breads.
- `shots.ts`: shots.
- `ui/bar.ts`: bar.
- `scene/three.ts`: three.
- `scene/cards.ts`: cards.
- `ways/trail.ts`: the trail.
- `ways/stair.ts`: the 8-bit stair.
- `ways/arrivals.ts`: arrivals.
- `ways/grave.ts`: the grave.
- `ways/ring.ts`: the ring.
- `ways/magic.ts`: the magic trick.
- `ways/claw.ts`: the claw.
- `ways/regular.ts`: the regular ways in.
- `ways/clockwork.ts`: the clockwork.
- `ways/pigeons.ts`: the pigeons.
- `ways/void.ts`: the void.
- `ways/anime.ts`: the anime scene.
- `scene/camera.ts`: camera.
- `fx/crumbs.ts`: crumbs.
- `fx/eyes.ts`: eyes.
- `fx/sparks.ts`: sparks.
- `machine/pose.ts`: pose.
- `machine/steps.ts`: steps.
- `fx/screen.ts`: screen effects.
- `machine/power.ts`: power, go and stop.
- `qa.ts`: review.
- `input.ts`: pointer.
- `loop.ts`: frame loop; life cycle.

## Why this shape

The split follows the toy's parts, not kinds of code. Each target file owns the parts listed against it. Only main.ts runs code at load. A value one file reads at load from another goes to values.ts; a let more than one file writes goes to state.ts. Modules chain their first import to the module before them, so load order stays fixed. The recipe and tools live in [../reference/split-tool.md](../reference/split-tool.md).

## Trial note

The scene writes bankA, bankB, pusher, lever and knobHit through one destructuring assignment. Those lets belong on the state object, not in scene/three.ts. Add them to state before the trial split.
