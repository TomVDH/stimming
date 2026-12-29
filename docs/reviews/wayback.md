# The Signal Stim way back (`shared/wayback.js`, `shared/signal.css`)

Checked 2026-12-06 on Pop field at 1024 px, from the code and a live probe. Not checked on a real touch device.

## Anti-Pattern Verdict

Clean.

## Priority Issues

### Major

**A click on the glyph does nothing for the first second and a half**
- **What happens:** Pointing starts the wordmark beat; the links take a click only after about 1.4 s, and land at 1.7 s. Before that, a click falls on the wordmark letters, which have no handler. The spec says "A click goes to the menu" (`docs/reference/bar.md`, The way back).
- **Why it matters:** A person who knows where the glyph leads points and clicks at once, and nothing happens; they click again or give up.
- **Breaks:** flexibility and efficiency of use; visibility of system status.
- **Change:** Make the glyph itself go to the menu from the first frame, and let the reveal play over it.
- **Done 2026-12-06:** with a mouse, a click before the links land goes to the menu.

**A tap on a touch screen likely cannot open it**
- **What happens:** On touch, the pointer leaves as the finger lifts. `pointerleave` then cancels the beat that `pointerenter` started, and the glyph has no click handler (`shared/wayback.js`). Phones see the mobile block; tablets and touch laptops get the toy.
- **Why it matters:** A tablet user has no way home in the page; only the browser's back button.
- **Breaks:** user control and freedom.
- **Change:** On a touch screen, a first tap opens the links and holds them until a tap elsewhere.
- **Done 2026-12-06:** checked with simulated touch events, not on a real device.

### Minor

**At rest the glyph does not say where it leads, and it changes on each load**
- **What happens:** A random small shape sits at the stage's top; its meaning shows only on hover, and the next toy shows a different shape.
- **Why it matters:** A first-time visitor does not know it is the way home, and a regular cannot learn one shape for it.
- **Breaks:** recognition rather than recall; consistency and standards.
- **Change:** Keep the random glyph, and give the rest state one constant cue that reads as the way home.
- **Dropped 2026-12-06:** Tom cut a chevron, then dropped the cue.

**"Musings" does not say what it opens**
- **What happens:** The second link reads MUSINGS and its screen reader label is "Musings"; it scrolls to the toy's writing under the stage.
- **Why it matters:** A visitor cannot guess it leads to the toy's story, so few will try it.
- **Breaks:** match between system and the real world.
- **Change:** Let the label or its accessible name say it goes down to the toy's writing.
- **Done 2026-12-06:** the label reads MUSINGS ↓; the accessible name says where it goes.

**The divider is a dead strip between the two links**
- **What happens:** MAIN MENU ends at 516 px and MUSINGS starts at 524 px; the 8 px pipe between them takes no click. The glyph's centre is 4 px from it.
- **Why it matters:** A click a little right of the glyph's spot, where the hand already is, does nothing.
- **Breaks:** error prevention.
- **Change:** Split the gap between the two links, so every point in the row is a target.
- **Done 2026-12-06:** each link takes its half of the divider.

## Positive Findings

- Reduced motion shows the links at once, with no box.
- Keyboard focus plays the beat; Tab between the links keeps it open; focus shows the ink bar.
- MAIN MENU's accessible name names the toy and the destination.
- The glyph's ink casing reads on any scene, and it leaves with the bar, so an idle stage stays clean.
