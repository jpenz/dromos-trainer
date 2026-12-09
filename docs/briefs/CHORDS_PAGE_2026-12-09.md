# Dromos brief: the Chords page, grounded in laouto teaching

Date: 9 December 2026. Owner: James. Coordinator: Claude (main session).
Repo: `~/agentforge/repos/dromos-trainer`, branch `feat/chords-page`. Zero-build vanilla JS, one stylesheet, `npm test` gates every change.

## 1. What the owner asked for (his words, tidied)

> Research the best chord fingerings or guides for the laouto in C G D A and how we should play. There should be a page for understanding chords and seeing them in different inversions or positions. There should be material to research on this (blogs, websites, books with fingering guides). Then update any parts of the app where that matters or is impacted.

## 2. Who uses it and how

James plays bouzouki, guitar and steriano laouto, practises for hours, mostly on an iPad or a laptop next to the instrument, sometimes a phone. He looks at the screen from arm's length with an instrument in his hands. The page is a tool (Operate mode): pick a chord, see every way to hold it, pick one, hear it. Little prose.

## 3. Evidence (read what your package needs)

All in `/Users/agentmac/agentforge/work/dromos-research/`:

- `research_laouto_accompaniment_2026-12-09.md`: how the laouto accompanies. Two fingering schools (Zotos: one finger per chord note; Mystakidis: index barre, two movable families, root on the C course and root on the G course). Teachers disagree on leaving the 3rd out. Few chords, about one per bar. Per-dromos chord sets by teacher.
- `research_fifths_chord_systems_2026-12-09.md`: shape systems for fifths tuning, the reach numbers at 71 cm, and the bass-note rule for the re-entrant G course.
- `research_laouto_chords_published_2026-12-09.md` and `verify_laouto_chord_claims_2026-12-09.md`: still being written by other agents. Do not wait for them. The coordinator feeds their results into `js/chord-practice.js`.
- `research_laouto_epirus_scales.md`: the tuning facts.

## 4. Decisions already made (do not reopen)

### 4.1 The laouto

Steriano laouto, courses 4th to 1st: C G D A in fifths. Thick strings C3 G2 D3 A3, so the G course is the lowest sounding course. C, G and D are octave pairs, A is a unison pair. Scale 710 mm. `Tuning` already carries all of this (`open`, `octaves`, `scale`). Never treat course index 0 as the lowest note.

### 4.2 The engine is written: `js/chord-shapes.js` (`window.ChordShapes`)

Pure logic, tested in `test/chord-shapes.test.js`. Do not change its results; if you need a new field, add it and add a test. What it gives you:

- `TYPES`: 14 chord types `{ id, name, symbol, iv, roles, formula, family }`. Ids: `maj min five sus4 sus2 dim aug dom7 min7 maj7 six min6 m7b5 dim7`.
- `shapes(tuning, rootPc, typeId, opts)`: every playable grip, sorted up the neck. `opts.barre` prefers an index barre when two or more notes share the lowest fret. `opts.maxMm` caps the reach (default 127; `REACH.easy` is 100).
- `core(list)`: the best grip for each bass note in each part of the neck (zones `open`, `low`, `mid`, `upper`).
- Each grip: `id` ("2-2-4-0", course order, x = not played), `frets`, `notes[]` (`course, fret, midi, pc, role, roleLabel, group, octaveMidi, finger`), `bass` (`course, role, roleLabel, pc, midi`), `inversion` (index into the type's roles), `inversionName`, `rootCourse`, `movable`, `complete`, `missing`, `doubled`, `lowFret`, `highFret`, `fretSpan`, `mm`, `effort` (`easy | medium | stretch`), `fingerCount`, `barre` (`{fret, from, to}` or null), `opens`, `courses`, `allCourses`, `voicing`, `zone`, `score`.
- `spell(rootName, typeId)`, `symbolOf`, `nameOf`, `identify(tuning, frets)`, `ROLE` (label, long name, colour group per role), `spanMm`, `reachFrets`.

Role colour groups map straight onto the DESIGN.md note roles: `root`, `third`, `fifth`, `seventh`, `other`.

### 4.3 Teaching data: `js/chord-practice.js` (`window.ChordPractice`), owned by the coordinator

The coordinator fills it from the verified research. Code against this shape and render nothing when a list is empty:

- `forScale(scaleId)` returns `[{ teacher, source, chords: [{ semis, type, alt? }], cadence: [{ semis, type }] | null, note }]`. `teacher` keys into `TEACHERS` (display names), `source` into `SOURCES` (`{ cite, type, url }`). `semis` is semitones above the tonic, `type` a `ChordShapes` type id.
- `VIEWS`: `[{ id, title, points: [{ who, says, source }] }]`, short statements of where teachers agree and disagree. These belong in the Coach drawer, not on the page.

### 4.4 The page

- View id `chords`. Nav: `<button data-nav="chords">Chords</button>`, second under "Learn the neck", straight after Fretboard. Top-bar title "Chords". No transport dock (same as `explore`).
- New module `js/chords-page.js`: `window.ChordsModel` (pure: state, cleaning, share hash, matrix building, the sentence builders) and `window.ChordsPage` (controller: `mount(host)`, `show()`, `hide()`, `refresh()`, `open({ rootPc, acc, type })`). Same split and the same host pattern as `js/explorer.js`; it never reads `app.js` state directly. Draw the big neck with `window.NeckExplorer`.
- State per profile in `preferences.chords` (root, accidental, type, selected grip id, options). `js/profiles.js` cleans it through the model's cleaner, the way `explore` is done. Share link `#chords?i=<tuning>&r=<pc>&a=<s|f>&t=<type>&g=<grip id>`.

Layout, top to bottom. Everything above the matrix must fit one iPad landscape screen (1366 x 1024) without scrolling.

1. **Head.** Title is the chord: "D major". Beside it, quiet: the notes "D F♯ A" and the formula "1 3 5". Actions on the right: Strum (the page's one primary button), Arpeggiate, Share.
2. **Root row.** Twelve chips, the same component and spelling logic as the Fretboard page key row (reuse `ExplorerModel.rootName` and its ♯/♭ switch).
3. **Chord row.** Option pills: Major, Minor, 5, 7, m7, maj7, then one "More" select holding sus4, sus2, dim, aug, 6, m6, m7♭5, °7. The pill for "5" carries the title "Root and 5th, no 3rd".
4. **The neck.** Full width. The selected grip: role-coloured markers with a label; a course that is not played shows × at the nut, an open course ○. Every other place the chord's notes fall is a faint dot (the existing "same chord elsewhere" treatment). Fret window: 0 to 12, or shifted so the grip sits inside it when the grip is higher. Vertical neck under 600 px, as on the Fretboard page.
5. **One sentence under the neck**, built from the grip, plain words. Pattern: "Lowest note A, the 5th, on the G course. Strum all four courses." Add "Wide reach: 107 mm." only when `effort` is `stretch`. On an instrument with octave courses add, once per page visit, "The C, G and D courses also sound an octave higher."
6. **The matrix: inversions by position.** This is the heart of the page. Rows are the bass note (Root in the bass, 3rd in the bass, 5th in the bass, and 7th or 6th in the bass for four-note types; for "5": Root, 5th). Columns are the part of the neck: Open, Frets 1 to 4, Frets 5 to 8, Fret 9 and up. Each cell holds one chord box: the best grip for that bass note in that part of the neck (`core`). A cell with more grips shows "1 of 4" with previous and next buttons that step through them in score order. An empty cell shows a quiet "None in reach". The selected cell uses `--accent-subtle`. Tapping a box selects the grip, moves the neck to it and (if sound on select is on) strums it.
   - Chord box: small SVG, courses left to right in physical order (laouto C G D A, guitar E A D G B E), four or five frets tall, thick nut line when it starts at the nut, otherwise the starting fret number at the side. Dots filled in the role colour with the finger number inside (`--on-role`), × and ○ above the nut, a barre drawn as one rounded bar. Under the box: the fret pattern as text ("2 2 4 0") and a "Stretch" tag when `effort` is `stretch`. No other text in the cell.
   - Under 700 px each row becomes a sideways-scrolling strip of boxes with its row label above it.
7. **Selected grip, spelled out.** One compact row per played course: course name, fret, finger, note name, tone ("C · fret 2 · finger 1 · D · root"). Sits beside the matrix on wide screens, under it on narrow ones.
8. **Chords in the scale.** A strip of chips from the Fretboard page's current scale: "I D", "ii Em", "iii F♯m" (use `ScaleLibrary.chords(rootName, offsets, { sevenths: true })`, triads first, a Triads / 7ths switch). Tapping a chip loads that chord here. The current chord's chip is selected. Label: "Chords in D Rast", with a quiet "Change scale" link to the Fretboard page. Map ScaleLibrary quality ids to ChordShapes type ids in the model, with a test; chords with no standard name are skipped.
9. **What laouto teachers play in this dromos.** Only when the instrument is the laouto and `ChordPractice.forScale(scaleId)` is not empty. One line per teacher: name, the chord chips in the current key, then "Cadence: B♭m to C" when given, then the note. Chips load the chord. A quiet "Sources" disclosure at the foot of the page lists each cited source with its type and link (`rel="noopener"`, `target="_blank"`).
10. **Options**, folded behind one "Options" button (the Solo page's layers disclosure is the pattern): Fingers (One finger per note / Index barre; on the laouto the labels read "One finger per note (Zotos)" and "Index barre (Mystakidis)"), Reach (Comfortable only / Include stretches; default include), Labels on the neck (Tones / Notes / Fingers; default Tones), Sound on select, Left-handed (the shared app setting, as on the Fretboard page).

Keyboard: left and right arrows step through the grips in neck order, up and down change the bass row, Enter or Space strums. Focus is never lost after a selection.

### 4.5 Other parts of the app this touches (in this package)

- **Fretboard page chord cards:** each card gets a quiet "Shapes" action that opens the Chords page on that chord (through the host, not by reaching into the other module's state).
- **Coach:** add `explore` and `chords` to the view lists in `js/coach.js` and `api/_lib/validation.js` so the Coach can send a player to either page. This closes a known gap.
- **Page guide:** a `chords` entry in `js/page-guides.js` (what the page is for, how to read a chord box, the bass-note rule on the laouto, the two fingering schools, the disagreement about the 3rd, with the teacher named each time). Keep it short. Render `ChordPractice.VIEWS` there if the guide format allows, otherwise write the three points by hand from section 5.
- **Registration:** `index.html` (nav button, panel skeleton, script tags with `?v=117` like their neighbours), `sw.js` APP_SHELL, `package.json` `check` script, `js/profiles.js` VIEWS, the `NAV_DEFAULT_VIEW` / `VIEW_NAV` / title / transport maps in `js/app.js`.

The coordinator will separately repoint the Comp page's laouto grips to the engine after your package lands. Leave Comp, Changes gym and the Harmony matrix alone.

## 5. What the research says, for the copy

Use these as facts, in plain words, naming the teacher. Do not add to them.

- The laouto's job is to keep the beat and hold the tonal centre. Few chords: the main chords of the dromos, about one per bar (Zotos, reported in Sarakatsianos 2011).
- On the laouto the G course is the lowest note, so a chord's bass is whatever the G course plays. Open C is C with G in the bass; open A (1-2-2-0) and G (2-0-0-2) have the root in the bass.
- Two ways to finger a chord are taught. Zotos: one finger for each note. Mystakidis: the index bars two courses and the other fingers take the rest; his movable shapes come in two families, root on the C course and root on the G course (Skotis 2008, Machairiotis 2015).
- Teachers disagree about the 3rd. Grigoriadis and Mystakidis teach root-and-5th chords under klarino or violin, because those instruments do not play tempered 3rds. Zotos rejects that and always plays a full major or minor chord.
- Reach: this neck is 71 cm. Two frets fit the hand anywhere, three from about fret 3 up, four from about fret 7 up. The page measures reach in millimetres, so a grip marked "Stretch" is a real one.

## 6. Rules that bind this package

- `DESIGN.md` is law: semantic tokens only (no colour literals in JS or CSS outside the token block), the five type sizes and three weights, three radii, control heights 44 / 36 / 28, at most two nested surface levels, no borders on panels, no dashed boxes, accent for the primary action and the current selection only, role colours only on note markers. The tests in `test/redesign-shell.test.js` enforce much of this. Reuse the Fretboard page's `.nx-*` classes where they fit instead of inventing parallel ones; new classes are prefixed `.cx-`.
- No em dashes in any player-facing copy. Sentence case. Plain words.
- Greek rhythms only anywhere a rhythm is named. Every existing feature stays.
- The screen never claims what the audio does not do. If Strum cannot sound an octave pair on some path, the sentence about octave courses must not imply it does.
- Never fabricate a citation. Source text comes only from `ChordPractice.SOURCES`.
- Audio: verify silently. Headless Chrome with `--mute-audio`, never play sound through the machine's speakers.
- Do not commit, do not bump versions, do not push, do not touch `api/release.js`. Do not use `git add`. The coordinator integrates.
- Do not run bulk or recursive deletes.

## 7. Verification you must do yourself and report with evidence

- `npm test` and `npm run check` pass. Add `test/chords-page.test.js` covering the model (state cleaning, share hash round trip, matrix cells, quality-id mapping, the sentence builder for laouto A, D and G and for guitar C) and the shell wiring (nav order, view maps, profiles, page guide, coach view lists, no colour literals, no em dashes in the new files).
- Headless screenshots, puppeteer-core at `/Users/agentmac/agentforge/node_modules/puppeteer-core`, Chrome at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, `--mute-audio`, a fresh profile from `fs.mkdtempSync`. The dev server `dromos-dev` already serves the working tree at `http://localhost:8151/`. Shoot the page with the laouto, the guitar and the tetrachordo bouzouki at 1440 x 900, 1366 x 1024, 834 x 1194 and 390 x 844, in the graphite theme, plus one each in marble and stage. Look at every screenshot yourself and fix what is wrong before reporting.
- Sideways overflow: `isMobile: false` always (an emulated mobile viewport hides overflow; the last team missed real defects this way). Measure `document.documentElement.scrollWidth - innerWidth` at widths 320, 360, 375, 390, 414, 430, 520, 600, 700, 768, 834, 900, 1024, 1180, 1366, 1440 for the Chords page and the Fretboard page, on the laouto, guitar and bouzouki. All zero. The coordinator's sweep is `/Users/agentmac/agentforge/work/dromos-research/team_2026-12-08/COORD/widths.cjs`; copy it into your own folder and add the `chords` view.
- Interaction check in the headless page: select a chord, tap three different matrix cells, step a cell's "1 of n", use the arrow keys, switch instrument, follow a "Shapes" link from the Fretboard page, reload and confirm the state came back, open a share link.
- Keep your scripts and screenshots in `/Users/agentmac/agentforge/work/dromos-research/team_2026-12-09/B/`. Write `REPORT.md` there: what you built, files touched, the checks with their output, the screenshots list, and an honest list of what you did not verify or could not make work.

## 8. Done means

The page exists, reads at a glance from arm's length, shows every inversion in every part of the neck for any chord on any of the five tunings, names the true lowest note, links to and from the Fretboard page, and passes every check in section 7 with evidence.
