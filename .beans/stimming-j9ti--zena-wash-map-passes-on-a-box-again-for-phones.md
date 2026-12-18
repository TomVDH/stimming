---
# stimming-j9ti
title: 'Zena Wash: map passes on a box again, for phones'
status: todo
type: task
priority: deferred
tags:
    - triage
created_at: 2026-12-18T22:32:02Z
updated_at: 2026-12-18T22:32:02Z
parent: stimming-3s8z
---

Tom, 2026-12-18: tech triage, for another time.
pass.js draws every map pass over the whole map. A scissor box cut the passes on the wrong rows in three 0.186, in either row order.
The stamp, the write-back and the copies now cost a full 2048 map each per frame.
Find a box that works: a target viewport with a remapped quad, or a small quad mesh over the box.
Keep the probe that found it: stamp at v 0.3 and read the patch back (see the commit that dropped the scissor).
- [ ] Find why the scissor rows are wrong
- [ ] Box the stamp, the write-back and the copies again
- [ ] Check on a phone
