# Toy annex

Status: active, in the shell · Bean: `stimming-z0il`

The annex is the page under a toy's stage. It replaces the parked `section.about`.
Workbench: the shell annex on each toy page (`section.about`, `shared/annex.js`); the toy desk's Annex tab was retired (2026-12-01). `annexlab/` is retired (Tom, 2026-12-06); it redirects to the desk.
Tom's transition pick, for now: W · Flash wave (2026-11-30). His first pick was H · Flash cut (2026-11-16). Recede, Drum and Tide are scrapped (2026-11-27). Placard and Lead figure stay parked on the tab.
Transition and title are two free choices on the tab: every title works under every transition (Tom, 2026-11-29). The full-screen Signal bar picks both.
S · Switch off (Tom: keep it, 2026-11-29): the live picture squeezes to a bright line at mid height, the line shrinks to a dot, the dot runs to the place of the title's emblem and goes out; then the title lands in the flash beats. M · Monogram was tried and dropped the same day: too plain.
W · Flash wave (Tom: keep it, 2026-11-29): square tiles cut the live picture to dark from the foot up, each white for two film frames first. The tiles under the toy's emblem go last and hold the toy's ink; then the title lands in the flash beats.
Title 4 · Intro, again (Tom: keep it, 2026-11-29): the Signal intro's flash box lands at the column's centre with the dark emblem, drops away as the emblem takes the toy's ink, and the emblem steps to its place left of the name. The name is slab caps, as in the intro. 25 film frames.
Title 5 · Cut-out (Tom: keep it, 2026-11-29): a white block across the column; the emblem and the name are cut out of it in dark slab caps, and the name is sized to span the block. It lands solid white and oversize, snaps to size, and the cut comes five frames later. A band, not a card: the 2026-11-16 ruling against a full white card still stands.
Tom's title pick: Intro, again (2026-11-30). The part index under the title is gone: Tom called it trite. Five layouts of the annex page itself are next.
Page is a third free pick on the tab: how the parts under the title are laid out. 0 · Rail is the old one (a heading rail and a reading column). 1 · Reel (Tom: keep, 2026-11-30): one part per screen, each a numbered film frame (F1 to F5) with a very large heading that lands in the flash box. Plate (facts and parts on a four-column spec grid) was tried and dropped the same day; Tom: generic, not personable. Broadside, Margin and Log were of the same family and are not built. Lead lines (each part opens with its first sentence, large) was tried and dropped too; Tom: generic and not very personable. The page layouts stop here: Rail and Reel stay on the tab.
The series spot (Tom, 2026-11-30): the series icon and the series name in slab caps are the last line of every title, under the motto, and cut in last in the title's beats (Tom: "this goes below").
The testing ground (Tom, 2026-11-30): Pop field. `pop/annex.json` is a full dummy annex: two idea paragraphs, four making-of paragraphs, three credit rows and six notes. It is test copy; Tom has approved no word of it, and its `dummy` field says so.
The bare annex (Tom, 2026-11-30): a toy with no `annex.json` shows the title, then one line, "Musings are always around the corner somewhere....", then the footer. No parts, no Also try. Every toy gets this page.
The shell port (Tom: "Yes, port it", 2026-11-30; bean `stimming-1aqq`): `shared/annex.js` and `shared/annex.css` build the annex in each toy page's `section.about`. `initPage` loads it for every page with a bar. The settings are the same for all toys: Flash wave, Intro, again, the series line, the one line. The shell is now the source of truth; the Annex tab is the older trial bench.
In the shell the wave covers the whole window and the stage holds its place under it. The emblem's tiles go last, as a coarse picture in the toy's ink at the window's centre. During the final fifth of the scroll that picture sharpens through four levels (the coarse picture, then each tile split in 2, 4, then 8 a side), and the real emblem takes over at the same place and size (Tom, 2026-11-30: gradual, not a jump). The emblem then sits in the flash box for six frames, takes the ink, and steps to its place left of the name. Once it has landed (0.8 s), the toy's live menu icon takes its place (Tom, 2026-11-30), drawn by `shared/menu/icons/mount.js` and live under the pointer; a toy with no icon module keeps the flat emblem. While the annex holds the toy's frames, the icon's frames pass while the pointer is on it and for 2 s after. When the annex shows, the stage leaves its hold, so a toy that watches its own visibility stops.
Reduced motion: no wave and no hold; the annex is a plain part of the page. The foot carries the site's Access switch (`shared/motion.js`; Tom, 2026-12-06): a visitor's own choice, stored as `stimming.access`. On, it opens the pre-play gates, and every page reads reduced motion as if the system had asked. The menu's footer carries the same switch. It reads Access with the universal access figure, then a 1/0 switch whose lit digit is the state: 0 is off, the default.
The title's stack (Tom, 2026-11-30): the emblem has one fixed size (`--ib`) and spans both names. The names take their sizes from it (the English name 0.54 of it, the Flemish name 0.2), with almost no air between them, so the emblem's drawing is as tall as the two names together and the emblem can be large. The Flemish name is in the same slab face, grey, with its sound beside it. A name too long for its line shrinks to fit; it never grows past the emblem's measure (an earlier grow-to-fill rule, from another session on Tom's word, is gone on his later word: "be more wise with how large you display the english"). The tech line is built but off (Tom, 2026-11-30: "take off the tech badge or row"; `SHOW_TECH` in `shared/annex.js`). When on, it stands under the names at the left gutter: the house tech tag, drawn as in the intro (a filled keycap for what runs now; off for now on Tom's word, `SHOW_TAG` in `shared/annex.js`), then the names of what the toy is built on, in slab caps parted by slashes: the renderer from `toys.json`, `Tone.js` for a toy with sound, and the toy's entries in the credits page's Code libraries section. No pills, no icons.
The top row holds `Back to toy`. The aside stands at the right gutter with its top on the title's top edge (Tom, 2026-11-30): the series first, as the page's rubric, its name in slab caps with its icon, large; the motto under it, small. Under 720 px the aside stacks at the left.
A divider parts the title block from the content, and the song strip sits under it (Tom, 2026-11-30). The divider's line is hidden for now (Tom, 2026-11-30: "get rid of this divider line for now"); its space stays. When shown, it is the same dotted line as the ledger's leaders, across the page, with equal space above and under it (Tom, 2026-11-30; it was a fading hairline first, his pick of four that day). Captures of the first four: `docs/qa/annex/`.
The white flash boxes in the title's entrance are back on (Tom, 2026-11-30, after a pause the same day): the emblem lands in the box, the name flashes, and each line wipes in on its beat. `FLASH` in `shared/annex.js` turns them off. Every part below the title waits for the title to land. The parts in view at that moment enter as Star Chart's article lines do (Tom, 2026-11-30): each is a white bar for three frames, then its text, one part every three frames. An article enters part by part. The parts below the fold get no flash (Tom, 2026-11-30: the flashes are a lot, mind epilepsy): each comes in out of the menu's old grainy blur, at 30 fps, once its top passes the view's foot. With reduced motion every part shows at once. The page holds still from the annex's arrival until the title and the parts in view have entered (Tom, 2026-11-30: no scrolling past the transition); the root stops scrolling and keeps its gutter, and a safety timer lets go after 8 s. The content's headings are Iosevka Term Slab in mixed case, not caps (Tom, 2026-11-30). Later, maybe: soften the flash at full resolution after the pixel crush.
The toy is held while the annex is open (Tom, 2026-11-30). When the annex shows, the shell stops every frame the toy asks for, suspends every audio context the page made (`shared/stim.js` keeps a list) and pauses any audio or video element. A blur covers the stage, with no darkening, and one `Resume` control in the bar's voice (Tom, 2026-11-30: relabelled from Play); the bar hides. A click on the stage resumes the toy where it stopped, with no reload (Tom, 2026-11-30: a reload broke the song preview): the frames it asked for while held run on, its audio contexts resume, and any audio or video it played plays on. The song preview is not on the page, so the hold never stops it. The toy is held again each time the annex is reached. With reduced motion the toy is held once its stage has left the screen. Not held: a toy that runs on timers rather than animation frames.
The transition plays once for each page load (Tom, 2026-11-30). The bar's About key walks the page down at a steady pace, about 1.4 s for the full travel, so the wave and the emblem's scroll-driven sharpening run their whole course. A direct jump to the annex keeps the timed sharpening fallback, eight frames at each level. A wheel, a touch or a key during the walk hands the page back. Reduced motion jumps straight down. The emblem grows and shrinks by its own box, not by a CSS scale, so it is drawn sharp at every step. After the annex has opened, the page scrolls plainly both ways: no wave on the way back to the toy, no landing on the way down again. The music keeps playing when the visitor goes back to the toy.
The shell's layout is wide and holds two gutters (Tom, 2026-11-30: more horizontality; gutter alignment). Everything starts at the left gutter and ends at the right one. From the top: `Back to toy` in slab caps with an up arrow in the toy's ink (no pill; a pointer turns it into the flash box); the emblem and the name; one row with the Flemish name, the motto and, at the right gutter, the series name in slab caps with its icon (`shared/series/shots.js`), the icons' first showing; the one line; the foot. The title is one row: the icon, the two names in one column, the right column at the names' height, every size following the icon's measure. The title's two sides share a top line and a bottom line (Tom, 2026-11-30): the name and the series start level, and the Flemish name and the motto's last line stand on one baseline. The annex keeps the page's 8 px gutter at the left, the right and the foot, so its two bottom corners are rounded, 18 px, as the stage's are (Tom, 2026-11-30). A fleuron stands centred between the last part and the foot (Tom, 2026-11-30). It is the page's glyph, the same one the way back shows at the stage's top (`shared/glyphs.js`, one of twenty-three, picked per load). A pointer steps it through other glyphs, one every 0.9 s, in the toy's ink; it returns to the page's glyph on leave. With reduced motion it stays. The radius morph it had first is gone. A row of five shapes, an asterism, the toy's emblem between hairlines and a floral heart were tried first and are gone. The foot's controls have Bar v3's control size, 44 px tall with 13 px at each side, as every control in the project (Tom, 2026-11-30), and the foot's words stand on its bottom line, level with the chip's foot. The foot is the menu's footer, laid out as on the main page: at the left gutter the Stimmings wordmark (the shell's own mark, a link to the menu; Tom, 2026-11-30) over the licence line (copyleft 2026, GPL-3.0, Attributions; the AI note stays off the annex: Tom, 2026-11-30) and the maker's chip at the right, as on the dial: outlined at rest; a pointer lights it and brings the words "yet another... onnøzelaer concoction.".
The page cannot scroll to the annex until the intro has gone (Tom, 2026-11-30): the annex has no box while `.intro` is in the page.
The menu's rainbow cloud rises from the annex's foot, for now (Tom, 2026-11-30). The shader is not copied: `shared/annex.js` reads `FOOT_MESH_FS` out of `shared/menu/dial.js` when the annex first opens. It draws one frame, moves for 2.6 s after a pointer move, and stops when the annex closes. A rename of that constant in `dial.js` drops the cloud, with no error.
The one line is one of 20 (Tom, 2026-11-30): about musings and small backstories that arrive sometimes, sometimes soon, but not yet. A page picks one at random, and a new one each time the annex opens. Tom's own line is the first. The list is `LINES` in `shared/annex.js`.
Attributions per toy (Tom, 2026-11-30; hidden for a while the same day, then back on trial on his word: `SHOW_ATTR` in `shared/annex.js` is true, and false hides it): under the one line, each annex lists the outside work that toy uses under a small slab caps heading in the toy's ink, the same size and voice as the song strip's label (14 px; Tom, 2026-11-30). The list is not a second copy: when the annex first opens, `shared/annex.js` reads `credits/index.html` and takes each `article.cr` whose `Used in` list names the toy. A row that says `Most 3D toys`, `Toys with sound` or `Every page` is general and stays on the credits page only. A toy with no row shows no list. The list is a ledger across the page (Tom's pick of three, 2026-11-30): each row has the name with its version beside it, a dotted leader, the owner, and, on a second line under the owner, the licence (Tom, 2026-11-30). The credits page takes the same row. The version is the first version number in the entry's note on the credits page; the owner is its `by` line. A run of names and a one-line sentence were tried and are gone, with the `?attr=` switch. Captures: `docs/qa/annex/`. So a toy's list is right only when the credits page names that toy in `Used in`, spelled as in `toys.json`.
The music (Tom, 2026-11-30): up to four pieces to play beside the toy, in the title block under the series. Store them in the toy's `annex.json` as `pairings`, in display order, with `title`, `artist`, and optional `spotify`, `apple`, and `youtube` links. The shell still reads the earlier single `pairing` object. Only `title` and `artist` must be there; a missing link becomes a search for the piece on that service. The song controls cycle through the list and wrap at either end.
- It is a strip under the divider, at the left gutter, all in Iosevka slab caps at one size, 12 px (Tom, 2026-11-30: a different layout, with a wave, Signal style). On top stands a label in the toy's ink, one of 25 picked at random, such as "Thought this was a fitting song", "Made me think of this", "Somehow connected" (Tom, 2026-11-30; the first three are his, the list is `TUNES` in `shared/annex.js`). Under the label, from the left: the album cover as a small square tile; the piece and the artist; under that `Play`, a wave of 56 bars, and the three links as the services' own marks (Spotify, Apple Music, YouTube; Simple Icons, CC0; Tom, 2026-11-30: icons, not words). Each mark has its name as a label for screen readers and as a tooltip. A click on Spotify or Apple Music tries the service's own app first (`spotify:`; `music://` on Apple machines) and opens the web page in a new tab if no app takes the window's focus within 0.9 s (Tom, 2026-11-30). A click with a modifier key goes straight to the web page. YouTube has no desktop app, so it is always the web page. There is no "Pairs well with" label: Tom threw the phrase out.
- The wave is drawn, not measured: its bars come from the title and artist, so a piece always gets the same wave. The played part of the wave takes the toy's ink.
- The cover and the preview need an Apple Music song link in `apple` (one with `?i=<song id>`). When the annex first opens, the page asks Apple's public lookup (`itunes.apple.com/lookup`) for that id and gets the cover and a 30 second preview. The cover loads from Apple's servers; no cover is kept in the repo.
- `Play` is the page's own control in the Signal voice: slab caps in the toy's ink, white on a pointer, the ink fill while it plays. Sound starts only on a click, and goes on when the visitor scrolls back to the toy.
- The shell reads `annex.json` when the annex first opens; a toy with no file gets a 404 in the console and no block. A toy with no piece shows nothing at all (Tom, 2026-11-30). The pieces are Tom's picks only; Claude's suggestions are off the table. So far: Leaky condo, "The Faucets Are Dripping" (Malvina Reynolds); Pop field, "Soda Popinski" (Javelin); Rose window, "Tan m'abelis" (Ensemble Céladon, Paulin Bündgen and Clara Coutouly); Star Chart, "Heat Death" (Kodomo).
- Placeholder articles (Tom, 2026-11-30, built in the Border Run session, handed to this annex work): `?lorem` on five toys (Train Ride essay, Star Chart photo essay, Pin art build log, Frietkot interview, Subway field notes, 600 to 710 words each) fills the annex with a seeded lorem article and stills, from `shared/annex-lorem.js` (bean `stimming-wx2h`). Tom: "we will scrap all of this later": to scrap, delete that file and its two lines in `shared/annex.js`.
- Dev unlock (bean `stimming-79z5`): five clicks on the emblem (`.ax-badge`) within 2 s toggle `?dev` and reload so the shell and `?dev`-reading toys all see it. A brief flash mark plays on the fifth click unless reduced motion is set; five clicks again or the Dev popover's `Exit dev` row reloads without `?dev`.
Content parts ship through `shared/annex-content.js`: Pop field uses legacy paragraphs, and Star Chart has a Markdown draft with its toy still. Not in the shell yet: Also try.
Open (Tom, 2026-11-30): the lab needs a real clean-up later, possibly outside the toy desk.
In full screen the lab bar shows for 2.5 s, then leaves; the pointer at the top edge calls it back. Keys 1 to 4, R and Esc act while it is away.
Bar v2 rule 4 now reads: the page scrolls past the stage only into the annex, never sideways (Tom, 2026-11-09).

## Content standard (Tom: "Yes, write it", 2026-11-30)

This section replaces the `idea`, `how` and `tech` fields in the Data section below. The shell reads `body`, `markdown` and the legacy paragraph arrays.

Each toy keeps its content in `<id>/annex.json`.

| Field | Holds | Rules |
|---|---|---|
| No field | The intro | The intro is the menu quip from `toys.json` (Tom: "Reuse menu quip", 2026-11-30). `annex.json` holds no second copy. |
| `body` | Free-form blocks, in order | Block types: `p` (paragraph), `h` (small heading), `img` (`src`, `alt`, `caption`), `quote` (`text`, `by`), `columns` (up to four arrays of blocks). Open: a `loop` block (a short muted video). |
| `markdown` | Markdown instead of `body` | Headings, paragraphs, images, quotes, lists, links, emphasis and inline code. |
| `columns` | Optional flowed column count | One to four columns on wide screens, one on phones. Explicit `columns` blocks use a responsive grid instead. |
| `pairings` | Up to four songs, in cycle order | `title` and `artist` are required; service links are optional. The old `pairing` object still works. Tom's picks only. |
| `notes` | The change log | Open: keep or drop. |
| Credits | Not in this file | The credits page stays the one source. |

```json
{
  "body": [
    { "p": "A paragraph." },
    { "h": "A small heading" },
    { "img": "annex/desk.webp", "alt": "What the picture shows.", "caption": "Optional." },
    { "quote": "A line someone said.", "by": "Who said it" }
  ],
  "pairings": [
    { "title": "", "artist": "", "apple": "" }
  ]
}
```

Rules for the body:

1. Images live in `<id>/annex/` as WebP, each under about 300 KB. They count toward the toy's size budget (AGENTS.md rule 12). Every image has `alt`; `caption` is optional. The source `still` uses `shared/stills/<id>.webp`; Pop field's mock article uses this as its placeholder image.
2. Length: about 150 to 400 words. An empty body keeps the random one line.
3. Voice: plain, first person, no marketing. Only Tom's words go live. A draft carries `"dummy": true`, as on Pop field.
4. Order on the page: title, intro (the menu quip), song, body, attributions, foot.

## Round 1 directions (closed)

| | Transition | Annex layout | Cost |
|---|---|---|---|
| A · Recede | The stage is fixed. It scales to 0.86 and dims. The annex rises over it as a sheet. A 12 px lip with a handle peeks under the stage. | Title block, then a main column (How it works, Controls, Notes) and a side rail (Facts, Made with, Credits). Also try. Footer. | The bottom corners rise 12 px for the lip. |
| B · Dock | The stage scrolls away. Its picture sinks slower than the page. The logo and `/ NAME` stay and become a header with "Back to Glass". | A gallery label: a sticky left column (title, facts, made with) and a reading column (How it works, Controls, Notes, Credits, Also try). | A second fixed element over the stage. |
| C · Cut | The stage scrolls away and snaps (proximity). A rule and the title wipe in as a flash box, as in the intro. | A spec sheet (Dutch, IPA, shelf, build, sound, made with, version) beside How it works and Controls. A version log, numbered credits, four "More" tiles. | Snap feels heavy on a long annex. |

All three:
- Corners fade in the first quarter of the scroll. The key strip fades first.
- One progress value drives every effect: the stage leaving view, 0 to 1. Native CSS uses a view timeline on the scene (`exit` range). The fallback writes `--p` from `scrollY`; a paused animation seeks to it.
- The toy stops when the stage leaves view: `whenVisible(scene, fn)`. For A, observe the scene block, not the fixed stage; the fixed stage never leaves view.
- Reduced motion: no fixed stage, no dock, no snap, no animation. A plain scroll.

## Order and weight

Proposed order: title block, how it works, controls, notes, credits, related, footer.
The title block carries the most weight. Facts and credits are small type.
Notes show the last three, with "Show all N notes".

## Data

The content fields here (`idea`, `how`, `tech`) are replaced by the Content standard above.

| Field | Source | Feeds |
|---|---|---|
| `name`, `nl`, `ipa`, `tag`, `tagNl` | `toys.json` | Title block |
| `number`, `sub` | `toys.json` | Facts: number, shelf |
| `sound` | `toys.json` | Facts: sound |
| `emblem` | `toys.json` | Related tiles |
| `related` (new, optional) | `toys.json` | Also try. Without it, take the shelf neighbours. |
| Controls | The `bar` spec given to `initPage` | Controls recap. No second copy of the data. |
| `idea`, `how`, `tech`, `credits`, `notes` | `<id>/annex.json` | The idea, making of, made with, credits, notes |

`<id>/annex.json`, one file per toy:

```json
{
  "idea": ["Why the toy exists, in one paragraph."],
  "how": ["Paragraph one.", "Paragraph two."],
  "tech": ["three", "tone", "gsap", "culori"],
  "credits": [
    { "label": "Breaking glass", "text": "Recorded shot", "licence": "" }
  ],
  "notes": [
    { "date": "2026-11-09", "kind": "change", "title": "Moved to the corners bar", "text": "The pane choice sits top left." }
  ]
}
```

- `tech` holds library keys. `shared/credits.json` (new) holds each library's name, version, licence and URL once. Fonts are in it too.
- `credits` holds the toy's own sources (`label`, `text`, optional `licence`); the table adds the library rows after them: recorded sounds, data, images. Examples: Glass's recorded shot, Window seat's NASA Black Marble lights.
- `notes.kind` is `change` or `version`. Sign-offs stay off the page (Tom, 2026-11-09); `data-done` stays internal.
- With no `annex.json`, the annex shows the title block, the one line and the footer only.
- The shell fetches `annex.json` once the visitor scrolls near the annex, not at load.

## Round 2 (2026-11-16)

Tom asked for more iterations and an Awwwards-level transition. Status: closed; Tom picked H · Flash cut.
Lab: `annexlab/round2.html` (noindex; retired 2026-12-06, in git history). `?d=a|d|e|f` picks a direction; keys 1 to 4 switch. `?rm=1` shows reduced motion. `?y=0.5` scrolls half the travel.
Round 2 has the shell's own look and the live Glass toy in a frame. Round 1 was a grayscale wireframe.

| | Transition | The cue under the stage | Risk |
|---|---|---|---|
| A · Recede | Tom's pick of round 1, as the baseline. The fixed stage shrinks to 0.86 and dims; the zone rises as a sheet. | A 14 px lip with a handle. | The quietest of the four. |
| D · Drum | The toy and the zone are two faces of one drum. The stage tips back about its bottom edge; the zone turns up to the visitor. | An 18 px edge with a chevron. | Text moves in perspective for one screen of scroll. |
| E · Placard | The toy's label is a bar in the toy's accent: number, name, Flemish name, `Read`. It rides up with the scroll and docks as the header. Docked, it settles to dark with accent ink, the four parts and `Play`. | The 46 px placard itself. | The tallest cue: the bottom corners rise 46 px. |
| F · Tide | The menu's Wave divider is the edge of the zone, in the series colour. It swells mid-way and floods up over the fixed, dimmed stage. | A 30 px wave line with the series icon and `About Glass` in its gap. | The path redraws on each scroll frame. |

All four:
- One value drives each effect: `--p`, 0 at the toy and 1 at the content zone. The lab writes it from `scrollY`.
- The cue is a button. A click scrolls into the zone.
- A way back always shows: a `Glass` chip top left (A, D, F) or `Play` in the placard (E). The footer has `Back to Glass`.
- The toy's own corners fade in the first quarter of the travel.
- Reduced motion: a plain scroll.

### Tom's pick: H · Flash cut (2026-11-16)

Two more directions came after the first four: G · Lead figure (the stage shrinks into the article's first picture) and H · Flash cut.
Tom picked H and parked the rest. The lab opens on H; the parked directions stay on the switch.

H · Flash cut:
- The stage stays fixed and dims to 0.62. The zone rises over it as a dark sheet.
- At rest the toy fills the whole screen, with 18 px round corners (Tom, 2026-11-16: the full toy). The cue takes no room: one quiet hint floats on the toy, bottom centre, the word `About` and a small chevron. It fades in the first fifth of the travel. No line, no border, no lip (Tom, 2026-11-16: a hard border is ugly, in every direction).
- The toy's key strip rises 22 px, so the hint has the bottom edge to itself. The shell build must measure this collision.
- The title block lands in the intro's beats at 30 fps: lead 3 frames, the big logo box 3, the logo box and the name box at size 11, then rest. Each small line then cuts in: hidden, two frames inverted, rest.
- Down the page each part heading cuts in the same way.
- The title block has the Signal intro's voice: the emblem in the toy's ink, Gabarito 800 for the name, B612 for the small lines.
- Tom's ruling: the rhythm of the flashes and the size flashes belong here; a full white card on a dark site does not. The first build of H was a white panel in difference blend; it is gone.

Title block layouts, first set (Stack, Poster, Ledger, Centre, Side): Tom rejected all five on 2026-11-16. His reasons: too ordinary, and the wrong ingredients. His lead: the emblem.

Second set, `?v=a..d`, keys 1 to 4. The emblem leads in each. The block holds the emblem, both names with IPA, and the motto; the facts (number, series, build, sound) sit with the credits.

| | Layout |
|---|---|
| 1 · Window | The emblem is a hole in the sheet. The toy plays on behind it, and the hole moves over the toy as the page scrolls. The names sit under it. |
| 2 · Giant | The emblem is up to 600 px and runs off the left edge. It leans to the pointer. The names stand at its lower right. |
| 3 · Echo | The emblem repeats four times at falling sizes and strengths. On landing the flash runs down the row. |
| 4 · Orbit | Both names run in a ring round the emblem, in the slab face. The ring turns with the scroll. All centred. |

Tom rejected this set too (2026-11-16): "all are so trite". Giant, Echo and Orbit are scrapped (2026-11-27); Window stays on the tab only as the rejected baseline. The title block is open. The closed bean `stimming-465y` holds the old handoff: every ruling, every verdict and the advice for the next try.

Test sheet (retired 2026-12-06, in git history): `annexlab/sheet.html` showed every transition and layout live, one card each, with Tom's verdict.

Open (Tom, 2026-11-16): the border between the toy and the content must fit each toy, not only the shell. The content comes after the layout pick.

### The content kit

One kit for every toy, in this order (Tom, 2026-11-16: making-of, idea, notes, attribution).

| Part | Holds |
|---|---|
| Title block | Name, Flemish name and IPA, motto in both languages; facts (number, series, build, sound) from `toys.json` and `series.json`. |
| The idea | A heading of its own, prose, one drawn figure. |
| Making of | Prose, a pass table, picture blocks: wide (both columns) and pair. |
| Notes | A dated log, newest first. Three show; a button opens the rest. |
| Credits | A table: part, source, licence. |
| Also try | Three toys by emblem. |

A part has its heading in a left rail and its matter in a reading column of 66 characters. Under 900 px the rail goes on top.
The project has no stills yet, so the tab shows no picture blocks (Tom, 2026-11-29: the empty slots went).
The shell's annex (`shared/annex.js`, `section.about`) reads `toys.json` and `<id>/annex.json`: `idea` feeds The idea, `how` feeds Making of, `notes` feed Notes, `credits` head the Credits table. The desk's Feedback tab composes that Markdown per toy; Save annex.json writes it to `<id>/annex.json` through the dev server, and a commit publishes it. Save toy JSON keeps an unsaved draft in the record's `annex` area; `apply-inventory` merges that. Pilot: Train Ride; test copy: Pop field. Glass has no `annex.json`; its draft copy stays in the panel.

### Structures not built

The dice dealt three of seven structures. The other four wait for a new deal:
Lead figure (the stage shrinks into the article's first picture), Flash cut (the intro's flash box wipes over the stage), Mini-player (the stage docks in a corner as a small live tile), Tab stack (each part is a sheet with its own tab on the lip).
