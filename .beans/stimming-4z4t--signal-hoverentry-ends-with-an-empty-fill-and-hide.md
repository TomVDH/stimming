---
# stimming-4z4t
title: 'Signal: ?hoverentry ends with an empty fill and hides the 1.3 frame'
status: todo
type: bug
created_at: 2026-12-06T04:53:58Z
updated_at: 2026-12-06T04:53:58Z
parent: stimming-wr49
---

Found in the stimming-rrs8 live check (2026-12-05), on the kitchen sink ?hoverentry stage.

- The sg-hover-entry keyframes end at --sg-split 50 %. The fill gradient is then clear, so a held hover shows no fill. A plain hover keeps the full fill.
- The ::after clip-path transition (0.1 s, steps(3)) still runs on the first frames. The clip is still near inset(0 50 %), so the 1.3 frame does not show.
- Both are in shared/signal.css. The change is in shared/, so Tom says yes before the edit.

- [ ] Tom says yes to the shared/signal.css edit
- [ ] End the beat on a full fill while the hover holds
- [ ] Let the entry frames skip the clip-path transition
- [ ] Check live on accesslab/signal.html in the in-app pane
- [ ] Tom judges the beat
