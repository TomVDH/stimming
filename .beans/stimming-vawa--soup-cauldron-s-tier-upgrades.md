---
# stimming-vawa
title: 'Soup cauldron: S-tier upgrades'
status: in-progress
type: task
priority: normal
tags:
    - toy:cauldron
created_at: 2026-11-29T05:20:28Z
updated_at: 2026-12-14T20:13:48Z
parent: stimming-fskg
---


Tom, 2026-11-28: Soup cauldron is an S-tier toy. Its size budget is up to 10 MB (about 300 KB today).

## Checklist

- [x] Record the S tier in docs/toys/cauldron.md
- [x] State report and 3 to 5 upgrade options to Tom
- [ ] Build Tom's pick, one visual change at a time, judged live

## Build log

- [x] Film timings (Tom, 2026-11-28: good): cream pours wet with no skin; the skin sets over about 25 s, a haze then folds; Dev row skinSet
- [x] Film colour (Tom, 2026-11-28: good): the skin keeps the soup's hue, a little paler, not a fixed yellow
- [x] Soup shader, crisper marbling (Tom, 2026-11-28: good): dye map 1024² High, 768² Standard; blur step fixed in the pot. Standard, keyboard stir: rAF 86 fps, gap p95 25 ms (no before figure)
- [x] Finer swirls (Tom, 2026-11-28: good): stir grid 128² on the CPU, 18 warm-started sweeps, about 3.3 ms a step (was 0.9 ms at 64²); spin decay matches
- [ ] Soup shader, more (wet surface detail: Tom picks)
- [x] Ingredient models, one at a time
  - [x] Carrot (Tom, 2026-11-28: good)
  - [x] Onion (Tom, 2026-11-28: good)
  - [x] Fish (Tom, 2026-11-28: good)
  - [x] Potato (Tom, 2026-11-28: good)
  - [x] Beetroot (Tom, 2026-11-29: good)
  - [x] Leek (Tom, 2026-11-29: good)
  - [x] Garlic (Tom, 2026-11-29: good)
  - [x] Chilli (Tom, 2026-11-29: good)
  - [x] Tomato (Tom, 2026-11-29: good)
  - [x] Mushroom (Tom, 2026-11-29: good)
  - [x] Bay leaf (Tom, 2026-11-29: good)
  - [x] Noodles (Tom, 2026-11-29: good)
  - [x] Duck (Tom, 2026-11-29: good)
  - [x] Boot (Tom, 2026-11-29: good, second try)
  - [x] Peas (Tom, 2026-11-29: good)
  - [x] Star (Tom, 2026-11-29: good); all sixteen Solids done
  - [x] Frog (Tom, 2026-11-29: good, second try)
  - [x] Candle stub (Tom, 2026-11-29: good)
  - [x] Eyeball (Tom, 2026-11-29: good)
  - [x] Toadstool (Tom, 2026-11-29: good)
  - [x] Bone (Tom, 2026-11-29: good)
  - [x] Mandrake root (Tom, 2026-11-29: good)
  - [x] Bat wing (Tom, 2026-11-29: good)
  - [x] Newt (Tom, 2026-11-29: good)
  - [x] Raven feather (Tom, 2026-11-29: good)
  - [x] Moonstone (Tom, 2026-11-29: good)
  - [x] Antimatter (Tom, 2026-11-29: good)
  - [x] Tiny black hole (Tom, 2026-11-29: good; lensing, after the Galaxy emblem)
  - [x] Moon pebble (Tom, 2026-11-29: good)
  - [x] Absolute-zero cube (Tom, 2026-11-29: good)
  - [x] Spoonful of sun (Tom, 2026-11-29: good)
  - [x] Rain cloud (Tom, 2026-11-29: good)
  - [x] Prism (Tom, 2026-11-29: good)
  - [x] Slow clock (Tom, 2026-11-29: good)
  - [x] Magnet (Tom, 2026-11-29: good)
  - [x] Anti-gravity drop (Tom, 2026-11-29: good)
  - [x] Carrot coin (Tom, 2026-11-29: good)
  - [x] Onion ring (Tom, 2026-11-29: good)
  - [x] Fish bones (Tom, 2026-11-29: good)
  - [x] Beet cube (Tom, 2026-11-29: good)
  - [x] Tomato chunk (checked live; Tom asked to finish the pieces on my own)
  - [x] Mushroom slice (checked live; same)

## Queued (Tom, 2026-11-29)

- [x] Ladle: a new model, new collision, and stirring that reacts to the soup's thickness (the wooden paddle, Tom's pick; 2026-11-29: good)
- [x] Tray icons: 3D cut-out renders (alpha mask) of each object, like the other trays, turning on hover (2026-11-29: good)
- [x] Tray: the first open lagged while it baked every icon; strips are now prebaked files in cauldron/previews, like the fruit tray (Tom, 2026-11-29: good)
- [ ] Tray: redo most icon poses so each reads (Tom: after all else is done)
- [ ] Environment, a last wave: more detail on the cauldron and the floor, contact shade under the legs

## New ingredients to 60 (Tom, 2026-11-29)

Tom picked: wolfsbane flower, rune stone, snail (Witchy); quicksilver bead, lightning in a jar, sprouting seed (Odd). Target 60 in the tray. Proposed fill, waiting on Tom:

- [ ] Solids +4 (egg, shrimp, dumpling done 2026-11-29: good): egg, shrimp, dumpling, corn cob
- [ ] Witchy +8 (wolfsbane, rune stone, snail done 2026-11-29: good): wolfsbane, rune stone, snail, dragon scale, rusty key, sage bundle, wishbone, cobweb
- [ ] Odd +8 (quicksilver, lightning jar, sprouting seed done 2026-11-29: good): quicksilver bead, lightning jar, sprouting seed, jellyfish, paper boat, snow globe, tiny planet, loaded die

## Trinkets, a new tray group (Tom, 2026-11-29)

Up to 15; each reacts with the soup, the fire or other things. List approved (Tom, 2026-11-29). Open: move paper boat, snow globe and loaded die here from Odd; new sounds need Tom's yes; total size.

- [ ] crayon, tin soldier, bath bomb, sparkler, firecracker
- [ ] marble, wind-up mouse, chocolate coin, glow stick, bouncy ball
- [ ] thimble, pinwheel, paper crane, matchbox, spinning top
