---
# stimming-irjy
title: 'Deep Field: importmap to the head, modulepreloads, libs mark'
status: todo
type: bug
priority: high
tags:
    - toy:deepfield
created_at: 2026-12-13T09:58:37Z
updated_at: 2026-12-14T20:13:06Z
parent: stimming-f492
---


deepfield/index.html puts the importmap at the end of body with no modulepreload, and main.ts never calls stage('libs'). Steps 1 to 3 of docs/plans/loading.md.

- [ ] Importmap in the head, word for word
- [ ] modulepreload for stim.js, intro.js and the three 0.186.1 builds, as planetarium/index.html
- [ ] stage('libs') first in main.ts
- [ ] Measure first frame on ?gpu and ?gl before and after

Review: https://claude.ai/artifact/MM5T8k9MdWnXmUqCCjPL6a (2026-12-13, main at abf0c15). Re-verify against main before work.
