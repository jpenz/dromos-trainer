# Brief: Chords by number (Chords page, second pass)

11 Dec 2026. Follows `CHORDS_PAGE_2026-12-09.md` (v118). Read that brief, `DESIGN.md` and `PRODUCT.md` first.

## The request, as the player put it

> zotos neveser chords are the standard so include those. anything zotos has you can find include also. the scales and other material we need to have are the minor pentatonic and the chords that support 1 b3 4 5 b7 and also the miroloi and then the scale for miroloi is 1 2 4 5 6. i also want to be able to see the chords and inversions of the chords by interval position or number system I IV V VII etc as example for any scale. also think about how chords are used, sometimes it's just the root. improve this as a prompt and run it. do all the research you need and make this page even better and more 4k hdr and better user experience. think about the best practices and latest toolkits to use for a web app like this.

## The request, as a working prompt

Make the Chords page answer the question a laouto, bouzouki or guitar player asks at the stand: **"I am in this scale. What do I play on each degree, how much of the chord, and where does my hand go?"**

1. **Zotos is the standard.** Where Christos Zotos's teaching is printed (Sarakatsianos 2011, Skotis 2008), his chord for a degree is the page's default, named as his. Other teachers appear beside him, never merged. Add his Neveser and every other entry of his the theses print (Tsargiah, Moustaar, Evic, natural minor, his own rising Ousak), and his full chord row for every dromos.
2. **Pentatonic Epirus is first-class.** The minor pentatonic 1 ♭3 4 5 ♭7 and the miroloi scale 1 2 4 5 6 are scales a player can pick by name, each with the chords that support it. The Western "Minor pentatonic" entry gets the same chords as the Epirotic one, because the notes are the same.
3. **Chords by number.** For any scale, including the player's own saved scales, show the chord on every degree as a numeral (I, ♭II, iv, V, ♭VII) and as a name, and show each chord's inversions and positions on the neck. The player should be able to see the whole family (for example I, IV, V and ♭VII) in one part of the neck, not one chord at a time.
4. **How much of the chord.** A chord is not always the whole chord. Four depths, one control: the root alone, root and 5th, the chord, the chord with its 7th. Every degree can be shown at every depth. Say what the sources say about when each is used.
5. **Look and feel.** Sharper, richer and calmer: crisp at 4K, real wide-gamut colour on screens that have it, faster to use with one hand, fewer steps to the answer. No decoration. Use what the web platform now ships; add no build step and no framework unless the research shows a clear win.
6. **Nothing that is not sourced reaches the screen as teaching.** Computed chords say they are computed ("from the scale's notes"). A teacher's chord carries the teacher's name and the source. Notes of a chord that are not in the scale are flagged.

## What exists (do not rebuild)

| Module | Global | What it gives the page |
|---|---|---|
| `js/chord-shapes.js` | `ChordShapes` | Every grip of a chord on a tuning. New type **`root`** (one note, or the same note on two courses); `five` already exists. |
| `js/scale-chords.js` (new) | `ScaleChords` | **The ladder.** `ladder({rootPc, acc, offsets, id})` returns `{steps, extras, teacher, sets, row, depths}`. `pick(step, depth)` returns the chord for a depth with `fellBack`. `numeral(degreeLabel, typeId)`. Read the header comment and `test/scale-chords.test.js`. |
| `js/chord-practice.js` | `ChordPractice` | Teacher sets per scale (`forScale(id)`), Zotos's printed chord on every degree (`row(id)`), the tunes he names for a dromos (`tunes(id)`, Greek titles), what sources say about each depth (`usage(depth)`, a list of `{who, says, source}`), a depth worth offering for a scale (`hint(id)`, today only the miroloi: root), printed grips (`printed()`), `SOURCES`, `TEACHERS`. Two entries of `TEACHERS` are practices, not people: `ison` ("Older players") and `parakalamos` ("Parakalamos players today"). |
| `js/scale-library.js` | `ScaleLibrary` | The scales, families, spelling, degree labels. |
| `js/explorer.js` | `ExplorerModel` | `searchScales(entries, query)` for the scale search. |
| `js/chords-page.js` | `ChordsModel`, `ChordsPage` | The page as shipped in v118. |

A step of the ladder:

```
{ index, semis, degree: "♭7", noteName: "B♭", rootPc, main, cadence, bracket,
  chords: { root, five, chord, seventh },   // chord and seventh may be null
  alt }                                      // a second chord the teacher allows, or null
chord = { rootPc, acc, type, symbol: "B♭", name, roman: "♭VII",
          from: "teacher" | "stacked" | "fits" | "plain", who: "zotos" | "",
          fits: true | false, outside: ["D"] }
```

`extras` are teacher chords the steps do not show (Mystakidis's ♭II major in Hijaz, Zotos's major V at the minor pentatonic cadence, the chord a tone below the tonic in the miroloi). Each is a chord object plus `semis`, `degree` and `why` ("main" or "cadence"). Show them, with the name from `TEACHERS[who]`, after the degrees.

`ladder().teacher` is whose chords lead: "zotos" wherever he has a set, else the first set listed (the miroloi gives "ison"), else "". `ladder().sets` are the raw teacher sets, with `cadence` and `note`, for the lines under the row.

The research behind the data, for copy and for checking: `work/dromos-research/zotos_full_extraction_2026-12-11.md`, `research_miroloi_pentatonic_2026-12-11.md`, `verify_laouto_chord_claims_2026-12-09.md`. Do not add a musical claim that is not in `js/chord-practice.js`; if the page needs one, ask the coordinator.

## What to build

### 1. Two ways in: "In a scale" and "Any chord"

One segmented control at the top of the page. It is stored with the page's other preferences and travels in the share link.

- **In a scale** (default): key, scale, the number row, depth. This is new.
- **Any chord**: the root keys and type pills as shipped. Add **Root** to the type pills (before 5), so root only is reachable here too.

Everything under the pickers (neck, sentence, grid, spelled grip, sources) is shared by both.

### 2. Scale bar (In a scale)

- **Key:** the twelve keys, same control as now, with the ♯/♭ switch.
- **Scale:** a button showing the scale's name and its degree formula (for example "Hijaz · 1 ♭2 3 4 5 ♭6 ♭7"). It opens a searchable list grouped by family (Greek dromoi, Epirus, Western, My scales), each row showing name, Greek name and formula. Typing "1 2 4 5 6" or "miroloi" or "μοιρολόι" finds the miroloi scale. Reuse `ExplorerModel.searchScales`; extend it if formula search is missing.
- The key and scale are the app's key and the Fretboard page's scale. Changing them here changes them there (one scale across the app). Add `setScale(id)` and `setKey(pc)` to `chordsHost()` in `js/app.js`; keep `scale()` as the read side. A saved scale of the player's works the same way with no teacher data.

### 3. The number row

One tile per degree of the scale, in scale order, then the extras.

- Each tile: the numeral large, the chord name under it, and one small line for what it is at the chosen depth.
- A switch, **Numbers / Names**, sets which of the two is large. Numbers is the default.
- Zotos's main chords of the dromos are marked (a small "Main" tag, neutral, not the accent). The cadence is one line under the row: "Cadence: ♭vii to I (B♭m to C)".
- A chord from a teacher shows the teacher's name; a note outside the scale shows as "adds E".
- When a depth does not exist on a degree (no chord fits the scale on V of the minor pentatonic), the tile shows what is there (the root) and says so in plain words. Never an empty tile.
- Tapping a tile selects that chord. The neck, sentence, grid and spelled grip follow.
- Keyboard: one tab stop, arrow keys move, Home and End jump (WAI-ARIA toolbar pattern). Number keys 1 to 7 select a degree.

### 4. Depth: how much of the chord

One segmented control, four options: **Root · Root + 5th · Chord · 7th**. It applies to the whole number row and to the family grid.

Under it, one line from `ChordPractice.USAGE` for the chosen depth, with its source (for example the old drone practice for Root; Mystakidis under klarino for Root + 5th; Zotos for Chord). On a laouto only; other instruments get a plain one-line description with no teacher claim.

At **Root**, the neck shows every place the note sits within reach, the lowest sounding one marked as the bass, and the sentence says which course to hit.

### 5. The grid: "This chord" and "The family"

A switch above the grid.

- **This chord** (as shipped): rows are the note in the bass, columns are where the hand sits.
- **The family** (new): rows are the degrees of the scale (main chords first, then the rest, then the extras), columns are where the hand sits (Open, frets 1 to 4, frets 5 to 8, fret 9 and up). Each cell is the best grip of that chord in that part of the neck at the chosen depth. A second small switch picks the bass: **Any (best grip) · Root in the bass · 3rd · 5th**. Reading down a column gives the player every chord of the dromos without moving the hand. Reading across a row gives one chord up the neck.
- Row headers show numeral and name. Cells keep "In print" and "Stretch" tags.
- Selecting a cell selects that chord and grip everywhere.
- On a phone the family grid is one column of hand positions at a time, with the position picker as four pills above it. No sideways scrolling of the page.

### 6. Look, sharpness and colour

Follow `DESIGN.md`. It already allows what is needed; do not add colours, fonts, sizes or radii.

The research is in `work/dromos-research/research_web_platform_2026-12-11.md` (every item there cites a vendor page read on 11 Dec 2026). Its verdict: stay vanilla with no build step; the gains are in colour tokens, SVG drawing rules and native controls. Approved for this build:

| Item | Rule | Status |
|---|---|---|
| Wide-gamut colour | Inside the token region only: under `@media (color-gamut: p3)` give `--accent` (and its hover and pressed steps) and the four role colours an `oklch()` value with the same lightness and hue and more chroma. Graphite and Stage first; Marble only if contrast holds. Re-measure every changed pair with `palette/palette_check.py` and update the DESIGN.md table. | Safe on iOS 15.4+, Chrome 111+, Firefox 113+ |
| No HDR headroom | Nothing on the page is brighter than standard white. Do not style on `dynamic-range`. | Rule |
| Crisp SVG | Chord boxes and the neck: integer viewBox grid, 1 px lines on half-pixel coordinates, `vector-effect: non-scaling-stroke` on strings, frets and box lines, `shape-rendering: crispEdges` on straight lines only (never on dots, barres or text), `stroke-linecap: butt` on the grid, the barre a filled shape. Font sizes in CSS px so labels do not scale with the drawing. | Safe |
| Figures and wrapping | `font-variant-numeric: tabular-nums` on fret numbers, grip patterns and counts. `text-wrap: balance` on the page and section titles, `text-wrap: pretty` on the sentence line. | Safe / harmless where missing |
| Container queries | The grid and the number row lay out by the width of the page panel (`container-type: inline-size`), not the viewport, so iPad split view and the Coach drawer do not break them. | Safe on iOS 16+ |
| Scroll snap | Any strip that scrolls sideways on a phone snaps to its cells. | Safe |
| Native popover or dialog | The scale list may use the `popover` attribute with `popovertarget` (no `.popover` property; that needs iOS 18.3) or follow the Fretboard page's existing picker. Pick one and keep Escape, outside tap and focus return working. | Safe on iOS 17+ |
| View Transition | Optional: a cross-fade of the neck markers when the chord changes, behind `if (document.startViewTransition)` and off under reduced motion. Skip it if it costs a frame of input delay. | Enhancement, iOS 18+ |
| More contrast | Under `@media (prefers-contrast: more)` box lines and unselected pill edges step up one border token. | Safe on iOS 14.5+ |
| Touch | `touch-action: manipulation` on tiles, cells and pills. Whole tile and whole cell are the target, 44 px on coarse pointers. | Safe |
| `content-visibility: auto` | On grid rows below the fold. | Enhancement, iOS 26+ |

Not approved: any framework, bundler or chord-diagram library; CSS anchor positioning; `@scope`; `interpolate-size`; relative colour syntax without `@supports`.

Motion stays inside the design rules (colour and opacity, 120 ms, none under reduced motion).

The page must read in three seconds at arm's length: numeral, chord name, grip. Cut any line of prose that does not change what the player does.

### 7. Everything else the change touches

- `js/page-guides.js`: rewrite the Chords guide for the new layout. Plain words, no em dashes.
- Changes gym, Harmony matrix, Fretboard "Shapes" link: anything that offers chords for a scale should agree with the ladder. Check them and report; change them only where they now contradict the page.
- Coach (`js/coach.js`, `api/_lib/validation.js`): the Chords page context should include the scale, depth and degree.
- Share link: add mode, depth, degree and the family switch.
- Service worker list, `index.html` script tags, `package.json` check list.

## Rules that do not bend

- `npm test` and `npm run check` pass. Add tests for every new model function. Registration tests match `?v=\d+`, never a pinned number.
- No audio through the speakers while building or testing: headless Chrome with `--mute-audio` only.
- No em dashes in any text a player reads. No italics. Sentence case.
- No colour literal outside the token region. New classes start with `.cx-`.
- No sideways page scroll at any width from 320 to 3840 px on any of the three instruments. Check with `work/dromos-research/team_2026-12-08/COORD/widths.cjs` (pass `isMobile:false`).
- Touch targets 44 px on coarse pointers. One tab stop per composite control.
- Every feature shipped in v118 stays.
- Do not bump the version, commit or push. The coordinator does that.
- Never `git add -A`.

## Done means

- Laouto, D Hijaz, In a scale, Chord depth: tiles read I, ♭ii°7, iii°, iv, v°, ♭VI+, ♭vii, all Zotos's, with Main on I, ♭II, IV, ♭VII, the cadence line, and Mystakidis's ♭II major as an extra.
- Laouto, C minor pentatonic (either library entry): tiles Cm7, E♭, Fm, Gm, B♭ from Zotos's row, Main on Cm7 and B♭, "adds A♭" on Fm and "adds D" on Gm and B♭, and his G major cadence chord as an extra. On guitar the same scale shows Cm, E♭, F5, G root, B♭5 with no teacher named.
- Laouto, C miroloi (1 2 4 5 6): findable by name, by Greek name (with or without the accent) and by formula. The hint offers Root depth; at Root the tonic tile is marked Main, the neck shows where C sits, and the line under the depth control cites its source. The chord a tone below the tonic appears as an extra under "Parakalamos players today".
- Laouto, A Neveser: Am and E marked Main, cadence E to Am, the tune Zotos names (Αυγερινός).
- A line "Tunes Zotos names" under the number row wherever `tunes(id)` has entries, laouto only.
- The family grid for D Rast shows I, ii, IV, V in each part of the neck.
- Guitar and bouzouki work throughout with no teacher claims.
- Screenshots at 390, 834, 1366, 1440 and 3840 wide, Graphite and Marble, read by the builder before hand-off, and a short list of what was not finished.
