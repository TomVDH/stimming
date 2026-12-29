# scope: split plan
Status: active · Bean: `stimming-k9wn`

```split
types => types.ts
(top) => util.ts
signal space => signal/space.ts
spin and projection => signal/space.ts
shapes => signal/shapes.ts
state => util.ts
sound => sound/sound.ts
the tape => tape/tape.ts
the full mix => tape/mix.ts
the beam's signal => signal/beam.ts
phosphors => crt/phosphors.ts
shaders => crt/shaders.ts
targets => crt/targets.ts
the HUD => hud.ts
layout => view/layout.ts
passes => crt/passes.ts
the beam reads the traces => signal/traces.ts
loop => loop.ts
pointer => input.ts
controls => ui/controls.ts
power-on => ui/power.ts
start => loop.ts
the vignette figure => crt/vignette.ts
```

## File map

- `types.ts`: types.
- `util.ts`: (top); state.
- `signal/space.ts`: signal space; spin and projection.
- `signal/shapes.ts`: shapes.
- `sound/sound.ts`: sound.
- `tape/tape.ts`: the tape.
- `tape/mix.ts`: the full mix.
- `signal/beam.ts`: the beam's signal.
- `crt/phosphors.ts`: phosphors.
- `crt/shaders.ts`: shaders.
- `crt/targets.ts`: targets.
- `hud.ts`: the HUD.
- `view/layout.ts`: layout.
- `crt/passes.ts`: passes.
- `signal/traces.ts`: the beam reads the traces.
- `loop.ts`: loop; start.
- `input.ts`: pointer.
- `ui/controls.ts`: controls.
- `ui/power.ts`: power-on.
- `crt/vignette.ts`: the vignette figure.

## Why this shape

The split follows the toy's parts, not kinds of code. Each target file owns the parts listed against it. Only main.ts runs code at load. A value one file reads at load from another goes to values.ts; a let more than one file writes goes to state.ts. Modules chain their first import to the module before them, so load order stays fixed. The recipe and tools live in [../reference/split-tool.md](../reference/split-tool.md).
