# Agent plan and prompt: scale structure, extra notes, teacher notes, my notes

11 Dec 2026. Phase two of the Chords work. Phase one is `CHORDS_BY_NUMBER_2026-12-11.md` (v119). This file is the plan the coordinator runs and the prompt each agent receives.

## The request, as the player put it

> also if there are notes or accidentals to use in a scale somehow show those as a smaller shape or color or something transparent a bit etc. and if there are theory notes or guides or comments etc anything from zotos or other epirus laouto add those or let me be able to add comments you can then research and enhance with ai live in the app etc or i can just add notes and everything needs a better structure or grouping. for example even dropdown of scales think about how to group scales by region or family of scales or how they are used together different types of minor or major or region or how they flow in order and back etc anything like that like nikriz to neveser to nihavent and back or anything like that that would be a common best practice. i dont know if that is right but i think so. turn this into a best in class agent plan and prompt

## The request, as a working prompt

Give every scale in Dromos one well-ordered home, and make the app say what a good teacher would say next to it.

1. **Extra notes.** A dromos is more than its rising scale. Notes that change on the way down, notes pulled toward a neighbour, leading tones at the cadence and notes that only pass through are part of how it is played. Show them wherever a scale is drawn, lighter and smaller than the scale's own notes, each with one line saying when it is used and who says so.
2. **Structure.** Group the scales the way players and teachers think about them: by family (the lower pentachord or tetrachord they share), by colour (major kind, minor kind), by where and how they are used (Epirus laouto, rebetiko and laiko, Western), plus the player's own and recent scales. One picker, the same on every page.
3. **Flow.** Show where a dromos goes and how it comes back: the dromoi that share its notes or its lower half, the dromos heard when the melody rests on a degree, the routes Zotos takes in his own taximia. One tap moves there; one tap comes back. The player's own example, Nikriz to Neveser to Niavent and back, is the test case: build it only as far as the sources support it and say which source.
4. **Teacher notes.** Everything usable that Zotos and the other laouto teachers say about a dromos, a chord, the right hand, the left hand, taximi and style goes next to the thing it is about, with the teacher's name and the source.
5. **My notes.** The player can write a note on any scale or chord, or a free note. Notes are his, stay on his device, travel with his profile, and can be exported.
6. **Research a note.** One button on a note asks the app to check and extend it. First from the app's own sourced library (works offline, no AI). Then, when the Coach service is connected, from the web through an AI model that must return its sources. Anything an AI writes is labelled as an AI draft with its links, is never shown as a teacher's words, and becomes part of the note only when the player keeps it.
7. **Nothing unsourced is presented as teaching.** The rule from phase one stands.

## What the research must settle first (gate 0)

Two agents are reading now. Their files are the only source for the data in this phase.

| File | Settles |
|---|---|
| `work/dromos-research/zotos_families_flows_notes_2026-12-11.md` | Zotos's families, the routes of his taximia, modulation rules, extra notes per dromos, every teacher note with page |
| `work/dromos-research/research_scale_grouping_flows_2026-12-11.md` | Published groupings of dromoi and makams, documented modulations, how secondary notes are drawn, picker and notes UX guidance, labelling of AI text |

Gate 0 passes when: the Nikriz, Neveser, Niavent question has a sourced answer; every family and flow has a named source and page or URL; every extra note has a degree, a role and a source. Anything without a source is dropped or shown as the player's own note, never as teaching.

## The team

| Role | Model | Owns | Does not touch |
|---|---|---|---|
| Coordinator (main session) | main | The plan, the data modules, review of every claim, the ship | n/a |
| Source reader A | Opus | The three laouto theses: families, flows, extra notes, teacher notes | The repo |
| Source reader B | Opus | Published groupings, makam families, display conventions, UX guidance | The repo |
| Data verifier | Opus | Checks every entered family, flow, extra note and teacher note against the page it cites | The repo |
| Builder | Opus | Pages, picker, neck drawing, scale sheet, notes UI, tests | Data modules |
| Design reviewer | Opus | Reads screenshots at five widths and three themes against DESIGN.md and this plan | Code |
| Music reviewer | Opus | Reads the screens as a laouto player: is anything wrong, overstated or misleading | Code |

The coordinator never forwards a hypothesis to a reviewer. Reviewers get the screens and the sources, not the coordinator's conclusions.

## Workstreams and order

### W1. Data (coordinator, after gate 0)

- `js/scale-library.js`: each scale may carry `extra: [{ semis, role, when, src }]`. Roles: `down` (changed on the way down; derived from `descending` where it exists), `pull` (drawn toward a neighbour), `cadence` (leading tone or cadence note), `passing` (passes through), `soft` (sits between the frets; say how teachers imitate it).
- `js/scale-families.js` (new, pure data and lookups, `window.ScaleFamilies`):
  - `LENSES`: the groupings. Each lens is `{ id, label, groups: [{ id, label, hint, scales: [ids], src }] }`. A scale may sit in several groups.
  - `FLOWS`: `{ from, to, relation, degree, says, who, src }`. Relations: same tonic, on the 2nd, on the 4th, on the 5th, a tone below, same notes under another name.
  - `flowsFrom(id)`, `groupsOf(id)`, `lens(id)`.
- `js/teaching-notes.js` (new, `window.TeachingNotes`): `{ id, about: { scale | chord | topic }, who, says, src, page }`, with `forScale(id)`, `forTopic(topic)`, `search(text)`.
- Tests: every id exists in the library; every `src` is a listed source; every flow's two scales really stand in the stated relation (computed from their notes); no text over 200 characters; no em dashes.

### W2. Verification (data verifier, after W1)

Page by page, as in phase one. Output: MATCH, MISMATCH, OVERSTATED, CANNOT READ per item, with exact fixes. The coordinator applies the fixes before the builder sees the data.

### W3. Build (builder, after W2)

1. **Extra notes on every neck.** `js/neck-explorer.js` gains one marker kind, `extra`: about two thirds the size of a scale tone, hollow, in the neutral secondary text colour, never a role colour and never the accent. Fretboard page and the Chords page neck both use it. A legend entry and one switch, "Extra notes", on by default. The formula line reads "1 2 ♭3 4 5 6 ♭7, and (♭2) (♭6) coming down".
2. **One scale picker for the whole app.** Lens tabs across the top (Family, Colour, Use, Mine), search that folds Greek accents and reads formulas, recents first. Fretboard, Chords and every page that picks a scale use the same component.
3. **Flow chips.** Under the scale name on the Fretboard page and under the number row on the Chords page: "Moves to" chips, each naming the relation. Tapping moves the scale (and the key, when the relation is on another degree). A "Back to D Nikriz" chip appears after a move and unwinds the path.
4. **Scale sheet.** One collapsible section, the same on Fretboard and Chords: the notes and formula, extra notes with their one-line reasons, family and flows, chords by number (links to the Chords page), tunes the teacher names, what the teachers say, my notes. It replaces the scattered "about" texts.
5. **My notes.** Add, edit, delete, pin to a scale or a chord, search, export as a text file. Stored in the profile's preferences on the device.
6. **Research a note.** Step one, local: matching teacher notes and library facts, shown with their sources. Step two, when the service answers: an AI draft with links, labelled "AI draft, not checked", with Keep, Edit and Discard. When the service is not connected the button says so in one line and step one still works.
7. Page guide, Coach context, share links, service worker list, tests, DESIGN.md.

### W4. The research service (coordinator and builder)

- `api/notes.js`: takes the note, the scale and chord context and the local matches; returns `{ draft, sources: [{ title, url }], model }`. It must refuse to answer without sources. It never stores the note.
- Provider: the service uses a Claude model with the web search tool when `ANTHROPIC_API_KEY` is set, otherwise Gemini with search grounding through the key the Coach already expects. The system prompt holds the app's rules: name the source for every claim, say when sources disagree, never invent a teacher's view, plain words.
- This needs keys on Vercel that only the owner can add. Until then everything else in this plan works.

### W5. Review and fix (two reviewers in parallel, then the coordinator)

Design reviewer and music reviewer each get the screenshots, the plan and the sources. The coordinator fixes what they find, re-runs the tests and the width sweep, and ships.

## Rules that do not bend

- No sound through the speakers during build or test. Headless Chrome with `--mute-audio` only.
- No em dashes, no italics, sentence case, plain words.
- DESIGN.md is law: tokens only, five sizes, three weights, three radii. Extra notes are a neutral, never a new hue.
- `npm test` and `npm run check` pass at every hand-off. No sideways page scroll from 320 to 3840 px on three instruments.
- Every feature already shipped stays.
- AI text is always labelled, always carries its links, and never enters the teaching library.
- The player's notes never leave the device unless he presses Research, and then only the note and the scale context are sent.
- No version bump, commit or push by any agent but the coordinator. Never `git add -A`.

## Ships as

- **v119:** chords by number (phase one).
- **v120:** extra notes, the picker with lenses, flows, the scale sheet, teacher notes.
- **v121:** my notes and Research a note. The AI step goes live when the keys are on Vercel.

## Done means

- D Nikriz on the laouto: the picker finds it under its family and under minor kind; the sheet lists its extra notes with sources; the flow chips show only the moves the sources support, each with its relation and source; tapping one moves there and the Back chip returns.
- C miroloi: the neutral 3rd and the ♭7 the sources mention show as extra notes, lighter and smaller, with one line each.
- D Rast: the lowered 7th on the way down shows as an extra note on both necks.
- Every teacher note on screen names its teacher and opens its source.
- A note written on D Hijaz is still there after a reload, shows on the Hijaz sheet, exports to a text file, and Research returns the app's own Hijaz facts with sources even with no network.
- With the service connected, Research returns a draft with at least one link or says it found nothing.
- 195 tests or more, all passing; the width sweep clean; two reviews read and answered.
