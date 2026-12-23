# Bread Machine (`broodsnijder/`)

| | |
|---|---|
| Dutch | Broodmachien /ˈbroːt.maːˌʃiːn/ (Tom, 2026-11-30: "the bread machine in English is Bread Machine and in dutch Broodmachien"; it was Broodsnijmachine until then; the id stays `broodsnijder`) |
| Motto | None |
| Shelf | Main, number 88 (Tom, 2026-11-30: promoted) |
| Stage | Alpha (Tom, 2026-11-30: "bread machine is alpha too") |
| Series | Belgium |
| Accent | `oklch(0.84 0.1 80)` |
| Sound | No |
| Legacy build | No |
| Signed off | No |

Bean: `stimming-fs0e` (the MVP).

## Idea

The bread slicer on a Belgian bakery counter.
A hand lays a loaf in the cradle and pulls the lever; the blade bank shakes through the loaf.
The slices slide out and fan apart; a tap pushes them into the paper bag, and a clip closes it.
The pleasure is the lever, the shake of the blades and the fan of slices.

## Rules

- A new bread is one entry in `BREADS`, one in `LOOKS`, and its id in `ORDER`. Its finish is a branch in `fanOut()`.
- The machine keeps its working layout: the deck height, the blade plane at z = 0, the lever pivot. `src/layout.ts` and the `src/machine/` modules read them.
- Words on the stage: only the freeze-frame cards. Tom, 2026-11-29: "Words are fine"; "We would have japanese on there that says BREAD PLACED -- BREAD SLICED".
- No sound layer until Tom names one.
- Broodautomaat (`bread/`) is a different toy. Do not change it from here.
- One visual change at a time. Tom judges each one live.

## Direction

Tom picked the idea on 2026-11-29: "Lay a loaf in the cradle, pull the lever, and the bank of blades shakes through the loaf. The slices slide out onto the chute; push them into the paper bag and close it with the clip. Then the next loaf."
The brief asks for real materials: enamel, steel blades, crust and crumb, crumbs that fall.

> [!note] After the MVP
> Tom, 2026-11-29: "we will significantly model out this machine nad have insanely cinemattic cuts dramatic af -- for the bread".
> His answers the same day: "cuts" are camera cuts, as in a film, while the lever moves. The machine model comes first; the camera cuts come next.

| Stage | Holds | State |
|---|---|---|
| 1 | MVP: one loaf, the loop | Built |
| 2 | The machine modelled in full (`src/machine.ts`) | Built; Tom judges it |
| 3 | Camera cuts for the slicing, with film bars | Built; Tom judges it |
| 4 | The bag creased: a kraft bag with gussets and folds (`src/bag.ts`). Tom: "let's crease the bag" | Built; Tom judges it |
| 5 | The bread model tuned: smooth skin, round heels, a baked crust with a split and flour, finer crumb with relief | Built; Tom judges it |
| 6 | Long, dramatic bread cuts, anime inspired: the slash finish. Tom: "really length and dramatic bread cuts -- some anime inspired" | Built; Tom judges it |
| 7 | Stone rye, the second bread: three pulls, sparks, the slab finish. Tom: "You pick one" | Built; Tom judges it |
| 8 | Baguette, the third bread: one long stroke, the katana finish. Tom: "Baguette" | Built; Tom judges it |
| 9 | Lava loaf, the fourth bread and the first dangerous one: embers, red-hot blades, the eruption finish. Tom: "Yes, a dangerous one" | Built; Tom judges it |
| 10 | The quiet loaf, the fifth bread and the first strange one: it squirms, opens, and two eyes stare. Tom: "Yes, a strange one" | Built; Tom judges it |
| 11 | The party loaf, the sixth bread and the zany one: confetti, a wave along the slices, a pop. Tom: "Another bread" | Built; Tom judges it |
| 12 | Film finish for the cut shots: 24 fps, ACES output, Star Chart grain (`src/film.ts`). Frame blend built, then taken off on Tom's word. | Built |
| 13 | Tin loaf: it flies into its spot over a coloured ground with speed lines | Built; Tom judges it |
| 14 | Tin loaf: takes in the style of a yakuza brawler game: two freeze-frame cards in Japanese, a stare-down | Built; Tom judges it |
| 14b | An ultra fisheye lens: in the film output, used by the trail shot | Built; Tom judges it |
| 15 | A cut of its own for each bread, tied to what the bread is; not every cut is the loaf going through the blades | After 14, one bread at a time |

> [!note] Breads and cuts
> Tom, 2026-11-29: "Every time we do bread (we will have different special types of bread, including zany, dangerous en very strange ones) -- depending on the type of bread -- the cut changes".
> The code holds this as `BREADS` in `src/breads.ts`: each bread names its finish and its gates. `LOOKS` in `src/loaf.ts` holds each bread's palette, holes and dome.
> The loaves come in turn (`ORDER`): tin, rye, baguette, lava, eye, party. `?bread=<id>` starts on that loaf.

| Bread | Look | Cut | Finish |
|---|---|---|---|
| `tin` | Golden tin loaf, a split along the ridge, open cream crumb | One pull | `plain`: the slices slide out and fan. Or `toast`: the slices pop up in pairs, as from a toaster. Or `stack`: the slices pile into one tall stack that leans and slumps. |
| `rye` | Stone rye: near-black crust under flour, a low dome, dense grey crumb with seeds | Three pulls: the loaf jams the blades at 0.34 and 0.58 of the travel; sparks fly, the frame jolts, the lever kicks back | `slabs` |
| `baguette` | A round stick that tapers to both ends, five diagonal scores, an open wild crumb | One pull; the thin loaf meets the blades late in the travel | `katana` |
| `lava` | Lava loaf: a black basalt crust split by glowing cracks, a molten crumb that is white hot at the heart. It lights the machine round it. | One pull; it sheds embers in place of crumbs, and the blades glow red-hot, then cool | `erupt` |
| `eye` | The quiet loaf: too pale, too smooth, no split; a pink-white crumb | One pull; the loaf squirms while the blades are in it | `stare` |
| `party` | The party loaf: pink icing that drips down a golden loaf, sprinkles, a crumb in seven rainbow layers | One pull; confetti flies in place of crumbs | `party` |
| `ice` | A block of clear blue ice under frost, white bubbles in its core, a fish frozen in its side; glossy and a little see-through | Two pulls (one jam); it sheds white chips | `crack`: one hard crack parts it into five clean blocks; they glide apart on the deck, then fall open. Tom, 2026-11-30: "more strange bread types -- a total of 15", "You pick one". Built; Tom judges it. |
| `jelly` | A clear red jelly from a mould, smooth and wet, with orange rounds, green rounds and berries set inside; glossy and see-through | One pull; it sheds red drops; it quivers in the blades and at every jolt | `wobble`: it slides out whole and quivers; the camera waits for it to stop; only then do the slices part, and each sets the rest off again. Tom, 2026-11-30: "Yes, Jelly loaf". Built; Tom judges it. |
| `balloon` | Yellow latex blown up in the shape of a loaf, two long highlights, a knot at one end | One pull; it sheds scraps of latex | `pop`: it slides out whole and tight; then it bursts, goes limp and tears round the room; it slaps down on the deck and falls open as flat slices. Tom, 2026-11-30: "Yes, Balloon loaf". Built; Tom judges it. |
| `ghost` | Pale and half see-through, with a faint light of its own and a face in each long side; it hangs a little above whatever it rests on | One pull; the blades take no crumbs from it | `haunt`: it drifts out whole; slice by slice it lets go, drifts up, turns and dwindles to nothing; the deck is empty for a beat; then the slices come back down the way they went and lie open. Tom, 2026-11-30: "Yes, Ghost loaf". Built; Tom judges it. |
| `gold` | A cast gold ingot in the shape of a loaf, polished metal, with a stamp along its top ("FINE BREAD 999.9 · 1 LOAF"); solid gold inside | Three pulls (two jams); the blades throw sparks from it, not crumbs; it lands in the cradle with a hard jolt | `mint`: the bar grinds out over the deck in a trail of sparks; the slabs drop one by one like bullion, and each landing jolts, sparks and glints. Tom, 2026-11-30: "Yes, Gold bar". Built; Tom judges it. |
| `clock` | Riveted brass plates in the shape of a loaf, a steel wind-up key in one end; dark brass inside | One pull; it sheds brass filings; its key turns a quarter at each tick while anything moves | `unwind`: it slides out whole and ticks three times; the spring lets go, the slices fly open, and 22 gears and springs fly out and bounce to rest on the deck and the board; a yellow cuckoo comes up on a stick, calls twice with a glint, and goes back down. Tom, 2026-11-30: "Yes, Clockwork". Built; Tom judges it. |
| `moss` | A loaf left in the woods: deep green moss in short tufts, dark soil inside, three mushrooms on top | One pull; the blades shake green spores out of it, small and many | `sprout`: it slides out in a cloud of spores and falls open; then the slices lie still and a mushroom comes up on every slice, one after the other, in four colours. Tom, 2026-11-30: "Yes, Moss loaf". Built; Tom judges it. |
| `sponge` | A kitchen sponge in the shape of a loaf: bright yellow, huge open pores, a rough green scouring pad along the top | Two pulls: the first only squashes it to under half its height, and it springs back with a wobble; the second cuts it and sheds yellow crumbs of foam | `wring`: it slides out whole and quivers; it is wrung flat and water sprays out; it springs back past its own height and the slices fly apart. Tom, 2026-11-30: "Sponge first". Built; Tom judges it. |
| `magnet` | A bar magnet in the shape of a loaf: dark iron, one end red with an N, one end blue with an S | One pull; it sheds iron filings | `snap`: it slides out whole, and the gears and springs fly in from all round and stick to it; the slices try to part twice and snap shut each time; the middle slice lifts and turns end for end; like poles meet, the loaf throws itself apart, and the metal falls off. Tom, 2026-11-30: "Yes, Magnet loaf". Built; Tom judges it. |
| `baek` | Baeksulgi, a Korean steamed rice cake: pure white, matt and dense, a flat top, a fine dust of rice flour | One pull; soft white crumbs | `plain`. A bread look only: Tom, 2026-11-30, "wanna add baeksulgi as bread type too", and "we're not yet tying cuts to breads YET -- we are mainly gonna flesh out the cuts now (that's the main draw of the toy)". Built; Tom judges it. |

### The party finish

A still beat under speed lines. Then the wave: each slice hops in turn, twice along the loaf, under falling confetti.
Then the pop: the slices fall open at once in a burst of confetti. It takes about 7 s.

### The stare finish

Quiet: no speed lines, no slash. From above (`eyes` shot), the loaf parts at the middle and opens, slowly.
Two eyes open on the two cut faces. They blink once and look to each side. It takes about 11 s.
After it, the eyes follow the pointer until the slices are bagged; the wide shot shows one of them.

### The eruption finish

The loaf swells with light and the frame starts to shake. One dark beat, and every seam catches at once.
Then it blows: the slices hop and tumble, embers pour up, and the slices settle open, still glowing. It takes about 6 s.

### The katana finish

A long stillness. The picture goes dark and one long stroke crosses it; a single seam glows at the middle of the loaf.
A held beat, then the two halves slide off each other, and the slices fall open from the middle, outward both ways. It takes about 8 s.

### The slab finish

The loaf stands whole for a long beat under speed lines. Then the slices drop one by one, each faster as it falls; each landing jolts the frame and throws crumbs. It takes about 5 s.

> [!note] The cuts get real work
> Tom, 2026-11-29: "can we have the frame blended, motion blur -- 24 fps and ACES etc when they play -- we want a distinct cut per bread -- and all of them may be referential to the type of bread -- we'll like actually put work in there -- and not all cuts are simple the loaf going through the breadutter -- we will make alterations utlra fish eye things -- for instance -- the anime loaf must fly in into its spot -- with the classic coloured bg with lines flying everywhere (to convey speed) -- and then a couple of insnae YAKUZA inspired takes".

### Bread and animation are separate

Tom, 2026-11-30: "lets have bread and anims be completely separate -- all breads can take all anims -- for dev purposes".

- **Bread** (the bar): which loaf. Its label is the loaf alone.
- **Animation** (Settings, stored): what every loaf gets. Auto gives each loaf its own cut and a special now and then. "Cut · ..." forces one of the six regular finishes on any loaf, with no special. "Special · ..." forces one special on any loaf.
- A loaf keeps its nature under any animation: the rye still jams, the lava loaf still burns, the baguette is still thin.
- Known gap: the Stare cut on a loaf other than the quiet loaf has no eyes; only that loaf carries them.

### The bag cuts

Tom, 2026-11-30: "the transport into the bag becomes a cut -- as well as the bag wrapping and clipping -- the reset -- has a loaf materializing in one of 30 new ways (for later)".

| Cut | Time | Shows |
|---|---|---|
| `slide` | 1.5 s | The camera runs beside the loaf as it slides along the chute toward the bag |
| `inbag` | 1.35 s | From inside the bag, at its closed end: the mouth is a bright window, and the loaf comes at the lens and shuts out the light |
| `clip` | 1.4 s | The wrap: close on the mouth as the paper folds shut, slowly |
| `clip2` | 1.75 s | The clip: tighter still. It drops on from above, the frame jolts, and it twinkles. |

Tom, 2026-11-30: "we need a variety of to bag cuts and in bag cuts". Each loaf draws one to-bag shot and one in-bag shot at random, never the same one twice in a row (`TO_BAG`, `IN_BAG`, `drawCut()`). The wrap and the clip stay as they are. Built; Tom judges it.

| List | Shot | Shows |
|---|---|---|
| To bag | `slide` | Beside the loaf, moving with it |
| To bag | `slideTop` | Straight down on the loaf and the rails, moving with it, the frame turned |
| To bag | `slideBack` | A chase from behind the loaf: the bag grows ahead |
| To bag | `slideMouth` | A fixed eye high above the bag, looking back at the machine; the loaf comes toward it and goes in under the lens |
| To bag | `slideRail` | A fixed eye just above the chute lip, clear of the bag; the loaf slides past and into the paper |
| In bag | `inbag` | From the closed end, inside |
| In bag | `mouth` | From outside, over the mouth: the loaf goes in |
| In bag | `bulge` | Side-on, from outside: the paper fills and ripples along its length |
| In bag | `seamTop` | Straight down on the bag as it swells |

`?tobag=<shot>` and `?inbag=<shot>` force a shot; under `?qa`, `__slicer.bagcut(to, into)` does the same.

Then the wide shot: the bag lifts off and leaves. With Camera cuts off, or reduced motion, the bagging plays in one wide shot as before.

### Loaf arrivals

A new loaf comes to its mark in one of thirty ways (Tom: "the reset -- has a loaf materializing in one of 30 new ways"). It plays in the wide shot after each bag, and when a loaf is picked in the Bread control.
The pick is random, never the same twice in a row. Settings has a Loaf arrival row to fix one (stored). Reduced motion gets the plain slide.

| # | Arrival | # | Arrival | # | Arrival |
|---|---|---|---|---|---|
| 1 | Slide in | 11 | Tumble | 21 | Snap |
| 2 | Drop | 12 | Proof | 22 | Pancake flip |
| 3 | Pop | 13 | Slice by slice | 23 | Conveyor |
| 4 | Roll in | 14 | Zipper | 24 | Slingshot |
| 5 | Spin down | 15 | Swing in | 25 | Orbit in |
| 6 | Rise through | 16 | Boomerang | 26 | On end, then over |
| 7 | Flour puff | 17 | Belly flop | 27 | Slice rain |
| 8 | Falling star | 18 | Corkscrew | 28 | From a crumb |
| 9 | Skid | 19 | Jelly | 29 | Lift down |
| 10 | Three hops | 20 | Blink in | 30 | Flour burst |

Each is one row in `src/arrivals.ts`: a name, a time and a function that poses the loaf for a moment in time through a small stage hand (place, turn, size, stretch, show, per-slice offsets, one-time effects). A new arrival is one more row.

### Fifteen breads

Tom, 2026-11-30: "I wanna come up with more strange bread types -- a total of 15". All fifteen are built, and a sixteenth, baeksulgi, as a look only: tin, stone rye, baguette, lava, quiet, party, ice, jelly, balloon, ghost, gold, clockwork, moss, sponge, magnet. The breads table above holds each one's look and its own cut. Tom judges each.

### All cuts, in one list

State on 2026-11-30, after "lets have 15 min for each". Every type with a Dev row has 15 or more. Each row's reel plays them all.

| Stage (Dev row) | Total | Cuts |
|---|---|---|
| Spawn cut | 30 | The 30 arrivals in `src/arrivals.ts` |
| Put on bread cut | 15 | Plain hop, Toss, Shove, Hook, Blink; the arrivals of Anime, Orbit, Western, Saucer, 8-bit, Claw, Risen, Magic, Ring, Pigeons |
| Cutting cut | 15 | Low, Face, Macro, Push, Side, Blade line, Grip, Crumb rain, Barcode, Dutch, Crane, Nose ride, Rail, Wire macro, Circle |
| After cut cut | 27 | 17 regular: Classic, Toaster, Stack, Slabs, Katana, Eruption, Stare, Wave, Crack, Wobble, Pop, Haunt, Mint, Unwind, Sprout, Wring, Snap. 10 special: Slash, Drift, Draw, Abduct, Coins, Grab, Climb, Sawn, Pin, Peck |
| Before bag cut | 15 | Beside, Top, Chase, Mouth, Rail, Bag's eye, Floor skid, Train, Whip pan, High track, Long lens, Roll, Over the bag, Held frame, Vertigo |
| Put in bag cut | 15 | Inside, Over the mouth, Side bulge, Top, Last light, Crumbs first, Heel goes, End swell, X-ray, Pull out, Side track, Crease macro, Breath, Backlit, Mouth spin |
| Wrap and clip (no Dev row) | 2 | The fold, the clip |

Total: 119 cuts.

### Regular cuts and specials

Tom, 2026-11-30: "More cuts per bread". A bread can hold several cuts of its own (`finishes` in `BREADS`); each loaf draws one in `layIn()`, never the last one again (`S.finish`). The tin loaf is the first, with three. The plan lists two more per bread (`docs/plans/broodsnijder.md`, WP4); one is built per commit.

| Cut | Bread | Shot | What happens | State |
|---|---|---|---|---|
| `toast` (Toaster) | Tin loaf | `still`, `toast`, `fan` | The loaf slides out whole. The slices pop up in pairs, one pair after the other, and land a little apart as in a toast rack; each pop jolts the frame. Then the pairs fall open into the fan. About 6 s. | Built; Tom judges it |
| `stack` (Stack) | Tin loaf | `still`, `stack`, `fan` | The loaf slides out whole. Slice by slice it piles itself into one neat stack of fifteen. The stack leans further and further, then goes: the slices slide off the top and come to rest as the fan. About 7 s. | Built; Tom judges it |

Tom, 2026-11-29: "The anime cut is a special cut that triggers randomly or with a particular sequence -- we'd wanna have a selection of cuts that are a bit on the nose for the type of bread -- and a couple of SPECIAL extra dramatic ones that trigger at relative frequency".

- **Regular cut:** each bread has its own, tied to what the bread is (the table above). The tin loaf's is the plain one: the slices slide out and fan.
- **Special:** an extra dramatic cut that any loaf can get. `SPECIALS` in `src/breads.ts` holds them, each with a `weight`. Ten exist: `pigeons` (see its section), `anime` (the fly-in, the stare-down, the two cards, the restless camera, the slash finish), `orbit`, `western`, `ufo`, `bit`, `claw`, `risen`, `magic` and `ring` (below). `?special=<id>` gives every loaf that one.
- **When:** the roll happens when a loaf is laid in. A special plays if the knock armed one, or by chance: one loaf in five (`SPECIAL_RATE`).
- **The knock:** three quick taps on the lever knob, with the lever up, arm a special for the next loaf. A twinkle on the knob says it took.
- **Settings, Special cuts:** Sometimes (the chance), Always, or Never. Stored.
- A special overrides the bread's `finish`, `flyIn`, `stare`, `cards` and `move` for that one loaf. The bread keeps its own nature: the rye still jams, the lava loaf still burns.

Anime has the full treatment (Tom, 2026-11-30: "Anime"): once its loaf is laid in, the room goes; flat colour backdrops with speed lines stand behind every shot, a new colour per stage (blue, red for the cut, teal after it, yellow to the bag, red sky in the bag), and the board and counter are hidden. Its stages: the fly-in, then **Manga panels** (the frame splits into three slanted panels: the knob, the wires, the loaf; a white flash at each third of the bite), then Slash, then **Dash** (two frames to the bag, smeared, speed lines), then **Final blow** (the bag black against the red sky, a third card パン袋詰め · Bread bagged), then the clip with an **Impact frame** (two pictures in hard black and white, a white flash). Its own cuts are in the Dev rows and reels, marked "(Anime)"; Auto plays them only for the anime loaf. Built; Tom judges it.

Saucer has the full treatment (Tom, 2026-11-30: "Saucer"): once the saucer brings the loaf, it is night until the bag is gone. The board and counter give way to a dark field with a crop circle round the machine, the sky is stars, the lamp goes dim and cold, the cut shots take a green cast, and the saucer stays overhead with a green glow under it. Its stages: down the beam, then **Scanner** (no hand on the lever: the beam pulls it; a green scan line sweeps the loaf; shot down the beam), then Abduct (the saucer comes down from where it hovers, and goes back up after), then **Beam carry** (the loaf floats to the bag in the beam, turning slowly), then **Bag lift** (the mouth folds, the bag rises into the saucer, and the saucer leaves fast with a twinkle). Its own cuts are in the Dev rows and reels, marked "(Saucer)". Built; Tom judges it.

Orbit has the full treatment (Tom, 2026-11-30: "Yes, Orbit"): from the docking to the end the machine stands in space; no board, no counter, a dark star field, a dim fill. Its stages: the docking, then **Zero-g cut** (slow and wide; the crumbs float off instead of falling, and a banded planet rises behind the machine as the cut goes on), then Drift, then **Bag docking** (the bag drifts in from far off, turning, squares up, and the loaf docks into it), then **Seal** (the mouth shuts like a hatch with a puff of frozen air), then the clip locks like a docking clamp and the bag drifts off into the stars, turning. Its own cuts are in the Dev rows and reels, marked "(Orbit)". Built; Tom judges it.

8-bit has the full treatment (Tom, 2026-11-30: "just do 8 bit for now"): from the hop-in to the end the board is a field of blocky orange bricks under a flat blue sky, in fat pixels at 12 pictures a second. Its stages: the hop-in, then **Side scroll** (far off on a long lens, flat as a side-on game screen; a white flash at each third of the bite), then Coins, then **Jump** (two hops along the chute to the bag, moving in steps like a sprite), then **Item get** (the bag blinks three times and a spinning coin pops out over it), then **Bag get** (the mouth folds in steps, and the card BAG GET · Bread ×1 · Slices ×15). Its own cuts are in the Dev rows and reels, marked "(8-bit)". Built; Tom judges it.

Direction for later (Tom, 2026-11-30): a special and all its sub-cuts follow one theme, and need not show the board or the machine; the slicer only sometimes. See `docs/plans/broodsnijder.md`, WP10.

### The ten specials

Tom, 2026-11-30: "let's do the specials with full honours always -- let's come up with a total of 10 specials -- incl. these two".
Full honours: each special has its own arrival, its own look and its own finish. No special borrows another's.

> [!note] A card is not a must
> Tom, 2026-11-30: "the generic text displays dont need to be repeated ALWAYS -- this is just a thing that started with the anime one".
> A special gets a text card only where the words are the gag. Three have one: anime (the Japanese stencil), western (the wanted poster), 8-bit (the score screen). The cards of orbit, saucer and claw are gone, with their styles.

> [!note] Zany, not a row of film genres
> Tom, 2026-11-30, on the first list: "they're all filmic -- we can have zany and very thematically diverse ones". He named, as the spirit, the many comic arrival animations of an open-world action game from 2014.
> The list below replaces the film-genre list. The spirit is taken; no animation of that game is copied.

The list is a proposal until Tom strikes or swaps entries.

| # | Special | Arrival | Card | Finish | State |
|---|---|---|---|---|---|
| 1 | Anime | Fly-in through coloured speed lines, launch, twinkle, fisheye trail | Japanese stencil on a red slab | One slash, seams light, slices slip | Built |
| 2 | Orbit | Stars, hull flyby, docking | None | The slices float, then drop | Built |
| 3 | Western | A sepia standoff, a tumbleweed, the buttons as eyes, the draw | Wanted poster | A slow fall, slice by slice | Built |
| 4 | Saucer | A flying saucer lowers the loaf down a tractor beam and leaves in a twinkle | None | The saucer comes back and lifts the slices for a look | Built |
| 5 | Risen | A moonlit grave on the counter; the earth stirs and the loaf rises on end, as dough does, then glides to the cradle | None | Each slice stands up, sways and lies down open | Built |
| 6 | Claw | An arcade claw carries the loaf over, swings, nearly drops it, drops it | None | The claw comes back for one slice and loses it | Built |
| 7 | Magic trick | A top hat, a wand, two taps, a puff: the loaf is in the cradle. The slicer is the saw. | None | Sawn in fifteen, restored, then open in a flourish of cards | Built |
| 8 | Ring entrance | Spotlights, pyro from the deck, the loaf climbs the top bar and dives | The count: 1, 2, 3 | The slices go down hard; a count of three; the bell | Built |
| 9 | 8-bit | The picture turns to fat pixels; the loaf hops in down a stair of blocks, under coins | Score screen | The slices pop up like coins | Built |
| 10 | Pigeons | A flock carries the loaf in on strings, badly, and lets go | None | The flock comes back and pecks at the crumbs | Built |

### The pigeons special

Tom, 2026-11-30: "All fine, pigeons". Built; Tom judges it. No card, no grade: plain daylight.

| Beat | Shot | Time | What happens |
|---|---|---|---|
| The haul | `flockIn` | 3.2 s | Seven pigeons carry the loaf in on strings from far behind the machine. The loaf swings under them; the flock sags once, hard, and sheds feathers. |
| The drop | `flockDrop` | 1.2 s | From behind the machine: the swing dies down over the cradle, and they let go at once. The loaf lands; the frame jolts. |
| Gone | `flockDrop` | 1.4 s | The flock scatters; feathers come down. |
| Finish: open | `fan` | 1.1 s | The slices fall open, plainly. |
| Finish: the row | `peck` | 1.9 s | The flock comes back and lands in a row on the counter, in front of the machine. |
| Finish: pecking | `peck` | 2.8 s | They peck at the crumbs, each in its own time. |
| Finish: the clunk | `peck`, `fan` | 1.6 s | The frame jolts; they are gone, and the feathers are not. |

A pigeon is made of plain shapes (`buildFlock()`): a teardrop grey body with a pale rump, a green neck, a dark head with orange eyes and a white cere, a dark-tipped tail, and pink legs. It has two sets of wings: open ones with two dark bars for the air, and folded shells along the flanks for the row (Tom, 2026-11-30: "Refine pigeons"). A standing bird holds its chest up; a peck tips it over. `poseFlock()` sets every bird from `S.flock`, `S.flockK` (ring to row), `S.peck`, `S.scatter` and `S.strings`. The row stands on the counter because the chute has no free deck in front of the slices.

### The ring special

The whole special is in a dark arena cast, with two spotlight cones that sweep round the loaf and small camera flashes in the dark.

| Beat | Time | Shows |
|---|---|---|
| `ramp` | 2.75 s | The walk-on, low and wide: the loaf stands on end on its mark and bounces on the spot. Pyro goes off at both corners of the deck. Then one leap to the top bar. |
| `topbar` | 1.7 s | From below: it stands on end on the bar and leans back, slowly, for the crowd. Flashes everywhere. |
| `dive` | 2.0 s | Two full turns, and flat into the cradle. A hard jolt, crumbs, pyro. |
| The cut | as usual | In the arena cast |
| Pin finish | about 6 s | The slices go down hard, all at once. The count: a huge 1, 2, 3 punches in, and each slap of the deck makes the slices jump. They stay down. The bell: pyro from both corners, and every camera in the house. |

The count is the only text: the numerals are the gag.

### The magic special

The whole special is in warm limelight: a `uTint` cast.

| Beat | Time | Shows |
|---|---|---|
| `hat` | 3.6 s | Low on the counter: a black top hat, brim up, with a red band; a wand hovers over it. Tap. Tap. Smoke pours out of the hat. |
| `poof` | 2.2 s | The cradle: a second puff and a twinkle, and the loaf is there, grown from nothing in a blink |
| The cut | as usual | In limelight |
| Sawn finish | about 8 s | The loaf, whole; a pause for the house. From above: sawn in fifteen, the slices stand apart in the air. Restored: they close up in one move, with a twinkle, and the loaf is whole again. And then it is not: the slices fall open in a flourish of white and red cards. |

No card. The smoke, the cards and the grave's earth all come from one helper, `puffAt`.

### The risen special

The whole special is by moonlight: `uTint` in `src/film.ts`, a cool blue cast.

| Beat | Time | Shows |
|---|---|---|
| `grave` | 2.4 s | Low on the counter: a mound of earth and a plain headstone in front of the machine. Nothing moves. |
| `mound` | 1.8 s | Close on the mound. Three small shocks, each stronger; earth jumps. |
| `rise` | 4.2 s | From below: the loaf rises on end out of the mound, slowly, shedding earth, and sways. The pun is dough: it is risen. |
| `glide` | 5.0 s | It lies level in the air and glides over the blade frame to the cradle with a slow bob, and sets down. |
| The cut | as usual | By moonlight |
| Climb finish | about 10 s | The loaf lies still a long while. Then one slice stirs, stands up out of the row, sways and lies down open. Then the next. Then all of them. |

No card.

### The claw special

| Beat | Time | Shows |
|---|---|---|
| `claw1` | 3.7 s | From low in front: a three-pronged claw on a cable trundles in at one speed with the loaf, and stops dead. The loaf swings wide, then settles. |
| `claw2` | 2.8 s | Close on the cradle: down in three jerks. Then the slip: the loaf drops a little in the prongs. A long moment. |
| The drop | 0.65 s | It lets go. The loaf lands; the frame jolts; crumbs fly. The claw goes up fast. |
| Grab finish | about 7 s | The slices fall open as on any day. The claw comes down over the row and takes one slice; it stands up in the prongs and trembles. Then it slips out, and the claw goes home with nothing. |

### The 8-bit special

The whole special is in fat pixels: `uPix` in `src/film.ts` gives each block of five CSS pixels one colour, cuts the palette to five steps a channel with a light dither, and drops the grain. It plays at 12 pictures a second.

| Beat | Time | Shows |
|---|---|---|
| `bit` | 3.5 s | Side-on from behind the machine, dead still, as a platform game is seen. Blue sky with slow bands for clouds. The loaf hops down four brick blocks, under turning coins that vanish as it passes, and makes one long hop over the lever into the cradle. It squashes as it lands. Its place moves in six steps a hop, as a sprite does. |
| The cut | as usual | Pixelated |
| Coins finish | about 6 s | The loaf waits. The slices pop up one after the other, spin flat as coins do, and land open. |
| Card | 1.8 s | Freeze: a score screen, "Stage clear", "Score 001500 · Slices ×15", in a dark panel with a yellow rule. It blinks on. |

The blocks, the coins and the hop are generic to old platform games; no game's art or level is copied.

### The saucer special

| Beat | Time | Shows |
|---|---|---|
| `sky` | 2.4 s | From low: the saucer swoops in on a curve and hovers over the cradle, wobbling, its lamps turning |
| `beam` | 3.5 s | The beam comes on. The loaf rides it down, turning and rocking, and settles. |
| Exit | 0.85 s | The saucer leaves fast; a twinkle marks where it went |
| Abduct finish | about 8 s | The saucer comes back over the chute. The beam lifts the slices; they turn in it, apart. The beam cuts out: they drop at once and land open, and the saucer is gone. |

### The western special

| Beat | Time | Shows |
|---|---|---|
| `duel` | 3.0 s | The standoff, low on the counter: the machine on the left, the loaf on its mark to the right. A tumbleweed of twigs hops across in front. |
| The stares | 4.8 s | Hard cuts, each shorter and closer: the machine's two buttons as eyes (`eyesM`), the loaf's split as a squint (`eyesL`) |
| `knob` | 1.0 s | The lever knob twitches, like a hand over a holster |
| The draw | 0.17 s | Back in the standoff: the loaf is in the cradle before the eye can follow. A jolt and crumbs. |
| Card | 2.0 s | Freeze: a wanted poster on aged paper, "Wanted", "Sliced or whole · Reward 15 slices". It drops into place. |
| The cut | as usual | The stare-down plays as the lever comes down |
| Draw finish | about 9 s | The loaf stands a long time. One jolt and a puff of crumbs, and still it stands. Then it goes down slowly, slice by slice. |

The whole special is in sepia: `uSepia` in `src/film.ts`, brown film stock with dark edges.

### The orbit special

Slow and grand, against the anime special's speed. Tom, 2026-11-30: "A second special".

| Beat | Time | Shows |
|---|---|---|
| `sp1` | 2.4 s | The loaf drifts and turns among the stars; the camera eases in |
| `sp2` | 2.0 s | The flyby: the crust slides past the lens, close, like a hull |
| `dock` | 3.4 s | The machine waits alone among the stars. The camera rides behind the loaf as it comes in on a straight line and squares itself to the cradle. |
| Drift finish | about 9 s | A long look at the whole loaf. The weight goes: the slices lift, spread and turn, each its own way, seen close and then from above. The weight comes back: they drop at once and land open, with a jolt and crumbs. |

The stars are a second map on the backdrop plane; they creep, where the streaks rush.

### The fly-in (the anime special)

Tom, 2026-11-29: "the bread is lateral with the vector of the anime lines in the first 2 -- and in the third it spins -- before it flies up in the sky -- where it disapears with a twinkle -- then a cut of the blades spinning up -- with somehow another twinkle and the bread flying in place from that".

When a loaf with the anime special is laid in, the machine, counter and bag hide, and the loaf holds one spot in a void while a flat coloured ground streaks past behind it.

| Take | Time | Shows |
|---|---|---|
| `fly1` | 0.7 s | Side-on, red ground, level streaks. The loaf lies along the streaks and is still; only the streaks move (Tom: "the bread is still in cut 1 and 2"). The camera pushes in smoothly, with no sway. |
| `fly2` | 0.7 s | Side-on from below, blue ground, slanted streaks. The loaf tilts to lie along them, and is still. |
| `fly3` | 0.75 s | From above, yellow ground. The loaf spins flat. |
| `fly4` | 0.6 s, then 0.45 s | From below, a dusk-blue sky. The loaf tumbles up, shrinks to a point, and is gone; a four-point twinkle opens and shuts where it went. |
| `rev` | 0.9 s, then 0.45 s | Back at the machine, close under the blade bank. The blades wake and shake by themselves. A second twinkle shows in the dark, upper right. |
| `trail` | 1.15 s | Tom: "a fish eye trailing shot of the bread (the mm lowers as the shot nears its conclusion) and then the regular drop in shot". The loaf comes from high behind the machine, the side where it is laid (Tom: "bread needs to fly in from behind machine where it ought to be placed"). The camera rides behind it as it flies nose first to the cradle, gaining speed. The lens goes from 70 to 138 degrees and the fisheye bulge from 0.3 to full, under radial speed lines. |
| `slam` | 0.26 s, then the card | From behind the cradle: the loaf comes down out of the twinkle's corner, fast, and lands. The frame jolts, crumbs fly. |

The fisheye is `uFish` in `src/film.ts`: the picture is read at tan(r a) / tan(a) from its centre, so the middle swells and the edges crowd in.
The ground is one plane fixed to the camera, with a streak texture that scrolls. The twinkle is drawn on the flat effects canvas, inside the film bars.
A bread asks for the fly-in with `flyIn` in `BREADS`. With Camera cuts off, or reduced motion, the loaf hops in as before.

### The brawler takes (the anime special)

| Take | When | Shows |
|---|---|---|
| Placed card | Right after the slam, 1.7 s | The picture freezes and snaps to a hard, warm black-and-white. A card slams in: パン設置 on a red brush slab, "Bread placed" under it. Crumbs hang in the air. |
| Stare-down | While the lever comes down, before the blades bite | The shot cuts back and forth each half second: the blade bank from below (`low`), and the loaf seen through the blades (`face`) |
| Sliced card | After the slices fall open, 1.6 s | The same freeze: パン切断, "Bread sliced" |

The card text is stencil (Tom: "we want the text to be more stencil"): CSS masks cut one bridge down and one across each glyph, and an SVG filter frays the edges like spray paint. The face is the heaviest system gothic.
The freeze frame is far grainier and harder (Tom: "more grain and filter in the freeze frames"): the tone breaks into four flat steps, print lines cross the frame, the fine grain rises 5.5 times and a coarse grain joins it, and the vignette closes in.
The grain holds still for the whole freeze, on both cards (Tom: "the grain pauses during the freeze frames -- also for the initial throw into position cut"); the camera holds too.
The English line is plain heavy capitals with no box and no bars (Tom: "the shutterboard english display in the freeze cuts suck").
The card is a DOM element over the canvas. Its slam moves in six steps at 24 a second, as the picture does (Tom: "on screen text is also at 24fps"). The Japanese uses system faces only; no font is downloaded.
The freeze grade is `uMono` in `src/film.ts`. A bread asks for the cards with `cards`, and for the stare-down with `stare`, in `BREADS`.

### The restless camera (the anime special)

Tom, 2026-11-29: "we want more latent and contnuous dramatic movement in the camera for the anime cut".
A bread with `move` in `BREADS` never holds a cut shot still: the push toward the subject goes on past the drift, the eye circles the subject and sways as a held camera does, the frame rolls slowly, and the lens creeps in.
The fly takes get three times the amount. A freeze frame stops all of it.

### The crumb tray

Tom, 2026-11-29: "allow us to open the bread machine tray -- out of it come all sort of crumbs (look at chladni plate sand shader)".
The drawer in the front of the cabinet slides out. In it lies a lumpy bed of grains from every bread: cream crumb, golden and dark crust, rye, seeds, pink icing, basalt, a few embers that glow, and sprinkles of any colour.
The grains take the look of the Chladni plate's sand: tiny round points, a few tones with a brightness spread, lit by the lamp, each with one facet that can catch it. The shader is a local port in `src/tray.ts`, as a three.js points material; the Chladni toy's own code is not shared.
The loaf now waits front right, so the drawer is clear to tap.

### The film finish

Every cut shot plays as film. The wide shot stays a plain render.

| | |
|---|---|
| Rate | 24 pictures a second |
| Motion blur | On by default; a Settings row turns it off (stored). The shutter is open for the last half of each picture: the move in that time is drawn in sub-steps (four per screen frame) and the picture is their mean, so fast things smear and still things stay sharp. Off in the 8-bit special, in a freeze frame and with reduced motion. Tom, 2026-11-30: "lets have motion blur in the cuts as well". Built; Tom judges it. |
| Blend | None between pictures. Tom, 2026-11-29: "take off the frame blending -- it's looking kind of weird". The keep code stays in `src/film.ts`, switched off; the sum now carries the motion blur. |
| Motion blur | None, since it came from the blend. A blur with no ghost images needs its own step. |
| Output | Vignette, the ACES tone map, display colour, grain |
| Grain | Star Chart's (Tom: "same as in star chart grain"): even gaussian noise, one CSS pixel per grain, a new field 24 times a second, strength 0.0162. A local copy of the shader lines from `starchart/render.js`. |

### The slash finish

The finish plays when the loaf is clear of the blades. It takes about 6 s.

| Beat | Time | Shows |
|---|---|---|
| 1 | 1.4 s | `still` shot: the whole loaf, face on, at rest under speed lines |
| 2 | 0.5 s | `seam` shot: the picture dips dark, one white slash crosses it, the cut seams light in a sweep |
| 3 | 0.8 s | Nothing moves; the lines die away |
| 4 | 1.1 s | Each slice slips off its neighbour, one after the other; crumbs burst in slow motion |
| 5 | 2.1 s | `fan` shot: the slices fall open, slowly |

Speed lines and the slash are drawn on a flat canvas over the picture. Crumbs fall at 0.3 speed in every cut shot.
With Camera cuts off, or reduced motion, the plain finish plays: the slices slide out and fan.

### Shots

The camera makes hard cuts while the lever moves a loaded loaf. The cut progress `p` picks the shot, so the edit follows the hand.
Film bars crop the stage to 2.39 to 1 for every shot but the wide one. Each shot holds 0.4 s at least and drifts as a slow dolly.

| Shot | When | Shows |
|---|---|---|
| `wide` | At rest, and between actions | The whole machine |
| `low` | `p` under 0.19 | From the chute, up at the blade bank, the loaf behind it |
| `macro` | `p` 0.19 to 0.45 | The blades as they bite the crust; the camera shakes with them |
| `push` | `p` 0.45 to 0.68 | From behind and above: the comb drives the loaf in |
| `side` | `p` 0.68 to 0.9 | Side-on past the lever: the loaf comes out |
| `still`, `seam` | The finishes | Face on to the loaf; then a tilted close shot along it |
| `fan` | The fan, and 0.9 s after | Low, in front of the slices |
| `clip` | The bag closes | Close on the bag mouth and the clip |

Reduced motion keeps the wide shot. Settings has a Camera cuts toggle. `?shot=<name>` holds one shot for a still.

## Controls

Bar: v3 over v2, from one `bar` spec.

| Slot | Holds |
|---|---|
| Top left (choice) | Bread: Tin loaf, Stone rye, Baguette, Lava loaf, Quiet loaf, Party loaf (keys 1 to 6). The cut is a separate pick: the Animation row in Settings. It sets a fresh loaf of that kind, so it picks the cut. Tom: "allow me a control to select between all the cuts we have". |
| Bottom left (actions) | Next (Space): does the next step of the loop. Tray (T): opens or shuts the crumb drawer. |
| Bottom right (slider) | None |
| Key strip | drag: loaf in. pull: slice. tap: bag. space: next. |
| Settings | Loaf arrival: Random, or one of thirty (stored). Animation: Auto, seventeen cuts, ten specials (stored). Special cuts: Sometimes, Always, Never (stored; it applies on Auto). Motion blur (stored). Camera cuts (stored), Quality, Reset |
| Dev (`?dev`) | Cuts: one row per stage of the loop, each Auto or one named cut, and a Play button. Camera: turn, height, distance, lens. |
| Review (`?review`) | A drawer on the right with every cut, a mark and a note per cut. See "The review drawer" below. |

Tom, 2026-11-30: "can we get dev mode here to test all cuts -- spawn cut, put on bread cut, cutting cut, after cut cut, before bag cut, and put in bag cut". The picks are not stored; a reload sets them to Auto.

| Dev row | Stage | Choices |
|---|---|---|
| Spawn cut | The loaf comes to its mark on the board | Auto, or one of the 30 arrivals |
| Put on bread cut | The loaf gets from the board to the cradle | Auto, or one of 15: Plain hop, Toss, Shove, Hook, Blink, or one of the 10 special arrivals. With no special, Auto draws one of the five regular ways. |
| Cutting cut | The shot while the lever moves | Auto, or one of 15: Low, Face, Macro, Push, Side, Blade line, Grip, Crumb rain, Barcode, Dutch, Crane, Nose ride, Rail, Wire macro, Circle. Auto opens with Low (or Face) and draws three others for each loaf. |
| After cut cut | What the slices do once they are through | Auto, or one of the 27 finishes (17 regular, 10 special) |
| Before bag cut | The loaf slides to the bag | Auto, or one of 15: Beside, Top, Chase, Mouth, Rail, Bag's eye, Floor skid, Train, Whip pan, High track, Long lens, Roll, Over the bag, Held frame, Vertigo |
| Put in bag cut | The loaf fills the bag | Auto, or one of 15: Inside, Over the mouth, Side bulge, Top, Last light, Crumbs first, Heel goes, End swell, X-ray, Pull out, Side track, Crease macro, Breath, Backlit, Mouth spin |
| Play the loop | | A new loaf, then every stage by itself, with the picks above. It switches the machine on. Reset or a second Play ends the run. |
| Reel of | | One of the six types |
| Play the reel | | Plays every cut of that type in turn, each in a loop that runs as far as its own stage and no further. A small line in the stage's top left names the cut, as in "After cut cut 4/27 · Slabs". The other rows keep their picks. Reset stops it. Tom, 2026-11-30: "ensure us being able to play all cuts per cut type". |

A special arrival brings its own look (the 8-bit pixels, the western sepia). If After cut names a special's finish, that special takes over once the loaf is in the cradle; if it names a regular cut, the look goes back to plain there.

### The review drawer

Tom, 2026-12-06: "an elegant way for me to review all the cuts and ensure they can easily be fixed and refined". He picked notes ("Note it, you fix") and a drawer in the toy ("Drawer in the toy"). Built; Tom: "Good, commit". Code: `src/review.ts` (the drawer), `reviewPlay()` and `reviewGroups()` in `src/qa.ts` (the play). Plan: `docs/plans/broodsnijder.md`, WP11.

| Part | Does |
|---|---|
| Open | `?review` on the toy URL. A 300 px panel on the right; the picture narrows. |
| List | 134 cuts in seven groups that fold: Spawn 30, Put on bread 15, Cutting 19, After cut 27, Before bag 19, Put in bag 19, Wrap and clip 5. A gold star marks the 36 cuts that belong to a special (Tom: "mark special / high fi cuts with a star"). A dot shows the mark: green good, amber fix, red drop, blue fixed (look again). |
| Play | A click plays that one cut: the loop runs with no draw to the start of its stage, then plays the stage in real time. It stops at the end of the stage, holds, and plays three times; then a fresh loaf comes to rest out of sight. A special's own cut plays with its special. The tag in the top left names the cut. The bar's bread plays every cut. |
| Mark | Good, Fix, Drop and a note line. Keys: G, F, D, R (replay), left and right arrows. Good and Drop go to the next cut with no mark; Fix puts the cursor in the note, and Enter saves. Keys typed in the note go to the note only. |
| Store | Browser storage, `stimming.broodsnijder.review`: per cut, the mark, the note and the time. Copy gives the Fix and Drop list as text; with no clipboard, it shows the text in a box. |
| Fix loop | `REVIEW_FIXED` in `src/qa.ts` holds each fixed cut with the ISO time of the fix; a Fix mark older than that shows blue. |
| No play | With reduced motion or camera cuts off, the last line says why. When the site's own Motion choice is the cause, a Full motion button undoes it and loads the page again (Tom: "Yes, add it"). |


| Gesture | Does |
|---|---|
| Drag the loaf | Moves it. A release near the cradle lays it in; elsewhere it goes back. |
| Tap the power switch | The rocker on the lever side of the cabinet. The machine starts switched off. On: the rocker and the green button light, and the blades spin up once and settle. Off: the lever gives a little and no more; a cut in progress halts. Next (Space) on a loaded loaf switches on first. Tom, 2026-11-30: "we wanna turn on the machine -- it's got a little new switch to the side". Built; Tom judges it. |
| Tap the green button | The machine cuts the loaf by itself (the same pull as Next). It also clears a stop. Dead with the power off. Tom, 2026-11-30: "invent or add functions to the green and red button"; he took the proposal. |
| Tap the red button | Emergency stop: an automatic pull halts, the lever springs back, the loaf stays in the blades, and the red button glows. Green, Next or a pull by hand goes on from there. |
| Drag the lever | A pull down the screen drives the lever, so a camera cut cannot break the drag. The cut is the lowest point the lever reached. A free lever springs back. |
| Tap the lever knob three times | Arms a special cut for the next loaf |
| Drag in the open drawer | Stirs the grains; a fast stroke throws some out |
| Tap the crumb drawer | Slides it out or in. Each opening throws about 500 crumbs over its front; they come to rest on the counter until Reset. |
| Tap the slices | Bags them: the fan closes, the loaf slides into the bag, the mouth folds, the clip drops on, the bag leaves; four cuts show it. A new bag and a fresh loaf arrive. |
| Keys | Space: the next step. |
| Move the pointer | The eyes of the quiet loaf follow it |
| Wheel, pinch, tilt | None |

The lever works with no loaf in the cradle; the blades shake less.
The cut finishes alone once the loaf is clear of the blades (`p >= 0.9`).

## Renderer and libraries

| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three 0.170.0; addons `RoundedBoxGeometry`, `RoomEnvironment` |
| Importmap | Word for word |

The enamel, the steel and the crust need lights and shadows, so the tier is three.js (`docs/stack.md`).

## Shared modules

| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `pageReady`, `stage`, `pixelRatio`, `onQuality`, `linFit`, `css`, `reduced`, `onReducedChange` |
| `shared/intro.js` | `intro` |

Local copies of shared code: none.

## Files

| File | Lines | Role |
|---|---|---|
| `index.html` | 146 | The page |
| `src/main.ts` | 231 | Every load-time statement and computed value. The declarations live in the modules that `src/README.md` lists |
| `src/review.ts` | 233 | The review drawer (`?review`): the list of cuts, marks, notes, keys, Copy. Loaded only with `?review`. |
| `src/machine.ts` | 177 | The machine: cabinet, deck, blade frame, comb pusher, lever and link rod, bag shelf |
| `src/film.ts` | 188 | The film finish for cut shots: 24 pictures a second, ACES output, vignette, Star Chart grain |
| `src/arrivals.ts` | 71 | Thirty ways for a new loaf to arrive, as one table |
| `src/tray.ts` | 196 | The crumb tray: the drawer, a bed of 9,000 grains, the spill; grains drawn as lit points A drag through the open drawer stirs the grains (`stir()`): they plough aside and leave a furrow with heaped rims, and a fast stroke throws some out over the board. A tap still shuts the drawer; Reset lays the bed again. Tom, 2026-11-30: "swirl through the crumb tray and make a mess". Built; Tom judges it |
| `src/bag.ts` | 187 | The paper bag: gussets, creases, a pinked mouth that folds shut; the clip. A fine mesh (43 rings of 54 points), smooth shading, crumple from ridged noise and a crease normal map, so no polygon shows (Tom, 2026-11-30: "up res of crinkles and mask out polygons"). `shape(k, lead, len)` makes the paper follow the loaf: slack where the bag is empty, full and flat-sided where the loaf is, a ridge and a changing crinkle at the loaf's front end (Tom, 2026-11-30: "can the bag crinkle pls follow the collision of the bread going in"). Built; Tom judges it |
| `src/board.ts` | 107 | The board the machine stands on: a butcher block of oiled beech, 3.1 by 2.75 m, 6 cm thick. Its colour, roughness and normal maps are drawn in code (staves, blocks, grain, knots, scuffs); no image file. Its top is y = 0, so every prop stands as before; the dark counter lies 6 cm lower. Tom, 2026-11-30: "a PBR wooden slate the machine sits on". Built; Tom judges it |
| `src/finishes.ts` | 728 | Every finish: the 17 regular cuts and the 10 special finishes, one function each. `makeFinishes(env)` gets what a finish may touch from the toy; `fanOut()` calls one by name. Split out of `src/main.ts` on 2026-11-30 with no change on screen. |
| `src/loaf.ts` | 462 | The loaf as 15 slices: its own mesh builder, round heels, crust and crumb maps drawn on canvases |

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | 2048 px map | Depth | One warm directional lamp, PCF soft |
| Scene | Canvas | `MeshStandardMaterial`, ACES tone map | The wide shot: draws all; a `RoomEnvironment` map lights the steel |
| Film: picture | Half-float target, 4x MSAA | The scene materials | A cut shot, 24 times a second: the scene, linear |
| Film: show | Canvas | `src/film.ts` OUT | Vignette, ACES, display colour, grain |

### Uniforms

None.

## Sound

None. The page passes `silent: true`.

## Access

The record in `toys.json` (`access`), checked from the code on 2026-11-30 (Tom: "yes", to bring it up to date). The 2026-11-29 record was from the MVP.

| Field | Value | Why |
|---|---|---|
| `flash` | `soft` | Large flashes exist: the white flash at each third of the bite in Manga panels and Side scroll, the impact frame, the freeze-frame grades. A cut makes at most three bite flashes, so never more than three in a second. The Ring's camera flashes are small. |
| `flashOn` | `input` | Every flash follows a press: the lay-in, the lever, Next. |
| `motor` | none | Next (Space) or the green button does every step; the drags (loaf, lever, tray) are loose and optional. |
| `colour` | `none` | Nothing depends on telling hues apart. |
| `sound` | `none` | The toy has no sound. |
| `motion` | `strong` | Hard cuts, camera shake, whip pans, a circling camera, a dolly zoom, fisheye. |
| `calm` | `false` | The site's Calm setting is not built yet (`docs/plans/access.md`). Reduced motion turns the cuts, specials and effects off. |

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio(w, h)` with the shell defaults |
| Slow-frame step | None |
| Idle | The loop stops when no tween, drag, lever spring, blade shake or crumb moves. The page has no ambient motion. |
| Reduced motion | No camera cuts, no slash finish, no speed lines; small, slow blade shake; a third of the crumbs; no clip overshoot |
| Start-up | Shell default; all geometry and textures build before the first frame |
| Measured | Not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.broodsnijder.cuts` | Camera cuts on or off |
| `stimming.broodsnijder.blur` | Motion blur in the cut shots, on or off |
| `stimming.broodsnijder.special` | Special cuts: `chance`, `always` or `never` |
| `stimming.broodsnijder.arrive` | Loaf arrival: `random` or an index 0 to 29 |
| `stimming.broodsnijder.anim` | Animation: `auto`, `cut:<finish>` or `special:<id>` |

The shell stores Quality.

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Library | MIT | `CREDITS.md` |

## Tests and QA

No test file. `?qa` sets `globalThis.__slicer` (`S`, `next`, `reset`, `run(sec)`, `skip(sec)`, `anim(v)`, `bread(id)`, `arrive(n)`, `raf`, `tweens`, `review.groups()`, `review.play(kind, id, laps)`); `run` steps and draws by hand when the pane throttles frames, `skip` steps with no draw.
The open work, a recipe per kind of change and the loop check: `docs/plans/broodsnijder.md`.
Checked on 2026-11-30: 22 full loops (six breads by auto, anime and saucer; tin and rye also by orbit and western), all complete, no errors.
Checked on 2026-11-29 in the in-app pane at 1008 x 752: the loop by pointer and by Space, Reset, a clean console but for the favicon, zero frame requests at rest.
Checked on 2026-12-06 under `?review&qa`: all 134 cuts through `__slicer.review.play(kind, id, 1)`, each `'done'` at its stage end and back at rest; a second pick and a reset each stop a play and clear its picks; no errors; `raf` and `tweens` 0 after. Marks, notes and Copy checked by hand.
Not checked: reduced motion live (the pane cannot emulate it; the code paths are read only), a real device, a visible-pane frame rate.

## Known issues

- `shared/favicons/broodsnijder.png` is missing, so each load logs one 404. The favicon tool needs Playwright; it waits for Tom.
- The Lab tile is a static icon (`stimming-l6lp`); it has no hover motion.
- The shell blocks phones for every toy (`stimming-k6aj`), so no phone layout is checked.
- The loaf hop into the cradle can pass through the blade frame.
- A dragged loaf can pass through the machine.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | None |
| Plans | None |
| Version | 1.5 |
