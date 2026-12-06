---
# stimming-k3yh
title: 'Shell: a key handle for toys, and the gate takes every key'
status: todo
type: task
priority: high
created_at: 2026-12-06T05:00:00Z
updated_at: 2026-12-06T05:00:00Z
parent: stimming-a5rs
---

Tom, 2026-12-06: accepted ruling D5 of the controls audit (https://claude.ai/artifact/79W3ZNi7UPdVS4Ums2Ce44): "Shell key handle, gate swallows keys: Yes (two shell beans, PRs)". That is Tom's yes for the `shared/` edit.

Found: while the intro's gate shows, a toy's own `keydown` handler still fires. Checked in Chromium on kaleido, domino, plasma, glass and fireworks.

- [ ] The gate takes every key while it shows, as a sheet does (capture listener, `stopPropagation`). Esc picks Play calm.
- [ ] `ui.key(key, down, up?)` on the binder in `signal-core.ts`, typed in `stim.ts`: it skips modifiers, repeats, text fields, open sheets and the gate
- [ ] A worktree and a PR, with `/code-review`; check with the Signal Stim band first, which also edits `shared/`
- [ ] Reference toy adopts `ui.key` in its own bean; others follow one at a time
