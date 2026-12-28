---
# stimming-pvvw
title: 'Shell: the main slider shows twice in Settings on wide stages'
status: todo
type: bug
created_at: 2026-12-28T21:53:23Z
updated_at: 2026-12-28T21:53:23Z
---

shared/signal.css hides .sg-row--main above 640 px, but the later .sg-ui[data-v5] rule sets display: grid on each row, so every toy with a main slider shows it in the bar and in Settings. Found in Dépanneur (2026-12-28), which has a rule of its own in depanneur/index.html until then. Needs Tom's yes: shared.

- [ ] Tom's yes
- [ ] Fix the rule in shared/signal.css
- [ ] Take Dépanneur's own rule out
