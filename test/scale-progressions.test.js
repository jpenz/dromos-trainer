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
const win = load(["js/tuning.js", "js/theory.js", "js/modes.js", "js/scale-library.js", "js/chord-shapes.js", "js/chord-practice.js",
  "js/scale-chords.js", "js/scale-families.js", "js/scale-progressions.js"]);
const SP = win.ScaleProgressions;
const SL = win.ScaleLibrary;
const CS = win.ChordShapes;
const CP = win.ChordPractice;

const scaleOf = (id, rootPc, acc) => ({ id, rootPc, acc: acc || "flat", offsets: Array.from(SL.get(id).offsets) });
const list = (id, rootPc, acc) => Array.from(SP.forScale(scaleOf(id, rootPc, acc)));
const line = (p) => Array.from(p.steps, (s) => s.symbol).join(" ");
const KINDS = ["phrase", "cadence", "loop", "bank", "scale"];

test("every library scale in every key gives well-formed progressions", () => {
  for (const entry of SL.SCALES) for (let pc = 0; pc < 12; pc++) {
    const ps = list(entry.id, pc, pc % 2 ? "flat" : "sharp");
    const ids = new Set();
    let last = -1;
    for (const p of ps) {
      const where = `${entry.id} ${pc} ${p.id}`;
      assert.ok(KINDS.includes(p.kind), where);
      assert.ok(KINDS.indexOf(p.kind) >= last, where + ": sourced orders come first");
      last = KINDS.indexOf(p.kind);
      assert.ok(!ids.has(p.id), where + " listed once");
      ids.add(p.id);
      assert.ok(p.label.length > 0 && p.says.length > 0, where);
      assert.doesNotMatch(p.label + p.says, /—/, where);
      assert.ok(p.steps.length >= 2 && p.steps.length <= 12, where);
      assert.ok(["bars", "beats", "eighths"].includes(p.unit), where);
      if (p.kind !== "phrase") assert.equal(p.unit, "bars", where);
      assert.equal(p.romans.length, p.steps.length);
      for (const s of Array.from(p.steps)) {
        assert.ok(CS.type(s.type), where);
        assert.ok(Number.isInteger(s.len) && s.len >= 1 && s.len <= 8, where);
        assert.ok(s.symbol.length > 0 && s.roman.length > 0, where);
        assert.doesNotMatch(s.symbol, /^(F♭|C♭|E♯|B♯)|♭♭|♯♯/, where);
      }
      // An order that is ours says so; a sourced one names a source the app knows.
      if (p.kind === "loop" || p.kind === "scale") assert.equal(p.ours, true, where);
      else assert.equal(p.ours, false, where);
      if (p.kind === "loop") assert.match(p.says, /practice order, not his/, where);
      if (p.kind === "cadence" || p.kind === "loop" || p.kind === "phrase") assert.ok(CP.SOURCES[p.src], where + " source");
      if (p.src) assert.ok(CP.SOURCES[p.src], where + " source " + p.src);
    }
    // Nothing is listed twice under two labels.
    const lines = ps.map((p) => Array.from(p.steps, (s) => s.rootPc + ":" + s.type).join(" "));
    assert.equal(new Set(lines).size, lines.length, `${entry.id} ${pc}: the same chords in the same order once`);
  }
});

const cadence = (id, pc, acc) => list(id, pc, acc).find((p) => p.kind === "cadence");

test("the teachers' cadences, as they give them", () => {
  // Zotos: Rast closes V to I; Hijaz closes on the minor chord a tone below.
  assert.equal(line(cadence("rast", 0)), "C G C");
  assert.equal(cadence("rast", 0).who, CP.TEACHERS.zotos);
  assert.equal(line(cadence("hijaz", 2)), "D Cm D");
  assert.deepEqual(Array.from(cadence("hijaz", 2).romans), ["I", "♭vii", "I"]);
  assert.equal(line(list("neveser", 9, "sharp")[0]), "Am E Am");
  // Pogoni minor: his cadence has the major chord on the 5th.
  assert.equal(line(list("epirus_penta_minor", 0)[0]), "Cm G Cm");
});

test("tune phrases: in the key of the score they read as the score prints them", () => {
  const SF = win.ScaleFamilies;
  const phrase = (id, pc, label) => list(id, pc).find((p) => p.kind === "phrase" && p.label === label);
  const written = (p) => Array.from(p.steps, (s) => s.symbol + " " + s.len).join(", ");
  // Each line below was read from the score by two readers (PDF pages in the data).
  assert.equal(written(phrase("ousak_zotos", 7, "Trygona, bars 5 to 8")), "F 2, Cm 4, Gm 2, Fm 1, Gm 3");
  assert.equal(written(phrase("ousak_zotos", 2, "Mantili, bars 38 to 39")), "C 5, Cm 2, Dm 5, Gm 2");
  assert.equal(written(phrase("ousak_zotos", 0, "Papadia, bars 2 to 5")), "Cm 2, B♭m 1, Cm 4, E♭ 1, Fm 2, E♭ 2, B♭m 3, Cm 4, Fm 1");
  assert.equal(written(phrase("ousak_zotos", 7, "Papigko, bars 1 to 4")), "F 2, B♭ 2, Gm 2, Cm 2");
  assert.equal(written(phrase("ousak_zotos", 7, "Papigko, bars 13 to 16")), "F 2, B♭ 2, F 1, Fm 1, Gm 2");
  assert.equal(written(phrase("hijaz", 2, "Mantili, bars 18 to 22")), "D 1, Cm 1, E♭° 1, D 2");
  assert.equal(written(phrase("hijaz", 7, "Papigko, bars 18 to 20")), "G 2, C 1, Fm 1, G 8");
  assert.equal(written(phrase("nikriz", 0, "Trygona, bars 14 to 18")), "Cm 6, D 3, E♭°7 2, G 1, Cm 3");
  assert.equal(written(phrase("rast", 0, "Mantili, bars 2 to 9")), "C 1, G 3, C 1, G 2, C 1");
  assert.equal(written(phrase("segiah_forum", 7, "Prevezianiko, bars 21 to 26")), "D 2, C 2, D 1, G 1");
  // Phrases lead the list, name Zotos and the thesis, give a page, and say whose writing the chords are.
  const ousak = list("ousak_zotos", 7);
  assert.equal(ousak[0].kind, "phrase");
  for (const p of ousak.filter((x) => x.kind === "phrase")) {
    assert.equal(p.who, CP.TEACHERS.zotos);
    assert.equal(p.src, "sarakatsianos2011");
    assert.match(p.page, /^\d+(-\d+)?(, \d+(-\d+)?)*$/);
    assert.match(p.says, /as the thesis writes them down from his playing/);
    assert.match(p.says, /on the laouto/);
    assert.ok(p.metre.length > 0);
  }
  // A phrase that is the same chords as the cadence is listed once.
  assert.equal(list("hijaz", 7).filter((p) => line(p) === "G Fm G").length, 1);
  // No slash chords anywhere: the scores print none.
  for (const name of Object.keys(SP.PHRASES)) {
    assert.ok(SF.ZOTOS[name], name);
    for (const ph of SP.PHRASES[name]) {
      assert.ok(["bars", "beats", "eighths"].includes(ph.unit));
      for (const s of ph.steps) assert.ok(CS.type(s[1]) && Number.isInteger(s[0]) && s[2] >= 1, ph.tune);
    }
  }
  // A scale that only shares notes with a dromos gets no tune phrase under its Western name.
  assert.equal(list("ionian", 0).filter((p) => p.kind === "phrase").length, 0);
});

test("practice loops use only chords the teacher names as main, and say the order is ours", () => {
  const hijaz = list("hijaz", 2);
  const loop = hijaz.find((p) => p.kind === "loop" && p.who === CP.TEACHERS.zotos);
  assert.equal(line(loop), "D E♭°7 D Gm D Cm D");
  assert.equal(loop.ours, true);
  // Zotos's loop has his diminished chord on the flat 2nd; Mystakidis's has the major one.
  const myst = hijaz.find((p) => p.kind === "loop" && p.who === CP.TEACHERS.mystakidis);
  assert.ok(myst && /E♭ /.test(line(myst)) && !/°/.test(line(myst)));
  for (const p of hijaz.filter((x) => x.who === CP.TEACHERS.zotos)) assert.doesNotMatch(line(p), /E♭( |$)/, "no major chord on the flat 2nd under his name");
  // The miroloi: a held tonic, and the one chord players add today.
  const mir = list("miroloi", 0);
  assert.equal(mir.length, 1);
  assert.equal(line(mir[0]), "C B♭ C");
  assert.equal(mir[0].steps[0].type, "root");
});

test("the Harmony matrix bank follows the teachers, for scales with the same notes", () => {
  const ionian = list("ionian", 0);
  assert.ok(ionian.length >= 3);
  assert.ok(ionian.every((p) => p.kind === "bank"));
  assert.ok(ionian.some((p) => line(p) === "Dm7 G7 Cmaj7"));
  const rast = list("rast", 0);
  assert.ok(rast.findIndex((p) => p.kind === "bank") > rast.findIndex((p) => p.kind === "loop"));
  assert.ok(list("harmonic_minor", 9).some((p) => line(p) === "Dm E7 Am"));
  // A scale the bank does not know and no teacher covers still gets one loop, marked ours.
  const lyd = list("lydian", 0);
  assert.equal(lyd.length, 1);
  assert.equal(lyd[0].kind, "scale");
  assert.equal(lyd[0].ours, true);
  assert.equal(lyd[0].steps[0].symbol, "C");
});

test("target notes are the chord's notes, the 3rd first in line", () => {
  const sc = scaleOf("hijaz", 2);
  const [d, cm] = Array.from(list("hijaz", 2)[0].steps);
  const t = Array.from(SP.targets(sc, cm));
  assert.deepEqual(t.map((n) => n.name), ["C", "E♭", "G"]);
  assert.deepEqual(t.map((n) => n.role), ["R", "♭3", "5"]);
  assert.deepEqual(t.map((n) => n.lead), [false, true, false]);
  assert.deepEqual(t.map((n) => n.inScale), [true, true, true]);
  assert.deepEqual(t.map((n) => n.degree), ["♭7", "♭2", "4"]);
  assert.deepEqual(Array.from(SP.targets(sc, d), (n) => n.name), ["D", "F♯", "A"]);
  // A note of the chord that the scale does not have says so.
  const pent = scaleOf("epirus_penta_minor", 0);
  const g = Array.from(list("epirus_penta_minor", 0)[0].steps)[1];
  assert.deepEqual(Array.from(SP.targets(pent, g), (n) => n.name + (n.inScale ? "" : "!")), ["G", "B!", "D!"]);
  // With no 3rd the root leads.
  const mir = Array.from(list("miroloi", 0)[0].steps);
  assert.deepEqual(Array.from(SP.targets(scaleOf("miroloi", 0), mir[0]), (n) => n.name + (n.lead ? "*" : "")), ["C*"]);
  assert.deepEqual(Array.from(SP.targets(sc, null)), []);
});

test("between two chords: what stays, what moves a step", () => {
  const sc = scaleOf("rast", 0);
  const [c, g] = Array.from(list("rast", 0)[0].steps);
  const m = SP.moves(sc, c, g);
  assert.deepEqual(Array.from(m.held), ["G"]);
  assert.deepEqual(Array.from(m.steps, (s) => `${s.from}>${s.to}:${s.by}`), ["C>B:-1", "C>D:2"]);
  assert.deepEqual(Array.from(m.leaps), []);
  assert.equal(SP.movesText(sc, c, g), "Hold G. C down to B. C up to D.");
  assert.equal(SP.movesText(sc, g, c), "Hold G. B up to C. D up to E.");
  // Every held note is in both chords; every step is one or two frets.
  for (const id of ["hijaz", "nikriz", "sabah", "karsigar", "epirus_penta_minor"]) {
    const s = scaleOf(id, 2);
    for (const p of list(id, 2)) {
      const steps = Array.from(p.steps);
      for (let i = 1; i < steps.length; i++) {
        const mv = SP.moves(s, steps[i - 1], steps[i]);
        const a = Array.from(SP.targets(s, steps[i - 1]), (n) => n.name), b = Array.from(SP.targets(s, steps[i]), (n) => n.name);
        for (const h of Array.from(mv.held)) assert.ok(b.includes(h), id);
        for (const st of Array.from(mv.steps)) { assert.ok(a.includes(st.from) && b.includes(st.to)); assert.ok(Math.abs(st.by) >= 1 && Math.abs(st.by) <= 2); }
        assert.equal(Array.from(mv.held).length + Array.from(mv.steps).length + Array.from(mv.leaps).length, b.length, id + " every target accounted for");
        assert.doesNotMatch(SP.movesText(s, steps[i - 1], steps[i]), /—|undefined/);
      }
    }
  }
});

test("target notes take the scale's own note names; a leap is a full sentence", () => {
  const hijaz = scaleOf("hijaz", 2);
  const L = win.ScaleChords.ladder(hijaz);
  const dim = L.chordAt(1, "dim");
  assert.deepEqual(Array.from(SP.targets(hijaz, dim), (n) => n.name), ["E♭", "F♯", "A"]);
  assert.equal(SP.movesText(hijaz, L.chordAt(10, "min"), dim), "Hold E♭. G down to F♯. G up to A.");
  // Outside the scale the chord's own spelling stands.
  const penta = scaleOf("epirus_penta_minor", 0);
  const P = win.ScaleChords.ladder(penta);
  assert.deepEqual(Array.from(SP.targets(penta, P.chordAt(7, "maj")), (n) => n.name), ["G", "B", "D"]);
  for (const id of ["hijaz", "rast", "ionian", "nikriz", "epirus_penta_minor", "miroloi"]) {
    const s = scaleOf(id, 0);
    for (const p of SP.forScale(s)) {
      for (let i = 1; i < p.steps.length; i++) {
        const text = SP.movesText(s, p.steps[i - 1], p.steps[i]);
        if (text) assert.match(text, /^[A-Z]/, id + " " + p.id);
        assert.doesNotMatch(text, /\. [a-z]/, id + " " + p.id + ": " + text);
      }
    }
  }
});

test("a Harmony matrix row that reports a teacher's chord carries his name", () => {
  const bank = list("hijaz", 2).filter((p) => p.kind === "bank");
  const who = (roman) => bank.find((p) => Array.from(p.romans).join(" ") === roman).who;
  assert.equal(who("I ♭II I"), CP.TEACHERS.mystakidis);
  assert.equal(who("I iv I"), "Harmony matrix");
});

test("a chord's notes agree with its name in every key, and ids name the row inside its scale", () => {
  let checked = 0;
  for (const s of SL.SCALES) {
    for (let pc = 0; pc < 12; pc++) {
      for (const acc of ["sharp", "flat"]) {
        const scale = scaleOf(s.id, pc, acc);
        for (const p of SP.forScale(scale)) {
          assert.ok(p.id.startsWith(s.id + "/"), p.id);
          for (const c of p.steps) {
            const notes = SP.targets(scale, c);
            const where = s.id + " " + pc + " " + acc + " " + c.symbol;
            assert.ok(c.symbol.startsWith(notes[0].name), where + ": " + notes.map((n) => n.name).join(" "));
            assert.equal(new Set(notes.map((n) => n.name)).size, notes.length, where);
            checked++;
          }
        }
      }
    }
  }
  assert.ok(checked > 5000);
  // The same row in another key keeps its id; another scale's row never has it.
  const ids = (id, pc) => list(id, pc).map((p) => p.id);
  assert.deepEqual(ids("hijaz", 2), ids("hijaz", 7));
  assert.equal(ids("hijaz", 2).filter((x) => ids("ousak_zotos", 2).includes(x)).length, 0);
  // E flat Hijaz: the chord on the flat 2nd is named E, and so are its notes.
  const eb = scaleOf("hijaz", 3);
  const flat2 = win.ScaleChords.ladder(eb).chordAt(1, "maj");
  assert.equal(flat2.symbol, "E");
  assert.deepEqual(Array.from(SP.targets(eb, flat2), (n) => n.name), ["E", "G♯", "B"]);
});
