/* scale-library.js — scale catalogue, spelling and chords of a scale.
 * Pure logic, no DOM. Exposes window.ScaleLibrary.
 *
 * Catalogue: Greek dromoi, Epirus and Western scales from
 *   work/dromos-research/research_laouto_epirus_scales.md (Q2 and its JSON block),
 *   plus natural and harmonic minor from the app's trainer modes.
 * Disputed scales ship each documented variant as its own named entry.
 * Spelling follows js/modes.js: one letter per degree for seven-note scales,
 * ♭ and ♯ glyphs, the C♭/F♭/E♯/B♯ simplification where letters are free.
 * window.Modes is not touched.
 */
(function () {
  "use strict";

  // ---- sources --------------------------------------------------------------
  // Types are the research file's own descriptions of each source.
  const SRC = {
    bouzoukispot: { url: "https://www.bouzoukispot.com/", type: "fan directory site" },
    mixingaband: { url: "https://mixingaband.com/bouzouki-chords-and-scales/", type: "blog" },
    goumas: { url: "https://www.rebetikoseminar.com/wp-content/uploads/2015/12/praktika_5_2013.pdf", type: "seminar proceedings (teacher)" },
    sarakatsianos: { url: "https://olympias.lib.uoi.gr/jspui/bitstream/teiep/512/1/lpm_000146.pdf", type: "academic thesis" },
    ordoulidis: { url: "https://etheses.whiterose.ac.uk/id/eprint/3230/1/Ordoulidis_Final.Thesis.pdf", type: "academic thesis" },
    papageorgiou: { url: "https://pergamos.lib.uoa.gr/uoa/dl/frontend/file/lib/default/data/2921734/theFile", type: "academic thesis" },
    chianis: { url: "https://folkways-media.si.edu/docs/folkways/artwork/FW34024.pdf", type: "record liner notes" },
    katsanevaki: { url: "https://amsacta.unibo.it/id/eprint/3203/1/Microsoft_Word_-_Katsanevaki_MOISA%2CBologna__2_.pdf", type: "academic paper" },
    mwKurd: { url: "https://www.maqamworld.com/en/maqam/kurd.php", type: "teacher reference" },
    mwSuznak: { url: "https://www.maqamworld.com/en/maqam/suznak.php", type: "teacher reference" },
    mwHuzam: { url: "https://www.maqamworld.com/en/maqam/huzam.php", type: "teacher reference" },
    mwSaba: { url: "https://www.maqamworld.com/en/maqam/saba.php", type: "teacher reference" },
    mwNawaAthar: { url: "https://www.maqamworld.com/en/maqam/nawa_athar.php", type: "teacher reference" },
    forumHouzam: { url: "https://rembetiko.gr/t/%CF%87%CE%BF%CF%85%CE%B6%CE%AC%CE%BC-%CF%83%CE%B5%CE%B3%CE%BA%CE%B9%CE%AC%CF%87-%CE%AE-%CE%BA%CE%AC%CF%84%CE%B9-%CE%AC%CE%BB%CE%BB%CE%BF/13795", type: "forum" },
    forumDromoi: { url: "https://rembetiko.gr/t/%CE%BB%CE%B1%CF%8A%CE%BA%CE%BF%CE%AF-%CE%B4%CF%81%CF%8C%CE%BC%CE%BF%CE%B9%CE%BA%CE%BB%CE%AF%CE%BC%CE%B1%CE%BA%CE%B5%CF%82/39216", type: "forum" },
    wikiModes: { url: "https://en.wikipedia.org/wiki/Mode_(music)", type: "encyclopedia" },
    wikiMinor: { url: "https://en.wikipedia.org/wiki/Minor_scale", type: "encyclopedia" },
    wikiPenta: { url: "https://en.wikipedia.org/wiki/Pentatonic_scale", type: "encyclopedia" },
    wikiBlues: { url: "https://en.wikipedia.org/wiki/Blues_scale", type: "encyclopedia" },
    wikiWhole: { url: "https://en.wikipedia.org/wiki/Whole-tone_scale", type: "encyclopedia" },
    wikiOcta: { url: "https://en.wikipedia.org/wiki/Octatonic_scale", type: "encyclopedia" }
  };

  function S(id, name, greek, family, offsets, opts) {
    const o = opts || {};
    return {
      id, name, greek, family, offsets,
      descending: o.descending || null,
      note: o.note || "",
      disputed: !!o.disputed,
      sources: (o.src || []).map((k) => ({ url: SRC[k].url, type: SRC[k].type }))
    };
  }

  const FAMILIES = [
    { id: "dromos", label: "Greek dromoi" },
    { id: "epirus", label: "Epirus" },
    { id: "western", label: "Western" }
  ];

  const RAW = [
    // ---- Greek dromoi -------------------------------------------------------
    S("matzore", "Matzore (Tsargiah)", "Ματζόρε (Τσαργκιάχ)", "dromos", [0, 2, 4, 5, 7, 9, 11], {
      note: "Western major. The laouto teacher Christos Zotos calls it Tsargiah. Ordoulidis keeps it apart from Rast, whose 7th drops on the way down.",
      src: ["bouzoukispot", "ordoulidis", "sarakatsianos"]
    }),
    S("rast", "Rast", "Ραστ", "dromos", [0, 2, 4, 5, 7, 9, 11], {
      descending: [0, 2, 4, 5, 7, 9, 10],
      note: "The 7th drops a semitone on the way down. Played without frets, the 3rd and 7th sit a little lower.",
      src: ["bouzoukispot", "ordoulidis", "goumas"]
    }),
    S("ousak_zotos", "Ousak (Zotos)", "Ουσάκ", "dromos", [0, 2, 3, 5, 7, 9, 10], {
      descending: [0, 1, 3, 5, 7, 8, 10],
      note: "As Christos Zotos teaches it on the laouto: it rises with a natural 2nd and a raised 6th and comes down through the notes of the other Ousak entry.",
      src: ["sarakatsianos"]
    }),
    S("ousak", "Ousak", "Ουσάκ", "dromos", [0, 1, 3, 5, 7, 8, 10], {
      note: "The 2nd moves between ♭2 and 2 and the 6th is unstable. Frets give one fixed version.",
      src: ["bouzoukispot", "ordoulidis", "goumas"]
    }),
    S("kiourdi_makam", "Kiourdi (makam form)", "Κιουρντί", "dromos", [0, 1, 3, 5, 7, 8, 10], {
      disputed: true,
      note: "Makam form with a true semitone 2nd (Goumas, MaqamWorld). Same frets as Ousak. Bouzouki method sites give a different form.",
      src: ["mwKurd", "goumas"]
    }),
    S("kiourdi_bouzouki", "Kiourdi (bouzouki methods)", "Κιουρντί", "dromos", [0, 2, 3, 5, 7, 9, 10], {
      disputed: true,
      note: "Form given by bouzouki method sites: the same notes as Dorian. The makam sources give the form with a ♭2 instead.",
      src: ["bouzoukispot", "mixingaband"]
    }),
    S("hijaz", "Hijaz", "Χιτζάζ", "dromos", [0, 1, 4, 5, 7, 8, 10], {
      note: "Played without frets, the step from ♭2 up to 3 is smaller than three semitones.",
      src: ["bouzoukispot", "goumas"]
    }),
    S("hijazkar", "Hijazkar", "Χιτζαζκιάρ", "dromos", [0, 1, 4, 5, 7, 8, 11], {
      src: ["bouzoukispot", "goumas"]
    }),
    S("piraeotikos", "Piraeotikos", "Πειραιώτικος", "dromos", [0, 1, 4, 6, 7, 8, 11], {
      note: "Goumas equates it with Zergiouleli Souzinak.",
      src: ["bouzoukispot", "forumDromoi", "goumas"]
    }),
    S("tabahaniotikos", "Tabahaniotikos", "Ταμπαχανιώτικος", "dromos", [0, 2, 4, 5, 7, 8, 11], {
      note: "From one source group only. Same notes as Souzinak.",
      src: ["bouzoukispot", "mixingaband"]
    }),
    S("souzinak", "Souzinak (derived from the makam)", "Σουζινάκ", "dromos", [0, 2, 4, 5, 7, 8, 11], {
      disputed: true,
      note: "Built from the makam (Rast with Hijaz on the 5th), not from a Greek note list. Played without frets, the 3rd sits lower.",
      src: ["mwSuznak", "ordoulidis"]
    }),
    S("houzam_list", "Houzam (bouzouki list)", "Χουζάμ", "dromos", [0, 3, 4, 5, 7, 9, 11], {
      disputed: true,
      note: "Form from the bouzouki scale lists. Sources disagree on the notes and on which name is Houzam and which Segiah. The true tonic is a neutral note that frets cannot play.",
      src: ["bouzoukispot", "mwHuzam", "forumHouzam"]
    }),
    S("houzam_forum", "Houzam (forum naming)", "Χουζάμ", "dromos", [0, 3, 4, 5, 7, 8, 11], {
      disputed: true,
      note: "A forum poster (John88) gives the notes D F G♭ G A B♭ C♯ D. Others say the two names are swapped in use and give Houzam a Hijaz upper half (♭6 and 7). Same notes as the bouzouki list Segiah.",
      src: ["forumHouzam"]
    }),
    S("segiah_list", "Segiah (bouzouki list)", "Σεγκιάχ", "dromos", [0, 3, 4, 5, 7, 8, 11], {
      disputed: true,
      note: "Form from the bouzouki scale lists. Sources disagree on the notes and the name; see Houzam.",
      src: ["bouzoukispot", "forumHouzam", "goumas"]
    }),
    S("segiah_forum", "Segiah (forum naming)", "Σεγκιάχ", "dromos", [0, 3, 4, 5, 7, 9, 11], {
      disputed: true,
      note: "A forum poster gives Segiah a Rast upper half (6 and 7), and another says the names were swapped. The source puts the 7th between C and C♯; frets give C♯. Same notes as the bouzouki list Houzam.",
      src: ["forumHouzam"]
    }),
    S("sabah", "Sabah", "Σαμπάχ", "dromos", [0, 2, 3, 4, 7, 8, 10], {
      note: "Played without frets, the 2nd sits lower. In Arabic Saba the octave is not a perfect octave.",
      src: ["bouzoukispot", "mwSaba", "goumas"]
    }),
    S("nikriz", "Nikriz", "Νικρίζ", "dromos", [0, 2, 3, 6, 7, 9, 10], {
      note: "In Epirus the raised 4th is pulled close to the 5th.",
      src: ["papageorgiou", "goumas"]
    }),
    S("poimenikos", "Poimenikos (bouzouki list)", "Ποιμενικός", "dromos", [0, 2, 3, 6, 7, 9, 10], {
      disputed: true,
      note: "Unclear. The only text source gives the same notes as Nikriz.",
      src: ["bouzoukispot"]
    }),
    S("niavent_neveser", "Niavent (Neveser form)", "Νιαβέντ", "dromos", [0, 2, 3, 6, 7, 8, 11], {
      disputed: true,
      note: "Ordoulidis, bouzoukispot and MaqamWorld give this form, the same notes as Neveser. Goumas seems to use the name for the minor dromos instead.",
      src: ["ordoulidis", "bouzoukispot", "mwNawaAthar", "goumas"]
    }),
    S("niavent_minor", "Niavent (Zotos) / harmonic minor", "Νιαβέντ", "dromos", [0, 2, 3, 5, 7, 8, 11], {
      disputed: true,
      note: "The laouto teacher Christos Zotos teaches Niavent with these notes, the same going up and coming down. Mystakidis calls this scale the harmonic minor and gives the name Niavent to the Neveser form.",
      src: ["sarakatsianos", "ordoulidis", "goumas"]
    }),
    S("neveser", "Neveser", "Νεβεσέρ", "dromos", [0, 2, 3, 6, 7, 8, 11], {
      disputed: true,
      note: "Christos Zotos teaches Neveser with these notes, the same going up and coming down. Both theses on his teaching print them. Ordoulidis gives the same notes to Niavent. Goumas lists it separately.",
      src: ["sarakatsianos", "ordoulidis", "goumas"]
    }),
    S("karsigar", "Karsigar (Kartsigar)", "Καρσιγάρ", "dromos", [0, 2, 3, 5, 6, 9, 10], {
      descending: [0, 1, 3, 5, 6, 9, 10],
      note: "Zotos writes the name Katsigiar and lowers the 2nd on the way down. In makam practice the 2nd is lowered.",
      src: ["bouzoukispot", "mixingaband", "sarakatsianos"]
    }),
    S("moustaar", "Moustaar", "Μουστάρ", "dromos", [0, 3, 4, 6, 7, 9, 11], {
      descending: [0, 3, 4, 6, 7, 9, 10],
      note: "From the laouto teaching of Christos Zotos. The 7th drops a semitone on the way down. Mystakidis does not teach it.",
      src: ["sarakatsianos"]
    }),
    S("evic", "Evic", "Έβιτς", "dromos", [0, 1, 4, 6, 7, 8, 11], {
      note: "From the laouto teaching of Christos Zotos: Hijazkar with a raised 4th. He calls the name Piraiotikos wrong for it. It turns up mostly inside Hijaz and Hijazkar taximia.",
      src: ["sarakatsianos"]
    }),

    // ---- Epirus -------------------------------------------------------------
    // Order matters here: the dance scale is listed before the miroloi, which
    // has the same notes, so that five notes toggled by hand (1 2 4 5 6) are
    // named as the scale and get its chords. The miroloi is a way of playing
    // those notes over a held tonic, and is reached by choosing it.
    S("epirus_penta_major", "Pogonisio major pentatonic", "Πωγωνίσιο ματζόρε (πεντατονική)", "epirus", [0, 2, 5, 7, 9], {
      note: "Degrees 1 2 4 5 6, not the Western major pentatonic. The same notes as the miroloi, in dance tunes. A neutral 3rd passes in the slide from 4 down to 2, and ♭7 turns up as a foreign note.",
      src: ["papageorgiou", "sarakatsianos", "katsanevaki"]
    }),
    S("miroloi", "Miroloi (Epirus lament)", "Μοιρολόι", "epirus", [0, 2, 5, 7, 9], {
      note: "Degrees 1 2 4 5 6, with no 3rd. Free metre over a held tonic, and the melody leans on the 2nd. Players slide in notes of the minor type, and the band then goes into a pogonisio on the same tonic. One source writes the common Epirus major type as 1 2 3 5 6.",
      src: ["papageorgiou", "chianis", "sarakatsianos"]
    }),
    S("epirus_penta_minor", "Pogonisio minor pentatonic", "Πωγωνίσιο μινόρε (πεντατονική)", "epirus", [0, 3, 5, 7, 10], {
      note: "Degrees 1 ♭3 4 5 ♭7. The same five notes as the major type, centred on another note. Players mix the two.",
      src: ["papageorgiou", "sarakatsianos", "katsanevaki"]
    }),
    S("epirus_penta_minor_sharp4", "Epirotic minor pentatonic, raised 4th", "Πεντατονική μινόρε με οξυμένη 4η", "epirus", [0, 3, 6, 7, 10], {
      note: "From a single recording (Chalilis, Parakalamos). The raised 4th is played less than a semitone below the 5th.",
      src: ["papageorgiou"]
    }),

    // ---- Western ------------------------------------------------------------
    S("ionian", "Ionian", "Ιωνικός", "western", [0, 2, 4, 5, 7, 9, 11], { src: ["wikiModes"] }),
    S("dorian", "Dorian", "Δώριος", "western", [0, 2, 3, 5, 7, 9, 10], { src: ["wikiModes"] }),
    S("phrygian", "Phrygian", "Φρύγιος", "western", [0, 1, 3, 5, 7, 8, 10], { src: ["wikiModes"] }),
    S("lydian", "Lydian", "Λύδιος", "western", [0, 2, 4, 6, 7, 9, 11], { src: ["wikiModes"] }),
    S("mixolydian", "Mixolydian", "Μιξολύδιος", "western", [0, 2, 4, 5, 7, 9, 10], { src: ["wikiModes"] }),
    S("aeolian", "Aeolian", "Αιολικός", "western", [0, 2, 3, 5, 7, 8, 10], { src: ["wikiModes"] }),
    S("locrian", "Locrian", "Λόκριος", "western", [0, 1, 3, 5, 6, 8, 10], { src: ["wikiModes"] }),
    S("natural_minor", "Natural minor", "Φυσικό μινόρε", "western", [0, 2, 3, 5, 7, 8, 10], {
      note: "Same notes as Aeolian.",
      src: ["wikiMinor"]
    }),
    S("harmonic_minor", "Harmonic minor", "Αρμονικό μινόρε", "western", [0, 2, 3, 5, 7, 8, 11], { src: ["wikiMinor"] }),
    S("melodic_minor", "Melodic minor", "Μελωδικό μινόρε", "western", [0, 2, 3, 5, 7, 9, 11], {
      descending: [0, 2, 3, 5, 7, 8, 10],
      note: "Comes down as natural minor.",
      src: ["wikiMinor"]
    }),
    S("major_pentatonic", "Major pentatonic", "Πεντατονική ματζόρε", "western", [0, 2, 4, 7, 9], {
      note: "Western form; not the same as the Epirotic major type.",
      src: ["wikiPenta"]
    }),
    S("minor_pentatonic", "Minor pentatonic", "Πεντατονική μινόρε", "western", [0, 3, 5, 7, 10], {
      note: "Degrees 1 ♭3 4 5 ♭7. The same notes as the Pogonisio minor pentatonic of Epirus.",
      src: ["wikiPenta"]
    }),
    S("blues", "Blues", "Μπλουζ", "western", [0, 3, 5, 6, 7, 10], { src: ["wikiBlues"] }),
    S("whole_tone", "Whole tone", "Ολοτονική", "western", [0, 2, 4, 6, 8, 10], { src: ["wikiWhole"] }),
    S("diminished_hw", "Diminished (half-whole)", "Ελαττωμένη (ημιτόνιο-τόνος)", "western", [0, 1, 3, 4, 6, 7, 9, 10], { src: ["wikiOcta"] }),
    S("diminished_wh", "Diminished (whole-half)", "Ελαττωμένη (τόνος-ημιτόνιο)", "western", [0, 2, 3, 5, 6, 8, 9, 11], { src: ["wikiOcta"] })
  ];

  function deepFreeze(o) {
    Object.values(o).forEach((v) => { if (v && typeof v === "object") deepFreeze(v); });
    return Object.freeze(o);
  }

  const FAMILY_ORDER = FAMILIES.map((f) => f.id);
  const SCALES = deepFreeze(RAW.slice().sort((a, b) =>
    FAMILY_ORDER.indexOf(a.family) - FAMILY_ORDER.indexOf(b.family)));
  const BY_ID = Object.create(null);
  SCALES.forEach((s) => { BY_ID[s.id] = s; });

  function families() { return FAMILIES.map((f) => ({ id: f.id, label: f.label })); }
  function byFamily(id) { return SCALES.filter((s) => s.family === id); }

  // Extra notes: notes a scale uses that are not in its rising form. Roles:
  //   down     comes in on the way down
  //   up       comes in on the way up
  //   pull     a note drawn toward its neighbour
  //   passing  touched in passing, or the note that turns the scale into another
  //   chord    a note the teacher's chords add to the scale
  // Every entry names where it was read (a key of SRC and the PDF page).
  // Notes that only differ on the way down are read from `descending` and
  // need no entry here unless a source says more about them.
  // degree: how the source names the note, when the plain reading would be
  // wrong (a lowered 5th, not a raised 4th).
  const X = (semis, role, says, src, page, degree) => ({ semis, role, says, src, page: page || "", degree: degree || "" });
  // The plain reading of a note that is not in the scale, by semitones above the tonic.
  const EXTRA_DEGREE = ["1", "♭2", "2", "♭3", "3", "4", "♯4", "5", "♭6", "6", "♭7", "7"];
  const SAR = "sarakatsianos", PAP = "papageorgiou";
  const NIKRIZ_STEP = "In Zotos's taximi a chromatic step from the tonic to the 2nd leads to the chord on the 5th.";
  const NEVESER_X = [
    X(5, "passing", "Lower the 4th, with a stop on the 3rd, and it is Niavent.", SAR, "111"),
    X(9, "passing", "A raised 6th and a lowered 7th in passing turn it toward Nikriz.", SAR, "111"),
    X(10, "passing", "A raised 6th and a lowered 7th in passing turn it toward Nikriz.", SAR, "111"),
    X(1, "passing", NIKRIZ_STEP, SAR, "110")
  ];
  const NIAVENT_X = [X(6, "passing", "Raise the 4th and the scale is Neveser.", SAR, "78")];
  const EVIC_X = [X(5, "chord", "Zotos's chords keep the natural 4th, as in Hijazkar.", SAR, "43")];
  const SEGIAH_X = [X(2, "chord", "Over the chord on the 5th the 2nd is natural.", SAR, "27")];
  const PENTA_MINOR_X = [
    X(2, "chord", "Grace notes fill out Zotos's chords, so that none lacks its 3rd.", SAR, "71-72"),
    X(8, "chord", "Grace notes fill out Zotos's chords, so that none lacks its 3rd.", SAR, "71-72")
  ];
  const EXTRA = {
    rast: [X(10, "down", "Mystakidis and Grigoriadis lower the 7th coming down. Zotos keeps it natural on the laouto.", SAR, "23-24")],
    segiah_forum: SEGIAH_X, houzam_list: SEGIAH_X,
    hijaz: [X(11, "passing", "The 7th is often raised, which turns Hijaz toward Hijazkar.", SAR, "41")],
    hijazkar: [X(6, "pull", "At the opening of Zotos's taximi the 4th is raised, pulled toward the 5th.", SAR, "93-94")],
    evic: EVIC_X, piraeotikos: EVIC_X,
    ousak_zotos: [X(6, "passing", "In Zotos's taximi the 5th is lowered: Nikriz on the 3rd, Katsigiar on the tonic.", SAR, "99", "♭5")],
    karsigar: [X(7, "passing", "The 5th is raised for a turn to Huseini and lowered to come back.", SAR, "103")],
    nikriz: [
      X(11, "up", "Zotos raises the 7th on the way up and lets it fall coming down.", SAR, "56"),
      X(5, "passing", "A short stop on the lowered 4th hints at Niavent.", SAR, "105"),
      X(1, "passing", NIKRIZ_STEP, SAR, "106")
    ],
    niavent_minor: NIAVENT_X, harmonic_minor: NIAVENT_X,
    neveser: NEVESER_X, niavent_neveser: NEVESER_X,
    sabah: [
      X(1, "down", "The 2nd is lowered on the way down, an Ousak ending.", SAR, "65"),
      X(11, "pull", "The 7th is raised as a pull to the tonic. Zotos also puts the top of Sabah a semitone under the octave.", SAR, "64, 114")
    ],
    miroloi: [
      X(10, "passing", "The flat 7th, foreign to the scale, ornaments the 2nd: a figure of the Parakalamos school.", PAP, "38"),
      X(3, "passing", "The flat 3rd ornaments the 2nd as a foreign note, and the lament turns for a while to the minor pentatonic.", PAP, "37, 40")
    ],
    epirus_penta_minor: PENTA_MINOR_X, minor_pentatonic: PENTA_MINOR_X,
    epirus_penta_major: [
      X(4, "chord", "Zotos's chords on the 1st and the 5th are major. Grace notes supply the 3rd the scale lacks.", SAR, "70"),
      X(11, "chord", "Zotos's chords on the 1st and the 5th are major. Grace notes supply the 3rd the scale lacks.", SAR, "70")
    ]
  };
  const EXTRA_ROLES = deepFreeze([
    { id: "down", label: "Coming down" }, { id: "up", label: "Going up" }, { id: "pull", label: "Pulled" },
    { id: "passing", label: "In passing" }, { id: "chord", label: "In the chords" }
  ]);

  // The extra notes of a scale, lowest first: [{ semis, degree, role, says, source: { url, type } | null, page }].
  // degree is the note's name by number ("♭7"), as the source's line speaks of it.
  function extras(id) {
    const scale = get(id);
    if (!scale) return [];
    const base = scale.offsets.map((s) => ((s % 12) + 12) % 12);
    const out = [];
    const seen = {};
    const table = Object.prototype.hasOwnProperty.call(EXTRA, id) ? EXTRA[id] : [];
    table.forEach((x) => {
      if (base.indexOf(x.semis) >= 0 || seen[x.semis]) return;
      seen[x.semis] = true;
      out.push({ semis: x.semis, degree: x.degree || EXTRA_DEGREE[x.semis], role: x.role, says: x.says, source: { url: SRC[x.src].url, type: SRC[x.src].type }, page: x.page });
    });
    (scale.descending || []).forEach((s) => {
      const semis = ((s % 12) + 12) % 12;
      if (base.indexOf(semis) >= 0 || seen[semis]) return;
      seen[semis] = true;
      out.push({ semis, degree: EXTRA_DEGREE[semis], role: "down", says: "Comes in on the way down.", source: null, page: "" });
    });
    return out.sort((a, b) => a.semis - b.semis);
  }
  function get(id) { return typeof id === "string" && Object.prototype.hasOwnProperty.call(BY_ID, id) ? BY_ID[id] : null; }

  // ---- pitch helpers --------------------------------------------------------
  const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
  const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
  // Semitones of the major-scale degree with each number (index = number - 1).
  const MAJOR = [0, 2, 4, 5, 7, 9, 11];
  const PERFECT = [true, false, false, true, true, false, false];
  const SIMPLIFY = { "C♭": "B", "F♭": "E", "E♯": "F", "B♯": "C" };
  const SHARP_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const FLAT_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];
  const mod12 = (n) => ((n % 12) + 12) % 12;

  function glyphs(n) {
    if (n === 0) return "";
    return (n < 0 ? "♭" : "♯").repeat(Math.abs(n));
  }

  // Accepts the twelve keys in either spelling, with ♭/♯ or b/#.
  function parseRoot(name) {
    const m = /^([A-Ga-g])((?:♭|♯|b|#)*)$/.exec(String(name || "").trim());
    if (!m) throw new TypeError("ScaleLibrary: unknown root name " + JSON.stringify(name));
    const letterIdx = LETTERS.indexOf(m[1].toUpperCase());
    let acc = 0;
    for (const ch of m[2]) acc += (ch === "♭" || ch === "b") ? -1 : 1;
    if (Math.abs(acc) > 1) throw new TypeError("ScaleLibrary: root needs at most one accidental, got " + JSON.stringify(name));
    return { letterIdx, acc, pc: mod12(LETTER_PC[letterIdx] + acc), name: LETTERS[letterIdx] + glyphs(acc) };
  }

  // Name pc on a required letter; null when that needs more than `maxAcc` accidentals.
  function onLetter(letterIdx, pc, maxAcc) {
    const li = ((letterIdx % 7) + 7) % 7;
    let d = mod12(pc - LETTER_PC[li]);
    if (d > 6) d -= 12;
    if (Math.abs(d) > maxAcc) return null;
    return LETTERS[li] + glyphs(d);
  }

  // Simplest name for a pitch class: natural if there is one, else one accidental.
  function plainName(pc, dir) {
    return dir === "flat" ? FLAT_NAMES[mod12(pc)] : SHARP_NAMES[mod12(pc)];
  }

  // Sorted unique pitch classes, mod 12.
  function normalize(offsets) {
    if (!offsets || typeof offsets[Symbol.iterator] !== "function") throw new TypeError("ScaleLibrary: offsets must be an array");
    const seen = new Set();
    for (const v of offsets) {
      const n = Number(v);
      if (!Number.isInteger(n)) throw new TypeError("ScaleLibrary: offsets must be integers");
      seen.add(mod12(n));
    }
    return Array.from(seen).sort((a, b) => a - b);
  }

  // ---- degree logic ---------------------------------------------------------
  // A degree is {num: 1..7, dev: semitones against the major-scale degree}.
  // Seven-note sets: one number per degree. Other sizes: number by interval,
  // with context choices for 6 (♯4 / ♭5) and 8 (♭6 / ♯5); 3 is always ♭3.
  function contextDegree(off, set) {
    const has = (n) => set.indexOf(n) >= 0;
    switch (off) {
      case 0: return { num: 1, dev: 0 };
      case 1: return { num: 2, dev: -1 };
      case 2: return { num: 2, dev: 0 };
      case 3: return { num: 3, dev: -1 };
      case 4: return { num: 3, dev: 0 };
      case 5: return { num: 4, dev: 0 };
      case 6: return (has(5) || (!has(7) && !has(4))) ? { num: 5, dev: -1 } : { num: 4, dev: 1 };
      case 7: return { num: 5, dev: 0 };
      case 8: return (!has(7) && !has(9)) ? { num: 5, dev: 1 } : { num: 6, dev: -1 };
      case 9: return { num: 6, dev: 0 };
      case 10: return { num: 7, dev: -1 };
      default: return { num: 7, dev: 0 };
    }
  }

  // The one-letter-per-degree reading of a seven-note set: each note on the
  // next letter, at most one accidental off the major-scale degree, the 4th
  // (5 semitones) and 5th (7 semitones) on their own numbers. A ♯2 beside a
  // natural 3 and 4 reads as ♭3 instead (Houzam and Segiah: the sources write
  // D F F♯ G). Sets that fail are named by interval, as other sizes are.
  function letterDegrees(set) {
    if (set.length !== 7) return null;
    const degs = set.map((off, i) => ({ num: i + 1, dev: off - MAJOR[i] }));
    if (degs.some((d) => Math.abs(d.dev) > 1)) return null;
    for (let i = 0; i < 7; i++) {
      if (set[i] === 5 && degs[i].num !== 4) return null;
      if (set[i] === 7 && degs[i].num !== 5) return null;
    }
    if (set[1] === 3 && set[2] === 4 && set[3] === 5) return null;
    return degs;
  }
  function oneLetter(offsets) { return !!letterDegrees(normalize(offsets)); }

  function degreesOf(set) {
    return letterDegrees(set) || set.map((off) => contextDegree(off, set));
  }

  function degreeText(d) { return glyphs(d.dev) + d.num; }

  function intervalText(d) {
    if (d.num === 1 && d.dev === 0) return "R";
    let q;
    if (PERFECT[d.num - 1]) {
      q = d.dev === 0 ? "P" : d.dev > 0 ? "A".repeat(d.dev) : "d".repeat(-d.dev);
    } else {
      q = d.dev === 0 ? "M" : d.dev === -1 ? "m" : d.dev > 0 ? "A".repeat(d.dev) : "d".repeat(-d.dev - 1);
    }
    return q + d.num;
  }

  function degreeLabels(offsets) { return degreesOf(normalize(offsets)).map(degreeText); }
  function intervalLabels(offsets) { return degreesOf(normalize(offsets)).map(intervalText); }

  // ---- spelling -------------------------------------------------------------
  function spell(rootName, offsets, opts) {
    const prefer = (opts && opts.prefer) || "auto";
    const root = parseRoot(rootName);
    const set = normalize(offsets);
    const letters = letterDegrees(set);
    const seven = !!letters;
    const degs = letters || degreesOf(set);
    return set.map((off, i) => {
      const pc = mod12(root.pc + off);
      if (off === 0) return root.name;
      const letter = root.letterIdx + degs[i].num - 1;
      // Letter-per-degree sets keep their letters (one accidental at most off
      // the degree, so a double accidental only on a flat or sharp root).
      // Other sets take the interval's letter but never a double accidental;
      // C♭/F♭/E♯/B♯ simplify only on an unaltered degree, so ♭3 on A♭ stays C♭.
      const nm = onLetter(letter, pc, seven ? 2 : 1);
      if (nm) return seven || degs[i].dev !== 0 ? nm : (SIMPLIFY[nm] || nm);
      let dir = prefer;
      if (dir !== "sharp" && dir !== "flat") {
        const raw = onLetter(letter, pc, 6) || "";
        dir = raw.indexOf("♯") >= 0 ? "sharp" : "flat";
      }
      return plainName(pc, dir);
    });
  }

  // ---- chord qualities ------------------------------------------------------
  // `upper`: numeral case; `rn`: suffix after the Roman numeral.
  const TRIADS = [
    { id: "maj", iv: [0, 4, 7], words: "major", sym: "", rn: "", upper: true },
    { id: "min", iv: [0, 3, 7], words: "minor", sym: "m", rn: "", upper: false },
    { id: "dim", iv: [0, 3, 6], words: "diminished", sym: "°", rn: "°", upper: false },
    { id: "aug", iv: [0, 4, 8], words: "augmented", sym: "+", rn: "+", upper: true }
  ];
  const SEVENTHS = [
    { id: "maj7", iv: [0, 4, 7, 11], words: "major seventh", sym: "maj7", rn: "maj7", upper: true },
    { id: "dom7", iv: [0, 4, 7, 10], words: "dominant seventh", sym: "7", rn: "7", upper: true },
    { id: "m7", iv: [0, 3, 7, 10], words: "minor seventh", sym: "m7", rn: "7", upper: false },
    { id: "m7b5", iv: [0, 3, 6, 10], words: "half-diminished seventh", sym: "m7♭5", rn: "ø7", upper: false },
    { id: "dim7", iv: [0, 3, 6, 9], words: "diminished seventh", sym: "°7", rn: "°7", upper: false },
    { id: "mMaj7", iv: [0, 3, 7, 11], words: "minor major seventh", sym: "m(maj7)", rn: "(maj7)", upper: false },
    { id: "maj7sharp5", iv: [0, 4, 8, 11], words: "augmented major seventh", sym: "maj7♯5", rn: "maj7♯5", upper: true },
    { id: "dom7sharp5", iv: [0, 4, 8, 10], words: "augmented seventh", sym: "7♯5", rn: "7♯5", upper: true },
    { id: "dom7flat5", iv: [0, 4, 6, 10], words: "dominant seventh flat five", sym: "7♭5", rn: "7♭5", upper: true }
  ];
  // Common chords outside the stacked-thirds qualities, used only to give a
  // stacked chord with no standard name a reading the player knows.
  const EXTRAS = [
    { iv: [0, 5, 7], sym: "sus4" }, { iv: [0, 2, 7], sym: "sus2" },
    { iv: [0, 4, 7, 9], sym: "6" }, { iv: [0, 3, 7, 9], sym: "m6" },
    { iv: [0, 5, 7, 10], sym: "7sus4" }, { iv: [0, 4, 6, 11], sym: "maj7♭5" }
  ];
  const ROLES = ["root", "third", "fifth", "seventh"];
  const CHORD_NUM = [1, 3, 5, 7];

  function findQuality(iv) {
    const list = iv.length === 3 ? TRIADS : SEVENTHS;
    const key = iv.join(",");
    return list.find((q) => q.iv.join(",") === key) || null;
  }

  // Formula against the chord root when tones are stacked thirds.
  function formulaOf(iv) {
    return iv.map((s, k) => {
      if (k === 0) return "1";
      let dev = s - MAJOR[CHORD_NUM[k] - 1];
      if (dev > 6) dev -= 12;
      if (dev < -6) dev += 12;
      return glyphs(dev) + CHORD_NUM[k];
    }).join(" ");
  }

  // "E♭sus4", or "Same notes as G7 over F" when another tone of the chord
  // is the root of a standard chord with these notes. Empty when neither fits.
  function aliasOf(iv, notes) {
    const key = (list) => list.join(",");
    const extra = EXTRAS.find((q) => key(q.iv) === key(iv));
    if (extra) return notes[0] + extra.sym;
    const pcs = iv.slice();
    for (let r = 1; r < pcs.length; r++) {
      const rot = pcs.map((p) => mod12(p - pcs[r])).sort((a, b) => a - b);
      const q = findQuality(rot) || EXTRAS.find((x) => key(x.iv) === key(rot));
      if (q) return "Same notes as " + notes[r] + q.sym + " over " + notes[0];
    }
    return "";
  }

  function romanOf(deg, upper, suffix) {
    const base = ROMAN[deg.num - 1];
    return glyphs(deg.dev) + (upper ? base : base.toLowerCase()) + suffix;
  }

  // Suffix for a stacked chord with no standard name: the tones that differ
  // from a plain major (upper case) or minor (lower case) triad, e.g. V(♭5).
  function oddSuffix(formula, upper) {
    const plain = upper ? ["1", "3", "5"] : ["1", "♭3", "5"];
    const odd = formula.split(" ").filter((t, k) => k === 3 || t !== plain[k]);
    return odd.length ? "(" + odd.join(" ") + ")" : "";
  }

  // Chord tones spelled from the chord root (letters a third apart) when that
  // needs at most one accidental; otherwise the scale's own name for the note.
  // No C♭/F♭ simplification here: chord tones must sit a third apart.
  function spellFromRoot(rootName, pcs, scaleNameOf) {
    const m = /^([A-G])/.exec(rootName);
    const li = LETTERS.indexOf(m[1]);
    return pcs.map((pc, k) => {
      if (k === 0) return rootName;
      const nm = onLetter(li + 2 * k, pc, 1);
      return nm || scaleNameOf(pc);
    });
  }

  function makeChord(scaleCtx, idx, toneIdx, quality, iv) {
    const { names, set, rootPc, degs, stacked } = scaleCtx;
    const rootName = names[idx];
    const pcs = toneIdx.map((t) => mod12(rootPc + set[t]));
    // Stacked chords already sit on scale letters a third apart; subset chords
    // are spelled from their own root so "F♯ major" reads F♯ A♯ C♯, not F♯ B♭ D♭.
    const notes = stacked ? toneIdx.map((t) => names[t])
      : spellFromRoot(rootName, pcs, (pc) => names[set.indexOf(mod12(pc - rootPc))]);
    const standard = !!quality;
    const upper = standard ? quality.upper : iv[1] >= 4;
    const formula = formulaOf(iv);
    return {
      degreeIndex: idx,
      roman: romanOf(degs[idx], upper, standard ? quality.rn : oddSuffix(formula, upper)),
      rootName,
      quality: standard ? quality.id : null,
      name: standard ? rootName + " " + quality.words : "",
      symbol: standard ? rootName + quality.sym : "",
      formula,
      notes,
      pcs,
      alias: standard ? "" : aliasOf(iv, notes),
      roles: ROLES.slice(0, iv.length),
      standard
    };
  }

  function chords(rootName, offsets, opts) {
    const sevenths = !!(opts && opts.sevenths);
    const set = normalize(offsets);
    const root = parseRoot(rootName);
    const stacked = !!letterDegrees(set);
    if (set.length < 3 || set[0] !== 0) {
      return { mode: stacked ? "stacked" : "subset", triads: [], sevenths: [] };
    }
    const ctx = {
      set,
      rootPc: root.pc,
      names: spell(rootName, set, opts),
      degs: degreesOf(set),
      stacked
    };

    if (stacked) {
      const build = (size) => set.map((off, i) => {
        const toneIdx = [];
        for (let k = 0; k < size; k++) toneIdx.push((i + 2 * k) % 7);
        const iv = toneIdx.map((t) => mod12(set[t] - off));
        return makeChord(ctx, i, toneIdx, findQuality(iv), iv);
      });
      return { mode: "stacked", triads: build(3), sevenths: sevenths ? build(4) : [] };
    }

    const subset = (list) => {
      const out = [];
      const seen = new Set();
      set.forEach((off, i) => {
        list.forEach((q) => {
          const toneIdx = q.iv.map((s) => set.indexOf(mod12(off + s)));
          if (toneIdx.some((t) => t < 0)) return;
          const key = i + ":" + q.id;
          if (seen.has(key)) return;
          seen.add(key);
          out.push(makeChord(ctx, i, toneIdx, q, q.iv));
        });
      });
      return out;
    };
    return { mode: "subset", triads: subset(TRIADS), sevenths: sevenths ? subset(SEVENTHS) : [] };
  }

  // ---- matching and validation --------------------------------------------
  function match(pcsSet, rootPc) {
    const r = mod12(Number(rootPc) || 0);
    const rel = normalize(Array.from(pcsSet || []).map((pc) => Number(pc) - r));
    const key = rel.join(",");
    return SCALES.filter((s) => s.offsets.join(",") === key);
  }

  function validate(entry) {
    const errors = [];
    const e = entry || {};
    const name = typeof e.name === "string" ? e.name.trim() : "";
    if (name.length < 1) errors.push("Give the scale a name.");
    else if (name.length > 40) errors.push("Keep the name to 40 characters or fewer.");
    const off = e.offsets;
    if (!Array.isArray(off) || !off.every((v) => Number.isInteger(v) && v >= 0 && v <= 11)) {
      errors.push("Notes must be whole semitone steps from 0 to 11.");
    } else {
      if (off.length < 3) errors.push("Pick at least 3 notes.");
      if (off.indexOf(0) < 0) errors.push("The root must be one of the notes.");
      for (let i = 1; i < off.length; i++) {
        if (off[i] <= off[i - 1]) { errors.push("Notes must be in rising order with no repeats."); break; }
      }
    }
    return { ok: errors.length === 0, errors };
  }

  window.ScaleLibrary = {
    SCALES, FAMILIES: deepFreeze(families()),
    families, byFamily, get, match, extras, EXTRA_ROLES,
    spell, degreeLabels, intervalLabels, chords, validate, oneLetter,
    parseRoot, normalize
  };
})();
