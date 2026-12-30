# `menu/`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Signal Dial (`dial.js`, `dial.css`), the live main menu.
- Menu icons: `icons/`, one module per toy, drawn by `icons-menu.js`; `icons/mount.js` draws one on any page; `icons/static/` holds each icon at rest as SVG, from `tools/iconstatic.mjs`.
- Legacy Clock files (`clock.js`, `clock.css`, `tube.js`, `mesh.js`) are parked.
- Rules: `docs/menu.md`.
