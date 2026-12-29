# glass: split plan
Status: active · Bean: `stimming-k9wn`

```split
types => types.ts
(top) => util.ts
the bar => ui/bar.ts
sound => sound.ts
cracks => crack/cracks.ts
shards: faces => crack/faces.ts
shard bodies => crack/bodies.ts
shaders => render/shaders.ts
rendering => render/rendering.ts
the city => city.ts
shards from faces => crack/shards.ts
the pane => pane.ts
tools => tools.ts
one loop => loop.ts
input => input.ts
start => start.ts
views and repairs => render/views.ts
freeze and recorded => crack/replay.ts
impact and suspended => crack/impact.ts
pendulum => crack/pendulum.ts
scored glass => crack/score.ts
```

## File map

- `types.ts`: types.
- `util.ts`: (top).
- `ui/bar.ts`: the bar.
- `sound.ts`: sound.
- `crack/cracks.ts`: cracks.
- `crack/faces.ts`: shards: faces.
- `crack/bodies.ts`: shard bodies.
- `render/shaders.ts`: shaders.
- `render/rendering.ts`: rendering.
- `city.ts`: the city.
- `crack/shards.ts`: shards from faces.
- `pane.ts`: the pane.
- `tools.ts`: tools.
- `loop.ts`: one loop.
- `input.ts`: input.
- `start.ts`: start.
- `render/views.ts`: views and repairs.
- `crack/replay.ts`: freeze and recorded playback.
- `crack/impact.ts`: impact and suspended chips.
- `crack/pendulum.ts`: pendulum.
- `crack/score.ts`: scored glass and loose shards.

## Why this shape

The split follows the toy's parts, not kinds of code. Each target file owns the parts listed against it. Only main.ts runs code at load. A value one file reads at load from another goes to values.ts; a let more than one file writes goes to state.ts. Modules chain their first import to the module before them, so load order stays fixed. The recipe and tools live in [../reference/split-tool.md](../reference/split-tool.md).
