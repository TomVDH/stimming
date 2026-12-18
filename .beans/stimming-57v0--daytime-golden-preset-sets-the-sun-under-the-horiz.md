---
# stimming-57v0
title: 'Daytime: golden preset sets the sun under the horizon'
status: todo
type: bug
priority: normal
created_at: 2026-11-29T06:57:58Z
updated_at: 2026-12-18T07:42:00Z
parent: stimming-vqjw
---


Found in modlab (stimming-eard), Daytime tab.

At HOURS.golden (18.3) dayAt() gives elevation -5.1 degrees and sunUp 0, while day is 0.36. A toy that picks golden for a low sun gets no sun disc and moonlight takes over.
skyAt() puts sunset at 18:00 and keeps last light to 18:30.

A change in shared/ needs Tom's yes first (shared/AGENTS.md).

- [ ] Tom picks: move golden earlier, or keep it as last light and say so in the HOURS doc
- [ ] Check the four daytime users at the new value in modlab and in each toy
