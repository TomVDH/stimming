# Rose window (`rosewindow`)

Main-shelf toy, number 89, alpha (Tom, 2026-11-30), idea 226. Bean `stimming-tzxy`. Plan: `docs/plans/rosewindow.md`.

A Gothic transept in pale limestone: two arcades of round piers run toward the end wall, and a great rose of stained glass glows high in it, deep blue with ruby medallions.
Sunlight through the rose throws coloured shafts through the dust and lays a soft image of the window on the stone.
Scrub the sun across the day: the shafts swing, the patches crawl over the floor, over the pier bases and up the arcade, stretch long and warm toward evening and fade. The window glows and dims as the sky behind it changes.

## Play

| Input | Does |
|---|---|
| Drag across the room | Moves the sun: the full width is ten hours; right is later |
| Tap a sconce | Lights its three candles; a second tap puts them out |
| Tap elsewhere | Stirs the dust round the tap: a puff in the shafts, motes swirl and settle |
| Wheel, arrow keys | A fifth of an hour a notch; arrows a quarter hour |
| Sun slider | The hour, 5:54 to 19:36 |
| Day (Space) | The sun runs on to dusk at 0.45 hours a second; again stops it. Past dusk it starts at dawn |
| Now (N) | Back to the real local time |
| View (V, the camera icon) | The next view: Gallery, Nave floor, Side aisle. Settings has the same three as a row |
| Candles (C, the candle icon) | Lights all the candles, from the rose to the back. When any burn, it puts all out |

- Untouched, the toy rests on the real local time while the sun is up (6:36 to 18:12). At night it opens at 15:30.
- From midnight to 1:00 it opens in moonlight (see Easter eggs).
- The view stays for the next visit. The gallery is the first view.
- The candles are out at each visit.
- A touch keeps the hour where you leave it. Now returns to the clock.

## Themes

Tom's ask, bean `stimming-77su`. The Theme row in Settings has two: Cathedral (the first) and Parisian café.

- A new theme dips to dark and loads the page again, so the intro plays. The pick stays for the next visit (`stimming.rosewindow.theme`).
- `?theme=cafe` or `?theme=cathedral` opens a theme without changing the stored pick.
- Only the open theme's room file loads and only its shaders compile.
- The Parisian café:
  - The street front is five bays of mahogany: clear panes below, poppies and irises in coloured glass above.
  - The street shows through the clear panes: shops, plane trees, a lamp post. Its lights come on at dusk.
  - Mirrors hang on both side walls. They show the room, its light and each other.
  - Furniture: six marble tables with bentwood chairs, and a zinc bar with a brass rail along the right wall. They take the light and cast shadows.
  - Marble, zinc, brass and varnish show a soft picture of the front; the zinc also shows it by way of the mirrors (`polish()`).
  - Twelve opal globe lamps on brass: six hang from the ceiling, six stand on arms between the mirrors. All are out at each visit.
  - Tap a globe to light it; tap again to put it out. Lamps (L, the bulb icon) lights them all from the front to the back, or puts them out.
  - Their light is warm and steady. The exposure closes a little for each lit lamp (`light.adapt`), so the full room does not wash out.
  - A room names its own lamps: `lamps`, `glow`, `tap` and `words` in its file. The light, shadow and bounce code is the candles'.
  - Three views: Room, Behind the bar, At a table. Each theme keeps its own last view (`view`, `view-cafe`).
  - Lit lamps show as soft glints on the zinc and the brass.
  - The easter eggs stay with the cathedral.

## Easter eggs

- The midnight moon (Tom's pick, bean `stimming-rqe8`): in the hour from midnight, a full moon shines through the rose.
  - It lays a pale blue patch on the floor. The window loses most of its colour, as at night to the eye.
  - The moon stands where the sun stands twelve hours later, so the patch creeps with the real minutes.
  - It shows only while no hand has moved the sun. A touch of the sun brings the day back in about a second. Now brings the moon back.
  - An open toy changes to it at midnight and leaves it at 1:00. The candles still light.
  - `?hour=0.3` sets the toy's clock, to see it at any time.
  - No sound comes with it, and the help does not name it.
- The candle order (Tom's pick, bean `stimming-f9oy`): tap the sconces one by one from the back to the rose, and the window glows by itself for about eight seconds.
  - Start with no candle lit. Light both sconces of the back row in view, then the next row, up to the rose. Either side goes first.
  - The gallery on a wide screen has three rows in reach. A narrow stage has two. A phone held upright has one, so the egg does not work there.
  - A wrong candle, or one put out, breaks the order. Put all out to start again. The Candles action never sets it off.
  - The light spreads from the heart of the glass to its rim in about two seconds, and its colours fall on the stone.
  - Reduced motion: the whole window fades in, with no spread.
  - No sound comes with it, and the help does not name it.

## How it is built

| File | What |
|---|---|
| `index.html` | The page shell |
| `main.js` | The hour, the light at each hour, the view change, pointer and keys, Bar v3 spec, frame loop |
| `candles.js` | The 12 sconces: which ones burn, their fade, their flicker and the candle order |
| `views.js` | The cathedral's three views, and the camera that each view gives at a stage's shape |
| `rooms/cathedral.js`, `rooms/cafe.js` | One theme each: its distance field, glass, surface colours, views, lamps and light levels |
| `rooms/cathedral-wgsl.js`, `rooms/cafe-wgsl.js` | Each room's distance field and surface colours again, in WGSL, for the rays. `tests/rosewindow-rays.test.mjs` compares their numbers with the room files |
| `rays.js` | The ray-traced bounced light on WebGPU. It gives `render.js` one light picture |
| `render.js` | Raw WebGL2: the glass bake, the G-buffer, the light map, the bounced light, the candle light, haze, shade, motes, flames, bloom, grade |
| `shaders.js` | The ten programs that every theme shares, built round one room's GLSL. Its head lists the parts a room gives |
| `sound.js` | Web Audio: the room, the rim tone, pings, the bell, the dust |

- 3D, raw WebGL2. Three views (Tom's ask, bean `stimming-qnvc`):
  - Gallery: the west gallery, 9 m up, a little left of the axis, 36 m from the rose.
  - Nave floor: eye height, 25 m from the rose.
  - Side aisle: eye height by a pier in the left aisle, 12 m from the end wall. The pier cuts the edge of the rose.
- A tall stage gets its own eye and aim in each view.
- A view change is a cut: the picture dips to dark for a quarter second. Reduced motion cuts at once.
- Dev (`?dev`) has the camera rows Side, Height, Depth, Pitch, Yaw and Width. They are offsets from the view; a new view sets them to zero.
  - It also has a Model row (Ray traced, Probes), the Ray-traced GI rows and the Probe GI rows. The toy's numbers are in `shared/fx-presets.js`.
- Pews (Tom's ask, bean `stimming-z5wo`): two blocks of oak benches, 11 rows each, with an aisle between them.
  - They are part of the distance field in `rooms/cathedral.js` (`sdPews`), so they take the scene's light and cast its shadows.
  - The first row stands 13 m from the rose wall. The floor before it stays open, so the noon patch shows whole from the gallery.
  - The side aisle looks from beside the first row to the rose, so no bench is in that view.
- Sconces (Tom's ask, bean `stimming-s2lh`): iron, with three candles each, on the nave side of every pier except the pair in the end wall.
  - They are part of the distance field in `rooms/cathedral.js` (`sdSconces`). The crossbar is 2.65 m up.
  - The ambient shadow reads `mapRoom`, without the sconces: their bounds would darken a box on the pier.
- Candle light (Tom's ask, bean `stimming-ukyb`): a sconce is one warm light at the middle of its three flames.
  - Each sconce's light and shadow on the view bakes once, when it first burns, into one channel of three maps. A new view or size bakes it again.
  - Each frame only scales the channels by the flicker. The light ends at 24 m.
  - The sconces cast no shadow in this light, because their own iron would hide the flames.
  - The haze glows round each sconce: the exact sum along the ray, with no steps.
  - The flames are small upright cards that test their depth against the G-buffer. No sound comes with them.
- Bounced light has two models. One runs at a time:
  - Both rooms use the rays below.
  - They use the probes on a touch screen, with no WebGPU, after a lost device, and when slow frames lower the detail.
  - `?gi=probes` or `?gi=rays` picks the model for a visit.
- Ray-traced bounced light (Tom's ask, bean `stimming-6jwl`): `shared/raygi.ts` on WebGPU. All other passes stay on WebGL2.
  - It replaces only the bounce term. The sun patches, the candles' direct light and the contact shade stay the same.
  - Each frame adds one ray with two bounces for each pixel, up to 256 samples. Then it stops.
  - The light picture is 0.35 of the size in the cathedral and 0.25 in the café (`rays` in the room file). The café's field costs more.
  - A ray that meets a café mirror goes on into its image, through three mirrors at most. Each keeps 0.82 of the light.
  - Sun and lamp light that a mirror throws straight on a surface is not in it. The probes leave it out too.
  - `rays.js` makes its own sun map, half the size, from the toy's glass bake.
  - A ray picks one lamp of the twelve by its share of the light.
  - A moving sun or a fading candle keeps 16 old samples, so the light trails by about a quarter second and shows no grain.
  - `shared/raygi-gl.ts` brings the light picture to WebGL2 on an 8-bit canvas, 16 bits a channel in two halves.
  - GPU time on a Mac at 1668 x 1660, in both rooms: about 5.5 ms a frame while the sun moves, 7 to 8.5 ms with all lamps lit. A still room costs nothing. No phone is measured.
- Probe GI (Tom's ask, beans `stimming-w1lx` and `stimming-9hqe`): `shared/probegi.ts`, a grid of 11 x 9 x 17 probes in the nave, the aisles and the vault.
  - The coloured patches light the stone and the pews near them. The candles warm the aisles and the vault.
  - The probes see the stone and the pews (`mapRoom`), not the sconces. The sconces take the light.
  - The view reads the probes once, at half size, and joins them at the stone's edges by depth and normal.
  - Intensity is 2: twice the true bounce, so the patches read on the dark stone. The candles' share is halved, so theirs is true.
  - It follows the candles' levels, not their flicker.
  - It runs when the sun moves or a candle fades: about 2 ms of GPU time on a Mac at 1883 x 1168. A still sun costs nothing.
- A mirror is a plane at `x = +-MX`. The march goes on from the eye's image, and `fold()` puts each mirrored point back in the room, so every pass lights it once.
- The camera holds still in each view. The stone is ray-marched once per view and size into a G-buffer: normal and depth, albedo and occlusion. Each frame only lights it.
- The glass bakes once into a 1024 map with mips: a quatrefoil centre, 12 inner lancets, 24 outer lancets, roundels, iron bars, a Voronoi net of leads with painted matting and figure strokes.
- The light map (512, mips) runs when the sun moves. Each texel is a point on the glass: the glass colour, times the outer reveal's clip and the 25 cm tracery's slanted shadow, and the depth along the sun's ray to the first stone.
- Any point in the nave finds its light by one projection onto the glass: the colour at a mip that grows with the distance (the sun's disc and the glass's waves blur the patch), and a depth test for the piers' shadows.
- Haze: 36 steps at half size through two drifting octaves of dust, forward scatter toward the eye. The rose also glows in the air round itself.
- Motes: 6000 points in the air before the rose. A mote shows only in a shaft; each glints as its face turns to the sun.
- The sun from `shared/daytime.js`, its swing narrowed to 55 percent: a south rose under a winter-like arc keeps its light in the nave.
- Each loop count adds a uniform zero, for D3D11 link times.

## Frame loop

- Lively while the sun moves, the window glows after the candle order, the Day run plays, a sconce fades in or out, a tap's swirl is under 3.5 s old, or the rays still add light.
- Drifting at 30 fps: the dust and the motes drift, and the flames flicker. The slow-frame watch skips these frames.
- 60 s after the last input the drift eases to a stop over 2 s; the loop sleeps. Lit candles settle to a steady flame and stay lit.
- An untouched toy looks at the clock once a minute. It draws one frame then, for the sun or the moon. When the sun has moved enough to see, the rays add light for about two seconds more.
- Hidden tab: the loop and the drift clock stop.
- Reduced motion: the moon comes and goes at once. No drift, and steady flames that light and go out at once. The Day run steps a quarter hour each 0.6 s. Gestures still move the sun.

## Sound

Muted by default. Each theme has its own synthetic echo under every voice (`sound` in its room file): 5.5 s of stone in the cathedral, under 1 s of plaster and tiles in the café.

- The room: a low air tone and a faint high hush, louder by day.
- The scrub: a glass rim tone, two near sines that beat and a high partial. It swells with the sun's speed. Its pitch walks D, F sharp, A, D by the half hour, and it pans toward the side where the light lands.
- Each half hour crossed: a glass ping. Each whole hour: a far bell, late, as from the tower. The café has no bell: a ping instead.
- A tap: a dry whisper of air and three to six fine glints.
