---
# stimming-lrus
title: 'Shared vehicles: the red high-speed train and the blue one to London'
status: in-progress
type: task
priority: normal
created_at: 2026-12-27T00:08:33Z
updated_at: 2026-12-27T00:50:09Z
parent: stimming-oz7v
---

Tom, 2026-12-26, on Mechelen station: "we'll get a uerostar or a thalys ride thru sometimes too". For Brussels he chose "The real mix", with the high-speed trains to London and Paris. Both places use the same two models.

Two new kinds of train in `shared/vehicles/`, one after the other. No real names, numbers or logos; the colours may follow the real livery.

- [x] The red one, to Paris (`hstRed`): red, with silver under a pale stripe, a dark foot and a grey roof top on the trailers, a long nose, a power car at each end and eight short cars between them on shared bogies. About 200 m long
- [ ] The blue and grey one, to London: 16 cars, about 400 m long. It comes from the same family as the white `hst`, so its body may serve as a start
- [x] Sizes from published sources, named here: the red train
- [ ] Sizes from published sources, named here: the blue train
- [x] The Vehicles card of the Shader bench shows the red train
- [ ] The Vehicles card of the Shader bench shows the blue train
- [ ] Mechelen: they pass on tracks 11 and 12 now and then, and do not stop (`transit/src/mechelen/trains.ts`)
- [ ] Tom looks at each one

Reference: [a red train passing Mechelen, 2023](https://commons.wikimedia.org/wiki/File:Station_Mechelen_2023_9.jpg), Smiley.toerist, CC BY-SA 4.0. To look at only.

The models belong to the session that looks after `shared/vehicles/`. The timetable belongs to the Mechelen session.

## Sizes: the red train

Published (French Wikipedia, "TGV Réseau", the page that the PBKA page sends its trailers to: https://fr.wikipedia.org/wiki/TGV_R%C3%A9seau; total also on https://fr.wikipedia.org/wiki/TGV_PBKA):

| Size | Value |
|---|---|
| Whole train | 200.19 m, 10 bodies: a power car, 8 trailers, a power car |
| Power car | 22.15 m long, 2.814 m wide, 4.10 m high |
| First and last trailer | 21.845 m long |
| Six middle trailers | 18.70 m long, which is also the space between two shared bogies |
| Trailers | 2.904 m wide, 3.48 m high |
| Pantographs | Two on each power car |
| Wheels | 920 mm (https://en.wikipedia.org/wiki/SNCF_TGV_Atlantique, the same family) |

Check: 2 x 22.15 + 2 x 21.845 + 6 x 18.70 = 200.19.

No page that opened gave these, so they are estimates from memory and from side views. Each one is marked as an estimate in `sizes.ts`:

| Size | Value used |
|---|---|
| Bogie wheelbase | 3.0 m (a search result quotes the maker; the page itself did not open) |
| Power car's bogies | 14.0 m apart; the front one 5.0 m behind the tip |
| Own bogie of the first and last trailer | 18.70 m from the next shared bogie |
| Floor by the doors | 1.1 m over the rails |
| Doors | One on each side of a trailer, 0.9 m wide, at one end |
| Nose | 5.2 m from the tip to the driver doors, then 1.5 m where the cab widens to the full body |
| Wire | 5.31 m, as the other Belgian trains of the module. Dutch Wikipedia gives 4.80 to 6.00 m for Belgium (https://nl.wikipedia.org/wiki/Bovenleiding); Infrabel's own papers did not open |

Did not open: trainweb.org and railfaneurope.net (TGVweb), trains-europe.fr, Florent Brisou's sheets, Infrabel RGE 712 and the network statement.

In the module the bodies stand 0.5 m apart, as all trains do, so each body is that much shorter than its published length. The whole train stays 200.19 m.

## Look: the red train

Tom, 2026-12-26, on the first model: "pls look up thalys proper.... doesnt look at all". The model then follows these pictures on Wikimedia Commons, to look at only: `Thalys_PBKA_Refurbished_Nederland.jpg`, `Thalys_4343_Koeln.jpg`, `Thalys_in_Vorst_1997.jpg`, `Luik_Guillemins_Thalys_2023_3.jpg`.

- Power car: red all over. Behind the driver doors a pale stripe starts low, rises and runs level to the trailers. Silver lies under it, over a dark band. A row of tall black grilles under the roof. A domed cab, a wide windscreen with slots under it, lamps beside a grille, a swollen cover over the coupling, an apron.
- Trailers: red from over the windows to the roof shoulders, a pale stripe, silver sides, a dark foot, a grey roof top.
- No name, number or logo.
