---
# stimming-73bm
title: 'Shader bench: the home draws no frame, so the WebGL warning at load goes'
status: completed
type: bug
priority: normal
created_at: 2026-12-28T08:25:38Z
updated_at: 2026-12-28T08:28:45Z
parent: stimming-sluc
---

Tom, 2026-12-28: 'Fix the warning'. At load the console shows twice: GL_INVALID_FRAMEBUFFER_OPERATION, Framebuffer is incomplete: Attachment has zero size.

Cause: touch() asks for a frame while the page still loads in mode bench. The frame runs after setMode('home'), so it takes the Check view's draw(). Its two targets have no size yet, because the hidden picture is 1 by 1, which equals the start values of W and H.

- [x] The frame asks the mode when it runs; the home draws nothing
- [x] Test, check in the pane
- [x] Commit, push

## Summary of Changes

shaderbench/page.js: the frame that touch() asks for reads the mode when it runs, and draws nothing on the home. W and H start at 0, so the first draw of the Check view always gives its two targets a size.

Checked in the pane: a fresh load of the home gives no warning; the Check view draws 7 passes, all into complete targets. Tests: 2 fail, both known and from other work.
