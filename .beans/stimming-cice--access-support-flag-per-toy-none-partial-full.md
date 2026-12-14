---
# stimming-cice
title: 'Access support flag per toy: none, partial, full'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-14T05:25:52Z
updated_at: 2026-12-14T05:30:56Z
---

Tom, 2026-12-13: "new global flag for toys -- if access settings or calm mode isnt seen thru it carries flag of three accessbility -> none, partial, full. if anything other than full -- the accessbility dropdown is hidden in the menu, if partial, then it's on the dev menu instead"

## Meaning
- full: the toy honours both Access (reduced motion, motionChosen) and Calm (calm/onCalm). Accessibility group shows in Settings, as today.
- partial: it honours one, or only some of either. Group moves from Settings to the Dev sheet (?dev).
- none: it honours neither. Group is hidden.

## Facts found
- Group lives in shared/signal.ts (Accessibility head, rows Access and Calm).
- toys.json already has an "access" object (warning categories) on 201 toys; the new flag needs its own key, proposed "a11y": "none" | "partial" | "full".
- Only about 6 toy folders read calm()/onCalm today, so most toys will be partial or none.

## Checklist
- [x] Tom's yes (his words above; shared/ + toys.json edit)
- [x] Audit every main and Slate toy: does it read Access (reduced motion / motionChosen) and Calm? Record per toy in a table in this bean
- [x] Add a11y to toys.json (byte-exact; mixed line endings)
- [x] shared/signal.ts: Settings shows the group only for full; Dev sheet shows it for partial; none hides it. Absent flag = none
- [x] Accesslab desk shows the flag per toy
- [x] Docs: docs/plans/access.md, toys.json schema note, shared/AGENTS.md
- [ ] Tom's look in the pane on one toy of each kind

## Audit (2026-12-13)

Access: the toy reads reduced motion. Calm: the toy reads `calm()` or `onCalm()`.
Only Deep Field reads Calm. Benelux and Paperplane only drop a canvas fade: counted as no.
Postcard and eight Slate concepts have no folder.

| Toy | Shelf | Access | Calm | a11y |
|---|---|---|---|---|
| morpher | Main | yes | no | partial |
| pop | Main | yes | no | partial |
| fidget | Main | yes | no | partial |
| domino | Main | yes | no | partial |
| pins | Main | yes | no | partial |
| galaxy | Main | yes | no | partial |
| prism | Main | yes | no | partial |
| kaleido | Main | yes | no | partial |
| ferro | Main | yes | no | partial |
| neon | Main | yes | no | partial |
| magnet | Main | yes | no | partial |
| soap | Main | yes | no | partial |
| glass | Main | yes | no | partial |
| chladni | Main | yes | no | partial |
| pendulum | Main | yes | no | partial |
| pool | Main | yes | no | partial |
| putty | Main | yes | no | partial |
| scope | Main | yes | no | partial |
| walker | Main | yes | no | partial |
| fire | Main | yes | no | partial |
| rain | Main | yes | no | partial |
| tvtree | Main | yes | no | partial |
| balloons | Main | yes | no | partial |
| bubbles | Main | yes | no | partial |
| lava | Main | yes | no | partial |
| eyes | Main | yes | no | partial |
| sonar | Main | yes | no | partial |
| trails | Main | yes | no | partial |
| shadyos | Main | yes | no | partial |
| chamber | Main | yes | no | partial |
| ink | Main | yes | no | partial |
| window | Main | yes | no | partial |
| windmap | Main | yes | no | partial |
| vortex | Main | yes | no | partial |
| dijkstra | Main | yes | no | partial |
| fireworks | Main | yes | no | partial |
| frietkot | Main | yes | no | partial |
| railgun | Main | yes | no | partial |
| trainride | Main | yes | no | partial |
| cauldron | Main | yes | no | partial |
| meshball | Main | yes | no | partial |
| washer | Main | yes | no | partial |
| spark | Main | yes | no | partial |
| oilslick | Main | yes | no | partial |
| windtunnel | Main | yes | no | partial |
| schlieren | Main | yes | no | partial |
| lichtenberg | Main | yes | no | partial |
| steelwool | Main | yes | no | partial |
| postcard | Main | no | no | none |
| motorway | Main | yes | no | partial |
| foil | Main | yes | no | partial |
| kintsugi | Main | yes | no | partial |
| marble | Main | yes | no | partial |
| rupert | Main | yes | no | partial |
| bowl | Main | yes | no | partial |
| observatory | Main | yes | no | partial |
| nvg | Main | yes | no | partial |
| plasma | Main | yes | no | partial |
| snow | Main | yes | no | partial |
| tornado | Main | yes | no | partial |
| subway | Main | yes | no | partial |
| carwash | Main | yes | no | partial |
| harmono | Main | yes | no | partial |
| wires | Main | yes | no | partial |
| contour | Main | yes | no | partial |
| sorting | Main | yes | no | partial |
| starchart | Main | yes | no | partial |
| fakecash | Main | yes | no | partial |
| dichroic | Main | yes | no | partial |
| fruit | Main | yes | no | partial |
| opal | Main | yes | no | partial |
| albedo | Slate | yes | no | partial |
| aquarium | Slate | yes | no | partial |
| dandelion | Slate | yes | no | partial |
| deepvent | Slate | yes | no | partial |
| doubleslit | Slate | yes | no | partial |
| epicycles | Slate | yes | no | partial |
| foghorn | Slate | yes | no | partial |
| glow | Slate | yes | no | partial |
| tide | Slate | yes | no | partial |
| greenwave | Slate | yes | no | partial |
| hurricane | Slate | yes | no | partial |
| icebreach | Main | yes | no | partial |
| ice | Slate | yes | no | partial |
| interchange | Slate | yes | no | partial |
| jellyfish | Main | yes | no | partial |
| jethover | Slate | yes | no | partial |
| lavacoast | Slate | yes | no | partial |
| leafshadows | Main | yes | no | partial |
| milkcrown | Slate | yes | no | partial |
| catapult | Slate | yes | no | partial |
| viaduct | Slate | yes | no | partial |
| peapod | Main | yes | no | partial |
| pickle | Slate | yes | no | partial |
| planetarium | Main | yes | no | partial |
| deepfield | Slate | yes | yes | full |
| purr | Slate | yes | no | partial |
| stirbar | Slate | yes | no | partial |
| moire | Slate | yes | no | partial |
| tablecloth | Slate | yes | no | partial |
| gasgiant | Main | yes | no | partial |
| terrarium | Slate | yes | no | partial |
| traffic | Main | yes | no | partial |
| volcano | Slate | yes | no | partial |
| waterwheel | Slate | yes | no | partial |
| wavemachine | Main | yes | no | partial |
| beer | Main | yes | no | partial |
| benelux | Main | no | no | none |
| broodsnijder | Main | yes | no | partial |
| rosewindow | Main | yes | no | partial |
| tarpwrap | Main | yes | no | partial |
| flarestack | Main | yes | no | partial |
| whiteout | Main | yes | no | partial |
| windfarm | Slate | yes | no | partial |
| wreckingball | Slate | yes | no | partial |
| wafer | Slate | yes | no | partial |
| lathe | Slate | yes | no | partial |
| scramble | Slate | yes | no | partial |
| stones | Slate | yes | no | partial |
| boomerang | Slate | yes | no | partial |
| paperplane | Slate | no | no | none |
| whip | Slate | no | no | none |
| tiltmaze | Slate | yes | no | partial |
| sharpener | Slate | yes | no | partial |
| tapemeasure | Slate | no | no | none |
| riffle | Slate | no | no | none |
| typewriter | Slate | no | no | none |
| sorter | Slate | yes | no | partial |
| marblerun | Slate | no | no | none |
| pizza | Slate | no | no | none |
| papertear | Slate | no | no | none |
| pottery | Slate | yes | no | partial |
| press | Slate | yes | no | partial |
| crossroads | Slate | yes | no | partial |
| carpark | Slate | yes | no | partial |
| doner | Slate | yes | no | partial |
| contraption | Slate | no | no | none |
