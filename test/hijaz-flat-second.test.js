import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { PROGRESSIONS as API_PROGRESSIONS } from "../api/_lib/validation.js";

// The chord on the flat 2nd of Hijaz. Christos Zotos plays a four-note
// diminished chord and calls a major chord wrong (Sarakatsianos 2011, PDF
// p. 37); Dimitris Mystakidis lists the major chord (Skotis 2008, PDF p. 39).
// The Chords page reports both from js/chord-practice.js. These tests hold the
// older pages (Harmony matrix, Changes gym, Analyze) to the same report.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
function load(files) {
  const window = {};
  const context = vm.createContext({ console, window });
  for (const file of files) vm.runInContext(read(file), context, { filename: file });
  return window;
}
const win = load(["js/tuning.js", "js/modes.js", "js/scale-library.js", "js/chord-map.js", "js/chord-path.js", "js/analysis.js",
  "js/chord-shapes.js", "js/chord-practice.js", "js/scale-chords.js"]);
const { Modes, ChordMap, ChordPath, AnalysisEngine, ChordPractice: CP, ScaleChords: SC, ScaleLibrary: SL } = win;

const HIJAZ = Modes.PROGRESSIONS.hijaz;
const onFlat2 = HIJAZ.filter((p) => p.chords.some(([offset]) => offset === 1));
const symbols = (id) => Modes.buildProgression("D", "hijaz", id).chords.map((c) => c.symbol).join(" ");
// Values built inside the vm context belong to another realm: copy before deepEqual.
const plain = (value) => JSON.parse(JSON.stringify(value));
const eq = (actual, expected, message) => assert.deepEqual(plain(actual), plain(expected), message);
const printed = (teacher) => CP.SETS.hijaz.find((s) => s.teacher === teacher);

test("every Hijaz route with a chord on the flat 2nd says whose chord it is", () => {
  eq(onFlat2.map((p) => p.id), ["I-bII-I", "I-biidim7-I", "bII-I"]);
  for (const p of onFlat2) {
    assert.ok(CP.TEACHERS[p.teacher], `${p.id} names a teacher from ChordPractice.TEACHERS`);
    assert.ok(CP.SOURCES[p.source], `${p.id} names a source from ChordPractice.SOURCES`);
    const set = printed(p.teacher);
    assert.equal(set.source, p.source, `${p.id} cites the source that reports ${p.teacher}`);
    // The chord in the route is the chord that teacher is reported to play there.
    const [, quality] = p.chords.find(([offset]) => offset === 1);
    assert.equal(SC.QUALITY_TO_TYPE[quality], set.chords.find((c) => c.semis === 1).type, `${p.id} uses ${p.teacher}'s chord`);
    assert.ok(p.why.includes(CP.TEACHERS[p.teacher]), `${p.id} names ${CP.TEACHERS[p.teacher]} to the player`);
  }
  // Routes that stay off the flat 2nd make no teacher claim.
  assert.ok(HIJAZ.filter((p) => !onFlat2.includes(p)).every((p) => !p.teacher && !p.source));
});

test("the major chord is Mystakidis's, with Zotos's objection beside it", () => {
  const major = HIJAZ.find((p) => p.id === "I-bII-I");
  assert.equal(major.label, "I – ♭II – I");
  assert.equal(major.teacher, "mystakidis");
  assert.equal(major.tag, "Mystakidis");
  assert.equal(symbols("I-bII-I"), "D E♭ D");
  assert.match(major.why, /bouzouki practice/);
  assert.match(major.why, /Christos Zotos calls a major chord there wrong/);
  const cadence = HIJAZ.find((p) => p.id === "bII-I");
  assert.equal(cadence.teacher, "mystakidis");
  assert.match(cadence.why, /Christos Zotos calls that chord wrong/);
  // Zotos's own cadence, as the Chords page prints it: the minor chord on the flat 7th to the tonic.
  eq(printed("zotos").cadence.map((c) => [c.semis, c.type]), [[10, "min"], [0, "maj"]]);
  assert.match(cadence.why, /his cadence is ♭vii to I/);
  // The old unattributed claims are gone.
  for (const p of HIJAZ) {
    assert.doesNotMatch(p.why, /signature|If you play one Hijaz move/i, `${p.id} makes no unnamed claim`);
    assert.doesNotMatch(p.why + p.label + p.tag, /—/, `${p.id} has no em dash`);
  }
  assert.ok(onFlat2.every((p) => p.tag !== "core"), "no route on the disputed chord is tagged core");
});

test("Zotos's four-note diminished chord sits beside it as his", () => {
  assert.equal(HIJAZ[0].id, "I-bII-I");
  assert.equal(HIJAZ[1].id, "I-biidim7-I", "the two versions are neighbours in every list");
  const zotos = HIJAZ[1];
  assert.equal(zotos.label, "I – ♭ii°7 – I");
  assert.equal(zotos.teacher, "zotos");
  assert.equal(zotos.tag, "Zotos");
  assert.equal(zotos.group, HIJAZ[0].group);
  assert.match(zotos.why, /four-note diminished chord/);
  assert.equal(symbols("I-biidim7-I"), "D E♭°7 D");
  const chord = Modes.buildProgression("D", "hijaz", "I-biidim7-I").chords[1];
  assert.equal(chord.degreeLabel, "♭ii°7");
  assert.equal(chord.fn, "♭ii");
  // Four notes, all of them notes of D Hijaz, named as the scale names them.
  eq(chord.notes.map((n) => n.name), ["E♭", "F♯", "A", "C"]);
  // The same chord the Chords page shows on that degree.
  const ladder = SC.ladder({ id: "hijaz", rootPc: 2, acc: "flat", offsets: Array.from(SL.get("hijaz").offsets) });
  const taught = SC.pick(ladder.steps[1], "chord");
  assert.equal(taught.symbol, chord.symbol);
  assert.equal(taught.roman, chord.degreeLabel);
  assert.equal(taught.who, "zotos");
  for (const tonic of Modes.TONICS) {
    const pcs = new Set(Modes.scaleOf(tonic, "hijaz").map((n) => n.pc));
    const built = Modes.buildProgression(tonic, "hijaz", "I-biidim7-I").chords[1];
    assert.equal(built.notes.length, 4);
    assert.ok(built.notes.every((n) => pcs.has(n.pc)), `${tonic}: every note of ${built.symbol} is in the scale`);
    assert.ok(built.notes.every((n) => Modes.parseName(n.name).pc === n.pc), `${tonic}: ${built.symbol} is spelled as it sounds`);
  }
});

test("the Harmony matrix keeps Zotos's chord at four notes and names both teachers on the cell", () => {
  const zotos = HIJAZ.find((p) => p.id === "I-biidim7-I");
  for (const depth of ["triad", "seventh"]) {
    const chords = ChordPath.progressionChords("D", "hijaz", zotos, depth);
    assert.equal(chords.map((c) => c.symbol).join(" "), "D E♭°7 D", `${depth} depth`);
    assert.equal(chords[1].notes.length, 4);
  }
  // Routes that are not reported from a teacher still thin to triads.
  const major = ChordPath.progressionChords("D", "major", Modes.PROGRESSIONS.major[0], "triad");
  assert.equal(major.map((c) => c.symbol).join(" "), "Em A D");
  const cell = ChordMap.harmonize("D", "hijaz")[1];
  assert.equal(cell.symbol, "E♭");
  assert.equal(cell.roman, "♭II");
  assert.ok(cell.practiceNote.includes(CP.TEACHERS.mystakidis) && cell.practiceNote.includes(CP.TEACHERS.zotos));
  eq(cell.prominence.variants.map((v) => v.symbol), ["E♭", "E♭°7"]);
  eq(Array.from(cell.prominence.mapIds), ["I-bII-I", "I-biidim7-I", "bII-I"]);
  // From the tonic the path offers both chords, each from its own route.
  const next = ChordPath.successors("D", "hijaz", ChordMap.harmonize("D", "hijaz")[0], "triad");
  const bySymbol = Object.fromEntries(next.map((item) => [item.chord.symbol, item.maps.map((m) => m.id)]));
  eq(bySymbol["E♭"], ["I-bII-I"]);
  eq(bySymbol["E♭°7"], ["I-biidim7-I"]);
});

test("Analyze writes Hijaz numerals as the Chords page does", () => {
  const ladder = SC.ladder({ id: "hijaz", rootPc: 2, acc: "flat", offsets: Array.from(SL.get("hijaz").offsets) });
  const chordsPage = Array.from(ladder.steps, (s) => SC.pick(s, "chord").roman);
  eq(chordsPage, ["I", "♭ii°7", "iii°", "iv", "v°", "♭VI+", "♭vii"]);
  eq(AnalysisEngine.MODE_DEGREES.hijaz.map(([, label]) => label), chordsPage);
  eq(AnalysisEngine.MODE_DEGREES.hijaz.map(([offset]) => offset), Array.from(SL.get("hijaz").offsets));

  const records = (text) => AnalysisEngine.analyzeProgression(text, { tonic: "D", modeId: "hijaz" }).records;
  eq(records("D E♭°7 F♯° Gm A° B♭+ Cm D").map((r) => r.label), ["I", "♭ii°7", "iii°", "iv", "v°", "♭VI+", "♭vii", "I"]);
  // A major chord on the flat 2nd is Mystakidis's chord, so it keeps the capital.
  eq(records("D E♭ Gm Cm D").map((r) => r.label), ["I", "♭II", "iv", "♭vii", "I"]);
  assert.equal(records("D E♭dim D")[1].label, "♭ii°");
  const zotos = records("D E♭°7 D")[1];
  eq(zotos.tones.map((t) => t.pc), [3, 6, 9, 0], "the diminished chord is read with its four notes");
  for (const text of ["D E♭ D", "D E♭°7 D"]) {
    const note = records(text)[1].notes.find((n) => n.type === "hijaz-bII");
    assert.ok(note, `${text} carries the note`);
    assert.ok(note.detail.includes(CP.TEACHERS.mystakidis) && note.detail.includes(CP.TEACHERS.zotos), "both teachers are named");
    assert.doesNotMatch(note.title + note.detail, /defining colour|tension|—/);
  }
  // The minor chord on the flat 7th still reads as a modal return home.
  const back = records("D Gm Cm D")[2];
  assert.equal(back.label, "♭vii");
  assert.equal(back.notes.find((n) => n.type === "modal-return").title, "Modal ♭vii → home");
  // Other modes keep their labels.
  const minor = AnalysisEngine.analyzeProgression("Dm C Dm", { tonic: "D", modeId: "minor" }).records[1];
  assert.equal(minor.label, "♭VII");
  assert.equal(minor.notes.find((n) => n.type === "modal-return").title, "Modal ♭VII → home");
});

test("the Hijaz route labels write the minor chord on the flat 7th in lower case", () => {
  const long = HIJAZ.find((p) => p.id === "I-iv-bVII-I");
  assert.equal(long.label, "I – iv – ♭vii – I");
  assert.equal(symbols("I-iv-bVII-I"), "D Gm Cm D");
  eq(Modes.buildProgression("D", "hijaz", "I-iv-bVII-I").chords.map((c) => c.fn), ["I", "iv", "♭vii", "I"]);
});

test("the coach API accepts every Hijaz route the app offers", () => {
  eq(Array.from(API_PROGRESSIONS.hijaz), HIJAZ.map((p) => p.id));
});
