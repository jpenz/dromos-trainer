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
    ordoulidis2012: Object.freeze({
      cite: "N. Ordoulidis, PhD thesis on the recorded songs of Vasilis Tsitsanis, University of Leeds, 2012",
      type: "academic thesis",
      url: "https://etheses.whiterose.ac.uk/id/eprint/3230/1/Ordoulidis_Final.Thesis.pdf"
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

  // Who a set of chords is reported from. The last two are not teachers:
  // they are practices a named study describes.
  const TEACHERS = Object.freeze({
    zotos: "Christos Zotos",
    mystakidis: "Dimitris Mystakidis",
    grigoriadis: "Dimitris Grigoriadis",
    ison: "Older players",
    parakalamos: "Parakalamos players today"
  });

  // c(semis, type, alt, as): a chord on a degree. `alt` is a second kind of
  // chord the teacher allows there. `as` is the root the teacher writes the
  // chord from when it is not the degree itself (a diminished 7th has four
  // possible names; Zotos writes Moustaar's as the tonic's).
  const c = (semis, type, alt, as) => {
    const o = { semis, type };
    if (alt) o.alt = alt;
    if (typeof as === "number") o.as = as;
    return Object.freeze(o);
  };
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
        "Zotos calls this scale Kiourdi and says no tunes belong to it. His own Ousak rises with a natural 2nd and a raised 6th: see Ousak (Zotos)."),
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
    // A B C D sharp E F G sharp. Zotos "Neveser": both theses print these notes
    // (Sar. 61 and 109 from A; Skotis 44 from C). Sar. 63: main chords I and V
    // only (Am, E), cadence V to Im. Skotis 44 reports Cm, Fm, G, a minor chord
    // on the natural 4th, which its own printed scale does not have.
    // Mystakidis calls the same notes "Niavent" (Machairiotis 53: G sharp dim,
    // A); Skotis 38 prints two chord names for him that do not fit.
    niavent_neveser: [
      set("zotos", "sarakatsianos2011", [c(0, "min"), c(7, "maj")], [c(7, "maj"), c(0, "min")],
        "Zotos calls this scale Neveser. Two main chords only, on the 1st and the 5th. A second thesis reports him adding a minor chord on the natural 4th, a note the scale does not have."),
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
    // Zotos "Tsargiah", also plain major (Sar. 21-23: C, F, G7; V7 to I).
    // Skotis 37 "Matzore": Mystakidis C F G, Zotos C F G7.
    matzore: [
      set("zotos", "sarakatsianos2011", [c(0, "maj"), c(5, "maj"), c(7, "dom7")], [c(7, "dom7"), c(0, "maj")],
        "Zotos calls this scale Tsargiah. The 7th on the chord of the 5th is one of two things that tell it from Rast. The other is Rast's stop on the 2nd."),
      set("mystakidis", "skotis2008", [c(0, "maj"), c(5, "maj"), c(7, "maj")], null, "")
    ],
    // Natural minor from A. Skotis 37: Mystakidis Am C Dm G; Zotos Am C D G or Gm.
    natural_minor: [
      set("zotos", "skotis2008", [c(0, "min"), c(3, "maj"), c(5, "maj"), c(10, "maj", "min")], null,
        "His chord on the 4th is major, as in his Ousak."),
      set("mystakidis", "skotis2008", [c(0, "min"), c(3, "maj"), c(5, "min"), c(10, "maj")], null, "")
    ],
    // Zotos's Ousak, from A: up A B C D E F sharp G, down A G F E D C B flat
    // (Sar. 44-48). Main I III IV VII = Am, C, D rising or Dm falling, Gm;
    // VII major only when the melody rests on it. Cadence VIIm to Im.
    // Skotis 40 from D: Dm, G, C or Cm.
    ousak_zotos: [
      set("zotos", "sarakatsianos2011", [c(0, "min"), c(3, "maj"), c(5, "maj", "min"), c(10, "min", "maj")], [c(10, "min"), c(0, "min")],
        "The chord on the 4th is major going up and minor coming down. The chord on the 7th is minor; it turns major only when the melody rests on the 7th.")
    ],
    // Moustaar from C: up C D sharp E F sharp G A B, down with B flat
    // (Sar. 32-35). Main I and V; cadence V to I. Skotis 43 reports C F G.
    moustaar: [
      set("zotos", "sarakatsianos2011", [c(0, "maj"), c(7, "maj")], [c(7, "maj"), c(0, "maj")],
        "Two main chords. When the melody rests on the 2nd or the 4th he plays a four-note diminished chord, which he writes as the diminished chord of the tonic.")
    ],
    // Evic from C: C D flat E F sharp G A flat B (Sar. 41-44). The chords of
    // Hijazkar, with F natural kept in every chord: C, D flat, Fm, B dim7;
    // cadence B dim7 to D flat to C. Skotis 43 reports C, D, Fm, G.
    evic: [
      set("zotos", "sarakatsianos2011", [c(0, "maj"), c(1, "maj"), c(5, "min"), c(11, "dim7")], [c(11, "dim7"), c(1, "maj"), c(0, "maj")],
        "The same chords as Hijazkar. He keeps the natural 4th in every chord, although the scale raises it.")
    ],
    // The miroloi, C D F G A. Papageorgiou 2020: laouto and violin hold Do
    // while the klarino dwells on Re; today the Sib-Re figure is harmonised
    // with Sib major. Chianis: free metre over a drone on the tonal centre.
    // None of the laouto theses mentions the miroloi.
    miroloi: [
      set("ison", "papageorgiou2020", [c(0, "root")], null,
        "The laouto holds the tonic and nothing else while the klarino leans on the 2nd."),
      set("parakalamos", "papageorgiou2020", [c(0, "root"), c(10, "maj")], null,
        "Today the melody's turn from the flat 7th to the 2nd is harmonised with a major chord a tone below the tonic. The flat 7th is not in 1 2 4 5 6: players mix in notes of the minor type.")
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
        "Grigoriadis plays the tonic without a 3rd, or as a minor or minor 7th chord, with chords on the 3rd and the 7th as the other main chords. A second thesis reports the 3rd and the 5th. Neither says what kind those are.")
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
    neveser: "niavent_neveser",                                        // 0 2 3 6 7 8 11
    minor_pentatonic: "epirus_penta_minor"                             // 0 3 5 7 10
  });
  // A Western name whose notes a teacher teaches under a Greek name: the page
  // says so, so that his chords are not read as chords for the Western scale.
  const TAUGHT_AS = Object.freeze({ minor_pentatonic: "epirus_penta_minor", harmonic_minor: "niavent_minor" });
  // The notes each set was printed for, as semitones above the tonic. A test
  // holds every scale id that points at a set to exactly these notes.
  const SET_NOTES = Object.freeze({
    rast: "0,2,4,5,7,9,11", segiah_natural6: "0,3,4,5,7,9,11", segiah_flat6: "0,3,4,5,7,8,11",
    hijaz: "0,1,4,5,7,8,10", hijazkar: "0,1,4,5,7,8,11", ousak: "0,1,3,5,7,8,10",
    karsigar: "0,2,3,5,6,9,10", nikriz: "0,2,3,6,7,9,10", harmonic_minor: "0,2,3,5,7,8,11",
    niavent_neveser: "0,2,3,6,7,8,11", sabah: "0,2,3,4,7,8,10",
    epirus_penta_major: "0,2,5,7,9", epirus_penta_minor: "0,3,5,7,10",
    matzore: "0,2,4,5,7,9,11", natural_minor: "0,2,3,5,7,8,10", ousak_zotos: "0,2,3,5,7,9,10",
    moustaar: "0,3,4,6,7,9,11", evic: "0,1,4,6,7,8,11", miroloi: "0,2,5,7,9"
  });

  // Zotos's printed chord row: the chord he writes over every degree of the
  // dromos (Sarakatsianos 2011, read from the notation images; page numbers
  // are PDF pages). Semitones above the tonic, rising form. The notes on
  // the staff decide: where a label only lacks an accidental that the staff and
  // the scale both carry ("B" over B flat D F in Kiourdi, "Aaug" over A flat C E
  // in Houzam, "Gm" over G sharp B D sharp in Neveser) the chord is entered as
  // the notes read. A degree is left out where the printed chord is none of
  // the grip engine's types, or where the label names another kind of chord
  // than the notes. Keys are set keys, as in SETS.
  const r = (chords) => Object.freeze({ teacher: "zotos", source: "sarakatsianos2011", chords: Object.freeze(chords) });
  const ROWS = Object.freeze({
    matzore: r([c(0, "maj"), c(2, "min"), c(4, "min"), c(5, "maj"), c(7, "dom7"), c(9, "min"), c(11, "dim")]),        // Sar. 22
    rast: r([c(0, "maj"), c(2, "min"), c(4, "min"), c(5, "maj"), c(7, "maj"), c(9, "min"), c(11, "dim")]),            // Sar. 24
    segiah_natural6: r([c(0, "maj"), c(4, "min"), c(5, "maj"), c(7, "maj"), c(9, "min")]),                            // Sar. 27
    segiah_flat6: r([c(0, "maj"), c(4, "min"), c(5, "min"), c(7, "aug"), c(8, "aug")]),                               // Sar. 30
    moustaar: r([c(0, "maj"), c(3, "dim7", null, 0), c(4, "min"), c(6, "dim7", null, 0), c(7, "maj"), c(9, "min")]),                    // Sar. 34
    hijaz: r([c(0, "maj"), c(1, "dim7"), c(4, "dim"), c(5, "min"), c(7, "dim"), c(8, "aug"), c(10, "min")]),          // Sar. 37
    hijazkar: r([c(0, "maj"), c(1, "maj"), c(4, "min"), c(5, "min"), c(8, "aug"), c(11, "dim7")]),                    // Sar. 39
    evic: r([c(0, "maj"), c(1, "maj"), c(4, "min"), c(8, "aug"), c(11, "dim7")]),                                     // Sar. 42
    ousak_zotos: r([c(0, "min"), c(2, "min"), c(3, "maj"), c(5, "maj"), c(7, "min"), c(9, "dim7"), c(10, "maj")]),    // Sar. 47
    ousak: r([c(0, "min"), c(1, "maj"), c(3, "maj"), c(5, "min"), c(7, "dim"), c(8, "maj"), c(10, "min")]),           // Sar. 50 (Kiourdi)
    karsigar: r([c(0, "min"), c(2, "min"), c(3, "min"), c(5, "maj"), c(6, "aug"), c(9, "dim7"), c(10, "maj")]),       // Sar. 53
    nikriz: r([c(0, "min"), c(2, "maj"), c(3, "dim7"), c(6, "dim7"), c(7, "maj"), c(9, "dim7")]),                     // Sar. 57
    harmonic_minor: r([c(0, "min"), c(2, "dim7"), c(3, "aug"), c(5, "min"), c(7, "maj"), c(8, "dim7"), c(11, "dim7")]), // Sar. 60
    niavent_neveser: r([c(0, "min"), c(3, "aug"), c(7, "maj"), c(8, "dim7"), c(11, "min")]),                          // Sar. 63
    sabah: r([c(0, "min"), c(3, "maj"), c(4, "dim"), c(7, "min"), c(8, "min")]),                                      // Sar. 66
    epirus_penta_major: r([c(0, "maj"), c(2, "min"), c(5, "maj"), c(7, "maj"), c(9, "min")]),                         // Sar. 69
    epirus_penta_minor: r([c(0, "min7"), c(3, "maj"), c(5, "min"), c(7, "min"), c(10, "maj")])                        // Sar. 71
  });

  // Tunes Zotos names for each dromos (Sarakatsianos 2011, the same pages).
  const TUNES = Object.freeze({
    matzore: ["Μπεράτι Θεσσαλίας", "Νταϊλιάνα"],
    rast: ["Τα αστέρια βασιλεύουνε", "Κλαίνε θρηνούνε τα βουνά", "Μαργιόλικο", "Ω πω πω Μαρία", "Ωραία που 'ναι η νύφη μας", "Έφταιξα συμπάθησέ με"],
    segiah_natural6: ["Πρεβεζιάνικο", "Αγκινάρα με τα αγκάθια", "Καρβασαράς", "Κακιά γειτόνισσα"],
    moustaar: ["Μαντζουράνα", "Ήλιος", "Τζουμέρκα μου περήφανα", "Μάτια σαν και τα δικά σου"],
    hijaz: ["Δροσούλα", "Παπάκι", "Αυτά τα μάτια τα γλυκά", "Σαράντα πέντε Κυριακές", "Πουλάκι ξένο", "Γιούργια", "Λαλούδι της Μονεμβασιάς"],
    hijazkar: ["Το πονεμένο στήθος μου", "Γλυκά λαλούνε τα πουλιά"],
    evic: ["Μεμέτης"],
    ousak_zotos: ["Για μια φορά είναι η λεβεντιά", "Εμένα να με κλάψετε", "Στ' Αναπλιού το Παλαμήδι", "Μου παρήγγειλε τ' αηδόνι", "Πανώρια", "Έχω τώρα πέντε χρόνους", "Το πανηγύρι"],
    karsigar: ["Βελούχι", "Με μάρανε η ποδιά σου", "Σουλιμιώτισσα", "Τρεις βλαχοπούλες λυγερές", "Σου παραγγέλνω μαύρη γη", "Στην Λειβαδιά στην ρεματιά", "Μαύρα μάτια στο ποτήρι"],
    nikriz: ["Μαυριδερούλα", "Πέρα εκεί στην αετοράχη", "Τρικαλινή μου πέρδικα", "Ταχυδρόμος", "Τρία παιδιά βολιώτικα", "Αγγέλω κραίν' η μάνα σου", "Σαν πήρα έναν κατήφορο"],
    harmonic_minor: ["Αγάπα με Ανθούλα μου", "Ιτιά", "Από ξένο τόπο", "Σ' αγαπώ γιατί είσαι ωραία"],
    niavent_neveser: ["Αυγερινός"],
    sabah: ["Τριτσιμπίδας", "Μαραίνομαι ο καημένος", "Δάφνες", "Μια γαλάζια περιστέρα", "Βλάχα πλένει στο ποτάμι", "Doctor"],
    epirus_penta_major: ["Χαλασιά μου", "Μάγια μου 'χεις καμωμένα", "Αυτά τα μαύρα μάτια", "Γιατρός"],
    epirus_penta_minor: ["Γιάννη μου το μαντήλι σου", "Ζαλίζομαι", "Δεροπολίτισσα", "Ένα βράδυ βγήκε ο Χάρος", "Δέλβινο και Τσαπουρνιά", "Στης πικροδάφνης τον ανθό"]
  });
  Object.keys(TUNES).forEach((k) => Object.freeze(TUNES[k]));

  // How much of the chord players sound, by depth (js/scale-chords.js DEPTHS).
  const u = (who, says, source) => Object.freeze({ who, says, source });
  const USAGE = Object.freeze({
    root: Object.freeze([
      u("Older players", "The laouto once held only the drone: the tonic of the tune, and nothing over it.", "machairiotis2015"),
      u("Christos Zotos", "In Papadia, after a rest, he plays only the root, twice, with a passing note between, and does the same where the phrase returns.", "sarakatsianos2011"),
      u("Chianis, record notes", "On the mainland the laouto keeps the beat and holds the tonic, or the note a tone below or above it.", "chianis")
    ]),
    five: Object.freeze([
      u("Dimitris Mystakidis", "Teaches root-and-5th chords. Under klarino, violin or oud a tempered 3rd sounds out of tune.", "skotis2008"),
      u("Dimitris Grigoriadis", "A drone, or a root-and-5th chord where the intervals are soft. A major or minor chord only when the tune needs it.", "machairiotis2015")
    ]),
    chord: Object.freeze([
      u("Christos Zotos", "Never a chord without its 3rd. Every tune is major or minor, so the chord says which.", "sarakatsianos2011"),
      u("Christos Zotos", "Few chords: the main chords of the dromos. The others bend the style.", "sarakatsianos2011")
    ]),
    seventh: Object.freeze([
      u("Christos Zotos", "A 7th on the 5th in Tsargiah, by his own taste, and on the tonic of the Pogoni minor pentatonic. No 7th on the 5th in Rast. Nikriz tunes, he says, want a plain chord on the 5th.", "sarakatsianos2011"),
      u("Christos Zotos", "Skotis also reports him playing a 7th on the 5th in Niavent.", "skotis2008"),
      u("Christos Zotos", "He ends his own Nikriz taximi on a 7th chord on the 5th.", "sarakatsianos2011")
    ])
  });

  // A depth to offer when a scale is chosen, where a source gives one.
  const HINTS = Object.freeze({
    miroloi: Object.freeze({ depth: "root", says: "In a miroloi the laouto holds the tonic.", source: "papageorgiou2020" })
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
      id: "when", title: "When the chord changes",
      points: Object.freeze([
        v("Christos Zotos", "His most frequent patterns in five written-out tunes, mostly at cadences: tsamiko in 3, a chord on beats 1 and 3. Kalamatiano in 7, beat 1 and the last quarter. In 5, beats 1, 3 and 4.", "sarakatsianos2011"),
        v("Christos Zotos", "In the same tunes: fast syrto in 2, one chord to a bar and two at the cadence. Slow 4, on beats 1 and 3. These are habits, not rules.", "sarakatsianos2011"),
        v("Christos Zotos", "Between chords he walks single bass notes, and at times he puts the 3rd of the chord in the bass.", "sarakatsianos2011")
      ])
    }),
    Object.freeze({
      id: "third", title: "With or without the 3rd",
      points: Object.freeze([
        v("Dimitris Mystakidis", "Teaches root-and-5th chords. Under klarino, violin or oud a tempered 3rd sounds out of tune.", "skotis2008"),
        v("Dimitris Grigoriadis", "A drone, or a root-and-5th chord where the intervals are soft. A major or minor chord only when the tune needs it.", "machairiotis2015"),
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
  const own = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
  const keyOf = (id) => (own(ALIAS, id) ? ALIAS[id] : id);
  // The teacher sets for a scale id from js/scale-library.js, or [].
  function forScale(id) {
    const key = keyOf(id);
    return own(SETS, key) ? SETS[key] : [];
  }
  // Zotos's printed chord on every degree of the scale, or null.
  function row(id) {
    const key = keyOf(id);
    return own(ROWS, key) ? ROWS[key] : null;
  }
  // Tunes Zotos names for the scale, or [].
  function tunes(id) {
    const key = keyOf(id);
    return own(TUNES, key) ? TUNES[key] : [];
  }
  // What sources say about playing at a depth ("root", "five", "chord", "seventh"), or [].
  function usage(depth) { return own(USAGE, depth) ? USAGE[depth] : []; }
  // A depth worth offering for this scale, with its source, or null.
  function hint(id) { return own(HINTS, id) ? HINTS[id] : null; }

  function taughtAs(id) {
    return typeof id === "string" && Object.prototype.hasOwnProperty.call(TAUGHT_AS, id) ? TAUGHT_AS[id] : null;
  }
  window.ChordPractice = {
    SOURCES, TEACHERS, SETS, ROWS, TUNES, USAGE, HINTS, ALIAS, SET_NOTES, PRINTED, VIEWS,
    forScale, row, tunes, usage, hint, taughtAs, TAUGHT_AS, printed
  };
})();
