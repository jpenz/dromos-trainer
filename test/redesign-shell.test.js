import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

// The semantic colour tokens of brief 4.1: the only colour names components may use.
const SEMANTIC_TOKENS = [
  "--surface-bg", "--surface-panel", "--surface-control", "--surface-hover", "--surface-selected", "--surface-well",
  "--border-subtle", "--border", "--border-strong", "--focus",
  "--text", "--text-2", "--text-3", "--text-disabled",
  "--accent", "--accent-hover", "--accent-pressed", "--accent-subtle", "--accent-text", "--on-accent",
  "--ok", "--warn", "--danger",
  "--role-root", "--role-third", "--role-fifth", "--role-seventh", "--role-flavour", "--role-other", "--on-role",
  "--neck-string", "--neck-fret", "--neck-nut", "--neck-inlay"
];
const THEME_SELECTORS = {
  graphite: ':root, [data-theme="graphite"] {',
  marble: '[data-theme="marble"] {',
  stage: '[data-theme="stage"] {'
};
// Parse each theme block into { "--token": "value", ... } (color-scheme kept too).
function themeBlocks(css) {
  const out = {};
  for (const [name, head] of Object.entries(THEME_SELECTORS)) {
    const start = css.indexOf("\n" + head);
    assert.ok(start > -1, `the ${name} theme block exists`);
    assert.equal(css.indexOf("\n" + head, start + 1), -1, `the ${name} theme block is defined once`);
    const body = css.slice(start + head.length + 1, css.indexOf("}", start));
    out[name] = Object.fromEntries(Array.from(body.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(--[\w-]+|color-scheme)\s*:\s*([^;]+);/g), (m) => [m[1], m[2].trim()]));
  }
  return out;
}
// The stylesheet with its token region and comments removed: what components use.
function cssOutsideTokens(css) {
  const begin = css.indexOf("THEME TOKENS: BEGIN"), end = css.indexOf("THEME TOKENS: END");
  assert.ok(begin > -1 && end > begin, "the token region is marked");
  return (css.slice(0, begin) + css.slice(end)).replace(/\/\*[\s\S]*?\*\//g, "");
}

test("the shell exposes eleven primary destinations including Melody, Picking, and the standalone matrix", () => {
  const html = read("index.html");
  ["today", "hear", "melody", "harmony", "matrix", "solo", "picking", "repertoire", "learn", "coach", "progress"].forEach((nav) => {
    assert.match(html, new RegExp(`data-nav="${nav}"`), `missing primary destination ${nav}`);
  });
  // Full Cycle and ii–V–I folded into the Changes Gym as key-count settings;
  // "pivot" is the one remaining harmony mode.
  assert.match(html, /data-harmony-mode="pivot"/);
  assert.match(html, /data-view="chordmap"/, "the Harmony Matrix keeps a stable deep-link view id");
  const harmonyTabs = (html.match(/<nav id="harmonyTabs"[\s\S]*?<\/nav>/) || [""])[0];
  assert.doesNotMatch(harmonyTabs, /data-view="chordmap"/,
    "the matrix must be a primary destination instead of another Harmony sub-tab");
  assert.doesNotMatch(html, /data-harmony-mode="full"/, "Full Cycle must not survive as a separate tab");
  assert.doesNotMatch(html, /data-harmony-mode="iiVI"/, "ii–V–I must not survive as a separate tab");
  assert.match(html, /data-gym-keys="1"/, "the gym needs the 1-key on-ramp");
  assert.match(html, /data-gym-keys="6"/, "the gym needs the six-key wheel");
  assert.match(html, /id="tglGymSkeleton"/, "the whole-note skeleton drill must be a real option");
  assert.match(html, /id="btnTaximiBridge"/, "the taximi bridge must sit next to the gym");
  // The honesty line moved from a standing paragraph into the folded Setup
  // note the app writes at runtime - assert it ships in the source of truth.
  assert.match(read("js/app.js"), /voice-leading gym, not folklore/, "the honesty line must ship");
  assert.match(html, /data-taximi-stage="low"/, "the taximi arc capstone must exist");
  assert.match(html, /data-solo-section="cell"[^>]*>5 Taximi/, "solo step 5 is the taximi capstone");
  assert.match(html, /id="settingsDrawer"/);
  assert.match(html, /id="panelToday"/);
  assert.match(html, /id="panelProgress"/);
  assert.match(html, /id="voiceSel"/, "the chord voice selector must be user-visible");
  assert.match(html, /id="tglPickup"/, "the V-of-ii pickup must be a real option");
  assert.match(html, /data-solo-focus="sweet"/, "the sweet 2→3 landing lens must exist");
  assert.match(html, /data-solo-focus="pedal"/, "the one-note (common tone) lens must exist");
  assert.match(html, /class="transport-bar"/);
  assert.match(html, /id="cycleRoadmap"/, "Changes Gym needs a readable six-chord look-ahead");
  assert.match(html, /id="panelMelody"/, "melody-to-harmony practice must be a standalone destination");
});

test("playback speaks the redesigned musical language", () => {
  const app = read("js/app.js");
  assert.match(app, /function schedulePickup/, "five-of-two pickup scheduling must exist");
  assert.match(app, /chordReferenceVoice/, "chord voice selection must drive playback");
  assert.match(app, /function commonTone/, "the one-note drill needs a common-tone finder");
  assert.match(app, /function playLeanDemo/, "the audible lean demo must exist");
  assert.match(app, /data-hear-lean/, "the lean demo must be reachable from the Solo recipe");
  assert.match(app, /Same chord, new job\./, "the pivot moment must explain the reinterpretation");
  assert.match(app, /function gymNotes/, "the skeleton drill must reduce chords to their 3rd");
  assert.match(app, /function taximiBridge/, "the taximi bridge must exist");
  assert.match(app, /function startDrone/, "an unmetered tonic drone must exist");
  assert.match(app, /function gymSequence/, "the gym must chain keys*3 chords from the current group");
  assert.match(app, /view: "chordmap", label: "Matrix · Reference"/,
    "the matrix needs its own visible training cue instead of inheriting Song Map instructions");
  assert.doesNotMatch(app, /referenceVoice: "guitar"/, "playback must not hardcode the chord voice");
  assert.match(read("js/audio.js"), /function playPianoNoteAt/, "a piano reference voice must exist");
  assert.match(read("js/practice.js"), /sweet-lean/, "the sweet 2→3 melodic route must exist");
  assert.match(app, /function renderCycleRoadmap/, "the pivot map must expose six upcoming chords from the shared journey");
  assert.match(app, /class="solo-progression-roadmap"/, "Solo must keep the complete progression and every selected target above the neck");
  assert.match(app, /function renderMelodyLab/, "the melody note must route into an interactive harmony comparison");
  assert.match(app, /navigator\.mediaDevices\.getUserMedia/, "sing-back must use an explicit browser microphone grant");
  assert.match(app, /function startPitchListening/, "melody practice must connect sung recall to the revealed degree");
  assert.match(app, /Never connect the microphone to destination/, "the microphone must not create a speaker feedback path");
  assert.match(read("js/pitch-lab.js"), /analyzeAgainstTarget/, "live vocal feedback must distinguish pitch class from tuning accuracy");
  assert.match(read("js/pitch-lab.js"), /never uploads or records/, "the microphone privacy boundary must be explicit in the implementation");
  assert.match(read("js/audio.js"), /playSequence\(notes, spacing, when, referenceVoice\)/,
    "single-note ear prompts must use the same pitch-stable reference voice as chord prompts");
});

test("the held tonic stays audible and visible, not implied", () => {
  const app = read("js/app.js");
  const holdReturns = app.match(/hold: true, notes:/g) || [];
  assert.ok(holdReturns.length >= 2, "held bars must re-comp the chord in cycle AND progression playback");
  // The held bar is now a TAIL on the sounding chord's own chip (blueprint
  // 2.3): still visible, still separately addressable, but it never reads as
  // an extra chord and never lights a second .active for one sounding bar.
  assert.match(app, /pchip-tail/, "the prog strip must render the held tonic bar as a visible tail");
  assert.match(app, /data-held-for/, "held bars must be addressable for the bar-accurate cursor");
  assert.match(app, /data-hold-step="\$\{i\}"/,
    "the hold tail carries its own step attribute, not the main chip's data-step");
  const stripMarkup = (app.match(/\$\("progStrip"\)\.innerHTML[\s\S]*?pchip-arrow/) || [""])[0];
  assert.doesNotMatch(stripMarkup, /pchip-tail[^`]*\bactive\b/,
    "the hold tail must never take .active alongside its own chord chip");
  assert.match(app, /function markHeldBar/, "playback must move the highlight onto the held bar");
  assert.doesNotMatch(app, /c\.fn \|\| c\.scaleDegree/, "numeric scaleDegree must never shadow the roman function");
  const css = read("css/styles.css");
  assert.match(css, /\.pchip-tail \{/, "the held tail needs its own visual treatment");
  assert.match(css, /held-sounding/, "the sounding held bar needs an active state");
});

test("Melody leads with Start plus the seven degrees and stages everything else", () => {
  const html = read("index.html");
  const app = read("js/app.js");
  const panel = html.slice(html.indexOf('<div id="panelMelody"'), html.indexOf('<section id="melodyReveal"'));

  // Acceptance gate (blueprint 2.6): the question asked for 21 controls before
  // the reveal. Count what is actually on screen - static controls outside the
  // Setup fold plus one rendered button per scale degree.
  const outsideSetup = panel.replace(/<details[\s\S]*?<\/details>/g, "");
  const staticControls = (outsideSetup.match(/<(?:button|select|input)\b/g) || []).length;
  assert.match(app, /scale\.map\(\(note, index\) => \{[\s\S]*?data-melody-degree="\$\{index\}"/,
    "the degree buttons are rendered one per scale degree");
  const degreeButtons = 7;
  assert.ok(staticControls + degreeButtons < 12,
    `the melody question must ask fewer than 12 controls before the reveal, found ${staticControls + degreeButtons}`);
  assert.match(outsideSetup, /id="btnMelodyNew" class="melody-start"/, "Start is the one primary action");
  assert.match(read("css/styles.css"), /\.melody-start \{[^}]*min-height: var\(--h-primary\)/,
    "the primary action ships at the 48px primary height");

  // Setup fold holds the configuration and the reference audio.
  const setup = panel.match(/<details class="melody-setup[\s\S]*?<\/details>/)[0];
  ["melodyTonicSel", 'data-melody-mode="hijaz"', 'data-melody-depth="seventh"', "btnMelodyHome", "btnMelodyStop"]
    .forEach((hook) => assert.ok(setup.includes(hook), `${hook} belongs in the one Setup fold`));

  // Staged reveal: identity and what-can-follow first, the rest behind More.
  const reveal = html.slice(html.indexOf('<section id="melodyReveal"'), html.indexOf('<!-- Ear trainer -->'));
  const more = reveal.match(/<details id="melodyMore"[\s\S]*?<\/details>/)[0];
  ["melodyCandidates", "melodyMoves", "melodySing"].forEach((id) =>
    assert.ok(more.includes(`id="${id}"`), `${id} is second-layer detail behind More`));
  ["melodyIdentity", "melodyNext"].forEach((id) =>
    assert.ok(!more.includes(`id="${id}"`) && reveal.includes(`id="${id}"`), `${id} must stay visible on check`));
  assert.match(app, /melodyNextTitle"\)\.textContent = selected/,
    "with the chord colours folded away, the anticipation heading must name its chord");
  assert.match(app, /melodyMore"\)\.ontoggle[\s\S]*?stopPitchListening/,
    "closing the fold must stop a live microphone");

  // The two standing fine-print paragraphs became one honesty line in the guide.
  assert.doesNotMatch(html, /class="melody-boundary"/, "standing disclaimer paragraphs are banned");
  assert.match(read("js/page-guides.js"), /boundary: "Chord membership is derived from the selected scale/);
  assert.match(app, /guide\.boundary \? `<p class="guide-boundary"/, "the honesty line renders inside the collapsed guide");
});

test("the design system defines the redesigned tokens", () => {
  const css = read("css/styles.css");
  // Graphite (brief 4.1): one cool neutral world, one mint accent, one family.
  const graphite = themeBlocks(css).graphite;
  assert.equal(graphite["--surface-bg"], "var(--gray-1)");
  assert.match(css, /--gray-1: #111417;/, "the Graphite ground is #111417");
  assert.match(css, /--mint-9: #22DCB3;/, "the accent is mint #22DCB3");
  assert.match(css, /--role-dark-third: #E56806;/);
  assert.match(css, /--role-dark-fifth: #008FD2;/);
  assert.match(css, /--font-text: "Inter"/, "Inter is the text family");
  assert.match(css, /--font-display: var\(--font-text\)/, "titles use the same family");
  assert.match(css, /\.nav-mark \{ font-family: var\(--font-wordmark\)/, "Didot survives only in the wordmark");
  assert.match(css, /--font-wordmark: "GFS Didot"/);
  assert.doesNotMatch(css, /display-p3/, "the P3 pigment override is retired with the old world");
  assert.match(css, /@media \(dynamic-range: high\)/, "brighter light on HDR screens");
  assert.match(read("index.html"), /id="coachDrawer"[\s\S]*id="pageGuide"/, "the page guide lives in the Coach drawer");
  assert.match(read("index.html"), /id="chipKey"[\s\S]*id="chipMode"[\s\S]*id="chipRhythm"/, "key, dromos and rhythm are context chips");
  assert.match(css, /env\(safe-area-inset-bottom\)/, "safe areas must be respected");
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test("the ear page leads with Start and never sounds before the player asks", () => {
  const html = read("index.html");
  const app = read("js/app.js");
  const panel = html.slice(html.indexOf('<div id="panelEar"'), html.indexOf("<!-- Video study -->"));
  assert.ok(panel.length > 200, "the ear panel must still exist");

  // LEAD: Start and the guess grid come first; setup, audio status and score
  // all sit below the answer.
  assert.ok(panel.indexOf('id="btnEarNew"') < panel.indexOf('class="guess-grid"'),
    "Start must precede the guess grid");
  assert.ok(panel.indexOf('class="guess-grid"') < panel.indexOf('id="earSetup"'),
    "the guess grid must precede the folded Setup");
  assert.ok(panel.indexOf('id="earSetup"') < panel.indexOf('id="earScore"'),
    "the score is the last thing on the page");
  assert.doesNotMatch(panel, /ear-start-steps/, "the quick-start strip duplicated the guide steps");
  assert.doesNotMatch(panel, /ear-voice-note/, "the voice note restated the audio status line");
  assert.doesNotMatch(panel, /class="ear-hint"/, "standing ear-hint paragraphs merge into the feedback idle text");

  // ONE home control with two states instead of a per-drill row each.
  assert.match(panel, /id="earHomeSel"/);
  assert.doesNotMatch(panel, /earTonicSel|earMapHomeSel/, "the two home rows must be one control");
  assert.match(app, /function renderEarHome/);

  // The score summary answers the active drill; both totals stay one tap away.
  assert.match(panel, /<details id="earScore"/);
  assert.match(panel, /id="earScoreLine"/);
  assert.match(app, /Colour streak/);
  assert.match(app, /Map streak <b>/);

  // Opening the map tab must arm the drill silently.
  const setDrill = (app.match(/function setEarDrill\(drill\)[\s\S]*?\n {2}\}/) || [""])[0];
  assert.match(setDrill, /prepareEarMap\(false\)/, "switching tabs must prepare the map without playing it");
  assert.doesNotMatch(setDrill, /newEarMap\(\)|playEarMapPrompt\(\)/,
    "switching tabs must never start audio the player did not request");

  // Start buttons keep their ▶ glyph when they relabel.
  assert.match(app, /"▶ Next question"/);
  assert.match(app, /play \? "▶ Next map" : "▶ Start map"/);

  // Blind training reads the value the home select actually writes.
  assert.doesNotMatch(app, /home === "blind"/, 'the map home preset is "random", never "blind"');
  assert.match(app, /home === "random" \? "Home hidden/);

  // One vocabulary: the button says Check + reveal, so the copy must too.
  assert.doesNotMatch(app, /Check answer/);
  assert.doesNotMatch(app, /Choose the map you hear first/);
});

test("Song Map leads with the strip, switches modes from one control, and claims no unheard motion", () => {
  const html = read("index.html");
  const app = read("js/app.js");
  // LEAD: the strip IS the song map, so it paints before the Now/Next guide.
  const band = (html.match(/<section id="journeyBand"[\s\S]*?<\/section>\s*<!--/) || [""])[0];
  assert.ok(band.indexOf('id="progStrip"') > -1 && band.indexOf('id="progStrip"') < band.indexOf('id="changeGuide"'),
    "the song map strip leads the journey band, above the fretboard");
  // ONE mode switcher: the scale strip's five-mode comparator is gone and its
  // signature tones ride on the seg that actually writes state.modeId.
  assert.doesNotMatch(app, /data-jump=/, "a second mode switcher must not return to the scale strip");
  assert.match(app, /function modeSignatureTones/, "the surviving mode control carries the signature tones");
  assert.match(app, /#panelProg \[data-modeid\]/, "the mode seg is rendered from the mode data it compares");
  // One purpose sentence: the standing workbench paragraph is gone and the
  // dromos note is contextual to the selection.
  assert.doesNotMatch(html, /class="workbench-note"/, "standing explainer paragraphs are banned on this page");
  assert.match(html, /id="progModeNote"/, "the selected dromos gets one contextual line");
  // Changing the key respells every chord name on the page, cards included.
  assert.match(app, /if \(state\.view === "prog"\) \{ syncProgControls\(\); renderProg\(\); \}/,
    "a key change must rebuild the map cards, not only the strip");
  // FIRST PAINT: "moved"/"held" is a claim about a change the player heard.
  assert.match(app, /progMotionKey === progMapKey\(\)/,
    "moved/held colouring is gated on real movement inside this map");
  assert.match(app, /function markProgMoved/, "movement is recorded where the step actually changes");
  // Small tiers stop chroming a handful of cards with headings.
  assert.match(app, /const flat = count <= 2;/, "tier and job headings collapse for one- or two-map tiers");
});

test("Greek Pulse opens on the pulse it is named after (blueprint 2.11)", () => {
  const html = read("index.html");
  const app = read("js/app.js");
  const css = read("css/styles.css");
  assert.match(html, /data-style-section="greek" class="active"/,
    "the destination called Greek Pulse must open on the Greek pulse maps");
  assert.match(app, /styles: \{ section: "greek"/, "the default section must match the shipped markup");
  assert.ok(html.indexOf('id="styleExplorer"') < html.indexOf('id="foundationGuide"'),
    "the default section must ship visible instead of relying on a render to unhide it");
  assert.doesNotMatch(html, /id="styleExplorer" class="style-explorer hidden"/,
    "the shipped markup must not hide the default section");

  const explorer = (app.match(/\$\("styleExplorer"\)\.innerHTML = `[\s\S]*?`;/) || [""])[0];
  assert.ok(explorer, "the Greek section must still render from one template");
  assert.ok(explorer.indexOf("pulse-strip") < explorer.indexOf("style-jobs"),
    "the pulse strip leads the card instead of sitting mid-card under prose");
  assert.ok(explorer.indexOf("pulse-strip") < explorer.indexOf('id="btnOpenSongMap"'),
    "the primary action sits directly under the answer it acts on");
  assert.doesNotMatch(explorer, /<span>Map next<\/span>/,
    "'then open Song Map' is stated once, as the button");
  assert.doesNotMatch(app, /class="style-intro"/, "standing intro paragraphs are the page guide's job");
  assert.doesNotMatch(css, /\.style-intro/, "the deleted intro must not keep dead CSS");
  assert.match(app, /class="foundation-card"[\s\S]*?style-source/,
    "the provenance note folds into the last foundation card");

  assert.match(app, /hint: "Choose a pulse map/, "the keyboard hint must come from the view table");
  assert.match(app, /space: false, arrows: false/,
    "a page with no transport must not swallow Space or the arrow keys");
  assert.match(app, /keys\.space === false && e\.code === "Space"/);
  assert.match(css, /\.style-actions \.primary-mini \{ min-height: var\(--h-primary\)/,
    "the one primary action must be a primary-height control");
});

test("the video lab leads with the library and survives a player that never loads", () => {
  const video = read("js/video.js");
  const css = read("css/styles.css");
  const library = video.indexOf('class="video-library"');
  const layout = video.indexOf('class="video-layout"');
  assert.ok(library > -1 && layout > library,
    "choosing a lesson is step 1, so the library must render above the player");
  // The offline-capable app's worst failure: with no error and no timeout path
  // the "Open on YouTube" fallback could never render.
  assert.match(video, /script\.onerror/, "a blocked API script must reach the fallback");
  assert.match(video, /API_TIMEOUT/, "a silent API must time out into the fallback");
  assert.match(video, /function showFallback/, "an unreachable lesson needs a link, not an empty box");
  assert.match(css, /\.video-offline/, "the fallback link needs a visible treatment");
  // Nothing that needs the embedded player may look live before it is ready.
  assert.match(video, /play\.disabled = !ready/, "Play must be disabled until the player is ready");
  assert.match(video, /slider\.disabled = !ready/, "the A/B sliders must wait for a real duration");
  assert.doesNotMatch(video, /max="300"/, "the A/B range must be a variable ceiling, not a hardcoded 5:00");
  assert.doesNotMatch(video, /video-study-tip/, "the study tip duplicated the page guide step for step");
  assert.match(read("js/app.js"), /Set A and Set B mark the loop/,
    "the Video view needs its own keyboard hint instead of the false Space/arrows line");
});

test("every neck is the flat ink neck and the harmony roadmap keeps its styles", () => {
  const fb = readFileSync(path.join(root, "js/fretboard.js"), "utf8");
  const pv = readFileSync(path.join(root, "js/picking-view.js"), "utf8");
  const css = readFileSync(path.join(root, "css/styles.css"), "utf8");
  assert.doesNotMatch(pv, /HDR\.grain\(\)|pvGlow|pvDotShadow/, "the Picking neck carries no grain, glow or gloss");
  assert.match(fb, /width: 1\.2, height: LAST \* STRING_GAP \+ 14, class: "fb-fret"/, "frets are hairlines");
  assert.match(css, /svg\.fb-lit \.fb-face, \.pv \.fb-face \{ fill: var\(--surface-well\)/, "the board is the neck well");
  assert.match(css, /\n\.roadmap-chord \{ display: grid;/, "the roadmap chips have a base style (lost once in PR 3)");
  assert.doesNotMatch(css, /JetBrains Mono/, "one UI face: no monospace costume");
});

test("stage first: Harmony's look-ahead and Solo's toolbar sit under the neck", () => {
  const html = readFileSync(path.join(root, "index.html"), "utf8");
  const css = readFileSync(path.join(root, "css/styles.css"), "utf8");
  assert.ok(html.indexOf('id="cycleRoadmap"') > html.indexOf('id="fretboard"'), "the chord roadmap renders below the neck");
  // The later polish pass moved Solo's option row back above the neck, compact; the superseded
  // order: 2 rule was deleted rather than left overridden.
  assert.match(css, /body\[data-view="solo"\] #stage \.solo-layer-row \{ order: 0;/, "Solo's option row sits directly above the neck");
  assert.doesNotMatch(css, /\.solo-layer-row \{ order: 2;/, "no superseded order rule is left behind");
  assert.match(css, /\.solo-progression-roadmap, body\[data-view="solo"\] #stage \.solo-layer-row \{ flex: none; \}/, "the column layout never stretches the Solo blocks");
});

test("mic scoring hears the loop on the playback clock and never plays the mic", () => {
  const audio = readFileSync(path.join(root, "js/audio.js"), "utf8");
  const app = readFileSync(path.join(root, "js/app.js"), "utf8");
  const listener = readFileSync(path.join(root, "js/onset-listener.js"), "utf8");
  assert.match(audio, /if \(o\.onSchedule\) o\.onSchedule\(i, when, silent, iteration\);/, "every scheduled note reports its audio-clock time");
  assert.match(audio, /if \(!silent && !o\.muteNotes\)/, "guide notes can be muted while the mic listens on speakers");
  assert.match(listener, /source\.connect\(node\); \/\/ never to the destination/, "the microphone never reaches the speakers");
  assert.match(app, /OL\.scoreLoop\(heard, expected,/, "a loop is scored from what the mic heard");
  assert.match(app, /clickFilter: onSpeakers \? \(\) => false : clickFilter/, "on speakers only the count-in clicks, so the mic hears the player");
});

test("the take recorder records the run and never plays the microphone", () => {
  const app = readFileSync(path.join(root, "js/app.js"), "utf8");
  const recorder = readFileSync(path.join(root, "js/take-recorder.js"), "utf8");
  const audio = readFileSync(path.join(root, "js/audio.js"), "utf8");
  assert.match(recorder, /source\.connect\(destination\); \/\/ to the take only, never to the speakers/, "the microphone feeds the take, not the output");
  assert.doesNotMatch(recorder, /\.connect\([a-z.]*destination\b(?!\))[^;]*ctx\.destination/i, "nothing in the recorder reaches the speakers");
  assert.match(audio, /outputNode: \(\) => \{ ensure\(\); return output; \}/, "the engine exposes its output for the take mix");
  assert.match(app, /setPlayingUI\(true, "■ Stop picking"\);\n    startTake\(\);/, "a take starts with the run");
  assert.match(app, /pickingRunToken\+\+;\n    finishTake\(\);/, "a take ends when playback stops");
  assert.match(app, /result\.seconds < 2\) return;/, "a false start is not a take");
  assert.match(app, /takeShelf\.keep\(keep\.dataset\.takeKeep\)/, "a take can be kept");
});

test("Billy Strings drills: changes, chords and touch", () => {
  const app = readFileSync(path.join(root, "js/app.js"), "utf8");
  const lab = readFileSync(path.join(root, "js/picking-lab.js"), "utf8");
  const modes = readFileSync(path.join(root, "js/modes.js"), "utf8");
  ["wrap-the-change", "same-lick-next-chord", "arrive-early", "ninth-arpeggios", "light-touch"].forEach((id) =>
    assert.match(lab, new RegExp(`id: "${id}"`), `${id} ships`));
  assert.match(app, /wrapChange: \(context\) => pickingEtudeNodes\(context, \{ tones: "sevenths", lean: true \}\)/, "seventh cells lean into the next chord");
  assert.match(app, /arriveEarly: \(context\) => pickingEtudeNodes\(context, \{ tones: "written", early: true \}\)/, "the last two notes belong to the next chord");
  assert.match(app, /\["shell", "Shells: root, 3rd, 7th \(Billy Strings\)"\]/, "chord picking offers shells");
  assert.match(app, /const PICKING_AREAS = \{ free: null, low: \[1, 5\], mid: \[5, 9\], high: \[9, 13\] \}/, "chord picking can stay in one area");
  assert.match(app, /if \(ap\.two\) \{/, "Autopilot has a two-tempo mode");
  assert.match(modes, /m6: \{ offsets: \[0, 3, 7, 9\]/, "the laiko m6 tonic exists");
});

test("Triads to changes: the path from the triads of the dromos to a line with no chords under it", () => {
  const app = readFileSync(path.join(root, "js/app.js"), "utf8");
  const lab = readFileSync(path.join(root, "js/picking-lab.js"), "utf8");
  const knowledge = readFileSync(path.join(root, "js/bouzouki-knowledge.js"), "utf8");
  [["triads-in-position", "positionTriads"], ["chord-places", "chordPlaces"], ["one-course-changes", "oneCourseChanges"], ["frame-moves", "frameMoves"], ["leap-the-change", "leapChange"], ["say-the-changes", "sayChanges"]].forEach(([id, builder]) => {
    assert.match(lab, new RegExp(`id: "${id}"[^\\n]*\\n[^\\n]*builder: "${builder}"`), `${id} ships with its builder`);
    assert.match(app, new RegExp(`\\n    ${builder}: \\(context\\) => `), `${builder} is wired`);
  });
  assert.match(knowledge, /id: "changes", step: 7, label: "Triads to changes"/, "the path is its own group");
  assert.match(knowledge, /id: "mayer-dead-practice", rank: 2, authority: "YouTube · professional player's own live practice stream \(fan upload, guitar import\)"/, "the stream is labelled as what it is");
  assert.match(app, /if \(backing && node && node\.backChord && \(backing === "with" \|\| \(iteration \|\| 0\) % 2 === 0\)\) AU\.playChord\(/, "the chords sound under the line only on the loops the option names");
  assert.match(app, /const backing = onSpeakers \? null : pickingBackingMode\(\);/, "no backing chords while the microphone scores on speakers");
  assert.match(app, /return \(Math\.max\(1, state\.picking\.loopCount \|\| 1\) - 1\) % 2 === 0 \? " · chords" : " · line alone";/, "the Stop button says whether this loop has the chords");
  assert.match(lab, /\{ id: "middle", label: "Next three down", minCourses: 4 \}/, "a string set the tuning lacks is not offered");
});

test("the screen stays on while a drill plays, and the app has its own icons", () => {
  const app = readFileSync(path.join(root, "js/app.js"), "utf8");
  const html = readFileSync(path.join(root, "index.html"), "utf8");
  const manifest = JSON.parse(readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
  assert.match(app, /function setPlayingUI\(p, label\) \{\n    bankPracticeTime\(p\);\n    keepAwake\(p\);/, "starting and stopping playback takes and releases the screen lock");
  assert.match(app, /navigator\.wakeLock\.request\("screen"\)/, "the browser lock is the screen lock");
  assert.match(app, /if \(wakeWanted && document\.visibilityState === "visible"\) keepAwake\(true\);/, "the lock comes back when the tab does");
  assert.match(app, /if \(tellNative\(\{ type: "keepAwake", on: wakeWanted \}\)\) return;/, "inside the iPad app the native shell holds the screen");
  assert.match(html, /<link rel="apple-touch-icon" href="assets\/icons\/apple-touch-icon\.png" \/>/, "the home screen gets a real icon");
  assert.equal(manifest.background_color, "#111417", "the launch screen is the Graphite ground");
  assert.equal(manifest.theme_color, "#111417", "the system bars match the Graphite ground");
  manifest.icons.forEach((icon) => assert.ok(existsSync(path.join(root, icon.src)), `${icon.src} exists`));
  assert.ok(manifest.icons.some((icon) => icon.purpose === "maskable"), "one icon is maskable");
});

test("the iPad shell and the web app agree on the bridge", () => {
  const app = readFileSync(path.join(root, "js/app.js"), "utf8");
  const shell = readFileSync(path.join(root, "ios/Dromos/WebShell.swift"), "utf8");
  const spec = readFileSync(path.join(root, "ios/project.yml"), "utf8");
  assert.match(app, /window\.webkit\.messageHandlers\.dromos/, "the page posts to the handler named dromos");
  assert.match(shell, /userContentController\.add\(MessageRelay\(self\), name: "dromos"\)/, "the shell registers the handler named dromos");
  assert.match(shell, /case "keepAwake":\n\s+UIApplication\.shared\.isIdleTimerDisabled = /, "keepAwake holds the screen on");
  const host = /static let home = URL\(string: "https:\/\/([^/"]+)\/"\)!/.exec(shell);
  assert.ok(host, "the shell names its home");
  assert.ok(spec.includes(`- ${host[1]}`), "the home host is an app-bound domain, so the service worker runs in the shell");
  assert.match(spec, /NSMicrophoneUsageDescription: \S/, "the microphone prompt says why");
  assert.ok(existsSync(path.join(root, "ios/Dromos/Assets.xcassets/AppIcon.appiconset/icon-1024.png")), "the app icon is in the catalog");
});

test("a foot pedal drives Picking only when the setting is on", () => {
  const app = readFileSync(path.join(root, "js/app.js"), "utf8");
  const html = readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /<input type="checkbox" id="tglPedal" \/> Use a page-turner pedal on Picking/, "the setting is in the drawer");
  assert.match(app, /const PEDAL_KEYS = \{ PageDown: "right", ArrowDown: "right", PageUp: "left", ArrowUp: "left" \};/, "page keys and the up and down arrows are the two pedals");
  assert.match(app, /if \(!state\.pedal \|\| state\.view !== "picking" \|\| event\.metaKey/, "off, or off Picking, the keys keep their normal job");
  assert.match(app, /if \(pedalKeyDown\(e\)\) return;\n\s+if \(e\.target\.tagName === "INPUT"/, "the pedal is read before the other keys");
  assert.match(app, /if \(press\.used \|\| !state\.picking\.playing\) return;\n\s+press\.side === "right" \? logPickingPass\(\) : missPickingPass\(\);/, "a tap scores on release; a hold that stopped the drill scores nothing");
});

test("launch is steady, touches answer at once, and the coach does not hammer a dead server", () => {
  const html = read("index.html"), app = read("js/app.js"), css = read("css/styles.css"), coach = read("js/coach.js");
  // The working column is hidden until the first screen is drawn, with a fallback if the app script fails.
  assert.match(html, /<html lang="en" class="booting">/, "the page starts in its booting state");
  assert.match(app, /setView\(player\.preferences\.view\);[\s\S]{0,200}classList\.remove\("booting"\)/, "the app shows the page after its first screen");
  assert.match(html, /addEventListener\("load", function \(\) \{ document\.documentElement\.classList\.remove\("booting"\); \}\)/, "a failed app script still shows the page");
  assert.match(css, /html\.booting \.app-main \{ visibility: hidden; \}/);
  ["inter-var-latin", "inter-var-greek"].forEach((font) =>
    assert.match(html, new RegExp(`<link rel="preload" href="assets/fonts/${font}\\.woff2" as="font" type="font/woff2" crossorigin />`), `${font} loads with the page`));
  // Touch: no double-tap zoom, a pressed state on every button, and iOS is told to paint it.
  assert.match(css, /html \{ touch-action: manipulation;/);
  assert.match(css, /button:active:not\(:disabled\), \.chip:active, summary:active \{ translate: 0 1px;/);
  assert.match(app, /addEventListener\("touchstart", \(\) => \{\}, \{ passive: true \}\)/);
  // The sticky bars are solid: no blur to redraw on every scroll frame.
  assert.match(css, /\.topbar, \.transport-bar, \.app-nav \{ -webkit-backdrop-filter: none; backdrop-filter: none; \}/);
  // Hairlines are one device pixel on sharp screens.
  assert.doesNotMatch(css, /1px (solid|dashed) var\(--border(-strong|-subtle)?\)/, "hairline borders use the --bw width");
  // One CSS pixel on every screen: the v115 rule that thinned and darkened hairlines on 2x screens is gone.
  assert.match(css, /--bw: 1px;/);
  assert.doesNotMatch(css, /min-resolution: 2dppx/, "no device-pixel hairline override");
  // Self-tests run one suite per idle slice and never while something plays.
  assert.match(app, /if \(state\.picking\.playing \|\| AU\.isPlaying\(\)\) \{ window\.setTimeout\(step, 2000\); return; \}/);
  // The coach asks a server that said no at most once per visit, and waits after any other failure.
  assert.match(coach, /if \(state\.status === "setup" \|\| Date\.now\(\) < state\.retryAt\) return;/);
  assert.doesNotMatch(coach, /Vercel secrets|Neon connection/, "no hosting words in player copy");
});

test("Graphite, Marble and Stage each define every semantic token", () => {
  const blocks = themeBlocks(read("css/styles.css"));
  const keys = (block) => Object.keys(block).filter((k) => k !== "color-scheme").sort();
  for (const [name, block] of Object.entries(blocks)) {
    SEMANTIC_TOKENS.forEach((token) => assert.ok(block[token], `${name} sets ${token}`));
    assert.ok(block["color-scheme"], `${name} sets color-scheme`);
    assert.deepEqual(keys(block), keys(blocks.graphite), `${name} sets exactly the names Graphite sets`);
  }
  assert.equal(blocks.graphite["color-scheme"], "dark");
  assert.equal(blocks.marble["color-scheme"], "light");
  assert.equal(blocks.stage["color-scheme"], "dark");
  assert.equal(blocks.stage["--surface-bg"], "#000000", "Stage is pure black");
  assert.equal(blocks.stage["--text"], "#FFFFFF", "Stage text is white");
  assert.equal(blocks.stage["--marker-scale"], "1.25", "Stage draws larger markers");
  assert.equal(blocks.graphite["--marker-scale"], "1");
  ["--role-third", "--role-fifth", "--role-seventh", "--role-flavour"].forEach((role) =>
    assert.equal(blocks.stage[role].toUpperCase(), { "--role-third": "#E56806", "--role-fifth": "#008FD2", "--role-seventh": "#FFB2FC", "--role-flavour": "#91ED5D" }[role], `Stage keeps the Graphite ${role}`));
  assert.equal(blocks.marble["--surface-bg"], "#F5F7F9");
  assert.equal(blocks.marble["--accent"], "#0364B4");
});

test("no colour literal lives outside the token blocks", () => {
  const css = read("css/styles.css");
  const outside = cssOutsideTokens(css);
  const values = Array.from(outside.matchAll(/:\s*([^;{}]*)/g), (m) => m[1]);
  const literals = values.filter((value) => /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|display-p3/.test(value));
  assert.deepEqual(literals, [], "colours outside the theme blocks must be tokens or color-mix of tokens");
  // The retired world's names are gone from the stylesheet and the scripts.
  const legacy = /var\(--(bg|bg2|panel|panel2|raised|line|line-strong|muted|faint|terracotta[\w-]*|aegean[\w-]*|turquoise[\w-]*|laurel|pearl|violet|amber[\w-]*|pomegranate|flavour|signal-[\w-]+|c-[\w-]+|fn-[\w-]+|tetra-[\w-]+)\)/;
  assert.doesNotMatch(css, legacy, "legacy colour tokens are replaced by semantic tokens");
  ["js/neck-hdr.js", "js/picking-view.js", "js/fretboard.js"].forEach((file) =>
    assert.doesNotMatch(read(file), legacy, `${file} reads no legacy colour token`));
  assert.doesNotMatch(css, /parchment|cinnabar/i, "no trace of the manuscript world");
  // The neck script draws with tokens and no longer paints a grain canvas the CSS hid.
  const hdr = read("js/neck-hdr.js");
  assert.doesNotMatch(hdr, /#[0-9a-fA-F]{3,8}\b|rgba?\(/, "neck-hdr.js has no colour literal");
  assert.doesNotMatch(hdr, /createElement\("canvas"\)|toDataURL/, "no grain canvas");
  assert.match(hdr, /style="stop-color: \$\{value\}"/, "gradient stops read tokens through the style attribute");
});

test("note roles: one colour per chord function, halves are neutral, playing is the accent", () => {
  const css = read("css/styles.css");
  assert.match(css, /\.fb-dot\[data-group="third"\] \.dot-bg \{ fill: var\(--role-third\); \}/);
  assert.match(css, /\.fb-dot\[data-group="fifth"\] \.dot-bg \{ fill: var\(--role-fifth\); \}/);
  assert.match(css, /\.fb-dot\[data-group="root"\] \.dot-bg, \.fb-dot\[data-group="tonic"\] \.dot-bg, \.pv-dot\.tonic \.pv-body,[^{]*\{\s*fill: var\(--role-root\); stroke: var\(--surface-well\)[^}]*drop-shadow/,
    "root is the lightest neutral with a double ring");
  assert.match(css, /\.fb-dot \.dot-label \{ fill: var\(--on-role\); font-weight: 700; \}/, "labels on filled markers are dark and bold");
  // The two halves of the dromos are filled vs outlined grey, never the third and fifth hues.
  assert.match(css, /\.pv-dot\.half-lower \.pv-body \{ fill: var\(--text-3\); \}/);
  assert.match(css, /\.pv-dot\.half-upper \.pv-body \{ fill: var\(--surface-well\); stroke: var\(--text-3\)/);
  const halves = Array.from(css.matchAll(/[^{}]*half-(lower|upper)[^{}]*\{[^}]*\}/g), (m) => m[0]);
  halves.forEach((rule) => assert.doesNotMatch(rule, /--role-(third|fifth|seventh|flavour)/, `a scale half never takes a role colour: ${rule.trim()}`));
  assert.match(css, /\.pv-dot\.now \.pv-body \{ stroke: var\(--accent\); stroke-width: 3; \}/, "the playing note is an accent ring");
});

test("Inter is self-hosted in four subsets and the theme boots before the stylesheet", () => {
  const fonts = read("css/fonts.css");
  ["latin", "latin-ext", "greek", "greek-ext"].forEach((subset) => {
    const file = `assets/fonts/inter-var-${subset}.woff2`;
    assert.match(fonts, new RegExp(`font-family: 'Inter';[^}]*src: url\\(\\.\\./${file.replace(/[.]/g, "\\.")}\\) format\\('woff2'\\);\\s*unicode-range:`), `${subset} has a unicode-range rule`);
    assert.ok(existsSync(path.join(root, file)), `${file} ships`);
    assert.equal(readFileSync(path.join(root, file)).subarray(0, 4).toString("latin1"), "wOF2", `${file} is a real woff2`);
  });
  assert.ok(existsSync(path.join(root, "assets/fonts/Inter-OFL.txt")), "the OFL licence ships with the font");
  assert.doesNotMatch(fonts, /Commissioner|italic/, "one upright family");
  assert.equal((fonts.match(/font-family: 'GFS Didot'/g) || []).length, 1, "one Didot face, for the wordmark");
  const css = read("css/styles.css");
  assert.doesNotMatch(css, /font-style: italic/, "nothing is set in italic");
  assert.match(css, /font-variant-numeric: tabular-nums/, "numbers use tabular figures");

  const html = read("index.html");
  const boot = html.indexOf('localStorage.getItem("dromos-theme")');
  assert.ok(boot > -1 && boot < html.indexOf('<link rel="stylesheet"'), "the theme boot script runs before any stylesheet");
  assert.match(html, /var theme = "graphite";[\s\S]*?THEMES\.hasOwnProperty\(saved\)/, "an unknown stored value falls back to Graphite");
  assert.match(html, /<meta name="theme-color" content="#111417" \/>/);
});

test("the settings drawer offers three live, persistent themes", () => {
  const html = read("index.html");
  const drawer = html.slice(html.indexOf('id="settingsDrawer"'), html.indexOf("</details>", html.indexOf('id="settingsDrawer"')));
  assert.ok(drawer.indexOf('id="themeChoices"') > -1 && drawer.indexOf('id="themeChoices"') < drawer.indexOf("<h3>Harmony</h3>"),
    "Theme is the first group in the settings drawer");
  assert.match(html, /var LABELS = \{ graphite: "Graphite", marble: "Marble", stage: "Stage" \};/, "the three choices");
  assert.match(html, /radio\.type = "radio"; radio\.name = "dromosTheme"/, "radio-style choices");
  assert.match(html, /window\.DromosTheme = \{ get: get, set: set, list: /, "the theme API");
  assert.match(html, /localStorage\.setItem\(KEY, name\)/, "the choice persists on the device");
  assert.match(html, /new CustomEvent\("dromos-theme"/, "JS-drawn graphics hear the switch");
  assert.match(html, /meta\.setAttribute\("content", THEMES\[name\]\)/, "the browser chrome follows the theme");
});

test("one type scale, three weights, three radii, no shouting labels", () => {
  const css = read("css/styles.css");
  // Five size tokens, nothing else. A size is a token, inherit, or 0 (a text node hidden by size).
  assert.match(css, /--fs-label: 12px; --fs-sec: 14px; --fs-body: 16px; --fs-title: 20px;\n  --fs-display: clamp\(22px, 2\.2vw, 28px\);/, "the five size tokens");
  assert.match(css, /--lh-title: 1\.2; --lh-text: 1\.45;/, "two line heights");
  const sizes = new Set(Array.from(css.matchAll(/font-size:\s*([^;}]+)/g), (m) => m[1].trim()));
  sizes.forEach((v) => assert.match(v, /^(var\(--fs-(label|sec|body|title|display)\)|inherit|0)$/, `font-size ${v} is not on the scale`));
  Array.from(css.matchAll(/\bfont:\s*([^;}]+)/g), (m) => m[1].trim()).forEach((v) =>
    assert.match(v, /^(inherit|var\(--fs-(label|sec|body|title|display)\)\/var\(--lh-(text|title)\) var\(--font-[a-z]+\))$/, `font shorthand ${v} is off the scale`));
  const weights = new Set(Array.from(css.matchAll(/font-weight:\s*([^;}]+)/g), (m) => m[1].trim()));
  weights.forEach((w) => assert.match(w, /^(400|600|700|inherit)$/, `font-weight ${w} is not one of 400, 600, 700`));
  // Labels are sentence case: no uppercase, no tracking.
  assert.doesNotMatch(css, /text-transform:\s*uppercase/, "labels are sentence case");
  assert.doesNotMatch(css, /letter-spacing/, "no tracked labels");
  // Three radii.
  assert.match(css, /--r-control: 6px;\n  --r-panel: 10px;\n  --r-pill: 999px;/, "three radius tokens");
  Array.from(css.matchAll(/border-radius:\s*([^;}]+)/g), (m) => m[1].trim()).forEach((v) =>
    v.split(/\s+/).forEach((part) => assert.match(part, /^(var\(--r-(control|panel|pill)\)|50%|0|inherit)$/, `radius ${v} is off the three tokens`)));
  // Motion is colour only, on the 120ms token.
  assert.match(css, /--dur-1: 120ms;/);
  Array.from(css.matchAll(/transition:\s*([^;}]+)/g), (m) => m[1].trim()).forEach((v) =>
    assert.match(v, /^(none|((color|background-color|border-color|opacity) var\(--dur-1\) var\(--ease\)(, )?)+)$/, `transition ${v} animates more than colour`));
});

test("!important only where a utility or a user setting must win", () => {
  const css = read("css/styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
  // Allow-list: the hidden utilities, the reduced-motion reset, the muted neck dot (beats an
  // animation's opacity), and the disabled state (beats any component fill).
  const allowed = [/^\.hidden \{/, /^\.visually-hidden \{/, /^\*, \*::before, \*::after \{/, /^\.fb-dot\.neck-muted \{/, /^:is\(button, select, textarea, input[^{]*\):disabled/];
  css.split("\n").filter((line) => line.includes("!important")).forEach((line) => {
    const rule = line.trim();
    const owner = rule.includes("{") ? rule : css.slice(0, css.indexOf(line)).split("}").pop().trim();
    assert.ok(allowed.some((re) => re.test(owner)), `unlisted !important: ${rule}`);
  });
});

test("the shell is one quiet row: value-only chips, a folding Sound sheet, keys in the drawer", () => {
  const html = read("index.html");
  const css = read("css/styles.css");
  assert.match(css, /\.topbar \{\n  position: sticky; top: 0; z-index: 50;\n  display: flex; align-items: center; gap: var\(--sp-3\); flex-wrap: nowrap;\n  height: 52px;/, "the top bar is one 52px row");
  ["Key", "Dromos", "Rhythm"].forEach((label) =>
    assert.match(html, new RegExp(`title="${label}"><span class="visually-hidden">${label} </span><b id=`), `the ${label} chip shows its value only`));
  assert.doesNotMatch(html, /class="chip"[^>]*><small>/, "no visible chip labels");
  assert.match(html, /<details class="sound-more" id="soundMore" open>\s*<summary>Sound<\/summary>/, "secondary sound options fold behind Sound");
  assert.match(html, /window\.matchMedia\("\(max-width: 1100px\)"\)/, "the fold follows the 1100px breakpoint");
  assert.match(css, /@media \(max-width: 1100px\) \{\s*\.sound-more \{ position: relative; \}/, "the Sound sheet styles use the same 1100px breakpoint as the script");
  const drawer = html.slice(html.indexOf('id="coachDrawer"'), html.indexOf("</aside>", html.indexOf('id="coachDrawer"')));
  assert.match(drawer, /id="keyboardHint"/, "the keyboard line lives in the coach drawer, out of the page flow");
  assert.equal((html.match(/id="keyboardHint"/g) || []).length, 1);
  assert.match(css, /\.tbtn\.primary \{[^}]*background: var\(--accent\);/, "Play is accent filled");
  assert.doesNotMatch(css, /button:disabled \{ opacity/, "disabled is a colour state, not opacity");
  assert.doesNotMatch(css, /translateY\(-1px\)/, "no hover lift");
});

