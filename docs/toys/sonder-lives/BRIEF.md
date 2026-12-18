# Sonder: write the lives behind the windows

Give this brief and `lives.csv` to the writing model. Ask for one batch at a time.

## What this is for

Sonder is a small, quiet web toy: a Vancouver apartment tower at night, seen from across the street. Every window is a furnished room. Some are lit, some are dark, and figures stand or sit in a few of them.

"Sonder" is the feeling that a stranger's life is as full and complicated as your own. The toy exists to give that feeling. You look at a lit window, and for a moment you know one true-sounding thing about who lives there.

The viewer presses a button, and up to five short texts appear beside windows. They stay for about fourteen seconds, then five others take their place. When the viewer zooms in on one home, a card shows a little more about each person in it.

So each text must work alone, at a glance, in the dark, next to four others from different homes. A tower has about two hundred homes. With 2,500 rows, nobody meets the same household twice.

## What to fill in

Each row is one household. The left columns are set; do not change them. Fill the empty cells. Leave a cell with `-` as it is: that person does not exist in this home.

| Column | Set or fill | Meaning |
|---|---|---|
| `id`, `batch` | set | Row number; 50 rows make a batch |
| `household` | set | `a` one adult, `ab` two adults, `ac` one adult and a child, `abc` two adults and a child |
| `age_band` | set | The adults: `young` 20 to 36, `mid` 37 to 60, `old` 66 to 90 |
| `names_from` | set | The background the names come from. It is not the subject of the text |
| `window_shows` | set | What the viewer can see in the window. `anything` means nothing special. Otherwise the text must fit it |
| `theme` | set | What the text is about, loosely. Do not name the theme |
| `mood` | set | How it feels. Never write the mood word |
| `a_name`, `b_name`, `c_name` | fill | First names only. `c` is the child |
| `a_age`, `b_age`, `c_age` | fill | A number, or words for a baby: `11 weeks`. A parent is at least 20 years older than the child, unless the theme says otherwise |
| `light_on` | fill | The line beside a lit window. At most 55 characters |
| `light_off` | fill | The same home, same evening, light out. At most 55 characters |
| `a_more`, `b_more`, `c_more` | fill | One or two sentences about that person, for the card. At most 110 characters |

## How to write it

1. Write what a neighbour who knew everything would say in one breath. Plain facts, present tense, third person, no name in the line: the name already stands above it.
2. One concrete detail beats any feeling. An object, a time, an amount, a street, a dish, a sentence someone said. Let the reader supply the emotion.
3. `light_on` is tonight: what is going on in there now. `light_off` is not `light_on` with "Asleep" in front. They may be out, at work, lying awake, or asleep. Give it its own fact.
4. The `more` lines add something new: a past, a want, a contradiction, a thing the other person does not know. They never repeat or explain `light_on`.
5. In a home of two or three, each person gets their own life. They do not all talk about the same event.
6. Most lives are ordinary. Let many rows be small: a parcel, a pan, a bus, a bad haircut. Keep tragedy rare, and let good things happen.
7. Vary the shape. Not every line is a short sentence and a twist. Use fragments, long lines, a list, a quote, a question someone asked.

## What to avoid

- The two-beat punchline: "Bought the ring. Has not asked." One in a whole batch at most.
- One opening for most rows. Batch 1 began 36 of 50 `light_on` lines with an -ing verb ("Sorting...", "Checking..."), and many `light_off` lines with an object and "both asleep" or "lights out". At most one row in five may open either way.
- Greeting-card wisdom, quips, whimsy, morals, and lines that comment on loneliness or the city.
- Stock details: unopened letters, unsent messages, an empty chair, a late father's watch, one unpacked box, a phone that does not ring.
- Round, writerly counts in every row ("eleven years", "nineteen days").
- A background as a story. People have jobs, grudges and hobbies. No stereotypes about food, work, faith or migration.
- Real people, brand names, sexual content, graphic violence, suicide, crime as decoration.
- Anything about a child that is frightening or puts the child at risk.
- Exclamation marks, emoji, em dashes, hashtags, quotation marks round the whole line.

## The shape of a good row

These show the level of detail. Do not reuse them.

| Field | Text |
|---|---|
| set | `ab`, `mid`, Punjabi, anything, a repair or a broken thing, stubborn |
| names | Harjit, 52 · Amrit, 49 |
| `light_on` | The dishwasher is in pieces on a bedsheet again. |
| `light_off` | Both awake, listening to the dishwasher drip. |
| `a_more` | Fixes elevators for a living and will not pay a man to fix a pump. |
| `b_more` | Has found a used one in Surrey for eighty dollars. The seller holds it until Friday. |

## How to hand it back

- Return CSV in the same columns and order, with the header, 50 rows per batch. Put every text cell in double quotes; write a double quote inside a cell as `""`.
- Keep `id` and all set columns exactly as they were.
- When a batch is back: `node tools/sonder-lives.mjs <batch.csv>` checks it, puts it in `lives.csv` and writes the toy's texts.
- Before you return a batch, read the 50 `light_on` lines as one list. Rewrite any two with the same shape, object or opening word pattern. Within a batch, no first name appears twice.
- Check the character limits. A line that is too long is cut off on screen.

## Prompt to paste

> You are writing for Sonder. Read BRIEF.md first, then lives.csv. Fill batch 1 only (ids 0001 to 0050) and return it as CSV. Wait for my notes before batch 2.
