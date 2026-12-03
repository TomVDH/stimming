---
# stimming-knup
title: 'Shell: :focus-visible ring for keyboard users'
status: in-progress
type: task
created_at: 2026-11-17T05:22:22Z
updated_at: 2026-12-03T12:15:00Z
parent: stimming-51dy
---

Interview 48: ring in the focus token on :focus-visible only. Visible: Tom's look.

Implemented in `shared/stim.css` and `index.html` (`:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }`), while Signal Stim buttons/sliders (`shared/signal.css`) keep their ink bar (`outline: none`) with added focus feedback on `[aria-pressed="true"]:focus-visible`, and `.stage` suppresses focus ring on programmatic focus return. Awaiting Tom's look.
