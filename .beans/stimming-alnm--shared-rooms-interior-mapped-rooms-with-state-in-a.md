---
# stimming-alnm
title: 'Shared rooms: interior-mapped rooms with state in a data texture'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-14T06:29:46Z
updated_at: 2026-12-14T07:14:36Z
parent: stimming-msj1
---

shared/megacity/near/rooms.js, lifted from wall.js ROOM_FS. For Sonder. Needs Tom's yes (rule 3).

## Summary of Changes

shared/megacity/near/rooms.js: the room book (one RGBA8 data texture, one texel a room), the near room shader lifted from wall.js with five furniture kinds and a cool kitchen kind, a far-window shader that averages through the mips, roomPatch and roomUniforms. TV flicker fades its cuts (tests/rooms.test.mjs). wall.js is unchanged; moving it onto rooms.js is a follow-up.
