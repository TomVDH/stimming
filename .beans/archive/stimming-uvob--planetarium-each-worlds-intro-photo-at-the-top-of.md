---
# stimming-uvob
title: 'Planetarium: each world''s intro photo at the top of its article'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T02:19:31Z
updated_at: 2026-12-14T20:08:25Z
parent: stimming-aenj
---


Tom, 2026-12-07: 'the photos we base the first light on are not all integrated within the article cards -- that photo should appear at the top'.

shared/catalog/article.ts already has a top slot (a.photo, figure.a-photo). Today the intro photos sit in photos[] after a paragraph (Jupiter, Earth, Venus after 0; the Moon after 3). Moving them is data in planetarium/src/articles.ts. The slot and the 480 x 300 copies crop to 16:10, cutting the disc: square or letterboxed copies, and maybe a shared article.css change (Hard rule 3, Tom's yes).

- [x] Letterboxed in the file, so no shared CSS change: earth, moon, venus, jupiter-3 rebuilt 480 x 300 from the full photos, the whole disc on black
- [x] Move each intro photo to photo: Jupiter, Earth, Venus, Moon, Europa (Tom, 2026-12-07: 'do these here')
- [ ] Tom judges live
- [x] Committed and pushed
