# Green wave (`greenwave`)

Status: active · Bean: `stimming-ke8w` (MVP), `stimming-b2vt` (redesign) · Idea 375, group E.

Tom picked it on 2026-11-23, third of three traffic toys. It starts in the Lab. Stack type: Scene (three.js 0.170).

## Built (MVP)

- [x] Sim: one avenue, ten signals on one cycle with an offset, the driver model, amber rule, side streets.
- [x] Scene: wet avenue at night, city blocks with lit windows, street lamps, mast-arm signals, cars, streaks and pools on the wet road.
- [x] Bar v3: Wave, Offset, Traffic in Settings. Tap to brake, hold to stop.
- [x] Icon round greenwave-1, intro emblem, favicon, Lab tile from A (bean `stimming-ygvc`).

## Redesign: dusk boulevard, two-way (bean `stimming-b2vt`)

Status of the design: parked by Tom, 2026-12-06. Steps 1 and 2 built and judged good.
Step 3 (dusk light) was built and rejected. Tom, 2026-12-06: "nighttime better -- park this toy". The redesign keeps the night look; the dusk parts of this design no longer hold. The dusk build is kept as a patch in the band 8 notes folder, not in the repo.

### Why

Tom, 2026-12-06: "Different look and feel for this thing". The MVP has one one-way avenue between buildings. Tom wants "one road to, one road fro". The lights, the buildings, the cars and the traffic look wrong to him.

### What Tom picked

- Look A: a Belgian boulevard at dusk, at model scale. Think of the Antwerp Leien.
- Two carriageways, one each way, with a median of plane trees between them.
- Build it beside the live toy, then swap on Tom's word.

### Goals

- Two-way traffic reads at a glance: cars go away on one side and come toward the camera on the other.
- A platoon reads as a clump of colour that glides through the greens, or bunches up at a red.
- The scene looks like a real street made small, with real materials. The colour comes from objects, not from glow.

### Non-goals

- Lane changes, turns, pedestrians, trams. Each can come later if Tom asks.
- A night mode. Dusk is the one look.

### Anti-goals

- Neon, glow on every edge, a light show. Bloom stays on real lamps, signal lenses and car lights only.
- Tiny detail that turns to noise at desk size.
- Fast motion. Cars drive at 30 km/h; nothing speeds up for drama.

### Approaches

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| 1 | Build at `greenwave/next.html`, judge each step there, swap at the end | Two pages in one folder for a while | Picked (Tom, 2026-12-06: "ok" to the proposal) |
| 2 | Rebuild the live toy in place | The public site shows a half-built toy for days | Dropped |

Looks B (night river, helicopter view) and C (grey rush hour, low camera) were proposed and not picked.

### Timing: the sweet spot (my call, Tom did not object)

- Speed limit 30 km/h (8.33 m/s), as in a Belgian zone 30. Drivers aim at 96% to 106% of it.
- Crossings 125 m apart. A block takes 15 s at speed, about 18 s for a platoon that pulls away from a stop (a sim sweep found 150 m pulls the two directions apart).
- Cycle 36 s: avenue green 20 s, amber 3 s, all-red 1 s, side street green 9 s, side amber 2 s, all-red 1 s.
- An offset of 18 s (half the cycle) gives both directions a wave: each signal is half a cycle after the one before, and a platoon needs about half a cycle to reach it, from either end.
- A moving car rolls on toward a red that turns green before it arrives.
- At any other offset one direction does better than the other. Away from 18 s both stall.
- Offset slider: 0 to 36 s. Wave (W) snaps to the sweet spot. The builder tunes the exact value, 18 s plus a start-up allowance if the check shows one helps.
- Both directions at one crossing share one controller: one phase per crossing.

### The street

- One lane each way: my reading of Tom's "no 1 by 1 roads". The lane count per direction is one constant, so two lanes each way is a one-line change.
- Section, kerb to kerb: footway 4 m, a parking strip 2.2 m with a few parked cars, a lane 3.5 m, a median 9 m with two rows of plane trees and a footpath, then the same again mirrored.
- The house fronts stand at the back of the footway. Each side street has a 7 m carriageway, 3 m footways and a zebra on each side across the boulevard.
- Ten crossings 125 m apart. Side streets cross the full width, with zebra stripes and stop lines.
- Façades of narrow Belgian town houses: 5 to 9 m wide, 3 to 5 storeys, brick (red, brown, yellow) and plaster (cream, white, grey), cornices, some bay windows, a shopfront at street level. A few windows lit warm, in a fixed pattern.
- Plane trees on the median: pale mottled trunks, round crowns in dark green, lit at the rim by the sky.
- Street lamps on the median, just on, warm.
- Signals: grey poles at the kerb and on the median, black heads with three lenses, one set per carriageway. A side-street head faces the side street.

### Light and camera

- Time of day from `shared/daytime.js`, preset `dusk` (hour 19.3). Sky from the same call. The hour stays fixed (my call): no clock runs, and an idle page does no per-frame work.
- Low sun at one end of the boulevard. Long soft shadows. Haze toward the far end.
- Camera: a static long lens from high and a little to one side, as in the MVP, so six or more crossings stack in frame (my call). All ten crossings run in the sim. Camera rows under `?dev`.
- A tall stage (portrait) raises the camera and widens the lens, so both carriageways stay in frame (my call).
- Tilt-shift: a depth blur above and below one sharp band where the platoons pass. Built on `shared/bokeh.js` at half resolution. A strength row under `?dev`.

### Cars

- Own small rounded cars, instanced: one low-poly body (under 300 triangles) in three sizes (small hatch, saloon, van).
- A calm palette: cream, sage, dusty blue, brick red, charcoal, white.
- Dim headlights and tail lights at dusk. Brake lights flare and bloom.
- `shared/vehicles/car.ts` is a close-up model for parked cars. It is too heavy for 200 moving cars. Parked cars in the parking strip may use it if the triangle count allows; that is the builder's call.

### Kept from the MVP

- The Intelligent Driver Model, the amber rule, side-street traffic, tap to brake, hold to stop.
- The Bar: Wave (W), Offset, Traffic in Settings, Quality.
- Sound: Traffic wave's roar and drone, tyre scrubs on hard brakes, the swell on Wave. Muted by default.
- The frame loop: full rate for 3 s after input, then 30 fps, then a stop 60 s after the last input.

### Files (builder's call)

- New code in `greenwave/next/`: `sim.js`, `scene.js`, `main.js`, and more modules if a file passes about 400 lines. `greenwave/next.html` loads it.
- A headless sim check in `tests/greenwave-sim.test.mjs`. Pass rule (my call): at the sweet spot, each direction has fewer stopped cars than at any offset 4 s or more away, and the two directions differ by less than 30% or one car.
- Shared files are read only (my call). Tilt-shift, shadow and lamp logic live in `greenwave/next/`. A shared change becomes its own bean and waits for Tom's yes.
- At the swap, `next/` replaces the old files and `next.html` becomes `index.html`. No legacy build stays (Tom, 2026-11-30).

### Steps, each judged by Tom at `/greenwave/next.html`

1. Two-way sim with the sweet spot, drawn over the MVP look so only the traffic changes. Headless check passes.
2. Road section: carriageways, median, footways, parking strips, crossings, paint.
3. Dusk light: sky, sun, shadows, haze, street lamps.
4. Façades.
5. Plane trees on the median.
6. Cars: the rounded bodies, palette, lamps.
7. Signals: poles and heads.
8. Tilt-shift and the camera.
9. Phone sizes, reduced motion, hidden tab, idle stop, sound, console. Then the swap on Tom's word, and the toy doc.

### Left to the builder

Exact sizes, colours and counts; the façade texture method; the tree crown method; the start-up allowance in the sweet spot; file splits.
