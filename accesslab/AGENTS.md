# accesslab/

Eight workbench pages, `noindex`. Plan: `docs/plans/access.md`. Bean: `stimming-9ex4`.

| Page | What |
|---|---|
| `index.html` | The toy desk: one toy at a time; Feedback, Icon, Intro and Share tabs; Signal and the YAML open from More |
| `access.html` | The access kit: glyphs, tech tags, tiles, ColorSym |
| `type.html` | Font Forge: pairs, Writing and Machine fonts ranked by measured match, options; the stage is `type-specimen.html` (every text part) or `type-sandbox.html` (Star Chart, Pop field) |
| `roles.html` | Text roles: `shared/type.css` on a dark sky and a bright star, with the role table |
| `signal.html` | The Signal Stim kitchen sink. It shows in the desk's Signal tab, in a frame (`?embed`), one view at a time (`?view=`); a bare visit goes to `./?tab=signal`. `?load=light` or `heavy` swaps the spec (heavy copies Prism's load); `?open=choice`, `tray`, `settings`, `how` or `dev` holds one menu open; |
| `nudge.html` | Nudge lab: a toy selector (Main and Slate toys only) runs the toy live in the stage (or a backdrop with a stand-in bar), so nudges show over real play; the knobs scroll on the right: Export first (the toys.json line and the style rule, with Copy), then Line, Shortcodes (every key, gesture and icon word with its drawing), Timing, Style, Toys; type an input word and a line, Show plays it; hold (Stay keeps the line up), box (Flash or Hold), icon presets, lines of growing length, stage colour, and every toy's `toys.json` nudges. Tuning knobs restyle the line live: font (Slab or B612), weight, case, size, tracking, edge, glyph gap, height, keycap variant; the CSS box gives the rule to keep. The bench gets a nudge view later (Tom, 2026-12-13) |
| `slowtv.html` | Slow TV lab: a stand-in loop runs `shared/slowtv.ts` at x60 (or x10, x1), with Jump to calm, Jump to sleep, a readout of state, clock and sound factor, and the notice at every calm. Bean `stimming-ry2h` |
| `keycaps.html` | Keycap contact sheet: the reference for the shared keycap family (`shared/keycaps.js`, `DESIGN.md` Keycaps). Every cell comes from `inputHTML`, as How to play draws it. Variant (Raised, Outline), backdrop (dark, light, art), and centre guides. Keys, then pointer words in Mouse and Touch columns. |

- The desk is a template. Read `TEMPLATE.md` before you add a panel or reuse it.
- `desk.config.js` is the only project file the core reads. A new panel is a new file in `panels/`.
- Votes and drafts live in shared keys: the icon sheet's, and `stimming.inventory.<id>` from the retired inventorylab. Keep their formats.
- Refresh the data with `node tools/hubdata.mjs` when a toy folder or a renderer changes.
- The Icon tab shows a picked toy's Now and its pick only; its other icons sit in the icon archive (`icons/archive/`). A toy with no pick shows every round.
- `share-card.js` draws a toy's 1200 x 630 share card; the Share tab and `docs/qa/share-cards/preview.html` use it.
- Check in the in-app browser pane at <http://localhost:8000/accesslab/>.
- `?` opens the desk's keys sheet; ←/→, `/` and Esc work on every lab.
- Controls are the real Signal Stim `sg-` parts from `shared/signal.css`, 44 px tall, inside `.sg-ui`. Never a hand copy (`DESIGN.md`, The Lab Voice Rule).
