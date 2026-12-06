---
# stimming-4z4t
title: 'Signal: ?hoverentry ends with an empty fill and hides the 1.3 frame'
status: todo
type: bug
priority: normal
created_at: 2026-12-06T04:53:58Z
updated_at: 2026-12-06T07:24:01Z
parent: stimming-wr49
---

Found in the stimming-rrs8 live check (2026-12-05), on the kitchen sink ?hoverentry stage.

- The sg-hover-entry keyframes end at --sg-split 50 %. The fill gradient is then clear, so a held hover shows no fill. A plain hover keeps the full fill.
- The ::after clip-path transition (0.1 s, steps(3)) still runs on the first frames. The clip is still near inset(0 50 %), so the 1.3 frame does not show.
- Both are in shared/signal.css. The change is in shared/, so Tom says yes before the edit.

- [x] Tom says yes to the shared/signal.css edit
- [x] End the beat on a full fill while the hover holds
- [x] Let the entry frames skip the clip-path transition
- [x] Check live on accesslab/signal.html in the in-app pane
- [ ] Tom judges the beat

## Fix (2026-12-05)

The beat now runs on the full fill: scale 1.3, 0.95, 1.03, then 1. The split frames 14 %, 32 % and 50 % are gone. The entry rule sets transition: none, so the 1.3 frame shows.

Live check: the 1.3 frame has clip inset(0). The fill stays white after 1 s. Plain hover keeps its 0.1 s steps(3) transition. The hover-entry lines in .impeccable/design.json and docs/plans/bar-v3.md now match.

## Parked

Parked 2026-12-06, docs/plans/equalize.md. Open: Tom judges the ?hoverentry beat on accesslab/signal.html (third Hover stage).
