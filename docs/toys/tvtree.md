# TV tree (`tvtree/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Teeveeboom /ˌteːˈveːˌboːm/ |
| Motto | Five hundred channels and still a tree. |
| Shelf | Main, number 23 |
| Stage | None |
| Series | Odd one out (`odd`, Raar) |
| Accent | `linear-gradient(100deg, oklch(0.9 0.18 100), oklch(0.86 0.13 195), oklch(0.76 0.2 330))` |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A tree hung with old TV sets on a night stage, each set on its own channel. Click a set to change its channel, drag to move it, hold to switch it on and off; when the sets agree, one big picture spans the whole tree, or every set plays one programme and the night behind shows it. Lit channels tint the night, and two or three sets on one channel glow where they hang.

## Rules

- `tvtree/channels.js` holds the channel library: 155 programmes and Static, 156 channels in all (`NAMES`, `NCH`).
- Programmes sit in groups of 25, one shader per group (`GROUP`, `GROUPS`). Six groups are full; the seventh holds five.
- Static is the last channel. It lives in every group and draws with the first.
- `tvtree/channels-classic.js` is the classic library, frozen on 2026-12-06. Never edit it.
- The toy runs only the new programmes, `channels.js` (Tom, 2026-12-06). The classic library stays for the contact sheet.
- `tvtree/channels.html` is the contact sheet. The Settings sheet links it. Each row shows one channel, classic beside new. Every screen shows a still; only the row under the pointer, or in focus, plays. A touch toggles a row.
- Programmes show at 160 x 120 on the tree, and never larger than a contact sheet cell. They carry no fine detail: no small labels, digits, tick rings, hair lines or one-pixel stars (Tom, 2026-12-06).
- `channels.html?dev` adds `tvLight(ch)`. It gives a light value for `CH_LIGHT`: the classic light, scaled by the new mean over the classic mean.
- `tests/tvtree-channels.test.mjs` checks that both libraries keep one shape.
- `tvtree/lab.html` is the older four-tree lab, `noindex`.
- Each visit deals the eleven places on the tree eleven different kinds at random, from the tree's six kinds and thirteen trial kinds (Tom, 2026-12-06). A kind bigger than the tree's own sets shrinks to their size.
- The seven tall trial kinds stay off the tree for now: tower, radio, arch, deck, tripod, cart and doors (`TALL` in `src/models/tv/set.ts`).
- A hold takes 450 ms, past the standard 260 ms, and switches the TV on release. A hold that turns into a drag switches nothing (Tom, 2026-12-06).
- A remote lies in the grass, front right. Its buttons run power, shuffle, tune and mute, with no eye button; the bar keeps only help, settings and sound (Tom, 2026-12-13). A near cursor lifts it toward the camera; it stays up while the cursor is on it. Every 90 to 180 s of calm, its LED blinks and one set changes channel.
- A random programme sync tunes every lit set to one channel; as it scatters, each set returns to its own channel.
- Three easter eggs (Tom, 2026-12-13). Sign-off: after 4 minutes of calm, the lit sets go one by one to the test card, then to Static; any input brings each back. Feedback loop: every 3 to 5 minutes the highest set shows itself, filmed from the front, for about 10 s. Moths: a lantern lit for 20 s draws 3 to 5 moths; they circle the globe, then settle on the brightest screen. With `?dev`, `__signoff()`, `__loopback()` and `__moths()` start each at once.
- Final slate (Tom, 2026-12-13): the toy takes no further iterations unless the work is user-facing controls, copy or the annex. When the annex is furnished, the toy is complete and sealed.
- Strict TypeScript in `src/`, bundled by esbuild to `dist/main.js` (`tools/build.mjs`). The module map: `src/README.md`.

## Direction

To write.

## Controls

<!-- gen:bar -->
To write.
<!-- /gen:bar -->

## Renderer and libraries

<!-- gen:stack -->
To write.
<!-- /gen:stack -->

## Shared modules

<!-- gen:shared -->
To write.
<!-- /gen:shared -->

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `index.html` | The page: the importmap, the intro and the bundle |
| `src/` | The toy in TypeScript; the module map is `src/README.md` |
| `dist/main.js` | The bundle; the build writes it, git ignores it |
| `channels.js`, `channels-classic.js` | The channel libraries |
| `channels.html` | The contact sheet |
| `lab.html` | The older four-tree lab |
| `viewer.html` | The model viewer, `noindex`: the tree's six kinds, twenty trial kinds, the tree, shrubs, lantern and spark on an orbit camera |
<!-- /gen:files -->

## Render pipeline

To write.

## Sound

To write.

## Quality and performance

To write.

## State and storage

- `stimming.tvtree.lantern`: `1` or `0`.

## Attributions

To write.

## Tests and QA

To write.

## Known issues

To write.

## Legacy build

None.

## History

- 2026-12-06: the programme overhaul is done. All 155 programmes and Static are new; Settings > Programmes keeps the classic set.
- 2026-12-06: the toy runs only the new programmes; the Programmes row is gone.
