---
# stimming-dnsb
title: 'Shared traffic sim: a module, started from Transit hub'
status: in-progress
type: feature
priority: normal
tags:
    - toy:transit
created_at: 2026-12-24T10:49:21Z
updated_at: 2026-12-24T10:53:39Z
parent: stimming-vr8w
---

Tom, 2026-12-24: "and lets get a traffic sim module started here".

- [x] Read the traffic code of all toys
- [x] `shared/trafficsim.ts`: the parts that know nothing of Transit hub
- [x] Transit hub runs on it, with the same traffic: positions over 3 minutes are the same as before, with two seeds
- [x] Tests, docs, Dev rows
- [ ] Later: give-way rules, junctions and stops as module parts; Traffic wave and Scramble on the module (each needs its own bean)
