# Build brief: under the scale board (chords, progressions, target notes), extra notes, one grouped scale picker, flows, the scale sheet (v121 and v122)

11 Dec 2026. Second of three steps. The plan is `SCALE_STRUCTURE_AND_NOTES_PLAN_2026-12-11.md`; the page it extends is described in `CHORDS_BY_NUMBER_2026-12-11.md`. The player's own notes and the AI research button come after and are not part of this brief. Item 0 shipped as v121. Items 1, 2 and 3 are v122; items 4 and 5 are v123.

## What the player asked for

> if there are notes or accidentals to use in a scale somehow show those as a smaller shape or color or something transparent a bit ... theory notes or guides or comments, anything from zotos or other epirus laouto, add those ... everything needs a better structure or grouping, for example even the dropdown of scales: group scales by region or family or how they are used together, different types of minor or major, or how they flow in order and back, like nikriz to neveser to nihavent and back

And, after seeing the Chords page:

> there should be chord charts and then common patterns or progressions to play and the target notes to hit on each chord through the progression, below the scale board, and it's easy to see everything

That last request is item 0 below and it leads the release. If time runs short, items 0, 1 and 2 ship first.

## What the sources settled

- Zotos groups his dromoi in five families: Rast (Tsargiah, Rast), Segiah (Segiah, Houzam, Moustaar), Hijaz (Hijaz, Hijazkar, Evic), Ousak (Ousak, Kiourdi, Katsigiar), Nikriz (Nikriz, Niavent, Neveser). Sabah stands alone. The pentatonics sit outside the families.
- Nikriz, Neveser and Niavent are a family, and his taximia move between them on the same tonic. His Niavent taximi never reaches Neveser, so the page shows the moves that were seen and says where.
- 57 moves between dromoi are entered, each with the taximi, rule or tune it was read in and the page.
- 21 scales have extra notes: notes that come in on the way down or up, notes pulled toward a neighbour, notes touched in passing, notes the teacher's chords add.
- 71 one-line notes from Zotos, Mystakidis, Grigoriadis and Hatzopoulos, by dromos and by topic.

An independent reader checked all 156 entries against the thesis pages and its 33 corrections are in. Zotos's chord phrases from five written-out tunes were read bar by bar by two readers (18 of 22 agreed; the four that did not were corrected or left out); 14 are entered and arrive through `ScaleProgressions.forScale` as entries of kind `phrase`. Build against the API, not against today's values.

## The data you build on (do not edit these files)

| File | Global | What it gives |
|---|---|---|
| `js/scale-library.js` | `ScaleLibrary` | `extras(id)`: `[{ semis, role, says, source: { url, type } or null, page }]`, lowest first. `EXTRA_ROLES`: `[{ id, label }]` for down, up, pull, passing, chord. |
| `js/scale-families.js` | `ScaleFamilies` | `LENSES` (`family`, `colour`, `use`: `{ id, label, hint }`). `lens(id)`: `[{ id, label, hint, scales: [ids], src, page }]`; in `use` a scale can sit in several groups. `familyOf(id)` (label, says, kept, who, src, page) or null. `alone(id)` for Sabah and the pentatonics. `siblings(id)`. `flowsFrom(id)`: `[{ to, toName, at, relation, part, partLabel, seen, seenLabel, where, inFamily, changes: [{ from, to }], who, src, page }]`. `flowsBack(id, toId, at)`. `sameNotes(id)`: other entries with the same notes. `zotosName(id)`. |
| `js/teaching-notes.js` | `TeachingNotes` | `forScale(id)`, `forTopic(topic)`, `search(text)`; `TOPICS`, `WHO`. A note: `{ id, dromos, topic, who, says, src, page }`. |
| `js/scale-chords.js` | `ScaleChords` | `ladder(scale)` and `pick(step, depth)`, as the Chords page uses them. A chord: `{ rootPc, type, symbol, name, roman, from, who, fits, outside, twin?, writtenFrom? }`. `ladder.chordAt(semis, type)` names any chord in the key. |
| `js/scale-progressions.js` | `ScaleProgressions` | `forScale(scale)`: `[{ id, kind, label, who, src, page, ours, says, unit, metre?, tier?, steps: [chord + len], romans }]` (`unit` is what `len` counts: "bars", or "beats" or "eighths" in a tune phrase), sourced orders first. Kinds: `phrase` (a tune as Zotos plays it), `cadence` (a teacher's cadence), `loop` (a teacher's main chords in a practice order; `ours` is true and `says` states it), `bank` (the Harmony matrix: bouzouki and guitar practice), `scale` (a scale with nothing on file: its own chords, `ours`). `targets(scale, chord)`: `[{ pc, name, role, long, group, inScale, degree, lead }]`, the chord's notes; `lead` marks the note that names the chord (the 3rd, or the root when there is none). `moves(scale, from, to)`: `{ held, steps: [{ from, to, by }], leaps }`. `movesText(scale, from, to)`: one sentence, for example "Hold D. F♯ up to G. A up to B♭." `scale` is `{ id, rootPc, acc, offsets }`. |
| `js/chord-practice.js` | `ChordPractice` | `SOURCES[src]` gives `cite`, `type`, `url` for every `src` above. `tunes(id)`. |

`at` is where the new tonic sits in semitones above the current one. Moving along a flow sets the key to `(key + at) mod 12` and the scale to `to`. `changes` lists, for a same-tonic move, the note that goes and the note that comes (semitones); name them as degrees with `ScaleLibrary.degreeLabels` or the page's own degree helper.

## What to build

### 0. Under the scale board: chord charts, progressions, target notes

The Fretboard page today ends with two rows of stacked triads and sevenths ("Chords in D Rast"). Those rows contradict the teachers (a major 7th on the tonic of Rast) and show no shapes. Replace them with three blocks, in this order, directly under the neck and its legend. One shared component (`js/progressions-view.js`, `window.ProgressionsView`, classes `.pg-`) so that the Chords page shows the same progressions.

**a. Chord charts.** Heading "Chords in D Rast". One row of tiles by number from `ScaleChords.ladder`, with the same depth control as the Chords page (Root, Root + 5th, Chord, 7th; default Chord; one stored setting shared by both pages). A tile shows the numeral, the chord name, the Main mark, and a small chord chart: the grip the Chords page would select first for this chord on the current instrument, drawn with the Chords page's own small grip renderer. Teacher extras follow the row as they do on the Chords page. A link on the current tile, "Grips and inversions", opens the Chords page on that scale, key and chord. Phones: the row scrolls sideways with the current tile kept in view; tiles are at least 44 px tall targets.

**b. Progressions.** Heading "Progressions". The list from `ScaleProgressions.forScale`. A row: the label and who it comes from ("Cadence · Christos Zotos"), then the chords in order as boxes: numeral above, chord name under, and under that the target notes in small text with the lead note in weight 600 ("G **B♭** D"). Lengths show as a small count on the box, in the progression's `unit` ("2 bars", "4 beats", "5 eighths"); for `bars` only when a box has more than one. A tune phrase also shows its `metre` beside the label ("Trygona, bars 5 to 8 · 3/4, tsamiko"). Where `ours` is true the row carries the text tag "Practice order" and `says` is shown under the row when it is open. Sourced rows show the source short name linked to the source, with the page when there is one. Bank rows show `tier` as their tag. Show the first four rows and a "More" control when there are more.
Choosing a row opens it: its boxes become the stepper. One box is current. Previous and Next buttons, and the left and right arrow keys when the stepper has focus, move along it and wrap at the end. Choosing a chord tile in block a while no row is open also sets a current chord.

**c. Target notes on the scale board.** When a chord is current the neck changes to target view:
- The chord's notes are drawn as full-size filled dots in the note role colours (root, 3rd, 5th, 7th), with roles counted from the chord, not from the key. The lead note carries the selection ring.
- Every other scale note stays, drawn in the quiet "other scale note" style, so the player sees the path between targets.
- A chord note that is not in the scale (`inScale` false) is still drawn as a target; the line under the neck names it: "B is not in the scale."
- Labels follow the page's Labels option: note names, or the role in the chord (R, 3, 5, 7), or none.
- One line under the neck, where the legend sits: "On Gm aim for B♭ (the 3rd), then G and D." and, from the second chord on, the sentence from `movesText` with the chord before: "From D: hold D. F♯ up to G. A up to B♭." The legend switches to the chord's roles while target view is on.
- A "Scale only" button clears the current chord and returns the neck to the plain scale. Changing key, scale or instrument keeps the open progression by id when it still exists, else clears it.

**Easy to see everything.** This is the test of the layout:
- At 1440 by 900 and at 1366 by 768, with a progression open, the whole neck, the open progression's boxes and the target line are in the viewport together with no scrolling. Make the neck (with its string labels and fret numbers) stick under the page header while the blocks below scroll, or lay the blocks out so they fit; measure it.
- At 834 by 1194 and 1194 by 834 the same holds.
- At 390 by 844 the neck sticks to the top of the viewport while the chord charts and progressions scroll under it, and stepping never scrolls the page. The open progression's current box is in view after every step.
- No block hides behind the sticky neck: scroll margins account for it, and focus is never under it.

**Chords page.** In scale mode add the same Progressions block under the number row (same component, same open row and current step, kept in sync with the selected tile). Stepping selects the chord, so its grips show as they do now. The target-note text sits under each box as on the Fretboard.

**Sound.** No new playback in this release, and no control that implies it. Existing Strum and Arpeggiate on the Chords page act on the current chord as before.

### 1. Extra notes on every neck

Token names below follow the plan's wording; use the tokens DESIGN.md has today (the secondary text colour is `--text-2`). v121 already uses a full-size hollow dot in a role colour for a chord note outside the scale in target view; an extra note is smaller, neutral and in parentheses, so the two never look alike. In target view (a chord is current) extra notes are not drawn.

- One new marker kind in `js/neck-explorer.js`: `extra`. About two thirds the diameter of a scale tone, hollow, 1.5 px ring in `--ink-2` (the secondary text colour), the degree label inside in `--ink-2`, in parentheses when the label fits: `(♭7)`. Never a role colour, never the accent, never colour alone: the size, the hollow ring and the parentheses carry it. Contrast of ring and label against the neck at least 3:1 in all three themes; measure it.
- Fretboard page: when the current scale has extras, draw them with the scale. One switch, "Extra notes", on by default, stored with the page's other options. The formula line under the scale name reads, for Rast, `1 2 3 4 5 6 7 · also (♭7) coming down`; group by role using `EXTRA_ROLES` labels.
- Chords page: in scale mode the neck's ghost positions already show where chord tones sit; do not add scale extras there. Instead the tile flag "adds A♭" stays as it is.
- A legend entry "(♭7) extra note" wherever the neck legend lists marker kinds.
- Tapping or hovering an extra note shows its one line (`says`) and its source, the way other neck notes show their details. Keyboard reachable.
- Audio: extra notes are not part of the scale playback unless the page already plays the descending form; if it does, the descending run uses the descending notes. The screen must not claim what the audio does not do.

### 2. One scale picker for the whole app

Today the Fretboard page and the Chords page each have their own. Make one component (`js/scale-picker.js`, `window.ScalePicker`, classes `.sp-`), and use it on both, and on any other page that lets the player choose a library scale.

- A search box on top: name, Greek name with or without accents, alias, degree formula ("1 b3 4 5 b7").
- Under it a row of chips, one selected: Family · Major or minor · Where played · Mine. The first three come from `ScaleFamilies.LENSES`; Mine is the player's saved scales and recent scales. The chosen chip is remembered per profile.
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

Register `js/scale-families.js`, `js/teaching-notes.js`, `js/scale-progressions.js`, `js/progressions-view.js` and `js/scale-picker.js` in `index.html` (`scale-progressions.js` after `modes.js`, `scale-chords.js` and `scale-families.js`) (after `chord-practice.js`; use the version number the other scripts carry), in the `sw.js` cache list and in `package.json`'s `check`. Page guides, Coach context (current family and flows, briefly), share links (the trail is not shared; scale and key are).

## Rules

- No sound. Headless Chrome with `--mute-audio` only. Never open a visible browser.
- No em dashes, no italics, sentence case, plain words. Do not write any sentence about music that is not in the data modules; if the page needs one, ask the coordinator.
- DESIGN.md is law. Extra notes use an existing neutral token.
- Every shipped feature stays, on every page you touch. The Fretboard page is the most used page in the app: change only what this brief names.
- `npm test` and `npm run check` pass; `widths.cjs` prints NO OVERFLOW, NO PAGE ERRORS. Add tests for every new pure function and for the picker's grouping, search and keyboard model.
- You do not bump versions, commit or push. Never `git add -A`.
- Phone first screen: after your work the Fretboard page and the Chords page still show the neck (Fretboard) or the tile row (Chords) on a 390 by 844 screen without scrolling.

## Done means

- Laouto, D Hijaz, Fretboard: under the neck, seven chord tiles with small chord charts (D, E♭°7, F♯°, Gm, A°, B♭+, Cm), then Progressions led by "Mantili, bars 18 to 22 · 7/8, kalamatianos: D, Cm, E♭°, D" and followed by "Cadence · Christos Zotos: D, Cm, D". Opening the cadence and stepping to Cm lights C, E♭ and G on the neck with E♭ ringed, keeps the other Hijaz notes visible in the quiet style, and the line reads "From D: D down to C. D up to E♭. F♯ up to G." "Scale only" restores the plain scale. Zotos's rows never show a major chord on the flat 2nd; the row with E♭ major names Mystakidis.
- C Pogonisio minor pentatonic: the cadence Cm, G, Cm; on G the neck shows B and D as targets and the line says they are not in the scale.
- C miroloi: one progression, C (root only), B♭, C, tagged "Practice order", with the Parakalamos source.
- C Ionian on guitar: Harmony matrix progressions (Dm7, G7, Cmaj7 among them) with their tier tag; C Lydian: one row, "The scale's own chords, home and away", tagged "Practice order".
- The measured layout checks in item 0 pass at every size listed, in Graphite, with one check each in Marble and Stage.
- The Chords page shows the same progression rows for the same scale and key, and stepping there changes the selected tile and the grips.
- Laouto, D Nikriz, Fretboard: the neck shows the scale and three smaller hollow notes, (♭2), (4) and (7); the formula line names them by role; the picker finds Nikriz under "Nikriz family", under "Minor kinds" and under "Mainland folk song" and "Rebetiko and laiko"; "Moves to" offers Niavent and Neveser on the same tonic; tapping Neveser moves there and "Back to D Nikriz" returns; the sheet shows the family text, the tunes, at least three teacher notes and their sources.
- C Rast: (♭7) shows on the neck as coming down. "Moves to" offers Ousak on the 2nd; after the move the key is D and the scale is Ousak (Zotos); Back returns to C Rast.
- C miroloi: (♭3) and (♭7) show as extra notes with their lines; no flows; the sheet says the pentatonics sit outside the families.
- C Ionian: no extras, no flows, no teacher notes; the sheet shows notes and "Same notes as Matzore (Tsargiah), Rast".
- The same picker opens from Fretboard and Chords, with the same last-used chip.
- Concepts shows the teachers' notes by topic, searchable.
- Screenshots read at 390, 834, 1366 and 3840 px in Graphite, plus Marble and Stage at one width each.

## As built in v122 (items 1 to 3), after the design and code reviews

- An extra note on the neck is bare text in parentheses, small and quiet, with no ring. Filled means root, 3rd, 5th or 7th; a ring means another scale note; parentheses mean an extra note. With labels off it is a small hollow dot. Extra notes are not drawn in target view.
- Each extra note carries its degree name in `ScaleLibrary.extras()` (`degree`). The page does not derive it.
- One explanation slot sits under the chips on both pages. It shows "Same notes as ..." by default, an extra note's line after a tap, and what changed after a move. Its height depends on the scale only.
- Chips name the scale as the title will read after the tap ("Ousak (Zotos) on the 2nd", "Ousak (Kiourdi)"). Back comes first. A chip that equals the Back target is hidden, and a move that lands on the previous step counts as Back.
- Search covers every scale and the saved ones whatever the lens; names that start with the query come first.
- Phones: the scale title opens the picker, the picker is a sheet of fixed height, and the "Notes on the neck" grid sits inside Settings.
- Sentences shown on their own name their speaker (`seenText` on flows; a test forbids an unnamed "he" or "his").
- Not built: Coach context for extras and flows (the server strips unknown context fields; the Fretboard page sends none).

## As built in v123 (items 4 and 5), after the design and code reviews

- The scale sheet (`js/scale-sheet.js`, `.ss-`) is the last block on the Fretboard and Chords pages: "About D Nikriz", closed by default on phones, open on wider screens. The Fretboard About button opens it and scrolls to it without saving the choice.
- Three bands: the scale (Notes, Family, Moves to, Tunes), What the teachers say, Sources. The next release puts "My notes" beside the teachers.
- The sheet does not repeat the page: no degree row (the formula line has it), no "Same notes as" (the slot above the neck has it), no chords section (the tiles have it; the Fretboard's chord row carries "Open in Chords").
- Family is a heading that names the members as text; only Moves to has chips, and they share the Back trail with the chips above the neck.
- Citations inside the sheet are the page alone ("p. 58"); the source is listed once in Sources.
- On Chords the sheet is the one place for teacher notes and sources. In Any chord mode a teacher's chords stay tappable chips, passed in by the page.
- Concepts has "What the teachers say" above the research shelf: seven topics, search, each note with teacher, source and page. `#concepts?topic=<id>` links to a topic.
- A note or family line reads on its own (it names its family, its rule and its player); a test enforces it. A statement shown as a family line or a move is not repeated as a teacher note.

## As built in v124 (my notes), after the design and code reviews

- `js/my-notes.js` (`window.MyNotes`): the player's own notes, one localStorage key per player (`dromos-my-notes-v1:<profileId>`). A note belongs to a scale (any key), a saved board, or nothing (General). Nothing in it makes a network call; tests run the Coach context and the share links with notes present and find no note text.
- A "Note" button beside Set root and About opens the sheet, scrolls to My notes and focuses a new-note editor. On phones Share moved into Settings so the row stays on one line and the neck does not move.
- Sheet order: Scale notes, My notes, Family, Moves to, Tunes, What the teachers say, Sources. The player's notes sit on a quiet card with no speaker label; teacher notes stay plain text.
- Edit and Pin on each note; Delete note is inside the editor and gives Undo. A draft is kept through key changes, page switches, Escape and Cancel until Save or Clear.
- Two tabs on one player merge by note id on every save; deleted ids are remembered; a lossy load is backed up before the next save.
- Concepts: "Teachers / My notes" switch. My notes is grouped by scale with filter chips, search, Add a note under the search box, and Export / Import of a plain text file that round-trips without loss.
- Not built here: Research a note. `noteHtml` has a slot under a note for it.

## Built on feat/note-research, not released (Research a note)

Held until the owner picks the AI service and adds its key. No real adapter is registered, so `researchAvailable` is false and nothing about research shows.

- Server: `api/notes.js` (GET availability, POST one run), `api/_lib/notes-handler.js`, `api/_lib/research.js` (adapter contract, registry, result cleaning). `research_runs` holds profile id, a salted hash of the address and a time, never note text. Limits: 6 an hour and 20 a day per profile, 20 a day per address, `RESEARCH_DAILY_CAP` (default 60) for everyone, claimed in one locked statement. 95 s timeout, 120 s function limit.
- Result rules, identical on server and client (`js/my-notes.js`), held level by `test/notes-parity.test.js`: http and https only; social, messaging, short-link and redirector hosts dropped; a finding with no source is dropped; hidden direction characters removed; `#`, `_` and a lone `<` are kept.
- Adapter requirements (top of `api/_lib/research.js`): cite only URLs the search tool returned, never fetch from this server, pass the note as untrusted data, honour the abort signal, return a short model label.
- Client: `js/note-research.js`; the draft is stored on the note as `research`; the confirm quotes what is sent every time; the draft box is the one documented rule-plus-fill exception in DESIGN.md.
- Before release: write the real adapter, run the claim SQL against a real Neon database on a preview, check client-disconnect abort on Vercel, bump to v125.

