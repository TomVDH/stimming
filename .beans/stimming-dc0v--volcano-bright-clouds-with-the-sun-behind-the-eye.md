---
# stimming-dc0v
title: 'Volcano: bright clouds with the sun behind the eye'
status: completed
type: bug
priority: normal
tags:
    - toy:volcano
created_at: 2026-12-25T05:55:47Z
updated_at: 2026-12-25T05:58:47Z
parent: stimming-xexs
---

Tom, 2026-12-24: 'Yes, fix morning clouds'. In the morning the clouds are grey: volcano/clouds.js gives sunlight only the forward lobe.

- [x] Morning clouds are bright; noon, evening and the blue hour keep their look

## Summary of Changes
clouds.js: by day, sunlight that bounces inside a cloud comes back to an eye with the sun behind it. Seen at 6:15, 8:30, 12:30 and the blue hour; 7:36, 9:30 and 16:36 at a weaker setting. The term is 0 toward the sun and at night.
