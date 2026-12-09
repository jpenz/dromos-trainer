/* chord-practice.js: what published laouto teaching says about chords.
 * Pure data and lookups, no DOM. Exposes window.ChordPractice.
 *
 * Everything here is reported from a named source. Where teachers disagree
 * the entries sit side by side with the teacher's name; the app never merges
 * them into one "correct" answer. The two teachers documented in most detail
 * are Christos Zotos and Dimitris Mystakidis, both known to us through BA
 * theses of the TEI of Epirus (Arta) that compare their teaching.
 *
 * A chord is { semis, type }: semitones above the tonic, and a type id from
 * js/chord-shapes.js. `alt` is a second type the source allows.
 */
(function () {
  "use strict";

  const SOURCES = Object.freeze({
    sarakatsianos2011: Object.freeze({
      cite: "M. Sarakatsianos, Christos Zotos: from theory to practice. Dromoi, taximia and accompaniment techniques. BA thesis, TEI of Epirus, Arta, 2011",
      type: "academic thesis",
      url: "https://olympias.lib.uoi.gr/jspui/bitstream/teiep/512/1/lpm_000146.pdf"
    }),
    skotis2008: Object.freeze({
      cite: "D. Skotis, The teaching method of the laouto through the cases of Christos Zotos and Dimitris Mystakidis. BA thesis, TEI of Epirus, Arta, 2008",
      type: "academic thesis",
      url: "https://olympias.lib.uoi.gr/jspui/bitstream/teiep/419/1/lpm_000059.pdf"
    }),
    machairiotis2015: Object.freeze({
      cite: "G. Machairiotis, A comparative survey of the teaching methods for the steriano laouto. BA thesis, TEI of Epirus, Arta, 2015",
      type: "academic thesis",
      url: "https://olympias.lib.uoi.gr/jspui/bitstream/teiep/5340/1/339.pdf"
    }),
    papageorgiou2020: Object.freeze({
      cite: "V. Papageorgiou, The Parakalamos lament. MA thesis, National and Kapodistrian University of Athens, 2020",
      type: "academic thesis",
      url: "https://pergamos.lib.uoa.gr/uoa/dl/frontend/file/lib/default/data/2921734/theFile"
    }),
    kithara2003: Object.freeze({
      cite: "Kithara.gr wiki, Laouto chords (Συγχορδίες του λαούτου), 2003, read from the Internet Archive",
      type: "hobbyist chord chart",
      url: "http://wiki.kithara.gr/Συγχορδίες_του_λαούτου"
    }),
    chianis: Object.freeze({
      cite: "S. Chianis, liner notes to Epirotika with Periklis Halkias, Folkways FSS 34024",
      type: "record liner notes",
      url: "https://folkways-media.si.edu/docs/folkways/artwork/FW34024.pdf"
    })
  });

  const TEACHERS = Object.freeze({
    zotos: "Christos Zotos",
    mystakidis: "Dimitris Mystakidis",
    grigoriadis: "Dimitris Grigoriadis"
  });

  const c = (semis, type, alt) => Object.freeze(alt ? { semis, type, alt } : { semis, type });
  const set = (teacher, source, chords, cadence, note) => Object.freeze({
    teacher, source, chords: Object.freeze(chords), cadence: cadence ? Object.freeze(cadence) : null, note: note || ""
  });

  // Main chords of each dromos, as each teacher is reported to play them.
  // Keys are scale ids from js/scale-library.js. An entry belongs to a scale
  // by its NOTES, not its name: the teachers attach some names to different
  // scales (Zotos's Segiah is Mystakidis's Houzam; Zotos's Kiourdi is
  // Mystakidis's Ousak), and the note on the entry says so.
  // Every row was checked against the printed chord names in the thesis's
  // example key; page numbers are PDF pages.
  // (verify_laouto_chord_claims_2026-12-09.md has the full table.)
  const SETS = {
    // Rast, C D E F G A B. Sar. 23-25 (C, Dm, F, G; G to C); Skotis 38.
    rast: [
      set("zotos", "sarakatsianos2011", [c(0, "maj"), c(2, "min"), c(5, "maj"), c(7, "maj")], [c(7, "maj"), c(0, "maj")], ""),
      set("mystakidis", "skotis2008", [c(0, "maj"), c(2, "min"), c(5, "maj"), c(7, "maj")], null, "")
    ],
    // C D sharp E F G A B. Zotos "Segiah" (Sar. 26-28: C, F, G; G to C);
    // Mystakidis "Houzam" (Skotis 41: D, G, A).
    segiah_natural6: [
      set("zotos", "sarakatsianos2011", [c(0, "maj"), c(5, "maj"), c(7, "maj")], [c(7, "maj"), c(0, "maj")],
        "Zotos calls this scale Segiah. The soloist may end on the 3rd; the laouto stays on this tonic."),
      set("mystakidis", "skotis2008", [c(0, "maj"), c(5, "maj"), c(7, "maj")], null, "Mystakidis calls this scale Houzam.")
    ],
    // C D sharp E F G A flat B. Zotos "Houzam" (Sar. 29-32: C, Fm, G; G to C);
    // Mystakidis "Segiah" (Skotis 41: D, Gm, A).
    segiah_flat6: [
      set("zotos", "sarakatsianos2011", [c(0, "maj"), c(5, "min"), c(7, "maj")], [c(7, "maj"), c(0, "maj")], "Zotos calls this scale Houzam."),
      set("mystakidis", "skotis2008", [c(0, "maj"), c(5, "min"), c(7, "maj", "aug")], null,
        "Mystakidis calls this scale Segiah. Skotis prints the chord on the 5th as major, Machairiotis as augmented.")
    ],
    // Hijaz, C D flat E F G A flat B flat. Sar. 35-38 (C, D flat dim7, Fm,
    // B flat m; B flat m to C); Skotis 39 (Mystakidis: D, E flat, Gm, Cm).
    hijaz: [
      set("zotos", "sarakatsianos2011", [c(0, "maj"), c(1, "dim7"), c(5, "min"), c(10, "min")], [c(10, "min"), c(0, "maj")],
        "Zotos calls a major chord on the flat 2nd wrong here. He plays a diminished chord on it."),
      set("mystakidis", "skotis2008", [c(0, "maj"), c(1, "maj"), c(5, "min"), c(10, "min")], null, "")
    ],
    // Hijazkar, C D flat E F G A flat B. Sar. 38-41 (C, D flat, Fm, B dim7;
    // B dim to D flat to C); Skotis 39 (Mystakidis: D, E flat, Gm, A).
    hijazkar: [
      set("zotos", "sarakatsianos2011", [c(0, "maj"), c(1, "maj"), c(5, "min"), c(11, "dim7")], [c(11, "dim7"), c(1, "maj"), c(0, "maj")], ""),
      set("mystakidis", "skotis2008", [c(0, "maj"), c(1, "maj"), c(5, "min"), c(7, "maj")], null, "")
    ],
    // D E flat F G A B flat C. Mystakidis "Ousak" (Skotis 40: Dm, Gm, Cm);
    // Zotos "Kiourdi" (Sar. 48-50: Am, Dm, Gm; Gm to Am). Zotos's own Ousak
    // rises A B C D E F sharp G and comes down through this scale (Sar. 44-48).
    ousak: [
      set("zotos", "sarakatsianos2011", [c(0, "min"), c(5, "min"), c(10, "min")], [c(10, "min"), c(0, "min")],
        "Zotos calls this scale Kiourdi. His Ousak rises with a natural 2nd and a raised 6th, where he plays a major chord on the 4th, and comes down through these notes."),
      set("mystakidis", "skotis2008", [c(0, "min"), c(5, "min"), c(10, "min")], null, "")
    ],
    // A B C D E flat F sharp G. Zotos "Katsigiar" (Sar. 51-54: Am, Cm, D, G,
    // Gm at cadences; Gm to Am); Mystakidis "Kiourdi or Karsigar"
    // (Machairiotis 53-54: Dm, Fm, G, Cm).
    karsigar: [
      set("zotos", "sarakatsianos2011", [c(0, "min"), c(3, "min"), c(5, "maj"), c(10, "maj", "min")], [c(10, "min"), c(0, "min")],
        "The chord on the 7th is major in the body of the tune and minor at cadences."),
      set("mystakidis", "machairiotis2015", [c(0, "min"), c(3, "min"), c(5, "maj"), c(10, "min")], null, "Mystakidis also calls this scale Kiourdi.")
    ],
    // Nikriz, C D E flat F sharp G A B flat. Sar. 55-58 in A (Am, C dim7, E;
    // E to Am); Machairiotis 53 (Mystakidis: Cm, F sharp dim, G or Gm).
    nikriz: [
      set("zotos", "sarakatsianos2011", [c(0, "min"), c(3, "dim7"), c(7, "maj")], [c(7, "maj"), c(0, "min")],
        "The diminished chord has four notes. Zotos's Nikriz rises with a raised 7th, which is why his chord on the 5th is major."),
      set("mystakidis", "machairiotis2015", [c(0, "min"), c(6, "dim", "dim7"), c(7, "maj", "min")], null,
        "The chord on the 5th is mostly major. The source's word for the diminished chord can also mean the four-note one.")
    ],
    // A B C D E F G sharp. Zotos "Niavent" (Sar. 59-61: Am, Dm, E; E to Am;
    // Skotis 38 gives E7); Mystakidis "harmonic minor" (Skotis 38: Am, Dm, E).
    harmonic_minor: [
      set("zotos", "sarakatsianos2011", [c(0, "min"), c(5, "min"), c(7, "maj", "dom7")], [c(7, "maj"), c(0, "min")], "Zotos calls this scale Niavent."),
      set("mystakidis", "skotis2008", [c(0, "min"), c(5, "min"), c(7, "maj")], null, "Mystakidis calls this scale the harmonic minor.")
    ],
    // D E F G sharp A B flat C sharp. Mystakidis "Niavent" (Machairiotis 53:
    // G sharp dim, A). Skotis 38 prints two chord names that do not fit.
    niavent_neveser: [
      set("mystakidis", "machairiotis2015", [c(0, "min"), c(6, "dim", "dim7"), c(7, "maj")], null,
        "Mystakidis calls this scale Niavent. The source's word for the diminished chord can also mean the four-note one.")
    ],
    // Sabah, D E F G flat A B flat C. Sar. 64-68 in A (Am, C, Gm; Gm to Am);
    // Skotis 42 (Mystakidis: Dm, F, C).
    sabah: [
      set("zotos", "sarakatsianos2011", [c(0, "min"), c(3, "maj"), c(10, "min")], [c(10, "min"), c(0, "min")],
        "Coming down he plays the chord on the 4th as a diminished triad."),
      set("mystakidis", "skotis2008", [c(0, "min"), c(3, "maj"), c(10, "maj")], null, "")
    ],
    // Pogonisio major, C D F G A. Sar. 69-70 (C, F, G; G to C).
    epirus_penta_major: [
      set("zotos", "sarakatsianos2011", [c(0, "maj"), c(5, "maj"), c(7, "maj")], [c(7, "maj"), c(0, "maj")],
        "The scale has no 3rd. Zotos still plays the chords on the 1st and 5th as major."),
      set("grigoriadis", "sarakatsianos2011", [c(0, "five")], null,
        "Grigoriadis plays the tonic without a 3rd and also uses the chord on the 7th. The source does not say what kind of chord that is.")
    ],
    // Pogonisio minor, C E flat F G B flat. Sar. 71-72 (Cm7, B flat).
    epirus_penta_minor: [
      set("zotos", "sarakatsianos2011", [c(0, "min7"), c(10, "maj")], [c(7, "maj"), c(0, "min")],
        "Zotos calls the tonic with an added 7th the sound of Pogoni songs. His cadence line gives a major chord on the 5th; his chart prints it minor."),
      set("grigoriadis", "sarakatsianos2011", [c(0, "five", "min7")], null,
        "Grigoriadis plays the tonic without a 3rd, or as a minor or minor 7th chord, with chords on the 3rd and the 7th as the other main chords. The source does not say what kind those are.")
    ]
  };
  Object.keys(SETS).forEach((k) => Object.freeze(SETS[k]));
  Object.freeze(SETS);

  // Scale ids that share a set. The library lists Houzam and Segiah twice
  // each because sources swap the names; the notes decide which set applies.
  const ALIAS = Object.freeze({
    houzam_list: "segiah_natural6", segiah_forum: "segiah_natural6",   // 0 3 4 5 7 9 11
    houzam_forum: "segiah_flat6", segiah_list: "segiah_flat6",         // 0 3 4 5 7 8 11
    kiourdi_makam: "ousak",                                            // 0 1 3 5 7 8 10
    niavent_minor: "harmonic_minor",                                   // 0 2 3 5 7 8 11
    neveser: "niavent_neveser"                                         // 0 2 3 6 7 8 11
  });
  // The notes each set was printed for, as semitones above the tonic. A test
  // holds every scale id that points at a set to exactly these notes.
  const SET_NOTES = Object.freeze({
    rast: "0,2,4,5,7,9,11", segiah_natural6: "0,3,4,5,7,9,11", segiah_flat6: "0,3,4,5,7,8,11",
    hijaz: "0,1,4,5,7,8,10", hijazkar: "0,1,4,5,7,8,11", ousak: "0,1,3,5,7,8,10",
    karsigar: "0,2,3,5,6,9,10", nikriz: "0,2,3,6,7,9,10", harmonic_minor: "0,2,3,5,7,8,11",
    niavent_neveser: "0,2,3,6,7,8,11", sabah: "0,2,3,4,7,8,10",
    epirus_penta_major: "0,2,5,7,9", epirus_penta_minor: "0,3,5,7,10"
  });

  // Where the teachers agree and where they do not. Short, for the Coach
  // drawer. `who` is a display name or "" for a point all sources share.
  const v = (who, says, source) => Object.freeze({ who, says, source });
  const VIEWS = Object.freeze([
    Object.freeze({
      id: "role", title: "What the laouto is for",
      points: Object.freeze([
        v("Christos Zotos", "Few chords: the main chords of the dromos, about one to a bar. Fills go in the singer's or soloist's breaths, never over the melody.", "sarakatsianos2011")
      ])
    }),
    Object.freeze({
      id: "third", title: "With or without the 3rd",
      points: Object.freeze([
        v("Dimitris Mystakidis", "Teaches root-and-5th chords. Under klarino, violin or oud a tempered 3rd sounds out of tune.", "skotis2008"),
        v("Dimitris Grigoriadis", "A drone or a root-and-5th chord first. A major or minor chord only when the tune needs it.", "machairiotis2015"),
        v("Christos Zotos", "Against chords without a 3rd in folk music. Every tune is major or minor, so the chord says which.", "sarakatsianos2011")
      ])
    }),
    Object.freeze({
      id: "fingers", title: "Two ways to finger a chord",
      points: Object.freeze([
        v("Christos Zotos", "One finger for each note of the chord.", "skotis2008"),
        v("Dimitris Mystakidis", "The index bars and the other fingers take the rest.", "skotis2008"),
        v("Dimitris Mystakidis", "His movable shapes come in two families: root on the C course and root on the G course.", "machairiotis2015"),
        v("Dimitris Grigoriadis", "With the root on the C course, the little finger on the A course adds a second root.", "machairiotis2015")
      ])
    })
  ]);

  // Chord shapes a published chart prints for the laouto in C G D A, with a
  // finger for every fretted note. Each was checked note by note against
  // C3 G2 D3 A3, and js/chord-shapes.js gives the same fingers (tested).
  // Key: "<rootPc>:<typeId>:<grip id>".
  const PRINTED = Object.freeze({
    laouto4: Object.freeze({
      "2:min:2-2-3-0": "kithara2003", "2:maj:2-2-4-0": "kithara2003", "2:dom7:2-2-4-3": "kithara2003",
      "9:min:0-2-2-3": "kithara2003", "9:maj:x-2-2-4": "kithara2003", "9:dom7:x-2-5-4": "kithara2003",
      "4:dim7:4-3-5-4": "kithara2003", "7:dim7:4-3-5-4": "kithara2003", "10:dim7:4-3-5-4": "kithara2003", "1:dim7:4-3-5-4": "kithara2003",
      "5:maj:0-2-3-3": "kithara2003", "10:maj:2-3-3-x": "kithara2003", "0:maj:4-5-5-3": "kithara2003",
      "5:min:0-1-3-3": "kithara2003", "10:min:1-3-3-x": "kithara2003", "0:min:3-5-5-3": "kithara2003",
      "0:five:0-5-5-3": "kithara2003", "5:five:5-5-3-x": "kithara2003"
    })
  });
  // The source id when this exact grip is in a published chart, else null.
  function printed(tuningId, rootPc, typeId, gripId) {
    const table = Object.prototype.hasOwnProperty.call(PRINTED, tuningId) ? PRINTED[tuningId] : null;
    const key = (((Number(rootPc) % 12) + 12) % 12) + ":" + typeId + ":" + gripId;
    return table && Object.prototype.hasOwnProperty.call(table, key) ? table[key] : null;
  }

  // ---- lookups ---------------------------------------------------------------
  // The teacher sets for a scale id from js/scale-library.js, or [].
  function forScale(id) {
    const key = Object.prototype.hasOwnProperty.call(ALIAS, id) ? ALIAS[id] : id;
    return typeof key === "string" && Object.prototype.hasOwnProperty.call(SETS, key) ? SETS[key] : [];
  }

  window.ChordPractice = { SOURCES, TEACHERS, SETS, ALIAS, SET_NOTES, PRINTED, VIEWS, forScale, printed };
})();
