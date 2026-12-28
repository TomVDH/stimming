---
# stimming-yk9o
title: 'Megacity: accept an optional raster hit in the room shader generator'
status: in-progress
type: task
priority: normal
created_at: 2026-12-28T05:02:09Z
updated_at: 2026-12-28T05:42:20Z
parent: stimming-msj1
---

Tom approved an optional mesh input in the shared generator, in its own branch and PR. For stimming-2v04. Shader bench (stimming-sluc): the room kit keeps all light, finish and window logic. Only Sonder’s experiment opts in.

- [x] Add the optional input at generation.
- [x] Check regeneration and unchanged default paths.
- [ ] Review and prepare the PR.


## Review

The optional input is limited to the general full shader. Regeneration and graph tests pass. After removing the optional branches and expanding the paint helper, the default source matches the parent byte for byte. No production caller opts in. The branch still needs a remote PR and code review. SSH cannot resolve the local UID, HTTPS cannot resolve github.com and gh reports an invalid login.
