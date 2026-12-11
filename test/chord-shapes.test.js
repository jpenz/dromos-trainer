import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function load() {
  const window = {};
  const context = vm.createContext({ console, window });
  for (const file of ["js/tuning.js", "js/chord-shapes.js"]) {
    vm.runInContext(readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  }
  return window;
}

const win = load();
const CS = win.ChordShapes;
const clone = (v) => JSON.parse(JSON.stringify(v));
const tuning = (id) => win.Tuning.TUNINGS.find((t) => t.id === id);
const shapes = (id, rootPc, typeId, opts) => clone(CS.shapes(tuning(id), rootPc, typeId, opts));
const ids = (list) => list.map((s) => s.id);
const mod12 = (n) => ((n % 12) + 12) % 12;
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

test("every tuning carries a scale length and the laouto is the longest neck", () => {
  for (const t of win.Tuning.TUNINGS) assert.ok(t.scale >= 600 && t.scale <= 760, t.id + " scale in mm");
  assert.equal(tuning("laouto4").scale, 710);
  assert.ok(tuning("laouto4").scale > tuning("guitar").scale);
});

test("reach is measured in millimetres, so the long neck gets fewer frets", () => {
  // Guitar: frets 1 to 4 are the ordinary hand, 1 to 5 the widest stretch.
  assert.ok(CS.spanMm(650, 1, 4) <= CS.REACH.easy);
  assert.ok(CS.spanMm(650, 1, 5) <= CS.REACH.max);
  assert.ok(CS.spanMm(650, 1, 6) > CS.REACH.max);
  // Laouto, 71 cm: frets 1 to 3 are easy, 1 to 4 a stretch, 1 to 5 out of reach.
  assert.ok(CS.spanMm(710, 1, 3) <= CS.REACH.easy);
  assert.ok(CS.spanMm(710, 1, 4) > CS.REACH.easy && CS.spanMm(710, 1, 4) <= CS.REACH.max);
  assert.ok(CS.spanMm(710, 1, 5) > CS.REACH.max);
  assert.equal(CS.reachFrets(650, 1), 4);
  assert.equal(CS.reachFrets(710, 1), 3);
  // Higher up the frets are closer, so the same hand covers more of them.
  assert.ok(CS.reachFrets(710, 7) > CS.reachFrets(710, 1));
  assert.equal(Math.round(CS.fretMm(710, 12)), 355, "the 12th fret is half the string");
});

test("every grip on every tuning is a real, playable spelling of its chord", () => {
  let total = 0;
  for (const t of win.Tuning.TUNINGS) {
    for (const type of CS.TYPES) {
      for (let rootPc = 0; rootPc < 12; rootPc++) {
        const list = CS.shapes(t, rootPc, type.id);
        assert.ok(list.length > 0, `${t.id} ${type.id} on ${rootPc} has at least one grip`);
        total += list.length;
        const seen = new Set();
        for (const s of list) {
          assert.ok(!seen.has(s.id), `${t.id} ${type.id} ${s.id} listed once`);
          seen.add(s.id);
          const tones = type.iv.map((iv) => mod12(rootPc + iv));
          // played courses are neighbours
          const played = s.frets.map((f, c) => (f == null ? -1 : c)).filter((c) => c >= 0);
          assert.equal(played[played.length - 1] - played[0] + 1, played.length, s.id + " has no dead course inside");
          assert.equal(s.notes.length, played.length);
          let lowest = Infinity;
          for (const n of s.notes) {
            assert.equal(n.midi, t.open[n.course] + n.fret);
            assert.ok(tones.includes(n.pc), `${s.id} note ${n.pc} belongs to the chord`);
            assert.equal(type.roles[tones.indexOf(n.pc)], n.role);
            assert.ok(n.fret === 0 ? n.finger === 0 : n.finger >= 1 && n.finger <= 4, s.id + " finger");
            lowest = Math.min(lowest, n.midi);
          }
          // the bass is the lowest sounding note, and names the inversion
          assert.equal(s.bass.midi, lowest, s.id + " bass is the lowest pitch");
          assert.equal(type.roles[s.inversion], s.bass.role);
          // only the plain 5th of a four-note chord (or, with too few
          // courses, one more tone) may be missing; the 3rd never is
          for (const m of s.missing) assert.ok(m === "5" || t.open.length < type.iv.length, `${t.id} ${type.id} ${s.id} misses ${m}`);
          assert.ok(!s.missing.includes("3") && !s.missing.includes("b3"), s.id + " keeps its 3rd");
          // one hand
          assert.ok(s.mm <= CS.REACH.max, s.id + " inside the reach limit");
          assert.ok(s.fingerCount <= 4);
          // a finger never sits behind a lower-numbered finger
          const fretted = s.notes.filter((n) => n.fret > 0).sort((a, b) => a.finger - b.finger);
          for (let i = 1; i < fretted.length; i++) assert.ok(fretted[i].fret >= fretted[i - 1].fret, s.id + " fingers rise with the frets");
        }
      }
    }
  }
  assert.ok(total > 5000, "a full catalogue was checked: " + total);
});

test("the guitar grips every chord book prints are found, with their fingers", () => {
  const has = (rootPc, typeId, id) => {
    const s = shapes("guitar", rootPc, typeId).find((x) => x.id === id);
    assert.ok(s, `guitar ${typeId} ${id}`);
    return s;
  };
  assert.equal(has(PC.C, "maj", "x-3-2-0-1-0").inversion, 0);
  assert.equal(has(PC.G, "maj", "3-2-0-0-0-3").inversion, 0);
  const d = has(PC.D, "maj", "x-x-0-2-3-2");
  assert.equal(d.inversion, 0);
  assert.equal(d.barre, null, "open D is three separate fingers");
  assert.deepEqual(d.notes.map((n) => n.finger), [0, 1, 3, 2]);
  assert.equal(has(PC.A, "min", "x-0-2-2-1-0").inversion, 0);
  const e = has(PC.E, "maj", "0-2-2-1-0-0");
  assert.deepEqual(e.notes.map((n) => n.finger), [0, 2, 3, 1, 0, 0]);
  const f = has(PC.F, "maj", "1-3-3-2-1-1");
  assert.deepEqual(f.barre, { fret: 1, from: 0, to: 5 });
  assert.deepEqual(f.notes.map((n) => n.finger), [1, 3, 4, 2, 1, 1]);
  assert.equal(has(PC.G, "dom7", "3-2-0-0-0-1").inversion, 0);
  assert.equal(has(PC.C, "maj", "x-x-x-0-1-0").inversion, 2, "G in the bass is the 2nd inversion");
});

test("the short list leads with the full open chord a player would strum", () => {
  const first = (id, rootPc, typeId) => CS.core(CS.shapes(tuning(id), rootPc, typeId))[0].id;
  assert.equal(first("guitar", PC.C, "maj"), "x-3-2-0-1-0");
  assert.equal(first("guitar", PC.G, "maj"), "3-2-0-0-0-3");
  assert.equal(first("guitar", PC.E, "min"), "0-2-2-0-0-0");
  assert.equal(first("laouto4", PC.A, "maj"), "1-2-2-0");
  assert.equal(first("laouto4", PC.D, "maj"), "2-2-4-0");
  assert.equal(first("laouto4", PC.G, "maj"), "2-0-0-2");
  assert.equal(first("laouto4", PC.C, "maj"), "0-0-2-3");
  // one grip per bass note per part of the neck
  const core = clone(CS.core(CS.shapes(tuning("laouto4"), PC.D, "maj")));
  const cells = core.map((s) => s.zone + ":" + s.inversion);
  assert.equal(new Set(cells).size, cells.length);
  assert.ok(core.length >= 4 && core.length <= 12);
});

test("laouto: the bass is the lowest sounding note, and the G course sits below the C course", () => {
  const lao = (rootPc, typeId, id) => shapes("laouto4", rootPc, typeId).find((s) => s.id === id);
  // A major 1-2-2-0: C sharp on the C course, A on the G course. The A is lower.
  const a = lao(PC.A, "maj", "1-2-2-0");
  assert.equal(a.bass.course, 1);
  assert.equal(a.bass.role, "R");
  assert.equal(a.inversionName, "Root position");
  assert.deepEqual(a.notes.map((n) => n.role), ["3", "R", "5", "R"]);
  // D major 2-2-4-0: D on the C course, but A on the G course sounds below it.
  const d = lao(PC.D, "maj", "2-2-4-0");
  assert.equal(d.bass.course, 1);
  assert.equal(d.bass.role, "5");
  assert.equal(d.inversion, 2);
  // G major 2-0-0-2: the open G course is the lowest note of the instrument.
  const g = lao(PC.G, "maj", "2-0-0-2");
  assert.equal(g.bass.midi, 43);
  assert.equal(g.inversion, 0);
  // Octave courses report their thin partner; the unison A course has none.
  assert.deepEqual(a.notes.map((n) => n.octaveMidi), [61, 57, 64, null]);
  // The open-fifth grips of a fifths tuning: one fret across two courses.
  const five = ids(shapes("laouto4", PC.D, "five"));
  assert.ok(five.includes("x-x-0-0") && five.includes("2-2-0-0") && five.includes("x-7-0-0"));
  assert.equal(lao(PC.D, "five", "x-x-0-0").inversionName, "Root in the bass");
  assert.equal(lao(PC.D, "five", "2-2-0-0").inversionName, "5th in the bass");
  // Nothing on the long neck asks for more than the hand has.
  for (const type of CS.TYPES) {
    for (let r = 0; r < 12; r++) {
      for (const s of CS.shapes(tuning("laouto4"), r, type.id)) {
        if (s.lowFret === 1) assert.ok(s.fretSpan <= 3, `${type.id} ${s.id} spans ${s.fretSpan} frets from fret 1`);
      }
    }
  }
});

test("all three inversions of every major and minor triad exist on every four- and six-course tuning", () => {
  for (const id of ["guitar", "bouzouki4", "laouto4", "guitarDropD"]) {
    for (const typeId of ["maj", "min"]) {
      for (let r = 0; r < 12; r++) {
        const inv = new Set(CS.shapes(tuning(id), r, typeId).map((s) => s.inversion));
        assert.deepEqual([...inv].sort(), [0, 1, 2], `${id} ${typeId} ${r}`);
      }
    }
  }
});

test("a four-note chord on three courses drops the 5th, then the root, never the 3rd or 7th", () => {
  const list = shapes("bouzouki3", PC.D, "dom7");
  assert.ok(list.length > 0);
  for (const s of list) {
    const roles = s.notes.map((n) => n.role);
    assert.ok(roles.includes("3") && roles.includes("b7"), s.id);
  }
  const hd = shapes("bouzouki3", PC.B, "m7b5");
  assert.ok(hd.length > 0);
  for (const s of hd) assert.ok(s.notes.some((n) => n.role === "b3") && s.notes.some((n) => n.role === "b7"), s.id);
});

test("options: fret ceiling, reach limit and barre preference", () => {
  const low = shapes("laouto4", PC.D, "maj", { maxFret: 5 });
  assert.ok(low.length > 0 && low.every((s) => s.highFret <= 5));
  const easy = shapes("laouto4", PC.D, "maj", { maxMm: CS.REACH.easy });
  assert.ok(easy.length > 0 && easy.every((s) => s.mm <= CS.REACH.easy));
  assert.ok(easy.length < shapes("laouto4", PC.D, "maj").length);
  const plain = shapes("laouto4", PC.E, "min").find((s) => s.id === "4-4-5-x");
  assert.equal(plain.barre, null);
  assert.deepEqual(plain.notes.map((n) => n.finger), [1, 2, 3]);
  const barred = shapes("laouto4", PC.E, "min", { barre: true }).find((s) => s.id === "4-4-5-x");
  assert.deepEqual(barred.barre, { fret: 4, from: 0, to: 1 });
  assert.deepEqual(barred.notes.map((n) => n.finger), [1, 1, 2]);
  // An open course between the ends rules a barre out.
  assert.equal(CS.fingering([2, 0, 2, 3], true).barre, null);
});

// The one chord chart for this tuning we could read in print: Kithara.gr wiki,
// "Συγχορδίες του λαούτου" (2003, via the Internet Archive), which gives a
// finger for every fretted note. Frets and fingers in course order C G D A.
// Source notes: research_laouto_chords_published_2026-12-09.md, section 1a.
test("the printed laouto chord chart: every shape is found, with the fingers it prints", () => {
  const PRINTED = [
    ["Dm", PC.D, "min", "2-2-3-0", [1, 2, 3, 0]],
    ["D", PC.D, "maj", "2-2-4-0", [1, 2, 4, 0]],
    ["D7", PC.D, "dom7", "2-2-4-3", [1, 2, 4, 3]],
    ["Am", PC.A, "min", "0-2-2-3", [0, 1, 2, 3]],
    ["A", PC.A, "maj", "x-2-2-4", [1, 2, 4]],
    ["A7", PC.A, "dom7", "x-2-5-4", [1, 4, 3]],
    ["E dim7", PC.E, "dim7", "4-3-5-4", [2, 1, 4, 3]],
    ["F", PC.F, "maj", "0-2-3-3", [0, 1, 2, 3]],
    ["B flat", 10, "maj", "2-3-3-x", [1, 2, 3]],
    ["C", PC.C, "maj", "4-5-5-3", [2, 3, 4, 1]],
    ["Fm", PC.F, "min", "0-1-3-3", [0, 1, 2, 3]],
    ["B flat m", 10, "min", "1-3-3-x", [1, 2, 3]],
    ["Cm", PC.C, "min", "3-5-5-3", [1, 3, 4, 1]],
    ["C5", PC.C, "five", "0-5-5-3", [0, 2, 3, 1]],
    ["F5", PC.F, "five", "5-5-3-x", [2, 3, 1]]
  ];
  for (const [name, rootPc, typeId, id, fingers] of PRINTED) {
    const s = shapes("laouto4", rootPc, typeId).find((x) => x.id === id);
    assert.ok(s, `${name} ${id} is in the list`);
    assert.deepEqual(s.notes.map((n) => n.finger), fingers, `${name} ${id} fingers`);
  }
  // The chart bars C minor with the index across the C and A courses.
  assert.deepEqual(shapes("laouto4", PC.C, "min").find((x) => x.id === "3-5-5-3").barre, { fret: 3, from: 0, to: 3 });
  // Several printed shapes sound with A in the bass, because the G course is lowest.
  for (const [rootPc, typeId, id] of [[PC.D, "min", "2-2-3-0"], [PC.D, "maj", "2-2-4-0"], [PC.F, "maj", "0-2-3-3"]]) {
    assert.equal(shapes("laouto4", rootPc, typeId).find((x) => x.id === id).bass.pc, 9, id + " has A in the bass");
  }
});

test("chord tones are spelled one letter per degree", () => {
  const sp = (r, t) => clone(CS.spell(r, t));
  assert.deepEqual(sp("D", "maj"), ["D", "F♯", "A"]);
  assert.deepEqual(sp("E♭", "min"), ["E♭", "G♭", "B♭"]);
  assert.deepEqual(sp("F♯", "dom7"), ["F♯", "A♯", "C♯", "E"]);
  // Diminished chords are written with plain notes, as the laouto theses print them.
  assert.deepEqual(sp("C", "dim7"), ["C", "E♭", "G♭", "A"]);
  assert.deepEqual(sp("D♭", "dim7"), ["D♭", "E", "G", "B♭"]);
  assert.deepEqual(sp("E♭", "dim"), ["E♭", "G♭", "A"]);
  assert.deepEqual(sp("F♯", "dim7"), ["F♯", "A", "C", "E♭"]);
  assert.deepEqual(sp("B", "dim"), ["B", "D", "F"]);
  // Other chords keep one letter per degree: the 3rd of A flat minor is C flat.
  assert.deepEqual(sp("A♭", "min"), ["A♭", "C♭", "E♭"]);
  assert.deepEqual(sp("A", "sus4"), ["A", "D", "E"]);
  assert.deepEqual(sp("B♭", "six"), ["B♭", "D", "F", "G"]);
  assert.deepEqual(sp("G", "five"), ["G", "D"]);
  assert.deepEqual(sp("H", "maj"), []);
  assert.equal(CS.symbolOf("B♭", "min7"), "B♭m7");
  assert.equal(CS.nameOf("D", "five"), "D open fifth");
  assert.equal(CS.type("__proto__"), null);
  for (const t of CS.TYPES) {
    assert.equal(t.iv.length, t.roles.length, t.id);
    assert.equal(t.iv[0], 0);
    for (const r of t.roles) assert.ok(CS.ROLE[r], t.id + " role " + r);
    for (const o of t.optional) assert.ok(t.iv.includes(o));
  }
});

test("a grip can be read back to its chord", () => {
  const read = (id, frets) => clone(CS.identify(tuning(id), frets))[0];
  assert.deepEqual(read("laouto4", [1, 2, 2, 0]), { rootPc: 9, typeId: "maj", bassRole: "R", exact: true });
  assert.deepEqual(read("laouto4", [2, 2, 4, 0]), { rootPc: 2, typeId: "maj", bassRole: "5", exact: true });
  assert.deepEqual(read("laouto4", [null, null, 0, 0]), { rootPc: 2, typeId: "five", bassRole: "R", exact: true });
  assert.equal(read("guitar", [null, 3, 2, 0, 1, 0]).typeId, "maj");
  assert.equal(read("guitar", [3, 2, 0, 0, 0, 1]).typeId, "dom7");
  assert.deepEqual(clone(CS.identify(tuning("guitar"), [null, null, null, null, null, 0])), []);
});
