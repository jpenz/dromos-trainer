---
name: Graphite
description: A cool neutral tool surface for practising Greek music on the neck, with one mint accent, one typeface and one colour per chord function.
colors:
  surface-bg: "#111417"
  surface-panel: "#181B1F"
  surface-control: "#202328"
  surface-hover: "#262A30"
  surface-selected: "#2F3339"
  surface-well: "#0D1013"
  border-subtle: "#2A2E33"
  border: "#3C4046"
  border-strong: "#646970"
  focus: "#54EBC3"
  text: "#F0F2F4"
  text-2: "#B9BEC4"
  text-3: "#9399A0"
  text-disabled: "#5F6469"
  accent: "#22DCB3"
  accent-hover: "#54EBC3"
  accent-pressed: "#18C7A1"
  accent-subtle: "#0C362B"
  accent-text: "#57DFBA"
  on-accent: "#061A14"
  ok: "#4ED08A"
  warn: "#F2B04B"
  danger: "#FF7B6E"
  role-root: "#F5F5F5"
  role-third: "#E56806"
  role-fifth: "#008FD2"
  role-seventh: "#FFB2FC"
  role-flavour: "#91ED5D"
  role-other: "#646970"
  on-role: "#0D1013"
  neck-string: "#9399A0"
  neck-fret: "#646970"
  neck-nut: "#C9CDD2"
  neck-inlay: "#2F3339"
typography:
  display:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "clamp(22px, 2.2vw, 28px)"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  secondary:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.45
  button:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.2
  wordmark:
    fontFamily: "GFS Didot, Didot, Georgia, serif"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1
rounded:
  control: "6px"
  panel: "10px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
  "12": "48px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "0 24px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "{colors.on-accent}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "36px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-hover}"
    textColor: "{colors.text}"
  context-chip:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "36px"
  option-pill:
    backgroundColor: "transparent"
    textColor: "{colors.text-2}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "28px"
  option-pill-on:
    backgroundColor: "{colors.surface-selected}"
    textColor: "{colors.text}"
  current-item:
    backgroundColor: "{colors.accent-subtle}"
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
    padding: "12px 16px"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.text-2}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  nav-item-active:
    backgroundColor: "{colors.surface-selected}"
    textColor: "{colors.text}"
  panel:
    backgroundColor: "{colors.surface-panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
    padding: "16px"
  select-field:
    backgroundColor: "{colors.surface-control}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 8px"
    height: "36px"
  disabled:
    backgroundColor: "{colors.surface-control}"
    textColor: "{colors.text-disabled}"
  neck:
    backgroundColor: "{colors.surface-well}"
    textColor: "{colors.text-3}"
  marker-filled:
    textColor: "{colors.on-role}"
    typography: "{typography.label}"
  marker-other:
    backgroundColor: "{colors.surface-well}"
    textColor: "{colors.text-2}"
---

# Design System: Graphite

## Overview

Dromos is a tool that sits on a laptop, an iPad on a music stand or a phone while both hands are on the instrument. The player glances at it. So the chrome is a cool, quiet neutral and the colour is spent on the neck, where it means something.

Graphite replaces the brown, cream, red and gold manuscript world. It has three themes built from the same token names:

- **Graphite** (default): cool neutral dark surfaces, mint accent.
- **Marble**: a light theme for daylight on the music stand.
- **Stage**: pure black, white text, strong edges and larger neck markers.

The player picks one under Settings, Theme. The choice is stored on the device (`localStorage` key `dromos-theme`) and applied to `<html data-theme>` by a small script in the page head, before the first paint.

## Colour

### How the tokens are built

`css/styles.css` opens with one marked region, `THEME TOKENS: BEGIN` to `THEME TOKENS: END`. It is the only place a colour literal may appear.

1. **Primitives** (`--gray-*`, `--mint-*`, `--role-dark-*`, theme picker swatches). Raw values. Components never read them.
2. **Semantic tokens.** The only colour names a component may use. `:root, [data-theme="graphite"]`, `[data-theme="marble"]` and `[data-theme="stage"]` each set every one of them, plus `color-scheme`.

Everything below the region uses `var(--token)` or `color-mix(in oklab, var(--token) N%, transparent)`. A test fails if a hex, `rgb()` or `rgba()` value appears outside the region, or if a theme block misses a token.

### Semantic tokens

| Group | Tokens | Use |
|---|---|---|
| Surfaces | `--surface-bg`, `--surface-panel`, `--surface-control`, `--surface-hover`, `--surface-selected`, `--surface-well` | Page, panel, control, hover, selected, and the neck ground |
| Lines | `--border-subtle`, `--border`, `--border-strong`, `--focus` | Dividers, quiet edges, control edges at 3:1, focus ring |
| Text | `--text`, `--text-2`, `--text-3`, `--text-disabled` | Primary, secondary, tertiary, disabled only |
| Action | `--accent`, `--accent-hover`, `--accent-pressed`, `--accent-subtle`, `--accent-text`, `--on-accent` | The primary action and the current selection or playing position |
| State | `--ok`, `--warn`, `--danger` | Right, attention, wrong |
| Note roles | `--role-root`, `--role-third`, `--role-fifth`, `--role-seventh`, `--role-flavour`, `--role-other`, `--on-role` | Chord function on the neck and in its legends |
| Neck | `--neck-string`, `--neck-fret`, `--neck-nut`, `--neck-inlay` | The drawn instrument |
| Other | `--shadow-color`, `--marker-scale` | Shadow base; marker size (1, Stage 1.25) |

### Values per theme

| Token | Graphite | Marble | Stage |
|---|---|---|---|
| surface-bg | #111417 | #F5F7F9 | #000000 |
| surface-panel | #181B1F | #FFFFFF | #0A0A0A |
| surface-control | #202328 | #ECEFF1 | #141414 |
| surface-selected | #2F3339 | #DADEE3 | #2A2A2A |
| surface-well | #0D1013 | #E9ECEF | #000000 |
| border-strong | #646970 | #888D92 | #AFAFAF |
| text | #F0F2F4 | #15191D | #FFFFFF |
| text-2 | #B9BEC4 | #43484E | #DADADA |
| text-3 | #9399A0 | #5E646A | #B8B8B8 |
| accent | #22DCB3 | #0364B4 | #22DCB3 |
| on-accent | #061A14 | #FCFCFC | #061A14 |
| role-root | #F5F5F5 | #171B1F | #F5F5F5 |
| role-third | #E56806 | #BB4001 | #E56806 |
| role-fifth | #008FD2 | #0179A3 | #008FD2 |
| role-seventh | #FFB2FC | #5935BE | #FFB2FC |
| role-flavour | #91ED5D | #880064 | #91ED5D |
| on-role | #0D1013 | #FFFFFF | #000000 |

Measured WCAG contrast: body text is at least 11:1 on every surface in every theme; `--text-2` at least 6.8:1; `--text-3` at least 4.4:1 (use it on bg, panel and control only, never on `--surface-selected`); on-accent on accent 10.3:1 (Graphite, Stage) and 5.9:1 (Marble). Role fills are at least 4.1:1 against the neck well and carry their label at 4.9:1 or more.

### Wide-gamut screens (Display P3)

Under `@media (color-gamut: p3)` the accent and three role colours swap to OKLCH values with the same lightness as the sRGB token and more chroma. Lightness drives contrast, so every pair moved by less than 0.1. Measured 11 Dec 2026 with `work/dromos-research/palette/palette_check.py` maths, luminance taken from unclamped linear RGB; every value checked inside the P3 gamut. Root stays neutral. Marble's 7th is not swapped: at the higher chroma it still fits sRGB, so P3 adds nothing. Graphite and Stage share the values.

| Token | Graphite and Stage (P3) | Contrast before to after | Marble (P3) | Contrast before to after |
|---|---|---|---|---|
| accent | oklch(0.799 0.205 172) | on-accent 10.26 to 10.49 | oklch(0.500 0.185 252) | on-accent 5.87 to 5.93 |
| accent-hover | oklch(0.850 0.200 172) | 12.05 to 12.34 | oklch(0.450 0.165 252) | 7.28 to 7.34 |
| accent-pressed | oklch(0.741 0.190 172) | 8.34 to 8.52 | oklch(0.411 0.150 252) | 8.62 to 8.68 |
| role-third | oklch(0.660 0.195 48) | label 5.74 to 5.69 (Stage 6.31 to 6.27) | oklch(0.540 0.185 40) | label 5.46 to 5.51, well 4.60 to 4.64 |
| role-fifth | oklch(0.620 0.180 240) | label 5.32 to 5.32 (Stage 5.86) | oklch(0.541 0.135 232) | label 4.92 to 4.91, well 4.15 to 4.14 |
| role-seventh | oklch(0.860 0.145 328) | label 11.83 to 11.76 | unchanged #5935BE | |

The block sits inside the THEME TOKENS region with indented selectors; the dark values use `:root:not([data-theme="marble"])` so they never override Marble's 7th.

### Chords page additions (v119)

- Number-row tiles use `--surface-panel`; the selected tile `--accent-subtle`; an extra (a teacher's chord outside the row) is an outlined tile. The "Main" tag is neutral (`--surface-selected`), never the accent.
- Chord-box frets and strings are 1 px `<line>` elements on half-pixel coordinates with `shape-rendering: crispEdges` and `vector-effect: non-scaling-stroke`; dots keep anti-aliasing.
- Layout follows the page's width through `container: cxpage / inline-size` on `#panelChords`, not the window. Phone strips scroll-snap to their cells.
- `prefers-contrast: more` steps box lines, row rules and unselected pill edges up one token.
- Selected controls take weight 600, the same as `.cx-pill[aria-pressed="true"]`; 700 is kept for numerals and chord names.
- Chord boxes have no pixel size: `width = viewBox width x clamp(1px, 0.11cqi, 1.6px)` (family grid caps at 1.35px), so grips and finger numbers grow on iPads and 4K screens. Dots follow `--marker-scale` like neck markers (larger on Stage).
- Compact layout (`.cx-compact`, set by the page when it is 600 px wide or less or the screen is 480 px tall or less): the key row sits at the top of the scale list and the scale button names the key; Share, Numbers/Names and Options share one More panel beside Strum; the usage line is one line with More; the number row is one sideways snap row. `.cx-short` (landscape phones) also puts the depth control and its line on one row.
- At Root depth every other place the root lives is a hollow ring in `--role-root` with R.

### The rules

- **The accent has two jobs only:** the primary action on the page, and the current selection or the playing position. Kickers, numbered discs, finger numbers, section labels, musical accents and notices are neutral text.
- **One role, one colour, on every page.** Third, fifth, seventh and flavour always use their role token. Role colours never appear on controls or chrome.
- **Root** is the lightest neutral (darkest in Marble) with a double ring: a well-coloured gap, then a root-coloured ring. It is found by lightness and shape, not hue.
- **Other scale tones** are hollow rings in `--role-other` with a `--text-2` label.
- **Labels on filled markers** use `--on-role`, bold, at least 13 px.
- **Playing now** is an accent ring, never a role colour.
- **The two halves of a dromos** (lower and upper tetrachord or pentachord) are two neutral treatments: the lower half filled grey (`--text-3`), the upper half an outlined grey ring. They are never hues, so blue and orange always mean fifth and third.
- **State colours** are for state: `--ok` right, `--danger` wrong, `--warn` a notice. A wrong answer is never drawn in the accent.

## Typography

One family: **Inter** variable, upright, self-hosted as woff2 in four subsets (latin, latin-ext, greek, greek-ext) with `unicode-range` rules in `css/fonts.css`. Licence: SIL OFL 1.1, `assets/fonts/Inter-OFL.txt`. `--font-text` and `--font-display` are both Inter.

GFS Didot survives in one place: the Δρόμος wordmark in the navigation (`.nav-mark`, `--font-wordmark`), Greek subset only.

Five sizes and three weights. Nothing else is allowed, and a test checks it.

| Token | Size | Use |
|---|---|---|
| `--fs-label` | 12 px | Labels, captions, option pills, legends |
| `--fs-sec` | 14 px | Secondary text, buttons, the body default |
| `--fs-body` | 16 px | Reading text, card titles |
| `--fs-title` | 20 px | Section titles |
| `--fs-display` | clamp(22px, 2.2vw, 28px) | The page title in the top bar and lesson heads |

- Weights: 400 for text, 600 for labels, buttons and titles, 700 for the one figure that must be read at a glance (chord names, the tempo, marker labels).
- Line heights: `--lh-title` 1.2 for titles, `--lh-text` 1.45 for text. Single-line numerals may use 1.
- Labels are sentence case, 12 px, 600, `--text-2`. No `text-transform: uppercase`, no `letter-spacing`.
- No italics, for cues or anything else. `em`, `i` and the rest render upright.
- Tabular figures only where numbers change in place: SVG text, inputs, the tempo, transport buttons, chip values, degree and count labels. Not on running text, because Inter's `tnum` also widens the hyphen.
- SVG neck labels use the same tokens. Stage raises its marker labels to `--fs-sec`.

## Radii, density and spacing

- Three radii: `--r-control` 6 px for buttons, inputs and selects; `--r-panel` 10 px for panels and cards; `--r-pill` for chips and option pills. Round glyphs use 50%.
- Three control heights: `--h-primary` 44 px for the main action and every touch target on a coarse pointer, `--h-control` 36 px for standard buttons, selects and chips, `--h-chip` 28 px for compact option chips on fine pointers.
- Spacing comes from the `--sp` scale only: 4, 8, 12, 16, 24, 32, 48.

## Surfaces and lines

- Separate regions with a surface step and spacing, not outlines. At most two nested surface levels: a panel on the background, then controls or one quiet fill on the panel.
- Panels and cards inside panels carry no border. A card inside a panel takes `--surface-control`, `--surface-hover` or no fill, never a border plus a fill.
- `--border-strong` is for real control edges only: inputs, selects, unselected option pills, secondary buttons and the context chips. `--border` and `--border-subtle` are for drawn marks (legend swatches, string lines, bar lines) and the disabled edge.
- One exception, the AI draft box (`.ss-research`, and the `.ss-rbox` confirm and failure boxes that belong to it): text the app did not get from a teacher or from the player. It takes the quiet fill plus a 2 px left rule in `--border-strong` for its full height, so it reads as a third voice in every theme, including when its heading is scrolled off screen. On Stage its fill steps up to `--surface-hover`. Its heading "AI draft, not checked" is 14 px / 600 in `--text`; each finding starts with the label-style tag "AI". Nothing else may use a rule plus a fill.
- No dashed boxes. A dashed line survives only where it means "coming next" on the neck and in its legend.
- Hairlines are `--bw`, one CSS pixel on every screen.

## States

- **Hover:** `--surface-hover` fill. No lift, no shadow change.
- **Selected:** `--surface-selected` fill plus weight 600. The single current item (the chord being played, the active step) may use `--accent-subtle` instead.
- **Focus:** one 2 px `--focus` outline with a 2 px offset on every focusable element. Inside a scrolling strip the offset is inward so the strip cannot clip it.
- **Disabled:** `--text-disabled` on `--surface-control` with a `--border-subtle` edge. Never opacity.
- **Pressed:** a 1 px nudge on buttons and chips. No scale.

## Motion

- Transitions run on colour, background, border colour and opacity only, for `--dur-1` (120 ms). Nothing animates width, height, position or layout.
- Beat pulses, marker arrivals and drawer entrances are keyframe animations tied to playback or a user action, and all of them stop under `prefers-reduced-motion`, which also zeroes every duration token.

## Components

- **Primary button:** `--accent` fill, `--on-accent` label, 44 px high. Hover `--accent-hover`, pressed `--accent-pressed`. One per screen: on pages with the transport that is Play.
- **Context chips:** value only (D, Major, Hasapiko). The label is the chip's `title` and a visually hidden prefix, so a screen reader says "Key D".
- **Selected chip, card or row:** see States.
- **The neck:** `--surface-well` ground, `--neck-*` strings, frets, nut and inlays, role-coloured markers. In Stage the marker circles scale by `--marker-scale` about their own centre.
- **JS-drawn graphics:** read tokens, never literals. SVG gradient stops use `style="stop-color: var(--token)"` because custom properties do not resolve in presentation attributes. On a theme change the page fires a `dromos-theme` event on `document` so canvas drawings can redraw.

## Shell

- **Top bar:** one 52 px row on desktop and iPad: page title, context chips (scrolling sideways when narrow), Focus, Coach, the player and Settings. On a phone it stays one row: the title shortens, Focus hides and Coach becomes an icon. Controls grow to 44 px on coarse pointers.
- **Coach dot:** a small neutral dot, shown only while the current page's guide is unread.
- **Transport dock:** one row. Previous, Play, Next, the tempo, then the sound options. Under 900 px the sound options (voice, Strum, Arpeggiate, Position, Test sound and the audio status) fold behind one Sound button that opens a sheet above the dock; it closes on an outside tap or Escape.
- **Keyboard keys:** the per-page keyboard line sits in the coach drawer, not in the page.
- **`!important`:** only on the hidden utilities, the reduced-motion reset, the muted neck dot and the disabled state. A test holds the list.

## How to add a theme

1. In `css/styles.css`, inside the token region, copy the `[data-theme="marble"]` block and rename it, for example `[data-theme="dusk"]`.
2. Set every semantic token and `color-scheme`. Keep role colours at 3:1 or more against `--surface-well`, `--on-role` at 4.5:1 on each role fill, and text tiers at 4.5:1 on bg, panel and control. Measure them with `palette/palette_check.py` or any WCAG calculator.
3. Add the name and its browser-bar colour to both `THEMES` maps in `index.html` (the head boot script and the end-of-body theme script) and a label to `LABELS`. Add a `--swatch-dusk` pair to the primitives and a `.theme-swatch[data-swatch="dusk"]` rule.
4. Add the name to `THEME_SELECTORS` in `test/redesign-shell.test.js`; the test then checks the new block defines every token.
5. Screenshot every page in the new theme at the four test sizes and read the images before shipping.
