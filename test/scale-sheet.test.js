import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const FILES = ["js/tuning.js", "js/scale-library.js", "js/neck-explorer.js", "js/explorer.js", "js/chord-shapes.js", "js/chord-practice.js",
  "js/scale-chords.js", "js/chords-page.js", "js/scale-families.js", "js/scale-progressions.js", "js/progressions-view.js", "js/scale-picker.js",
  "js/teaching-notes.js", "js/scale-sheet.js"];
function load() {
  const context = vm.createContext({ console, window: {} });
  FILES.forEach((file) => vm.runInContext(read(file), context, { filename: file }));
  return context.window;
}
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const deq = (a, b, m) => assert.deepEqual(clone(a), clone(b), m);
const w = load();
const SS = w.ScaleSheet, SL = w.ScaleLibrary, SF = w.ScaleFamilies, TN = w.TeachingNotes, CP = w.ChordPractice, SP = w.ScalePicker, PV = w.ProgressionsView;

const scale = (id, rootPc, acc) => ({ id, rootPc, acc: acc || "flat", name: SL.get(id).name, offsets: Array.from(SL.get(id).offsets) });
const ids = (m) => clone(m.sections.map((s) => s.id));
const section = (m, id) => m.sections.find((s) => s.id === id);

test("the title reads as the page title: About, the key, the scale's short name", () => {
  assert.equal(SS.title(scale("nikriz", 2)), "About D " + SP.shortName(SL.get("nikriz").name));
  assert.equal(SS.title(scale("hijaz", 1, "sharp")), "About C♯ Hijaz");
  assert.equal(SS.title(null), "");
});

const andList = (list) => (list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1]);
const stop = (t) => String(t).replace(/\.$/, "");

test("D Nikriz: every section, in order, in its band, from the data modules", () => {
  const m = SS.sheetModel(scale("nikriz", 2));
  deq(ids(m), ["notes", "family", "moves", "tunes", "teachers", "sources"]);
  deq(m.sections.map((s) => s.band), ["scale", "scale", "scale", "scale", "teachers", "sources"]);
  const notes = section(m, "notes");
  assert.equal(notes.note, SL.get("nikriz").note, "the library's note leads the Notes section");
  assert.equal(notes.key, "D");
  deq(notes.names, SL.spell("D", SL.get("nikriz").offsets, { prefer: "flat" }));
  assert.ok(!("formula" in notes) && !("same" in notes), "no Degrees row, no Same notes line");
  // Every extra note is on exactly one line.
  deq(notes.extras.flatMap((x) => x.degrees).sort(), Array.from(SL.extras("nikriz"), (x) => x.degree).sort());
  const fam = section(m, "family");
  const sibs = Array.from(SF.siblings("nikriz"), (x) => SP.flowName(x.id));
  assert.equal(fam.label, "Family: " + SP.flowName("nikriz") + ", with " + andList(sibs));
  assert.equal(fam.says.who, TN.WHO.zotos);
  assert.equal(fam.says.text, SF.familyOf("nikriz").says);
  assert.equal(fam.kept.who, TN.WHO.thesis, "what the thesis found is said by the thesis");
  const moves = section(m, "moves");
  deq(moves.rows.map((r) => r.text), Array.from(SP.flowChips("nikriz"), (c) => c.text));
  moves.rows.forEach((r) => assert.equal(r.source.text, PV.sourceOf({ src: r.flow.src, page: r.flow.page }).text));
  deq(section(m, "tunes").tunes, Array.from(CP.tunes("nikriz")));
  deq(section(m, "teachers").notes.map((n) => n.says), Array.from(TN.forScale("nikriz"), (n) => n.says));
  assert.ok(!ids(SS.sheetModel(scale("nikriz", 2), { tunes: false })).includes("tunes"), "the Chords page leaves the tunes out");
});

test("a scale with no family reads Family: none and its own line", () => {
  const lone = SL.SCALES.map((s) => s.id).filter((id) => !SF.familyOf(id) && SF.alone(id));
  assert.ok(lone.length > 0);
  for (const id of lone) {
    const fam = section(SS.sheetModel(scale(id, 0)), "family");
    assert.equal(fam.label, "Family: none", id);
    assert.equal(fam.says.text, SF.alone(id).says, id);
  }
});

test("two extra notes with the same line are one row with one citation", () => {
  let merged = 0;
  for (const s of SL.SCALES) {
    const raw = Array.from(SL.extras(s.id));
    const lines = SS.extraLines(s.id);
    deq(lines.flatMap((x) => x.degrees).sort(), raw.map((x) => x.degree).sort(), s.id + ": each extra note once");
    lines.forEach((x) => {
      const same = raw.filter((r) => x.degrees.indexOf(r.degree) >= 0);
      assert.equal(new Set(same.map((r) => r.role + "|" + stop(r.says))).size, 1, s.id + ": one line per role and text");
      assert.ok(x.text.startsWith(andList(x.degrees.map((d) => "(" + d + ")")) + " "), s.id + ": " + x.text);
      assert.ok(x.text.endsWith(stop(same[0].says) + "."));
      if (x.degrees.length > 1) merged++;
    });
  }
  assert.ok(merged > 0, "the data has at least one pair to join");
});

test("a move reads as sentences, ending with where it was seen", () => {
  for (const s of SL.SCALES) {
    const sec = SS.movesSection({ id: s.id, rootPc: 2, acc: "flat", name: s.name });
    if (!sec) continue;
    sec.rows.forEach((r) => {
      r.sentences.forEach((t) => assert.match(t, /^[A-Z].*\.$/, s.id + ": " + t));
      const f = r.flow;
      const seen = r.sentences[r.sentences.length - 1];
      assert.equal(seen, SS.seenSentence(f));
      if (f.seen === "taximi") assert.equal(seen, "Seen in Zotos's " + stop(f.where) + ".");
      else if (f.seen === "rule") assert.equal(seen, stop(f.seenText) + ".");
      else assert.equal(seen, "Seen in " + stop(f.where) + ".");
      // A move with nothing else to say is the one sentence.
      if (!f.altered && !SP.changesText(s.id, f.changes) && !(f.at && f.partLabel)) deq(r.sentences, [seen]);
    });
  }
});

test("citations: the page alone in the sheet, once for two lines in a row from the same pages", () => {
  // A no-break space keeps "p." with its number.
  assert.equal(SS.pageLabel("58"), "p.\u00a058");
  assert.equal(SS.pageLabel("55, 59, 61"), "pp.\u00a055, 59, 61");
  assert.equal(SS.pageLabel("105-106"), "pp.\u00a0105-106");
  assert.equal(SS.pageLabel(""), "");
  const a = { url: "u", page: "1" }, b = { url: "u", page: "2" };
  deq(SS.showCites([a, a, b, null, b]), [false, true, true, false, true]);
  // With speakers given, only one speaker's consecutive lines merge.
  deq(SS.showCites([a, a, a], ["Zotos", "Zotos", "Mystakidis"]), [false, true, true]);
  // Moves to: every row keeps its own page link, even two rows from the same pages.
  const rast = SS.sheetModel(scale("rast", 0));
  const mv = section(rast, "moves");
  assert.ok(mv.rows.some((r, i) => SS.showCites([r.source, (mv.rows[i + 1] || {}).source])[0] === false), "Rast has two moves from the same pages");
  const mhtml = SS.sheetHtml({ title: "", sections: [mv] });
  assert.equal((mhtml.match(/class="ss-src"/g) || []).length, mv.rows.filter((r) => r.source).length);
  // Nikriz: Zotos and the thesis share a source and pages, so one citation, after the thesis.
  const m = SS.sheetModel(scale("nikriz", 2));
  const fam = section(m, "family");
  assert.equal(fam.says.source.text, fam.kept.source.text);
  const html = SS.sheetHtml({ title: "", sections: [fam] });
  assert.equal((html.match(/class="ss-src"/g) || []).length, 1);
  assert.ok(html.indexOf(fam.kept.text) < html.indexOf('class="ss-src"'), "after the second line");
  assert.match(html, new RegExp(`aria-label="${fam.kept.source.text}">${SS.pageLabel(fam.kept.source.page)}</a>`));
});

test("what the teachers say: all of them up to four, else three and Show N more", () => {
  assert.equal(SS.visibleCount(4, false), 4);
  assert.equal(SS.visibleCount(5, false), 3);
  assert.equal(SS.visibleCount(5, true), 5);
  const four = SL.SCALES.map((s) => s.id).find((id) => TN.forScale(id).length === 4) || SL.SCALES.map((s) => s.id).find((id) => TN.forScale(id).length > 0);
  const html4 = SS.sheetHtml(SS.sheetModel(scale(four, 0)));
  assert.doesNotMatch(html4, /data-ss-more/);
  assert.equal((html4.match(/class="ss-note /g) || []).length, TN.forScale(four).length);
  const extra = [1, 2, 3].map((i) => ({ id: "x" + i, kind: "chords", who: "Christos Zotos", says: "Chords: C.", source: null, scales: [] }));
  const m = SS.sheetModel(scale(four, 0), { notes: extra });
  const total = extra.length + TN.forScale(four).length;
  const html = SS.sheetHtml(m);
  assert.match(html, new RegExp(`>Show ${total - 3} more</button>`));
  assert.equal((html.match(/class="ss-note /g) || []).length, 3);
  assert.match(SS.sheetHtml(m, "ss", { allNotes: true }), />Show fewer<\/button>/);
  // The wording is the Progressions block's.
  assert.match(read("js/progressions-view.js"), /"Show fewer" : "Show " \+ \(/);
});

test("Greek words in a note or a family line are marked as Greek", () => {
  assert.equal(SS.greekHtml("The song Μήλο μου κόκκινο, then <b>"), 'The song <span lang="el">Μήλο μου κόκκινο</span>, then &lt;b&gt;');
  const greek = TN.NOTES.filter((n) => /[\u0370-\u03ff]/.test(n.says));
  assert.ok(greek.length > 0);
  greek.forEach((n) => {
    const html = SS.noteHtml(SS.noteModel(n), { cite: "full" });
    const words = n.says.match(/[\u0370-\u03ff\u1f00-\u1fff]+(?:[\s'’,.\-]+[\u0370-\u03ff\u1f00-\u1fff]+)*/g);
    words.forEach((w) => assert.ok(html.indexOf(`<span lang="el">${w}</span>`) >= 0, n.id + ": " + w));
  });
});

test("a saved or changed board has its notes only", () => {
  const m = SS.sheetModel({ id: "", rootPc: 0, acc: "flat", name: "My scale", offsets: [0, 1, 4, 5, 7] });
  deq(ids(m), ["notes"]);
  assert.equal(section(m, "notes").note, "");
  deq(section(m, "notes").extras, []);
  deq(ids(SS.sheetModel({ id: "", rootPc: 0, acc: "flat", name: "No notes", offsets: [] })), []);
});

test("a scale with no family, moves, tunes or teacher notes has its notes and sources", () => {
  const plain = SL.SCALES.map((s) => s.id).find((id) => !SF.familyOf(id) && !SF.alone(id) && !SF.flowsFrom(id).length && !CP.tunes(id).length && !TN.forScale(id).length);
  assert.ok(plain);
  deq(ids(SS.sheetModel(scale(plain, 0))), SL.get(plain).sources.length ? ["notes", "sources"] : ["notes"]);
  // On the Chords page the link to the teachers keeps a place in the teachers' band.
  const m = SS.sheetModel(scale(plain, 0), { link: { topic: "chords", text: "What the teachers say about chords" } });
  assert.ok(ids(m).includes("teachers"));
  assert.match(SS.sheetHtml(m), /href="#concepts\?topic=chords" data-ss-topic-link="chords">What the teachers say about chords<\/a>/);
});

test("sources: every source the sheet cites, once, with its type, never one the data does not give", () => {
  for (const id of ["nikriz", "rast", "sabah", "miroloi", "hijaz"]) {
    const m = SS.sheetModel(scale(id, 0));
    const list = section(m, "sources").sources;
    const urls = list.map((s) => s.url);
    assert.equal(new Set(urls).size, urls.length, id + ": once each");
    const all = new Set(Object.values(CP.SOURCES).map((s) => s.url).concat(SL.SCALES.flatMap((s) => s.sources.map((x) => x.url))));
    list.forEach((s) => { assert.ok(all.has(s.url), id + " cites " + s.url); assert.ok(s.type, id + " type"); });
    // Every cited note's source is in the list.
    section(m, "teachers") && section(m, "teachers").notes.forEach((n) => assert.ok(urls.includes(n.source.url)));
    SL.get(id).sources.forEach((s) => assert.ok(urls.includes(s.url), id + " library source"));
  }
  const known = new Set(Object.values(CP.SOURCES).map((s) => s.url));
  const outside = SL.SCALES.flatMap((s) => s.sources).find((x) => !known.has(x.url));
  assert.ok(outside);
  assert.equal(SS.libSource(outside).cite, new URL(outside.url).hostname.replace(/^www\./, ""));
  assert.equal(SS.libSource({ url: CP.SOURCES.ordoulidis2012.url, type: "academic thesis" }).id, "ordoulidis2012");
});

test("a teacher note names its teacher from WHO, its source and page, and a chip per dromos", () => {
  for (const x of TN.NOTES) {
    const m = SS.noteModel(x);
    assert.equal(m.who, TN.WHO[x.who]);
    assert.equal(m.says, x.says);
    assert.ok(m.source && m.source.url && m.source.text.indexOf(x.page) > 0, x.id + " cites its page");
    assert.equal(m.thesis, x.who === "thesis");
    assert.equal(m.scales.length > 0, !!x.dromos, x.id);
    m.scales.forEach((s) => assert.ok(SL.get(s.id), x.id + " " + s.id));
    assert.ok(SS.noteText(m).startsWith(TN.WHO[x.who] + ": "), "the speaker comes first");
  }
});

test("open by default above 600 px, closed at 600 and below; the player's choice wins", () => {
  assert.equal(SS.openNow(null, 1440), true);
  assert.equal(SS.openNow(null, 601), true);
  assert.equal(SS.openNow(null, 600), false);
  assert.equal(SS.openNow(null, 390), false);
  assert.equal(SS.openNow(true, 390), true);
  assert.equal(SS.openNow(false, 1440), false);
  const XM = w.ExplorerModel;
  assert.equal(XM.cleanPrefs({}).sheet, null);
  assert.equal(XM.cleanPrefs({ sheet: true }).sheet, true);
  assert.equal(XM.cleanPrefs({ sheet: false }).sheet, false);
  assert.equal(XM.cleanPrefs({ sheet: "yes" }).sheet, null);
});

test("Concepts: the topics, a topic's notes, search, and its empty message", () => {
  deq(clone(SS.topics()), clone(Array.from(TN.TOPICS, (t) => ({ id: t.id, label: t.label }))));
  const first = SS.conceptsView("", "");
  assert.equal(first.mode, "topic");
  assert.equal(first.topic, TN.TOPICS[0].id, "the first topic by default");
  deq(first.notes.map((n) => n.id), Array.from(TN.forTopic(TN.TOPICS[0].id), (n) => n.id));
  assert.equal(SS.conceptsView("", "nope").topic, TN.TOPICS[0].id);
  const found = SS.conceptsView("pena", "taximi");
  assert.equal(found.mode, "search");
  deq(found.notes.map((n) => n.id), Array.from(TN.search("pena"), (n) => n.id));
  assert.equal(found.message, "");
  assert.equal(found.topic, "taximi", "the topic waits for the box to be cleared");
  const none = SS.conceptsView("qqzz", "taximi");
  deq(none.notes, []);
  assert.equal(none.message, "No notes match.");
  assert.equal(none.clear, true, "a Clear search button with the empty message");
  const one = SS.conceptsView("p", "taximi");
  assert.equal(one.mode, "topic");
  assert.equal(one.message, "Type two letters to search.");
  assert.equal(one.clear, false);
  const cleared = SS.conceptsView("   ", "taximi");
  assert.equal(cleared.mode, "topic");
  assert.equal(cleared.message, "");
  // Search reads the teacher's name and the dromos, as the placeholder says.
  assert.ok(SS.conceptsView("mystakidis", "").notes.every((n) => /Mystakidis/.test(n.who + " " + n.says)));
  assert.ok(SS.conceptsView("neveser", "").notes.length > 0);
});

test("the link to a topic: #concepts?topic=chords", () => {
  deq(clone(SS.parseHash("#concepts?topic=chords")), { topic: "chords", notes: "" });
  deq(clone(SS.parseHash("#concepts")), { topic: "", notes: "" });
  deq(clone(SS.parseHash("#concepts?topic=<b>")), { topic: "", notes: "" });
  deq(clone(SS.parseHash("#concepts?notes=mine")), { topic: "", notes: "mine" });
  deq(clone(SS.parseHash("#concepts?notes=theirs")), { topic: "", notes: "" });
  assert.equal(SS.parseHash("#fretboard?r=2"), null);
  assert.equal(SS.parseHash(""), null);
  assert.equal(SS.topicHash("chords"), "#concepts?topic=chords");
  // A broken address never throws (it once stopped the app from loading).
  for (const bad of ["#concepts?topic=%", "#concepts?topic=100%", "#concepts?topic=%E0%A4%A"]) {
    assert.doesNotThrow(() => SS.parseHash(bad), bad);
    deq(SS.parseHash(bad), { topic: "", notes: "" });
  }
});

test("a move from the sheet uses the shared trail: Back from the chips undoes it, a move to the Back target is Back", () => {
  SP.clearTrail();
  let here = { id: "nikriz", rootPc: 2, acc: "flat", name: "Nikriz" };
  const go = (to) => { here = { id: to.id, rootPc: to.rootPc, acc: to.acc || here.acc, name: SL.get(to.id).name }; };
  const now = () => here;
  const flow = Array.from(SF.flowsFrom("nikriz")).find((f) => f.to === "neveser");
  assert.equal(SP.travel(flow, here, go, now), "move");
  assert.equal(here.id, "neveser");
  assert.equal(SP.trail.steps.length, 1);
  const home = Array.from(SF.flowsFrom("neveser")).find((f) => f.to === "nikriz" && f.at === 0);
  if (home) {
    assert.equal(SP.travel(home, here, go, now), "back");
    assert.equal(here.id, "nikriz");
    assert.equal(SP.trail.steps.length, 0);
  }
  // A refused move leaves no step.
  assert.equal(SP.travel(flow, here, () => {}, now), "");
  assert.equal(SP.trail.steps.length, 0);
  SP.clearTrail();
});

test("the sheet and the teachers are registered, wired into both pages and Concepts, and styled", () => {
  const html = read("index.html"), sw = read("sw.js"), pkg = read("package.json"), css = read("css/styles.css");
  for (const file of ["teaching-notes", "scale-sheet"]) {
    assert.match(html, new RegExp(`<script src="js/${file}\\.js\\?v=\\d+"></script>`));
    assert.match(sw, new RegExp(`"\\./js/${file}\\.js\\?v=\\d+"`));
    assert.match(pkg, new RegExp(`node --check js/${file}\\.js`));
  }
  const at = (src) => html.indexOf(`src="js/${src}.js`);
  assert.ok(at("teaching-notes") > at("scale-families") && at("scale-sheet") > at("teaching-notes") && at("scale-sheet") > at("scale-picker") && at("app") > at("scale-sheet"));
  // The last block, after the Progressions, on both pages; nothing above the neck.
  assert.ok(html.indexOf('id="exploreSheet"') > html.indexOf('id="exploreProg"'));
  assert.ok(html.indexOf('id="exploreSheet"') > html.indexOf('id="exploreNeckWrap"'));
  assert.ok(html.indexOf('id="chordsSheet"') > html.indexOf('id="chordsProg"'));
  // One place for the teachers and the sources on Chords: the sheet.
  assert.ok(html.indexOf('id="chordsTeachers"') < 0 && html.indexOf('id="chordsSources"') < 0);
  assert.match(read("js/chords-page.js"), /link: \{ topic: "chords", text: "What the teachers say about chords" \}/);
  // Keys on a link or inside the sheet are not the Chords page's keys (no grip moves, no strum).
  assert.match(read("js/chords-page.js"), /closest\("a\[href\], \.ss-sheet"\)\) return;/);
  const chordsPanel = html.slice(html.indexOf('id="panelChords"'), html.indexOf("<!-- Cycle / Harmony -->"));
  assert.ok(chordsPanel.lastIndexOf("<section") === chordsPanel.indexOf('<section id="chordsSheet"'), "the sheet is the Chords page's last block");
  assert.ok(html.indexOf('id="exploreAboutText"') < 0, "the old About text is gone");
  assert.ok(html.indexOf('id="conceptTeachers"') > html.indexOf('id="conceptPyramid"'));
  assert.ok(html.indexOf('id="conceptShelf"') > html.indexOf('id="conceptTeachers"'), "the teachers come before the research shelf");
  assert.match(read("js/explorer.js"), /data-pg-tochords>Open in Chords</);
  assert.match(read("js/explorer.js"), /ScaleSheet\.create\(/);
  assert.match(read("js/chords-page.js"), /ScaleSheet\.create\(/);
  assert.match(read("js/app.js"), /SH\.teachers\(/);
  assert.match(read("js/app.js"), /SH\.parseHash\(location\.hash\)/);
  // Every ss- class the module writes has a rule.
  const js = read("js/scale-sheet.js");
  const classes = new Set(Array.from(js.matchAll(/class="([^"$]+)"/g)).flatMap((m) => m[1].split(/\s+/)).filter((c) => /^ss-/.test(c)));
  classes.forEach((c) => assert.match(css, new RegExp("\\." + c + "(?![\\w-])"), c + " has a rule"));
  // One polite live region at most, no aria-describedby, no scroll snapping, no em dash, no sound.
  assert.ok((js.match(/aria-live/g) || []).length <= 1);
  assert.doesNotMatch(js, /aria-describedby|scroll-snap|—|AudioEngine|playSequence/);
  const rules = css.slice(css.indexOf("/* The scale sheet (js/scale-sheet.js)"));
  assert.doesNotMatch(rules, /scroll-snap|text-overflow|--role-/);
  // The accent only on Save, the one primary action while a note is being written:
  // every accented rule's class is on exactly one element of the open editor, the
  // Save button, and on nothing when no editor is open.
  const accented = Array.from(rules.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{[^}]*--accent[^}]*\}/g)).map((m) => m[1].trim());
  assert.ok(accented.length > 0);
  const editing = SS.mineBodyHtml([], { editing: "new" }, { pre: "t", total: 0, scaleName: "X" });
  const closed = SS.mineBodyHtml([], {}, { pre: "t", total: 0, scaleName: "X" });
  accented.forEach((sel) => {
    const cls = /\.([\w-]+)/.exec(sel)[1];
    const on = Array.from(editing.matchAll(new RegExp(`<[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>`, "g"))).map((m) => m[0]);
    assert.equal(on.length, 1, sel);
    assert.match(on[0], /data-ss-mine-save/, sel + " is Save");
    assert.ok(closed.indexOf(cls) < 0, sel + " not without an editor");
  });
  // Greek tune names are marked as Greek.
  assert.match(js, /<p class="ss-text" lang="el">/);
});

test("strings from the page are escaped before they go into HTML", () => {
  const m = SS.sheetModel({ id: "", rootPc: 0, acc: "flat", name: "<img src=x onerror=alert(1)>", offsets: [0, 4, 7] });
  assert.match(m.title, /<img/);
  // The title as drawn: escaped.
  const root = fakeRoot(1200);
  SS.create({ root, id: "t", current: () => ({ id: "", rootPc: 0, acc: "flat", name: "<img src=x onerror=alert(1)>", offsets: [0, 4, 7] }), stored: () => true }).update();
  assert.ok(root.innerHTML.indexOf("<img") < 0 && root.innerHTML.indexOf("&lt;img src=x onerror=alert(1)&gt;") > 0);
  const js = read("js/scale-sheet.js");
  assert.doesNotMatch(js, /\$\{(m|s|x|r)\.(who|says|text|name|cite|line|note|label)\}/, "no raw data string in a template");
});

// A stand-in for the page: enough of an element for create() to draw into.
function fakeRoot(width) {
  const listeners = {};
  const root = {
    hidden: true, innerHTML: "", isConnected: true,
    ownerDocument: { documentElement: { clientWidth: width }, activeElement: null },
    addEventListener: (type, fn) => { listeners[type] = fn; },
    contains: () => false, querySelector: () => null, scrollIntoView: () => { root.scrolled = true; },
    getBoundingClientRect: () => ({ top: 0 })
  };
  return root;
}

test("About on a phone opens the sheet for the visit without keeping it open; the toggle keeps the choice", () => {
  const root = fakeRoot(390);
  const stored = [];
  let pref = null;
  const sheet = SS.create({ root, id: "t", current: () => scale("nikriz", 2), stored: () => pref, store: (v) => { stored.push(v); pref = v; } });
  sheet.update();
  assert.equal(sheet.isOpen(), false, "closed at 390 px");
  assert.match(root.innerHTML, /aria-expanded="false"/);
  sheet.reveal();
  assert.equal(sheet.isOpen(), true);
  assert.match(root.innerHTML, /aria-expanded="true"/);
  assert.match(root.innerHTML, /class="ss-band ss-band-scale"/);
  assert.equal(root.scrolled, true, "it comes into view");
  deq(stored, [], "the About button saves nothing");
  sheet.setOpen(false);
  deq(stored, [false], "the toggle saves the choice");
  assert.equal(sheet.isOpen(), false);
});

test("Chords page, Any chord: a teacher's chords are the page's chips, through the host's renderer", () => {
  const src = read("js/chords-page.js");
  // The host passes its renderer; the sheet never writes the page's chord attribute.
  assert.match(src, /chordChips: sheetChips,/);
  assert.match(src, /function sheetChips\(chords\) \{[\s\S]*?chipButton\(c, c\.label\)[\s\S]*?cx-or/);
  assert.match(src, /chords: chips \? line\.chords : \[\], cadence: chips \? line\.cadence : ""/);
  assert.match(src, /const chips = !inScale\(\);/);
  assert.doesNotMatch(read("js/scale-sheet.js"), /data-cx-chord/);
  // In Any chord the note carries chords and the renderer draws them first, then the cadence, then the text.
  const note = { id: "c", kind: "chords", who: "Christos Zotos", says: "Note text.", chords: [{ label: "Dm" }, { label: "A", alt: { label: "A7" } }], cadence: "Cadence: A to Dm", source: null, scales: [] };
  const chips = (list) => '<div class="host">' + list.map((c) => "[" + c.label + "]").join("") + "</div>";
  const m = SS.sheetModel(scale("nikriz", 2), { notes: [note] });
  const html = SS.sheetHtml(m, "ss", { chips });
  const i = html.indexOf('<div class="host">[Dm][A]</div>');
  assert.ok(i > html.indexOf("Christos Zotos") && i < html.indexOf("Cadence: A to Dm") && html.indexOf("Cadence: A to Dm") < html.indexOf("Note text."));
  // In a scale the note has no chords: nothing drawn.
  const plain = SS.sheetHtml(SS.sheetModel(scale("nikriz", 2), { notes: [Object.assign({}, note, { chords: [], cadence: "" })] }), "ss", { chips });
  assert.doesNotMatch(plain, /class="host"/);
  assert.doesNotMatch(plain, /ss-cadence/);
});
