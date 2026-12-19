# FAST: load in five seconds, libraries at home, a desktop app

Status: active. Part A in work since 2026-12-19 (Tom: "Start Part A"). Parts B, C and D wait on Tom's yes · Bean: `stimming-x0ra`

Tom, 2026-12-19: "I want most vistas to be able to load in under 3-5 seconds -- we need to also get three JS locally and build routines to update it -- we may investigate an electron application [...] we'd provide the download and have the MD5 and all possible verification to foster trust."

And: "clearly mark indicators of progress and ensure that this plan has a scope that ends somewhere."

## The four parts

| Part | Plan | Ends with | Needs |
|---|---|---|---|
| A. Load bench | [bench.md](bench.md) | A score for each of the 129 toys | Tom's yes |
| B. Libraries | [vendor.md](vendor.md) | No CDN, and one command to update | A |
| C. Slow toys | [toys.md](toys.md) | The bar below | A. Not B |
| D. Desktop app | [desktop.md](desktop.md) | A download people can check | B. D1 can stop it |

B and C run side by side after A. D starts last.

## What is true today

Checked on 2026-12-19 against `origin/main` (eae879d48). The timings ran on the main checkout, 391 commits behind it, while other sessions used the PC. They give the order and the cause, not a baseline.

| | Today | At the end |
|---|---|---|
| Toys in scope (main shelf and Slate, with a page) | 129 | 129 |
| First frame in 5 s or less, shaders cold | about 101 (78%) | at least 123 (95%) |
| First frame in 3 s or less | about 90 (70%) | at least 104 (80%) |
| Vistas at 5 s or less | 4 of 12 | 12 of 12 |
| Hosts that serve our scripts | 2 CDNs | 0 |

- **The cause is shader compile on Windows.** Railgun needs about 74 s, Train Ride 40, Tornado alley 32, Lava lamp 18. Lava's shader takes 12.5 s the first time and 0.03 s from the cache.
- **The libraries are not the cause.** three.js is 139 KB on the wire and arrives in about 0.2 s. Part B brings independence, offline use and the desktop app. It does not bring speed.
- **Sonder shows the way.** The same fault went from 40.8 s to about 4 s in December. Its recipes are in `toys.md`.
- **16 toys never report their first frame,** so nobody could see that they are slow. A5 fixes that.

## The beans that exist

No bean measures loading across the shelf, none brings the libraries home, and none covers a desktop app. These come close. They keep their owners, and this plan links to them:

| Bean | What it covers | How this plan uses it |
|---|---|---|
| `stimming-8fes` PERF | One Detail and Look standard, in frame rate | Separate. It does not touch loading |
| `stimming-bg6j` | Staged loading; its tool times one page and launches a browser | Part A replaces the tool |
| `stimming-ptuz` | `toyLoad()`, built, in two toys | C uses it when a toy's load path is broken |
| `stimming-b3lv` | Asset tiers for big apps, waits on Tom | R8 does it per toy; the shared form stays there |
| `stimming-nb95`, `stimming-r8fn` | Sonder: 40.8 s to about 4 s on Windows | The source of recipes R2, R3 and R5 |
| `stimming-1x27`, `stimming-w4gk`, `stimming-wudc`, `stimming-mz2d`, `stimming-1cs5` | Planetarium, Deep Field, Tornado alley, TV tree, Gas giant | Their toy tasks in C link to them |
| `stimming-vmj5` | three.js r187, paused by Tom | B keeps both versions and bumps nothing. B6 is the tool that epic can use later |
| `stimming-443k` | Hosting, waits on Tom | B works on any host |

## Decisions for Tom

| # | Question | Proposal |
|---|---|---|
| Q1 | Does "load" end at the first drawn frame, or when the intro has gone? | The first drawn frame. The intro alone takes 4 to 5 s, also when the toy is ready in 0.2 s (`docs/plans/loading.md`). A shorter intro is a design choice, and it would be a bean of its own |
| Q2 | Does "vistas" mean the Vistas series, or every toy? | Both: the 12 Vistas go first, then the rest |
| Q3 | May this plan edit `shared/` and the menu? | Yes for C0 and B4, each in its own bean |
| Q4 | May the final-slate toys get load fixes with no change to the picture? | Yes. Lava is one of the slowest |
| Q5 | May a toy show a lighter picture first (recipe R5)? | Asked per toy, with a clip |
| Q6 | Is a paid signature worth it? | Not for version 1. An unsigned app shows a Windows warning. Azure's service takes persons only in the USA and Canada, and needs a paid account |
| Q7 | Frietkot loads two fonts from Google. Put them in the repo? | Yes |
| Q8 | Which licence file? The footer says GPL-3.0, and the repo has none. GSAP is free but not open source | Tom picks, before task D4 |

## Tracker

The bean status is the truth. This table is the map. Update both in the same commit.

States: ☐ waits · ◐ in work · ☑ gate passed · ✕ stopped

| State | Task | What | Bean | Who | Needs |
|---|---|---|---|---|---|
| ☑ | A1 | The scope list | `stimming-01pn` | S | - |
| ☑ | A2 | The bench page | `stimming-vyrv` | S | A1 |
| ☑ | A3 | Report and regression check | `stimming-wrd0` | S | A2 |
| ☑ | A4 | The static guard | `stimming-29d2` | S | A1 |
| ☐ | A5 | First-frame marks | `stimming-ht1t` | S | A2, A4 |
| ☐ | A6 | Baseline | `stimming-suvf` | S | A3, A5, a slot from Tom |
| ☐ | **Gate A** | Scoreboard seen by Tom | `stimming-4ts1` | Tom | All of A |
| ☐ | B1 | The vendor tool | `stimming-0pg0` | S | Tom's yes |
| ☐ | B2 | Build, site and tests | `stimming-p5tj` | S | B1 |
| ☐ | B3 | Pilot on three toys | `stimming-wi2x` | S | B2, A6 |
| ☐ | B4 | Shared modules and the menu | `stimming-qn05` | O | B3, Tom's yes |
| ☐ | B5 | The codemod | `stimming-1vij` | O | B4, an hour with no other session |
| ☐ | B6 | The update routine | `stimming-j57z` | S | B5 |
| ☐ | **Gate B** | No CDN; three toys draw offline | `stimming-d0et` | Tom | All of B |
| ☐ | C0 | The shell's share | `stimming-gd5z` | O | A6, Tom's yes |
| ☐ | C1 | `railgun` | `stimming-pygu` | S or O | A6 |
| ☐ | C1 | `trainride` | `stimming-hvq3` | S or O | A6 |
| ☐ | C1 | `tornado` | `stimming-3wcu` | S or O | A6 |
| ☐ | C1 | `carwash` | `stimming-6bju` | S or O | A6 |
| ☐ | C1 | `benelux` | `stimming-yatq` | S or O | A6 |
| ☐ | C1 | `window` | `stimming-px2n` | S or O | A6 |
| ☐ | C1 | `tarpwrap` | `stimming-igun` | S or O | A6 |
| ☐ | C1 | `flarestack` | `stimming-3h7u` | S or O | A6 |
| ☐ | C2 | 12 toys, S and A | `stimming-exel` | S or O | A6, then one bean per toy |
| ☐ | C3 | 8 toys, the rest | `stimming-nn6z` | S or O | A6, then one bean per toy |
| ☐ | C4 | 4 toys, 3 to 5 s | `stimming-ypnp` | S or O | A6, then one bean per toy |
| ☐ | C5 | The closing run | `stimming-tjvh` | S | C0 to C4, a slot from Tom |
| ☐ | **Gate C** | The bar in "Where this ends" | `stimming-9o3e` | Tom | All of C |
| ☐ | D1 | Spike, go or no-go | `stimming-10t7` | O | B5, Tom's yes |
| ☐ | D2 | The file server | `stimming-1hif` | S | D1 |
| ☐ | D3 | The window | `stimming-gnn9` | O | D2 |
| ☐ | D4 | What goes in the box | `stimming-o8mp` | S | D1, Tom's rulings |
| ☐ | D5 | The installer | `stimming-p8ak` | S | D3, D4 |
| ☐ | D6 | The release workflow | `stimming-n9nn` | S | D5 |
| ☐ | D7 | The download page | `stimming-yet1` | O | D6, Tom on the design |
| ☐ | D8 | Clean PC, then release | `stimming-df6u` | S | D7, Tom |
| ☐ | **Gate D** | A stranger can check the download | `stimming-ihlf` | Tom | All of D |

## How to see progress

1. **The tracker** above: one line per task, one gate per part.
2. **The scoreboard:** `docs/perf/SCOREBOARD.md`. Two numbers: the share of toys at 5 s or less, and at 3 s or less. It exists after A6, and each toy task updates it.
3. **The guards:** `docs/perf/exempt.json` and `tests/no-cdn.test.mjs`. Their lists only shrink. An empty list means that the part is done.

## Where this ends

The epic closes when all of these are true. Nothing is added to it after Tom says yes; a new idea gets its own bean outside it.

- [ ] **Bench.** The closing run, cold, three times: at least 95% of the toys draw their first frame in 5 s or less, at least 80% in 3 s or less. Every toy over 5 s has a cause and Tom's word beside it.
- [ ] **Vistas.** All 12 are at 5 s or less, or Tom ruled on the exception.
- [ ] **Libraries.** No page loads a script from another host. `docs/guides/library-update.md` was used once.
- [ ] **Desktop.** Gate D passed, or Tom stopped it at Gate D1.
- [ ] **Docs.** `loading.md` and `preload-audit.md` say `Status: done` and link here.

Limits: at most two sessions per toy, one spike for Electron, one pass on 3 to 5 s toys in S and A.

**Not in this plan:** the move to r187, WebGPU ports, frame rate, the host, a new intro, Lab toys outside Slate, macOS and Linux apps, auto-update.

## How an agent takes a task

One session per task. Open it with:

> Do task **<id>** of `docs/plans/fast/<part>.md`. Read `docs/plans/fast/README.md`, then that part's Global Constraints, Review Focus and your task. Invoke the skills it names. Take the bean, follow the steps in order, tick each box in the bean, and stop at the gate.

- Sonnet does the tasks marked S. Opus does those marked O, and reviews each S task's diff.
- A step that does not give the expected result: stop, write what you saw in the bean, and ask. Do not work around a gate.
- Before any edit: `git fetch`, then a worktree from `origin/main`.
