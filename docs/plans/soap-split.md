# Soap cutting: split plan
Status: active · Bean: `stimming-k9wn`

```split
types => types.ts
(top) => util.ts
colour => colour.ts
sound => sound.ts
the bar => bar.ts
surface => surface.ts
pieces => pieces.ts
shavings => shavings.ts
frames => frames.ts
strokes => strokes.ts
the preset path => autocut.ts
press => press.ts
three.js => scene.ts
the blade => blade.ts
preview => preview.ts
blow => blow.ts
a new bar => newbar.ts
one loop => loop.ts
input => input.ts
keys => input.ts
start => start.ts
```

## File map

- `types.ts`: types.
- `util.ts`: (top).
- `colour.ts`: colour.
- `sound.ts`: sound.
- `bar.ts`: the bar.
- `surface.ts`: surface.
- `pieces.ts`: pieces.
- `shavings.ts`: shavings.
- `frames.ts`: frames.
- `strokes.ts`: strokes.
- `autocut.ts`: the preset path.
- `press.ts`: press.
- `scene.ts`: three.js.
- `blade.ts`: the blade.
- `preview.ts`: preview.
- `blow.ts`: blow.
- `newbar.ts`: a new bar.
- `loop.ts`: one loop.
- `input.ts`: input; keys.
- `start.ts`: start.

## Why this shape

The split follows the toy's parts, not kinds of code. Each target file owns the parts listed against it. Only main.ts runs code at load. A value one file reads at load from another goes to values.ts; a let more than one file writes goes to state.ts. Modules chain their first import to the module before them, so load order stays fixed. The recipe and tools live in [../reference/split-tool.md](../reference/split-tool.md).
