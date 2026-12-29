---
# stimming-b4yq
title: 'Gas giant dive: stop scheduling silent strains above halfway'
status: completed
type: bug
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T19:34:36Z
updated_at: 2026-12-21T19:35:02Z
---

Avoid starting then cancelling creaks on alternate audio updates before the hull is loaded.

Gate the scheduler on hull load. Build, type check and ten tests pass.
