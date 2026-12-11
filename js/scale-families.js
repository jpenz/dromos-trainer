/* Scale families and flows.
 *
 * How the scales hang together: the families Christos Zotos teaches, and the
 * moves from one dromos to another that his own taximia and five written-out
 * tunes show (Sarakatsianos 2011; page numbers are PDF pages). Nothing here is
 * a rule of ours: every family and every flow names where it was read, and a
 * move no source shows is not listed.
 *
 * Pure data and lookups; needs ScaleLibrary for the notes.
 */
(function (global) {
  "use strict";

  const mod12 = (n) => ((n % 12) + 12) % 12;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const SRC = "sarakatsianos2011";

  // The dromoi as Zotos names them, and the library scales that carry those
  // notes. The first id is the one a flow moves to.
  const d = (name, ids) => Object.freeze({ name, ids: Object.freeze(ids) });
  const ZOTOS = Object.freeze({
    tsargiah: d("Tsargiah", ["matzore"]),
    rast: d("Rast", ["rast"]),
    segiah: d("Segiah", ["segiah_forum", "houzam_list"]),
    houzam: d("Houzam", ["houzam_forum", "segiah_list"]),
    moustaar: d("Moustaar", ["moustaar"]),
    hijaz: d("Hijaz", ["hijaz"]),
    hijazkar: d("Hijazkar", ["hijazkar"]),
    evic: d("Evic", ["evic", "piraeotikos"]),
    ousak: d("Ousak", ["ousak_zotos"]),
    kiourdi: d("Kiourdi", ["ousak", "kiourdi_makam"]),
    katsigiar: d("Katsigiar", ["karsigar"]),
    nikriz: d("Nikriz", ["nikriz"]),
    niavent: d("Niavent", ["niavent_minor", "harmonic_minor"]),
    neveser: d("Neveser", ["neveser", "niavent_neveser"]),
    sabah: d("Sabah", ["sabah"])
  });
  const NAME_OF = (() => {
    const out = Object.create(null);
    Object.keys(ZOTOS).forEach((name) => ZOTOS[name].ids.forEach((id) => { out[id] = name; }));
    return out;
  })();

  // Zotos's five families (Sar. 76 to 78). His test: a taximi in one dromos
  // has to pass through the others. The thesis checked his own taximia against
  // it; `kept` says what it found.
  const fam = (id, label, members, says, kept, page) => Object.freeze({
    id, label, members: Object.freeze(members), says, kept, who: "zotos", src: SRC, page
  });
  const FAMILIES = Object.freeze([
    fam("rast", "Rast family", ["tsargiah", "rast"],
      "On a fretted laouto the two have the same notes. Zotos sets Rast apart with slides and unpicked notes.",
      "Zotos says a taximi visits the other dromoi of its family. Whether his Rast taximi passes into Tsargiah cannot be heard, and he plays no Tsargiah taximi.", "76-78, 84"),
    fam("segiah", "Segiah family", ["segiah", "houzam", "moustaar"],
      "All three raise the 2nd. Segiah and Houzam differ on the 6th, Segiah and Moustaar on the 4th.",
      "Zotos says a taximi visits its family. His Segiah taximi only hints at Houzam, his Houzam taximi visits only Segiah, his Moustaar taximi neither. The thesis reads the family as likeness of notes.", "76-77, 86-89, 91"),
    fam("hijaz", "Hijaz family", ["hijaz", "hijazkar", "evic"],
      "All three have the wide step from the 2nd to the 3rd. Hijaz and Hijazkar differ on the 7th, Hijazkar and Evic on the 4th.",
      "Zotos says a taximi visits the other dromoi of its family. His Hijaz taximi does.", "76-77, 92"),
    fam("ousak", "Ousak family", ["ousak", "kiourdi", "katsigiar"],
      "Ousak and Kiourdi differ only on the way up. Katsigiar differs more, but closes on the tonic the way Ousak does.",
      "Zotos says a taximi visits the other dromoi of its family. His Ousak taximi does. His Kiourdi and Katsigiar taximia do not.", "76-78, 99, 102, 104"),
    fam("nikriz", "Nikriz family", ["nikriz", "niavent", "neveser"],
      "Niavent and Neveser differ only on the 4th. Nikriz differs from Neveser on the 6th, and on the 7th coming down.",
      "Zotos says a taximi visits the other dromoi of its family. His Nikriz and Neveser taximia do. His Niavent taximi never reaches Neveser.", "55, 59, 61, 76, 78, 105-112")
  ]);
  // Sabah stands alone: a Sabah taximi need not leave Sabah (Sar. 64, 76, 78).
  // The pentatonics are scales outside every family: no modulation, no taximi
  // (Sar. 68 to 70, 80).
  const ALONE = Object.freeze({
    sabah: Object.freeze({ says: "Sabah stands alone. A Sabah taximi can stay in Sabah.", who: "zotos", src: SRC, page: "64, 76, 78" }),
    pentatonic: Object.freeze({ says: "The pentatonics sit outside the families. Zotos treats them as scales, with no moves to other dromoi and no taximi.", who: "zotos", src: SRC, page: "68-70, 80" })
  });

  // Flows. `at` is where the new tonic sits, in semitones above the old one
  // (0 = same tonic). `part` says how much of the new dromos is heard: the
  // whole of it, or only its lower four or five notes. `seen` is where it was
  // read: one of his taximia, a rule he states, or a written-out tune.
  // `altered` marks a move whose new tonic is not a note of the old dromos:
  // he changes a note to make room for it (Sabah's 4th raised for Segiah).
  const f = (from, to, at, part, seen, where, page, altered) =>
    Object.freeze({ from, to, at, part, seen, where, who: "zotos", src: SRC, page, altered: !!altered });
  const FLOWS = Object.freeze([
    // Rast family and the Rast-type taximia
    f("rast", "ousak", 2, "tetrachord", "rule", "A stop on the 2nd of Rast gives Ousak", "25, 82-83, 133"),
    f("rast", "hijaz", 7, "tetrachord", "taximi", "Rast taximi", "83"),
    f("rast", "nikriz", 7, "pentachord", "taximi", "Rast and Moustaar taximia, from the upper octave", "83, 90"),
    f("rast", "sabah", 9, "whole", "taximi", "Rast taximi, from the upper octave", "83, 90"),
    f("rast", "hijazkar", 0, "whole", "taximi", "Rast taximi", "83"),
    f("rast", "houzam", 0, "whole", "taximi", "Houzam taximi, on the way home", "88"),
    f("sabah", "rast", 3, "whole", "taximi", "Rast taximi, on the way home", "84"),
    // Segiah family
    f("segiah", "rast", 0, "whole", "taximi", "Segiah taximi", "85"),
    f("segiah", "nikriz", 7, "whole", "taximi", "Segiah taximi", "85"),
    f("segiah", "houzam", 0, "tetrachord", "taximi", "Segiah taximi: a brief hint, the 6th lowered", "86-87"),
    f("segiah", "sabah", 7, "whole", "taximi", "Sabah taximi, on the way back to Sabah", "114"),
    f("houzam", "segiah", 0, "whole", "taximi", "Houzam taximi", "88"),
    f("moustaar", "rast", 0, "whole", "taximi", "Moustaar taximi", "90"),
    f("moustaar", "katsigiar", 9, "whole", "taximi", "Moustaar taximi", "90"),
    // Hijaz family
    f("hijaz", "hijazkar", 0, "whole", "rule", "The 7th of Hijaz is often raised", "41, 92"),
    f("hijaz", "evic", 0, "whole", "taximi", "Hijaz taximi", "92"),
    f("evic", "hijaz", 0, "whole", "taximi", "Hijaz taximi", "92"),
    f("hijaz", "ousak", 7, "tetrachord", "taximi", "Hijaz taximi", "91-92"),
    f("hijaz", "segiah", 5, "whole", "taximi", "Hijaz taximi", "92"),
    f("hijazkar", "evic", 0, "whole", "taximi", "Hijazkar taximi", "83, 92, 94-95"),
    f("hijazkar", "sabah", 9, "whole", "taximi", "Hijazkar taximi: the tonic becomes the 3rd of Sabah, a minor 3rd below", "94", true),
    f("sabah", "hijazkar", 3, "whole", "taximi", "Hijazkar taximi, on the way home", "94"),
    f("evic", "sabah", 9, "whole", "taximi", "Rast taximi: the tonic becomes the 3rd of Sabah, a minor 3rd below", "83", true),
    f("evic", "hijazkar", 0, "whole", "taximi", "Evic taximi", "92, 96"),
    f("hijazkar", "nikriz", 5, "pentachord", "rule", "A Nikriz pentachord forms on the 4th of Hijazkar", "39, 94"),
    // Ousak family
    f("ousak", "kiourdi", 0, "whole", "taximi", "Ousak taximi", "98"),
    f("ousak", "katsigiar", 0, "whole", "taximi", "Ousak taximi, with the 5th lowered", "99"),
    f("ousak", "nikriz", 3, "whole", "taximi", "Ousak taximi, with the 5th lowered", "99"),
    f("ousak", "segiah", 5, "whole", "taximi", "Ousak taximi", "98"),
    f("ousak", "rast", 10, "whole", "rule", "A rest on the 7th of Ousak: Rast is heard there", "47-48"),
    f("katsigiar", "ousak", 0, "whole", "rule", "Katsigiar closes on the tonic with an Ousak move", "54, 103"),
    f("katsigiar", "sabah", 0, "whole", "taximi", "Ousak taximi", "99"),
    f("katsigiar", "hijaz", 5, "pentachord", "taximi", "Katsigiar taximi", "102-103"),
    f("katsigiar", "nikriz", 3, "whole", "taximi", "Katsigiar taximi", "103"),
    f("katsigiar", "moustaar", 3, "whole", "taximi", "Moustaar taximi, on the way home", "90"),
    f("katsigiar", "rast", 10, "whole", "rule", "A stop on the 7th of Katsigiar: Rast is heard there", "54"),
    f("sabah", "ousak", 0, "whole", "rule", "Sabah closes on the tonic with an Ousak move", "65, 99, 114"),
    f("sabah", "segiah", 5, "whole", "taximi", "Sabah taximi: Segiah on the 4th, raised a semitone. He calls it Pestegiar", "113-114", true),
    f("sabah", "niavent", 5, "whole", "taximi", "Niavent taximi, on the way home", "108", true),
    // Nikriz family
    f("nikriz", "niavent", 0, "whole", "taximi", "Nikriz taximi", "105-106, 108"),
    f("nikriz", "neveser", 0, "whole", "taximi", "Nikriz taximi", "105"),
    f("neveser", "nikriz", 0, "whole", "taximi", "Neveser taximi", "105, 111"),
    f("neveser", "niavent", 0, "whole", "taximi", "Neveser taximi", "110-111"),
    f("niavent", "nikriz", 0, "whole", "taximi", "Niavent taximi", "108"),
    f("niavent", "nikriz", 5, "pentachord", "taximi", "Niavent taximi", "108, 110"),
    f("niavent", "hijaz", 7, "tetrachord", "rule", "A Hijaz tetrachord sits on the 5th of Niavent", "60-61, 107-108"),
    f("niavent", "neveser", 0, "whole", "taximi", "Neveser taximi, on the way home", "110-111"),
    f("niavent", "ousak", 7, "tetrachord", "taximi", "Niavent and Neveser taximia, on the low 5th", "106-107, 110-111"),
    f("niavent", "sabah", 7, "whole", "taximi", "Niavent taximi", "108"),
    f("neveser", "hijaz", 7, "tetrachord", "taximi", "Neveser taximi", "110"),
    // Inside written-out tunes
    f("ousak", "hijaz", 5, "whole", "tune", "Trygona, bar 1: G Ousak to C Hijaz", "123, 131"),
    f("hijaz", "nikriz", 5, "whole", "tune", "Trygona, bars 13 to 14: G Hijaz to C Nikriz", "126-128"),
    f("ousak", "hijaz", 0, "whole", "tune", "Mantili, bar 15, and Papigko, bar 18", "132-141, 147-155"),
    f("hijaz", "ousak", 0, "whole", "tune", "Mantili, bar 29: D Hijaz back to D Ousak", "132-141"),
    f("hijaz", "ousak", 7, "whole", "tune", "Trygona, bar 4: C Hijaz back to G Ousak", "124"),
    f("rast", "ousak", 7, "whole", "tune", "Mantili, bar 49: G Rast to D Ousak", "132-141")
  ]);

  const RELATION = Object.freeze({
    0: "on the same tonic", 1: "a semitone above", 2: "on the 2nd", 3: "on the 3rd", 4: "on the 3rd",
    5: "on the 4th", 6: "on the raised 4th", 7: "on the 5th", 8: "on the 6th", 9: "on the 6th",
    10: "a tone below the tonic", 11: "a semitone below the tonic"
  });
  const SEEN = Object.freeze({ taximi: "In his taximi", rule: "His rule", tune: "In a tune" });
  const PART = Object.freeze({ whole: "", tetrachord: "its lower four notes", pentachord: "its lower five notes" });

  const lib = () => global.ScaleLibrary;
  const scaleOf = (id) => (lib() && typeof id === "string" ? lib().get(id) : null);
  const zotosName = (id) => (typeof id === "string" && own(NAME_OF, id) ? NAME_OF[id] : null);
  const primary = (name) => ZOTOS[name].ids[0];

  // Every pitch a scale uses, rising or coming down.
  function tones(scale) {
    const set = new Set(scale.offsets.map(mod12));
    (scale.descending || []).forEach((s) => set.add(mod12(s)));
    return set;
  }

  // What changes between two scales on the same tonic: the degrees that move.
  // Returns [{ from, to }] in semitones, the old note and the note in its place.
  function changes(fromScale, toScale) {
    if (!fromScale || !toScale) return [];
    const a = fromScale.offsets.map(mod12), b = toScale.offsets.map(mod12);
    const gone = a.filter((s) => b.indexOf(s) < 0), come = b.filter((s) => a.indexOf(s) < 0);
    const out = [];
    gone.forEach((s) => {
      // The note it turns into is its nearest neighbour among the new notes.
      let best = -1, dist = 99;
      come.forEach((t, k) => { const g = Math.abs(t - s); if (g < dist && g <= 2) { dist = g; best = k; } });
      if (best >= 0) out.push({ from: s, to: come.splice(best, 1)[0] });
      else out.push({ from: s, to: null });
    });
    come.forEach((t) => out.push({ from: null, to: t }));
    return out;
  }

  // The family a scale belongs to, as Zotos teaches it; null when he names none.
  function familyOf(id) {
    const name = zotosName(id);
    if (!name) return null;
    return FAMILIES.find((x) => x.members.indexOf(name) >= 0) || null;
  }

  // Why a scale has no family, where Zotos says so.
  function alone(id) {
    const name = zotosName(id);
    if (name === "sabah") return ALONE.sabah;
    const s = scaleOf(id);
    if (s && s.family === "epirus") return ALONE.pentatonic;
    return null;
  }

  // The other members of a scale's family, as library scales.
  function siblings(id) {
    const family = familyOf(id), name = zotosName(id);
    if (!family) return [];
    return family.members.filter((m) => m !== name).map((m) => ({ zotos: m, name: ZOTOS[m].name, id: primary(m) }));
  }

  // Where a scale moves to. Each flow: the scale to move to, where its tonic
  // sits, what was read and where, and, on the same tonic, the notes that change.
  function flowsFrom(id) {
    const name = zotosName(id), here = scaleOf(id);
    if (!name || !here) return [];
    const family = familyOf(id);
    return FLOWS.filter((x) => x.from === name).map((x) => {
      const toId = primary(x.to), there = scaleOf(toId);
      return {
        to: toId, toName: ZOTOS[x.to].name, zotos: x.to, at: x.at,
        relation: RELATION[x.at], part: x.part, partLabel: PART[x.part],
        seen: x.seen, seenLabel: SEEN[x.seen], where: x.where,
        // seenText: where it was seen, as one phrase with the player named.
        seenText: x.seen === "rule" ? "Zotos's rule: " + x.where : x.seen === "taximi" ? "Zotos, " + x.where : x.where,
        inFamily: !!(family && family.members.indexOf(x.to) >= 0), altered: x.altered,
        changes: x.at === 0 && x.part === "whole" ? changes(here, there) : [],
        who: x.who, src: x.src, page: x.page
      };
    });
  }

  // The flows that come back: from `toId` (whose tonic sits `at` above) home to `id`.
  function flowsBack(id, toId, at) {
    return flowsFrom(toId).filter((x) => zotosName(x.to) === zotosName(id) && mod12(x.at + at) === 0);
  }

  // Colour: what the tonic chord is. Zotos lists the major dromoi first, then
  // the minor (Sar. 76), and teaches the first from C and the second from A
  // (Sar. 20). Everything else is read off the notes.
  const ZOTOS_MAJOR = Object.freeze(["tsargiah", "rast", "segiah", "houzam", "moustaar", "hijaz", "hijazkar", "evic"]);
  function colour(id) {
    const s = scaleOf(id);
    if (!s) return null;
    const name = zotosName(id);
    if (name) return ZOTOS_MAJOR.indexOf(name) >= 0 ? "major" : "minor";
    const set = s.offsets.map(mod12);
    const maj = set.indexOf(4) >= 0, min = set.indexOf(3) >= 0;
    if (set.length === 6 && set.every((x) => x % 2 === 0)) return "other";
    if (set.length === 8) return "other";
    if (maj && !min) return "major";
    if (min && !maj) return "minor";
    if (min && maj) return set.indexOf(7) >= 0 ? "minor" : "other";
    return "open";
  }
  const second = (s) => { const set = s.offsets.map(mod12); return set.indexOf(1) >= 0 ? "flat" : set.indexOf(2) >= 0 ? "natural" : "raised"; };

  // The lenses: ways to group the whole catalogue. A scale may sit in more
  // than one group. Each group: { id, label, hint, scales: [ids] }.
  function byFamily() {
    const L = lib();
    const used = new Set();
    const groups = FAMILIES.map((x) => {
      const ids = [];
      x.members.forEach((m) => ZOTOS[m].ids.forEach((id) => { if (L.get(id)) { ids.push(id); used.add(id); } }));
      return { id: "family-" + x.id, label: x.label, hint: x.says, scales: ids, src: x.src, page: x.page };
    });
    groups.push({ id: "family-sabah", label: "Sabah", hint: ALONE.sabah.says, scales: ["sabah"], src: SRC, page: ALONE.sabah.page });
    used.add("sabah");
    const rest = (family, id, label, hint) => {
      const ids = L.SCALES.filter((s) => s.family === family && !used.has(s.id)).map((s) => s.id);
      if (ids.length) groups.push({ id, label, hint, scales: ids, src: "", page: "" });
    };
    rest("epirus", "family-epirus", "Epirus pentatonics and the miroloi", ALONE.pentatonic.says);
    rest("dromos", "family-other", "Other dromoi", "Names from the bouzouki lists that Zotos does not teach.");
    rest("western", "family-western", "Western scales", "");
    return groups;
  }

  function byColour() {
    const L = lib();
    const defs = [
      ["major-natural", "Major kinds", "A major chord on the tonic and a whole step to the 2nd.", (s, c) => c === "major" && second(s) === "natural"],
      ["major-flat2", "Major with a flat 2nd", "A major chord on the tonic over a flat 2nd: the Hijaz colour.", (s, c) => c === "major" && second(s) === "flat"],
      ["major-raised2", "Major with a raised 2nd", "A major chord on the tonic and a 2nd pushed up against the 3rd: the Segiah colour.", (s, c) => c === "major" && second(s) === "raised"],
      ["minor-natural", "Minor kinds", "A minor chord on the tonic and a whole step to the 2nd.", (s, c) => c === "minor" && second(s) === "natural"],
      ["minor-flat2", "Minor with a flat 2nd", "A minor chord on the tonic over a flat 2nd.", (s, c) => c === "minor" && second(s) === "flat"],
      ["minor-five", "Minor pentatonic kinds", "A minor 3rd above the tonic and no 2nd.", (s, c) => c === "minor" && second(s) === "raised"],
      ["open", "No 3rd", "Neither major nor minor: the scale has no 3rd.", (s, c) => c === "open"],
      ["other", "Symmetrical", "", (s, c) => c === "other"]
    ];
    return defs.map(([id, label, hint, test]) => ({
      id: "colour-" + id, label, hint, src: "", page: "",
      scales: L.SCALES.filter((s) => test(s, colour(s.id))).map((s) => s.id)
    })).filter((g) => g.scales.length);
  }

  // Where a scale is played. A scale may sit in more than one group here.
  //   Mainland folk song: the dromoi and scales for which Zotos names tunes
  //     (ChordPractice.TUNES, read from Sarakatsianos 2011).
  //   Rebetiko and laiko: the dromoi Ordoulidis counts in Tsitsanis's recorded
  //     songs (PhD thesis, Leeds 2012, table 5.1), most used first.
  //   Epirus: the pentatonic forms and the miroloi (Papageorgiou 2020).
  const REBETIKO = Object.freeze(["natural_minor", "matzore", "hijaz", "harmonic_minor", "ousak", "rast", "hijazkar",
    "segiah_list", "segiah_forum", "souzinak", "niavent_neveser", "houzam_list", "houzam_forum", "nikriz",
    "kiourdi_makam", "kiourdi_bouzouki"]);
  function byUse() {
    const L = lib(), practice = global.ChordPractice;
    const all = L.SCALES.map((s) => s.id);
    const placed = new Set();
    const group = (id, label, hint, ids, src) => {
      const scales = ids.filter((x) => L.get(x));
      scales.forEach((x) => placed.add(x));
      return { id: "use-" + id, label, hint, scales, src, page: "" };
    };
    const groups = [
      group("epirus", "Epirus", "The pentatonic forms of Pogoni and the lament.", all.filter((x) => L.get(x).family === "epirus"), "papageorgiou2020"),
      group("folk", "Mainland folk song", "Dromoi and scales for which Christos Zotos names folk tunes.",
        all.filter((x) => L.get(x).family !== "western" && practice && practice.tunes(x).length > 0), SRC),
      group("rebetiko", "Rebetiko and laiko", "The dromoi Ordoulidis counts in Tsitsanis's recorded songs, most used first.", REBETIKO.slice(), "ordoulidis2012"),
      group("western", "Western", "", all.filter((x) => L.get(x).family === "western"), "")
    ];
    const rest = all.filter((x) => !placed.has(x));
    if (rest.length) groups.splice(3, 0, { id: "use-other", label: "Other names", hint: "Names from the bouzouki lists that none of these sources place.", scales: rest, src: "", page: "" });
    return groups.filter((g) => g.scales.length);
  }

  const LENSES = Object.freeze([
    Object.freeze({ id: "family", label: "Family", hint: "The families Christos Zotos teaches, then the rest." }),
    Object.freeze({ id: "colour", label: "Major or minor", hint: "By the chord on the tonic and the step to the 2nd." }),
    Object.freeze({ id: "use", label: "Where played", hint: "A scale can sit in more than one group." })
  ]);
  function lens(id) {
    if (!lib()) return [];
    if (id === "family") return byFamily();
    if (id === "colour") return byColour();
    if (id === "use") return byUse();
    return [];
  }

  // Other library entries with exactly the same notes: the same scale under another name.
  function sameNotes(id) {
    const s = scaleOf(id);
    if (!s) return [];
    const key = s.offsets.join(",");
    return lib().SCALES.filter((x) => x.id !== id && x.offsets.join(",") === key).map((x) => x.id);
  }
  // Every group, in any lens, that holds a scale.
  function groupsOf(id) {
    const out = [];
    LENSES.forEach((l) => lens(l.id).forEach((g) => { if (g.scales.indexOf(id) >= 0) out.push({ lens: l.id, id: g.id, label: g.label }); }));
    return out;
  }

  global.ScaleFamilies = Object.freeze({
    ZOTOS, FAMILIES, ALONE, FLOWS, LENSES, RELATION,
    zotosName, familyOf, alone, siblings, flowsFrom, flowsBack, changes, colour, lens, groupsOf, sameNotes, tones
  });
})(typeof window !== "undefined" ? window : globalThis);
