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
const win = load(["js/tuning.js", "js/scale-library.js", "js/chord-shapes.js", "js/chord-practice.js", "js/scale-families.js", "js/teaching-notes.js"]);
const TN = win.TeachingNotes;
const SF = win.ScaleFamilies;
const SL = win.ScaleLibrary;
const CP = win.ChordPractice;

test("every teaching note names a teacher, a listed source and a page, and stays short", () => {
  assert.ok(TN.NOTES.length >= 60);
  const ids = new Set(), texts = new Set();
  const topics = Array.from(TN.TOPICS, (t) => t.id);
  for (const x of TN.NOTES) {
    assert.ok(!ids.has(x.id)); ids.add(x.id);
    assert.ok(!texts.has(x.says), "said once: " + x.says); texts.add(x.says);
    assert.ok(TN.WHO[x.who], x.id + " names a teacher");
    assert.ok(CP.SOURCES[x.src], x.id + " cites a listed source");
    assert.match(x.page, /^\d+(-\d+)?(, \d+(-\d+)?)*$/, x.id);
    assert.ok(x.says.length >= 20 && x.says.length <= 200, x.id + " " + x.says.length);
    assert.doesNotMatch(x.says, /—|\s{2,}/, x.id);
    assert.match(x.says, /[.]$/, x.id + " ends as a sentence");
    assert.ok((x.dromos === null) !== (x.topic === null), x.id + " is about a dromos or a topic");
    if (x.topic) assert.ok(topics.includes(x.topic), x.id);
    if (x.dromos) for (const name of x.dromos) assert.ok(SF.ZOTOS[name], x.id + " " + name);
  }
  for (const t of topics) assert.ok(TN.forTopic(t).length >= 3, t);
  assert.deepEqual(Array.from(TN.forTopic("nope")), []);
  assert.deepEqual(Array.from(TN.forTopic(null)), []);
});

test("notes reach a scale through the name Zotos gives its notes", () => {
  const says = (id) => Array.from(TN.forScale(id), (x) => x.says);
  assert.ok(says("hijaz").some((s) => /diminished/.test(s)));
  // The same notes under two library names get the same teaching.
  assert.deepEqual(says("neveser"), says("niavent_neveser"));
  assert.deepEqual(says("evic"), says("piraeotikos"));
  assert.ok(says("piraeotikos").some((s) => /Piraiotikos wrong/.test(s)));
  // A family note reaches every member.
  for (const id of ["nikriz", "niavent_minor", "neveser"]) assert.ok(says(id).some((s) => /chromatically/.test(s)), id);
  // Every dromos he teaches has at least one note; scales he does not teach have none.
  for (const name of Object.keys(SF.ZOTOS)) assert.ok(TN.forScale(SF.ZOTOS[name].ids[0]).length >= 1, name);
  for (const id of ["ionian", "dorian", "blues", "miroloi", "nope"]) assert.deepEqual(says(id), [], id);
  assert.ok(SL.get("dorian"));
});

test("search reads the text and the teacher, any word order", () => {
  const hits = (q) => Array.from(TN.search(q), (x) => x.id);
  assert.ok(hits("pena").length >= 3);
  assert.ok(hits("mystakidis frets").length === 1);
  assert.deepEqual(hits("frets mystakidis"), hits("mystakidis frets"));
  assert.ok(hits("ΜΕΜΕΤΗΣ").length === 1, "Greek, accents ignored");
  assert.deepEqual(hits("x"), []);
  assert.deepEqual(hits(""), []);
  assert.deepEqual(hits("zzzz"), []);
});

test("a note or a family line reads on its own: it names its family, its rule and its player", () => {
  const leans = /\b(this family|the rule|that rule|this dromos)\b/i;
  for (const x of TN.NOTES) {
    assert.doesNotMatch(x.says, leans, x.id);
    // A thesis note is about someone else, so it has to name him before "he" or "his".
    if (x.who === "thesis") {
      const he = x.says.search(/\b(he|his)\b/i);
      const name = x.says.search(/Zotos|Mystakidis|Grigoriadis|Hatzopoulos/);
      if (he >= 0) assert.ok(name >= 0 && name < he, x.id + ": " + x.says);
    }
  }
  for (const f of SF.FAMILIES) for (const text of [f.says, f.kept]) assert.doesNotMatch(text, leans, f.id);
  assert.doesNotMatch(TN.WHO.thesis, /author/i, "the thesis author has a name");
});
