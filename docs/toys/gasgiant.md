# Gas giant dive (`gasgiant/`)

| | |
|---|---|
| Dutch | Duik in een gasreus /dœyk ɪn ən ˈɣɑsˌrøːs/ (draft) |
| Motto | There's a lot more down there. |
| Shelf | Main, number 93, alpha, toy version 1.5, rare on the Clock (Tom, 2026-11-30) |
| Stage | Alpha (Tom, 2026-11-30) |
| Series | None |
| Accent | `oklch(0.74 0.12 185)` |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |
| Size | Supra S: up to 15 MB for the toy's own files |

## Idea

Idea 367, group C: approach a ringed planet from space, then fall from 260 km above the cloud tops to crush depth, 640 km down at about 1,000 bar. Bean `stimming-vxno`. Plan: [gasgiant.md](../plans/gasgiant.md).

## Rules

- One press starts the descent at 0.85×. Hold to accelerate to 1.35×. Release to return to 0.85×. Depth retraces the path.
- After the approach, automatic descent takes about 4 min 19 s to crush depth. Holding takes about 2 min 44 s. Flight diagrams and layer timings below use the original 1× clock before the longer entry for comparison.
- Units are km and seconds; altitude counts from the 1 bar level. Thunder runs at 1.2 km/s, the speed of sound in hydrogen.
- No more than three flash starts a second, always. Lightning starts in the water, indigo and last decks and the ultra-cyclone; none under the last deck.
- The loop runs at full rate while the hand dives, the capsule moves or a flash runs. The bands flow and the storm turns at 30 fps until the toy sleeps. Deliberately paced frames do not lower detail. The WebGPU wet pane projects directly into its 960 × 500 sharp texture. Both backends skip the defocus pass on clear glass.

## Direction

- The briefing (Tom, 2026-12-22: of five shots he kept two, "the storm and the sun crest one", and asked "where is sun solar sun flare"; before that "deep, tight long cuts of the planet -- cropped, crescent, scrim -- no more scientific filters -- max 17-20s", "the black in between doesn't really work", "full screen", "cuts are slow, heavy, intentful"): five full-frame shots through a long lens over the Orbit view, 35.5 s in all, without marks or black between them (Tom, 2026-12-22: "swap the two cuts we got -- we still need a far shot"; "the cuts can be longer, and more deliberate please"). The planet stands far off and small for 11 s, with two lines one after the other (Tom, 2026-12-23: "we also want the first cut to last logner -- and perhaps show two strings"). Two telescope pictures come nearer, 4.5 s in grey ultraviolet and 5 s in false-colour ultraviolet, blue on black (Tom: "telescopic images (filtered, a bit vaague etc)"; "these grainy, compressed, zoomed in, blrury images is the EXACT vibe we are looking for"). The shared Probe camera (`shared/probecam`) makes both from the live globe: soft lens, few lines, grain, compression. Its frame rate stands above Film's, so the picture moves on every Film frame (Tom, 2026-12-23: "cuts seem not to play at 30 fps on my end"; the camera's own 12 a second held frames). The sun takes the planet's place and the rim covers it, 8 s in all; a thin arc of lit air stays (Tom: "make it FAR more professional"). `src/brief-tsl.ts` draws that shot on black space: the disc reddens as it sinks, and the rim's light runs from amber at the cloud tops to blue and violet above, brightest beside the sun. The great storm's eye takes the sun's place for 7 s while the camera moves in; it turns slowly and slows further to the end (Tom, 2026-12-23: "swirl much slower at the end of the intro cut"). The other shots carry one line each (Tom, 2026-12-23: "lets also get the writings in there -- just as some flavour"), drawn in the picture on WebGPU in the light of its shot. It enters with the Signal Stim flash (Tom, 2026-12-23: "a signal stim flash like thing but itnegrated into the shading"): a line of light shuts to a box, the box holds with the letters cut out, then opens from its middle, and the letters cool. The box covers the picture and throws no light on it (Tom: "the flash lights up the geometry somehow? not supposd to happen"). The way out is three held steps: the box, half of it, a sliver (Tom: "the exit flash is too smooth and it glitches out"); the dip takes the last one. `said()` in `src/brief.ts` holds the beats, in frames at 30 a second. Reduced motion shows the text without the flash. The telescope and Film act on it too. `WORDS` in `src/words.ts` holds the text, type and place. Every shot plays in Film, with the Look on Lively too (Tom, 2026-12-23: "intros always in film mode throughout the project"); the live view then takes the Look setting. Film drops its last frame at each cut. Star Chart's dip then takes the picture to black in the last 0.4 s and brings the live view up in 1.1 s (Tom, 2026-12-22: "nice star chart style fade to black and fade to picture"); a press in the dip lifts the light from where it stands. The shared Flare (`lens`) lights the sun: a soft glare, a thin line and faint spikes; its ghosts are off. It fades with the share of the disc that shows. Reduced motion takes away the creep and the turn. WebGL2 shows the same shots without the lines, the telescope look, the grade, the light pool, the haze or the flare. The first shot stands still under the title and starts when the title clears, so the live view never shows first. The briefing goes on the first Sink or Depth move, and starts again on Reset.
- The approach starts on the night side with the full rings in frame. The spark marks a stationary probe 260 km above the storm, just inside the sunlit edge. The camera closes on the crest over 2.1 s, then banks towards the black and white hull. The raymarched clouds appear before the camera reaches the probe. A short cut through black opens inside at the same altitude. The cut runs at a fixed speed, then the descent continues.
- A single band of haze softens both sides of the sunlit edge. Its gold fades into teal as the camera approaches. From 9,600 to 420 km above the planet, the cloud march and bloom replace the atlas over about 1.46 s. The eye resolves before the distant bands. Both views use the same rolls, sunward slopes, cloud palette and forward scattering near the storm. The first frame under the title warms those passes.
- The shell has a satin ceramic skin, a carbon shield, a recessed radiator and metal edges. GGX shading uses sunlight through the rings, reflected clouds and ice. The shared Flare lights the unresolved probe. Dev > Flare sets size, veil, streak and ghosts.
- After boarding, three companions streak down from above in succession. Each arrives with a pale wake and heats at its own altitude. A faint glint shimmers at cloud edges. The first two fail at +98 and −43 km, about 24 and 31 km away. The blue probe rounds the near funnel and recedes into the distance. It crosses the far end of the Nave, follows the aisle through Indigo's opening and arcs out over the cyclone.
- Two pieces tear off at −345 and −348 km. The wake burns and the survivor breaks up 43 km ahead at −351 km. Each rupture briefly lights the lens with Fireworks' warm anamorphic line and ghosts. Fragments carry on along the flight tangent as the capsule passes the site. Sound travels at 1.2 km/s. Reduced motion skips the ruptures and glint shimmer.
- The wake march follows 26 to 200 km of flight. Deck wind and the three cyclone fronts shear older parcels. The march uses the local light table, sunlight, lightning, blast light and shared Smoke scattering. Both renderers soften each section through the gas at its own distance.
- The inner wall forms one continuous surface around the port, with no grid, tile joints or exposed bolts.
- The faceted port sits left of centre on wide screens. A curved seat surrounds the compression band, ceramic liner and two panes. A recessed horizontal slit, 60 cm by 36 mm, sits opposite the window behind the observer. Each pane reflects it from the eye's position. Two fixed 12 × 8 views sample sky, cloud and lightning through the port and aft slit separately. Some mid-range strokes start behind the pod. Their light spills across the rim and appears in both pane reflections. Turning the head changes reflections without moving either probe. A 10 cm patch model of the six walls bakes four diffuse bounces at load for both halves of the port and the slit.
- [Port G, Low delta](../plans/gasgiant-port.html), measures 820 × 426 mm at the glass. A 54 × 107 mm instrument in the right liner shows pressure in bar, ambient gas temperature in kelvin and depth in km. Negative depths are above the 1-bar level. The model cools to 110 K near 0.1 bar and rises from 165 K at one bar along the deep adiabat. The readings turn amber above 100 bar and 650 K, then show ERR during the range change. WARN replaces the unit at 145 bar, 745 K and 390 km down. The numbers stay visible. Each warning adds a tone, from one beep to three. Heat shimmer spreads inward from the seal with depth.
- MASTER ALARM starts at −409 km on the approach to the throat. The red panel and liner pulse with the aircraft warning for 4.45 s. The horn cuts out with a crackle. The readings hold for 2 s, then scramble for 0.85 s as two blue arcs jump from the upper pin to opposite contacts. At 7.3 s the display fails. A brief white flash lights the recess. Hot metal spins into the cabin and reflects in the inner pane. Three late sparks fall as the contact cools. A puff of smoke lifts away from the blackened meter, followed by a thin thread. The cabin march uses 12 samples and shared Smoke lighting. Dev > Smoke sets the lighting. Reduced motion holds the red light steady, skips false readings and keeps only the fading ember.
- Entry: from 215 to 87 km, plasma streams up from the heat shield. The capsule slows by up to 23%. The view crosses 1.2 m of hot gas. Gold and white sheets hold their bearing as their tips surge up and retreat. Reference: [NASA’s Artemis I reentry footage](https://images.nasa.gov/details/art001m1203451716), 5:33. Hot fragments streak straight up. The shared `PRECIPFIELD` part draws each streak with `pfCover`. The heat bends the view vertically, lights the cabin and clears the seal. The burn peaks from 175 to 131 km. Fine soot rises only from the lower sill. It resolves at scene resolution and washes off in streaks in the ammonia deck. Reduced motion holds the flow and sparks still.
- A fictional giant in green, teal and purple (Tom, 2026-11-23): mint zones, jade and teal belts, a purple storm with a magenta heart and teal filaments.
- Bright rings arch over the northern sky, seen from their unlit side. Warm sunlight passes through narrow bands of ice. The planet lights their underside blue. With the sun 61.4 degrees east of north and 10 degrees up, the outer A ring shades the far side of the storm. Three samples across the sun soften its shadow.
- A low sun at the side, 10 degrees up (Tom, 2026-11-23): the heads on the deck throw long shadows.
- From space, a 4,096 by 2,048 atlas wraps the globe. The atlas and the local map share the jet latitudes around the descent. The globe reads the march's storm map at cloud height. The raymarched storm uses a 3D cloud bake in the storm's own frame, after Star Chart's disc clouds. At load, 384 angles × 160 radial samples × 24 heights hold the banks and billows (RGBA8, 5.625 MiB). The volume wraps in angle and radial travel. Its lookup slides inward along a log spiral, faster around the eye. The march samples height relative to the sloping deck.
- The top deck (Tom, 2026-11-24): whole cover with no holes or breaks, in east-west bands with a few large swirls like Tornado alley's (Tom: "a couple of swirls that otherwise integrate into cloud bands"). One 16,000 km square map, baked at load, holds five whirls 300 to 840 km across. The map packs detail around the approach and fades at its edges without repeating. The bands vary in width and bend around each whirl. One stands ahead of the start view. A step toward the sun lights each roll's sunward side. On the deck the sun leads; shade keeps little fill and takes a bruised violet in the folds, as under Tornado alley's storm base.
- Grandeur over the tops (Tom, 2026-11-24): far bands fade into the limb's teal over 1,100 km, brightest toward the sun; the haze over the deck glows with a 40 km scale height, so a band of atmosphere stands over the curve and fades into space.
- Twisters take Tornado alley's funnel light (Tom, 2026-11-24): a lit flank that falls off into the body, cool slate shade that darkens with depth, a darker top under the ceiling.
- The upper void's twisters are alien, tall and imposing (Tom, 2026-11-24), in three varieties: banded, wide, smooth. Fourteen stand ahead of the eye: two up front, seven in the middle distance (110 to 255 km), five far off (320 to 850 km, seeded). The 60.5 km columns run from +1 km to 1.5 km inside the brown deck. They keep their original girth. One is a medium wedge; the rest are thin, and about half taper to a tip at the base wherever they stand (Tom, 2026-11-24). The ceiling sags into a wall cloud round each top, and the top fades out in it, raggedly, so the ceiling shows through (Tom, 2026-11-24: soft edges). Over cloud a foot melts into the deck in a dust heap; over a hole in the deck the funnel tapers to a tip in the air (Tom, 2026-11-24). The other voids keep their noise twisters.
- The default marches the two close funnels from the first frame. The 60 km split uses each column's original distance, so sway cannot switch a volume to a card. The same billows cast shadows along two paths: toward the opening through the rim and upward across the spiral folds. Distant cards bake neutral backlight and overhead light. Each card projects the opening's direction across its bent axis to light the correct edge. Funnel rim adjusts the rim on the volumes and cards. A narrow port turns toward the nearest funnel. The wall cloud and dust keep the same width throughout the bake.
- Beyond 60 km the relief march stands in until the cards are ready. Each card is a vertical plane through the twister, square to the view. It turns slowly, bends in an S from a fixed foot, sways and churns at the edges. Two scrolled copies cross-fade to make the wall climb. The broad wedge at 140 km turns once in 52 seconds. Its folds rise between frames while the ends stay anchored. The cards and near volumes share the wider girth, jade cores, mint rims and green reflected light at the foot. The body is opaque. Thin edges transmit backlight and catch flashes. The top fades into the sagging wall cloud.
- Ceiling funnels (Dev) pull the ceiling's own cloud down to the floor. Deck noise breaks up the wall as it turns. The far cube holds the density and the rolling bake turns it. Light taps shift per pixel to prevent banding. Funnel rim scales the backlight and side light. Funnels near and cards far uses ceiling funnels throughout the bake, then keeps only the close funnels in the density and rebuilds the cube.
- The upper void spans 60 km from the +2 km ceiling to the −58 km floor. A break in the ammonia 77 km east and 117 km north of the probe casts light down and left from behind the right-hand funnel. Seven overlapping shafts light the gas and banks through the same drifting gaps. The gas filters the pearl light toward green with depth. Weaker shafts fall through distant breaks. The haze is pale white near the eye; the void's green bleeds in with distance, and far shafts take it too. The brown deck under it stays mostly closed, with few breaks. Its towers fray at the rim and fade at each end, so no hard edge shows; near the window's end, 1,600 km out, cloud and haze melt into the end fog, so the far floor draws no line (Tom, 2026-11-24: soft edges).
- Three wind layers carry thin cloud across the upper void. The middle layer slopes across the other two. The gas march samples the wisps at their own depth. Where a distant funnel covers the baked view, two samples put the crossing strand back in front of it. Thinner haze lets the far columns show through. Fine rain streaks fade into the broad curtain with distance, and small breaks in the ceiling fade into their average light before the march undersamples them.
- The far view bakes past 25 km when the capsule stops (Tom, 2026-11-24). Each cube face is 896 square. Two jittered passes per strip at one draw per frame take 96 frames. In the first cavity, 56-row strips instead of 112 spread the same work over 192 frames. Colour and half-cover depth take 46 MiB per cube pair. A second pair rolls in over 1.5 s so the clouds keep drifting. A move of 0.1 km starts a fresh bake. The twisters stay live over the far view, with depth to hide them behind cloud but not behind a thin wisp. Dev: Render, Bake past, km (0 is off).
- The cloud march skips rays behind the cabin wall, with a margin for glass and bloom. In the first cavity it checks the widest possible tower rim, ceiling sag and rain curtains before fetching fine cloud noise. Empty gas still scatters light. It takes longer steps in clear gas between the upper banks. The default target is at most half size and 360,000 pixels. During descent and the initial cube build the limit is 70% of that width and height. The pane and history stay full size. Eight Halton shifts recover detail; each frame takes 15% new march over the last, more on a turn, fast fall or flash.
- In orbit the capsule skims the tops to their horizon. Billows at three scales break up the feeder bands. The finest detail fades over distance. Thunderheads have overlapping round crowns on a broad base. Between 42 and 24 km the limb haze gives way to the gas between clouds. Wind bends the ice streaks around the crowns.
- A downdraft parts the ammonia banks below a short whiteout. At load a 144 × 144 × 112 RGBA8 volume (8.86 MiB on the GPU) stores their density, two light transmissions and rim relief. The march moves the fine billows and their shadows together. The pane takes less mist and rime here. The banks blend into the upper void ceiling from 0 to −4 km.
- Below the rolling −58 km floor, the same baked volume fills the 22 km passage through the brown deck and mushball fall. Wind shears the banks around a downdraft. Irregular holes open onto the violet water deck at −80 km. The two volumes overlap along a ragged boundary. Each bank contributes light in proportion to its density. The pane stays clear through both decks.
- The violet front spans 32 km. Its folds follow the lower current. Halfway down, the downdraft narrows and cloud fills the openings. Exposed crowns catch light from 6 km above. The bake supplies long shadows and scattered light. Short taps shade the folds and the moving edges of the passage.
- Three violet shelves span the next 28 km. The middle sheet dips under the probe. Its edges drift against the other two. Staggered gaps reveal the darker veil below. At load, a 160 × 160 × 96 RGBA8 volume (9.375 MiB on the GPU) stores density, rim relief and two light transmissions. A break to the right lights the crests. The march carries the same folds into the distant haze.
- Near the eye the white deck shows relief at Juno's scale: popcorn heads and folded ridges along the bands, with shaded valleys (Tom, 2026-11-23).
- Three decks with a void under each of the upper two (Tom, 2026-11-23). Hourglass towers join each floor to its ceiling, far off in the haze.
- Veil, Nave and Indigo share a volume march. Two crosswinds draw out the last violet shelf. Openings in the folds admit shafts into the Nave. A downdraft runs between lanes of rising plumes. The gas expands, bends in the shear and sheds curls. Stronger plumes spread beneath the ceiling. The roots overlap the Indigo banks, where a turning downdraft opens above the ultra-cyclone. The view tips down to follow the opening except under reduced motion.
- Indigo's hanging folds part 670 km from the cyclone axis. The capsule glides low towards the 560 km rim. The eye sweeps sideways across the port as the current takes hold.
- The capsule closes 124 km in about 15 s. It slips sideways and banks into one long turn. Three sloping fog banks cross the track at −282, −307 and −334 km. The first lifts the nose, the others pull it down. The same fronts drive cabin rattle. The glass stays clear. Reduced motion keeps the mean course and speed without banking.
- At −306 km the current starts the long turn. The capsule crosses the rim near −346 km, about 28 s after leaving Indigo. It rides the wall for 22 s, then drops through the 140 km throat 40 km off axis. The last deck rises in ragged crowns between the spiral folds. Both crossings use the same cloud volume for the view and shadows.
- Indigo's underside uses the Nave's broad rolls at eight times the horizontal scale near the entry and 24 times in the distance. The roof flares out from the entry by up to 570 km, leaving about 670 km above the far floor before the folds. The lift affects the view, not the flight depth. A narrow opening casts indigo light across the far wall. The cooler ceiling and violet floor slide past together. The deck runs level into the lip, then sinks into the pit. The glow comes from Last at −489 km, 19 km below the throat. It lights the crowns from beneath and scatters up through the opening.
- The chamber extends the march to 4,800 km. Nine animated upper-void cards stand about 1,000 to 3,900 km from the entry. Uneven banks of indigo haze separate them. Their crowns follow the roof light and their feet sink into the deck. Distant strokes fire behind the columns, above the floor. They decay more slowly than the rim and pit flashes.
- In the cyclone, two broad streams replace the upward fog at the window. The cloud march samples shared Rushing fog along the spiral. The banks drift inward at 1.5 km/s at the default Fog speed, independent of the capsule. Reduced motion holds their drift still.
- A thunderhead rises about 60 km from the outer deck, left of the approach. Its crown stretches across the near lip and splits into two falling sheets. They wind down the inner wall and thin into strands above the throat. The [chamber section](../plans/gasgiant-cyclone.svg) links to the views along the path.
- The feeder bends along a steep inner bank. Light falls away below the rim. The nearest ridges pick up diffuse light during the wall ride. Two vortices, about 45 and 20 km across, turn in the feeder band. The first scheduled flash between −300 and −318 km lights the band beyond earshot. As the capsule turns, the smaller eye stretches over the lip and dissolves.
- The dark spiral turns once in about 15 minutes. Most flashes spread through the opposite bank or behind a distant funnel. The foreground stays dark. About a third flicker again after 0.24 to 0.48 s. Reduced motion keeps one pulse. Only the nearer flanks carry thunder, from 33 to 44 km away. At 1.2 km/s the roll arrives about 28 to 37 s later.
- The march samples the same moving density for the view and the four shadow taps, omitting fine edge detail for shadows. Where the distant cube runs at rest, all 96 strips share one cloud timestamp. The near march and lightning stay live while the next cube builds and crossfades.
- Below the ammonia, a ray that runs out of steps sees the gas at depth instead of the sky. The cyclone resolves this in the march. Elsewhere the composite applies it after the near march and distant cube join. The view range and pane mist blend across 14 km at the water floor, shelves and Veil. The deep march starts at −218 km and reaches the full chamber range at the Nave floor. Indigo's turning lip reveals the cyclone as the capsule clears it.
- The [descent diagram](../plans/gasgiant-deep-dive.svg) tracks the dive from the cabin to crush depth. The [cloud and march index](gasgiant-clouds.md) links each layer to a sample view, its shapes, lighting and source functions. Fourteen live layers, top down:

| km | Layer | Kind |
|---|---|---|
| 40 to 22 | Haze lid | Thin teal sheets over the tops |
| 22 to 0 | Ammonia | White deck, popcorn heads and ridges |
| 0 to -58 | Upper void | Storm ceiling, shafts from one bright opening, towers, fourteen twisters |
| -58 to -68 | Brown | Cloud banks around a downdraft |
| -68 to -80 | Mushball fall | Open pockets between banks, streaks of slush hail farther out |
| -80 to -112 | Water | Violet banks close into dense cloud, lightning |
| -112 to -140 | Shelves | Three violet sheets with staggered openings |
| -140 to -158 | Veil | Torn violet folds with moving openings |
| -158 to -230 | Nave | A 72 km cavity with rising plumes and light shafts |
| -230 to -262 | Indigo | Turning downdraft, lightning and a gap above the pit |
| -262 to -470 | Ultra-cyclone | Low approach through crosswinds, sideways capture, spiral walls and a narrowing throat |
| -470 to -500 | Last | Dark magenta deck, tall heads, rare lightning |
| -500 to -540 | Abyss | Starlight dies. A red glow gathers below the capsule near −520 km. |
| -540 to -640 | Furnace | Gold plumes rise from crimson convection cells. Translucent folds cross them near −600 km. |

- The voids are expansive stretches, as in Tornado alley (Tom, 2026-11-23): in a void the eye sees to the horizon, 1,600 km, where floor and ceiling meet. Towers gather in clusters and lines with open plains between; some join floor and ceiling, some rise as plumes, some hang. Rain curtains hang from the ceilings; a rare twister drops at a curtain's edge (Tom, 2026-11-23).
- Light gets into the clouds (Tom, 2026-11-23): under the deck tops it comes down through the ceiling, slanted to the sun's side; thin parts glow, cores go dark.
- Each void's ceiling is a storm base after Tornado alley's (Tom, 2026-11-23): folded lumps on a warped field, broad rolls, scud; the lit floor lights the crests, the folds go black.
- God rays and scale (Tom, 2026-11-23): ragged breaks 20 to 40 km across cut through each void's ceiling and the deck above. Light falls through them in slanted shafts that glow in the gas, brightest toward the light, and lands in soft pools on the floors and towers; the rest lies in shade. From above, the top deck stays whole; a break in a lower deck opens onto the lit void below.
- Each layer tints the starlight. The eye opens up to 8 times as the light fails; flashes dim to match. The Furnace emits its own light. Light from the gaps between cooler folds reaches up through the gas and enters the cabin low in the port.
- The window has two layers. Outside it, shared Rushing fog uses the Window seat preset in the nearest 32 m. The curtains stream up as the probe falls, slow to a drift at rest and reverse on ascent. The clouds light the fog and each flash lights it from its own bearing. Dev > Rushing fog sets the layers and sampling. On the glass, the simulated pane combines crosswind with the capsule's vertical slipstream. Runs turn upward during descent and downward during ascent. Gravity takes over at rest. Reduced motion holds both layers still.
- The glass starts nearly clear. A trace of condensation hugs the cold gasket, clears on entry and returns in the white deck. Distant rain hangs in the upper void. Drops reach the pane only in Brown, Mushball fall and Water (−58 to −112 km). The cyclone has no rain curtains. As the pane warms the mist clears, the view ripples near the seal and the rim glows dull red.
- The first hairline runs up from the lower seal at 25 km down, in the upper void. It extends near 62 km in Brown. A split from the upper rail follows near 96 km in Water. Each of twelve loads advances one tip in two short bursts. Runs 1, 3, 5 and 7 arrest at 65%. The same tips creep the rest of the way at random depths between loads. Later runs fork from arrested tips. Reduced motion shows each advance at once. On ascent the pressure bow relaxes but fractures remain until orbit. Their edges reflect the warning light and short.
- The pressure band and liner have a brushed matte finish. The highlight spreads across the grain. The glass follows the gas with a 4 s time constant. The ceramic liner follows the glass over 8 s. Hot pockets bend the view above the lower seal. The softened laminate hangs from the upper rail in strands that bend light and reflections. The rail sags at the hottest joints. After a fast dive the liner keeps heating while the capsule hangs still. The frame starts flexing at 394 bar in Last. It bends further at 545 and 665 bar. The rail and right cheek buckle at 770 and 870 bar. The last joint slips at 917 bar.
- At −640 km (1,165 K, about 935 bar), long splinters part from the right cheek. The rails fold onto a jagged seam and the sides cave in. At the default speed the picture and sound cut to black within 236 ms. Film drops its previous frame during collapse. The planet returns after a silent hold. The full sequence takes 4.8 s. Reduced motion cuts to black without moving the frame or shards. These are story beats, not a structural failure prediction.
- Inside a storm deck, bursts start at least 1.5 s apart. Most are mid-distance, sometimes with two or three strokes. About 8% are close and 21% far. Reduced motion skips close strikes and return strokes. Distant flashes light a small bank of cloud. Only nearby strikes light the mist near the pane.

## Controls

Bar v3, from the `bar` spec in `initPage()`.

| Slot | Holds |
|---|---|
| Actions | Sink (Space, press or hold) |
| Slider | Depth: one evenly spaced notch inside each of the 14 layers, between Orbit and Crush. Ultra-cyclone lands at −274 km for the distant view. Abyss lands at −520 km and Furnace at −575 km. Drag, tap or use the arrow keys to choose a destination. The thumb holds the destination during the glide and follows the capsule during a free dive. On narrow screens Depth is in Settings. |
| Settings | Performance (Look and Detail), Reset (back to the full planet) |

| Input | Does |
|---|---|
| Press Sink or tap the stage | Starts automatic descent at 0.85× |
| Hold Sink or the stage | Accelerates to 1.35× |
| Release | Returns to 0.85× |
| Drag | Looks round: 25 degrees each way, 15 up and down; the head moves a little |
| Hover (mouse) | The head sways up to 2 cm with the pointer, as in Window seat; the aim follows a third of the way. Still under reduced motion |
| Scroll | Leans to the glass or back into the seat. Leaning in levels the view, widens the field and looks straight out through the sealed port |
| Pinch (two fingers) | Leans, as the scroll does; a pinch never dives |
| Space | Press to sink, hold to speed up |

## Loading and state

- The opening view frames the planet against space. Press Space or the stage to descend. Depth skips the approach. Reduced motion goes straight to orbit on press. `?planet` starts fresh, `?alt=260` starts in orbit. The seat moves closer in portrait. The map covers 16,000 km across. Its 1,024 samples per side fall about 1.4 km apart at the eye. The belts bend into three feeder arms that spiral down to a dark, closed cloud floor. The map clock runs at 7.5× in orbit and eases to 1.5× below the tops. The camera levels out during entry.
- At 42 km and above, the whole storm moves live. Below that, the first stop above −218 km allocates the far-view cubes when the bake is on. From −218 km down, the march stays live so the rotating bands and plumes move continuously. Automatic descent keeps the weather clock running.
- Detail has three steps, as in Star Chart (Tom, 2026-12-23: "does this toy offer three level settigns step -- all s tier vistas ought to have this"). Low draws at ratio 1 with clouds at about a third of the size: two rungs down the slow-frame ladder, and smaller again on the move. Standard caps the ratio at 1.5 and the clouds at 360,000 rays. High draws at the screen's own ratio with 720,000 rays and more steps. A pick clears the Pixels, Clouds and Steps pins in Dev > Render: clouds pinned at full size cost about 200 ms a frame on an M3 Pro.
- Look starts on Lively. Film uses the shared Film card on both renderers. It defaults to 30 fps, with frame blending and grain. WebGPU adds shutter blur on turns and lean. The capsule, alarms and sound keep their own clock. Dev exposes the Film and Lens settings.
- On a turn, the history pass looks up each ray in the previous view. New edges use only the current image. A fast descent or a flash shortens the history.
- Three.js 0.186.1 WebGPURenderer runs the dive by default. The cloud volumes, distant cube strips, cabin and final grade use Three render targets and node materials. The shared TSL pane refracts a 960 × 500 projection on the same device. Dry frames skip that pass. The four march zones (tops, top, mid, deep) compile in parallel before the first frame. Over 12 km only the top deck renders: its cover is whole, so rays stop at its base (Tom, 2026-11-24: "only the layer that's visible renders"). Every zone's rays stop at its floor.
- Every browser tries WebGPU first. `?gl`, `?legacy`, the original `?bench` and a failed WebGPU start take WebGL2. On GL only the start zone links before the first frame. The others link in the background. The capsule holds at a zone's edge until it links. `?gpu` requires WebGPU. Device loss saves the spot and retries once on GL. A reload tries WebGPU again.
- Both backends load `funnels.bin` below 70 km during descent, on choosing the upper void with Depth, or on arrival near the void. The gzip stream holds three varieties with 12 frames each at 512 by 344 pixels. RG8 holds light and alpha in 16.1 MiB with mips. Distance sets the mip level. To regenerate after changing the card bake, open `gasgiant/probe-flipbook.html?export` locally and save `funnels.bin` in `gasgiant/`. If the asset cannot load, the GPU bakes one layer per animation frame. Only the probe offers BC5 packing.
- A reload or a lost GPU context resumes at the same depth and look, within 30 minutes, in the same tab.

## Sound

With sound on, the whole planet carries Star Chart's stereo rumble at the Sun's root (233.08 Hz). It recedes during boarding and fades out by 40 km altitude. Sound lab > Full planet previews it.

The briefing's sound is the creepy echo alone (Tom, 2026-12-23: "this is excellent work -- lets do without synths and just the echo trac you came up w"). Five copies of `echo.mp3` share a 9 s reverb: an octave down, as recorded, a fifth up, one octave up and two octaves up. Each swells and crosses from side to side at its own pace, 11 to 23 s. The take rings on D at its recorded speed. Star Chart's tap hums and a synth line were tried and turned down.

The orbit rumble goes up four semitones to D while the ambience plays. The ambience follows the briefing's clock, so sound turned on late joins at the right place. It fades after the last shot, on Sink, on mute and in a hidden tab. Dev > Briefing > Creepy echo sets its level.

The listener sits inside the pod. Wind, echo and thunder pass through a low-pass filter and four short stereo reflections. Sound lab > Cabin sets Muffling and Surround.

Glass snaps, joint creaks, buckles, the alarm and the short keep their direct bearing. The cabin returns four reflections from 5.3 to 23.1 ms later. A 0.78 s stereo tail loses treble first. Vibration, hum and rattles feed the same return at a lower level. Surround sets the return level. Reset, mute, a hidden tab and the final blackout cut the tail.

Joint creaks and pier strains fade over the last 55% of each cut, up to 0.86 s. Two darker echoes feed the cabin reflections after 137 and 319 ms. A glass snap lowers the metal gradually. On ascent the last strain can finish across a layer boundary.

Web Audio on the shared kit, muted by default. Wind gusts and darkens with pressure. A low hum climbs with depth. The cabin rattle splits one 45 s recording into a bass-heavy muffled layer and a dry layer. Two independent reads add slow panel rumble under sustained load and bright fittings on jolts. A single load estimate drives vibration, shake and rattle. It uses speed and layer depth, with peaks at the boundaries and separate pulses for the shelves. It settles in clear gaps and falls to zero at rest. Fracture jolts lift the rattle and open the filter. Reduced motion keeps the sound without moving the view.

Each flash within 45 km schedules thunder on the audio clock at 1.2 km/s. Return strokes share the first stroke's travel time and roll. Muffling filters the direct clap and distant roll through the pressure shell. Each clap also drives a 1.45 s stereo response inside the pod, with resonances at 91 and 157 Hz. Surround sets its level. Mute and a hidden tab cancel pending sounds and cut the return.

In the cyclone, the three recorded cracks alternate at 71 to 85% speed. A 14 to 20 s roll swells a second time across the cabin. Rolls overlap and can arrive after the capsule leaves the throat.

At each thick deck, two low resonances swell behind the shell filter. The howl peaks at the edges, falls through the body and dies at rest. Sound lab > Cloud crossing > Cross deck repeats the ammonia crossing at the preview speed. Howl level, pitch and openness tune the wind independently of the cabin.

The original stereo drone loops over 25.52 s with a 4.5 s crossfade. Pressure brings in a lower, offset voice and filtered rumble. Load pulls the drone back under the hull. A quiet irregular rattle remains in cavities even at rest.

The [sound lab](../../gasgiant/sound.html) runs without the renderer. Preview wind, echo or the cabin mix at a chosen speed, load and depth. Quiet cavity isolates the unloaded cabin. Jolt shakes the fittings. Close, Mid burst and Far strike play without travel time. Clap, Split and Peal play the named strikes at recorded speed. Wind, echo and hull sliders act live. Thunder levels apply to the next strike. Save mix sets this browser's dive mix, including open tabs. Defaults resets the lab until saved.

## Files

| File | Holds |
|---|---|
| `index.html` | Page skeleton |
| `src/main.ts` | Starts the dive or sound lab |
| `src/dive.ts` | Bar, capsule and eye, gestures, frame loop, ladder |
| `src/brief.ts` | The briefing at Orbit: the five shots, their cameras and timing |
| `src/scope.ts` | The two telescope pictures: the shared Probe camera's look, the two filters, their Dev rows, the WebGPU passes |
| `src/brief-tsl.ts` | The briefing's light on WebGPU: grade, light pool, haze, the sun and the rim's air, the flare, the lines |
| `src/words.ts` | The briefing's lines: text, type, place, and their texture strips |
| `sound.html`, `src/soundlab.ts` | Standalone sound lab |
| `src/gpu.ts` | Three.js frame order, texture bakes, distant cloud maps and layer changes |
| `src/three.ts` | Three WebGPURenderer, shader nodes, render targets and the shared TSL wet pane |
| `src/port.ts`, `gpu/slit.png` | Pane geometry and GL fallback. WebGPU loads the fixed slit mask: the red channel of `slitMask(gl).far` at 384 × 384, in GL readback row order. Regenerate after changing the gobo plates or sun. |
| `src/compile-gpu.mjs`, `gpu/*.json` | Offline translation of the GL passes to WGSL functions for Three nodes and their binding tables |
| `src/world.ts` | Planet, decks, light table, ring profile, palette, shared GLSL |
| `src/orbit.ts` | Approach camera, weather atlas and globe shading |
| `src/probe.ts` | Exterior hull distance field, material response and glint |
| `src/map.ts` | Pass 1: bands, the storm, its wake. `FUNNEL_FS` bakes the cyclone volume. `FUNNEL` gives the map and march the same inflow. |
| `src/clouds.ts` | Pass 3: the cloud march, voids and towers (noise kit from Volcano); `marchFS(zone)` cuts it into four zone programs. `SWIRL_FS` bakes the top deck's swirl map |
| `src/ammonia.ts` | Local ammonia density and light bake, moving edges and shading |
| `src/shelves.ts` | Violet shelf shapes, light bake and crosswinds |
| `twisters.js` | The upper void's twisters: the wall bake (`WALL_FS`), their march (`TW_MARCH`), the ceiling sag and the foot dust (`TW_DECL`), and the set. The flipbook cards: their bake (`CARD_BAKE_FS`), BC5 packing (`CARD_ENC_FS`, `bakeCards()`) and shading (`CARD_GL`) |
| `probe-flipbook.html` | Dev probe (`noindex`): the cards alone over a painted void, timed |
| `src/sky.ts` | Space, sun, rings, limb haze |
| `src/post.ts` | Pass 4: the composite. The final grade |
| `src/cabin.ts` | The shell, liner and glazing, vertical Rushing fog, reflections, cracks and crush |
| `src/port.ts` | Pane projection, `shared/wetglass-sim.ts` and the aft slit mask from `shared/gobo.js` |
| `src/bulkhead.ts` | Diffuse light transfer for the sealed bay |
| `src/bolts.ts` | Lightning timing |
| `src/sound.ts` | Web Audio |
| `src/score.ts` | The briefing's ambience: the echo's copies and their reverb |
| `hairline.mp3`, `breach.mp3` | Twelve pairs of ice snaps follow the tips. Each first snap plays at the original pitch. The background drops under the attacks. The breach carries ice and metal from right to left in 140 ms. |
| `rail.mp3`, `cheek.mp3` | Two strains from a metal pier lead the rail and cheek buckles. The sounds play on first descent through 758 and 861 bar. |
| `hull.mp3` | Mono cabin rattle with a one-second crossfade |
| `creak.mp3` | Four short joint creaks from Tom's stereo recording start at +12 km in Ammonia. Two foreground strains sound at 545 and 660 bar. |
| `groans.mp3` | Six pier strains enter at −58 km in Brown. The cuts last 4.85 to 6.8 s before playback speed changes. Each plays once per shuffle. Two lower strains separate the brighter bends. The shell rests for at least 9 s after each groan. Short joint creaks can sound in the gaps. Both tracks grow louder and closer together through the cyclone. They duck under the ice snaps and recede from −573 to −595 km as the rail and cheek take over. In Sound lab, select Halfway and adjust Metal creak. Set Depth to 0.90 for a deeper preview before the buckles. |
| `short.mp3` | Arc impact and a fading engine spark at the right-hand instrument. Sound lab > Master alarm previews the warning and short. Dev > Preview > Master alarm replays the sequence in the cabin. |
| `alarm.mp3` | Filtered mono aircraft fire alarm at −24 dB by default. Three pulses loop until the horn shorts. |
| `creep.mp3` | Four cuts of Universfield's Glass Shatter follow the moving tips through the cabin. |
| `echo.mp3` | Crossfaded stereo drone |
| `clap.mp3`, `split.mp3`, `peal.mp3` | Three trimmed, levelled strikes |
| `aftershock.mp3` | Stereo storm and low rumble for the rolling tail |
| `thunder.mp3`, `thunder-far.mp3` | Retired recordings, no longer loaded |

Dev: `?dev` opens the Dev sheet. Preview jumps to a layer, plays entry, jolt, alarm, crush or the briefing, and links to Sound lab. The other groups run from the sky inward to the seat: Briefing (the last fade's length, the sun's flare, the text's light and flash, the echo's level), the Telescope groups (the Probe camera, and a filter for each picture), View, Sky, Clouds, Twisters, Cabin light, Rain on the glass, Fog on the glass, Near fog, Entry and heat, Pressure, Render. The shared flare, rush fog and smoke rows stand beside the group they act on. Many rows act only at some depths. Tuned values persist without `?dev`.

Glass rain sets drop scale, rates, mist, crosswind and vertical airflow. Pressure sets cracks, first fracture depth, jolt and crush duration. Air and ice sets fog, wipe and condensation rates. Window effects overrides each effect by depth, off or full.

Links: `?bench` times the frame by depth and by part: default settings (stored ones are neither read nor written), 1.5 MP, forced frames, a table to copy (`src/bench.ts`, `src/benchmode.ts`); `?alt=-14` starts at that height; `?out` shows the outside with no cabin; `?qa` exposes the state as `__gg`, times each shader link, and `__gg.bench(n)` times n frames on the GPU. `__gg.tune(id, v)` sets a dev value; `__gg.dbg` shows one light term on the clouds (1 slope, 2 fold, 3 sun, 4 inner, 5 sky and diffuse) or 9, a twister at every curtain.

## QA

After editing a shader or an included shared chunk, run `npm run build`, then `node gasgiant/src/compile-gpu.mjs` from the repo root. Commit the generated `gpu/*.json` with the sources. The offline tools on PATH are glslangValidator 16.6.0, spirv-opt 2026.3 and naga-cli 27.0.0. Pages and browsers need none of them.

`?qa` exposes `__gg.backend`. Use `await __gg.gpuBench(10)` on WebGPU or `__gg.bench(10)` on GL to time ten draws with a GPU wait after each. `?alt=65&out&qa` skips the window for cloud checks.

Stills: `docs/qa/gasgiant/`.
