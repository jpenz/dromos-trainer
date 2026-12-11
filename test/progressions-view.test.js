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
const FILES = ["js/tuning.js", "js/theory.js", "js/modes.js", "js/scale-library.js", "js/neck-explorer.js", "js/explorer.js",
  "js/chord-shapes.js", "js/chord-practice.js", "js/scale-chords.js", "js/chords-page.js",
  "js/scale-families.js", "js/scale-progressions.js", "js/progressions-view.js"];
const win = load(FILES);
const PV = win.ProgressionsView;
const SL = win.ScaleLibrary;
const M = win.ExplorerModel;
const tuningOf = (id) => win.Tuning.TUNINGS.find((t) => t.id === id);
const LAOUTO = tuningOf("laouto4");

// Results come from another vm realm: Array.from (or a JSON clone) before deepEqual.
const clone = (v) => JSON.parse(JSON.stringify(v));
// The scale as both pages hand it over: the library id on every instrument.
const scaleOf = (id, rootPc, acc) => ({ id, base: id, rootPc, acc: acc || "flat", offsets: Array.from(SL.get(id).offsets) });
const chordsOf = (rows) => Array.from(rows, (r) => PV.rowChords(r));
const KIND_ORDER = ["phrase", "cadence", "loop", "bank", "scale"];

// ---- the rows: shape and rules, built against the data module's API ------------

test("every row has a label, a source or a who, boxes with notes, and the list keeps the kind order", () => {
  for (const [id, pc] of [["hijaz", 2], ["epirus_penta_minor", 0], ["miroloi", 0], ["ionian", 0], ["lydian", 0], ["ousak_zotos", 0]]) {
    const rows = Array.from(PV.rowsFor(scaleOf(id, pc)));
    assert.ok(rows.length > 0, id);
    const kinds = rows.map((r) => KIND_ORDER.indexOf(r.kind));
    assert.deepEqual(kinds, kinds.slice().sort((a, b) => a - b), id + ": phrase, cadence, loop, bank, scale");
    for (const r of rows) {
      assert.ok(r.title, id);
      assert.ok(r.id.startsWith(id + "/"), "ids carry the scale: " + r.id);
      assert.ok(r.boxes.length > 0 && r.boxes.every((b) => b.symbol && (b.rootOnly || b.notes.length)), r.id);
      assert.ok(r.boxes.every((b) => b.rootOnly || b.notes.filter((n) => n.lead).length === 1), "one lead note per box: " + r.id);
      if (r.ours) assert.equal(r.tag, "Practice order");
      if (r.kind === "bank" && !r.ours) assert.ok(r.tag, "bank rows carry their tier: " + r.id);
      if (r.source) assert.match(r.source.text, /^\S.*(, pages? \S+)?$/);
    }
  }
});

test("D Hijaz: the laouto tiles by number, and the target line on the cadence's second chord", () => {
  const sc = scaleOf("hijaz", 2);
  const tiles = Array.from(PV.chartTiles(LAOUTO, sc, true, "chord", { barre: false, reach: "all" }));
  const main = tiles.filter((t) => !t.extra).map((t) => t.symbol);
  assert.deepEqual(main, ["D", "E♭°7", "F♯°", "Gm", "A°", "B♭+", "Cm"]);
  assert.ok(tiles.filter((t) => !t.extra).every((t) => t.grip), "every number has a first grip on the laouto");
  const rows = Array.from(PV.rowsFor(sc));
  const cadence = rows.find((r) => r.kind === "cadence");
  assert.ok(cadence);
  const i = cadence.steps.findIndex((s) => s.symbol === "Cm");
  assert.ok(i > 0, "the cadence goes through Cm");
  const step = PV.stepChords(cadence, i);
  const line = PV.targetLine(sc, step.chord, step.prev);
  assert.equal(line.aim, "On Cm aim for E♭ (the 3rd), then C and G.");
  assert.equal(line.outside, "");
  assert.match(line.from, /^From D: /);
  assert.deepEqual(clone(cadence.boxes[i].notes.filter((n) => n.lead).map((n) => n.name)), ["E♭"]);
});

test("a note outside the scale is in parentheses in a box and named in the line", () => {
  const sc = scaleOf("epirus_penta_minor", 0);
  const rows = Array.from(PV.rowsFor(sc));
  const row = rows.find((r) => r.boxes.some((b) => b.symbol === "G"));
  assert.ok(row, "a row goes through G: " + chordsOf(rows).join(" / "));
  const box = row.boxes.find((b) => b.symbol === "G");
  assert.equal(PV.notesText(box), "G (B) (D)");
  assert.match(PV.boxSpoken(box), /B, not in the scale/);
  const line = PV.targetLine(sc, row.steps[row.boxes.indexOf(box)], null);
  assert.equal(line.outside, "B and D are not in the scale.");
});

test("a root-only chord reads Root only, in the box and in words", () => {
  const rows = Array.from(PV.rowsFor(scaleOf("miroloi", 0)));
  const box = rows.flatMap((r) => r.boxes).find((b) => b.rootOnly);
  assert.ok(box, "the miroloi has a root-only chord");
  assert.equal(PV.notesText(box), "Root only");
  assert.doesNotMatch(PV.boxSpoken(box), /♭|♯/);
});

test("lengths, stepping and finding a chord in a row", () => {
  assert.equal(PV.lengthLabel(1, "bars"), "");
  assert.equal(PV.lengthLabel(2, "bars"), "2 bars");
  assert.equal(PV.lengthLabel(1, "beats"), "1 beat");
  assert.equal(PV.wrapStep(3, 2, 1), 0);
  assert.equal(PV.wrapStep(3, 0, -1), 2);
  const steps = [{ rootPc: 2, type: "maj" }, { rootPc: 0, type: "min" }, { rootPc: 2, type: "maj" }];
  assert.equal(PV.findStep(steps, { rootPc: 2, type: "maj" }, 1), 2);
  assert.equal(PV.findStep(steps, { rootPc: 7, type: "min" }, 0), -1);
  assert.equal(PV.listWords(["G", "D"]), "G and D");
});

test("keepOpen: the same row in another key or spelling stays open; another scale's rows close it", () => {
  const d = Array.from(PV.rowsFor(scaleOf("hijaz", 2)));
  const open = { id: d[0].id, step: 2 };
  const e = Array.from(PV.rowsFor(scaleOf("hijaz", 4)));
  assert.deepEqual(clone(PV.keepOpen(e, open)), open, "a new key keeps the row and its step");
  const sharp = Array.from(PV.rowsFor(scaleOf("hijaz", 2, "sharp")));
  assert.deepEqual(clone(PV.keepOpen(sharp, open)), open, "a new spelling keeps the row and its step");
  const other = Array.from(PV.rowsFor(scaleOf("ousak_zotos", 2)));
  assert.equal(PV.keepOpen(other, open), null, "another scale never has the row");
  assert.deepEqual(clone(PV.keepOpen([{ id: "a", steps: [1, 2] }], { id: "a", step: 9 })), { id: "a", step: 1 });
});

// ---- create(): the block's behaviour, without a page ---------------------------

function fresh() {
  // One module per test: the shared place starts empty.
  return load(FILES).ProgressionsView;
}
test("create(): a row opened stays open by id across a key change and closes on a scale change", () => {
  const V = fresh();
  V.setProfile("p1");
  const block = V.create({});
  block.update(scaleOf("hijaz", 2));
  const id = block.rows()[0].id;
  block.openRow(id, 1);
  assert.equal(block.current().step, 1);
  block.update(scaleOf("hijaz", 7));
  assert.ok(block.current(), "a new key keeps it");
  assert.equal(block.current().row.id, id);
  assert.equal(block.current().step, 1);
  block.update(scaleOf("ousak_zotos", 7));
  assert.equal(block.current(), null, "a new scale closes it");
});

test("create(): a spelling change keeps the chord and the step", () => {
  const V = fresh();
  V.setProfile("p1");
  const block = V.create({});
  block.update(scaleOf("hijaz", 2, "flat"));
  const cadence = block.rows().find((r) => r.kind === "cadence");
  block.openRow(cadence.id, 1);
  const before = block.current().chord;
  block.update(scaleOf("hijaz", 2, "sharp"));
  const after = block.current();
  assert.ok(after);
  assert.equal(after.step, 1);
  assert.ok(V.sameChord(before, after.chord), "the same chord");
});

test("create(): the open row is the player's; another profile starts closed", () => {
  const V = fresh();
  V.setProfile("p1");
  const a = V.create({});
  a.update(scaleOf("hijaz", 2));
  a.openRow(a.rows()[0].id, 0);
  const b = V.create({});
  b.update(scaleOf("hijaz", 2));
  assert.ok(b.current(), "the other page sees the same open row");
  V.setProfile("p2");
  b.update(scaleOf("hijaz", 2));
  assert.equal(b.current(), null);
  V.setProfile("p1");
  b.update(scaleOf("hijaz", 2));
  assert.equal(b.current(), null, "nothing leaks back either");
});

test("create(): stepping wraps and a chord chosen elsewhere moves the row or closes it", () => {
  const V = fresh();
  V.setProfile("p1");
  const changes = [];
  const block = V.create({ onChange: (cur) => changes.push(cur ? cur.step : null) });
  block.update(scaleOf("hijaz", 2));
  const row = block.rows().find((r) => r.kind === "cadence");
  block.openRow(row.id, 0);
  block.move(-1);
  assert.equal(block.current().step, row.steps.length - 1);
  const cm = row.steps.find((s) => s.symbol === "Cm");
  assert.equal(block.follow(cm), true);
  assert.equal(block.current().chord.symbol, "Cm");
  assert.equal(block.follow({ rootPc: 9, type: "dim" }), false);
  assert.equal(block.current(), null);
  assert.deepEqual(changes.slice(0, 2), [0, row.steps.length - 1]);
});

// ---- the neck ------------------------------------------------------------------

test("target view on the neck: chord notes by role, the lead ringed, a note outside the scale hollow", () => {
  const st = Object.assign(M.cleanPrefs(null), { root: 0, acc: "flat", offsets: Array.from(SL.get("epirus_penta_minor").offsets), base: "epirus_penta_minor", from: 0, to: 7, labels: "degrees" });
  const sc = scaleOf("epirus_penta_minor", 0);
  const targets = Array.from(win.ScaleProgressions.targets(sc, { rootPc: 7, type: "maj", symbol: "G" }));
  const items = clone(M.targetMarkers(st, LAOUTO, targets, { from: 0, to: 7 }));
  const hits = items.filter((i) => i.kind === "on" || i.kind === "open");
  assert.deepEqual([...new Set(hits.map((i) => i.pc))].sort((a, b) => a - b), [2, 7, 11]);
  assert.ok(hits.filter((i) => i.pc === 11 || i.pc === 2).every((i) => i.kind === "open"), "B and D are hollow");
  assert.ok(hits.filter((i) => i.pc === 7).every((i) => i.kind === "on"), "G is filled");
  const lead = targets.find((t) => t.lead);
  assert.ok(hits.filter((i) => i.ring).every((i) => i.pc === lead.pc) && hits.some((i) => i.ring));
  assert.ok(items.filter((i) => i.kind === "dim").every((i) => i.role === "other" && i.label === ""));
  assert.deepEqual(clone(PV.targetLegend(targets)).map((x) => x.role), ["root", "third", "fifth"]);
});

test("the phone neck lies down on seven frets in target view only", () => {
  const st = { from: 0, to: 12 };
  const narrowFits = (from, to) => to - from <= 7;
  assert.deepEqual(clone(M.shownRange(st, false, true, narrowFits)), { from: 0, to: 12, upright: true });
  assert.deepEqual(clone(M.shownRange(st, true, true, narrowFits)), { from: 0, to: 6, upright: false });
  assert.deepEqual(clone(M.shownRange(st, true, false, narrowFits)), { from: 0, to: 12, upright: false });
});

// ---- the page contract ---------------------------------------------------------

test("every pg- class the scripts use has a rule in the stylesheet", () => {
  const css = read("css/styles.css");
  const used = new Set();
  for (const file of ["js/progressions-view.js", "js/explorer.js", "js/chords-page.js"]) {
    for (const m of read(file).matchAll(/(?<![\w-])pg-[a-z][a-z0-9-]*/g)) used.add(m[0]);
  }
  assert.ok(used.size > 10);
  const missing = [...used].filter((c) => !new RegExp("\\." + c + "(?![\\w-])").test(css));
  assert.deepEqual(missing, []);
});

test("player copy in the new block has no em dash and no italics", () => {
  const src = read("js/progressions-view.js");
  assert.ok(!src.includes("—"));
  assert.ok(!/<(i|em)>/.test(src));
});
