---
# stimming-i0va
title: 'Shared: retune the Apollo Hasselblad look against the Blue Marble'
status: draft
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T02:19:31Z
updated_at: 2026-12-14T20:13:14Z
parent: stimming-aenj
---


Tom, 2026-12-07: 'see that weird dark blue haze on earth'; 'we retain current earth first light but will tweak positioning and lighting to make it resemble exactly what we see on the photo'.

Beside AS17-148-22727 (3000 px copy in .worktrees/_intro-ref/earth/), Earth's First light reads as a dim navy night side: the Apollo preset in shared/probecam.ts (deep navy seas, hard blacks) is too dark. The photo is bright: white clouds, pale seas, the Sun behind the camera.

Hard rule 3: a shared/ change; Tom's yes before the edit.

- [ ] Tom's yes on the shared edit
- [ ] Retune the apollo preset (gain, curve, seas) beside the photo
- [ ] Earth's pose and Sun matched to the photo (planetarium/src/view/firstlight.ts): Africa and Arabia at the top, Madagascar right of centre, Antarctica at the bottom
- [ ] Tom judges live
- [ ] Committed and pushed
