---
# stimming-cice
title: 'Access support flag per toy: none, partial, full'
status: todo
type: feature
created_at: 2026-12-14T05:25:52Z
updated_at: 2026-12-14T05:25:52Z
---

Tom, 2026-12-13: "new global flag for toys -- if access settings or calm mode isnt seen thru it carries flag of three accessbility -> none, partial, full. if anything other than full -- the accessbility dropdown is hidden in the menu, if partial, then it's on the dev menu instead"

## Meaning
- full: the toy honours both Access (reduced motion, motionChosen) and Calm (calm/onCalm). Accessibility group shows in Settings, as today.
- partial: it honours one, or only some of either. Group moves from Settings to the Dev sheet (?dev).
- none: it honours neither. Group is hidden.

## Facts found
- Group lives in shared/signal.ts (Accessibility head, rows Access and Calm).
- toys.json already has an "access" object (warning categories) on 201 toys; the new flag needs its own key, proposed "a11y": "none" | "partial" | "full".
- Only about 6 toy folders read calm()/onCalm today, so most toys will be partial or none.

## Checklist
- [x] Tom's yes (his words above; shared/ + toys.json edit)
- [ ] Audit every main and Slate toy: does it read Access (reduced motion / motionChosen) and Calm? Record per toy in a table in this bean
- [ ] Add a11y to toys.json (byte-exact; mixed line endings)
- [ ] shared/signal.ts: Settings shows the group only for full; Dev sheet shows it for partial; none hides it. Absent flag = none
- [ ] Accesslab desk shows the flag per toy
- [ ] Docs: docs/plans/access.md, toys.json schema note, shared/AGENTS.md
- [ ] Tom's look in the pane on one toy of each kind
