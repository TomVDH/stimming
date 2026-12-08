---
# stimming-u8z2
title: 'Toy bench step 2b: Feedback''s Save, Export and Clear go into More on phones'
status: completed
type: task
priority: normal
created_at: 2026-12-06T05:39:04Z
updated_at: 2026-12-06T05:46:56Z
parent: stimming-ls6f
---

Plan: docs/plans/toybench.md, step 2, second half, swapped in (Tom, 2026-12-05: "Yes, swap it"). At 375 px the header is three rows (121 px); the three Feedback icons take row two.

- [x] At 500 px and less the Feedback actions move into More, with their words
- [x] Clear still asks once, in place
- [x] Check at 375 x 812, 812 x 375 and 1280 x 800
- [x] Plan doc: step 2 reads as built

Checked in the pane: at 375 px the header is two rows, 81 px (was 121); More lists Save toy JSON, Export all JSON, Clear draft in slab caps; Clear turns red and reads 'Clear draft? Again', then resets after 4 s. At 812 and 1280 px the icons stay in the header, as before. Leaving Feedback removes them from either place. No console errors. The desk.css 500 px rule changed too: the toy block now shares its row with More.
- [x] Tom's look, then commit (Tom, 2026-12-05: "Yes, commit it")

## Summary of Changes

At 500 px and less, feedback.js moves its header actions into More (a matchMedia listener), with their words in slab caps; Clear's ask shows in its word. desk.css lets the toy block share the top row with More. The phone header is two rows, 81 px.
