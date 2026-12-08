# Dromos repair brief: Fretboard page, new theme, quieter pages, laouto fix

Date: 8 December 2026. Branch: `feat/fretboard-theme-repair`. Baseline: v115 on `main` (`bc53449`).

This is the single brief every agent on the team works from. Read it fully, then read the research file named in your work package before you touch code.

## 1. What the owner asked for (his words, tidied)

1. A page like fretastic.com: pick the instrument, pick a key and a scale, or select notes and save them as a scale. Every time he clicks a note (an A, say) it shows across the entire fretboard. He sets how many frets he wants and the neck fits the window.
2. All the scales the app has, plus the scales of Epirus music.
3. The chords of the selected key or scale, with interval number and full chord name.
4. "Super crisp." There is still too much noise on some pages and the colour scheme feels terrible. Make the design theme easy to use.
5. The laouto tuning order looked wrong to him: the steriano laouto has C on the 4th (top) course and A on the 1st. Verify and fix.
6. Use current best practice and really repair the app.

## 2. Who uses it and how

James plays Greek laiko and rebetiko on guitar, bouzouki and laouto. He practises for hours with both hands on the instrument and the app on a laptop, an iPad on a music stand, or a phone. He glances at the screen while playing. PRODUCT.md has the full picture; its principles still hold: the neck comes first, explanation is one tap away, Greek vocabulary is native, every feature stays.

## 3. Evidence (read the one for your package)

All in `/Users/agentmac/agentforge/work/dromos-research/`:

| File | What it holds |
|---|---|
| `research_laouto_epirus_scales.md` | Sourced laouto tuning and a 34-scale catalogue with a JSON block |
| `research_fretboard_ui_theme_2026-12-08.md` | Fretastic and peer tools, the explorer interaction spec, palettes with measured contrast, token architecture, type |
| `audit_noise_colour_2026-12-08.md` | Page-by-page noise ranking with file and line, colour diagnosis, ten ordered fixes |
| `noise_2026-12-08/shots/` | 51 screenshots of v115 (17 views at three sizes) |
| `palette/palette_check.py` | The contrast and colour-vision script behind the palettes |

## 4. Decisions already made (do not reopen)

### 4.1 Visual world: "Graphite"
The warm brown, cream, red and gold world is retired. The replacement is a cool neutral dark tool surface with one accent, built so a theme is one block of values.

- **Themes shipped:** `graphite` (default, palette P1 in the research), `marble` (light, P3), `stage` (pure black, white text, strong borders, larger markers). The player picks one in Settings; the choice is stored on the device and applied before first paint.
- **Semantic tokens are the only colour names components may use:**
  - Surfaces: `--surface-bg`, `--surface-panel`, `--surface-control`, `--surface-hover`, `--surface-selected`, `--surface-well` (the neck ground)
  - Lines: `--border-subtle`, `--border`, `--border-strong`, `--focus`
  - Text: `--text`, `--text-2`, `--text-3`, `--text-disabled`
  - Action: `--accent`, `--accent-hover`, `--accent-pressed`, `--accent-subtle`, `--accent-text`, `--on-accent`
  - State: `--ok`, `--warn`, `--danger`
  - Note roles: `--role-root`, `--role-third`, `--role-fifth`, `--role-seventh`, `--role-flavour`, `--role-other` (hollow ring), `--on-role` (label on a filled marker)
  - Neck: `--neck-string`, `--neck-fret`, `--neck-nut`, `--neck-inlay`
- **Graphite values** (hex; OKLCH in the research file):
  bg `#111417`, panel `#181B1F`, control `#202328`, hover `#262A30`, selected `#2F3339`, well `#0D1013`, border-subtle `#2A2E33`, border `#3C4046`, border-strong `#646970`, text `#F0F2F4`, text-2 `#B9BEC4`, text-3 `#9399A0`, text-disabled `#5F6469`, accent `#22DCB3`, accent-hover `#54EBC3`, accent-pressed `#18C7A1`, accent-subtle `#0C362B`, accent-text `#57DFBA`, on-accent `#061A14`.
- **Note roles on dark themes:** root `#F5F5F5`, third `#E56806`, fifth `#008FD2`, seventh `#FFB2FC`, flavour `#91ED5D`, other scale tones a hollow ring in border-strong with a text-2 label. Labels on filled markers are dark, bold, at least 13 px. Marble uses the light set in the research file. One role, one colour, on every page.
- **The accent has two jobs only:** the primary action and the current selection or playing position. Role colours never appear on controls or chrome.
- **Type:** one family, Inter variable, self-hosted woff2 with latin, latin-ext, greek and greek-ext subsets, tabular figures on fret numbers, BPM, timers and degrees. GFS Didot survives only in the Δρόμος wordmark in the navigation. Five sizes (12, 14, 16, 20, and a 24 to 28 page title), three weights (400, 600, 700). Labels are sentence case; no tracked uppercase.
- **Noise rules:** separate regions with a surface step and spacing, not outlines. At most two nested levels: a panel on the background, controls on the panel. Borders mark real control edges (`--border-strong`, 3:1) and nothing else. Remove the v115 rule that strengthens hairlines on 2x screens. Explanatory prose moves behind the existing help drawer or a "More" disclosure. Nothing a player can do today may become unreachable.

### 4.2 Laouto
The app stored A D G C rising in fourths. That misread a Greek description that lists the courses from the floor up. The steriano laouto is C G D A in fifths from the 4th course to the 1st.

```
id:      "laouto4"            // unchanged so saved profiles keep working
name:    "Laouto (steriano)"
open:    [48, 43, 50, 57]     // C3 G2 D3 A3, thick string of each course, 4th course first
names:   ["C", "G", "D", "A"]
octaves: [60, 55, 62, null]   // thin partners C4 G3 D4; the A course is a unison pair
frets:   20
sub:     "C G D A in fifths: 4th course to 1st, octave pairs on C, G and D"
```

The array is no longer rising in pitch: course 3 (G2) is lower than course 4 (C3). Every piece of code that assumes string 0 is the lowest note, or that pitch rises with string index, must be found and corrected (grip search, triads, chord path, picking drills, bass and inversion labels, audio). Playback of a laouto note sounds both strings of an octave course.

### 4.3 Scale catalogue
One library, `js/scale-library.js` (`window.ScaleLibrary`), pure logic, no DOM, used by the Fretboard page. It holds every scale in the research JSON plus the five the app already has, in three families shown in this order: Greek dromoi, Epirus, Western. Each entry: `id`, `name`, `greek`, `family`, `offsets`, `descending` (or null), `note`, `sources`. Where the research flags a dispute (Kiourdi, Houzam, Segiah, Niavent and Neveser, Poimenikos, Souzinak), ship the documented variants as separately named entries and carry the note, so the player sees which convention each follows. Never present a derived or single-source pattern as settled. The existing `window.Modes` and its five trainer dromoi are not changed by this work.

### 4.4 The Fretboard page
- Lives first under "Learn the neck" in the navigation, labelled "Fretboard". View id `explore`.
- One screen: a compact control block, the neck directly under it, the chords under the neck. No intro paragraph.
- **Controls, in order:** instrument (the five tunings), key (twelve one-tap buttons with a sharp or flat spelling switch), scale (searchable picker grouped by family, with a "My scales" group), labels (Notes, Degrees, Intervals, None), frets (a from and to range, 0 to the instrument maximum). Behind "More": left-handed, show all note names faintly, sound on tap.
- **One model, no modes:** the page state is a root and a set of pitch classes. Choosing a scale fills the set. Tapping any position on the neck, or a chip in the twelve-note row, toggles that pitch class on every string at once. Once the set no longer matches the chosen scale the title reads "Custom (from Hijaz)" and a Save control appears; if the set matches a library scale the name updates to it. Long-press or right-click a lit note to make it the root. The root cannot be switched off while other notes are on.
- **Save:** name it, Save, and it appears under "My scales" for the active player profile on this device. Rename and delete are available. A share link encodes instrument, key, pitch set, fret range and labels in the URL hash. No account.
- **The neck:** drawn for this page (new module), fits the available width for any fret range with no sideways scroll at 1024 px and wider. Equal fret spacing. The whole fret cell is the tap target, at least 44 px in one axis on touch screens; markers 26 to 30 px. On a phone in portrait, when the chosen range cannot give 44 px per fret, the neck turns vertical (nut at top, courses as columns). Lines snap to device pixels. Root is found by lightness and a double ring, not hue alone.
- **Chords of the scale:** a panel under the neck. For seven-note scales, a triads row and a sevenths row built by stacking scale thirds. Each chord shows the degree as a Roman numeral (case and symbol carry quality), the full name ("E♭ major", "F♯ diminished"), the interval formula ("1 ♭3 5") and the spelled notes. Tapping a chord lights its tones on the whole neck in role colours; tapping again returns to the scale. Where a stacked chord has no standard quality, show its notes and formula with a quiet "no standard name" tag instead of forcing one. For scales that are not seven notes, list the standard triads and sevenths that can be built only from scale tones, grouped by root degree, and say so in one short line.
- State persists per profile (last instrument, key, scale, labels, fret range).

## 5. Rules that bind every package

- Zero build step: vanilla JS IIFE modules, one stylesheet `css/styles.css` (plus `css/fonts.css`). No frameworks, no bundler, no CDN at runtime.
- `npm test` and `npm run check` must pass when your package ends. Add tests for what you build; update tests that pin retired facts (old colours, old fonts, old laouto text) to pin the new facts. Never delete a test to make it pass.
- Do not commit, push, bump asset versions, or edit `sw.js` and `api/release.js`. The coordinator integrates.
- Edit only the files your package owns. If you need a change in a file you do not own, describe it in your report.
- No audio may play while you work. Headless Chrome only, launched with `--mute-audio`, and never click Play or a sound control. Chrome is at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`; puppeteer-core is at `/Users/agentmac/agentforge/node_modules/puppeteer-core`. The dev server is `http://localhost:8151` (plain static server; `/api` calls return 404 or 501 there, which is expected). If it is down, serve the repo yourself with `python3 -m http.server <free port> --directory <repo>` in the background and stop it when done. Each puppeteer launch must use a fresh profile so the service worker cannot serve stale files.
- Scratch files go in a new folder under `/Users/agentmac/agentforge/work/dromos-research/team_2026-12-08/<your-package>/`, never in the repo.
- Player-facing copy: plain words, short, no em dashes, no invented facts. Scales and tunings shown to the player carry their source type where the research gives one. Greek names in Greek script where the research supplies them.
- The screen never claims what the audio does not do.
- Greek rhythms only; do not add Western meters anywhere.
- Accessibility: keyboard reachable, visible focus, reduced motion respected, WCAG AA contrast for text and 3:1 for control edges.
- Look at your work: screenshot at 1440x900, 1366x1024 (2x), 834x1194 (2x) and 390x844 (3x), read the images, fix what you see, then report.

## 6. Work packages

| Id | Package | Owns |
|---|---|---|
| A1 | Laouto tuning and re-entrant engine | `js/tuning.js`, `js/fretboard.js`, `js/triads.js`, `js/chord-path.js`, `js/guitar-voicings.js`, `js/picking-lab.js`, `js/audio.js`, `js/profiles.js`, `js/app.js` (tuning logic only), `test/core.test.js`, `test/profiles.test.js` |
| A2 | Scale library and chord engine | new `js/scale-library.js`, new `test/scale-library.test.js` |
| B | Theme, tokens, type, shell | `css/styles.css`, `css/fonts.css`, `assets/fonts/`, `index.html`, `manifest.webmanifest`, `DESIGN.md`, `js/neck-hdr.js`, `js/picking-view.js` (colour only), `test/redesign-shell.test.js`, `test/app-shell.test.js` |
| C | Fretboard page | new `js/neck-explorer.js`, new `js/explorer.js`, its panel in `index.html`, its section in `css/styles.css`, wiring in `js/app.js` and `js/profiles.js`, new `test/explorer.test.js`, `package.json` check list |
| D | Quieter pages | `css/styles.css`, `index.html`, `js/app.js` render functions, `js/page-guides.js`, related tests |
| R | Review | read-only: music correctness, visual critique, functional and accessibility sweep |
| F | Fix | whatever the confirmed findings name |

A1, A2 and B run at the same time and must not touch each other's files. C follows them. D follows C. R reviews the whole branch. F fixes.

## 7. Done means

- Fretboard page works on all five instruments, every scale in the catalogue, custom scales saved and restored after a reload, chords panel correct for seven-note and other scales, neck fits at every tested size, no page errors.
- Laouto shows C G D A with correct note positions; grips, triads and scale paths still work on it; tests pin the new tuning.
- Three themes switch live with no hard-coded colour left in the stylesheet outside the token blocks; contrast measured and passing.
- The ten audit fixes are applied or each one not applied is listed with the reason.
- `npm test` and `npm run check` pass; all 18 views load with zero console errors and no horizontal overflow at the four sizes.
- Every feature that existed in v115 is still reachable.
