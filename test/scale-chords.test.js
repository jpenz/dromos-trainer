import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

function load(files) {
  const window = {};
  const context = vm.createContext({ console, window });
  for (const file of files) vm.runInContext(read(file), context, { filename: file });
  return window;
}
const win = load(["js/tuning.js", "js/scale-library.js", "js/chord-shapes.js", "js/chord-practice.js", "js/scale-chords.js"]);
const SC = win.ScaleChords;
const SL = win.ScaleLibrary;
const CS = win.ChordShapes;
const CP = win.ChordPractice;

const ladderOf = (id, rootPc, acc) => SC.ladder({ id, rootPc, acc: acc || "sharp", offsets: Array.from(SL.get(id).offsets) });
const at = (L, depth) => Array.from(L.steps, (s) => SC.pick(s, depth));
const symbols = (L, depth) => at(L, depth).map((c) => c.symbol + (c.type === "root" ? " root" : ""));
const romans = (L, depth) => at(L, depth).map((c) => c.roman);

test("numerals carry the degree's accidental, the chord's case and its mark", () => {
  assert.equal(SC.numeral("1", "maj"), "I");
  assert.equal(SC.numeral("4", "min"), "iv");
  assert.equal(SC.numeral("♭7", "maj"), "♭VII");
  assert.equal(SC.numeral("♭2", "dim7"), "♭ii°7");
  assert.equal(SC.numeral("5", "dom7"), "V7");
  assert.equal(SC.numeral("5", "five"), "V5");
  assert.equal(SC.numeral("♯4", "dim"), "♯iv°");
  assert.equal(SC.numeral("5", "root"), "V");
  assert.equal(SC.numeral("9", "maj"), "");
});

test("a seven-note scale stacks in thirds: the major scale gives I ii iii IV V vi vii°", () => {
  const L = ladderOf("ionian", 0, "sharp");
  assert.deepEqual(romans(L, "chord"), ["I", "ii", "iii", "IV", "V", "vi", "vii°"]);
  assert.deepEqual(symbols(L, "chord"), ["C", "Dm", "Em", "F", "G", "Am", "B°"]);
  assert.deepEqual(symbols(L, "seventh"), ["Cmaj7", "Dm7", "Em7", "Fmaj7", "G7", "Am7", "Bm7♭5"]);
  assert.ok(at(L, "chord").every((c) => c.fits && c.from === "stacked"));
});

test("every degree can be played as its root alone, and as root and 5th", () => {
  const L = ladderOf("ionian", 2, "sharp");
  assert.deepEqual(symbols(L, "root"), ["D root", "E root", "F♯ root", "G root", "A root", "B root", "C♯ root"]);
  assert.deepEqual(romans(L, "root"), ["I", "II", "III", "IV", "V", "VI", "VII"]);
  const fives = at(L, "five");
  assert.deepEqual(fives.map((c) => c.symbol), ["D5", "E5", "F♯5", "G5", "A5", "B5", "C♯5"]);
  // The 5th above the 7th degree is not a note of the scale, and it says so.
  assert.equal(fives[6].fits, false);
  assert.deepEqual(Array.from(fives[6].outside), ["G♯"]);
  assert.ok(fives.slice(0, 6).every((c) => c.fits));
});

test("the minor pentatonic 1 ♭3 4 5 ♭7 without a teacher: only chords its own notes make", () => {
  const L = SC.ladder({ id: "", rootPc: 0, acc: "flat", offsets: [0, 3, 5, 7, 10] });
  assert.deepEqual(Array.from(L.steps, (s) => s.degree), ["1", "♭3", "4", "5", "♭7"]);
  // Cm and E♭ are whole; F and B♭ have a root and 5th; G has only its root.
  assert.deepEqual(symbols(L, "chord"), ["Cm", "E♭", "F5", "G root", "B♭5"]);
  assert.deepEqual(romans(L, "chord"), ["i", "♭III", "IV5", "V", "♭VII5"]);
  assert.equal(SC.pick(L.steps[0], "seventh").symbol, "Cm7");
  assert.ok(at(L, "chord").every((c) => c.fits));
  assert.equal(SC.pick(L.steps[3], "chord").fellBack, true);
  assert.equal(L.teacher, "");
});

test("the miroloi scale 1 2 4 5 6 without a teacher", () => {
  const L = SC.ladder({ id: "", rootPc: 0, acc: "sharp", offsets: [0, 2, 5, 7, 9] });
  assert.deepEqual(Array.from(L.steps, (s) => s.degree), ["1", "2", "4", "5", "6"]);
  // No 3rd on the tonic or the 5th: root and 5th there, whole chords on 2 and 4.
  assert.deepEqual(symbols(L, "chord"), ["C5", "Dm", "F", "G5", "A root"]);
});

test("pick() never returns nothing and falls back one depth at a time", () => {
  const L = ladderOf("whole_tone", 0, "sharp");
  for (const step of L.steps) {
    for (const d of SC.DEPTHS) {
      const c = SC.pick(step, d.id);
      assert.ok(c && CS.type(c.type), d.id);
      assert.equal(c.fellBack, c.depth !== d.id);
    }
    // Asking for root and 5th gives it even when the 5th is outside the scale.
    assert.equal(SC.pick(step, "five").type, "five");
    assert.equal(SC.pick(step, "five").fits, false);
    assert.equal(SC.pick(step, "chord").type, "aug");
  }
  assert.equal(SC.pick(null, "chord"), null);
});

test("ladder() refuses what is not a scale", () => {
  assert.equal(SC.ladder(null), null);
  assert.equal(SC.ladder({ rootPc: 0, offsets: [] }), null);
  assert.equal(SC.ladder({ rootPc: 0, offsets: [2, 4] }), null);
  assert.equal(SC.ladder({ rootPc: 0, offsets: "0,4,7" }), null);
});

test("a teacher's chord wins its degree and says whose it is", () => {
  const L = ladderOf("hijaz", 0, "flat");
  assert.equal(L.teacher, "zotos");
  const chord = at(L, "chord");
  // Zotos: a four-note diminished chord on the flat 2nd, never D♭ major.
  assert.equal(chord[1].symbol, "D♭°7");
  assert.equal(chord[1].from, "teacher");
  assert.equal(chord[1].who, "zotos");
  assert.deepEqual(Array.from(L.steps).filter((s) => s.main).map((s) => s.degree), ["1", "♭2", "4", "♭7"]);
  // Mystakidis's D♭ major is offered beside it, under his name.
  const extra = L.extras.find((e) => e.symbol === "D♭");
  assert.ok(extra && extra.who === "mystakidis" && extra.roman === "♭II");
});

test("Zotos's printed row fills the degrees between his main chords", () => {
  // C minor pentatonic, under either library name: Cm7 E♭ Fm Gm B♭, main chords I and ♭VII.
  for (const id of ["epirus_penta_minor", "minor_pentatonic"]) {
    const L = ladderOf(id, 0, "flat");
    assert.deepEqual(symbols(L, "chord"), ["Cm7", "E♭", "Fm", "Gm", "B♭"], id);
    assert.deepEqual(Array.from(L.steps).filter((s) => s.main).map((s) => s.degree), ["1", "♭7"], id);
    // Notes he adds that the five-note scale does not have are named, spelled from the chord.
    assert.deepEqual(Array.from(SC.pick(L.steps[2], "chord").outside), ["A♭"]);
    assert.deepEqual(Array.from(SC.pick(L.steps[4], "chord").outside), ["D"]);
    // His cadence chord, G major, is not on the ladder, so it is an extra.
    const cadence = L.extras.find((e) => e.symbol === "G");
    assert.ok(cadence && cadence.who === "zotos" && cadence.why === "cadence" && cadence.roman === "V");
  }
  // Neveser from A: Am and E are his two main chords.
  const N = ladderOf("neveser", 9, "sharp");
  assert.equal(N.teacher, "zotos");
  assert.deepEqual(Array.from(N.steps).filter((s) => s.main).map((s) => SC.pick(s, "chord").symbol), ["Am", "E"]);
  // A 7th never contradicts his triad: his major IV in the minor stays major.
  const M = ladderOf("natural_minor", 9, "sharp");
  assert.equal(SC.pick(M.steps[3], "chord").symbol, "D");
  assert.equal(SC.pick(M.steps[3], "seventh").symbol, "D");
  assert.equal(SC.pick(M.steps[3], "seventh").fellBack, true);
});

test("the miroloi: the laouto holds the tonic; no teacher is named", () => {
  const L = ladderOf("miroloi", 0, "sharp");
  assert.equal(L.teacher, "ison");
  const tonic = SC.pick(L.steps[0], "chord");
  assert.equal(tonic.type, "root");
  assert.equal(tonic.from, "teacher");
  assert.deepEqual(symbols(L, "chord"), ["C root", "Dm", "F", "G5", "A root"]);
  // The chord a tone below the tonic, as Parakalamos players use it today.
  assert.deepEqual(Array.from(L.extras, (e) => e.symbol + " " + e.who), ["B♭ parakalamos"]);
  // Root only never shows up as an extra chord.
  assert.ok(Array.from(L.extras).every((e) => e.type !== "root"));
});

test("every library scale gives a ladder whose chords the grip engine can hold", () => {
  const laouto = win.Tuning.TUNINGS ? win.Tuning.TUNINGS.find((t) => t.id === "laouto4") : null;
  for (const entry of SL.SCALES) {
    for (const rootPc of [0, 2, 9]) {
      const L = SC.ladder({ id: entry.id, rootPc, acc: "flat", offsets: Array.from(entry.offsets) });
      assert.ok(L && L.steps.length === entry.offsets.length, entry.id);
      for (const step of L.steps) {
        for (const d of SC.DEPTHS) {
          const c = SC.pick(step, d.id);
          assert.ok(CS.type(c.type), entry.id + " " + d.id);
          assert.equal(c.rootPc, (rootPc + step.semis) % 12, entry.id);
          assert.ok(c.roman.length > 0, entry.id + " numeral");
          assert.ok(c.fits === (c.outside.length === 0));
        }
      }
      for (const e of L.extras) assert.ok(CS.type(e.type) && CP.TEACHERS[e.who], entry.id + " extra");
    }
  }
  if (laouto) {
    const L = ladderOf("rast", 2, "sharp");
    for (const step of L.steps) assert.ok(CS.shapes(laouto, step.rootPc, "root").length >= 1);
  }
});

test("the root alone is a grip: one note, or the same note on two courses", () => {
  const laouto = { id: "laouto4", open: [48, 43, 50, 57], octaves: [60, 55, 62, null], frets: 20, scale: 710 };
  const list = CS.shapes(laouto, 7, "root");
  assert.ok(list.length >= 2);
  // G: the open G course is the lowest note of the instrument.
  const open = list.find((g) => g.id === "x-0-x-x");
  assert.ok(open && open.bass.midi === 43 && open.zone === "open" && open.inversionName === "Root only");
  assert.ok(list.every((g) => g.notes.every((n) => n.role === "R")));
  assert.equal(CS.symbolOf("G", "root"), "G");
  assert.equal(CS.nameOf("G", "root"), "G root only");
  assert.deepEqual(Array.from(CS.spell("G", "root")), ["G"]);
});

test("the module is wired into the page, the worker and the syntax check", () => {
  const html = read("index.html");
  assert.match(html, /<script src="js\/scale-chords\.js\?v=\d+"><\/script>/);
  assert.ok(html.indexOf('src="js/scale-chords.js') > html.indexOf('src="js/chord-practice.js'));
  assert.ok(html.indexOf('src="js/scale-chords.js') < html.indexOf('src="js/chords-page.js'));
  assert.match(read("sw.js"), /"\.\/js\/scale-chords\.js\?v=\d+"/);
  assert.match(read("package.json"), /node --check js\/scale-chords\.js/);
  assert.doesNotMatch(read("js/scale-chords.js"), /document\.|#[0-9a-fA-F]{6}\b|rgba?\(/);
});
