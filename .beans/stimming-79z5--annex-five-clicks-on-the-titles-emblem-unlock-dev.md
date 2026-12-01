---
# stimming-79z5
title: 'Annex: five clicks on the title''s emblem unlock dev mode'
status: todo
type: task
created_at: 2026-11-30T10:54:59Z
updated_at: 2026-11-30T10:54:59Z
---

Tom, 2026-11-30: five clicks on the emblem in the annex's title block unlock dev mode. Open: Tom's pick of the two ways.

Facts found (2026-11-30):
- Dev mode is read once from the address (?dev) at load. The shell builds the Dev button only then (shared/stim.js:906, shared/signal.js:471).
- 16 toys also read ?dev in their own code at start for their own dev extras.

Way 1, reload into dev (Claude's suggestion): the fifth click adds ?dev to the address and reloads at the toy. Every toy and the shell see it. The toy restarts and loses its state.
Way 2, live: the shell builds the Dev button on demand and the fifth click calls it, with no reload. The 16 toys' own dev extras stay hidden until a reload, unless each toy is changed (one bean each). A shared/ change.

- [ ] Tom picks way 1 or way 2
- [ ] Five clicks on .ax-badge in shared/annex.js, counted within about 2 s
- [ ] A small mark on the fifth click; none under reduced motion
- [ ] A way back out of dev mode
- [ ] Check on Pop field and one toy that reads ?dev itself
- [ ] docs/plans/annex.md
