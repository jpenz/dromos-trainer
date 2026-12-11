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
      assert.equal(p.romans.length, p.steps.length);
      for (const s of Array.from(p.steps)) {
        assert.ok(CS.type(s.type), where);
        assert.ok(s.bars >= 1 && s.bars <= 4, where);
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

test("the teachers' cadences lead, as they give them", () => {
  // Zotos: Rast closes V to I; Hijaz closes on the minor chord a tone below.
  assert.equal(line(list("rast", 0)[0]), "C G C");
  assert.equal(list("rast", 0)[0].kind, "cadence");
  assert.equal(list("rast", 0)[0].who, CP.TEACHERS.zotos);
  assert.equal(line(list("hijaz", 2)[0]), "D Cm D");
  assert.deepEqual(Array.from(list("hijaz", 2)[0].romans), ["I", "♭vii", "I"]);
  assert.equal(line(list("neveser", 9, "sharp")[0]), "Am E Am");
  // Pogoni minor: his cadence has the major chord on the 5th.
  assert.equal(line(list("epirus_penta_minor", 0)[0]), "Cm G Cm");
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
