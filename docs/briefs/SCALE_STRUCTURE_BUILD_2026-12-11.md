# Build brief: extra notes, one grouped scale picker, flows, the scale sheet (v120)

11 Dec 2026. Second of three steps. The plan is `SCALE_STRUCTURE_AND_NOTES_PLAN_2026-12-11.md`; the page it extends is described in `CHORDS_BY_NUMBER_2026-12-11.md`. The player's own notes and the AI research button are v121 and are not part of this brief.

## What the player asked for

> if there are notes or accidentals to use in a scale somehow show those as a smaller shape or color or something transparent a bit ... theory notes or guides or comments, anything from zotos or other epirus laouto, add those ... everything needs a better structure or grouping, for example even the dropdown of scales: group scales by region or family or how they are used together, different types of minor or major, or how they flow in order and back, like nikriz to neveser to nihavent and back

## What the sources settled

- Zotos groups his dromoi in five families: Rast (Tsargiah, Rast), Segiah (Segiah, Houzam, Moustaar), Hijaz (Hijaz, Hijazkar, Evic), Ousak (Ousak, Kiourdi, Katsigiar), Nikriz (Nikriz, Niavent, Neveser). Sabah stands alone. The pentatonics sit outside the families.
- Nikriz, Neveser and Niavent are a family, and his taximia move between them on the same tonic. His Niavent taximi never reaches Neveser, so the page shows the moves that were seen and says where.
- 49 moves between dromoi are entered, each with the taximi, rule or tune it was read in and the page.
- 21 scales have extra notes: notes that come in on the way down or up, notes pulled toward a neighbour, notes touched in passing, notes the teacher's chords add.
- 70 one-line notes from Zotos, Mystakidis, Grigoriadis and Hatzopoulos, by dromos and by topic.

An independent reader is checking every one of these against the thesis pages. The coordinator applies its corrections to the data; build against the API, not against today's values.

## The data you build on (do not edit these files)

| File | Global | What it gives |
|---|---|---|
| `js/scale-library.js` | `ScaleLibrary` | `extras(id)`: `[{ semis, role, says, source: { url, type } or null, page }]`, lowest first. `EXTRA_ROLES`: `[{ id, label }]` for down, up, pull, passing, chord. |
| `js/scale-families.js` | `ScaleFamilies` | `LENSES` (`family`, `colour`, `use`: `{ id, label, hint }`). `lens(id)`: `[{ id, label, hint, scales: [ids], src, page }]`; in `use` a scale can sit in several groups. `familyOf(id)` (label, says, kept, who, src, page) or null. `alone(id)` for Sabah and the pentatonics. `siblings(id)`. `flowsFrom(id)`: `[{ to, toName, at, relation, part, partLabel, seen, seenLabel, where, inFamily, changes: [{ from, to }], who, src, page }]`. `flowsBack(id, toId, at)`. `sameNotes(id)`: other entries with the same notes. `zotosName(id)`. |
| `js/teaching-notes.js` | `TeachingNotes` | `forScale(id)`, `forTopic(topic)`, `search(text)`; `TOPICS`, `WHO`. A note: `{ id, dromos, topic, who, says, src, page }`. |
| `js/chord-practice.js` | `ChordPractice` | `SOURCES[src]` gives `cite`, `type`, `url` for every `src` above. `tunes(id)`. |

`at` is where the new tonic sits in semitones above the current one. Moving along a flow sets the key to `(key + at) mod 12` and the scale to `to`. `changes` lists, for a same-tonic move, the note that goes and the note that comes (semitones); name them as degrees with `ScaleLibrary.degreeLabels` or the page's own degree helper.

## What to build

### 1. Extra notes on every neck

- One new marker kind in `js/neck-explorer.js`: `extra`. About two thirds the diameter of a scale tone, hollow, 1.5 px ring in `--ink-2` (the secondary text colour), the degree label inside in `--ink-2`, in parentheses when the label fits: `(♭7)`. Never a role colour, never the accent, never colour alone: the size, the hollow ring and the parentheses carry it. Contrast of ring and label against the neck at least 3:1 in all three themes; measure it.
- Fretboard page: when the current scale has extras, draw them with the scale. One switch, "Extra notes", on by default, stored with the page's other options. The formula line under the scale name reads, for Rast, `1 2 3 4 5 6 7 · also (♭7) coming down`; group by role using `EXTRA_ROLES` labels.
- Chords page: in scale mode the neck's ghost positions already show where chord tones sit; do not add scale extras there. Instead the tile flag "adds A♭" stays as it is.
- A legend entry "(♭7) extra note" wherever the neck legend lists marker kinds.
- Tapping or hovering an extra note shows its one line (`says`) and its source, the way other neck notes show their details. Keyboard reachable.
- Audio: extra notes are not part of the scale playback unless the page already plays the descending form; if it does, the descending run uses the descending notes. The screen must not claim what the audio does not do.

### 2. One scale picker for the whole app

Today the Fretboard page and the Chords page each have their own. Make one component (`js/scale-picker.js`, `window.ScalePicker`, classes `.sp-`), and use it on both, and on any other page that lets the player choose a library scale.

- A search box on top: name, Greek name with or without accents, alias, degree formula ("1 b3 4 5 b7").
- Under it a row of chips, one selected: Family · Major or minor · Where it is played · Mine. The first three come from `ScaleFamilies.LENSES`; Mine is the player's saved scales and recent scales. The chosen chip is remembered per profile.
- The list is sectioned by `lens(id)` groups: a sticky group header with the label, the hint in small text under it, then rows. A row: name, Greek name, formula, and a small "disputed" mark where the library says so. In "Where it is played" a scale may appear under two headers; that is intended.
- Recents (last five) sit above the groups in every lens.
- Typing filters across all groups and hides empty ones. Arrow keys move, Enter chooses, Escape closes and returns focus. Follow the WAI-ARIA combobox with listbox popup pattern, groups as `role="group"` with a label.
- Phone: a bottom sheet (`<dialog>`), full width, chips scroll sideways, 44 px rows. Desktop and iPad: a popover anchored to the button.
- The button that opens it shows key, name and formula, as the Chords page does now.

### 3. Flow chips: where this dromos goes, and the way back

- On the Fretboard page under the scale name, and on the Chords page in the `#chordsRelated` slot (fill `relatedScales`): a line "Moves to" and chips from `flowsFrom(id)`.
- A chip reads the name and the relation: "Neveser · same tonic", "Ousak · on the 2nd", "Hijaz · on the 5th (lower four notes)". Family members first, then the rest, each list in the order given. More than six: show six and a "More" chip.
- Tapping a chip moves the key and the scale, and a "Back to D Nikriz" chip appears first in the row. The page keeps the trail (up to eight steps) so Back unwinds one step at a time; choosing a scale from the picker clears the trail.
- Under the chips, for the chip in focus or just used, one line: what changes ("the 6th drops, the 7th rises") from `changes`, then `seenLabel`, `where`, and the source short name with its page, linked to the source.
- "Same notes as" is a separate, quieter line from `sameNotes(id)`: "Same notes as Poimenikos".
- No flows are invented. Scales with none show nothing.

### 4. The scale sheet

One collapsible block, the same component on Fretboard and Chords (`.ss-` classes), closed by default on phones, open on wide screens. Sections, each hidden when empty:

1. Notes: formula, the notes in the current key, and extra notes each with its line and source.
2. Family: the family label, what Zotos says of it (`says`), what the thesis found in his taximia (`kept`), the other members as chips. For Sabah and the pentatonics, the `alone` line.
3. Moves to: the same chips as section 3 above, in full.
4. Chords by number: the main chords as numerals and names, and a link "Open in Chords" (on the Chords page this section is hidden).
5. Tunes Zotos names (`ChordPractice.tunes`).
6. What the teachers say: `TeachingNotes.forScale(id)`, each with the teacher's name from `WHO`, the text, and the source short name and page as a link.
7. Sources: every source cited above, once, with type and link.

The sheet replaces the scattered "about this scale" text on the Fretboard page; the library's own `note` moves to the top of section 1.

### 5. The teachers, by topic

A new section on the Concepts page, "From the laouto teachers": the seven `TOPICS` as a row of chips, the notes of the chosen topic under it, and a search box (`TeachingNotes.search`). Every note shows teacher, text, source and page. On the Chords page, a link "What the teachers say about chords" opens it on the chords topic.

### 6. Wiring

Register `js/scale-families.js`, `js/teaching-notes.js` and `js/scale-picker.js` in `index.html` (after `chord-practice.js`; use the version number the other scripts carry), in the `sw.js` cache list and in `package.json`'s `check`. Page guides, Coach context (current family and flows, briefly), share links (the trail is not shared; scale and key are).

## Rules

- No sound. Headless Chrome with `--mute-audio` only. Never open a visible browser.
- No em dashes, no italics, sentence case, plain words. Do not write any sentence about music that is not in the data modules; if the page needs one, ask the coordinator.
- DESIGN.md is law. Extra notes use an existing neutral token.
- Every shipped feature stays, on every page you touch. The Fretboard page is the most used page in the app: change only what this brief names.
- `npm test` and `npm run check` pass; `widths.cjs` prints NO OVERFLOW, NO PAGE ERRORS. Add tests for every new pure function and for the picker's grouping, search and keyboard model.
- You do not bump versions, commit or push. Never `git add -A`.
- Phone first screen: after your work the Fretboard page and the Chords page still show the neck (Fretboard) or the tile row (Chords) on a 390 by 844 screen without scrolling.

## Done means

- Laouto, D Nikriz, Fretboard: the neck shows the scale and three smaller hollow notes, (♭2), (4) and (7); the formula line names them by role; the picker finds Nikriz under "Nikriz family", under "Minor kinds" and under "Mainland folk song" and "Rebetiko and laiko"; "Moves to" offers Niavent and Neveser on the same tonic; tapping Neveser moves there and "Back to D Nikriz" returns; the sheet shows the family text, the tunes, at least three teacher notes and their sources.
- C Rast: (♭7) shows on the neck as coming down. "Moves to" offers Ousak on the 2nd; after the move the key is D and the scale is Ousak (Zotos); Back returns to C Rast.
- C miroloi: (♭3) and (♭7) show as extra notes with their lines; no flows; the sheet says the pentatonics sit outside the families.
- C Ionian: no extras, no flows, no teacher notes; the sheet shows notes and "Same notes as Matzore (Tsargiah), Rast".
- The same picker opens from Fretboard and Chords, with the same last-used chip.
- Concepts shows the teachers' notes by topic, searchable.
- Screenshots read at 390, 834, 1366 and 3840 px in Graphite, plus Marble and Stage at one width each.
