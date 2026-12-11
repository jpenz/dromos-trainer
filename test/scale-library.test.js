import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadLibrary() {
  const context = vm.createContext({ console, window: {} });
  const file = "js/scale-library.js";
  vm.runInContext(readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  return context.window.ScaleLibrary;
}

// The module runs in its own vm realm; clone results so deepStrictEqual
// compares plain arrays and objects from this realm.
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const lib = loadLibrary();
const L = Object.fromEntries(Object.entries(lib).map(([k, v]) =>
  [k, typeof v === "function" ? (...args) => clone(v(...args)) : clone(v)]));
const ROOTS = ["C", "C♯", "D♭", "D", "D♯", "E♭", "E", "F", "F♯", "G♭", "G", "G♯", "A♭", "A", "A♯", "B♭", "B"];
const strip = (list) => list.map((c) => c.roman);

test("every catalogue entry is well formed and ids are unique", () => {
  const ids = L.SCALES.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, "ids are unique");
  const familyIds = L.families().map((f) => f.id);
  assert.deepEqual(familyIds, ["dromos", "epirus", "western"]);
  assert.deepEqual(L.families().map((f) => f.label), ["Greek dromoi", "Epirus", "Western"]);
  let lastFamily = 0;
  for (const s of L.SCALES) {
    assert.equal(typeof s.id, "string");
    assert.ok(s.name.length > 0 && s.name.length <= 40, s.id + " name");
    assert.ok(/[Ͱ-Ͽ]/.test(s.greek), s.id + " greek name in Greek script");
    assert.ok(familyIds.includes(s.family), s.id + " family");
    const fi = familyIds.indexOf(s.family);
    assert.ok(fi >= lastFamily, s.id + " catalogue is ordered by family");
    lastFamily = fi;
    for (const list of [s.offsets, s.descending].filter(Boolean)) {
      assert.equal(list[0], 0, s.id + " starts at 0");
      list.forEach((v, i) => {
        assert.ok(Number.isInteger(v) && v >= 0 && v < 12, s.id + " offset range");
        if (i) assert.ok(v > list[i - 1], s.id + " strictly rising");
      });
    }
    assert.ok(s.descending === null || Array.isArray(s.descending));
    assert.equal(typeof s.note, "string");
    assert.ok(!/[—–]/.test(s.note), s.id + " note has no em or en dash");
    assert.equal(typeof s.disputed, "boolean");
    assert.ok(s.sources.length > 0, s.id + " has a source");
    s.sources.forEach((src) => {
      assert.ok(/^https:\/\//.test(src.url), s.id + " source url");
      assert.ok(src.type.length > 0, s.id + " source type");
    });
    assert.ok(L.validate(s).ok, s.id + " passes validate");
    assert.deepEqual(L.get(s.id), s);
  }
  assert.equal(L.get("nope"), null);
  assert.deepEqual(L.byFamily("epirus").map((s) => s.id),
    ["epirus_penta_major", "miroloi", "epirus_penta_minor", "epirus_penta_minor_sharp4"]);
  // The research JSON plus the app's natural and harmonic minor.
  for (const id of ["rast", "ousak", "hijaz", "hijazkar", "piraeotikos", "tabahaniotikos", "sabah", "nikriz",
    "neveser", "karsigar", "matzore", "ionian", "dorian", "phrygian", "lydian", "mixolydian", "aeolian", "locrian",
    "melodic_minor", "major_pentatonic", "minor_pentatonic", "blues", "whole_tone", "diminished_hw", "diminished_wh",
    "natural_minor", "harmonic_minor"]) {
    assert.ok(L.get(id), id + " present");
  }
  assert.deepEqual([...L.get("rast").descending], [0, 2, 4, 5, 7, 9, 10]);
  assert.deepEqual([...L.get("harmonic_minor").offsets], [0, 2, 3, 5, 7, 8, 11]);
  assert.deepEqual([...L.get("natural_minor").offsets], [0, 2, 3, 5, 7, 8, 10]);
});

test("every disputed research scale ships its documented variants", () => {
  const disputedIds = L.SCALES.filter((s) => s.disputed).map((s) => s.id).sort();
  assert.deepEqual(disputedIds, ["houzam_forum", "houzam_list", "kiourdi_bouzouki", "kiourdi_makam", "neveser",
    "niavent_minor", "niavent_neveser", "poimenikos", "segiah_forum", "segiah_list", "souzinak"].sort());
  const pairs = {
    kiourdi_makam: [0, 1, 3, 5, 7, 8, 10], kiourdi_bouzouki: [0, 2, 3, 5, 7, 9, 10],
    houzam_list: [0, 3, 4, 5, 7, 9, 11], houzam_forum: [0, 3, 4, 5, 7, 8, 11],
    segiah_list: [0, 3, 4, 5, 7, 8, 11], segiah_forum: [0, 3, 4, 5, 7, 9, 11],
    niavent_neveser: [0, 2, 3, 6, 7, 8, 11], niavent_minor: [0, 2, 3, 5, 7, 8, 11],
    neveser: [0, 2, 3, 6, 7, 8, 11], poimenikos: [0, 2, 3, 6, 7, 9, 10], souzinak: [0, 2, 4, 5, 7, 8, 11]
  };
  for (const [id, offsets] of Object.entries(pairs)) {
    const s = L.get(id);
    assert.deepEqual([...s.offsets], offsets, id);
    assert.ok(s.note.length > 0, id + " carries a note");
  }
  // Variants of one name have distinct names that say which convention they follow.
  for (const stem of ["Kiourdi", "Houzam", "Segiah", "Niavent"]) {
    const v = L.SCALES.filter((s) => s.name.startsWith(stem));
    assert.ok(v.length >= 2, stem + " has at least two variants");
    assert.equal(new Set(v.map((s) => s.name)).size, v.length, stem + " variant names differ");
    assert.ok(v.every((s) => /\(.+\)/.test(s.name)), stem + " variant names say their convention");
    assert.equal(new Set(v.map((s) => s.offsets.join())).size, v.length, stem + " variants differ in notes");
  }
  assert.equal(L.get("kiourdi"), null, "no unlabelled Kiourdi");
});

test("D Hijaz spells with one letter per degree and stacks the textbook triads", () => {
  const hijaz = L.get("hijaz").offsets;
  assert.deepEqual(L.spell("D", hijaz), ["D", "E♭", "F♯", "G", "A", "B♭", "C"]);
  assert.deepEqual(L.degreeLabels(hijaz), ["1", "♭2", "3", "4", "5", "♭6", "♭7"]);
  assert.deepEqual(L.intervalLabels(hijaz), ["R", "m2", "M3", "P4", "P5", "m6", "m7"]);
  const r = L.chords("D", hijaz, { sevenths: false });
  assert.equal(r.mode, "stacked");
  assert.deepEqual(r.sevenths, []);
  assert.deepEqual(r.triads.map((c) => c.name),
    ["D major", "E♭ major", "F♯ diminished", "G minor", "A diminished", "B♭ augmented", "C minor"]);
  assert.deepEqual(strip(r.triads), ["I", "♭II", "iii°", "iv", "v°", "♭VI+", "♭vii"]);
  assert.deepEqual(r.triads.map((c) => c.symbol), ["D", "E♭", "F♯°", "Gm", "A°", "B♭+", "Cm"]);
  assert.deepEqual(r.triads.map((c) => c.formula), ["1 3 5", "1 3 5", "1 ♭3 ♭5", "1 ♭3 5", "1 ♭3 ♭5", "1 3 ♯5", "1 ♭3 5"]);
  assert.deepEqual([...r.triads[1].notes], ["E♭", "G", "B♭"]);
  assert.deepEqual([...r.triads[1].pcs], [3, 7, 10]);
  assert.deepEqual([...r.triads[0].roles], ["root", "third", "fifth"]);
  assert.ok(r.triads.every((c, i) => c.standard && c.degreeIndex === i));
});

test("D major triads and sevenths match the textbook", () => {
  const major = L.get("ionian").offsets;
  const r = L.chords("D", major, { sevenths: true });
  assert.deepEqual(L.spell("D", major), ["D", "E", "F♯", "G", "A", "B", "C♯"]);
  assert.deepEqual(strip(r.triads), ["I", "ii", "iii", "IV", "V", "vi", "vii°"]);
  assert.deepEqual(strip(r.sevenths), ["Imaj7", "ii7", "iii7", "IVmaj7", "V7", "vi7", "viiø7"]);
  assert.deepEqual(r.sevenths.map((c) => c.name), ["D major seventh", "E minor seventh", "F♯ minor seventh",
    "G major seventh", "A dominant seventh", "B minor seventh", "C♯ half-diminished seventh"]);
  assert.deepEqual(r.sevenths.map((c) => c.quality), ["maj7", "m7", "m7", "maj7", "dom7", "m7", "m7b5"]);
  assert.equal(r.sevenths[6].formula, "1 ♭3 ♭5 ♭7");
  assert.deepEqual([...r.sevenths[4].notes], ["A", "C♯", "E", "G"]);
});

test("A harmonic minor sevenths include i(maj7), iiø7, ♭IIImaj7♯5, V7 and vii°7", () => {
  const r = L.chords("A", L.get("harmonic_minor").offsets, { sevenths: true });
  const romans = strip(r.sevenths);
  for (const want of ["i(maj7)", "iiø7", "♭IIImaj7♯5", "V7", "vii°7"]) assert.ok(romans.includes(want), want + " in " + romans);
  assert.equal(r.sevenths[0].name, "A minor major seventh");
  assert.equal(r.sevenths[6].name, "G♯ diminished seventh");
  assert.equal(r.sevenths[6].formula, "1 ♭3 ♭5 ♭♭7");
  assert.equal(r.sevenths[2].symbol, "Cmaj7♯5");
});

test("Hijazkar yields chords with no standard name and never throws", () => {
  const hk = L.get("hijazkar").offsets;
  for (const rootName of ROOTS) {
    assert.doesNotThrow(() => L.chords(rootName, hk, { sevenths: true }), rootName);
  }
  const r = L.chords("D", hk, { sevenths: true });
  const odd = r.triads.concat(r.sevenths).filter((c) => !c.standard);
  assert.ok(odd.length >= 1);
  odd.forEach((c) => {
    assert.equal(c.name, "");
    assert.equal(c.symbol, "");
    assert.equal(c.quality, null);
    assert.ok(c.notes.length >= 3 && c.formula.startsWith("1 "));
  });
  const vii = r.triads[6];
  assert.equal(vii.standard, false);
  assert.deepEqual([...vii.notes], ["C♯", "E♭", "G"]);
  assert.equal(vii.formula, "1 ♭♭3 ♭5");
});

test("the Epirus minor pentatonic on D lists D minor and F major in subset mode", () => {
  const r = L.chords("D", L.get("epirus_penta_minor").offsets, { sevenths: true });
  assert.equal(r.mode, "subset");
  const names = r.triads.map((c) => c.name);
  assert.ok(names.includes("D minor"));
  assert.ok(names.includes("F major"));
  assert.equal(r.triads.find((c) => c.name === "F major").roman, "♭III");
  assert.ok(r.sevenths.some((c) => c.name === "D minor seventh"));
  // Grouped and ordered by the root's position in the scale.
  const order = r.triads.map((c) => c.degreeIndex);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.deepEqual(L.spell("D", L.get("epirus_penta_minor").offsets), ["D", "F", "G", "A", "C"]);
});

test("the half-whole diminished scale returns chords without duplicates", () => {
  const r = L.chords("C", L.get("diminished_hw").offsets, { sevenths: true });
  assert.equal(r.mode, "subset");
  const all = r.triads.concat(r.sevenths);
  assert.ok(r.triads.length > 0 && r.sevenths.length > 0);
  const keys = all.map((c) => c.rootName + " " + c.quality);
  assert.equal(new Set(keys).size, keys.length);
  const sets = all.map((c) => c.pcs.join(","));
  assert.equal(new Set(sets).size, sets.length, "no chord listed twice");
  assert.ok(all.every((c) => c.standard));
  const fSharp = r.triads.find((c) => c.name === "F♯ major");
  assert.deepEqual([...fSharp.notes], ["F♯", "A♯", "C♯"], "subset chords spell from their own root");
});

test("match() finds Phrygian, Ousak and makam-form Kiourdi for the same set, dromoi first", () => {
  // E F G A B C D, root E (pc 4)
  const found = L.match([4, 5, 7, 9, 11, 0, 2], 4).map((s) => s.id);
  assert.deepEqual(found, ["ousak", "kiourdi_makam", "phrygian"]);
  assert.deepEqual(L.match(new Set([2, 3, 6, 7, 9, 10, 0]), 2).map((s) => s.id), ["hijaz"]);
  assert.deepEqual(L.match([0, 1, 2], 0), []);
});

test("spell handles all twelve roots for every catalogue scale without triple accidentals", () => {
  for (const s of L.SCALES) {
    for (const rootName of ROOTS) {
      for (const prefer of ["auto", "sharp", "flat"]) {
        const names = L.spell(rootName, s.offsets, { prefer });
        assert.equal(names.length, s.offsets.length);
        names.forEach((n) => assert.ok(/^[A-G](♭{0,2}|♯{0,2})$/.test(n), s.id + " " + rootName + " " + n));
        if (!L.oneLetter(s.offsets)) {
          names.forEach((n) => assert.ok(!/♭♭|♯♯/.test(n), s.id + " " + rootName + " no double outside letter-per-degree scales"));
        } else {
          assert.equal(new Set(names.map((n) => n[0])).size, 7, s.id + " " + rootName + " one letter per degree");
        }
      }
      assert.doesNotThrow(() => L.chords(rootName, s.offsets, { sevenths: true }));
    }
  }
  assert.deepEqual(L.spell("Db", [0, 4, 7]), ["D♭", "F", "A♭"]);
  assert.throws(() => L.spell("H", [0, 4, 7]));
});

test("degree and interval labels follow the letter logic", () => {
  assert.deepEqual(L.degreeLabels(L.get("blues").offsets), ["1", "♭3", "4", "♭5", "5", "♭7"]);
  assert.deepEqual(L.intervalLabels(L.get("blues").offsets), ["R", "m3", "P4", "d5", "P5", "m7"]);
  assert.deepEqual(L.degreeLabels(L.get("epirus_penta_minor_sharp4").offsets), ["1", "♭3", "♯4", "5", "♭7"]);
  assert.deepEqual(L.intervalLabels(L.get("epirus_penta_minor_sharp4").offsets), ["R", "m3", "A4", "P5", "m7"]);
  assert.deepEqual(L.degreeLabels(L.get("whole_tone").offsets), ["1", "2", "3", "♯4", "♯5", "♭7"]);
  // Houzam and Segiah: the sources write D F F♯ G, a ♭3 and a 3, not E♯.
  assert.deepEqual(L.degreeLabels(L.get("houzam_list").offsets), ["1", "♭3", "3", "4", "5", "6", "7"]);
  assert.deepEqual(L.spell("D", L.get("houzam_list").offsets), ["D", "F", "F♯", "G", "A", "B", "C♯"]);
  assert.deepEqual(L.spell("D", L.get("segiah_list").offsets), ["D", "F", "F♯", "G", "A", "B♭", "C♯"]);
  assert.equal(L.chords("D", L.get("houzam_list").offsets, {}).mode, "subset", "no 2nd to stack thirds from");
  assert.deepEqual(L.intervalLabels(L.get("sabah").offsets), ["R", "M2", "m3", "d4", "P5", "m6", "m7"]);
  assert.deepEqual(L.spell("D", L.get("sabah").offsets), ["D", "E", "F", "G♭", "A", "B♭", "C"]);
});

test("custom sets of 3 to 12 notes work in chords() and spell()", () => {
  const chromatic = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  for (let size = 3; size <= 12; size++) {
    const set = chromatic.slice(0, size);
    for (const rootName of ROOTS) {
      const names = L.spell(rootName, set);
      assert.equal(names.length, size);
      names.forEach((n) => assert.ok(!/♭♭♭|♯♯♯/.test(n)));
      const r = L.chords(rootName, set, { sevenths: true });
      assert.equal(r.mode, size === 7 && L.oneLetter(set) ? "stacked" : "subset");
    }
  }
  // Unsorted input with duplicates is normalised.
  assert.deepEqual(L.spell("C", [7, 0, 4, 4]), ["C", "E", "G"]);
  assert.deepEqual(L.chords("C", [0, 4, 7], {}).triads.map((c) => c.name), ["C major"]);
  assert.deepEqual(L.chords("C", [0, 4], {}).triads, []);
});

test("custom seven-note sets never force letters: the 5th stays 5, no double-accidental degrees", () => {
  // Every 7-note set containing the root.
  for (let m = 0; m < 2048; m++) {
    const set = [0];
    for (let b = 0; b < 11; b++) if ((m >> b) & 1) set.push(b + 1);
    if (set.length !== 7) continue;
    const degrees = L.degreeLabels(set);
    assert.ok(degrees.every((d) => !/♭♭|♯♯/.test(d)), set.join(",") + " " + degrees.join(" "));
    if (set.includes(7)) assert.equal(degrees[set.indexOf(7)], "5", set.join(",") + " perfect fifth");
    if (set.includes(5)) assert.equal(degrees[set.indexOf(5)], "4", set.join(",") + " perfect fourth");
    if (!L.oneLetter(set)) assert.equal(L.chords("C", set, {}).mode, "subset", set.join(",") + " subset mode");
  }
  // A blues plus the 2nd (A B C D E♭ E G): the tonic minor survives.
  const bluesPlus2 = [0, 2, 3, 5, 6, 7, 10];
  assert.deepEqual(L.spell("A", bluesPlus2), ["A", "B", "C", "D", "E♭", "E", "G"]);
  assert.deepEqual(L.degreeLabels(bluesPlus2), ["1", "2", "♭3", "4", "♭5", "5", "♭7"]);
  const r = L.chords("A", bluesPlus2, {});
  assert.equal(r.mode, "subset");
  assert.ok(r.triads.some((c) => c.name === "A minor" && c.roman === "i"));
  // Major with ♭5 in place of the 6th (D E F♯ G A♭ A B).
  assert.deepEqual(L.degreeLabels([0, 2, 4, 5, 6, 7, 9]), ["1", "2", "3", "4", "♭5", "5", "6"]);
  assert.deepEqual(L.spell("D", [0, 2, 4, 5, 6, 7, 9]), ["D", "E", "F♯", "G", "A♭", "A", "B"]);
  // 0,3,5,6,7,10,11 used to read 1 ♯2 ♯3 ♯4 5 ♯6 7.
  assert.deepEqual(L.degreeLabels([0, 3, 5, 6, 7, 10, 11]), ["1", "♭3", "4", "♭5", "5", "♭7", "7"]);
  // Harmonic minor keeps its letter reading and stacked chords.
  assert.equal(L.chords("A", L.get("harmonic_minor").offsets, {}).mode, "stacked");
});

test("subset chords and non-letter scales keep chord tones a third apart", () => {
  const minor = L.chords("A♭", L.get("epirus_penta_minor").offsets, {}).triads.find((c) => c.quality === "min" && c.degreeIndex === 0);
  assert.deepEqual([...minor.notes], ["A♭", "C♭", "E♭"]);
  assert.deepEqual(L.spell("A♭", L.get("epirus_penta_minor").offsets), ["A♭", "C♭", "D♭", "E♭", "G♭"]);
  const gs = L.chords("G♯", L.get("major_pentatonic").offsets, {}).triads.find((c) => c.degreeIndex === 0);
  assert.deepEqual([...gs.notes], ["G♯", "B♯", "D♯"]);
});

test("stacked chords with no standard name carry a known reading where one exists", () => {
  const r = L.chords("D", L.get("piraeotikos").offsets, { sevenths: true });
  const odd = r.triads.concat(r.sevenths).filter((c) => !c.standard);
  assert.ok(odd.some((c) => c.alias === "E♭sus4"));
  assert.ok(odd.some((c) => c.alias === "C♯sus2"));
  assert.ok(odd.some((c) => c.alias === "Amaj7♭5"));
  assert.ok(odd.every((c) => typeof c.alias === "string"));
  assert.ok(r.triads.filter((c) => c.standard).every((c) => c.alias === ""));
});

test("get() ignores Object.prototype names", () => {
  for (const id of ["__proto__", "constructor", "toString", "hasOwnProperty", "valueOf"]) assert.equal(lib.get(id), null, id);
  assert.equal(lib.get(undefined), null);
});

test("validate() guards custom scales before saving", () => {
  assert.equal(L.validate({ name: "My Hijaz", offsets: [0, 1, 4, 5, 7] }).ok, true);
  assert.equal(L.validate({ name: "", offsets: [0, 1, 4] }).ok, false);
  assert.equal(L.validate({ name: "x".repeat(41), offsets: [0, 1, 4] }).ok, false);
  assert.equal(L.validate({ name: "x".repeat(40), offsets: [0, 1, 4] }).ok, true);
  assert.equal(L.validate({ name: "Two", offsets: [0, 4] }).ok, false);
  assert.equal(L.validate({ name: "No root", offsets: [1, 4, 7] }).ok, false);
  assert.equal(L.validate({ name: "Unsorted", offsets: [0, 7, 4] }).ok, false);
  assert.equal(L.validate({ name: "Dupes", offsets: [0, 4, 4, 7] }).ok, false);
  assert.equal(L.validate({ name: "Range", offsets: [0, 4, 12] }).ok, false);
  assert.equal(L.validate({ name: "Float", offsets: [0, 4.5, 7] }).ok, false);
  assert.equal(L.validate(null).ok, false);
  assert.ok(L.validate({ name: "", offsets: [0] }).errors.length >= 2);
});

test("extra notes: outside the rising form, with a role and where it was read", () => {
  const SL = lib;
  const roles = Array.from(SL.EXTRA_ROLES, (r) => r.id);
  assert.deepEqual(roles, ["down", "up", "pull", "passing", "chord"]);
  let withExtras = 0;
  for (const scale of SL.SCALES) {
    const list = Array.from(SL.extras(scale.id));
    if (list.length) withExtras++;
    const seen = new Set();
    let last = -1;
    for (const x of list) {
      assert.ok(Number.isInteger(x.semis) && x.semis > 0 && x.semis < 12, scale.id);
      assert.ok(!Array.from(scale.offsets).includes(x.semis), scale.id + ": " + x.semis + " is not a note of the rising scale");
      assert.ok(!seen.has(x.semis), scale.id + ": one entry to a note");
      seen.add(x.semis);
      assert.ok(x.semis > last, scale.id + ": lowest first");
      last = x.semis;
      assert.ok(roles.includes(x.role), scale.id + " " + x.role);
      assert.ok(x.says.length > 0 && x.says.length <= 200);
      assert.doesNotMatch(x.says, /—/);
      if (x.source) { assert.match(x.source.url, /^https:\/\//); assert.ok(x.source.type.length > 0); }
      else assert.equal(x.role, "down", scale.id + ": only notes read off the descending form go without a page");
    }
    // Every note that differs on the way down is among them.
    for (const s of Array.from(scale.descending || [])) {
      if (!Array.from(scale.offsets).includes(s)) assert.ok(seen.has(s), scale.id + " down " + s);
    }
  }
  assert.ok(withExtras >= 20);
  const of = (id) => Array.from(SL.extras(id), (x) => x.semis + ":" + x.role);
  assert.deepEqual(of("rast"), ["10:down"]);
  assert.deepEqual(of("ousak_zotos"), ["1:down", "6:passing", "8:down"]);
  // Zotos's Nikriz rises with a natural 7th.
  assert.deepEqual(of("nikriz"), ["1:passing", "5:passing", "11:up"]);
  assert.deepEqual(of("neveser"), of("niavent_neveser"));
  assert.deepEqual(of("miroloi"), ["3:passing", "10:passing"]);
  assert.deepEqual(of("ionian"), []);
  assert.deepEqual(of("nope"), []);
  assert.deepEqual(of("__proto__"), []);
});

test("1 2 4 5 6 toggled by hand is named as the dance scale, not as the miroloi", () => {
  const hits = Array.from(L.match([2, 4, 7, 9, 11], 2), (s) => s.id);
  assert.deepEqual(hits, ["epirus_penta_major", "miroloi"]);
  assert.deepEqual([...L.get("miroloi").offsets], [...L.get("epirus_penta_major").offsets]);
});

test("every extra note carries its name by number, read the way its line speaks of it", () => {
  const deg = (id) => Object.fromEntries(Array.from(L.extras(id), (x) => [x.semis, x.degree]));
  assert.deepEqual(deg("rast"), { 10: "♭7" });
  assert.deepEqual(deg("hijazkar"), { 6: "♯4" });          // "the 4th is raised"
  assert.equal(deg("ousak_zotos")[6], "♭5");               // "the 5th is lowered"
  assert.deepEqual(deg("epirus_penta_minor"), { 2: "2", 8: "♭6" });
  assert.deepEqual(deg("miroloi"), { 3: "♭3", 10: "♭7" });
  for (const s of L.SCALES) {
    for (const x of L.extras(s.id)) {
      assert.match(x.degree, /^[♭♯]?[2-7]$/, s.id + " " + x.semis);
      // Where the line names a degree by number, the name agrees with it (chord lines speak of the chord's degree instead).
      const said = Array.from(String(x.says).matchAll(/\b([2-7])(?:nd|rd|th)\b/g), (m) => m[1]);
      if (said.length && x.source && x.role !== "chord") assert.ok(said.includes(x.degree.replace(/[♭♯]/, "")), s.id + " " + x.semis + " " + x.degree + ": " + x.says);
    }
  }
});
