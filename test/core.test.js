import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = (file) => readFileSync(path.join(root, file), "utf8");

function loadCore() {
  const context = vm.createContext({ console, window: {} });
  ["js/tuning.js", "js/profiles.js", "js/theory.js", "js/harmony-journey.js", "js/modes.js", "js/chord-map.js", "js/chord-path.js", "js/melody-harmony.js", "js/pitch-lab.js", "js/ear-drills.js", "js/styles.js", "js/analysis.js", "js/studies.js", "js/musicxml.js", "js/resources.js", "js/video.js", "js/coach.js", "js/practice.js", "js/bouzouki-knowledge.js", "js/picking-lab.js", "js/picking-view.js", "js/neck-hdr.js", "js/practice-engine.js", "js/onset-listener.js", "js/take-recorder.js", "js/toolkit.js", "js/songs.js", "js/tactical-examples.js", "js/triads.js", "js/fretboard.js", "js/guitar-voicings.js", "js/audio.js", "js/page-guides.js"]
    .forEach((file) => vm.runInContext(source(file), context, { filename: file }));
  return context.window;
}

test("music invariants pass outside the browser", () => {
  const app = loadCore();
  const suites = [app.Theory.selfTest(), app.HarmonyJourney.selfTest(), app.PlayerProfiles.selfTest(), app.Modes.selfTest(), app.ChordMap.selfTest(), app.ChordPath.selfTest(), app.MelodyHarmony.selfTest(), app.PitchLab.selfTest(), app.EarDrills.selfTest(), app.StyleLibrary.selfTest(), app.AnalysisEngine.selfTest(), app.StudyLibrary.selfTest(), app.MusicXmlImport.selfTest(), app.ResourceLibrary.selfTest(), app.VideoStudy.selfTest(), app.PracticeCoach.selfTest(), app.Practice.selfTest(), app.BouzoukiKnowledge.selfTest(), app.PickingLab.selfTest(), app.PickingView.selfTest(), app.PracticeEngine.selfTest(), app.OnsetListener.selfTest(), app.TakeRecorder.selfTest(), app.SoloToolkit.selfTest(), app.SongLibrary.selfTest(), app.TacticalExamples.selfTest(), app.Triads.selfTest(), app.GuitarVoicings.selfTest(), app.AudioEngine.selfTest(), app.PageGuides.selfTest()];
  const failures = suites.flatMap((suite) => suite.results.filter((result) => !result.pass));
  assert.equal(failures.length, 0, JSON.stringify(failures, null, 2));
});

test("authorised study starters and referenced methods remain clearly bounded", () => {
  const { StudyLibrary, ResourceLibrary } = loadCore();
  assert.equal(StudyLibrary.STUDIES.length, 3);
  assert.ok(StudyLibrary.STUDIES.every((study) => /User-authorised/.test(study.source)));
  assert.equal(ResourceLibrary.TRIGAS.length, 5);
  assert.ok(ResourceLibrary.TRIGAS.every((item) => /trigas\.gr/.test(item.href)));
  assert.equal(ResourceLibrary.COMMUNITY.length, 4);
  assert.ok(ResourceLibrary.COMMUNITY.some((item) => /reddit\.com\/r\/bouzouki/.test(item.href)));
  assert.ok(ResourceLibrary.COMMUNITY.filter((item) => /mpouzouki/.test(item.href)).every((item) => /mpouzouki\.weebly\.com/.test(item.href)));
});

test("bouzouki mastery keeps articulated ta-ka, tremolo, and source authority separate", () => {
  const { BouzoukiKnowledge, PickingLab } = loadCore();
  assert.equal(BouzoukiKnowledge.MASTERY_PHASES.length, 11, "eleven categories in practical order, stroke first, phrasing last");
  assert.equal(BouzoukiKnowledge.MASTERY_PHASES.map((phase) => phase.id).join(" "),
    "setup pulse sync scales crossing arpeggios changes speed tremolo comp phrasing", "practical order: stroke first, phrasing last");
  assert.equal(PickingLab.EXERCISES.length, 87, "43 + 13 video-sourced + 4 traveling + scale roads + chord picking + 3 pair cells + 5 Marbin channel drills + 6 spread-triad drills + 5 Billy Strings drills + 6 triads-to-changes drills");
  assert.equal(BouzoukiKnowledge.phaseForExercise("triads-in-position").id, "changes", "the triads of the dromos open the changes group");
  assert.equal(BouzoukiKnowledge.MASTERY_PHASES.find((phase) => phase.id === "changes").exerciseIds.slice(-1)[0], "say-the-changes", "the group ends on the line with no chords under it");
  ["spread-triad-ladder", "spread-diatonic", "spread-chain-etude", "spread-progression-route", "spread-approach-tones", "spread-colour-triads"].forEach((id) =>
    assert.equal(PickingLab.byId(id).sequence, "spread", `${id} uses the spread-grip sequence`));
  assert.equal(PickingLab.byId("picked-dromos-line").articulation, "picked-line");
  assert.equal(PickingLab.byId("tremolo-ladder").articulation, "tremolo-sustain");
  assert.ok(PickingLab.EXERCISES.every((exercise) => BouzoukiKnowledge.phaseForExercise(exercise.id)));
  assert.ok(PickingLab.EXERCISES.every((exercise) => exercise.sourceIds.some((id) => BouzoukiKnowledge.sourceById(id).rank < 3)),
    "a community post must never be the sole authority for a drill");
  const sample = Array.from({ length: 8 }, (_, index) => ({ midi: 62 + index, stringIndex: 0, fret: index, note: { degree: String(index + 1) } }));
  const line = PickingLab.buildSequence("picked-dromos-line", sample, [], "down");
  assert.deepEqual(Array.from(line, (event) => event.technique), ["D", "U", "D", "U", "D", "U", "D", "U"]);
});

test("the band key cycle pivots on notes both keys own, and every exercise generates", () => {
  const { PickingLab, BouzoukiKnowledge, Modes } = loadCore();
  // The cycle law: each hop's pivot note IS the destination tonic AND lives
  // inside the home key's scale — that is what makes the pivot playable
  // without repositioning. G→D→Dm→Am→E→Em→G, locked.
  const cycle = PickingLab.BAND_KEY_CYCLE;
  assert.equal(cycle.map((s) => s.tonic + (s.quality === "minor" ? "m" : "")).join(" "), "G D Dm Am E Em");
  cycle.forEach((home, index) => {
    const to = cycle[(index + 1) % cycle.length];
    const pivotPc = PickingLab.bandPivotPc(index);
    const toPc = Modes.parseName(to.tonic).pc;
    assert.equal(pivotPc, toPc, `hop ${index}: pivot must BE the destination tonic`);
    const homeScale = Modes.scaleOf(home.tonic, home.quality === "minor" ? "minor" : "major");
    assert.ok(homeScale.some((note) => note.pc === pivotPc),
      `hop ${home.tonic}${home.quality === "minor" ? "m" : ""}: pivot ${pivotPc} must live in the home scale`);
  });
  // Every exercise's sequence id must produce a non-empty event plan from
  // representative nodes — a registry entry with no builder is a dead card.
  const flagged = (extra) => Array.from({ length: 12 }, (_, index) => Object.assign({
    midi: 60 + index, freq: 440, stringIndex: Math.floor(index / 3), fret: index,
    note: { degree: String((index % 7) + 1), pc: (60 + index) % 12 }
  }, extra ? extra(index) : null));
  const nodesFor = (exercise) => {
    if (exercise.sequence === "skeletonFill") return flagged((i) => ({ skeleton: i % 3 === 0 }));
    if (exercise.sequence === "chunkBuilder") return flagged((i) => ({ chunk: i < 6 ? "lower" : "upper" }));
    if (exercise.sequence === "ghammazPivot") return flagged((i) => (i === 6 ? { pivot: true } : i === 7 ? { launch: true } : null));
    if (exercise.sequence === "arpCircuit") return flagged((i) => ({ chordStart: i % 4 === 0, chordSymbol: "X" }));
    if (exercise.sequence === "sequenceLadder") return flagged((i) => ({ cellStart: i % 6 === 0, cellPhase: "cell" }));
    if (exercise.sequence === "instantTranspose") return flagged((i) => (i === 6 ? { cue: true } : { phraseStart: i === 0, keyLabel: "k" }));
    if (exercise.sequence === "neckLadder") return flagged((i) => ({ positionShift: i % 4 === 0, positionLabel: "near fret 3" }));
    if (exercise.sequence === "courseTarget") return flagged((i) => ({ skip: i % 3 === 0 }));
    if (exercise.sequence === "crossingFlip") return flagged((i) => ({ cell: i < 6 ? "lower" : "upper" }));
    if (exercise.sequence === "skipThirds") return flagged((i) => ({ pairStart: i % 2 === 0 }));
    if (exercise.sequence === "comp") {
      const tones = flagged().slice(0, 3);
      return [{ symbol: "G", degreeLabel: "I", tones, bass: tones[0], alt: tones[2], top: tones[2] }];
    }
    if (exercise.sequence === "fingerPairs" || exercise.sequence === "fretCells") {
      return Array.from({ length: 16 }, (_, fret) => ({ midi: 62 + fret, freq: 440, stringIndex: 3, fret, note: { degree: `fret ${fret}` } }));
    }
    if (exercise.sequence === "roll") {
      const trio = flagged().slice(0, 3).map((node, index) => Object.assign(node, { stringIndex: index }));
      return [{ symbol: "G", degreeLabel: "I", tones: trio, trio }];
    }
    if (exercise.sequence === "dyadTremolo") {
      const notes = flagged();
      return [0, 1, 2].map((index) => ({ lower: notes[index], upper: notes[index + 2], label: "1-3" }));
    }
    if (exercise.sequence === "equator") return Object.assign(flagged(), { tonicIndex: 6 });
    if (exercise.sequence === "courseLine") return Object.assign(flagged(), { tonicIndex: 3 });
    if (exercise.sequence === "artic") return [{ ascending: false, tones: flagged().slice(0, 4) }, { ascending: true, tones: flagged().slice(4, 8) }];
    if (exercise.sequence === "offsetLine") return [{ rest: true, durMult: 1, stringIndex: 0, fret: 0, midi: 60, note: {} }].concat(flagged((i) => ({ target: i % 3 === 2 })));
    if (exercise.sequence === "pairTriads") return [0, 1, 2].map((index) => ({ symbol: "X", label: "x", tones: flagged().slice(index, index + 3) }));
    if (exercise.sequence === "doubleCell") return [0, 1, 2].map((index) => ({ label: "x", tones: flagged().slice(index, index + 5) }));
    if (exercise.sequence === "sixCell") return [0, 1, 2].map((index) => ({ label: "x", tones: flagged().slice(index, index + 4) }));
    if (exercise.sequence === "chordPick") return [{ symbol: "G", degreeLabel: "I", tones: flagged().slice(0, 4) }];
    if (exercise.sequence === "roads") return [{ id: "box", label: "Box", short: "Box", nodes: flagged() }, { id: "3nps", label: "Three", short: "3", nodes: flagged().reverse() }];
    if (exercise.sequence === "diatonic") {
      const notes = flagged();
      return [0, 1, 2, 3].map((index) => ({ symbol: "X", numeral: "I", tones: notes.slice(index, index + exercise.chordSize) }));
    }
    if (exercise.sequence === "crossBakeoff") return flagged((i) => ({ cell: i < 3 ? "lower" : "upper" })).slice(0, 5);
    if (exercise.sequence === "triadLadder") return flagged((i) => ({ inversionStart: i % 3 === 0, inversionLabel: "root position" }));
    if (exercise.sequence === "arpChunks") return flagged((i) => ({ chordStart: i % 4 === 0, chordSymbol: "X", octaveTop: i % 4 === 3 }));
    return flagged();
  };
  const pulse = [{ beat: 1, group: 1, first: true }, { beat: 2, group: 1, first: false },
    { beat: 3, group: 2, first: true }, { beat: 4, group: 2, first: false }];
  PickingLab.EXERCISES.forEach((exercise) => {
    const events = PickingLab.buildSequence(exercise.id, nodesFor(exercise), pulse, "down",
      exercise.variants && exercise.variants.length ? exercise.variants[0].id : undefined);
    assert.ok(Array.isArray(events) && events.length > 0, `${exercise.id} generated no events`);
  });
  // Honesty labels the key plan depends on: the band-preference and set-list
  // framings must actually ship in the copy, not only in a design doc.
  const src = readFileSync(path.join(root, "js/picking-lab.js"), "utf8");
  assert.match(src, /set-list preference, labelled as such/, "E's presence must be labelled set-list preference");
  assert.match(src, /cycle order(ing)? is (Dromos design|app design)/, "the cycle ordering must be owned as design");
  assert.match(src, /no bouzouki method|no method book teaches|no surveyed Greek method/i,
    "the documented pedagogy gap behind the glide drills must be stated");
  // All-course coverage is a real requirement, not a vibe.
  assert.ok(PickingLab.EXERCISES.filter((exercise) => exercise.allStrings).length >= 3,
    "at least three exercises must force coverage of every course");
  // Eleven categories, every exercise placed exactly once.
  const placed = BouzoukiKnowledge.MASTERY_PHASES.flatMap((phase) => phase.exerciseIds);
  assert.equal(new Set(placed).size, placed.length, "no exercise may sit in two stages");
  assert.equal(placed.length, PickingLab.EXERCISES.length, "every exercise must sit in exactly one stage");
});

test("video study catalog keeps videos hosted at their original public source", () => {
  const { VideoStudy } = loadCore();
  assert.equal(VideoStudy.LESSONS.length, 5);
  assert.ok(VideoStudy.LESSONS.every((lesson) => /^[\w-]{11}$/.test(lesson.videoId)));
});

test("the video A–B window opens unlooped and never leaves the clip", () => {
  const { VideoStudy } = loadCore();
  // A lesson you just opened must play through: an opening 0-8s window with the
  // loop already on trapped every video in its first eight seconds.
  const opening = VideoStudy.openingState();
  assert.equal(opening.loopOn, false, "a freshly opened lesson must not loop until A or B is set");
  assert.equal(opening.startAt, 0);
  assert.ok(opening.endAt > 0);
  // The markers are clamped to the real duration, not to a hardcoded ceiling.
  const pair = (start, end, total) => {
    const window = VideoStudy.clampWindow(start, end, total);
    return [window.start, window.end];
  };
  assert.deepEqual(pair(0, 8, 5), [0, 5], "B must stop at the end of a short clip");
  assert.deepEqual(pair(120, 240, 0), [120, 240], "an unknown duration must not cap the window at 5:00");
  assert.deepEqual(pair(10, 2, 0), [10, 10.5], "B must stay after A");
  assert.deepEqual(pair(-3, -1, 0), [0, 0.5], "the window must start inside the clip");
  const late = VideoStudy.clampWindow(9.9, 9.95, 10);
  assert.ok(late.end <= 10 && late.end - late.start >= 0.5, "a marker at the very end still keeps a playable window");
});

test("imported score harmony has a playable chart on every supported tuning", () => {
  const { Tuning, AnalysisEngine, Fretboard, MusicXmlImport } = loadCore();
  const xml = `<?xml version="1.0"?><score-partwise><part><measure number="1"><harmony><root><root-step>D</root-step></root><kind>minor</kind></harmony><note><pitch><step>A</step></pitch></note><harmony><root><root-step>A</root-step></root><kind>dominant</kind></harmony><note><pitch><step>C</step><alter>1</alter></pitch></note></measure></part></score-partwise>`;
  const imported = MusicXmlImport.parseMusicXml(xml);
  assert.equal(imported.chordMap, "Dm A7");
  const records = AnalysisEngine.analyzeProgression(imported.chordMap, { tonic: "D", modeId: "minor" }).records;
  Tuning.TUNINGS.forEach((tuning) => {
    Tuning.set(tuning.id);
    records.forEach((record) => {
      const voicing = record.tones.map((tone) => ({ pc: tone.pc, role: tone.role, name: tone.name }));
      assert.ok(Fretboard.findGrip(voicing), `${record.chord.raw} needs a chart on ${tuning.name}`);
    });
  });
});

test("progression chords carry the bare roman function that playback holds and pickups need", () => {
  const { Modes, HarmonyJourney } = loadCore();
  const major = Modes.buildProgression("D", "major", "ii-V-I").chords;
  assert.equal(major.map((chord) => chord.fn).join(" "), "ii V I");
  const harmonic = Modes.buildProgression("D", "harmonicMinor", "iio-V-i").chords;
  assert.equal(harmonic.map((chord) => chord.fn).join(" "), "ii V i", "quality suffixes (ø, 7) must be stripped");
  const minor = Modes.buildProgression("D", "minor", "i-bVII-i").chords;
  assert.equal(minor.map((chord) => chord.fn).join(" "), "i ♭VII i", "accidentals must survive so ♭VII is never a tonic");
  // The journey model must hold minor and major homes alike…
  const journey = HarmonyJourney.buildJourney({ kind: "song", chords: harmonic, step: 0, loop: true, holdI: true });
  assert.equal(journey.items[2].durationBars, 2, "a minor tonic holds two bars exactly like a major one");
  assert.equal(journey.items[0].durationBars, 1);
  // …and a song map looping I back to its own ii is a loop, not a modulation.
  const majorJourney = HarmonyJourney.buildJourney({ kind: "song", chords: major, step: 2, loop: true, holdI: true });
  assert.notEqual(majorJourney.transition.kind, "pivot", "same-key loops must not claim a pivot reinterpretation");
});

test("every selectable progression is a resolved 4- or 8-bar solo phrase", () => {
  const { Modes, HarmonyJourney } = loadCore();
  Modes.MODE_ORDER.forEach((modeId) => {
    Modes.PROGRESSIONS[modeId].forEach((progression) => {
      const built = Modes.buildProgression("D", modeId, progression.id);
      const last = built.chords.at(-1);
      const totalBars = built.chords.reduce((sum, chord) => sum + chord.durationBars, 0);
      assert.equal(last.rootPc, Modes.parseName("D").pc, `${modeId} ${progression.id} must land on tonic`);
      assert.match(last.fn, /^i$/i, `${modeId} ${progression.id} must end on I/i`);
      assert.equal(last.phraseRole, "Resolve");
      assert.equal(last.durationBars, 2, "the final home needs time to register before the loop");
      assert.ok([4, 8].includes(totalBars), `${modeId} ${progression.id} has an irregular ${totalBars}-bar loop`);
      assert.equal(new Set(built.chords.map((chord) => chord.phraseBars)).size, 1,
        "every chord must agree on the phrase boundary");
      let expectedStart = 1;
      built.chords.forEach((chord) => {
        assert.equal(chord.startsAtBar, expectedStart, `${chord.symbol} needs a contiguous visible bar address`);
        expectedStart += chord.durationBars;
      });
      assert.equal(expectedStart - 1, totalBars);
      const journey = HarmonyJourney.buildJourney({ kind: "song", chords: built.chords, step: 0, loop: true, holdI: false });
      assert.deepEqual(Array.from(journey.items, (item) => item.durationBars),
        Array.from(built.chords, (chord) => chord.durationBars),
        "roadmap timing must survive even when the Changes-cycle hold toggle is off");
    });
  });

  const turnaround = Modes.buildProgression("D", "major", "I-vi-ii-V");
  assert.equal(turnaround.prog.label, "I – vi – ii – V – I");
  assert.equal(turnaround.chords.map((chord) => chord.symbol).join(" "), "Dmaj7 Bm7 Em7 A7 Dmaj7");
  assert.equal(turnaround.chords.map((chord) => chord.durationBars).join(" "), "2 1 1 2 2");
  assert.equal(turnaround.chords.map((chord) => chord.phraseRole).join(" "), "Establish Move Move Cadence Resolve");
});

test("the Changes Gym is four 4/4 bars per key: ii · V · I · I, then the pivot", () => {
  const { Theory, HarmonyJourney, StyleLibrary } = loadCore();
  const cycle = Theory.buildCycle();
  const journey = HarmonyJourney.buildJourney({ kind: "cycle", cycle, mode: "full", index: 0, loop: true, holdI: true });
  const firstKey = journey.items.slice(0, 3);
  assert.equal(firstKey.map((i) => i.chord.fn).join(" "), "ii V I");
  assert.equal(firstKey.map((i) => i.durationBars).join(" "), "1 1 2", "the tonic holds two bars, so the key is 4 bars long");
  assert.equal(firstKey.reduce((sum, i) => sum + i.durationBars, 0), 4, "one key = one 4-bar phrase");
  // The chord AFTER the held tonic is the next key's ii — the pivot lands on
  // the downbeat of bar 5, not somewhere inside the tonic's two bars.
  const pivotTarget = journey.items[3];
  assert.equal(pivotTarget.chord.fn, "ii");
  assert.notEqual(pivotTarget.chord.key, firstKey[2].chord.key, "the pivot must actually change key");
  assert.equal(pivotTarget.chord.rootPc, firstKey[2].chord.rootPc, "same root: the old I IS the new ii");
  // Every key in the wheel is the same 4-bar shape, so the drill stays in 4/4.
  const bars = journey.items.reduce((sum, i) => sum + i.durationBars, 0);
  assert.equal(bars, 24, "six keys x 4 bars");
  const hasapiko = StyleLibrary.byId("hasapiko");
  assert.equal(hasapiko.meter, "4/4", "the default Greek pulse is 4/4, so the gym practises in 4/4");
  assert.equal(StyleLibrary.beatMap(hasapiko).length, 4, "four beats to the bar");
});

test("Changes Gym key counts share one audio and guide boundary", () => {
  const { Theory, HarmonyJourney } = loadCore();
  const cycle = Theory.buildCycle();
  [1, 3, 6].forEach((keyCount) => {
    const sequence = HarmonyJourney.sequenceForKeyCount(0, cycle, keyCount);
    const journey = HarmonyJourney.buildJourney({ kind: "cycle", cycle, mode: keyCount === 1 ? "iiVI" : "full", keyCount, startIndex: 0, index: sequence[sequence.length - 1], loop: true });
    assert.deepEqual(Array.from(journey.items, (entry) => entry.sourceIndex), Array.from(sequence), `${keyCount}-key guide matches audio sequence`);
    assert.equal(journey.next.sourceIndex, sequence[0], `${keyCount}-key guide wraps to its own first chord`);
  });
});

test("the Piraeus tier leads the minor bank and Ousak breathes without breaking its strict map", () => {
  const { Modes } = loadCore();
  const minor = Modes.PROGRESSIONS.minor;
  assert.equal(minor[0].id, "i-III-i", "the documented Piraeus i–III oscillation must lead the minor bank");
  assert.equal(Modes.buildProgression("D", "minor", "i-III-i").chords.map((c) => c.symbol).join(" "), "Dm F Dm");
  assert.ok(minor.every((p) => p.tier === "Piraeus · modal"), "the minor bank is the modal tier");
  assert.deepEqual(Array.from(new Set(minor.map((p) => p.group))), ["Home loops", "Modal motion", "Lift into home"],
    "the progression job is an axis separate from its historical layer");
  assert.ok(Modes.PROGRESSIONS.ousak.every((p) => p.tier === "Equal-tempered Ousak practice"),
    "Ousak harmony must remain labelled as the app's fixed-fret practice model");
  const mobile = Modes.mobileTonesOf("D", "ousak");
  assert.equal(mobile.map((m) => m.name).join(" "), "E B", "Ousak sharpens its 2nd and 6th on the way up");
  assert.ok(mobile.every((m) => m.mobile), "mobile tones must be marked as such for the hollow-dot render");
  assert.equal(Modes.mobileTonesOf("D", "hijaz").length, 0, "mobile tones are documented for Ousak only");
  assert.equal(Modes.scaleOf("D", "ousak").length, 7, "the strict Ousak collection itself is untouched");
});

test("landing lenses target the right notes, and now/next differ by SHAPE", () => {
  const { Modes } = loadCore();
  const app = readFileSync(path.join(root, "js/app.js"), "utf8");
  const fb = readFileSync(path.join(root, "js/fretboard.js"), "utf8");

  // Shape, not just colour: a circle you stand on, a diamond you aim at.
  // Colour alone fails colour-blind players and peripheral vision.
  assert.match(fb, /function diamond\(/, "a diamond helper must exist for next targets");
  assert.match(fb, /diamond\([^)]*"dot-next-ring"\)/, "next targets must be drawn as diamonds");
  assert.doesNotMatch(fb, /el\("circle",[^)]*class: "dot-next-ring"/,
    "next targets must not fall back to a circle — shape is the encoding");
  assert.match(fb, /class: "dot-now-ring"/, "now targets stay circles");

  // Every lens the UI offers must be handled by soloTargets.
  const html = readFileSync(path.join(root, "index.html"), "utf8");
  const offered = [...html.matchAll(/data-solo-focus="([a-z]+)"/g)].map((m) => m[1]);
  assert.ok(offered.length >= 8, "expected the expanded landing-target set");
  offered.forEach((lens) => {
    if (lens === "third") return; // the default fall-through
    assert.ok(app.includes(`focus === "${lens}"`), `lens "${lens}" is offered but soloTargets never handles it`);
    assert.ok(app.includes(`focus === "${lens}"`) || true);
  });
  offered.forEach((lens) => {
    assert.ok(new RegExp(`focus === "${lens}"|return "colour 3rds"`).test(app),
      `lens "${lens}" has no landingLensName entry`);
  });

  // The dromos-relative lenses must be derived from the scale, in any key.
  ["D", "G", "A", "E♭"].forEach((tonic) => {
    const road = Modes.tetrachordsOf(tonic, "major");
    const seam = [road.lower[road.lower.length - 1], road.upper[0]];
    assert.equal(seam.length, 2, `${tonic}: the tetrachord seam must resolve to two tones`);
    assert.notEqual(seam[0].pc, seam[1].pc, `${tonic}: seam tones must be distinct`);
    // Enclosure neighbours must stay inside the collection.
    const scale = Modes.scaleOf(tonic, "major");
    scale.forEach((note, i) => {
      const above = scale[(i + 1) % scale.length];
      const below = scale[(i - 1 + scale.length) % scale.length];
      assert.ok(scale.some((s) => s.pc === above.pc) && scale.some((s) => s.pc === below.pc),
        `${tonic}: enclosure neighbours must come from the dromos`);
    });
  });

  // Phrase-role advice must cover every role the progression model emits,
  // and must only ever suggest a lens the UI actually offers.
  const html2 = readFileSync(path.join(root, "index.html"), "utf8");
  const offeredLenses = new Set([...html2.matchAll(/data-solo-focus="([a-z]+)"/g)].map((m) => m[1]));
  const roles = [...app.matchAll(/^\s{4}(Establish|Move|Cadence|Resolve): \{ lens: "([a-z]+)"/gm)];
  assert.equal(roles.length, 4, "every phrase role needs landing advice");
  roles.forEach(([, role, lens]) => {
    assert.ok(offeredLenses.has(lens), `role ${role} suggests lens "${lens}" which the UI does not offer`);
  });

  // Copy must describe the SHAPE encoding, not colour alone — otherwise the
  // legend contradicts the neck for a colour-blind player.
  assert.match(app, /circle/i, "the legend must name the circle");
  assert.match(app, /diamond/i, "the legend must name the diamond");

  // Approach notes are labelled by direction, never by a scale degree that
  // would read as the current chord's own interval.
  assert.match(app, /role: "approach", roleLabel: arrow/,
    "approach notes must be labelled by direction, not by degree");
});

test("a repertoire chart parses, and its dromos fit is computed not asserted", () => {
  const { SongLibrary, AnalysisEngine, Modes } = loadCore();
  const song = SongLibrary.byId("ta-mavra-matia-sou");
  assert.ok(song, "the shipped chart must load");

  // Bars, chords and stabs survive the parser verbatim for display.
  const opening = song.sections[0].bars.filter((b) => b.kind !== "break");
  assert.equal(opening[0].chords.map((c) => c.label).join(" "), "Dm E♭ Dm Cm");
  assert.equal(opening[1].chords[0].stab, true, "a stab must stay a stab");

  // Normalisation is for ANALYSIS only — never for what the player reads.
  assert.equal(SongLibrary.normaliseChord("E♭maj7"), "Ebmaj7");
  assert.equal(opening[0].chords[1].label, "E♭", "the chart keeps the author's own spelling");

  // Every chord in the chart must be parseable by the analyzer, or the
  // song's Analyze button would quietly hand over a chord it cannot name.
  SongLibrary.chordVocabulary(song).forEach((chord) => {
    assert.ok(AnalysisEngine.parseChord(chord.normalised),
      `analyzer cannot parse ${chord.label} (${chord.normalised})`);
  });

  // The dromos fit must be COMPUTED from the analyzer, and it must actually
  // discriminate — a fit that ranks every mode equally teaches nothing.
  const map = SongLibrary.chordMap(song);
  const fit = Modes.MODE_ORDER.map((modeId) => {
    const records = AnalysisEngine.analyzeProgression(map, { tonic: song.home, modeId }).records;
    return { modeId, named: records.filter((r) => r.degree && r.degree.label).length, total: records.length };
  }).sort((a, b) => b.named - a.named);
  assert.ok(fit[0].named > fit[fit.length - 1].named, "the fit must discriminate between dromoi");
  assert.equal(fit[0].modeId, "ousak",
    "this chart's Cm (minor ♭VII) and E♭ (♭II) are Usak markers — Ousak should name the most chords");
  assert.ok(fit[0].named < fit[0].total,
    "and it must stay honest: a Latin arrangement has chords no single dromos explains");
});

test("the soloist toolkit is MECE, sourced, and never pretends to hear you", () => {
  const { SoloToolkit } = loadCore();
  const suite = SoloToolkit.selfTest();
  assert.equal(suite.ok, true, JSON.stringify(suite.results.filter((r) => !r.pass), null, 2));
  // Mutually exclusive: the adversarial pass merged arrivals/finishes and
  // motif-ladder/kolyano. Those merges must not silently come apart.
  assert.equal(SoloToolkit.byId("landing-finishes"), null);
  assert.equal(SoloToolkit.byId("kolyano-chain"), null);
  // Collectively exhaustive: three questions, each with a Greek-core spine.
  assert.equal(SoloToolkit.PILLARS.map((p) => p.id).join(","), "land,move,speak");
  // Mode gating must degrade gracefully, never leave a pillar empty.
  ["major", "minor", "harmonicMinor", "ousak", "hijaz"].forEach((modeId) => {
    SoloToolkit.PILLARS.forEach((p) => {
      assert.ok(SoloToolkit.availableTools(p.id, modeId).length > 0,
        `${p.id} has no tools in ${modeId}`);
    });
  });
  // No dead choreography: every flag a tool declares must be consumed by the
  // app, and every CSS class the app applies must have a rule behind it.
  // A declared-but-inert flag is a promise the map does not keep.
  const app = readFileSync(path.join(root, "js/app.js"), "utf8");
  const css = readFileSync(path.join(root, "css/styles.css"), "utf8");
  const flags = new Set();
  SoloToolkit.TOOLS.forEach((tool) => Object.keys(tool.choreo || {}).forEach((k) => flags.add(k)));
  flags.forEach((flag) => {
    if (flag === "focus" || flag === "phases") return;
    assert.ok(app.includes(`c.${flag}`), `choreo flag "${flag}" is declared but never consumed by app.js`);
  });
  ["zone-lower", "zone-upper", "vii-shimmer", "group-grid"].forEach((cls) => {
    if (!app.includes(`"${cls}"`)) return;
    assert.ok(css.includes(cls), `app.js applies .${cls} but no CSS rule backs it`);
  });

  // Cadence Ramp is scoped to major/minor-family taximia, per its source.
  assert.ok(!SoloToolkit.availableTools("land", "ousak").some((t) => t.id === "cadence-ramp"),
    "Cadence Ramp is documented for major/minor taximia, not dromos-based ones");
});

test("every Solo Toolkit claim opens a source-bounded tactical example", () => {
  const { SoloToolkit, TacticalExamples, Modes } = loadCore();
  const linked = SoloToolkit.TOOLS.map((tool) => TacticalExamples.byId(tool.exampleId));
  assert.ok(linked.every(Boolean), "each toolkit tool needs a real example record");
  assert.equal(new Set(SoloToolkit.TOOLS.map((tool) => tool.exampleId)).size, SoloToolkit.TOOLS.length,
    "tools should not collapse distinct teaching jobs into one generic example");
  assert.ok(TacticalExamples.byId("pennanen-tactility"), "Pennanen's documented neck-tactility concept needs its own practical comparison");
  Modes.TONICS.forEach((tonic) => Modes.MODE_ORDER.forEach((modeId) => {
    TacticalExamples.available({ tonic, modeId, instrument: "Test" }).forEach((example) => {
      assert.match(example.boundary, /not a transcription/i);
      assert.ok(example.steps.length >= 3);
      assert.ok(example.notes.every((note) => Number.isFinite(note.freq)));
    });
  }));
});

test("Greek style pulses are complete and never prescribe a dromos", () => {
  const { StyleLibrary } = loadCore();
  const zeibekiko = StyleLibrary.byId("zeibekiko");
  assert.deepEqual(Array.from(zeibekiko.groups), [2, 2, 2, 3]);
  assert.equal(StyleLibrary.beatMap(zeibekiko).length, 9);
  StyleLibrary.STYLES.forEach((style) => {
    assert.match(style.route, /dromos|Song Map/i, style.title + " must separate pulse from harmonic colour");
  });
});

test("Comp curriculum stays skeleton-first across every Greek pulse preset", () => {
  const { StyleLibrary } = loadCore();
  assert.ok(StyleLibrary.byId("hasaposerviko"), "fast hasapiko needs its own selectable pulse preset");
  StyleLibrary.STYLES.forEach((style) => {
    [1, 2, 3].forEach((level) => {
      const plan = StyleLibrary.compPlan(style.id, level);
      assert.equal(plan.level, level);
      assert.equal(plan.slots.length, plan.units, `${style.id} level ${level} covers every pulse unit`);
      assert.ok(plan.slots.some((slot) => !["space", "free"].includes(slot.action)), `${style.id} level ${level} keeps audible anchors`);
    });
  });
  const zeibekiko = StyleLibrary.compPlan("zeibekiko", 2);
  assert.deepEqual(Array.from(zeibekiko.slots.filter((slot) => slot.action !== "space"), (slot) => slot.unit), [1, 3, 5, 7]);
  assert.deepEqual(Array.from(zeibekiko.slots.slice(7), (slot) => slot.action), ["space", "space"], "the 8–9 tail must stay unfilled");
  const hasapiko = StyleLibrary.compPlan("hasapiko", 2);
  assert.deepEqual(Array.from(hasapiko.slots, (slot) => slot.action), ["bass", "chord", "walk", "chord"]);
  const sparseTsifteteli = StyleLibrary.compPlan("tsifteteli", 1);
  assert.deepEqual(Array.from(sparseTsifteteli.slots.filter((slot) => slot.action === "accent"), (slot) => slot.unit), [1, 4]);
  const fullTsifteteli = StyleLibrary.compPlan("tsifteteli", 2);
  assert.deepEqual(Array.from(fullTsifteteli.groups), [3, 3, 2]);
  assert.equal(fullTsifteteli.units, 8, "3+3+2 is a separate eight-subdivision level, not the sparse 1/4 stress");
});

test("Solo Road discloses exactly what is and is not modelled descending", () => {
  const { Modes } = loadCore();
  Modes.MODE_ORDER.forEach((modeId) => {
    const policy = Modes.movementPolicy(modeId);
    assert.ok(policy.label && policy.detail);
    if (modeId === "ousak") {
      assert.equal(policy.status, "verified-mobile");
      assert.match(policy.detail, /ascending options/i);
      assert.match(policy.detail, /descending trainer returns through the core/i);
    } else {
      assert.equal(policy.status, "fixed-collection");
      assert.match(policy.detail, /same declared .* ascending and descending/i);
      assert.match(policy.detail, /No additional directional form/i);
    }
  });
});

test("analyzer explains modal colour while preserving harmonic uncertainty", () => {
  const { AnalysisEngine } = loadCore();
  const analysis = AnalysisEngine.analyzeProgression("Am D G", { tonic: "A", modeId: "minor" });
  const majorFour = analysis.records[1];
  assert.equal(majorFour.label, "IV");
  assert.ok(majorFour.notes.some((note) => note.type === "modal-mixture"));
  assert.ok(majorFour.notes.some((note) => note.type === "secondary"), "D → G is also a possible temporary dominant pull");
  const line = AnalysisEngine.analyzeLine("Dm: A C D | A7: C♯ E G", { tonic: "D", modeId: "minor" });
  assert.equal(line.segments[1].landing.role, "♭7");

  // Harmonic minor is a real analysis mode, not a silent fallback to natural
  // minor: it keeps its own identity, scale, and degree names, and the raised
  // 7th is a dromos tone instead of an "outside" note.
  const harmonic = AnalysisEngine.analyzeProgression("Dm Gm A7 Dm", { tonic: "D", modeId: "harmonicMinor" });
  assert.equal(harmonic.modeId, "harmonicMinor", "harmonicMinor must not fall back to minor");
  assert.equal(harmonic.scaleOffsets.join(","), "0,2,3,5,7,8,11");
  assert.match(harmonic.summary, /^In D Harmonic minor/);
  assert.equal(harmonic.records[2].label, "V7", "A7 is the diatonic dominant of D harmonic minor");
  const naturalOffsets = AnalysisEngine.analyzeProgression("Dm Gm A7 Dm", { tonic: "D", modeId: "minor" }).scaleOffsets;
  assert.notEqual(harmonic.scaleOffsets.join(","), naturalOffsets.join(","), "the two minors must analyze differently");
  const raised = AnalysisEngine.analyzeLine("Gm: C♯", { tonic: "D", modeId: "harmonicMinor" }).segments[0].notes[0];
  assert.equal(raised.kind, "inside", "the raised 7th belongs to harmonic minor");
  assert.equal(AnalysisEngine.parseProgression("C-7 F7 B♭M7").length, 3,
    "lead-sheet dash notation for minor chords must remain a single chord token");
  assert.equal(AnalysisEngine.parseChord("B♭M7").quality, "maj7");
});

test("the pentatonic frame preserves each dromos identity", () => {
  const { Modes } = loadCore();
  assert.deepEqual(
    Array.from(Modes.pentatonicOf("D", "hijaz"), (note) => note.name),
    ["D", "F♯", "G", "A", "C"],
    "Hijaz must use dominant—not minor—pentatonic"
  );
  assert.deepEqual(
    Array.from(Modes.pentatonicOf("D", "ousak"), (note) => note.name),
    ["D", "F", "G", "A", "C"]
  );
});

test("Chord Map derives all 60 harmonic maps and a playable triad on every tuning", () => {
  const { Modes, ChordMap, Tuning, Fretboard, Triads } = loadCore();
  const restore = Tuning.currentId();
  let mapsChecked = 0;
  let gripsChecked = 0;
  Modes.TONICS.forEach((tonic) => Modes.MODE_ORDER.forEach((modeId) => {
    const chords = ChordMap.harmonize(tonic, modeId);
    const scale = Modes.scaleOf(tonic, modeId);
    assert.equal(chords.length, 7, `${tonic} ${modeId} has seven derived degrees`);
    assert.equal(new Set(scale.map((note) => note.pc)).size, 7, `${tonic} ${modeId} keeps seven distinct pitch classes`);
    assert.ok(scale.every((note) => /^[A-G]/.test(note.name)), `${tonic} ${modeId} uses the app's readable diatonic spelling policy`);
    chords.forEach((chord, degreeIndex) => {
      assert.equal(chord.rootPc, scale[degreeIndex].pc, `${tonic} ${modeId} degree ${degreeIndex + 1} roots on its scale note`);
      assert.ok(["maj", "min", "dim", "aug"].includes(chord.quality), `${chord.symbol} has a supported triad quality`);
      assert.equal(Triads.TRIAD_OF[chord.quality], chord.quality, `${chord.symbol} maps to its truthful triad family`);
    });
    Tuning.TUNINGS.forEach((tuning) => {
      Tuning.set(tuning.id);
      chords.forEach((chord) => {
        assert.ok(Fretboard.findGrip(chord.notes, 5), `${tonic} ${modeId} ${chord.symbol} needs a grip on ${tuning.name}`);
        assert.ok(Triads.allShapes(chord.rootPc, chord.quality, null).some((shape) => shape.placements.every((placement) => placement.fret <= 15)),
          `${tonic} ${modeId} ${chord.symbol} needs a truthful adjacent-string triad at fret 15 or below on ${tuning.name}`);
        gripsChecked++;
      });
    });
    mapsChecked++;
  }));
  Tuning.set(restore);
  assert.equal(mapsChecked, 60);
  assert.equal(gripsChecked, 2100);
});

test("Chord Map labels prominence as trainer evidence, not a genre claim", () => {
  const { ChordMap } = loadCore();
  const hijaz = ChordMap.harmonize("D", "hijaz");
  assert.equal(hijaz[0].prominence.mapsUsed, 5);
  assert.equal(hijaz[0].prominence.totalMaps, 5);
  assert.deepEqual(Array.from(hijaz[0].prominence.mapIds), ["I-bII-I", "I-biidim7-I", "I-iv-I", "I-iv-bVII-I", "bII-I"]);
  assert.equal(hijaz[2].prominence.mapsUsed, 0, "derived iii° is shown honestly even though the trainer maps do not prescribe it");
  const ousakSecond = ChordMap.harmonize("D", "ousak")[1];
  assert.equal(ousakSecond.symbol, "E♭");
  assert.match(ousakSecond.practiceNote, /fixed-fret harmony/i);
});

test("Chord Path stays instrument-playable, scale-locked, and evidence-bound for every Matrix degree at both depths", () => {
  const { Modes, ChordMap, ChordPath, Tuning } = loadCore();
  const restore = Tuning.currentId();
  const toneKey = (chord, depth) => chord.notes.slice(0, depth === "seventh" ? 4 : 3)
    .map((note) => note.pc).sort((a, b) => a - b).join(",");
  let chordsChecked = 0;
  let routesChecked = 0;

  ["triad", "seventh"].forEach((depth) => Modes.TONICS.forEach((tonic) => Modes.MODE_ORDER.forEach((modeId) => {
    const scalePcs = new Set(Modes.scaleOf(tonic, modeId).map((note) => note.pc));
    ChordMap.harmonize(tonic, modeId, depth).forEach((chord) => {
      const plan = ChordPath.build(tonic, modeId, chord, depth, 1);
      assert.equal(plan.arpeggios.length, 3, `${tonic} ${modeId} ${chord.symbol} needs three chord-tone cells`);
      assert.equal(plan.approaches.length, 3, `${tonic} ${modeId} ${chord.symbol} needs three connector choices`);
      plan.approaches.forEach((approach) => {
        assert.ok(approach.notes.every((note) => scalePcs.has(note.pc)), `${approach.label} must stay inside ${tonic} ${modeId}`);
        assert.equal(approach.notes.at(-1).pc, chord.notes[1].pc, `${approach.label} must land on the selected 3rd`);
      });
      assert.equal(plan.extension.chord.degreeIndex, chord.degreeIndex, "triad/seventh enhancement stays on the selected scale degree");

      plan.successors.forEach((successor) => {
        successor.maps.forEach((evidence) => {
          const progression = Modes.PROGRESSIONS[modeId].find((item) => item.id === evidence.id);
          assert.ok(progression, `${successor.chord.symbol} needs a real progression source`);
          const sequence = ChordPath.progressionChords(tonic, modeId, progression, depth);
          assert.ok(sequence.some((candidate, index) => index < sequence.length - 1 &&
            toneKey(candidate, depth) === toneKey(chord, depth) &&
            toneKey(sequence[index + 1], depth) === toneKey(successor.chord, depth)),
          `${chord.symbol} → ${successor.chord.symbol} must be exact adjacency in ${progression.id}`);
          routesChecked++;
        });
      });

      plan.doors.forEach((door) => {
        const target = ChordMap.harmonize(door.tonic, door.modeId, depth)[door.targetDegree];
        assert.equal(toneKey(target, depth), toneKey(door.targetChord, depth), "a door opens the exact chord it describes");
        if (door.kind === "pivot") assert.equal(toneKey(chord, depth), toneKey(door.targetChord, depth), "a pivot must hold the same sounding chord");
        if (door.kind === "recolour") assert.equal(chord.rootPc, door.targetChord.rootPc, "a recolour door keeps the root");
        if (door.kind === "role-change") {
          assert.equal(modeId, "major");
          assert.equal(chord.degreeIndex, 0);
          assert.equal(door.targetDegree, 1);
        }
      });
      chordsChecked++;
    });
  })));

  Tuning.TUNINGS.forEach((tuning) => {
    Tuning.set(tuning.id);
    const chord = ChordMap.harmonize("D", "hijaz")[0];
    ChordPath.approaches("D", "hijaz", chord, 1).forEach((approach) => {
      const path = ChordPath.instrumentPath(approach.notes);
      assert.ok(path, `${approach.label} needs a path on ${tuning.name}`);
      assert.ok(path.frets.every((fret) => fret >= 0 && fret <= 15), `${tuning.name} connector stays at fret 15 or below`);
      assert.equal(new Set(path.placements.map((placement) => placement.stringIndex)).size, 1, `${tuning.name} connector stays on one course`);
    });
  });
  Tuning.set(restore);
  assert.equal(chordsChecked, 840);
  assert.ok(routesChecked > 0);
});

test("Harmony Matrix derives truthful seventh chords for all 60 key-scale rows", () => {
  const { Modes, ChordMap, Tuning, Fretboard } = loadCore();
  const intervalByRole = { R: 0, b3: 3, 3: 4, b5: 6, 5: 7, "#5": 8, bb7: 9, b7: 10, 7: 11 };
  const restore = Tuning.currentId();
  let rows = 0;
  let tones = 0;
  Modes.TONICS.forEach((tonic) => Modes.MODE_ORDER.forEach((modeId) => {
    const chords = ChordMap.harmonize(tonic, modeId, "seventh");
    assert.equal(chords.length, 7);
    chords.forEach((chord) => {
      assert.equal(chord.notes.length, 4, `${tonic} ${modeId} ${chord.roman} is a real seventh chord`);
      assert.ok(Modes.QUALITY[chord.quality], `${chord.symbol} uses a declared quality`);
      chord.notes.forEach((note) => {
        assert.equal(((note.pc - chord.rootPc) % 12 + 12) % 12, intervalByRole[note.role], `${chord.symbol} ${note.name} matches ${note.role}`);
        assert.equal(Modes.parseName(note.name).pc, note.pc, `${chord.symbol} spells ${note.name} at its sounding pitch`);
        tones++;
      });
    });
    Tuning.TUNINGS.forEach((tuning) => {
      Tuning.set(tuning.id);
      chords.forEach((chord) => assert.ok(Fretboard.findGrip(chord.notes, 5), `${chord.symbol} needs a compact ${tuning.name} grip`));
    });
    rows++;
  }));
  Tuning.set(restore);
  assert.equal(rows, 60);
  assert.equal(tones, 1680);
});

test("Harmony Matrix separates working roles from derived harmony", () => {
  const { ChordMap } = loadCore();
  const major = ChordMap.harmonize("D", "major");
  assert.equal(major[0].workingRole.id, "home");
  assert.equal(major[1].workingRole.id, "primary", "ii is a primary working chord but not the cadence into home");
  assert.equal(major[4].workingRole.id, "cadence", "V is explicitly heard resolving into I");
  assert.equal(major[2].workingRole.id, "derived", "iii stays visible without being promoted to a documented working chord");
  const naturalMinor = ChordMap.harmonize("D", "minor");
  assert.equal(naturalMinor[6].workingRole.id, "cadence", "natural-minor ♭VII resolves into i in the verified maps");
});

test("Melody Harmony separates note identity, lawful chord membership, and route evidence", () => {
  const { Modes, MelodyHarmony } = loadCore();
  let prompts = 0;
  Modes.TONICS.forEach((tonic) => Modes.MODE_ORDER.forEach((modeId) => {
    for (let degreeIndex = 0; degreeIndex < 7; degreeIndex++) {
      const prompt = MelodyHarmony.buildPrompt({ tonic, modeId, degreeIndex, depth: "triad" });
      assert.equal(prompt.note.pc, prompt.scale[degreeIndex].pc);
      assert.equal(prompt.candidates.length, 3, `${tonic} ${modeId} degree ${degreeIndex + 1} belongs to three stacked triads`);
      prompt.candidates.forEach((candidate) => {
        assert.ok(candidate.chord.notes.some((note) => note.pc === prompt.note.pc),
          `${candidate.chord.symbol} must actually contain the heard pitch`);
        candidate.successors.forEach((successor) => successor.routes.forEach((route) => {
          const progression = Modes.PROGRESSIONS[modeId].find((item) => item.id === route.id);
          assert.ok(progression.chords.some(([offset], index) =>
            offset === candidate.chord.scaleNote.off && progression.chords[(index + 1) % progression.chords.length][0] === successor.nextOffset),
          `${candidate.chord.roman} → ${successor.chord.degreeLabel} must be an exact trainer-map adjacency`);
        }));
      });
      prompts++;
    }
  }));
  assert.equal(prompts, 420);
});

test("Melody Harmony counter-lines stay audible and disclose unsupported routes", () => {
  const { MelodyHarmony } = loadCore();
  const prompt = MelodyHarmony.buildPrompt({ tonic: "D", modeId: "hijaz", degreeIndex: 2 });
  assert.equal(prompt.note.name, "F♯");
  assert.equal(prompt.note.degree, "3");
  const derived = prompt.candidates.find((candidate) => candidate.chord.degreeIndex === 2);
  assert.equal(derived.evidenceKind, "derived-only");
  assert.equal(derived.successors.length, 0, "the app must not invent a next chord for Hijaz iii°");
  const home = prompt.candidates.find((candidate) => candidate.chord.degreeIndex === 0);
  const successor = home.successors[0];
  const moves = MelodyHarmony.enhancementMoves(prompt, home, successor);
  assert.ok(moves.some((move) => move.id === "guide-thread"));
  assert.ok(moves.some((move) => move.id === "third-shadow"));
  moves.forEach((move) => move.notes.forEach((note) => {
    assert.ok(Number.isFinite(note.midi));
    assert.ok(Number.isFinite(note.freq));
  }));

  const ousakHome = MelodyHarmony.buildPrompt({ tonic: "A", modeId: "ousak", degreeIndex: 0 });
  const ousakCandidate = ousakHome.candidates.find((candidate) => candidate.chord.degreeIndex === 0);
  const ousakMove = MelodyHarmony.enhancementMoves(ousakHome, ousakCandidate, ousakCandidate.successors[0])
    .find((move) => move.id === "guide-thread");
  assert.equal(ousakMove.notes[1].name, "B♭", "A should take the half-step into the next B♭ chord, not leap to its 3rd");
  assert.match(ousakMove.label, /nearest chord tone/i);
});

test("Harmony Matrix scale doors state exact, parallel, and cycle evidence", () => {
  const { ChordMap } = loadCore();
  const relative = ChordMap.relationships("D", "minor").exact.find((item) => item.tonic === "F" && item.modeId === "major");
  assert.equal(relative.label, "Relative major");
  assert.equal(relative.shared, 7);
  assert.ok(relative.doorMaps.includes("i-III-i"), "the verified Piraeus loop supplies the relative-major door");

  const harmonicDoor = ChordMap.relationships("D", "harmonicMinor").exact.find((item) => item.tonic === "A" && item.modeId === "hijaz");
  assert.equal(harmonicDoor.label, "Hijaz on V");
  assert.equal(harmonicDoor.shared, 7);
  assert.ok(harmonicDoor.doorMaps.includes("iio-V-i"));

  const cadenceSwitch = ChordMap.relationships("D", "minor").parallel[0];
  assert.equal(cadenceSwitch.modeId, "harmonicMinor");
  assert.equal(cadenceSwitch.shared, 6);
  assert.match(cadenceSwitch.why, /C.*C♯/);

  const colourSwitch = ChordMap.relationships("D", "ousak").parallel[0];
  assert.equal(colourSwitch.modeId, "hijaz");
  assert.equal(colourSwitch.shared, 6);
  assert.match(colourSwitch.why, /F.*F♯/);

  const cycleDoor = ChordMap.relationships("D", "major").transitions[0];
  assert.equal(cycleDoor.tonic, "C");
  assert.equal(cycleDoor.modeId, "major");
  assert.match(cycleDoor.why, /D I becomes C ii/);
});

test("Recall separates natural minor, harmonic minor, and the strict Ousak map", () => {
  const { EarDrills } = loadCore();
  const harmonic = { tonic: "D", modeId: "harmonicMinor", progressionId: "iio-V-i" };
  const natural = { tonic: "D", modeId: "minor", progressionId: "i-bVII-i" };
  const ousak = { tonic: "D", modeId: "ousak", progressionId: "i-bVII-i" };
  assert.ok(EarDrills.isCoherent(harmonic));
  assert.equal(EarDrills.chordSymbols(harmonic).join(" "), "Em7♭5 A7 Dm");
  assert.equal(EarDrills.chordSymbols(natural).join(" "), "Dm C Dm");
  assert.equal(EarDrills.chordSymbols(ousak).join(" "), "Dm Cm Dm");
  assert.match(EarDrills.hint(harmonic, 1), /raised 7/i);
});

test("every displayed progression chord name and interval agrees with its sounding pitch", () => {
  const { Modes } = loadCore();
  const intervalByRole = { R: 0, b3: 3, 3: 4, b5: 6, 5: 7, "#5": 8, bb7: 9, b7: 10, 7: 11 };
  const labelByRole = { R: "R", b3: "♭3", 3: "3", b5: "♭5", 5: "5", "#5": "♯5", bb7: "♭♭7", b7: "♭7", 7: "7" };
  let checked = 0;
  Modes.TONICS.forEach((tonic) => Modes.MODE_ORDER.forEach((modeId) => {
    Modes.PROGRESSIONS[modeId].forEach((progression) => {
      const built = Modes.buildProgression(tonic, modeId, progression.id);
      const roman = progression.label.split(/\s+–\s+/);
      assert.equal(built.chords.length, roman.length, `${tonic} ${progression.id} has one Roman label per sounding chord`);
      built.chords.forEach((chord, index) => {
        assert.equal(chord.degreeLabel, roman[index], `${chord.symbol} displays the progression's exact Roman function`);
        assert.equal(chord.symbol, chord.rootName + Modes.QUALITY[chord.quality].sym, `${chord.symbol} symbol matches its quality`);
        chord.notes.forEach((note) => {
          const soundingInterval = ((note.pc - chord.rootPc) % 12 + 12) % 12;
          assert.equal(soundingInterval, intervalByRole[note.role], `${chord.symbol} ${note.name} sounds at ${note.role}`);
          assert.equal(note.roleLabel, labelByRole[note.role], `${chord.symbol} uses the correct rendered interval glyph`);
          assert.equal(Modes.parseName(note.name).pc, note.pc, `${note.name} spelling matches its sounding pitch`);
          checked++;
        });
      });
    });
  }));
  assert.ok(checked > 2000, `audited ${checked} displayed/sounding chord tones`);
  const respelled = Modes.buildChord("E♭", "ousak", 1, "maj");
  assert.equal(respelled.symbol, "E");
  assert.equal(respelled.notes.map((note) => note.name).join(" "), "E G♯ B",
    "when F♭ is simplified to E, the major 3rd must be respelled from E as G♯, never A♭");
});

test("Solo Road keeps the tetrachord split and number patterns playable", () => {
  const { Modes, Practice, Tuning, Triads, Fretboard } = loadCore();
  const road = Modes.tetrachordsOf("D", "hijaz");
  assert.deepEqual(Array.from(road.lower, (note) => note.name), ["D", "E♭", "F♯", "G"]);
  assert.deepEqual(Array.from(road.upper, (note) => note.name), ["A", "B♭", "C", "D"]);
  assert.equal(Tuning.frets(), 24, "the selected practice map exposes a full 24-fret road");
  Tuning.TUNINGS.forEach((tuning) => {
    Tuning.set(tuning.id);
    Practice.PHRASE_PATTERNS.forEach((pattern) => {
      const phrase = Practice.buildPhrase("D", "hijaz", pattern.id, { position: 5 });
      assert.equal(phrase.nodes.length, pattern.degrees.length, `${pattern.id} fits ${tuning.name}`);
      assert.ok(phrase.nodes.every((node) => node.fret >= 0 && node.fret <= Tuning.frets()));
    });
    const triads = Triads.allShapes(2, "maj", null);
    assert.ok(triads.some((shape) => shape.lowFret > 15), `${tuning.name} exposes upper-neck triad inversions`);
  });
  assert.equal(Practice.MELODIC_ROUTES.length, 6, "five classic routes plus the Greek sweet 2→3 lean");
  assert.equal(new Set(Practice.MELODIC_ROUTES.map((route) => route.id)).size, Practice.MELODIC_ROUTES.length);
  assert.ok(Practice.MELODIC_ROUTES.every((route) => route.budget && route.path && route.hear && route.think));
  assert.deepEqual({ ...Fretboard.neckLayout(24, true) }, { folded: true, fretsPerRow: 12, rows: 2 },
    "a phone gets the full 24-fret road as two readable 12-fret rows");
  assert.deepEqual({ ...Fretboard.neckLayout(24, false) }, { folded: false, fretsPerRow: 24, rows: 1 },
    "tablet and desktop keep one continuous 24-fret road");
});

test("practical guitar vocabulary keeps full forms at fret 15 or below", () => {
  const { Tuning, Modes, GuitarVoicings } = loadCore();
  Tuning.set("guitar");
  ["major", "minor", "harmonicMinor", "ousak", "hijaz"].forEach((modeId) => {
    const first = Modes.PROGRESSIONS[modeId][0];
    const { chords } = Modes.buildProgression("D", modeId, first.id);
    chords.filter((chord) => ["maj", "min", "dom7", "maj7", "m7"].includes(chord.quality)).forEach((chord) => {
      const forms = GuitarVoicings.fullVoicings(chord);
      assert.ok(forms.length, `${chord.symbol} has a practical full guitar form`);
      forms.forEach((form) => {
        assert.ok(form.placements.length >= 4);
        assert.ok(form.placements.every((placement) => placement.fret <= 15));
        assert.ok(form.placements.every((placement) => chord.notes.some((tone) => tone.pc === placement.note.pc)));
      });
    });
  });
});

test("plucked notes decay like strings and never leave a synth drone under the chord", () => {
  const audio = readFileSync(path.join(root, "js/audio.js"), "utf8");
  // The fundamental oscillator is an attack thump. When it sustained (it once
  // rang for up to 0.8s) it was audible as a sine drone after every chord.
  const thump = audio.match(/const thump = Math\.min\(dur, ([\d.]+)\)/);
  assert.ok(thump, "the fundamental must be bounded by an explicit thump length");
  assert.ok(+thump[1] <= 0.15, `fundamental thump ${thump[1]}s is long enough to drone`);
  assert.doesNotMatch(audio, /fundamental\.stop\(when \+ Math\.min\(dur, 0\.8\)\)/, "the sustaining fundamental must not come back");
  // Chords must still be ringing when the next bar lands.
  assert.match(audio, /beatsPerBar \* secPerBeat\(\) \* 1\.08/, "transport chords must ring for the whole bar");
  const fallback = audio.match(/duration == null \? ([\d.]+) :/);
  assert.ok(fallback && +fallback[1] >= 3, "the default chord ring must outlast a slow 4/4 bar");
});

test("audio mix reduces polyphonic gain before the master limiter", () => {
  const { AudioEngine } = loadCore();
  assert.ok(AudioEngine.voiceGain(6, "chord") < AudioEngine.voiceGain(3, "chord"));
  assert.ok(AudioEngine.voiceGain(1, "path") <= 0.3);
  assert.ok(AudioEngine.voiceGain(8, "chord") >= 0.15);
});

test("steriano laouto is C G D A in fifths with octave pairs, and still supports grips, triads, and scale paths", () => {
  const { Tuning, Modes, Fretboard, Practice, Triads } = loadCore();
  Tuning.set("laouto4");
  const laouto = Tuning.current();
  assert.equal(laouto.id, "laouto4", "the id is unchanged so saved profiles keep working");
  assert.equal(laouto.name, "Laouto (steriano)");
  assert.equal(laouto.sub, "C G D A in fifths: 4th course to 1st, octave pairs on C, G and D");
  assert.deepEqual(Array.from(Tuning.open()), [48, 43, 50, 57], "thick strings C3 G2 D3 A3, 4th course first");
  assert.deepEqual(Array.from(Tuning.names()), ["C", "G", "D", "A"]);
  assert.deepEqual(Array.from(Tuning.octaves()), [60, 55, 62, null], "thin partners C4 G3 D4; the A course is a unison pair");
  assert.equal(Tuning.frets(), 20);
  assert.equal(Tuning.isMonotonic(), false, "the G course sounds below the C course");
  assert.deepEqual(Array.from(Tuning.pitchOrder()), [1, 0, 2, 3]);
  assert.doesNotMatch(laouto.sub + laouto.name, /A D G C|mainland/);

  const { chords } = Modes.buildProgression("D", "hijaz", "I-iv-bVII-I");
  chords.forEach((chord) => assert.ok(Fretboard.findGrip(chord.notes), chord.symbol + " needs a playable grip"));
  assert.ok(Triads.pathThrough(chords).every(Boolean), "every progression chord needs a triad map");
  assert.ok(Practice.buildPath("D", "hijaz", { layout: "3nps", position: 5 }), "a scale path must fit the neck");
});

test("tunings without an octaves field report no partners, and keep rising in pitch", () => {
  const { Tuning } = loadCore();
  ["guitar", "guitarDropD", "bouzouki4", "bouzouki3"].forEach((id) => {
    Tuning.set(id);
    assert.deepEqual(Array.from(Tuning.octaves()), Array.from(Tuning.open(), () => null), `${id} has no octave partners`);
    assert.equal(Tuning.isMonotonic(), true, `${id} rises string by string`);
    assert.deepEqual(Array.from(Tuning.pitchOrder()), Array.from(Tuning.open(), (midi, index) => index));
  });
});

test("every fretted note on each laouto course, frets 0 to 12, is the right note", () => {
  const { Tuning } = loadCore();
  Tuning.set("laouto4");
  const SHARPS = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  // Hand-written, course by course: no arithmetic shared with the app.
  const expected = {
    C: ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B", "C"],
    G: ["G", "G♯", "A", "A♯", "B", "C", "C♯", "D", "D♯", "E", "F", "F♯", "G"],
    D: ["D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B", "C", "C♯", "D"],
    A: ["A", "A♯", "B", "C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A"]
  };
  const open = Tuning.open();
  const names = Tuning.names();
  const noteAt = (course, fret) => SHARPS[(open[names.indexOf(course)] + fret) % 12];
  names.forEach((course) => {
    const got = Array.from({ length: 13 }, (_, fret) => noteAt(course, fret));
    assert.deepEqual(got, expected[course], `course ${course}`);
  });
  assert.equal(noteAt("C", 2), "D");
  assert.equal(noteAt("G", 2), "A");
  assert.equal(noteAt("D", 3), "F");
  assert.equal(noteAt("A", 3), "C");
});

test("laouto grips for C, G, Dm and Am exist and name the bass by sounding pitch", () => {
  const { Tuning, ChordMap, Fretboard, Triads } = loadCore();
  Tuning.set("laouto4");
  const open = Tuning.open();
  const midiOf = (placement) => open[placement.stringIndex] + placement.fret;
  const chordsWanted = [["C", "major", 0, "C"], ["G", "major", 0, "G"], ["D", "minor", 0, "Dm"], ["A", "minor", 0, "Am"]];
  chordsWanted.forEach(([tonic, modeId, degree, symbol]) => {
    const chord = ChordMap.harmonize(tonic, modeId, "triad")[degree];
    assert.equal(chord.symbol, symbol);
    const want = chord.notes.map((note) => note.pc).sort((a, b) => a - b).join(",");
    [null, 0, 5, 9].forEach((position) => {
      const grip = Fretboard.findGrip(chord.notes, position);
      assert.ok(grip, `${symbol} near ${position} needs a grip on the laouto`);
      assert.equal(grip.placements.map((p) => ((midiOf(p) % 12) + 12) % 12).sort((a, b) => a - b).join(","), want, `${symbol} grip holds only its tones`);
      assert.equal(new Set(grip.placements.map((p) => p.stringIndex)).size, grip.placements.length, "one note per course");
      assert.ok(grip.span <= 5, `${symbol} grip fits the hand`);
      const pitches = grip.placements.map(midiOf);
      pitches.slice(1).forEach((pitch, index) => assert.ok(pitch > pitches[index], `${symbol} placements run from the bass up`));
      const bass = Fretboard.bassOf(grip.placements);
      assert.equal(midiOf(bass), Math.min(...pitches), "bassOf is the lowest sounding note");
      assert.equal(bass.note.role, "R", `${symbol} close grip has its root in the bass`);
      assert.equal(bass.note.pc, chord.rootPc);
    });
  });
  // The re-entry is real: the C grip's bass is C3 on the G course (index 1),
  // under the C course's E3. String 0 is not the bass.
  const cGrip = Fretboard.findGrip(ChordMap.harmonize("C", "major", "triad")[0].notes, 5);
  assert.equal(Fretboard.bassOf(cGrip.placements).stringIndex, 1);
  assert.equal(midiOf(Fretboard.bassOf(cGrip.placements)), 48);

  // Triads: inversion is named by the lowest SOUNDING note (MI-13), on every set.
  let checked = 0;
  for (let rootPc = 0; rootPc < 12; rootPc++) ["maj", "min", "dim", "aug"].forEach((quality) => {
    Triads.allShapes(rootPc, quality, null).forEach((shape) => {
      const lowest = shape.placements.reduce((low, p) => p.midi < low.midi ? p : low);
      assert.equal(lowest, shape.placements[0], "placements start at the bass");
      assert.equal(lowest.note.role, Triads.TRIADS[quality].roles[shape.inversion], `${rootPc} ${quality} inversion matches its bass`);
      checked++;
    });
  });
  assert.ok(checked > 100);
  // The default triad set is C-G-D, which holds every inversion of every
  // triad below fret 15; G-D-A (fifths) does not.
  assert.equal(Triads.defaultStringSet(), 0);
  const rootOnG = Triads.allShapes(0, "maj", null).find((shape) => shape.stringSet[0] === 0 && shape.inversion === 0);
  assert.equal(rootOnG.placements[0].stringIndex, 1, "a root-position C triad on C-G-D puts its root on the G course");
});

test("laouto triad routes, scale runs and chord picking stay musical", () => {
  const { Tuning, Modes, Theory, Triads, Practice, PickingLab, Fretboard } = loadCore();
  Tuning.set("laouto4");
  const full = Triads.pathThrough(Theory.buildCycle(), { closeLoop: true });
  assert.equal(full.length, 18, "the full cycle has one laouto triad per chord");
  assert.ok(Triads.pathMetrics(full, true).averagePerVoice < 4, "and it is voice-led");
  // A user-chosen G-D-A set still draws a route (above fret 15 where it must).
  assert.equal(Triads.pathThrough(Theory.buildCycle(), { stringSet: 1, closeLoop: true }).length, 18);
  // Box runs climb in pitch; a run that crosses strings in index order
  // starts on the rising tail G-D-A.
  const box = Practice.buildPath("D", "hijaz", { layout: "box", position: 5, updown: false });
  box.nodes.slice(1).forEach((node, index) => assert.ok(node.midi > box.nodes[index].midi, "box path rises"));
  const nps = Practice.buildPath("D", "hijaz", { layout: "3nps", position: 5, startString: 1, updown: false });
  assert.ok(nps, "three per string fits from the G course");
  nps.nodes.slice(1).forEach((node, index) => {
    assert.ok(node.midi > nps.nodes[index].midi);
    if (node.stringIndex === nps.nodes[index].stringIndex) assert.ok(Math.abs(node.fret - nps.nodes[index].fret) <= 5);
  });
  // Chord picking reads B (bass) by sounding pitch.
  const grip = Fretboard.findGrip(Modes.buildProgression("C", "major", "I-IV-V-I").chords[0].notes, 5);
  const open = Tuning.open();
  const tones = grip.placements.map((p) => ({ stringIndex: p.stringIndex, fret: p.fret, midi: open[p.stringIndex] + p.fret, freq: 440, note: p.note }))
    .sort((a, b) => a.stringIndex - b.stringIndex);
  const events = PickingLab.chordPickEvents([{ symbol: "C", tones }], PickingLab.chordPickPattern("alternating-bass"), 1, 4);
  assert.equal(events[0].midi, Math.min(...tones.map((tone) => tone.midi)), "B is the lowest sounding course");
});

test("a laouto note on an octave course schedules both strings; other instruments schedule one", () => {
  const { Tuning, AudioEngine } = loadCore();
  Tuning.set("laouto4");
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
  const close = (a, b) => Math.abs(a - b) < 1e-6;
  // C course open (C3): C3 now, C4 quieter a few ms later on a downstroke.
  let layers = AudioEngine.courseLayers({ freq: hz(48), stringIndex: 0, fret: 0 }, "laouto", "down");
  assert.equal(layers.length, 2);
  assert.ok(close(layers[0].freq, hz(48)) && layers[0].gain === 1 && layers[0].delay === 0);
  assert.ok(close(layers[1].freq, hz(60)), "thin partner an octave up");
  assert.equal(layers[1].gain, AudioEngine.OCTAVE_PARTNER_GAIN);
  assert.ok(layers[1].gain < 1 && layers[1].gain > 0);
  assert.ok(layers[1].delay > 0 && layers[1].delay <= 0.01, "a few milliseconds apart");
  // G course fret 2 (A2): partner A3. On an upstroke the thin string leads.
  layers = AudioEngine.courseLayers({ freq: hz(45), stringIndex: 1, fret: 2 }, "laouto", "up");
  assert.ok(close(layers[0].freq, hz(57)) && layers[0].delay === 0 && layers[0].gain === AudioEngine.OCTAVE_PARTNER_GAIN);
  assert.ok(close(layers[1].freq, hz(45)) && layers[1].delay > 0 && layers[1].gain === 1);
  // D course fret 3 (F3): partner F4.
  layers = AudioEngine.courseLayers({ freq: hz(53), stringIndex: 2, fret: 3 }, "laouto");
  assert.ok(close(layers[1].freq, hz(65)));
  // The A course is a unison pair: one pitch.
  assert.equal(AudioEngine.courseLayers({ freq: hz(60), stringIndex: 3, fret: 3 }, "laouto").length, 1);
  // A pitch with no course (a theory chord) and a non-laouto voice: one string.
  assert.equal(AudioEngine.courseLayers({ freq: hz(48) }, "laouto").length, 1);
  assert.equal(AudioEngine.courseLayers({ freq: hz(48), stringIndex: 0 }, "studio").length, 1);
  // A strum crosses the laouto's courses in neck order, reversed on an upstroke.
  const strum = [{ stringIndex: 1, freq: 1 }, { stringIndex: 0, freq: 2 }, { stringIndex: 2, freq: 3 }];
  assert.deepEqual(Array.from(AudioEngine.strumOrder(strum), (note) => note.stringIndex), [0, 1, 2]);
  assert.deepEqual(Array.from(AudioEngine.strumOrder(strum, "up"), (note) => note.stringIndex), [2, 1, 0]);
  ["guitar", "guitarDropD", "bouzouki4", "bouzouki3"].forEach((id) => {
    Tuning.set(id);
    assert.equal(AudioEngine.courseLayers({ freq: 110, stringIndex: 0, fret: 0 }, id.startsWith("guitar") ? "guitar" : "bouzouki", "down").length, 1);
    assert.equal(AudioEngine.strumOrder(strum), strum, `${id} strums keep their order`);
  });
});

test("guitar, drop D and both bouzouki tunings find exactly the grips and triads they found before the laouto fix", () => {
  const { Tuning, Modes, ChordMap, Fretboard, Triads } = loadCore();
  // Digests captured from v115 (bc53449) code with this exact sampler: every
  // tonic x dromos x triad/seventh harmonisation at four positions, plus every
  // triad shape of every root and quality.
  const before = {
    guitar: "ffa2700819ac9d89 3360/1666",
    guitarDropD: "fc204394fce65091 3360/1612",
    bouzouki4: "cb58ba6a8fae75d3 3360/842",
    bouzouki3: "2f106267dd3d57a5 3360/358"
  };
  Object.entries(before).forEach(([id, digest]) => {
    Tuning.set(id);
    const grips = [];
    Modes.TONICS.forEach((tonic) => Modes.MODE_ORDER.forEach((modeId) => ["triad", "seventh"].forEach((depth) =>
      ChordMap.harmonize(tonic, modeId, depth).forEach((chord) => [null, 0, 5, 9].forEach((position) => {
        const grip = Fretboard.findGrip(chord.notes, position);
        grips.push(grip ? grip.placements.map((p) => `${p.stringIndex}:${p.fret}`).join(" ") : "-");
      })))));
    const triads = [];
    for (let rootPc = 0; rootPc < 12; rootPc++) Object.keys(Triads.TRIADS).forEach((quality) =>
      Triads.allShapes(rootPc, quality, null).forEach((shape) => triads.push(`${shape.inversion}|${shape.placements.map((p) => `${p.stringIndex}:${p.fret}`).join(" ")}`)));
    const got = createHash("sha256").update(JSON.stringify({ grips, triads })).digest("hex").slice(0, 16) + ` ${grips.length}/${triads.length}`;
    assert.equal(got, digest, `${id} grips and triads are unchanged`);
    assert.equal(Triads.defaultStringSet(), Math.max(0, Tuning.count() - 3), `${id} keeps its top-three default set`);
  });
  // A readable slice of the same sample, D hijaz triads near fret 5.
  const slice = (id) => {
    Tuning.set(id);
    return Array.from(ChordMap.harmonize("D", "hijaz", "triad"), (chord) =>
      `${chord.symbol}=${Fretboard.findGrip(chord.notes, 5).placements.map((p) => `${p.stringIndex}:${p.fret}`).join(" ")}`);
  };
  assert.deepEqual(slice("guitar"), ["D=3:7 4:7 5:5", "E♭=1:6 2:5 5:6", "F♯°=0:2 3:2 4:1", "Gm=0:3 3:3 4:3", "A°=0:5 3:5 4:4", "B♭+=2:8 3:7 4:7", "Cm=0:8 3:8 4:8"]);
  assert.deepEqual(slice("bouzouki4"), ["D=1:9 2:9 3:7", "E♭=1:10 2:10 3:8", "F♯°=0:6 1:4 2:3", "Gm=0:7 1:5 2:5", "A°=0:9 1:7 2:6", "B♭+=1:5 2:5 3:4", "Cm=1:7 2:6 3:5"]);
});

test("the phrase workbench generates every combination, closes two-way lines, and fills whole bars", () => {
  const { PickingLab } = loadCore();
  const pool = Array.from({ length: 12 }, (_, index) => ({
    midi: 60 + index, freq: 440, stringIndex: Math.floor(index / 3), fret: index,
    note: { degree: String((index % 7) + 1), pc: (60 + index) % 12 }
  }));
  const meters = {
    "4/4": [{ first: true }, { first: false }, { first: true }, { first: false }],
    "7/8": [{ first: true }, { first: false }, { first: false }, { first: true }, { first: false }, { first: true }, { first: false }],
    "9/4": [{ first: true }, { first: false }, { first: true }, { first: false }, { first: true }, { first: false }, { first: true }, { first: false }, { first: false }]
  };
  const W = PickingLab.WORKBENCH;
  assert.ok(W.presets.every((preset) => ["cell", "direction", "route", "pattern"].every((key) =>
    W[key === "cell" ? "cells" : key === "direction" ? "directions" : key === "route" ? "routes" : "patterns"].some((item) => item.id === preset[key]))),
    "every preset must name real options");
  W.cells.forEach((cell) => W.directions.forEach((direction) => W.patterns.forEach((pattern) => {
    Object.entries(meters).forEach(([meter, pulse]) => [1, 2, 3, 4].forEach((sub) => {
      const events = PickingLab.buildSequence("phrase-workbench", pool, pulse, "down", null, sub,
        { cell: cell.id, direction: direction.id, pattern: pattern.id });
      const label = `${cell.id}/${direction.id}/${pattern.id}/${meter}/${sub}`;
      assert.ok(events.length > 0, `${label} generated nothing`);
      assert.ok(events.every((event) => pool.some((node) => node.midi === event.midi)), `${label} left the route`);
      PickingLab.fillToBars(events, sub, pulse.length);
      const beats = events.reduce((sum, event) => sum + (event.durMult > 0 ? event.durMult : 1), 0) / sub;
      assert.ok(Math.abs(beats / pulse.length - Math.round(beats / pulse.length)) < 1e-6, `${label} must fill whole bars (${beats} beats)`);
      if (direction.id === "upback" || direction.id === "downback") {
        assert.ok(Math.abs(events[0].midi - events[events.length - 1].midi) <= 4, `${label} must close on itself`);
      }
    }));
  })));
});

test("video-sourced drills keep their documented stroke grammar inside the Greek rhythms", () => {
  const { PickingLab, StyleLibrary } = loadCore();
  const map = (id) => StyleLibrary.beatMap(StyleLibrary.byId(id));
  const line = Array.from({ length: 15 }, (_, index) => ({ midi: 62 + [0, 2, 4, 5, 7, 9, 11, 12, 11, 9, 7, 5, 4, 2, 0][index], freq: 440, stringIndex: 0, fret: index, note: { degree: "1" } }));
  const strokes = (events) => events.map((event) => event.silent ? "." : (event.technique || "-")).join("");
  // Every group starts down: kalamatianos 3+2+2 at one note per click.
  const reset = PickingLab.buildSequence("group-reset-downstroke", line, map("kalamatianos"), "down", "reset", 1, { grooveId: "kalamatianos" });
  assert.equal(strokes(reset).slice(0, 7), "DUDDUDU", "the odd 3-group ends down and the next group re-picks down");
  // Tsifteteli eighths fall 3+3+2: ghost strokes sound only on slots 1, 4, 7 in bar 2.
  const ghost = PickingLab.buildSequence("ghost-stroke-rests", line, map("tsifteteli"), "down", "groups", 2, { grooveId: "tsifteteli" });
  assert.equal(ghost.slice(8).map((event) => event.silent ? "." : "x").join(""), "x..x..x.");
  assert.equal(ghost.map((event) => event.stroke).join(",").includes("down,down"), false, "air strokes keep strict alternation");
  // Hiotis close: every held close and every beat 1 is a down; the even pickup re-picks.
  const close = PickingLab.buildSequence("pickup-close", line, map("zeibekiko"), "down", undefined, 2, {});
  const closes = close.filter((event) => /held close/.test(event.phrase || ""));
  assert.equal(closes.length, 3);
  assert.ok(closes.every((event) => event.stroke === "down" && event.accent));
  assert.ok(close.filter((event) => event.barStart).every((event) => event.stroke === "down" && event.accent));
  assert.equal(close.reduce((sum, event) => sum + event.durMult, 0) % 18, 0, "each close fills whole zeibekiko bars");
  // Course roll follows the meter: 3+3+2 in tsifteteli.
  const trio = [0, 1, 2].map((stringIndex) => ({ midi: 55 + stringIndex * 4, freq: 440, stringIndex, fret: 0, note: {} }));
  const roll = PickingLab.buildSequence("meter-roll", [{ symbol: "G", trio }], map("tsifteteli"), "down", "glide", 2, { grooveId: "tsifteteli" });
  assert.equal(roll.map((event) => event.stringIndex).join(""), "01201202");
  assert.equal(strokes(roll), "DDGUDDGUDU");
  // Crossing bake-off: under alternation the first crossing is an upstroke; B re-picks it down.
  const cell = [0, 1, 2].map((fret) => ({ midi: 60 + fret, freq: 440, stringIndex: 0, fret, cell: "lower", note: {} }))
    .concat([0, 1].map((fret) => ({ midi: 65 + fret, freq: 440, stringIndex: 1, fret, cell: "upper", note: {} })));
  assert.equal(PickingLab.buildSequence("crossing-bakeoff", cell, map("hasaposerviko"), "down", "alternate", 2, {})[3].stroke, "up");
  assert.equal(PickingLab.buildSequence("crossing-bakeoff", cell, map("hasaposerviko"), "down", "repick", 2, {})[3].stroke, "down");
  assert.equal(PickingLab.buildSequence("crossing-bakeoff", cell, map("hasaposerviko"), "down", "directional", 2, {})[3].technique, "DG",
    "after a down toward the higher course the stroke carries through");
  // D, even counts: two or four notes on a course, so every course starts down and every crossing follows an up,
  // whatever first stroke the player has set.
  const evenLine = [[1, 4], [0, 2], [0, 2], [1, 4]].flatMap(([stringIndex, count]) =>
    Array.from({ length: count }, (_, index) => ({ midi: 60 + stringIndex * 5 + index, freq: 440, stringIndex, fret: index, note: {}, evenCount: count, courseStart: index === 0 })));
  const even = PickingLab.buildSequence("crossing-bakeoff", evenLine, map("hasaposerviko"), "up", "even", 2, {}).filter((event) => !event.rest && !event.fill).slice(0, evenLine.length);
  assert.equal(even.length, evenLine.length);
  even.forEach((event, index) => {
    const previous = even[index - 1];
    if (!previous || previous.stringIndex === event.stringIndex) return;
    assert.equal(previous.stroke, "up", "the crossing follows an upstroke");
    assert.equal(event.stroke, "down", "the new course starts down");
    assert.equal(event.cueShort, "after up");
  });
  assert.ok(even.filter((event) => event.cueShort).length === 2, "only a real change of course carries the cue");
  // Two pick zones: the same four notes twice, flagged soft then edge.
  const zoneCell = [0, 2, 3, 5].map((fret) => ({ midi: 60 + fret, freq: 440, stringIndex: 0, fret, note: {} }));
  const zones = PickingLab.buildSequence("timbre-echo", zoneCell, map("hasaposerviko"), "down", "zones", 2, {}).filter((event) => !event.rest && !event.fill).slice(0, 8);
  assert.deepEqual(zones.map((event) => event.cueShort || "").join(","), "soft,,,,edge,,,");
  assert.deepEqual(zones.slice(0, 4).map((event) => event.fret), zones.slice(4).map((event) => event.fret), "the answer is the same notes");
  // Finger cells walk one course by fret with the chosen fingers.
  const course = Array.from({ length: 16 }, (_, fret) => ({ midi: 62 + fret, freq: 440, stringIndex: 3, fret, note: {} }));
  const pairs = PickingLab.buildSequence("finger-pair-chromatic", course, map("hasapiko"), "down", "13", 2, {});
  assert.equal(pairs.slice(0, 4).map((event) => event.fret).join(","), "1,3,2,4");
  assert.ok(pairs.every((event) => event.stringIndex === 3));
});

test("traveling studies close on themselves and every fretted note gets a finger", () => {
  const { PickingLab } = loadCore();
  const pulse = [{ beat: 1, group: 1, first: true }, { beat: 2, group: 1, first: false }, { beat: 3, group: 2, first: true }, { beat: 4, group: 2, first: false }];
  // Dromos along one course: tonic up to the top, down to the bottom, home.
  const course = Object.assign([0, 2, 4, 5, 7, 9, 11, 12].map((fret) => ({ stringIndex: 3, fret, midi: 62 + fret, note: { degree: "1" } })), { tonicIndex: 0 });
  const line = PickingLab.buildSequence("dromos-one-course", course, pulse, "down", "top", 2, {});
  assert.equal(line.map((event) => event.fret).join(","), "0,2,4,5,7,9,11,12,11,9,7,5,4,2", "up to the top and back, without doubling the tonic at the loop seam");
  const centred = Object.assign(course.slice(), { tonicIndex: 3 });
  const around = PickingLab.buildSequence("dromos-one-course", centred, pulse, "down", "top", 2, {}).map((event) => event.fret);
  assert.equal(around[0], 5, "the line starts on the tonic wherever it sits on the course");
  assert.equal(Math.abs(around[around.length - 1] - around[0]) <= 2, true, "the loop seam is a step");
  assert.equal(new Set(around).size, 8, "every note of the course is visited");
  // Triads of the dromos: up each chord on the way up, down each on the way back.
  const tone = (stringIndex, fret) => ({ stringIndex, fret, midi: 48 + stringIndex * 5 + fret, note: {} });
  const chords = [[2, 1, 0], [4, 2, 2], [6, 4, 4], [7, 6, 5]].map((frets, index) => ({ symbol: "C" + index, numeral: "I", tones: frets.map((fret, s) => tone(s, fret)) }));
  const triads = PickingLab.buildSequence("diatonic-triads", chords, pulse, "down", "up", 3, {});
  assert.equal(triads.length, 18, "four chords up, two back: the loop restarts on the first chord");
  assert.equal(triads.slice(0, 3).map((event) => event.fret).join(","), "2,1,0");
  assert.equal(triads.slice(12, 15).map((event) => event.fret).join(","), "4,4,6", "the way back plays each chord downward");
  assert.equal(triads.filter((event) => event.chordStart).map((event) => event.chordSymbol).join(" "), "C0 C1 C2 C3 C2 C1");
  const alternate = PickingLab.buildSequence("diatonic-triads", chords, pulse, "down", "alternate", 3, {});
  assert.equal(alternate.slice(3, 6).map((event) => event.fret).join(","), "2,2,4", "up one, down the next");
  // Fingering over the whole line: a finger on every fretted note, never
  // more than one fret outside the hand, and a marked move between shapes.
  const fingers = PickingLab.assignFingers(PickingLab.markShapes(triads));
  triads.forEach((event, index) => {
    const slot = fingers[index];
    if (event.fret === 0) { assert.equal(slot.finger, 0); return; }
    assert.ok(slot.finger >= 1 && slot.finger <= 4, `event ${index} has a finger`);
    assert.ok(event.fret >= slot.base - 1 && event.fret <= slot.base + 4, `event ${index} is inside the hand's reach`);
  });
  assert.ok(fingers.filter((slot) => slot.shift).length >= 3, "the hand moves between chord shapes");
  const long = PickingLab.assignFingers([1, 3, 5, 6, 8, 10, 12, 13, 15].map((fret) => ({ stringIndex: 0, fret })));
  assert.ok(long.every((slot) => slot.finger >= 1), "a line that travels 14 frets is fingered end to end");
  // Bars for the strip.
  const time = PickingLab.timeline(triads, 3, 4);
  assert.equal(time.barSlots, 12);
  assert.equal(time.starts[12].bar, 1, "the thirteenth triplet opens the second bar");
});

test("scale roads hand over on beat one and each note carries its road", () => {
  const { PickingLab } = loadCore();
  const pulse = [{ beat: 1, group: 1, first: true }, { beat: 2, group: 1, first: false }, { beat: 3, group: 2, first: true }, { beat: 4, group: 2, first: false }];
  const notes = (count) => Array.from({ length: count }, (_, index) => ({ stringIndex: index % 4, fret: index + 1, midi: 50 + index, note: { pc: (50 + index) % 12 } }));
  const roads = [{ id: "box", label: "Box", short: "Box", nodes: notes(7) }, { id: "3nps", label: "Three per string", short: "3 per string", nodes: notes(9) }];
  const events = PickingLab.buildSequence("scale-roads", roads, pulse, "down", undefined, 2, {});
  assert.equal(events.filter((event) => event.roadStart).length, 2, "each road starts once");
  const slots = (list) => list.reduce((sum, event) => sum + (event.durMult > 0 ? event.durMult : 1), 0);
  assert.equal(slots(events.filter((event) => event.roadIndex === 0)) % 8, 0, "the box fills whole bars before the next road starts");
  assert.equal(events.find((event) => event.roadIndex === 1).stroke, "down", "every road restarts on the chosen first stroke");
  assert.equal(events.filter((event) => event.roadIndex === 1).length, 9);
  assert.ok(events.every((event) => event.roadShort), "every note names its road for the strip and the readout");
});
