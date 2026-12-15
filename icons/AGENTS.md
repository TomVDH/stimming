# icons/

Workbench for menu icons. The live icons are modules in `shared/menu/icons/`, one per toy (`docs/menu.md`, Menu icons).

## Before any icon work

- Look at icons in the desk's Icon tab (`accesslab/?tab=icons`) over the local server. The sheet page (`icons/sheet.html`) is retired (Tom, 2026-12-12) and redirects there; its `GALLERY` stays as data.
- Look at the main-shelf icons first. Prism, Fidget board and Heat putty are the reference.
- Icon work happens per toy, in that toy's own chat. Tom starts those chats.
- Generate no icon until the toy's round is in `GALLERY` and `icons/rounds.json`.
- Tom's verdicts live in `icons/picks.json`. In the Icon tab a card's actions mark keep and cut (the shared `stimming.icons.*` keys). A cut is Tom's no for that icon.

## The standard

A toy has at most three icons:

| Icon | What it is |
|---|---|
| Current | The icon on the menu today. |
| Shaded object (A) | The toy's object in full colour: glossy, in the toy's colours, with the shared light (a rim and a soft top-left glint), free on the menu ground. |
| Isometric block (D) | The object stands on a block, or is the block, at 30 degrees: light top, mid left face, dark right face, rim on the top edges. |

- Draw no other style: no stencil, no single-weight line, no abstract mark.
- One bold object fills the box. Body: one gradient, then the same shape with the shared `lit`, then a `rim` line 2 wide.
- Details are few, flat and bold. No dark outlines, thin lines, tiny parts or sparkle. No frame by default.
- Never a two-tone hard offset shadow. A soft halo is fine.
- Every icon reacts to the pointer (enter, move, leave), shows at 128 and 64, and fills 110 of the 128 box on its long side.
- Every icon on the sheet stays live. Never swap a live icon for a still copy.

## Files

- A round is one gallery, `icons/spike-<toy>-<n>.html`, with three cards: Current, A and D. Then add the toy to the sheet's `GALLERY` table.
- A gallery's emblems come from its own data URIs. A cut emblem without one comes from `icons/archive/emblems/`.
- A new round joins the toy's `GALLERY` list, oldest first. Earlier rounds stay on the sheet under the newest, for the vote (Tom, 2026-11-23). A mark names its round.
- An emblem name that is taken by an earlier round gets the round number: `<toy><n>-a.svg`.
- Emblems: `icons/spike/emblems/<toy>-a.svg` and `<toy>-d.svg`. The gallery also carries each as a data URI.
- Older galleries keep B, C and E cards for reference; the sheet hides them.
- Cut directions go to `icons/archive/` (`cut.json`, `emblems/`). Leave that folder out of context unless Tom asks.
- Unchosen icons of a picked toy go to `icons/archive/unchosen.json`, one flat list; each keeps its name (Tom, 2026-12-12). `icons/archive/index.html` shows them live; `?toy=<id>` keeps one toy. A toy with no pick keeps its rounds. Rebuild the list with `tools/iconarchive.mjs` after a pick or a new round.
- `icons/index.html` is an unlinked page of old directions. The spheres are rejected.

## Intro emblem

`shared/emblems/<toy>.svg` is the intro's luminance mask: white shows the toy's accent, grey shows it faded, black is a hole. On the white flash it shows inverted (Tom approved this rule, 2026-12-14).

- Tones: black cuts and at most three greys: `#fff` subject, `#a8a8a8` second face, `#6e6e6e` base or shadow. No gradient, opacity or glow. At most 10% of the lit area is darker than `#606060`.
- Solid: at least 50% of the lit area is `#fff`. The subject is white; the base is grey.
- Size: the long side fills 80 to 95% of the box. The lit area covers 18 to 60% of the box.
- Detail, on a 128 box: strokes 5 or more, gaps 4 or more, dots 8 or more across, at most about 12 repeated parts. Under 8% of the lit area is thinner than 3 px at 96 px.
- Subject: one, readable as a silhouette. Check it in accent on dark at 150 and 56 px, and inverted on white.
