import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

function load() {
  const window = {};
  const context = vm.createContext({ console, window });
  for (const file of ["js/tuning.js", "js/scale-library.js", "js/chord-shapes.js", "js/chord-practice.js"]) {
    vm.runInContext(read(file), context, { filename: file });
  }
  return window;
}
const win = load();
const CP = win.ChordPractice;
const CS = win.ChordShapes;
const SL = win.ScaleLibrary;
const clone = (v) => JSON.parse(JSON.stringify(v));
const mod12 = (n) => ((n % 12) + 12) % 12;
const NAMES = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const named = (list, tonic) => Array.from(list, (ch) => NAMES[mod12(tonic + ch.semis)] + CS.type(ch.type).symbol);

test("every teacher set is well formed and cites a listed source", () => {
  const ids = Object.keys(CP.SETS);
  assert.ok(ids.length >= 13);
  for (const id of ids) {
    assert.ok(CP.SETS[id].length >= 1, id);
    for (const entry of CP.SETS[id]) {
      assert.ok(CP.TEACHERS[entry.teacher], id + " teacher " + entry.teacher);
      assert.ok(CP.SOURCES[entry.source], id + " source " + entry.source);
      assert.ok(entry.chords.length >= 1 && entry.chords.length <= 5, id + ": a few main chords");
      for (const ch of entry.chords.concat(entry.cadence || [])) {
        assert.ok(Number.isInteger(ch.semis) && ch.semis >= 0 && ch.semis <= 11, id);
        assert.ok(CS.type(ch.type), id + " type " + ch.type);
        if (ch.alt) assert.ok(CS.type(ch.alt), id + " alt " + ch.alt);
      }
      assert.equal(entry.chords[0].semis, 0, id + " starts on the tonic");
      if (entry.cadence) assert.equal(entry.cadence[entry.cadence.length - 1].semis, 0, id + " cadence ends on the tonic");
      assert.doesNotMatch(entry.note, /—/);
    }
  }
  for (const key of Object.keys(CP.SOURCES)) {
    const s = CP.SOURCES[key];
    assert.ok(s.cite.length > 20 && s.type.length > 3 && /^https?:\/\//.test(s.url), key);
    assert.doesNotMatch(s.url, /facebook|linkedin/i);
  }
});

test("a set belongs to a scale by its notes, never by its name", () => {
  // Every set key is either a scale id or reached through an alias, and every
  // scale id that reaches a set has exactly the notes the thesis prints.
  const reach = {};
  for (const scale of SL.SCALES) {
    const list = CP.forScale(scale.id);
    if (!list.length) continue;
    const key = Object.prototype.hasOwnProperty.call(CP.ALIAS, scale.id) ? CP.ALIAS[scale.id] : scale.id;
    assert.equal(scale.offsets.join(","), CP.SET_NOTES[key], `${scale.id} has the notes of set ${key}`);
    reach[key] = true;
  }
  assert.deepEqual(Object.keys(reach).sort(), Object.keys(CP.SETS).sort(), "every set is reachable from a scale");
  assert.deepEqual(Object.keys(CP.SET_NOTES).sort(), Object.keys(CP.SETS).sort());
  // The two Houzam and two Segiah entries split by their 6th, not their name.
  assert.equal(CP.forScale("houzam_list"), CP.forScale("segiah_forum"));
  assert.equal(CP.forScale("houzam_forum"), CP.forScale("segiah_list"));
  assert.notEqual(CP.forScale("houzam_list"), CP.forScale("houzam_forum"));
  // Same notes under another dromos name do not inherit a set.
  assert.equal(CP.forScale("poimenikos").length, 0);
  assert.equal(CP.forScale("ionian").length, 0);
  assert.equal(CP.forScale("__proto__").length, 0);
  assert.equal(CP.forScale(null).length, 0);
});

test("the sets read back as the chord names the theses print", () => {
  const row = (id, teacher) => CP.forScale(id).find((e) => e.teacher === teacher);
  // Sarakatsianos prints Zotos's chords from C (Hijaz, Hijazkar, Rast, pentatonics) and from A.
  assert.deepEqual(named(row("hijaz", "zotos").chords, 0), ["C", "D♭°7", "Fm", "B♭m"]);
  assert.deepEqual(named(row("hijaz", "zotos").cadence, 0), ["B♭m", "C"]);
  assert.deepEqual(named(row("hijazkar", "zotos").chords, 0), ["C", "D♭", "Fm", "B°7"]);
  assert.deepEqual(named(row("hijazkar", "zotos").cadence, 0), ["B°7", "D♭", "C"]);
  assert.deepEqual(named(row("rast", "zotos").chords, 0), ["C", "Dm", "F", "G"]);
  assert.deepEqual(named(row("ousak", "zotos").chords, 9), ["Am", "Dm", "Gm"]);
  assert.deepEqual(named(row("karsigar", "zotos").chords, 9), ["Am", "Cm", "D", "G"]);
  assert.deepEqual(named(row("nikriz", "zotos").chords, 9), ["Am", "C°7", "E"]);
  assert.deepEqual(named(row("harmonic_minor", "zotos").chords, 9), ["Am", "Dm", "E"]);
  assert.deepEqual(named(row("sabah", "zotos").chords, 9), ["Am", "C", "Gm"]);
  assert.deepEqual(named(row("epirus_penta_major", "zotos").chords, 0), ["C", "F", "G"]);
  assert.deepEqual(named(row("epirus_penta_minor", "zotos").chords, 0), ["Cm7", "B♭"]);
  assert.deepEqual(named(row("houzam_forum", "zotos").chords, 0), ["C", "Fm", "G"]);
  assert.deepEqual(named(row("segiah_forum", "zotos").chords, 0), ["C", "F", "G"]);
  // Skotis and Machairiotis print Mystakidis's chords from D (and C for Nikriz and Rast).
  assert.deepEqual(named(row("hijaz", "mystakidis").chords, 2), ["D", "E♭", "Gm", "Cm"]);
  assert.deepEqual(named(row("hijazkar", "mystakidis").chords, 2), ["D", "E♭", "Gm", "A"]);
  assert.deepEqual(named(row("ousak", "mystakidis").chords, 2), ["Dm", "Gm", "Cm"]);
  assert.deepEqual(named(row("karsigar", "mystakidis").chords, 2), ["Dm", "Fm", "G", "Cm"]);
  assert.deepEqual(named(row("nikriz", "mystakidis").chords, 0), ["Cm", "F♯°", "G"]);
  assert.deepEqual(named(row("sabah", "mystakidis").chords, 2), ["Dm", "F", "C"]);
  assert.deepEqual(named(row("segiah_list", "mystakidis").chords, 2), ["D", "Gm", "A"]);
  assert.deepEqual(named(row("houzam_list", "mystakidis").chords, 2), ["D", "G", "A"]);
  assert.deepEqual(named(row("niavent_neveser", "mystakidis").chords, 2), ["Dm", "A♭°", "A"]);
  // Zotos plays a diminished chord on the flat 2nd of Hijaz; Mystakidis a major one.
  assert.equal(row("hijaz", "zotos").chords[1].type, "dim7");
  assert.equal(row("hijaz", "mystakidis").chords[1].type, "maj");
});

test("every teacher chord can be held on the laouto", () => {
  const lao = win.Tuning.TUNINGS.find((t) => t.id === "laouto4");
  for (const id of Object.keys(CP.SETS)) {
    for (const entry of CP.SETS[id]) {
      for (const ch of entry.chords.concat(entry.cadence || [])) {
        for (let tonic = 0; tonic < 12; tonic++) {
          assert.ok(CS.shapes(lao, tonic + ch.semis, ch.type).length > 0, `${id} ${ch.type} from ${tonic}`);
        }
      }
    }
  }
});

test("the printed chart is recorded grip by grip and every entry is a real grip", () => {
  const lao = win.Tuning.TUNINGS.find((t) => t.id === "laouto4");
  assert.equal(CP.printed("laouto4", 2, "maj", "2-2-4-0"), "kithara2003");
  assert.equal(CP.printed("laouto4", 14, "maj", "2-2-4-0"), "kithara2003", "the root is read as a pitch class");
  assert.equal(CP.printed("laouto4", 2, "maj", "2-2-4-5"), null);
  assert.equal(CP.printed("guitar", 2, "maj", "x-x-0-2-3-2"), null);
  assert.equal(CP.printed("__proto__", 2, "maj", "2-2-4-0"), null);
  const keys = Object.keys(CP.PRINTED.laouto4);
  assert.equal(keys.length, 18);
  for (const key of keys) {
    const [rootPc, typeId, grip] = key.split(":");
    assert.ok(CP.SOURCES[CP.PRINTED.laouto4[key]]);
    assert.ok(CS.shapes(lao, Number(rootPc), typeId).some((s) => s.id === grip), key + " is a grip the engine finds");
  }
});

test("the teaching points name who holds each view and stay short", () => {
  assert.deepEqual(clone(CP.VIEWS.map((x) => x.id)), ["role", "third", "fingers"]);
  for (const view of CP.VIEWS) {
    assert.ok(view.title.length <= 40);
    for (const p of view.points) {
      assert.ok(p.who.length > 0 && p.says.length <= 190, view.id);
      assert.ok(CP.SOURCES[p.source], view.id + " cites a listed source");
      assert.doesNotMatch(p.says, /—/);
    }
  }
  // The disagreement about the 3rd is shown as a disagreement.
  const third = CP.VIEWS.find((x) => x.id === "third").points.map((p) => p.who);
  assert.ok(third.includes("Christos Zotos") && third.includes("Dimitris Mystakidis"));
  assert.doesNotMatch(read("js/chord-practice.js"), /#[0-9a-fA-F]{6}\b|rgba?\(/);
});
