/* Teaching notes.
 *
 * What the laouto teachers say, one or two plain sentences each, next to the
 * thing it is about: a dromos, or a topic (chords, right hand, left hand,
 * taximi, tuning, style, practice). Read from three theses of the TEI of
 * Epirus; `page` is the PDF page. `who` is the teacher whose view it is, as
 * the thesis reports it. Nothing here is ours.
 *
 * `dromos` uses the names Zotos uses (see ScaleFamilies.ZOTOS), so a note
 * reaches every library scale that carries those notes.
 */
(function (global) {
  "use strict";

  const SAR = "sarakatsianos2011", SKO = "skotis2008", MAC = "machairiotis2015";
  const WHO = Object.freeze({
    zotos: "Christos Zotos", mystakidis: "Dimitris Mystakidis", grigoriadis: "Dimitris Grigoriadis",
    hatzopoulos: "Hatzopoulos", thesis: "The thesis author"
  });
  const TOPICS = Object.freeze([
    Object.freeze({ id: "chords", label: "Chords and accompaniment" }),
    Object.freeze({ id: "right", label: "Right hand and pena" }),
    Object.freeze({ id: "left", label: "Left hand and positions" }),
    Object.freeze({ id: "taximi", label: "Taximi" }),
    Object.freeze({ id: "tuning", label: "Tuning, frets and strings" }),
    Object.freeze({ id: "style", label: "Repertoire and style" }),
    Object.freeze({ id: "practice", label: "Learning and practice" })
  ]);

  let n = 0;
  const note = (about, who, says, src, page) => Object.freeze({
    id: "t" + (++n), dromos: about.dromos ? Object.freeze(about.dromos) : null, topic: about.topic || null,
    who, says, src, page
  });
  const D = (...names) => ({ dromos: names });
  const T = (topic) => ({ topic });

  const NOTES = Object.freeze([
    // ---- By dromos ---------------------------------------------------------
    note(D("tsargiah", "rast"), "zotos", "On a fretted laouto Tsargiah and Rast have the same notes, and the passage between them cannot be heard.", SAR, "77, 84"),
    note(D("rast"), "zotos", "Play the 3rd and the 7th of Rast natural on the laouto, though Byzantine theory sets them lower.", SAR, "23"),
    note(D("rast"), "zotos", "The chord on the 5th of Rast stays plain, with no 7th: Rast is soft and its notes pull.", SAR, "25"),
    note(D("rast"), "zotos", "When the melody stops on the 2nd of Rast, you are in Ousak.", SAR, "25"),
    note(D("tsargiah"), "zotos", "Many confuse Tsargiah with Rast. He says the song Μήλο μου κόκκινο is really Rast.", SAR, "23"),
    note(D("segiah"), "zotos", "The melody may end on the 3rd, but the accompanying instruments stay on the tonic.", SAR, "28"),
    note(D("segiah", "houzam", "moustaar"), "thesis", "The raised 2nd is the mark of this family.", SAR, "77"),
    note(D("houzam"), "zotos", "Houzam melodies end on the 3rd while the laouto stays on the tonic. He is not sure any tune is in Houzam; its traits show in taximia.", SAR, "31-32"),
    note(D("moustaar"), "zotos", "When the melody rests on the 2nd or the 4th he plays a four-note diminished chord.", SAR, "34"),
    note(D("hijaz"), "zotos", "The chord on the 2nd of Hijaz is diminished. He calls a major chord there wrong.", SAR, "37"),
    note(D("hijaz"), "zotos", "The upper four notes of Hijaz he calls Ousak, and plays them with slides, hammer-ons and pull-offs.", SAR, "37"),
    note(D("hijaz", "hijazkar"), "zotos", "The 7th of Hijaz is often raised, turning it into Hijazkar and back. Tunes in pure Hijazkar are few.", SAR, "41"),
    note(D("hijaz"), "zotos", "Open a Hijaz taximi on the 5th. Opening on the tonic is not sweet.", SAR, "91"),
    note(D("hijazkar"), "zotos", "He does not accept a major chord on the 5th of Hijazkar in place of the chord on the 7th, as Mystakidis and Pagiatis have it.", SAR, "40"),
    note(D("evic"), "zotos", "He calls the name Piraiotikos wrong: a name set by laiko musicians.", SAR, "42"),
    note(D("evic"), "zotos", "Evic takes Hijazkar's chords. The one song he names is Μεμέτης; mostly Evic appears inside Hijaz and Hijazkar taximia.", SAR, "43-44"),
    note(D("ousak"), "zotos", "Going down, the 2nd and the 6th drop. In theory that is Kiourdi, but he keeps the name Ousak because his touch imitates the true Ousak steps.", SAR, "45-46"),
    note(D("ousak"), "zotos", "The chord on the 7th of Ousak is minor, because the dromos leans downward. It is major only when the melody rests there.", SAR, "47-48"),
    note(D("kiourdi"), "zotos", "Tunes that show Kiourdi traits are Ousak for him. No tunes belong to Kiourdi.", SAR, "50"),
    note(D("kiourdi"), "zotos", "Mystakidis's Ousak is the scale Zotos calls Kiourdi.", SKO, "40"),
    note(D("katsigiar"), "zotos", "The tonic chord of Katsigiar is minor. Katsigiar closes on the tonic the way Ousak does.", SAR, "53-54"),
    note(D("nikriz"), "zotos", "The chord on the 5th of Nikriz is major and is the cadence chord, because the dromos leans upward.", SAR, "58"),
    note(D("nikriz"), "zotos", "The chord on the 3rd of Nikriz is diminished. He prefers the four-note diminished chord.", SAR, "57"),
    note(D("nikriz", "niavent", "neveser"), "zotos", "In the taximia of this family he steps chromatically from the tonic to the 2nd into a 7th chord on the 5th, though he says the dromos wants no 7th there.", SAR, "106, 108, 110"),
    note(D("niavent"), "thesis", "Mystakidis, Pagiatis and Andrikos call this scale harmonic minor. Grigoriadis calls it Bouselik.", SAR, "59"),
    note(D("neveser"), "mystakidis", "Mystakidis does not teach Neveser. He never heard it from working players, only from schooled musicians.", SKO, "44"),
    note(D("sabah"), "zotos", "In Sabah the top of the scale is a semitone short of the octave.", SAR, "64, 113"),
    note(D("sabah"), "zotos", "Sabah comes home to the tonic with an Ousak move.", SAR, "65"),
    // ---- Chords and accompaniment -----------------------------------------
    note(T("chords"), "zotos", "The laouto holds the ground for the others, and also adds bridges, imitations and bass lines.", SAR, "118"),
    note(T("chords"), "zotos", "In folk song, few chords: the main chords of the dromos. The others bend the style.", SAR, "116-122"),
    note(T("chords"), "zotos", "No chords without a 3rd in folk music. He accepts them only in some rebetika and does not teach them.", SKO, "33"),
    note(T("chords"), "mystakidis", "Teaches chords without a 3rd for playing with instruments that are not tempered.", SKO, "33"),
    note(T("chords"), "grigoriadis", "Recommends chords without a 3rd where the intervals are soft.", MAC, "38"),
    note(T("chords"), "zotos", "Fill only where the singer or the soloist breathes. You cannot play over someone who is singing.", SAR, "116-122"),
    note(T("chords"), "zotos", "Bridges are not optional: you play the bridge to set the singer in tune.", SAR, "120"),
    note(T("chords"), "thesis", "In the tunes written out, the notes of his bridges and fills stay inside the chord.", SAR, "127, 165"),
    note(T("chords"), "zotos", "If the soloist does not know the parts in the same order as you, keep your ears like a hare's and wait to see what he does.", SAR, "121"),
    note(T("chords"), "zotos", "Alone, keep the chords simple or the tempo is lost. With a second laouto or a guitar you can fill.", SAR, "121"),
    note(T("chords"), "zotos", "Prefer four-note diminished chords. They are richer.", SAR, "57"),
    note(T("chords"), "zotos", "In Trygona he marks the move to a new dromos by playing that dromos's chord first.", SAR, "123, 131"),
    note(T("chords"), "zotos", "He frets chords as most laouto players do: one finger to a note, three or four notes, never a barre.", SKO, "33"),
    // ---- Right hand ---------------------------------------------------------
    note(T("right"), "zotos", "He plays the long laouto pena and wants his students to: every instrument has its own pena.", SKO, "32, 47"),
    note(T("right"), "mystakidis", "Plays with a guitar pick and tells students to.", SKO, "32"),
    note(T("right"), "mystakidis", "He rejects the long pena, except in some Cretan accompaniment.", MAC, "31"),
    note(T("right"), "hatzopoulos", "Move the pena hand from the wrist only. Do not look at your hands.", MAC, "28-29"),
    note(T("right"), "grigoriadis", "Hold the pena softly with a free wrist, or the tone hardens and the hand tires. Tremolo is for slow songs without a dance beat.", MAC, "29-30"),
    note(T("right"), "mystakidis", "Pick at the middle of the body, nearly square to the strings. After a stroke the pena comes to rest on the next string.", MAC, "31, 34"),
    note(T("right"), "zotos", "The laouto cannot play the small steps between the frets. He imitates them with slides, hammer-ons and pull-offs, to play like a violin, a klarino or a voice.", SAR, "74-80"),
    // ---- Left hand ----------------------------------------------------------
    note(T("left"), "zotos", "His closed technique runs the melody across the courses in one place. The fingering is the same in every key and the hand travels less.", SKO, "24, 32"),
    note(T("left"), "zotos", "The price of the closed technique: some notes jump an octave.", SKO, "33"),
    note(T("left"), "mystakidis", "Plays and teaches the open technique, along the neck. It keeps the octave but takes more practice.", SKO, "24, 33"),
    note(T("left"), "zotos", "Know the whole neck with your eyes closed before you try a taximi.", SAR, "74"),
    // ---- Taximi -------------------------------------------------------------
    note(T("taximi"), "zotos", "A taximi shows what the player can do and prepares the listener for the tune that follows.", SAR, "74"),
    note(T("taximi"), "zotos", "Plan it before you start: the note you open on, the notes you will stop on, and the dromoi you will move to.", SAR, "74, 76"),
    note(T("taximi"), "zotos", "He opens on the 5th in Segiah, Houzam and the Hijaz and Nikriz families, and on the tonic in Rast, Moustaar, the Ousak family and Sabah.", SAR, "82-113"),
    note(T("taximi"), "zotos", "A taximi in one dromos has to pass through the others of its family. Sabah is the exception.", SAR, "76"),
    note(T("taximi"), "thesis", "His own taximia keep that rule in Hijaz, Ousak, Nikriz and Neveser, and not in Segiah, Houzam, Moustaar, Hijazkar, Evic, Kiourdi, Katsigiar or Niavent. In Rast the passage to Tsargiah cannot be heard.", SAR, "84, 87-89, 91, 93, 95, 97, 99, 101-102, 104, 107, 109, 112"),
    note(T("taximi"), "thesis", "In his Evic and Nikriz taximia, diminished chords lead back into Evic and into Neveser.", SAR, "96, 105"),
    // ---- Tuning, frets, strings --------------------------------------------
    note(T("tuning"), "zotos", "He never adds frets, and moves one only when the instrument has warped.", SKO, "34"),
    note(T("tuning"), "mystakidis", "Moves frets and adds them, to come nearer the makam intervals.", SKO, "34, 49"),
    note(T("tuning"), "zotos", "His strings: A pair 0.14 mm; D 0.11 with a wound 0.24; G 0.16 with a wound 0.40; C 0.13 with a wound 0.28.", SKO, "35, 50"),
    // ---- Style --------------------------------------------------------------
    note(T("style"), "zotos", "Melody comes first. He gives less weight to rhythm and chords in lessons.", SKO, "29, 36"),
    note(T("style"), "zotos", "The laouto should be able to stand as a solo instrument anywhere.", SKO, "51, 61"),
    note(T("style"), "zotos", "He looks for old recordings and teaches the less usual introductions from them.", SKO, "29-30, 53-54"),
    note(T("style"), "zotos", "Theory came out of practice. Read if you like, but listen to tapes and records of good players.", SKO, "57"),
    note(T("style"), "zotos", "The tonic can change at any time. The singer's range and the lead instrument set it.", SAR, "20"),
    // ---- Practice -----------------------------------------------------------
    note(T("practice"), "zotos", "The dromoi come in the very first lessons. A dromos is not just a scale: it has its own traits and rules.", SAR, "16"),
    note(T("practice"), "zotos", "He teaches the major dromoi from C, the minor ones from A and the pentatonics from G, for where they fall on the neck.", SAR, "20"),
    note(T("practice"), "zotos", "Before a tune, run its dromos up and down in groups of three or four notes, in every position.", SKO, "28-30"),
    note(T("practice"), "zotos", "He teaches a tune in slow sections with many repeats, then plays it three or four times with more ornament each time.", SKO, "28-30"),
    note(T("practice"), "zotos", "Record the lesson, sound or video. By the next one, play the tune better than it was taught.", SKO, "28-30, 49-50")
  ]);

  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  // Notes about a library scale: through the name Zotos gives its notes.
  function forScale(id) {
    const families = global.ScaleFamilies;
    const name = families ? families.zotosName(id) : null;
    if (!name) return [];
    return NOTES.filter((x) => x.dromos && x.dromos.indexOf(name) >= 0);
  }
  function forTopic(topic) {
    return typeof topic === "string" ? NOTES.filter((x) => x.topic === topic) : [];
  }
  // Plain search over the text and the teacher's name. Greek accents are ignored.
  function search(text) {
    const q = fold(text).trim();
    if (q.length < 2) return [];
    const words = q.split(/\s+/);
    return NOTES.filter((x) => {
      const hay = fold(x.says + " " + (own(WHO, x.who) ? WHO[x.who] : "") + " " + (x.dromos ? x.dromos.join(" ") : "") + " " + (x.topic || ""));
      return words.every((w) => hay.indexOf(w) >= 0);
    });
  }

  global.TeachingNotes = Object.freeze({ NOTES, TOPICS, WHO, forScale, forTopic, search });
})(typeof window !== "undefined" ? window : globalThis);
