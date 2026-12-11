import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

test("the installable app shell links its offline assets", () => {
  const html = read("index.html");
  assert.match(html, /manifest\.webmanifest/);
  assert.match(html, /serviceWorker\.register\("sw\.js"\)/);
  assert.match(html, /data-view="solo"/);
  assert.match(html, /data-view="styles"/);
  assert.match(html, /data-view="analyze"/);
  assert.match(html, /data-view="concepts"/);
  assert.match(html, /data-view="coach"/);
  assert.match(html, /data-view="video"/);
  assert.match(html, /data-view="examples"/);
  assert.match(html, /data-view="chordmap"/);
  assert.match(html, /data-view="melody"/);
  assert.match(html, /data-nav="melody"/);
  assert.match(html, /data-nav="picking"/);
  assert.match(html, /id="pickingSetup"/);
  assert.match(html, /id="panelPicking"/);
  assert.match(html, /id="pickingExerciseSel"/);
  assert.match(html, /id="pickingRunMap"/);
  assert.match(html, /data-picking-run="loop"/);
  assert.match(html, /data-picking-run="evolve"/);
  assert.match(html, /id="tglPickingMetronome"/);
  assert.match(html, /id="tglPickingCountIn"/);
  assert.match(html, /id="pickingBpm"[^>]*min="30"[^>]*max="220"/);
  assert.match(html, /id="pickingBpmNum"[^>]*min="30"[^>]*max="220"/,
    "exact BPM entry accompanies the slider");
  assert.match(html, /data-picking-subdivision="1"/,
    "quarters are the floor of the subdivision control (measured-tremolo ladder needs them)");
  assert.match(html, /data-picking-subdivision="8" class="hidden"/,
    "32nds ship gated - they unlock only inside the tremolo family");
  const appSrc = read("js/app.js");
  assert.match(appSrc, /if \(state\.picking\.subdivision === 8 && !PICKING_TREMOLO_FAMILY\[exercise\.id\]\)/,
    "leaving the tremolo family clamps 32nds back down");
  assert.match(appSrc, /Printed anchors: Trinity 60\/72\/88/,
    "tempo levels declare which numbers are printed anchors vs app defaults");
  assert.match(html, /js\/bouzouki-knowledge\.js\?v=\d+/);
  assert.match(html, /js\/picking-lab\.js\?v=\d+/);
  assert.match(html, /id="pickingMasterySpine"/);
  assert.match(read("js/picking-lab.js"), /Horizontal ↔ tiered A\/B/);
  assert.match(read("js/picking-lab.js"), /Alternate ↔ glide triplets/);
  assert.match(read("js/picking-lab.js"), /D–D–U.*U–D–D/,
    "Pennanen's documented glide families need an explicit, source-bounded comparison");
  assert.match(html, /id="chipKey"[\s\S]{0,200}id="chipMode"/,
    "Picking's key and scale live in the always-visible context chips");
  assert.match(read("js/app.js"), /glyph: "↓"[^\n]*label: "Ta · downstroke"/);
  assert.match(read("js/app.js"), /glyph: "↑"[^\n]*label: "Ka · upstroke"/);
  assert.match(read("js/picking-lab.js"), /Every note picked/);
  assert.match(read("js/picking-lab.js"), /not a .*transcription|not copied|not his prescribed exercise/i);
  assert.match(html, /id="panelMelody"/);
  // The scale rail and the answer buttons showed the same seven degrees; they
  // are one row now, so the degree surface is the choices grid itself.
  assert.match(html, /id="melodyChoices"[^>]*aria-label="Scale-degree answer choices"/);
  assert.doesNotMatch(html, /id="melodyScaleRail"/, "one row of seven degrees, not two");
  assert.match(read("js/app.js"), /data-melody-degree="\$\{index\}"[\s\S]*?tetrachord[\s\S]*?escapeHtml\(note\.degree\)[\s\S]*?m\.revealed \? escapeHtml\(note\.name\)/,
    "the merged degree button keeps the rail's tetrachord, degree, and revealed spelling");
  assert.match(html, /id="melodyCandidates"/);
  assert.match(html, /id="melodyNext"/);
  assert.match(html, /id="melodyMoves"/);
  assert.match(html, /js\/melody-harmony\.js\?v=\d+/);
  assert.match(html, /id="btnSingStart"/);
  assert.match(html, /id="singInputSel"/);
  assert.match(html, /id="singGauge"/);
  assert.match(html, /js\/pitch-lab\.js\?v=\d+/);
  assert.match(html, /data-nav="matrix"/);
  assert.match(html, /id="panelChordMap"/);
  assert.match(html, /id="chordMapRoad"/);
  assert.match(html, /id="chordMapDegrees"/);
  assert.match(html, /id="chordMapCompare"/);
  assert.match(html, /data-chord-map-depth="triad"/);
  assert.match(html, /data-chord-map-depth="seventh"/);
  assert.match(html, /id="matrixProgressions"/);
  assert.match(html, /id="matrixRelationships"/);
  // The matrix cells carry their role word; the definitions live in the
  // page's guide (Coach drawer) instead of a swatch legend on the surface.
  assert.match(read("js/page-guides.js"), /Returns directly to home/,
    "the working-role definitions must describe a direct return without overclaiming a formal cadence");
  assert.match(html, /js\/chord-map\.js\?v=\d+/);
  assert.match(html, /js\/chord-path\.js\?v=\d+/);
  assert.match(html, /js\/page-guides\.js\?v=\d+/);
  assert.match(html, /data-solo-section="road"/);
  assert.match(html, /data-solo-section="phrase"/);
  assert.match(html, /data-solo-section="targets"/);
  assert.ok(html.indexOf('data-solo-section="targets"') < html.indexOf('data-solo-section="road"'),
    "Follow Changes must be the first Solo activity");
  assert.match(html, /data-solo-section="targets" class="active"/,
    "Solo opens on the harmony journey instead of burying it behind another activity");
  assert.match(html, /id="soloMapControls"/);
  assert.match(html, /id="phrasePatternGrid"/);
  assert.match(html, /id="pathTargetFocus"/);
  assert.match(html, /id="targetRouteGrid"/);
  assert.match(read("js/app.js"), /id="soloTimingMatrix"/);
  assert.match(html, /data-solo-focus="triad"/);
  assert.match(html, /id="grooveStyle"/);
  assert.match(html, /id="tglBass"/);
  assert.match(html, /id="tglDrums"/);
  assert.match(html, /id="cycleCompingControls"/);
  assert.match(html, /data-style-section="foundation"/);
  assert.match(html, /js\/styles\.js/);
  assert.match(html, /js\/analysis\.js/);
  assert.match(html, /js\/studies\.js/);
  assert.match(html, /js\/musicxml\.js/);
  assert.match(html, /js\/resources\.js/);
  assert.match(html, /js\/video\.js/);
  assert.match(html, /js\/guitar-voicings\.js/);
  assert.match(html, /js\/ear-drills\.js/);
  assert.match(html, /js\/coach\.js/);
  assert.match(html, /id="coachApp"/);
  assert.match(html, /id="pageGuide"/);
  assert.match(html, /id="profileApp"/);
  assert.match(html, /id="tuningSel"/);
  assert.match(html, /id="changeGuide"/);
  assert.match(html, /id="journeyAnnouncement"/);
  assert.match(html, /id="earMap"/);
  assert.match(html, /id="earFamilyChoices"/);
  // The two per-drill home rows became ONE control with two states (blueprint
  // 2.5), so the gate now asserts the single training-home selector.
  assert.match(html, /id="earHomeSel"/);
  assert.match(html, /id="btnEarMapCheck"/);
  assert.match(html, /id="btnEarCheck"/);
  assert.match(html, /id="videoStudy"/);
  assert.match(html, /id="panelExamples"/);
  assert.match(html, /id="tacticalExamples"/);
  assert.match(html, /js\/tactical-examples\.js\?v=\d+/);
  assert.match(read("js/app.js"), /function renderTacticalExamples/);
  assert.match(read("js/app.js"), /function tacticalInstrumentRoute/);
  assert.match(read("js/app.js"), /Math\.min\(15, tuning\.frets\)/,
    "tactical examples need a bounded route on the selected instrument");
  assert.match(read("js/app.js"), /data-open-tactical-example/);
  assert.match(read("js/tactical-examples.js"), /not a transcription/,
    "generated tactical drills must not masquerade as a named player's lick");
  assert.match(read("js/coach.js"), /coachFreeTierConsent/);
  assert.match(read("api/release.js"), /VERCEL_GIT_COMMIT_SHA/);
  assert.match(html, /js\/profiles\.js/);
  assert.match(html, /js\/harmony-journey\.js/);
  assert.match(html, /id="scoreFile"/);
  assert.match(html, /id="analysisInstrument"/);
  assert.match(read("js/tuning.js"), /Laouto \(steriano\)/);
  assert.match(read("js/app.js"), /seventh \|\| chordTone\(chord, "R"\)/,
    "triad lessons must use the root anchor instead of inventing a seventh");
  assert.match(read("js/app.js"), /renderSoloRoad/);
  assert.match(read("js/app.js"), /function renderPathTargetRoute/);
  assert.match(read("js/app.js"), /otherShapes: state\.solo\.section === "targets" \? allTriads/,
    "the Solo Changes map must expose all triad inversions behind the active shape");
  assert.match(read("js/practice.js"), /MELODIC_ROUTES/);
  assert.match(read("js/app.js"), /function renderSoloTimingMatrix/);
  assert.match(read("js/audio.js"), /function playGrooveBeat/);
  assert.match(read("js/audio.js"), /scheduleProgressionPrompt\(chords, bpm, voice\)/,
    "ear checks must use one explicit reference voice independent of the visual instrument");
  assert.match(read("js/audio.js"), /STUDIO_PIANO_SAMPLES/,
    "ear checks need the sampled studio-piano reference instead of a synthesized instrument default");
  assert.match(read("js/audio.js"), /function ensureRunning\(\)/,
    "iPad playback needs an awaitable AudioContext unlock path");
  assert.match(read("js/audio.js"), /document\.addEventListener\("pointerdown", prime/,
    "audio must start inside the earliest user gesture");
  assert.match(html, /id="btnSoundCheck"/);
  assert.match(html, /id="audioReadyStatus"/);
  assert.match(html, /id="btnEarStop"/);
  assert.match(html, /id="earReveal"/);
  assert.doesNotMatch(read("js/app.js"), /filter\(\(i\) => cycle\[i\]\.fn !== "V"\)/,
    "the pivot drill must never create misleading ii-to-I jumps by deleting dominants");
  assert.match(read("css/styles.css"), /prefers-reduced-motion: reduce/);
  assert.match(read("js/audio.js"), /beatsPerBar/);
  assert.match(read("js/guitar-voicings.js"), /function fullVoicings/);
  assert.match(read("js/app.js"), /function newEarMap/);
  assert.match(read("js/app.js"), /function checkEarMap/);
  assert.match(read("js/ear-drills.js"), /harmonicMinor/);
  assert.match(read("js/app.js"), /function renderPageGuide/);
  assert.match(read("js/app.js"), /Answer first/);
  assert.match(read("js/page-guides.js"), /every guide has the full answer-first pyramid/);
  assert.match(read("js/app.js"), /function renderChordMap/);
  assert.match(read("js/app.js"), /function renderChordPathInline/,
    "clicking a Matrix chord must open the four-question chord path in its selected row");
  assert.match(read("js/app.js"), /data-chord-path-lens/);
  assert.match(read("js/app.js"), /data-chord-path-shape/);
  assert.match(read("js/app.js"), /data-chord-path-approach/);
  assert.match(read("js/app.js"), /data-chord-path-successor/);
  assert.match(read("js/chord-path.js"), /Modes\.PROGRESSIONS|M\.PROGRESSIONS/,
    "successor suggestions must come from the verified progression bank");
  assert.match(read("js/app.js"), /targetNowPcs: \[target\.pc\]/,
    "Chord Map must render the current R/3/5 target from the same derived chord used by audio");
  assert.match(read("js/app.js"), /AU\.playSequence\(chord\.notes, 0\.38\)/,
    "the visible R→3rd→5th sequence must be audible");
  assert.match(read("js/app.js"), /function stopPlay\(\) \{[\s\S]{0,700}AU\.stopAll\(\);/,
    "changing a drill must clear path timers and ringing voices as well as transport");
  assert.match(read("js/audio.js"), /function stopAll\(\)/);
  // Assert the invariant, not proximity in the source: the count-in clicks
  // are gated on o.metronome and scheduled beat-by-beat on the audio clock.
  assert.match(read("js/audio.js"), /if \(o\.metronome\) \{\s*\n\s*for \(let beat = 0; beat < countInBeats; beat\+\+\) click\(/,
    "picking runs need a cancel-safe count-in and metronome on the shared audio clock");
  assert.match(read("js/app.js"), /PK\.buildPracticePlan/,
    "Picking Loop and Evolve must share the tested pure run planner");
  assert.match(read("sw.js"), /function networkFirst\(event\) \{[\s\S]*caches\.match\(event\.request\)[\s\S]*fetch\(event\.request\)/,
    "online sessions must load the deployed page and use the cached page only as a fallback");
  assert.match(read("sw.js"), /event\.request\.mode !== "navigate" \? cacheFirst\(event\) : networkFirst\(event\)/,
    "a page load never comes cache-first: the page is what names the current file versions");
  assert.match(read("js/fretboard.js"), /get N_FRETS\(\)/,
    "the road must use the selected instrument's fret range");
  // Version pins used to be written out by hand here, so every legitimate
  // cache bump broke the suite while the real defect — an asset whose version
  // in index.html and sw.js drift apart, leaving users on a stale file —
  // slipped through. Check the invariant instead of the numbers.
  const swSrc = read("sw.js");
  const htmlVersions = [...html.matchAll(/((?:js|css)\/[\w.-]+\.(?:js|css))\?v=(\d+)/g)];
  assert.ok(htmlVersions.length > 20, "expected the shell to version its assets");
  htmlVersions.forEach(([, file, version]) => {
    const inSw = new RegExp(`\\./${file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\?v=(\\d+)`).exec(swSrc);
    if (!inSw) return; // not every asset is part of the offline shell
    assert.equal(inSw[1], version,
      `${file} is v${version} in index.html but v${inSw[1]} in sw.js — offline users would get a stale file`);
  });
  assert.match(read("sw.js"), /js\/chord-map\.js\?v=\d+/, "Harmony Matrix must work in the offline shell");
  assert.match(read("sw.js"), /js\/chord-path\.js\?v=\d+/, "Chord Path must work in the offline shell");
  // Derived, not pinned: a literal here rotted once (test said 34, release
  // said 34, cache said 40 — stale together). The release identity must
  // equal whatever version the service worker actually ships.
  const cacheVersion = read("sw.js").match(/const CACHE = "dromos-trainer-v(\d+)";/)[1];
  assert.match(read("api/release.js"), new RegExp(`appVersion: "${cacheVersion}"`),
    "api/release appVersion must match the sw.js cache version");
  assert.match(html, /css\/styles\.css\?v=\d+/);
  assert.match(html, /js\/fretboard\.js\?v=\d+/);
  assert.match(html, /js\/audio\.js\?v=\d+/);
  assert.match(html, /js\/app\.js\?v=\d+/);
  // Drive this from the source, not a hand-kept version number: a literal
  // assertion here breaks on every legitimate cache bump and, worse, passes
  // when a newly added script never reaches the offline shell.
  const sw = read("sw.js");
  assert.match(sw, /const CACHE = "dromos-trainer-v\d+";/, "the cache must carry an explicit version");
  const shellScripts = [...html.matchAll(/<script src="(js\/[\w.-]+)\?v=\d+"><\/script>/g)].map((m) => m[1]);
  assert.ok(shellScripts.length > 15, "expected the shell to load the app's script set");
  shellScripts.forEach((src) => {
    assert.ok(sw.includes(`./${src}?v=`), `${src} is loaded by index.html but missing from the service-worker shell`);
  });
  assert.match(read("css/styles.css"), /\.harmony-matrix-scroll \{[^}]*overflow-x: auto/,
    "the five-dromos matrix must scroll internally instead of widening the page");
});

test("Solo Follow Changes is a full-neck current-to-next harmony journey", () => {
  const app = read("js/app.js");
  const fretboard = read("js/fretboard.js");
  const css = read("css/styles.css");
  assert.match(app, /solo: \{ section: "targets", focus: "third"/,
    "the first Solo experience must target each chord's actual 3rd");
  assert.match(app, /neckZone: "both", allTargets: true/,
    "the default Solo lesson must expose the target in both halves of the neck");
  // The Now/Next handoff, the full progression, and the smallest-useful-move
  // motion line live in ONE strip above the neck (the old current-change
  // strip, roadmap cards, and neck HUD restated the same two chords).
  assert.match(app, /class="solo-progression-roadmap"[^>]*aria-live="polite"/,
    "the merged strip must announce the Now/Next handoff");
  assert.match(app, /class="solo-strip-motion"/,
    "the smallest-useful-move motion line must render inside the merged strip");
  assert.match(app, /Play now · \$\{escapeHtml\(cur\.degreeLabel\)\}/);
  assert.match(app, /Prepare next · \$\{escapeHtml\(next\.degreeLabel\)\}/);
  assert.match(app, /triadSpelling\(cur\)/);
  assert.match(app, /triadSpelling\(next\)/);
  assert.match(app, /largeNeck: true/);
  assert.match(app, /return note\.roleLabel \|\| note\.degree \|\| phase/,
    "target dots must keep 3/flat-3 and use rings—not replacement text—for timing");
  assert.match(fretboard, /focusFold = !!opts\.largeNeck/);
  assert.match(fretboard, /data-neck-emphasis/);
  assert.match(fretboard, /const passiveOverlay = kind === "scale" \|\| kind === "pentatonic" \|\| kind === "road"/,
    "the scale layer must not repaint a scale degree over a chord-role target");
  // Intent, not literal source: the coming chord must render as a real
  // playable grip gated on the layer toggle — never as text alone. Pinning
  // the exact expression breaks on every legitimate change to the gate.
  assert.match(app, /nextGrip:[^\n]*layers\.next[^\n]*nextGrip[^\n]*null/,
    "the coming chord must be a complete playable dashed triad gated on layers.next, not only a text label");
  assert.match(app, /targetNotes: state\.solo\.section === "targets" && state\.solo\.allTargets \? targetNotes : null/);
  assert.match(app, /targetScope: state\.solo\.allTargets \? "all" : "positions"/);
  assert.match(app, /targetNowPlacements: state\.solo\.allTargets \? null : currentTargetPlacements/);
  assert.match(app, /targetNextPlacements: state\.solo\.allTargets \? null : layers\.next \? nextTargetPlacements : \[\]/);
  assert.match(fretboard, /nowPositionSet\.has\(key\)/);
  assert.match(fretboard, /nextPositionSet\.has\(key\)/,
    "shape-only mode must still limit rings to the selected playable addresses");
  // The zone filter is ONE chip in the neck row that cycles whole → zone 1 →
  // zone 2 (the old three-card zones section duplicated the neck scoping).
  assert.match(app, /data-solo-neck-zone="\$\{zoneNext\}"/);
  assert.match(app, /zone === "both" \? "first" : zone === "first" \? "second" : "both"/,
    "the zone chip must cycle through both halves and back to the whole neck");
  assert.match(app, /function applySoloNeckFocus/);
  assert.match(fretboard, /for \(let row = 0; row < ROWS; row\+\+\)/,
    "the nearest-target tracer must repeat in both rendered neck rows");
  // Layers are INDEPENDENT by request: a player must be able to strip the
  // neck to scales only or triads only. The old radio behaviour (picking one
  // background cleared the other) is deliberately gone, so assert the new
  // contract instead — a free toggle plus explicit isolation presets.
  assert.match(app, /state\.solo\.layers\[key\] = !state\.solo\.layers\[key\]/,
    "every solo layer must toggle independently");
  assert.doesNotMatch(app, /state\.solo\.layers\.scale = key === "scale"/,
    "the mutually-exclusive background radio must not come back");
  ["scales", "triads", "all"].forEach((preset) => {
    assert.ok(app.includes(`data-solo-isolate="${preset}"`), `missing the "${preset}" isolation preset`);
  });
  assert.match(app, /data-solo-isolate/, "isolation presets must be wired");
  assert.match(css, /body\[data-view="solo"\]\[data-solo-section="targets"\] main \{ width: min\(1360px, 100%\)/);
  assert.match(css, /\.solo-progression-roadmap\.lean-phase/,
    "the next target must receive a visible pre-arrival state");
  assert.match(css, /\.fb-dot\.neck-muted/);
  assert.match(css, /svg\.lean-phase \.fb-dot\.next-shape/,
    "the complete coming triad must brighten before the chord boundary");
});

test("Picking articulation and Harmony references use separate honest voices", () => {
  const html = read("index.html");
  const app = read("js/app.js");
  const audio = read("js/audio.js");
  assert.match(html, /value="bouzouki" selected>Bouzouki pick · clear paired courses/);
  assert.doesNotMatch(html, /value="clean">Clean guitar/);
  assert.doesNotMatch(html, /value="auto">Match selected instrument/);
  assert.match(app, /picking: \{[^}]*voice: "bouzouki"/);
  assert.match(app, /function pickingReferenceVoice/);
  assert.match(app, /function playPickingSoundCheck/);
  assert.match(audio, /paired\.detune\.setValueAtTime\(3\.8, when\)/,
    "the practice pluck needs a short paired-course attack, not reverb or a drone");
  assert.match(audio, /function trainingNoteDuration/);
});

test("Harmony progression workout transposes verified modal routes", () => {
  const app = read("js/app.js");
  assert.match(app, /function cycleCompingEntries/);
  assert.match(app, /const PRACTICE_KEY_OFFSETS = \[0, 5, 10, 3, 8, 1\]/);
  assert.match(app, /id="cycleWorkoutTonic"/);
  assert.match(app, /Why this route:/);
  assert.match(app, /Same Greek\/modal route, transposed by fourths/);
  assert.match(app, /journey\.label = "Progression workout"/,
    "the Now card must not mislabel a modal workout as Song Map");
  // Non-guitar instruments never receive six-string guitar grips: their full
  // chords come from the chord-shape engine, which works on the tuning itself.
  assert.match(app, /if \(isGuitar && GV\) return GV\.fullVoicings\(chord\);\s*const engine = engineChordVoicings\(chord\);\s*return engine\.length \? engine : compactFourVoicings\(chord\);/,
    "non-guitar instruments must not receive six-string guitar grips");
  assert.match(app, /const all = CS\.shapes\(tuning, chord\.rootPc, typeId\);/);
  assert.match(app, /printed\.concat\(rest\)/, "grips a published chart prints lead the list");
});

test("focus colours retain labels, shape cues, and readable secondary text", () => {
  const css = read("css/styles.css");
  // Graphite (brief 4.1): cool neutral ground, three text tiers, all AA on the panels.
  assert.match(css, /--gray-1: #111417;/);
  assert.match(css, /--gray-12: #F0F2F4;/);
  assert.match(css, /--text-2: var\(--gray-11\);/);
  assert.match(css, /--text-3: var\(--gray-10\);/);
  assert.match(css, /\.dot-next-ring[^}]*stroke-dasharray/,
    "Next must remain dashed so timing is not encoded by colour alone");
});

test("the full fretboard never widens the page and folds on phones", () => {
  const css = read("css/styles.css");
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(css, /\.stage \{ position: relative; min-width: 0; \}/);
  assert.match(css, /\.fretboard-wrap \{[\s\S]*max-width: 100%;/);
  assert.match(css, /\.fretboard-wrap \{[\s\S]*overflow: hidden/);
  // A min-width on the board is allowed ONLY inside a view-scoped wrap that
  // scrolls the board within its own frame (the analysis-board idiom); the
  // page itself must never widen.
  const minWidthRules = css.match(/[^{}]*#fretboard[^{}]*\{[^}]*min-width:[^}]*\}/g) || [];
  for (const rule of minWidthRules) {
    assert.match(rule, /body\[data-view="picking"\] \.fretboard-wrap/,
      "a #fretboard min-width must be scoped to a scrolling wrap, not the page");
  }
  assert.match(css, /body\[data-view="picking"\] \.fretboard-wrap \{ overflow-x: auto; \}/,
    "the picking wrap must scroll the wide board inside its own frame");
  assert.match(read("js/fretboard.js"), /matchMedia\("\(max-width: 620px\)"\)/);
  assert.match(read("js/fretboard.js"), /data-neck-layout/);
});

test("picking loops live on the audio clock and the board stays whole", () => {
  const audio = read("js/audio.js");
  // Seamless loop: iterations are bar-aligned and scheduled on the audio
  // clock; the JS timer only queues the next iteration ahead of the seam.
  assert.match(audio, /const loopSpan = o\.loop \? Math\.max\(barSpan, Math\.ceil\(total \/ barSpan[^)]*\) \* barSpan\) : total;/,
    "looping drills must pad to whole bars so the click never phase-shifts");
  assert.match(audio, /const iterStart = t0 \+ iteration \* loopSpan;/,
    "each iteration starts at an exact audio-clock offset, never currentTime");
  assert.match(audio, /iterStart \+ loopSpan - 1\.0/,
    "the next iteration is queued a full second ahead of the seam, so a late timer still lands before it");
  assert.match(audio, /o\.startAt && o\.startAt > ctx\.currentTime \? o\.startAt/,
    "callers can chain segments gaplessly on the audio clock");
  const app = read("js/app.js");
  assert.match(app, /playPickingStage\(plan, stageIndex \+ 1, token, stageEnd\);/,
    "evolve stages hand off at the exact end time of the previous stage");
  assert.match(app, /loop: looping,\n\s*startAt,/,
    "loop mode goes to the audio engine, not a setTimeout restart");
  assert.doesNotMatch(app, /setTimeout\(\(\) => playPickingStage/,
    "no JS-timer restarts between picking repeats");
  assert.match(app, /\} else PV\.renderNeck\(svg\(\), Object\.assign\(\{\}, pickingView\.view, \{ index: currentIndex \}\)\);/,
    "the picking board is one zoomed neck that covers the whole line");
  assert.match(app, /const ROUTE_LOCKED = \{ "outside-pairs": true, "mixed-crossings": true, "triplet-grammar": true, "sextolet-glide": true, "full-neck-ladder": true \};/,
    "the route toggle applies everywhere except drills whose mechanics fix a layout");
  assert.match(app, /if \(state\.picking\.playing\) \{ stopPlay\(\); renderPickingLab\(\); return; \}/,
    "the big button is Start AND Stop — one control for a non-technical player");
  const html = read("index.html");
  assert.match(html, /class="transport-bar picking-transport"[\s\S]{0,400}class="deck-start">▶ Start</,
    "start, speed, key and scale live in one always-visible transport bar");
  assert.match(html, /picking-transport[\s\S]{0,2800}id="apTempo"[\s\S]{0,400}id="apFade"[\s\S]{0,300}id="apMix"[\s\S]{0,600}id="btnPickingClean"[\s\S]{0,200}id="btnPickingMiss"/,
    "the dock carries Autopilot and one-tap Clean / Missed scoring");
  assert.match(app, /PE\.record\(store, \{ drill: state\.picking\.exerciseId/,
    "every scored loop lands in the spaced-review store");
  assert.match(html, /Loops smoothly until you press stop/,
    "the deck says in plain words what Start does");
  assert.match(html, /<details class="deck-advanced">/,
    "evolve\/stage\/voice options fold away from the first-time player");
  // Setup is four dropdowns, with the exercise select grouped by mastery stage.
  assert.match(app, /\$\("pickingExerciseSel"\)\.innerHTML = BK\.MASTERY_PHASES\.map/,
    "the exercise dropdown is built from the category plan, not a card rail");
  assert.doesNotMatch(html, /pickingExerciseRail|pickingCategories|data-picking-mode/,
    "the card rail, category nav, and mode seg are gone — dropdowns replaced them");
  // Placement ergonomics: cross-course jumps are cost-gated and chunks come
  // from the position-true path builder, so no drill leaps two courses.
  assert.match(app, /const courseCost = \[0, 1\.4, 7, 11\];/,
    "multi-course jumps must be heavily penalised in placement scoring");
  assert.match(app, /function pickingChunkNodes\(context\) \{[\s\S]{0,1200}pickingScalePathNodes\(context, 8\)/,
    "chunk-builder routes through the position-true path builder");
  // The neck shows the FINGER in every dot and the hand's four-fret box;
  // degrees and note names live in the strip under it.
  assert.match(read("js/picking-view.js"), /function drawHand\(pv, base, next, current\)/, "the neck draws where the hand sits and where it moves next");
  assert.match(app, /fingers: PK\.assignFingers\(PK\.markShapes\(session\.nodes\)\),/, "every picking session is fingered by one rule");
  assert.match(read("js/picking-lab.js"), /function assignFingers\(events\)/, "the fingering rule lives in the tested library");
  // Timing grammar: a drill that declares its own subdivision must win on
  // selection, and an evolve run must return the lab to where it started.
  assert.match(app, /: exercise\.subdivision \|\| state\.picking\.userSubdivision \|\| 2;/,
    "triplet drills must not open as straight eighths, and a drill without its own grid returns to the player's");
  assert.match(app, /state\.picking\.runHome = \{ tonic: state\.tonic, position: state\.lab\.position \};/,
    "an evolve run records home before it travels");
  assert.match(app, /state\.lab\.position = state\.picking\.runHome\.position;/,
    "an evolve run restores home when it finishes");
  // Finger clarity (James, 2026-10-01): every fretted note shows a finger.
  // A traveling line gets hand moves, not blank numbers; a note one fret
  // outside the four-fret box is flagged as a stretch; anything further is
  // a hand move. The rule is the library's and is labelled a suggestion.
  assert.match(read("js/picking-lab.js"), /slot\.stretch = item\.fret > 0 && \(item\.fret === base - 1 \|\| item\.fret === base \+ 4\);/,
    "a note one fret outside the hand box is flagged as a stretch");
  assert.match(read("js/picking-lab.js"), /slot\.shift = k > 0 && bases\[k - 1\] !== base;/,
    "a change of hand position is marked as a hand move");
  assert.match(app, /it is not copied from a method/,
    "the fingering is labelled as the app's own suggestion");
  assert.match(app, /const startString = layout === "horizontal" \? window\.Tuning\.open\(\)\.length - 1 : state\.lab\.startString;/,
    "along-the-string lines live on the top course, where melody lives");
  assert.match(html, /id="pickingPositionSel"/,
    "the neck position that steers every drill must be a visible control");
  // The arp-chunk octave is the real octave (exact midi), never a unison.
  assert.match(app, /openMidi\[placement\.stringIndex\] \+ placement\.fret === targetMidi/,
    "the four-note chunk's top must be the true octave above the chunk root");
});

test("the shell has one purpose system, honest chrome, and working escape hatches", () => {
  const html = read("index.html");
  const app = read("js/app.js");
  const css = read("css/styles.css");
  // One purpose system: the page guide. The two parallel ones are gone.
  assert.doesNotMatch(html, /id="coachCue"|id="modePurpose"|id="pageTitle"/,
    "coachCue, modePurpose, and pageTitle were three competing purpose systems");
  // Chrome comes from one capability table, not hand-kept CSS view lists.
  assert.match(app, /const VIEW_CHROME = \{/,
    "per-view chrome must be one table");
  assert.doesNotMatch(css, /body\[data-view="ear"\] \.transport-bar,/,
    "the rotted hand-kept transport list must not return");
  assert.match(css, /body\.chrome-no-transport \.transport-bar:not\(\.picking-transport\) \{ display: none; \}/,
    "chrome classes drive visibility; the picking transport is exempt");
  // The settings drawer can actually be closed.
  assert.match(html, /id="drawerClose"/,
    "the drawer needs a close button");
  assert.match(app, /if \(e\.key === "Escape" && drawer\.open\) drawer\.open = false;/,
    "Escape closes the drawer");
  // Typing in a textarea is never hijacked by shortcuts.
  assert.match(app, /e\.target\.tagName === "TEXTAREA"/,
    "the global keydown guard must exempt textareas");
  // Band-keys evolve is reachable (the whitelist omission killed it).
  assert.match(app, /\["position", "key", "band", "both"\]/,
    "the movement whitelist must include band");
  // Compact nav: 6 primary destinations + a More sheet.
  assert.match(html, /class="nav-group-label" data-nav-group="practise"[\s\S]{0,700}data-nav="picking"/,
    "the rail groups tools by job; on a phone each group opens as a sheet");
  // Motion + layout tokens exist and reduced motion zeroes them.
  assert.match(css, /--h-primary: 44px; --h-control: 36px; --h-chip: 28px;/,
    "control-height tokens are the sizing law");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n  :root \{ --dur-1: 0ms; --dur-2: 0ms; --dur-3: 0ms; \}/,
    "reduced motion zeroes the kit in one place");
  // Motion kit: view transitions with a working fallback and a motion gate.
  assert.match(app, /if \(document\.startViewTransition && motionOK\(\) && !document\.hidden && state\.view && state\.view !== v\)/,
    "view switches use the View Transitions API only when supported AND motion is allowed");
  assert.match(css, /#stage \{ view-transition-name: stage; \}/,
    "the stage morphs between views instead of teleporting");
  assert.match(css, /@supports \(animation-timing-function: linear\(0, 1\)\)/,
    "the spring easing upgrades progressively behind @supports");
  // Today is the landing, its duplicate rail is gone, and progress is real.
  assert.match(read("js/profiles.js"), /view: "today",/,
    "the nav lists Today first, so Today is the default view");
  assert.doesNotMatch(html, /id="practicePath"/,
    "the verbatim duplicate of the Today grid must not return");
  assert.match(app, /PE\.buildSession\(PE\.load\(\), date, todayContext\(\)\)/,
    "Today's plan comes from the practice engine's spaced-review session");
  assert.match(app, /id="btnTodayNext"/, "a finished Today step offers the next one from the Picking page");
  assert.match(app, /const visited = todayVisits\(\);/,
    "Today cards reflect what was actually visited today");
  // Interaction canon: beat-synced pulses, one focus ring, designed states.
  assert.match(app, /setTimeout\(\(\) => beatPulse\(!!\(pulseBeat && pulseBeat\.first\)\), delay\);/,
    "the interface pulses on the transport's beat, scheduled to the audio clock");
  assert.match(app, /if \(stepNode && stepNode\.rhythmBeat\) beatPulse\(!!stepNode\.rhythmFirst, \[\$\("btnPickingPlay"\)\]\);/,
    "the picking Start button pulses on the drill's real beats (duration-aware, not note index)");
  // Per-note playhead: no full re-render of the lab during playback.
  assert.match(app, /requestPickingStep\(\);/, "onStep schedules the light playhead update");
  assert.doesNotMatch(app, /onStep: \(index\) => \{\n\s*if \(token === pickingRunToken && state\.view === "picking"\) \{\n\s*state\.picking\.pathIndex = index;\n[^}]*renderPickingLab\(\);/,
    "onStep must not rebuild the whole Picking Lab");
  assert.match(read("js/fretboard.js"), /function setPathIndex\(svg, index\)/, "the board moves its playhead without a rebuild");
  assert.match(app, /PV\.setNeckIndex\(svg\(\), index\);\n    \}\n    PV\.updateTab\(/, "per note, the picking neck redraws only its live layer and the strip toggles classes");
  assert.match(html, /id="pickingScore"/, "the now-and-next strip sits directly under the neck");
  // Neck travel: a position-bound loop tours neighbouring hand positions.
  assert.match(app, /travel: true,/, "drills travel the neck by default");
  assert.match(app, /const stops = pickingTourStops\(first\.context, first\.nodes\.length > 40\);/, "a looping drill is rebuilt at each tour stop");
  assert.match(app, /if \(!passes\.some\(\(pass\) => pass\.nodes\.length && signature\(pass\.nodes\) !== home\)\) return first;/,
    "a drill that does not follow the position (open courses, fixed routes) is left alone");
  assert.match(html, /data-picking-travel="off">Stay in one position</, "the player can switch travel off");
  assert.match(css, /:focus-visible \{ outline: 2px solid var\(--focus\); outline-offset: 2px;/,
    "one focus ring everywhere");
  assert.match(css, /@starting-style \{\n  \.roadmap-chord, \.today-card, \.ptab-bar \{ opacity: 0;/,
    "re-rendered collections enter, they do not pop");
  assert.match(read("js/fretboard.js"), /gg\.style\.animationDelay = /,
    "fretboard dots cascade in");
});

test("the stylesheet's braces balance, so no rule is swallowed by an unclosed block", () => {
  // Two redesign merges each dropped the closing brace of a touch-only
  // @media block; every rule after them silently applied on touch screens
  // only. Section comments must sit at the top level, and the file must close.
  const css = read("css/styles.css").replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    comment.startsWith("/* ----") || comment.startsWith("/* ====") ? "\u0000" : "");
  let depth = 0;
  for (const ch of css) {
    if (ch === "{") depth++;
    else if (ch === "}") { depth--; assert.ok(depth >= 0, "a closing brace has no opener"); }
    else if (ch === "\u0000") assert.equal(depth, 0, "a section comment sits inside an unclosed block");
  }
  assert.equal(depth, 0, "every block in styles.css must close");
});

test("picking loops obey the loop law and the workbench is wired in", () => {
  const app = read("js/app.js");
  const html = read("index.html");
  // No dead air: every session lands and rings to the bar line.
  assert.match(app, /PK\.fillToBars\(nodes, sub, barBeats\);/, "every picking session must fill whole bars");
  // Short loops repeat before landing; long lines just land.
  assert.match(app, /passBeats < 2 \* barBeats && restFor\(1\) > barBeats \/ 3/, "only short loops repeat before the landing");
  // Generic lines go up AND back.
  assert.match(app, /updown: true\n\s*\}\);/, "generic picking lines must be closed up-and-back paths");
  // Two ways in, one control per state variable.
  assert.match(html, /data-lab-mode="plan"[\s\S]{0,200}data-lab-mode="workbench"/, "guided plan and phrase workbench are the two ways in");
  ["wbCell", "wbDirection", "wbRoute", "wbPattern", "wbStart", "wbPosition", "workbenchPresets"].forEach((id) =>
    assert.match(html, new RegExp(`id="${id}"`), `${id} must exist`));
  assert.match(app, /function pickingWorkbenchPool\(context\)/, "the workbench builds its pool from the chosen route");
  // A drill without its own grid returns to the player's grid.
  assert.match(app, /state\.picking\.userSubdivision = state\.picking\.subdivision/, "the player's own grid is remembered");
  // Long lines render as a moving window, not a wall of tiles.
  assert.match(read("js/picking-view.js"), /function tabBars\(time, index\)/, "the strip is a window of bars that follows the playhead");
});

test("rhythm comp strums real chords on every instrument", () => {
  const app = read("js/app.js");
  const html = read("index.html");
  const audio = read("js/audio.js");
  assert.match(html, /data-lab-mode="comp"/, "Rhythm comp is the third way into the Picking Lab");
  ["compPattern", "compProgression", "compVoicing", "compCue"].forEach((id) => assert.match(html, new RegExp(`id="${id}"`), `${id} must exist`));
  // A strum is every chord tone, staggered by stroke direction; a chop is short.
  assert.match(audio, /const tones = n\.stroke === "up" \? n\.chord\.slice\(\)\.reverse\(\) : n\.chord;/,
    "strums order tones by stroke direction");
  assert.match(audio, /const length = n\.mute \?/, "muted chops are short");
  // Full shapes on guitar, compact grips or triads on other instruments.
  assert.match(app, /const full = isGuitar && GV \? GV\.fullVoicings\(chord\) : \[\];\n\s*return full\.length \? full : compactFourVoicings\(chord\);/,
    "comp voices for whatever instrument is selected");
  // The pattern owns the grid.
  assert.match(app, /state\.picking\.subdivision = pattern\.stepsPerUnit;/, "the comp pattern sets the subdivision");
});

test("audit regressions stay fixed: landing, saved toggles, local dates, band hops, crossing flip", () => {
  const app = read("js/app.js");
  const profiles = read("js/profiles.js");
  // Today stays the landing: one restorable-view list, owned by profiles.js.
  assert.doesNotMatch(app, /PERSISTED_VIEWS/, "a second, drifting view list must not return");
  assert.match(app, /PP\.VIEWS\.includes\(state\.view\) \? state\.view : "today"/, "unknown views fall back to Today");
  assert.match(profiles, /"examples", "songs"/, "songs and examples are restorable views");
  // The four drawer toggles restore, not just save.
  ["ghosts", "scaleOverlay", "metronome", "holdI"].forEach((key) =>
    assert.match(app, new RegExp(`if \\(typeof preferences\\.${key} === "boolean"\\) state\\.${key} = preferences\\.${key};`), `${key} must be restored`));
  // Local calendar day, not UTC: evening practice in the Americas is still today.
  assert.doesNotMatch(app, /toISOString\(\)\.slice\(0, 10\)/, "dates for the player must be local");
  // Band-key pivot matches tonic AND quality (Dm is not D major).
  assert.match(app, /stage\.tonic === context\.tonic && stage\.quality === quality/, "pivot hop must match quality");
  // Crossing flip always builds from the in-position box.
  assert.match(app, /function pickingCrossingCellNodes\(context\) \{[\s\S]{0,400}layout: "box"/, "crossing flip needs two courses");
  // Self-tests never block first paint.
  assert.match(app, /requestIdleCallback \|\| \(\(fn\) => window\.setTimeout\(fn, 300\)\)\)\(\(\) => showTestBadge\(\)\)/, "badge runs when idle");
});

test("Solo Toolkit choices keep keyboard focus and promise only implemented behavior", () => {
  const app = read("js/app.js");
  const toolkit = read("js/toolkit.js");
  assert.match(app, /role="tab" aria-selected="\$\{p\.id === tk\.pillar\}" aria-controls="soloToolkitPanel" tabindex=/,
    "pillar choices need complete tab semantics and roving focus");
  assert.match(app, /role="toolbar" aria-label=/,
    "tool choices are a toolbar, not a second incomplete tab interface");
  assert.match(app, /requestAnimationFrame\(\(\) => focusToolkitControl/,
    "a keyboard selection must restore focus after render replaces its source button");
  assert.match(app, /data-tk-formula-slot/);
  assert.match(app, /TK\.swapFormulaCard/,
    "Formula Bank's promised card swap must be an actual interaction");
  assert.doesNotMatch(toolkit, /map ghosts the shape/,
    "Motif Ladder cannot promise a fretboard ghost that is not rendered");
  assert.doesNotMatch(toolkit, /second voice is under your eyes/,
    "Thirds Shadow must describe its written rail rather than imply a neck overlay");
});

test("Tactical Examples lead with the drill and borrow no chrome", () => {
  const app = read("js/app.js");
  const css = read("css/styles.css");
  // Blueprint 2.13: the example article is the answer, one grouped picker
  // replaces the category filter plus the parallel index, and the page carries
  // no transport, no stale chord inspector and no empty journey band.
  assert.match(app, /examples: \{ transport: false, journey: false, readout: false, split: false \}/,
    "Examples must not inherit the transport, the chord inspector or an empty journey band");
  assert.match(app, /<select id="examplePick">/, "the example picker is one grouped select");
  assert.match(app, /<optgroup label="\$\{escapeHtml\(category\.name\)\}/,
    "the picker groups examples by category instead of a separate filter row");
  assert.doesNotMatch(app, /data-example-category/,
    "the six-button category filter must not return alongside the picker");
  assert.match(app, /class="examples-setup"\$\{examplesSetupOpen \? " open" : ""\}/,
    "key and dromos live in one Setup fold that survives its own re-render");
  assert.match(app, /class="example-evidence"\$\{examplesEvidenceOpen \? " open" : ""\}/,
    "source, evidence boundary and the compact route fold into the article");
  assert.match(app, /class="example-hear" data-example-hear=/,
    "Hear the note path is the page's single primary action");
  assert.match(css, /\.example-hear \{[^}]*min-height: var\(--h-primary\)/,
    "the primary action must use the 48px primary control height");
  assert.match(app, /needs \$\{template\.modeGate\.map\(modeName\)\.join\(" or "\)\}/,
    "a mode-gated example must say which dromos it needs instead of silently vanishing");
});

test("Comp starts from a Greek pulse skeleton and transport actually enters the page", () => {
  const html = read("index.html");
  const app = read("js/app.js");
  assert.match(html, /id="compSkeleton"/);
  assert.match(app, /S\.compPlan\(state\.groove\.styleId, state\.triads\.rhythmLevel\)/);
  assert.match(app, /data-comp-level/);
  assert.match(app, /state\.view === "triads"[^]*pb = \{ kind: "triads"/,
    "Play on Comp must start a real progression transport");
  assert.match(app, /state\.view === "triads"[^]*updateCompPulse\(beatInBar\)/,
    "transport must move a visible cursor through the selected pulse");
  // The skeleton leads the page, so the control that starts it is next to it
  // instead of only in the footer transport, and it mirrors the one transport.
  const panel = (html.match(/<div id="panelTriads"[\s\S]*?\n            <\/div>/) || [""])[0];
  assert.match(panel, /id="btnCompPlay"/, "Comp needs a visible Play beside the skeleton it starts");
  assert.ok(panel.indexOf("compSkeleton") < panel.indexOf("btnCompPlay"),
    "the pulse skeleton is the answer object and leads its own primary action");
  assert.match(app, /\$\("btnCompPlay"\)\.onclick = togglePlay/,
    "the panel Play must drive the one transport, not a second playback state");
  assert.match(app, /const comp = \$\("btnCompPlay"\)[^]*comp\.textContent = text/,
    "the panel Play must mirror the transport label instead of lying about state");
  // The pulse line pointed at a Play the CSS hid and at a settings group that
  // had been renamed; both claims must match what actually ships.
  assert.match(app, /COMP_IDLE_LINE = "Press ▶ Play under this skeleton/,
    "Comp's status line must name the control that really starts the pulse");
  assert.doesNotMatch(app, /Bass and drums in Practice setup/,
    "the drawer group is called Practice ensemble");
  assert.match(app, /function resetCompPulse/,
    "a stopped skeleton must stop claiming a beat is sounding");
  // Layer 2 per the disclosure doctrine: one Setup fold holds the shape config.
  assert.match(panel, /<details id="triadSetup"[\s\S]*id="setSel"[\s\S]*id="triadZoneSel"[\s\S]*id="tglAllShapes"[\s\S]*<\/details>/,
    "strings, neck area, and the faint-shapes toggle belong in one Setup fold");
});
