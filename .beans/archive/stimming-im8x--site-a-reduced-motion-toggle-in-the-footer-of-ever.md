---
# stimming-im8x
title: 'Site: a reduced motion toggle in the footer of every page'
status: completed
type: task
priority: normal
created_at: 2026-11-30T09:45:25Z
updated_at: 2026-11-30T09:49:06Z
---

Tom, 2026-11-30: "add a site wide footer toggle for reduced motion".

- [x] shared/motion.js: the stored choice; matchMedia, CSS and reduced() all follow it
- [x] The toggle in the annex's foot (every toy page)
- [x] The toggle in the menu's footer
- [x] Check in the pane: on, off, the annex with it on

## Summary of Changes
shared/motion.js keeps the visitor's choice in storage (stimming.motion). With the choice on it makes matchMedia report reduce for the reduced motion query, adds html.stim-rm and one rule that ends every CSS animation and transition at once. With it off it changes nothing. stim.js, intro.js and the menu's dial.js import it first. A click stores the choice and loads the page again. The system's own setting wins: the button then reads on and is disabled.
Checked on Pop field and the menu: off, then on (the annex is a plain page, no wave), then off again. Not checked: each toy with the choice on; a CSS rule inside a reduced motion media query does not apply from the choice, only the blunt stop does; workbench pages that do not import the shell.

2026-11-30, after Tom's look: the toggle now shows the access kit's motion glyph and one word, Calm (aria-label Reduced motion); the pressed state is the flash box. Bug (Tom): with the choice on, the menu's wordmark showed only two letters. Cause: the menu page's own inline script read motion before the override, so it started the letters' drop, and the dial then ran in reduced mode. Fix: shared/motion-boot.js holds the override and the menu page loads it as a plain script first; shared/motion.js imports the same file. Checked on the menu with the choice on: all nine letters show; then off again.
