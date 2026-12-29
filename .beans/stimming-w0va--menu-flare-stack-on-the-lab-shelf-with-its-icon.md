---
# stimming-w0va
title: 'Menu: Flare stack on the Lab shelf with its icon'
status: in-progress
type: task
priority: normal
tags:
    - toy:flarestack
created_at: 2026-11-30T09:28:25Z
updated_at: 2026-12-14T20:11:05Z
---


Tom, 2026-11-30: 'ICON TIME PLS', after my offer to put Flare stack on the Lab shelf with icon round 3, A. A menu change: the Lab tile in index.html and the live icon in the menu script, from icons/spike-flarestack-3.html (A).

- [x] The Lab tile and the live icon in index.html
- [ ] The menu script parses; the tile shows and reacts in the pane
- [ ] Favicon (tools/favicons.mjs launches a browser: only on Tom's ask)
- [ ] Tom's verdict

## Notes

- The tile sits after Tarp wrap; the icon block sits before Beer pour's in the menu script; the code is round 3, A, from icons/spike-flarestack-3.html.
- The menu script parses (node --check on the inline script). The live check is blocked: the menu script stops at the title letters since commit 5e14ea45 (Wordmark: Stimming becomes Stimmings, stimming-0ngg): nine letters, eight REST entries. That line is another bean's; it is not changed here.
- Favicon not made: tools/favicons.mjs launches a browser.

- Tom, 2026-11-30: 'Yes, fix it'. The title letters get a ninth rest pose and a ninth move (a low hop for the last s), so the menu script runs to its end again. Checked on ?all and ?lab: the console is clean and the main shelf draws. The Lab is behind its password, so the Flare stack tile was not seen.

- Tom, 2026-11-30: 'A for R4 yes -- and make ncier pls'. The Lab tile now carries round 4, A, refined: a brighter body, a truss derrick, a helideck, a wave behind the legs, the flare's light on the water. The menu script parses and ?all runs with a clean console; the Lab is behind its password, so the tile was not seen on the menu.
- Tom: 'part of the vistas rupric this one'. toys.json: Flare stack's series is vistas.

- Tom, 2026-11-30: 'Ok promote to slate'. toys.json: `slate: true` on Flare stack, so it stands in the Lab's Slate section, for promotion later. The hunk holds only that line; another chat's open toys.json changes stay untouched.

- Tom, 2026-11-30, through the archive session: 'promote ... flare stack as an alpha'. toys.json: stage alpha. The Lab tile's name carries the Alpha tag, as Wind farm's does. It stays in the Lab, with no number.
