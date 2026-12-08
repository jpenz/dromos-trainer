/* picking-lab.js — source-bounded plectrum curriculum, event plans and repeatable runs.
 * Pure data/logic: the app supplies the current instrument path and pulse.
 *
 * The named sources support technique categories and observed performance
 * practice. Every note/stroke sequence below is an original Dromos drill,
 * never a transcription or a claim that one pattern is compulsory.
 */
(function () {
  "use strict";

  const CATEGORIES = [
    { id: "time", label: "Time & attack", detail: "even strokes, accents, tremolo" },
    { id: "cross", label: "String changes", detail: "inside, outside, mixed" },
    { id: "route", label: "Route & timbre", detail: "horizontal versus tiered" },
    { id: "phrase", label: "Phrase mechanics", detail: "ornaments and chord targets" },
    { id: "arpeggio", label: "Arpeggio circuits", detail: "triads through the progression" },
    { id: "keychange", label: "Key moves", detail: "chunks and pivots through the band keys" }
  ];

  // The band key cycle, ordered so that EVERY hop's pivot note IS the
  // destination tonic reachable inside the home key: G→D (its 5th), D→Dm
  // (parallel, shared tonic), Dm→Am (its 5th), Am→E (its 5th), E→Em
  // (parallel), Em→G (its ♭3). G as home is the band's singing preference,
  // labelled exactly that in the UI; D as the reference tonic and instant
  // key-changing are the documented parts (Pagiatis dromoi tables from D;
  // Chiotis-circle testimony of instant transposition, Papasolomontos 2017).
  const BAND_KEY_CYCLE = [
    { tonic: "G", quality: "major" },
    { tonic: "D", quality: "major" },
    { tonic: "D", quality: "minor" },
    { tonic: "A", quality: "minor" },
    { tonic: "E", quality: "major" },
    { tonic: "E", quality: "minor" }
  ];
  const NOTE_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function bandPivotPc(fromIndex) {
    // the pivot for hop i -> i+1 is by construction the destination tonic
    const to = BAND_KEY_CYCLE[(fromIndex + 1) % BAND_KEY_CYCLE.length];
    return NOTE_PC[to.tonic.charAt(0)];
  }

  const TRIGAS = "https://www.trigas.gr/en/book_categories/novel-teaching-methods-for-the-three-string-bouzouki/";
  const PENNANEN = "https://taju.uniarts.fi/bitstreams/782c4f90-3fb7-4058-bf6b-9631b2c55bb7/download";
  const PAFRANIDIS = "https://fagottobooks.gr/blog/wp-content/uploads/2020/04/trixordo-sample.pdf";
  const AVLONITIS = "https://fagottobooks.gr/en/1037-4_979-0-801151-59-9.html";
  const KARANTINIS = "https://karantinis.com/video-lessons/";

  const ARTICULATIONS = {
    "picked-line": {
      label: "Every note picked", mnemonic: "TA · KA",
      detail: "One clear pick attack per displayed note: down is ta, up is ka. Do not blur the line into tremolo."
    },
    "tremolo-sustain": {
      label: "Tremolo sustain", mnemonic: "TA-KA repeated",
      detail: "Many even alternate attacks sustain one selected pitch. This is a separate expressive choice, not the default line articulation."
    },
    "picked-legato": {
      label: "Picked + left hand", mnemonic: "attack · connect",
      detail: "Pick only the marked D/U events; hammer, pull, and slide events keep their own measured placement without another pick."
    },
    "picked-or-glide": {
      label: "Compare stroke grammar", mnemonic: "TA-KA ↔ glide",
      detail: "Keep the pitches fixed while comparing strict one-note attacks with a deliberate same-direction course glide."
    }
  };

  const EXERCISES = [
    {
      id: "down-up-clock", category: "time", order: 2, title: "Ta–ka one-note clock",
      short: "Make ↓ ta and ↑ ka feel and sound equal before the left hand moves.", layout: "horizontal", sequence: "single", count: 8,
      articulation: "picked-line", sourceIds: ["trigas-method", "pafranidis-sample"],
      theory: "Down and up are rhythmic locations as well as hand directions. Say ta on every downstroke and ka on every upstroke while one pitch stays fixed.",
      evidence: "Trigas places picking and right-hand handling inside a progressive bouzouki curriculum; Pafranidis explicitly joins plectrum down/up direction to counted downbeat/upbeat work.",
      sourceLabel: "Trigas method overview + Pafranidis sample contents", sourceHref: TRIGAS,
      steps: ["Mute one course and say ta–ka while following every displayed ↓/↑ with the smallest comfortable motion.", "Unmute one shown note and keep all eight attacks the same length, depth, and volume.", "Accent only note 1; the other seven attacks stay even and the wrist stays loose."],
      listen: "One continuous pulse: upstrokes should not sound thinner, later, or louder than downstrokes.",
      pass: "Three passes stay even and relaxed, with no scrape or extra wrist or forearm motion.",
      boundary: "The source supports the plectrum/down-up foundation; ta–ka wording and this eight-attack clock are an original Dromos mnemonic and drill, not a Trigas or Pafranidis transcription."
    },
    {
      id: "picked-dromos-line", category: "time", order: 15, title: "Picked dromos line",
      short: "Carry ta–ka through the scale: one separate attack for every note.", layout: "horizontal", sequence: "alternate", count: 8,
      articulation: "picked-line", sourceIds: ["trigas-method", "pafranidis-sample", "pagiatis-dromoi"],
      theory: "The right hand keeps one D–U clock while the ear follows degrees 1 through the selected dromos. Articulation and pitch map are separate layers that must stay synchronized.",
      evidence: "Trigas and Pafranidis integrate picking with scales and fretboard knowledge; Pagiatis connects dromos fingerings with their musical use.",
      sourceLabel: "Trigas + Pafranidis + Pagiatis public material", sourceHref: PAFRANIDIS,
      steps: ["Pre-sing the displayed degrees, then play each note once with its own ↓ or ↑ attack.", "Loop only the first four notes until ta–ka stays even as the fretting hand changes.", "Play the full line and finish cleanly; do not turn a longer note into unmarked tremolo."],
      listen: "Eight distinct syllables inside one phrase: pitch changes without the pick pulse becoming uneven.",
      pass: "Every displayed note has one audible attack, the degree order is clear, and no note is accidentally repeated or smeared.",
      boundary: "The methods support integrating plectrum and scale study. The displayed degree line is generated from the selected Dromos map and is not copied notation or repertoire."
    },
    {
      id: "grouped-accents", category: "time", order: 8, title: "Greek grouped accents",
      short: "Keep alternate strokes while the selected Greek pulse changes the accents.", layout: "horizontal", sequence: "pulse", count: 9,
      articulation: "picked-line", sourceIds: ["trigas-method", "pafranidis-sample"],
      theory: "Meter and dromos are different layers: the Greek pulse decides where weight falls; the selected dromos decides which pitches are available.",
      evidence: "Bouzouki methods join picking work to rhythm study. Dromos uses the app's separately documented Greek pulse maps so meter and dromos remain independent choices.",
      sourceLabel: "Trigas method overview", sourceHref: TRIGAS,
      steps: ["Clap the selected grouping and say the group starts aloud.", "Play one note per pulse unit; keep strict down/up motion through every group boundary.", "Move the same accent map onto the displayed scale path without adding fills."],
      listen: "The first note of each group is clear, but the unaccented notes do not rush toward it.",
      pass: "A listener can identify the grouping from one repeated note before you use the scale path.",
      boundary: "The meter grouping comes from Dromos's documented pulse map; the exact pick-accent drill is an original trainer exercise, not a style transcription."
    },
    {
      id: "tremolo-ladder", category: "time", order: 66, title: "Tremolo burst ladder",
      short: "Join short, countable bursts into a sustained bouzouki tone.", layout: "horizontal", sequence: "tremolo", count: 20,
      articulation: "tremolo-sustain", sourceIds: ["trigas-method", "pafranidis-sample"],
      theory: "Hold one scale degree long enough to hear its function. Compare the tonic (settled), 3rd (major/minor colour), and characteristic dromos note.",
      evidence: "Trigas includes picking studies, and Pafranidis explicitly separates tremolo and tremolo exercises after foundational plectrum work.",
      sourceLabel: "Pafranidis sample contents", sourceHref: PAFRANIDIS,
      steps: ["Use one target note and play 2, then 4, then 6, then 8 alternate strokes.", "Release the hand between bursts; restart with the same pick depth and volume.", "Finish by holding the target and hearing it as a melodic arrival, not a speed test."],
      listen: "Each burst has one center of pitch and volume; no individual pick click should jump out.",
      pass: "All four burst lengths start cleanly, remain loose, and end on command without speeding up.",
      boundary: "The source supports tremolo as a study category. The 2–4–6–8 ladder is Dromos-authored and is not copied from the published method."
    },
    {
      id: "outside-pairs", category: "cross", order: 27, title: "Two-per-course crossing loop",
      short: "Expose the same crossing repeatedly instead of hiding it inside a long scale.", layout: "2nps", sequence: "alternate", count: 18,
      articulation: "picked-line", sourceIds: ["pennanen"],
      theory: "The note numbers remain the same when their fretboard address changes. Name the degree before each course change so geometry never replaces hearing.",
      evidence: "Pennanen distinguishes tiered, across-course motion from horizontal playing and explains that it reduces position changes. Dromos isolates its right-hand crossing cost.",
      sourceLabel: "Pennanen, The Poetics of the Little Finger", sourceHref: PENNANEN,
      steps: ["Play only the first two courses of the displayed path until every crossing is predictable.", "Name each crossing shown by the trainer before it happens.", "Add the remaining courses only when the two-course loop stays even."],
      listen: "The note immediately after a course change must arrive in time and at the same volume as the notes before it.",
      pass: "Three complete paths have no hesitation, double attack, or volume dip at a course change.",
      boundary: "Pennanen supports the horizontal/tiered distinction; this two-notes-per-course isolation drill is a Dromos teaching design, not his prescribed exercise."
    },
    {
      id: "mixed-crossings", category: "cross", order: 29, title: "Three-per-course mixed crossings",
      short: "Alternate inside and outside crossings without changing the pulse.", layout: "3nps", sequence: "alternate", count: 18,
      articulation: "picked-line", sourceIds: ["pennanen"],
      theory: "Hear one octave as connected scale degrees, then notice where the physical three-per-course pattern cuts across the musical phrase.",
      evidence: "Pennanen documents the practical difference between linear and tiered motor structures. This exercise makes the changing pick geometry visible on a tiered route.",
      sourceLabel: "Pennanen, The Poetics of the Little Finger", sourceHref: PENNANEN,
      steps: ["Start with the displayed stroke and say inside or outside at every course change.", "Loop one difficult boundary twice before playing the full path.", "Reverse the route without resetting the pick direction at the top."],
      listen: "Inside and outside crossings should be rhythmically indistinguishable even if one initially feels less comfortable.",
      pass: "You can begin on either stroke and keep every displayed crossing clean at the same tempo.",
      boundary: "The motor-structure comparison is source-supported. The three-per-course path and crossing labels are original Dromos practice logic."
    },
    {
      id: "degree-window", category: "cross", order: 22, title: "Four-note degree windows",
      short: "Sequence the dromos in overlapping groups without dropping the ta–ka clock.", layout: "horizontal", sequence: "degreeWindow", count: 16,
      articulation: "picked-line", sourceIds: ["avlonitis-101", "trigas-method"],
      theory: "Hear four-note windows as 1–2–3–4, 2–3–4–5, 3–4–5–6, and 4–5–6–7. The left hand and key change; the alternating right-hand engine does not.",
      evidence: "Avlonitis describes graded plectrum and finger-strength work; Trigas includes progressive fingering, independence, and scale study. Neither source makes this exact degree sequence available as Dromos content.",
      sourceLabel: "Avlonitis 101 catalogue + Trigas method scope", sourceHref: AVLONITIS,
      steps: ["Say each four-degree window before playing it and accent only the first note of the window.", "Keep strict ta–ka through the boundary between windows; do not reset to a downstroke.", "Use Evolve only after one position is clean, then move the same degree logic through keys or practical positions."],
      listen: "Four connected musical cells, not a sixteen-note blur; every new window has a clear first degree without a timing bump.",
      pass: "All four windows stay even, the window starts are audible, and the picking direction continues correctly across every boundary.",
      boundary: "The sources support graded dexterity domains. This 1–2–3–4 sliding-window exercise is original, generated by Dromos, and does not copy any Avlonitis or Trigas exercise."
    },
    {
      id: "tactile-ab", category: "route", order: 71, title: "Horizontal ↔ tiered A/B",
      short: "Play the same dromos two ways and choose the route for sound, not convenience alone.", layout: "horizontal", sequence: "alternate", count: 8, compare: true,
      articulation: "picked-line", sourceIds: ["pennanen"],
      theory: "A dromos is a melodic organization, not one fingering. Preserve the same degree contour while comparing continuous one-course colour with a compact tiered route.",
      evidence: "Pennanen defines horizontal playing as a linear array with position shifts and tiered playing as an across-course array with fewer shifts; he also warns that course changes can alter bouzouki timbre.",
      sourceLabel: "Pennanen, The Poetics of the Little Finger", sourceHref: PENNANEN,
      steps: ["Choose Horizontal and play the one-course line while listening to its consistent timbre.", "Choose Tiered and play the same dromos degrees with fewer hand shifts.", "Use Horizontal for a sung continuous color; use Tiered when the phrase needs compact speed and the course timbres support it."],
      listen: "Hear both the physical difference and the tonal change. The easiest fingering is not automatically the best-sounding phrase.",
      pass: "You can play both routes and state one musical reason–not only speed–for choosing either one.",
      boundary: "Pennanen documents the two tactile organizations and their timbral tradeoff. The displayed A/B route is generated for the selected instrument and is not a recorded-player transcription."
    },
    {
      id: "timbre-echo", category: "route", order: 72, title: "Course-timbre echo",
      short: "Repeat one small cell in a new course/register as an intentional answer.", layout: "horizontal", sequence: "echo", count: 8, compare: true,
      variants: [{ id: "course", label: "New course answers" }, { id: "zones", label: "Two pick zones (import)" }],
      articulation: "picked-line", sourceIds: ["pennanen", "billy-beato"],
      theory: "Repetition makes the degree contour recognizable; a register or course change supplies the contrast. This is call-and-answer by timbre, not a new scale.",
      evidence: "Pennanen describes the appealing contrast created when a phrase moves between unison and octave-course regions on four-course bouzouki, including echo-like use in instrumental and taximi contexts. For Two pick zones: Billy Strings says he picks over the sound hole most of the time and moves back toward the bridge when he wants edge and more resistance.",
      sourceLabel: "Pennanen, The Poetics of the Little Finger + Billy Strings (YouTube interview, guitar import)", sourceHref: PENNANEN,
      steps: ["Play the four-note cell on the Horizontal route and leave one pulse of space.", "Switch to Tiered and answer with the same degree contour in a different course/register.", "Keep the rhythm identical so the listener hears the timbre/register change as the variation."],
      listen: "The second cell should sound like the same thought in a different voice, not a new unrelated lick.",
      pass: "The repeated contour is recognizable and the course/register contrast sounds deliberate on your instrument.",
      boundary: "Pennanen supports the echo-timbre observation. Dromos generates the four-note cell; guitar uses a register/string-set comparison rather than claiming paired-course bouzouki acoustics. The pick-zone answer is not a Greek method: the move is Billy Strings's own description on guitar, and using it as the answer here is Dromos design."
    },
    {
      id: "triplet-grammar", category: "route", order: 60, title: "Alternate ↔ glide triplets",
      short: "Compare a strict down/up grid with a deliberate same-direction glide.", layout: "2nps", sequence: "tripletGrammar", count: 12, subdivision: 3,
      variants: [{ id: "alternate", label: "Strict alternate" }, { id: "glide", label: "Glide / sweep" }],
      articulation: "picked-or-glide", sourceIds: ["pennanen"],
      theory: "A three-note group can cross the strings without changing its pitches. Compare how the stroke grammar changes the accent: D–U–D / U–D–U versus Pennanen's documented D–D–U / U–D–D glide families.",
      evidence: "Pennanen reports that strict alternate picking is not axiomatic in bouzouki practice. He documents traditional-player deviations, including glide or sweep patterns such as D–D–U and U–D–D in triplet or sextuplet motion.",
      sourceLabel: "Pennanen, The Poetics of the Little Finger", sourceHref: PENNANEN,
      steps: ["Choose Strict alternate and keep one pick attack for every arrow.", "Choose Glide / sweep: DG means the second downstroke continues through the adjacent course as one directed gesture.", "Keep the same notes and tempo; choose the version whose accent serves the phrase rather than treating either grammar as universal."],
      listen: "The pitch order must remain identical. Hear whether the glide binds the triplet and moves its weight without producing an accidental extra accent.",
      pass: "You can perform both grammars slowly, describe the accent difference, and choose one for a musical reason.",
      boundary: "The observed stroke families and warning against one universal rule are source-supported. This exact A/B note route is an original Dromos comparison, not a Pennanen or Hiotis transcription."
    },
    {
      id: "pick-legato", category: "phrase", order: 74, title: "Pick–hammer–pull–slide chain",
      short: "Make the pick start the syllable and let the left hand shape it.", layout: "horizontal", sequence: "ornament", count: 6,
      articulation: "picked-legato", sourceIds: ["pennanen", "trigas-method"],
      theory: "Decoration has a harmonic destination. Name the final note's scale degree and land it as a chord tone; the ornament connects to that target rather than replacing it.",
      evidence: "Pennanen identifies hammer, pull, trill, and glissando/portamento among common bouzouki ornament families; Trigas includes glissando and ornament studies.",
      sourceLabel: "Pennanen + Trigas method overview", sourceHref: PENNANEN,
      steps: ["Play the first note once, then follow the H, P, and SL symbols without re-picking hidden attacks.", "Keep every unpicked note rhythmically placed; legato does not mean unmeasured.", "Repeat the cell and land its final picked note on a chord tone."],
      listen: "The ornament should connect the phrase while the destination remains clearer than the decoration.",
      pass: "The unpicked notes speak clearly at the same pulse, and removing the ornament leaves the phrase's target intact.",
      boundary: "The ornament families are source-supported. This exact six-event chain is an original fixed-fret Dromos drill, not a claim about universal Greek execution."
    },
    {
      id: "mode-phrase-cell", category: "phrase", order: 79, title: "Dromos contour → home",
      short: "Turn scale knowledge into a short picked sentence with a named destination.", layout: "horizontal", sequence: "phraseCell", count: 7,
      articulation: "picked-line", sourceIds: ["karantinis-lessons", "pagiatis-dromoi"],
      theory: "Knowing a collection is not the same as speaking with it. Hear the app-authored rise–turn–return contour, then identify the selected dromos degrees and final home.",
      evidence: "Karantinis's official course separates mode positions from mode-specific phraseology and says phrases are central to using modes; Pagiatis joins dromos maps with characteristic musical material.",
      sourceLabel: "Karantinis official lessons + Pagiatis public foreword", sourceHref: KARANTINIS,
      steps: ["Sing the seven-degree contour before touching the instrument, then pick every displayed note ta–ka.", "Make the turning note audible with timing and touch, not an extra unscripted note.", "Transpose the same contour with Evolve, then compare it with an owned recording or lesson for truly idiomatic phrase behavior."],
      listen: "A rise, a turn, and a return to home. The final tonic should answer the phrase instead of sounding like the end of a scale test.",
      pass: "You can sing the contour, name its degrees, play every attack evenly, and state that the generic cell is not itself an artist or historic phrase.",
      boundary: "The sources support teaching phraseology beyond scale positions. This generic seven-note contour is an original Dromos scaffold, not a Karantinis phrase, Pagiatis melody, or repertoire transcription."
    },
    {
      id: "arpeggio-arrival", category: "arpeggio", order: 44, title: "Triad arpeggio → next 3rd",
      short: "Turn picking control into audible harmony.", layout: "arpeggio", sequence: "arpeggio", count: 5,
      articulation: "picked-line", sourceIds: ["trigas-method", "pafranidis-sample"],
      theory: "Root, 3rd, and 5th state the current chord. The next chord's 3rd is the high-information arrival because it reveals that chord's major or minor quality.",
      evidence: "Trigas combines picking, arpeggios, modes, rhythm, and improvisation in one bouzouki study sequence; Pafranidis likewise places chord arpeggios and tremolo after scale foundations.",
      sourceLabel: "Trigas method overview", sourceHref: TRIGAS,
      steps: ["Play root–3rd–5th–3rd of the sounding chord with strict alternate strokes.", "Pause long enough to hear the coming chord, then pick its 3rd on the arrival.", "Move through the selected progression without changing the rhythmic shape."],
      listen: "The final note should make the chord change audible even if the backing chord is removed.",
      pass: "You can name and pre-sing both 3rds, then land the next one in time for every chord in the map.",
      boundary: "The integrated study categories are source-supported. Dromos derives these notes from the selected chord map; it is not a published Trigas exercise or artist lick."
    },
    {
      id: "open-course-penies", category: "time", order: 1, title: "Open-course penies primer",
      short: "The ta-ka clock on every open course before any left hand exists.", layout: "horizontal", sequence: "openCourses", count: 8,
      articulation: "picked-line", sourceIds: ["trigas-method", "pafranidis-sample", "berklee-online"],
      theory: "Every course of the instrument gets the same eight-stroke clock at the same volume: unequal course gauges are the first place evenness dies, so meet them with no left hand in the way. Optional control cue (an import, labelled): let the pick come to rest on the next string - institutional scale practice prescribes exactly this for pick control.",
      evidence: "Trigas opens the curriculum with pick exercises before repertoire; Pafranidis's public sample starts plectrum direction work on open courses.",
      sourceLabel: "Trigas method overview + Pafranidis sample", sourceHref: "https://www.trigas.gr/en/book_categories/novel-teaching-methods-for-the-three-string-bouzouki/",
      steps: ["Eight alternate strokes on the lowest course; say ta-ka and keep both directions equal.", "Move up one course and repeat; listen for the thicker course pulling louder.", "Cycle all courses twice; with eyes closed the courses should be indistinguishable in evenness."],
      listen: "One clock, several timbres: the pulse never changes as the course does.",
      pass: "Self-scored on a recording: no course is audibly louder or less even than its neighbours.",
      boundary: "Course-by-course priming follows the methods' teaching order; the drill itself is a Dromos generation, not a copied exercise.",
      allStrings: true
    },
    {
      id: "rhythm-formation-ladder", category: "time", order: 12, title: "Rhythm-formation ladder",
      short: "Same twelve notes: straight, dotted, triplet, then 3+3+2 - only the accent map changes.", layout: "horizontal", sequence: "formationLadder", count: 12,
      articulation: "picked-line", sourceIds: ["trigas-method", "allingham-tempo", "pagiatis-dromoi"],
      theory: "Rhythm formations are Trigas's own exercise category: metric flexibility lives in the right hand. The click stays fixed; the grouping of the same notes is the entire variable.",
      evidence: "Trigas Vol. 2 names rhythm formations and irregular subdivisions among its 207 exercises; Pagiatis grades rests, 8ths, 16ths, dotted, triplets, syncopation as discrete lessons; peer-reviewed practice research recognises subdivision strategies at fixed tempo.",
      sourceLabel: "Trigas Vol. 2 contents + Pagiatis lesson order", sourceHref: "https://www.trigas.gr/en/book/methodos-gia-trichordo-bouzouki-no-2/",
      steps: ["Play the twelve-note line straight with beat accents until it is boring.", "Re-group the SAME notes as dotted pairs, then as triplets - the click must not move.", "Finish with two passes of 3+3+2 drive; accents at 1, 4, 7 should feel like doorways, not stumbles."],
      listen: "The click is the referee: four different musics from one set of notes.",
      pass: "Self-scored: a listener or your recording can name each formation from the accents alone, and no pass drifts against the click.",
      boundary: "Formation cycling is method-supported; this generated ladder is not a printed Trigas exercise."
    },
    {
      id: "pulse-accent-map", category: "time", order: 11, title: "16ths on the Greek pulse",
      short: "Continuous 16ths on one pitch; the accents are the dance's own group map.", layout: "horizontal", sequence: "pulseAccentMap", count: 16, subdivision: 4,
      articulation: "picked-line", sourceIds: ["measured-tempi", "trigas-method", "pagiatis-dromoi"],
      theory: "Rhythm practice with the metronome against the pulse you actually play: the accent map comes from the active Greek pulse's own groups (tsifteteli, zeibekiko, hasapiko - whatever is selected), so the right hand learns the dance, not an abstract grid.",
      evidence: "Tsifteteli tempo is documented at 50-75 BPM in 4/4 counting (measured per-recording, TEI thesis) - the honest staging band for this drill; Pagiatis grades 16th-note work as its own lesson; the pulse group data is the app's sourced rhythm model.",
      sourceLabel: "Measured tempi thesis + Pagiatis lesson order", sourceHref: "https://olympias.lib.uoi.gr/jspui/bitstream/teiep/5871/1/369",
      steps: ["Select the pulse you are training (tsifteteli for the classic 16ths feel) and start at the LOW end of its shown tempo band.", "Play continuous 16ths on the tonic: strong accent on each group start, light accent on other beat starts, nothing inside.", "When three passes are clean, climb the ladder; when the accents smear, drop back - the map must stay audible."],
      listen: "A dancer could find the groups from your right hand alone.",
      pass: "Self-scored: nine of ten group starts carry the accent, and the inside 16ths stay even and unaccented at the chosen tempo.",
      boundary: "Accents derive from the app's sourced pulse definitions; this is a Dromos generation, not a transcribed rhythm part."
    },
    {
      id: "skeleton-then-fill", category: "phrase", order: 80, title: "Skeleton, then fill",
      short: "Tonic, chunk joint, 3rd, octave - held; then the full line with those notes still weighted.", layout: "horizontal", sequence: "skeletonFill", count: 12,
      articulation: "picked-line", sourceIds: ["pagiatis-dromoi", "ordoulidis-modes"],
      theory: "Strong degrees first: the tonic, the tetrachord joint (4 or 5), the 3rd, and the octave are the load-bearing notes of the dromos. Hold them alone, then let the rest of the scale hang off them.",
      evidence: "Pagiatis pairs each dromos with its structural chord degrees; Ordoulidis documents dromoi as interval structures whose identity lives in characteristic degrees, not every passing tone.",
      sourceLabel: "Pagiatis dromoi treatise + Ordoulidis", sourceHref: "https://fagottobooks.gr/blog/wp-content/uploads/2024/02/%CE%BB%CE%B1%CE%B9%CE%BA%CE%BF%CE%B9%CE%B4%CF%81%CE%BF%CE%BC%CE%BF%CE%B9%CE%BA%CE%B1%CE%B9%CF%80%CF%81%CE%B1%CE%BA%CE%B1%CF%80%CE%BF%CF%83%CF%80.pdf",
      steps: ["Play only the four skeleton notes, each held two counts, singing the degree numbers.", "Play the filled line once; give the skeleton notes their accent and let the others be connective.", "Alternate skeleton-only and filled passes until the filled line still SHOWS its skeleton."],
      listen: "The filled pass should sound like the skeleton pass wearing clothes.",
      pass: "Self-scored: in the filled pass a listener can still hear which four notes are structural.",
      boundary: "Skeleton degrees are fixed by the app's own tetrachord model; the line is a Dromos generation, not a published etude."
    },
    {
      id: "triplet-drive", category: "time", order: 59, title: "Triplet drive: glide families",
      short: "One pitch, continuous triplets, the two documented glide grammars.", layout: "horizontal", sequence: "tripletDrive", count: 12, subdivision: 3,
      articulation: "picked-line", sourceIds: ["pennanen", "papasolomontos-2017", "stahl-mandolin"],
      variants: [{ id: "ddu", label: "D-D-U" }, { id: "udd", label: "U-D-D" }, { id: "dud", label: "D-U-D · Stahl import" }],
      theory: "Hiotis, like other traditional players, executed triplets with glide strokes - down-down-up or up-down-down - not strict alternation. One repeated pitch exposes the grammar: the second same-direction stroke is a relaxed continuation, not a new arm impulse.",
      evidence: "Pennanen 2024 (pp. 186-187, citing Papasolomontos 2017): glide/sweep execution of triplets and sextolets is the documented traditional grammar, and no method book teaches it - it lived in recordings and apprenticeship.",
      sourceLabel: "Pennanen 2024, Poetics of the Little Finger", sourceHref: "https://taju.uniarts.fi/items/5897add1-8de2-482f-be1d-6bfe70ca6831",
      steps: ["Cycle D-D-U on one pitch: the second down rides the follow-through of the first.", "Switch the variant to U-D-D and repeat; neither family should sound lumpier than the other.", "Alternate one bar of each family; the triplet stays even while the grammar changes."],
      listen: "Even triplets whose only accent is the group start - the glide must not bulge.",
      pass: "Self-scored: three passes per family with even triplets and the accent only on beat one of each group.",
      boundary: "The stroke families are documented; the repeated-note drive built on them is a Dromos extrapolation and says so - no surveyed Greek method prescribes a repeated-note triplet exercise."
    },
    {
      id: "sextolet-glide", category: "cross", order: 61, title: "Sextolet glide over the crossing",
      short: "Six-note groups where the glide binds the course change.", layout: "2nps", sequence: "sextoletGlide", count: 12, subdivision: 3,
      articulation: "picked-line", sourceIds: ["pennanen", "papasolomontos-2017", "pennanen-1999"],
      theory: "Pennanen names sextolets alongside triplets in the documented glide grammar. Two notes per course puts one crossing inside each group: the same-direction glide carries the pick to the new course so the crossing costs nothing.",
      evidence: "Pennanen 2024 documents glide execution especially in triplets and sextolets; Pennanen 1999 documents that bouzouki aesthetics favour lines along the course - so this drill uses ONE adjacent crossing per group, never a sweep across the neck.",
      sourceLabel: "Pennanen 2024 + Pennanen 1999", sourceHref: "https://taju.uniarts.fi/items/5897add1-8de2-482f-be1d-6bfe70ca6831",
      steps: ["Walk the six notes slowly, placing the glide exactly on the course change.", "Play two full sextolets; the crossing should be inaudible as an event.", "Move the pattern up one position and repeat - same grammar, new frets."],
      listen: "Six even notes twice; if you can hear where the course changed, the glide is not yet doing its job.",
      pass: "Self-scored: both sextolets even, no double attack and no volume dip at the crossing, in three consecutive passes.",
      boundary: "The grammar is documented; the six-note route is a Dromos generation from the selected dromos, not a transcription."
    },
    {
      id: "counted-tremolo-groupings", category: "phrase", order: 67, title: "Counted tremolo groupings",
      short: "4+1, 6+1, 8+1 - then 4+2 and 6+4: bursts with a controlled landing stroke.", layout: "horizontal", sequence: "countedTremolo", count: 30, subdivision: 4,
      articulation: "tremolo-sustain", sourceIds: ["mandoisland-counted", "bickford-mandolin", "trigas-method"],
      theory: "IMPORT (mandolin pedagogy): counted bursts are the measured bridge toward free tremolo - and they train WHICH stroke you land on, so a tremolo can exit onto a downbeat by design rather than luck.",
      evidence: "MandoIsland documents the counted groupings with finishing down- and up-strokes; Bickford supplies the destination rule that real tremolo is unmeasured; Trigas's curriculum contains graded tremolo study.",
      sourceLabel: "MandoIsland groupings + Bickford doctrine", sourceHref: "https://www.mandoisland.de/eng_tipps_und_tricks.html",
      steps: ["Play 4+1, 6+1, 8+1 on one pitch: burst, then land the single stroke as a real note.", "Play 4+2 and 6+4: the landing is now more than one stroke - feel which direction you arrive on.", "Repeat the whole set on the next course; every course gets the same landings."],
      listen: "Bursts that end on purpose: the landing note belongs to the music, not to the tremolo.",
      pass: "Self-scored: each grouping lands its final stroke cleanly with the click, on every course, in one sitting.",
      boundary: "A labelled mandolin import used as scaffolding; Dromos does not present counted tremolo as Greek practice.",
      allStrings: true
    },
    {
      id: "tremolo-entry-exit", category: "phrase", order: 68, title: "Tremolo entry & exit",
      short: "A picked line opens into free tremolo mid-phrase, then lands back on the click.", layout: "horizontal", sequence: "entryExit", count: 8,
      articulation: "tremolo-sustain", sourceIds: ["bickford-mandolin", "pennanen", "karantinis-lessons"],
      theory: "The tremolo itself is unmeasured - Bickford's doctrine, a labelled import - but its edges are timed. Entering without a hiccup and exiting onto a note that lands with the click is the actual performing skill.",
      evidence: "Bickford: a measured stroke does not make a tremolo; Pennanen documents tremolo as a core bouzouki articulation; Karantinis's lesson catalogue includes tremolo technique study.",
      sourceLabel: "Bickford tremolo doctrine", sourceHref: "https://archive.org/download/bickfordmandolin01bick/bickfordmandolin01bick.pdf",
      steps: ["Pick the first four notes in strict ta-ka.", "Open the fifth note into free, uncounted tremolo for its full held value - the entry must not stutter.", "Close the tremolo and land the exit note exactly with the click, then finish the line."],
      listen: "Three textures in one line: picked, sung-by-tremolo, picked - with seamless seams.",
      pass: "Self-scored on a recording: no audible hiccup at the entry, and the exit note lands with the click in three consecutive takes.",
      boundary: "The doctrine is a labelled import; the line is a Dromos generation from the selected dromos, not a transcription."
    },
    {
      id: "irish-treble", category: "phrase", order: 75, title: "Treble cell (Irish import)",
      short: "Anchor note plus a D-U-D treble - a triplet cell from Irish plectrum pedagogy.", layout: "horizontal", sequence: "trebleCell", count: 8, subdivision: 4,
      articulation: "picked-line", sourceIds: ["irish-treble", "mandoisland-counted"],
      theory: "IMPORT (Irish tenor banjo/mandolin): the treble is a compact triplet ornament - a plain anchor stroke, then D-U-D squeezed into its shadow. It builds exactly the wrist snap fast laiko fills need, and it wears its Irish badge honestly.",
      evidence: "Irish banjo and mandolin pedagogy documents the anchor-plus-treble cell and its D-U-D execution; MandoIsland corroborates burst-within-line training.",
      sourceLabel: "Irish treble pedagogy (labelled import)", sourceHref: "https://www.pegheadnation.com/string-school/irish-mandolin/",
      steps: ["Play the anchor as a full-value downstroke.", "Squeeze the D-U-D treble into the following slot without stealing the next anchor's time.", "Alternate anchor and treble until the treble sounds like ornament, not like rushing."],
      listen: "The anchors keep the time; the trebles decorate it - never the other way round.",
      pass: "Self-scored: three passes where every treble speaks all three notes and the following anchor still lands on the click.",
      boundary: "An Irish plectrum import wearing its badge; it is not a claim about Greek practice, and the cell is a Dromos generation, not a tune quote."
    },
    {
      id: "era-register-contrast", category: "phrase", order: 73, title: "Two registers: sparse & dense",
      short: "The same phrase as sparse accented strokes, then as dense stroke-plus-slide playing.", layout: "horizontal", sequence: "registerContrast", count: 12,
      articulation: "picked-legato", sourceIds: ["pennanen-1999", "pennanen", "filippatos-bouzoukiland"],
      theory: "Era-documented poles of penia style: simple sharp strokes on one side, quick strokes with slides on the other. Train both registers on one phrase so density becomes a choice, not a habit.",
      evidence: "The sparse-versus-dense contrast between the early Piraeus school and the later virtuoso style is documented in the performance-practice literature (Pennanen 1999 ch. IV; Pennanen 2024 on stroke registers).",
      sourceLabel: "Pennanen performance-practice scholarship", sourceHref: "https://www.academia.edu/6666348/IV_The_organological_development_and_performance_practice_of_the_Greek_bouzouki",
      steps: ["Play the sparse register: four held, accented strokes carrying the whole contour.", "Play the dense register: all eight slots, slides binding the off-slots.", "Alternate registers each pass; keep the underlying contour identical."],
      listen: "One melody, two eras: the notes barely change, the attitude completely does.",
      pass: "Self-scored: a listener can tell which register you intended within two bars, and the contour survives both.",
      boundary: "The registers are documented historical poles; the phrase itself is a Dromos generation and not anyone's recorded lick."
    },
    {
      id: "chunk-builder", category: "keychange", order: 84, title: "Chunk builder",
      short: "Lower tetrachord twice, upper twice, joined octave - rebuilt in each band key.", layout: "horizontal", sequence: "chunkBuilder", count: 20,
      articulation: "picked-line", sourceIds: ["pagiatis-dromoi", "ordoulidis-modes", "trigas-method"],
      theory: "A dromos is two named chunks joined at a seam. Build it as chunks - lower, upper, then the whole road - and the same construction transposes to any tonic, because the chunks are interval structures, not fret memories. Minor band keys rebuild the minor-family version; major keys the major-family: the CHUNKS are the invariant.",
      evidence: "The tetrachord construction of dromoi is the native Greek teaching form (Pagiatis treatise; Ordoulidis on dromoi as transposable interval structures); Trigas sequences scale study progressively.",
      sourceLabel: "Pagiatis + Ordoulidis chunk construction", sourceHref: "https://fagottobooks.gr/blog/wp-content/uploads/2024/02/%CE%BB%CE%B1%CE%B9%CE%BA%CE%BF%CE%B9%CE%B4%CF%81%CE%BF%CE%BC%CE%BF%CE%B9%CE%BA%CE%B1%CE%B9%CF%80%CF%81%CE%B1%CE%BA%CE%B1%CF%80%CE%BF%CF%83%CF%80.pdf",
      steps: ["Play the lower chunk twice, naming it out loud; then the upper chunk twice.", "Join them through the seam note into the full octave road.", "In Evolve with Band keys, rebuild the same chunks in the next key - the fingers move, the construction does not."],
      listen: "The seam note is the hinge: it should sound like a doorway between the two chunks.",
      pass: "Self-scored: in each band key the chunk boundaries stay audible and the seam note lands without hesitation.",
      boundary: "Chunk construction is the sourced pedagogy; each realisation is a Dromos generation from the app's own scale model, not a copied diagram."
    },
    {
      id: "ghammaz-pivot", category: "keychange", order: 85, title: "Pivot-note key change",
      short: "End the home phrase ON the note that is the next key's tonic, then launch its lower chunk.", layout: "horizontal", sequence: "ghammazPivot", count: 12,
      articulation: "picked-line", sourceIds: ["papasolomontos-2017", "ordoulidis-modes", "pagiatis-dromoi"],
      theory: "The band cycle is ordered so every hop's pivot note IS the destination tonic: G to D on the 5th, D to Dm on the shared tonic, Dm to Am on its 5th, Am to E on its 5th, E to Em on the tonic, Em to G on the flat 3. Land the pivot, hold it, and the new key starts under your finger.",
      evidence: "Instant key-changing is period-documented in the Chiotis circle (E major immediately, D major immediately - Papasolomontos 2017 testimony); dromoi as transposable structures is Ordoulidis; the cycle ordering itself is Dromos design and is labelled as such.",
      sourceLabel: "Papasolomontos testimony + Ordoulidis", sourceHref: "https://olympias.lib.uoi.gr/jspui/bitstream/teiep/8069/1/%CE%A0%CE%A4%CE%A5%CE%A7%CE%99%CE%91%CE%9A%CE%97%20%CE%A0%CE%91%CE%A0%CE%91%CE%A3%CE%9F%CE%9B%CE%9F%CE%9C%CE%A9%CE%9D%CE%A4%CE%9F%CE%A3.pdf",
      steps: ["Play the home-key phrase; its last note is marked - that pitch is the next key's tonic.", "Hold the pivot two counts and rename it out loud: this is the new 1.", "Launch the destination's lower chunk from that same pitch without repositioning first."],
      listen: "No gap at the border: the pivot note belongs to both keys and the ear should never fall between them.",
      pass: "Self-scored: three hops in a row where the pivot lands, holds, and relaunches without a stumble or a search.",
      boundary: "The pivot mechanic extrapolates documented instant-transposition practice; the phrases are Dromos generations and the cycle order is app design, stated as such."
    },
    {
      id: "band-key-arpeggio-circuit", category: "arpeggio", order: 46, title: "Band-key arpeggio circuit",
      short: "Triads of the active progression, arpeggiated, through all six band keys.", layout: "2nps", sequence: "arpCircuit", count: 24,
      articulation: "picked-line", sourceIds: ["trigas-method", "avlonitis-101", "pagiatis-dromoi"],
      theory: "Arpeggio study through real harmony: each chord of the active progression becomes root-accented triad tones under strict alternation, and the whole circuit runs the band cycle so the SAME harmonic hand lives in every singing key. One string set per session; rotate sets across sessions.",
      evidence: "Trigas lists arpeggios as a named exercise family; Avlonitis documents graded plectrum dexterity study; Pagiatis joins each dromos to its practical chords.",
      sourceLabel: "Trigas arpeggio family + Pagiatis harmony pairing", sourceHref: "https://www.trigas.gr/en/book_categories/novel-teaching-methods-for-the-three-string-bouzouki/",
      steps: ["Arpeggiate each chord of the progression: root accented, tones alternate-picked, no smear.", "Loop the progression until the chord labels feel like places, not spellings.", "In Evolve with Band keys, run the circuit one key per stage at one steady tempo - one string set today."],
      listen: "The roots are a bass line hiding inside your right hand.",
      pass: "Self-scored: the full six-key circuit at one tempo with every root accent where you intended - one recorded key checked closely.",
      boundary: "Arpeggio study is method-supported; these voicing routes come from the app's own grip engine, and Dromos claims no published fingerings.",
      allStrings: true
    },
    {
      id: "sequence-ladder", category: "phrase", order: 83, title: "Imitation chain (mimisis)",
      short: "State a cell, restate it from the second chord's tone, vary it, resolve.", layout: "horizontal", sequence: "sequenceLadder", count: 18,
      articulation: "picked-line", sourceIds: ["papasolomontos-2017", "pennanen", "karantinis-lessons"],
      theory: "All ten analysed Chiotis taximia are built by mimisis: one cell restated at new levels. The ladder anchors the restatement on the progression's second chord - whatever it is - so the drill works in every dromos, including ones with no IV.",
      evidence: "Papasolomontos 2017 documents mimisis in 10 of 10 analysed taximia, with model-on-I and repetition-on-IV as the typical frame; Karantinis's phraseology series confirms phrase-vocabulary teaching as the native format.",
      sourceLabel: "Papasolomontos mimisis analysis", sourceHref: "https://olympias.lib.uoi.gr/jspui/bitstream/teiep/8069/1/%CE%A0%CE%A4%CE%A5%CE%A7%CE%99%CE%91%CE%9A%CE%97%20%CE%A0%CE%91%CE%A0%CE%91%CE%A3%CE%9F%CE%9B%CE%9F%CE%9C%CE%A9%CE%9D%CE%A4%CE%9F%CE%A3.pdf",
      steps: ["Play the cell over the first chord until you could sing it backwards.", "Restate it starting on the second chord's anchor tone - same rhythm, new floor.", "Vary it once (one note or one rhythm), then resolve to the tonic and stop."],
      listen: "The rhythm is the fingerprint: it must survive every restatement intact.",
      pass: "Self-scored: the cell's rhythm is identical in all three statements and the resolution lands on the tonic on the beat.",
      boundary: "Mimisis is the documented device; every cell here is a Dromos generation from the dromos model, never a transcription of anyone's taximi."
    },
    {
      id: "skeleton-descent", category: "phrase", order: 82, title: "Skeleton descent (minore line)",
      short: "The descending run as skeleton first, then filled - the minore lineage's shape.", layout: "horizontal", sequence: "skeletonDescent", count: 12,
      articulation: "picked-line", sourceIds: ["monemvasitis-minore", "papasolomontos-2017", "pagiatis-dromoi"],
      theory: "The descending line from the octave to the tonic is the spine of the minore taximi lineage. Practise it as a skeleton - every other tone, held - then filled, so speed never outruns the shape.",
      evidence: "The Minore tou Teke thesis documents descending formulas as a shared inheritance whose phrases echo through the minore taximia that followed; the app's descendingRun generator supplies the scale-true material.",
      sourceLabel: "UoA minore-lineage thesis", sourceHref: "https://pergamos.lib.uoa.gr/uoa/dl/object/3421083/file.pdf",
      steps: ["Play the skeleton descent - every other tone, two counts each - singing degree numbers.", "Play the full descent at the same tempo; the skeleton notes keep their weight.", "Default this drill to Dm or Am (the minore home keys); then let Evolve carry it elsewhere."],
      listen: "Falling with intention: the line should sound inevitable, not like a scale going home.",
      pass: "Self-scored: the filled descent keeps the skeleton audible and arrives on the tonic exactly with the click.",
      boundary: "The descent SHAPE is documented lineage; this realisation is a Dromos generation from the scale model and not a copied taximi."
    },
    {
      id: "instant-transpose", category: "keychange", order: 86, title: "Instant transpose",
      short: "One phrase, a cue chord, the same phrase in the cue's key - first attempt counts.", layout: "horizontal", sequence: "instantTranspose", count: 20,
      articulation: "picked-line", sourceIds: ["papasolomontos-2017", "ordoulidis-modes"],
      theory: "Period testimony from the Chiotis circle: keys changed instantly on demand - E major immediately, D major immediately. The drill recreates the demand: a phrase you own, a cue chord, and the same phrase rebuilt in the cue key on the first attempt. Closed movable shapes make this easiest (a labelled fretted-instrument import, not a Greek rule).",
      evidence: "The instant-transposition testimony is documented in Papasolomontos 2017; dromoi as transposable interval structures is Ordoulidis. E's place in the band cycle is set-list preference, labelled as such - the testimony warrants the MECHANIC.",
      sourceLabel: "Papasolomontos testimony + Ordoulidis", sourceHref: "https://olympias.lib.uoi.gr/jspui/bitstream/teiep/8069/1/%CE%A0%CE%A4%CE%A5%CE%A7%CE%99%CE%91%CE%9A%CE%97%20%CE%A0%CE%91%CE%A0%CE%91%CE%A3%CE%9F%CE%9B%CE%9F%CE%9C%CE%A9%CE%9D%CE%A4%CE%9F%CE%A3.pdf",
      steps: ["Own the phrase in D until it plays itself.", "When the cue chord sounds, say the new tonic out loud during its two counts.", "Play the phrase in the cue key immediately - no rehearsal pass; the first attempt is the exercise."],
      listen: "The gap between cue and phrase is the score: it should shrink week by week.",
      pass: "Self-scored: the transposed phrase is correct on the first attempt in at least three of four cues.",
      boundary: "Testimony documents the skill, not this drill: the phrase and cue mechanics are Dromos generations, and the closed-shape tip is a labelled import."
    },
    {
      id: "gap-click-pulse", category: "time", order: 13, title: "Gap click on the Greek pulse",
      short: "The click thins out - every subdivision, then group starts, then bar one, then one click every four bars so your own pulse carries the time.", layout: "horizontal", sequence: "pulseAccentMap", count: 16, subdivision: 4,
      articulation: "picked-line", sourceIds: ["allingham-tempo", "measured-tempi", "trigas-method", "verwey-repp-background", "berklee-online"],
      variants: [{ id: "every", label: "Click: all" }, { id: "groups", label: "Click: groups" }, { id: "barone", label: "Click: bar 1" }, { id: "fourbars", label: "Click: bar 1 of 4 · your pulse" }],
      theory: "Time that survives silence: the same pulse-accent stream, but the metronome withdraws in stages until only bar one clicks. Your right hand becomes the click the band actually follows.",
      evidence: "Sparse-click training at fixed tempo sits inside the documented tempo-management strategies (peer-reviewed: gradual increase and alternation validated as strategies, no step size validated); metronome placements on, off, and every other beat are institutional curriculum (Berklee Time and Rhythm, import); the pulse maps and tempo bands are the app's sourced rhythm model.",
      sourceLabel: "Tempo-strategy research + measured tempi", sourceHref: "https://journals.sagepub.com/doi/pdf/10.1177/03057356221129653",
      steps: ["Run the 16ths map with the click on every subdivision until it is easy.", "Thin the click to group starts only; your accents must replace the missing ticks.", "Thin to bar one only: re-enter after each near-silent bar exactly on the click."],
      listen: "When the click disappears, nothing about your playing should notice.",
      pass: "Self-scored: at click-bar-one, three consecutive bars re-enter with the click with no audible correction.",
      boundary: "Gap-click is a widespread teaching practice, not research-validated; Dromos applies it to the app's sourced Greek pulses and the stream is a generation."
    },
    {
      id: "full-neck-ladder", category: "route", order: 21, title: "Scale over the whole neck",
      short: "The same octave road rebuilt in every practical position, low frets to high and back.", layout: "box", sequence: "neckLadder", count: 32,
      articulation: "picked-line", sourceIds: ["karantinis-lessons", "trigas-method", "pennanen"],
      theory: "One dromos is not one shape: every practical position holds the same interval road under a different finger map. Climb the ladder and the neck stops being fret geography and becomes one scale seen through different windows - the skill that lets a phrase continue wherever the hand already is.",
      evidence: "Mode positions are a documented lesson topic (Karantinis catalogue); progressive multi-position study is the declared structure of the Trigas curriculum; the horizontal-versus-tiered route trade-off within each window is documented by Pennanen.",
      sourceLabel: "Karantinis mode positions + Trigas progression", sourceHref: "https://karantinis.com/video-lessons/",
      steps: ["Play the octave road in the lowest practical position and say its fret window out loud.", "Shift up to the next position and rebuild the same road - same intervals, new finger map.", "Climb to the highest position, then descend the ladder without letting any shift bend the pulse."],
      listen: "The shifts: the pulse must not bend where the hand travels.",
      pass: "Self-scored: every position sounds like the same scale, and no shift costs time on a recorded take.",
      boundary: "Position study is the sourced pedagogy; no surveyed source prescribes this ladder order - the position sequence is a Dromos generation from the app's own position model."
    },
    {
      id: "arp-chunks", category: "arpeggio", order: 45, title: "Four-note chord chunks",
      short: "Root-3rd-5th-octave as one chunk per chord; the octave top launches the next change.", layout: "horizontal", sequence: "arpChunks", count: 16,
      articulation: "picked-line", sourceIds: ["trigas-method", "pagiatis-dromoi"],
      theory: "A chord spelled as one four-note chunk - root, 3rd, 5th, octave - is the smallest unit that both outlines the harmony and hands you a launch note: the octave top sits close to the next chord's nearest tone. Practising the progression as linked chunks is what turns arpeggios into fills you can place inside a song.",
      evidence: "Arpeggio study is a named category of the Trigas methods; main and secondary chords and their common motion are the Pagiatis treatise's practical frame. The chunk-linking route itself is generated.",
      sourceLabel: "Trigas arpeggios + Pagiatis chord motion", sourceHref: "https://www.trigas.gr/en/book_categories/novel-teaching-methods-for-the-three-string-bouzouki/",
      steps: ["Play one chord's chunk - root, 3rd, 5th, octave - and name the chord out loud.", "Hold the octave top and find the next chord's root beside it before the hand moves.", "Link every chord of the progression into one circuit, accenting each root on the click."],
      listen: "The octave tops: each one should sound like a question the next root answers.",
      pass: "Self-scored: the circuit runs through the whole progression with every root landing on the click.",
      boundary: "The sources support arpeggio and chord-motion study; this four-note chunk circuit is a Dromos generation from the app's own progression model, not a copied exercise."
    },
    {
      id: "loose-hand-ladder", category: "time", order: 5, title: "Loose hand, same clock",
      short: "One pitch, four passes: whisper, half, full, whisper - the grip never tightens.", layout: "horizontal", sequence: "featherTouch", count: 32,
      articulation: "picked-line", sourceIds: ["pafranidis-sample", "trigas-method", "reddit-bouzouki"],
      theory: "Volume comes from the size of the wrist swing, not from squeezing the pick. Cycling whisper to full and back on one unchanging pitch isolates that single variable: if the closing whisper pass feels harder than the opening one, the grip tightened somewhere in the middle and never let go.",
      evidence: "The slow, clear attack as the entry point of plectrum work is the documented method sample (Pafranidis); plectrum study is a named Trigas category; hand tension is a recurring right-hand problem in community threads (rank-3 signal, framing only).",
      sourceLabel: "Pafranidis slow clear attack", sourceHref: "https://fagottobooks.gr/blog/wp-content/uploads/2020/04/trixordo-sample.pdf",
      steps: ["Play eight strokes at a whisper - so quiet the note barely speaks - using the biggest, slowest wrist motion that stays in time.", "Grow to half volume, then full, changing only the swing size; thumb and forearm should feel the same at full as at whisper.", "Return to the whisper pass. It must be as easy as the first one; if it is not, the grip crept up - drop tempo and repeat."],
      listen: "The click stays identical across all four passes; only the size of the note changes.",
      pass: "Self-scored: on a phone recording, the two whisper passes are indistinguishable and the full pass shows no timing drift.",
      boundary: "No surveyed source prescribes a tension protocol; the whisper-full-whisper cycle is Dromos practice design around the documented slow-clear-attack entry point. The reference audio plays timing at one volume - the dynamics are yours."
    },
    {
      id: "course-target", category: "cross", order: 25, title: "Name the course, land the course",
      short: "Isolated single attacks with air between them - the adjacent walk, then the skips.", layout: "horizontal", sequence: "courseTarget", count: 16,
      articulation: "picked-line", sourceIds: ["avlonitis-101", "pafranidis-sample", "reddit-bouzouki"],
      allStrings: true,
      theory: "Accuracy is aim plus recovery: the pick must land on the named course from the air, not find it by sliding off a neighbour. The silence after each attack IS the drill - the hand floats back to neutral and aims again. Skips between non-adjacent courses are where grazing happens, so they get their own passes.",
      evidence: "Open-course plectrum work is the documented entry sample (Pafranidis); graded dexterity and technical diligence are the declared frame of the Avlonitis collection; hitting unintended strings is a recurring right-hand problem in community threads (rank-3 signal, framing only).",
      sourceLabel: "Avlonitis dexterity + Pafranidis open courses", sourceHref: "https://fagottobooks.gr/en/1037-4_979-0-801151-59-9.html",
      steps: ["Say the course name out loud, then attack it once and let the hand float free through the space that follows.", "Walk the courses in order, both directions; every attack must ring clean with no brush of a neighbour.", "Run the skip pairs the same way, then repeat the whole map starting on the opposite stroke."],
      listen: "The space between attacks: true silence, not the fading buzz of a grazed neighbour course.",
      pass: "Self-scored: one full map - walk plus skips - lands every named course cleanly at the current tempo, started from either stroke.",
      boundary: "The isolated-attack targeting map is a Dromos generation; the sources support open-course and dexterity study, not this specific sequence."
    },
    {
      id: "through-stroke-landings", category: "time", order: 3, title: "Through-stroke landings",
      short: "Down THROUGH both strings of the course; the pick lands and rests on the next one.", layout: "horizontal", sequence: "throughStroke", count: 32,
      articulation: "picked-line", sourceIds: ["rosenberg-rest-stroke", "skamnelos-review", "pafranidis-sample"],
      variants: [{ id: "hold1", label: "Hold · 1 beat" }, { id: "holdHalf", label: "Hold · ½ beat" }, { id: "rebound", label: "Rebound" }],
      allStrings: true,
      theory: "An import wearing its badge: this is the gypsy-jazz/early-plectrum rest stroke, not Greek canon - no method in our surveyed Greek sources codifies it, and the Greek prescription is a perpendicular, minimal-depth tip stroke. As a TRAINING tool it does one thing: the stroke must travel through the course, not at it, so both strings speak and the attack depth stops varying. Two warnings from the sources themselves: Greek methods prescribe SHALLOW contact and describe deep digging (skapsimo) as a fault (Skamnelos review), and even Bickford calls always-resting inconvenient - so the landing is a calibration, never your default stroke. Design rationale, not a sourced claim: the landing may also teach the hand course spacing by touch. Whether you anchor a finger on the soundboard is a choice with a tradeoff, not a rule.",
      evidence: "The rest-stroke mechanic (wind up, through, land, free upstroke back) is taught in the Rosenberg Academy gypsy-jazz lessons; the slow, clear attack as the entry point of plectrum work is the Pafranidis sample. The per-course landing sequence and hold tiers are generated.",
      sourceLabel: "Rosenberg rest stroke (import) + Pafranidis attack", sourceHref: "https://rosenbergacademy.com/collections/lessons",
      steps: ["Wrist only, slow click: downstroke through both strings of the lowest course and let the pick REST on the next course for a full beat.", "The upstroke home is a free stroke. Four landings per course, then move to the next course, starting on a downstroke.", "Shorten the hold - one beat, half a beat, immediate rebound - without letting the stroke become a surface tap. On the last course, follow through the same distance into air."],
      listen: "Both strings of the course in every stroke, and the soft click of the pick arriving on the next course.",
      pass: "Self-scored: a full course cycle where every landing arrives and both strings sound, at each hold tier.",
      boundary: "An import labelled as such, used for attack depth training and not as performance style; the drill sequence is a Dromos generation."
    },
    {
      id: "monopenies-passes", category: "time", order: 4, title: "Monopenies: one direction at a time",
      short: "The same line three ways: all downstrokes, all upstrokes, then strict alternation.", layout: "horizontal", sequence: "monopenies", count: 24,
      articulation: "picked-line", sourceIds: ["pafranidis-sample", "praktiki-methodos-scan", "greek-teacher-first-lessons", "stahl-mandolin"],
      variants: [{ id: "open", label: "Open courses" }, { id: "fretted", label: "Fretted 1-2-3-4" }],
      allStrings: true,
      theory: "Isolate each stroke direction before recombining them: a pass of only downstrokes (the silent return glides back over the strings), a pass of only upstrokes, then the alternating pass. Documented in a Greek method scan and two independent teacher lessons; the causal story - that this builds each direction to equal strength - is design rationale, labelled as such.",
      evidence: "The down-only stage is documented in Greek print: Pafranidis opens the trichordo method with Exercise 1, thesi/downbeat, played 'slowly and cleanly'. The full down-up-alternate sequence appears in a method scan (corroborating but weak); the up-only pass is the weakest-documented of the three (teacher material) and ships as the symmetric counterpart; unidirectional drills are also in the Stahl mandolin method (import).",
      sourceLabel: "Greek method scan + teacher lessons + Stahl (import)", sourceHref: "https://www.youtube.com/watch?v=pPe1g2Y-qCM",
      steps: ["Play the traversal with EVERY note a downstroke; the return stroke travels silently above the strings.", "Repeat with every note an upstroke - same tempo, same volume, no cheating the click.", "Finish with strict alternation starting on a down. Each direction passes when a recording of it is as even as your alternating pass."],
      listen: "Whether the up-only pass sounds like the down-only pass; any direction that limps is the one to repeat.",
      pass: "Self-scored: on a recording, each single-direction pass matches the evenness of your alternating pass at this tempo.",
      boundary: "The direction-isolation sequence is the sourced pedagogy; this traversal, its passes, and the evenness comparison are Dromos generations, not copied exercises."
    },
    {
      id: "traversal-countdown", category: "cross", order: 26, title: "Traversal countdown",
      short: "Cross every course in order - four strokes per course, then two, then one.", layout: "horizontal", sequence: "traversalCountdown", count: 16,
      articulation: "picked-line", sourceIds: ["greek-teacher-first-lessons", "stahl-mandolin", "rembetiko-forum"],
      variants: [{ id: "four", label: "4 per course" }, { id: "two", label: "2 per course" }, { id: "one", label: "1 per course" }],
      allStrings: true,
      theory: "String hunting shrinks as the settle time per course shrinks: four strokes to find each course, then two, then a single stroke per course - a pure crossing chain. Every arrival on a new course is a downstroke (a documented plectrum rule, imported from Stahl). On the later tiers, try looking away from the right hand - a coaching prompt, not a graded condition.",
      evidence: "Repetition-per-course traversal is shown as a first lesson by the cited Greek teacher (video citation, noted at research time); down-on-new-string is documented in the Stahl mandolin method (import); community threads corroborate the traversal as common practice (folklore, corroborating only).",
      sourceLabel: "Greek teacher traversal + Stahl arrival rule", sourceHref: "https://www.youtube.com/watch?v=y_W53UIGzQM",
      steps: ["Walk every course low to high and back, four strokes per course, arriving on each new course with a downstroke.", "Drop to two strokes per course; the click does not change.", "Drop to one stroke per course - every note is now a crossing. If it smears, go back up one tier."],
      listen: "The moment of each course change: it should sound identical to the strokes around it.",
      pass: "Self-scored: the one-per-course tier runs the full traversal with no hesitation and no grazed neighbours at the current tempo.",
      boundary: "The countdown structure and traversal sequences are Dromos generations; the sources document the entry drill and the arrival rule, not this progression."
    },
    {
      id: "crossing-flip-stops", category: "cross", order: 28, title: "Crossing flip with full stops",
      short: "A two-course cell, a dead stop on the click, one note changes, re-enter exactly on time.", layout: "horizontal", sequence: "crossingFlip", count: 24,
      articulation: "picked-line", sourceIds: ["gilbert-polarity", "verwey-repp-background"],
      variants: [{ id: "three-one", label: "3+1 cells" }, { id: "one-one", label: "1+1 cells" }],
      theory: "Inside and outside crossings are two different movements, and adding or removing one note flips a cell from one to the other (a guitar-pedagogy import, labelled as such). The stops are ours: we designed them on the assumption that re-entry after silence is a distinct failure point - the chunking and continuation-timing literature motivates this but does not test it. Only one thing is scored: whether the first note after the silence lands on the click.",
      evidence: "Inside/outside polarity and the one-note flip are documented guitar pedagogy (Gilbert via Guitar World; import); one-note-per-string as the hardest case is likewise imported. Verwey (chunking) and Repp (synchronization-continuation) are BACKGROUND for the silence design, not proof this drill works.",
      sourceLabel: "Gilbert polarity (import) + background literature", sourceHref: "https://www.guitarworld.com/lessons/paul-gilbert-lesson-truth-about-inside-and-outside-picking-video",
      steps: ["Loop the cell four times with the click, watching which side of the crossing the pick approaches from.", "Mute dead ON a click beat; the click keeps going for two beats while the hand floats to neutral.", "Re-enter EXACTLY on the click with the flipped cell - one note added or removed - four times. Alternate cells; the first note after each silence is the whole exercise."],
      listen: "The first note after each silence: on the click, clean, on the named course - or the rep does not count.",
      pass: "Self-scored: four consecutive re-entries land on the click with no hesitation, in both cell polarities.",
      boundary: "The cells, stop placement, and flip logic are Dromos generations; the polarity concept is an import and the academic citations are background, not validation of this drill."
    },
    {
      id: "skip-thirds", category: "cross", order: 23, title: "Skip line in thirds",
      short: "The scale in broken thirds - every pair skips over a note, many pairs skip a course.", layout: "horizontal", sequence: "skipThirds", count: 12,
      articulation: "picked-line", sourceIds: ["leavitt-method", "avlonitis-101"],
      theory: "Skipping is crossing without a ladder: in broken thirds the pick leaves out the note between, so course changes arrive without the stepwise preparation a scale run gives you. The Berklee guitar method assigns string-skip etudes with the picking written out and strict attention demanded (an import wearing its badge); dexterity study is a declared Avlonitis category. Keep strict alternation - the skip is the variable, not the stroke pattern.",
      evidence: "String-skip etudes with mandatory notated picking are in the Leavitt method (import, open scan); graded dexterity is the declared frame of the Avlonitis collection. This broken-thirds realisation on the dromos is generated.",
      sourceLabel: "Leavitt skip etudes (import) + Avlonitis dexterity", sourceHref: "https://archive.org/details/modernmethodforg01leav",
      steps: ["Play the road in broken thirds - 1-3, 2-4, 3-5 - strict alternation, saying each pair's degrees out loud.", "Where a pair crosses a course, the skipped note is the trap: the pick must travel the extra distance in the same time.", "Reverse the line descending; then run it starting on the opposite stroke."],
      listen: "The skipped-course pairs: they must sound as even as the same-course pairs.",
      pass: "Self-scored: the full thirds line, up and down, from either starting stroke, with no smear at any skip.",
      boundary: "The sources support skip-etude and dexterity study; this broken-thirds line on the selected dromos is a Dromos generation, not a copied etude."
    },
    {
      id: "mair-density-ladder", category: "time", order: 58, title: "Density ladder at one slow tempo",
      short: "The click never moves: quarters down, 8ths down, 16ths alternate, 32nds alternate.", layout: "horizontal", sequence: "mairLadder", count: 30,
      articulation: "picked-line", sourceIds: ["mair-pick-technique", "pafranidis-sample", "manolopoulos-thesis"], subdivision: 4,
      theory: "Speed without chasing the metronome: the tempo stays put (the printed prescription is 50-60 BPM) and the note DENSITY doubles each bar - quarters, eighths, sixteenths, thirty-seconds. The first two passes are downstrokes only, the last two alternate. This is the one concrete printed tempo ladder found in plectrum pedagogy, a classical-mandolin import wearing its badge; by the last bar you are playing a measured tremolo without ever having sped up. Count each new density out loud for one bar before picking it - the Greek-native progression introduces 16ths and 32nds by counting first (Manolopoulos).",
      evidence: "The four-bar subdivision ladder at mm 50-60 with 10-20 repetitions is printed in Mair's classical-mandolin pick-technique study (import, labelled); the slow, clean single-direction entry point matches the Pafranidis sample's opening prescription.",
      sourceLabel: "Mair subdivision ladder (import)", sourceHref: "https://www.marilynnmair.com/articles/mandolin/2003/pick-technique/",
      steps: ["Set the click slow - the printed band is 50-60 BPM - and play one bar of quarter notes, all downstrokes, each one full and even.", "Double to eighths (still all down), then sixteenths (strict alternation), then thirty-seconds: four bars, one unchanged click.", "Loop the four bars. If the thirty-seconds bar smears, the ladder says stay - repeat the cycle, do not raise the tempo."],
      listen: "The click: it must feel identical under all four densities, and the 32nds bar should sound like a measured tremolo, not a scramble.",
      pass: "Self-scored: three consecutive four-bar cycles where every density lands inside the same unchanged click.",
      boundary: "The printed ladder is Mair's; this looping realisation on a bouzouki course and its pass structure are Dromos generations, not a copied page."
    },
    {
      id: "triad-ladder", category: "arpeggio", order: 39, title: "Triad ladder up the neck",
      short: "The same chord three times up the neck: root position, 1st inversion, 2nd inversion.", layout: "horizontal", sequence: "triadLadder", count: 18,
      articulation: "picked-line", sourceIds: ["polykandriotis-method", "weiss-triad-ladder", "trigas-method"],
      theory: "One chord lives in three neck regions: root position near the nut (1-3-5), first inversion above it (3-5-1), second inversion above that (5-1-3), then back down. One Greek method (Polykandriotis) organizes chords into three neck positions; this drill adopts that frame. The root-then-inversions climbing order is a guitar import, labelled as such. In Evolve with Band keys the ladder rebuilds in every band key, and the shapes become the landing points of the pivot cycle.",
      evidence: "Chords in three named positions with picked arpeggio exercises are documented in the Polykandriotis method (vol. 1); a graded chord/arpeggio track exists in the Trigas curriculum (catalogue level); the inversion-climb ordering itself is imported from guitar triad-ladder pedagogy (Weiss).",
      sourceLabel: "Polykandriotis three positions + Weiss ladder (import)", sourceHref: "https://polykandriotis.gr/wp-content/uploads/2020/05/vivlio1.pdf",
      steps: ["Play the root-position triad low on the neck as a picked arpeggio, naming the tones out loud: 1-3-5.", "Climb to the first inversion (3-5-1), then the second (5-1-3) - the same chord, higher window each time.", "Descend through all three shapes without stopping the pulse, then move to the next band key in Evolve."],
      listen: "The chord staying itself while the window climbs: three positions, one harmony.",
      pass: "Self-scored: all three shapes of the current key, up and down, with every tone named and no pulse bend at the shifts.",
      boundary: "The per-key ladder, tone labels, and pivot-cycle integration are Dromos generations; the three-position frame is the sourced Greek anchor and the inversion ordering is a labelled import, not a Greek prescription."
    },
    {
      id: "light-touch", category: "time", order: 6, title: "Light touch · half as hard",
      short: "The dromos up an octave and back twice at one tempo: once with your normal touch, once half as hard. Same time, less pressure.", layout: "box", sequence: "spread", builder: "lightTouch", count: 0, subdivision: 2,
      articulation: "picked-line", sourceIds: ["billy-playback-fishscale", "billy-beato", "pagiatis-dromoi"],
      theory: "Billy tells how he played too hard until he played Tony Rice's very low-action guitar: lighter touch, and the tone and speed came out. He quotes Bryan Sutton: hold the pick with the pressure you would use to pick up a pencil. His teacher adds that the fingers are a shock absorber; squeeze and you overpower the string. On a bouzouki a squeezed pick also pushes the two strings of a course apart.",
      evidence: "Playback, Fishscale episode: Tony Rice's guitar, half as hard at tempo, Sutton's pencil pressure, fingers as shock absorbers. Rick Beato show: dig in but stay relaxed.",
      sourceLabel: "Playback · Fishscale with Billy Strings (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=qIHAxGvIwsg",
      steps: ["Pass 1, your normal touch: listen to the tone.", "Pass 2, half as hard: pencil pressure, same time; turn the speaker up instead of playing harder.", "Raise the tempo only when pass 2 stays even."],
      listen: "Pass 2 quieter but rounder, with no notes lost.",
      pass: "Self-scored: three clean loops where the light pass keeps every note and the time.",
      boundary: "The method is from the interview; the notes are generated from your dromos, progression and tuning by Dromos, not copied from Billy's playing."
    },
    {
      id: "shallow-pick-ladder", category: "time", order: 7, title: "Shallow pick at tempo",
      short: "Play lighter as tempo rises: one bar at normal depth, one bar no deeper than the string.", layout: "horizontal", sequence: "depthLadder", count: 0, subdivision: 4,
      articulation: "picked-line", sourceIds: ["skamnelos-review", "grier-gg"],
      theory: "Fast picking is small picking. The deeper the pick goes past the course, the longer each stroke takes to come back. Bar 2 asks for the same 16ths with the pick barely touching the string; group starts keep a little depth so the rhythm still has its accents.",
      evidence: "The Greek method review describes shallow pick contact as the prescribed technique and deep digging as a fault. David Grier, asked for speed exercises, said he has none: when he plays fast he plays lighter, and the pick sometimes goes no deeper than the thickness of the string.",
      sourceLabel: "Skamnelos review + David Grier interview (bluegrass import)", sourceHref: "https://olympias.lib.uoi.gr/jspui/bitstream/teiep/394/1/lpm_000031.pdf",
      steps: ["Bar 1: 16ths at your normal depth on the open course.", "Bar 2: the same 16ths with the pick no deeper than the string. The app plays bar 2 lighter on purpose.", "If bar 2 holds the click and sounds even while bar 1 starts to smear, raise the tempo one step."],
      listen: "Bar 2 should sound smaller but just as even, with the group starts still audible.",
      pass: "Self-scored: at 90 to 120 for 16ths, the shallow bar stays clean on a recording at a tempo where the normal bar smears.",
      boundary: "The depth rule is documented; the two-bar comparison and the accent exception on group starts are Dromos design. Grier is a bluegrass import, labelled as such."
    },
    {
      id: "ghost-stroke-rests", category: "time", order: 10, title: "Ghost strokes through rests",
      short: "The arm never stops: on rests the pick swings past the course, so the next note keeps its direction.", layout: "horizontal", sequence: "ghost", count: 0, subdivision: 2,
      variants: [{ id: "groups", label: "Sound the group starts" }, { id: "beats", label: "Sound every click" }, { id: "offbeats", label: "Sound only the offbeats" }],
      articulation: "picked-line", sourceIds: ["marcel-count", "banjo-ben-alternate", "mayer-ig-2018", "fujita-accent-muting", "pafranidis-sample"],
      theory: "Down on the numbers, up on the ands, whether a note sounds or not. Bar 1 sounds every stroke; bar 2 sounds only the chosen slots and the rest are air strokes. In tsifteteli and roumba the group starts fall 3 + 3 + 2 (dum on 1 and 4, tek on 7), so the arm learns the dance while the hand keeps its clock.",
      evidence: "Lessons With Marcel and Banjo Ben Clark both teach counting numbers as downstrokes and ands as upstrokes and missing the string on rests. John Mayer's Instagram lesson (fan upload) and Tomo Fujita's muting lesson teach keeping the right hand moving through silence. Pafranidis ties pick direction to counted downbeat and upbeat.",
      sourceLabel: "Marcel + Banjo Ben + Mayer (Instagram, fan upload) + Fujita + Pafranidis", sourceHref: "https://www.youtube.com/watch?v=SxyYnoz9ayA",
      steps: ["Count aloud: numbers are downs, ands are ups. Play bar 1 with every stroke sounding.", "Bar 2: sound only the lit slots. On every other slot the pick swings past the course without touching it.", "Change the variant and the rhythm; the arm motion stays exactly the same."],
      listen: "No two downs or two ups in a row anywhere, and the sounding notes land exactly on their slots.",
      pass: "Self-scored: three loops where the first note after every rest has the stroke direction shown, at hasapiko 60 and hasaposerviko 90 to 100.",
      boundary: "The counting method and air strokes are documented by the listed teachers (bluegrass and guitar imports, plus Pafranidis). Masking a Greek rhythm's slots is a Dromos application."
    },
    {
      id: "group-reset-downstroke", category: "time", order: 9, title: "Every group starts down",
      short: "Thesi picking: each rhythm group starts on a downstroke, so odd groups give two downs in a row.", layout: "horizontal", sequence: "groupReset", count: 0, subdivision: 1,
      variants: [{ id: "reset", label: "Reset to down (thesi)" }, { id: "alternate", label: "Strict alternation (A/B)" }],
      articulation: "picked-line", sourceIds: ["krionas-smart-pick", "pennanen", "skamnelos-review"],
      theory: "In kalamatianos (3 + 2 + 2) and zeibekiko (2 + 2 + 2 + 3) an odd group ends on a down, and the next group starts down again. Play the same line with strict alternation as the A/B and choose per phrase which one the music wants.",
      evidence: "Giorgos Krionas teaches the group reset as a pick exercise for bouzouki. Pennanen documents accented downstrokes at bar starts even where that gives two downs in a row. The Greek method review shows the printed methods codify pick direction by thesi and arsi.",
      sourceLabel: "Krionas (YouTube, professional) + Pennanen + Skamnelos review", sourceHref: "https://www.youtube.com/watch?v=MYYd5-qPs4Q",
      steps: ["Choose kalamatianos, one note per click. Say the group starts aloud and play reset-to-down.", "Switch to zeibekiko, then tsifteteli at 2 per click (3 + 3 + 2 eighths).", "Switch to strict alternation on the same line and record both. Keep the one that serves the phrase."],
      listen: "The double down at an odd group's seam sounds like weight, not a hiccup or a rush.",
      pass: "Self-scored: kalamatianos at eighth = 140 to 160 with every group start on a down and no stumble at the seams.",
      boundary: "The thesi convention is documented; this two-bar line, its A/B pairing, and the eighth-level 3 + 3 + 2 map for tsifteteli are Dromos design."
    },
    {
      id: "finger-pair-chromatic", category: "time", order: 14, title: "Finger pairs on the click",
      short: "Two fingers walk the melody course a fret at a time: down on the click, up between.", layout: "horizontal", sequence: "fingerPairs", count: 0, subdivision: 2,
      variants: [{ id: "12", label: "Fingers 1-2" }, { id: "13", label: "Fingers 1-3" }, { id: "23", label: "Fingers 2-3" }, { id: "14", label: "Fingers 1-4 (optional 4th)" }, { id: "34", label: "Fingers 3-4 (optional 4th)" }],
      articulation: "picked-line", sourceIds: ["tzinellis-metronome", "fujita-chromatic", "filippatos-bouzoukiland", "pennanen"],
      theory: "Pure hand sync with no scale to think about: one finger pair, one fret at a time, from fret 1 to 12 and back. The finger lands exactly when the pick strikes. Pairs with the 4th finger are optional; most bouzouki playing uses three fingers.",
      evidence: "Thodoris Tzinellis calls this the most basic metronome exercise for bouzouki; Tomo Fujita (John Mayer's teacher at Berklee) teaches the same slow chromatic walk for clean technique; Bouzoukiland's technique playlist opens with it. Pennanen notes the fourth finger takes a lot of practice for little advantage, so three-finger pairs come first.",
      sourceLabel: "Tzinellis + Fujita + Bouzoukiland (YouTube, professional) + Pennanen", sourceHref: "https://www.youtube.com/watch?v=x8gsNY0TEEo",
      steps: ["Click at 60, two notes per click: down on the click, up between. Fingers close to the fretboard, light pressure.", "Walk the pair up to fret 12 and back without a gap at the shifts.", "Raise 10 BPM at a time up to 120; never jump. Then repeat on the other courses."],
      listen: "Every note full length, no buzz at the shift, and the upstroke as loud as the down.",
      pass: "Self-scored: three clean round trips with each three-finger pair at 120.",
      boundary: "The exercise is documented by the listed teachers; Dromos places it on your instrument's melody course and in the selected rhythm."
    },
    {
      id: "sync-cells", category: "time", order: 16, title: "Finger cells, spider style",
      short: "A fixed finger cell on one course, twice per fret, up three frets and back.", layout: "horizontal", sequence: "fretCells", count: 0, subdivision: 2,
      variants: [{ id: "1232", label: "1-2-3-2" }, { id: "134", label: "1-3-4 (odd cell)" }, { id: "1242", label: "1-2-4-2 (optional 4th)" }, { id: "123432", label: "1-2-3-4-3-2 (optional 4th)" }],
      articulation: "picked-line", sourceIds: ["tzinellis-sync", "krionas-speed", "pennanen"],
      theory: "Both hands at one speed, with a stronger third finger. The odd 1-3-4 cell flips the starting stroke every time, which is how phrases sound in a real line. Watch finger 3 on the way back.",
      evidence: "Thodoris Tzinellis teaches these cells as the secret to fast, clean playing: each cell 15 to 20 times per position, speeding up only until notes start to sound chewed. Giorgos Krionas teaches the same continuous cells as a bouzouki speed exercise. Pennanen supports the three-finger default.",
      sourceLabel: "Tzinellis + Krionas (YouTube, professional) + Pennanen", sourceHref: "https://www.youtube.com/watch?v=IaaR-V9yi9M",
      steps: ["Start at 60 to 72, two notes per click, strict alternation, smallest pick motion.", "Play each cell twice per fret as the app walks frets 1 to 4 and back.", "Raise 5 BPM at a time and stop raising the moment notes start to smear."],
      listen: "Finger 3 lands as firmly as finger 1, and the odd cell sounds even even though its stroke flips.",
      pass: "Self-scored: the 1-2-3-2 and 1-3-4 cells clean for three loops at the same tempo.",
      boundary: "The cells are documented by Tzinellis and Krionas; the fret walk and rhythm placement are Dromos design."
    },
    {
      id: "seam-loop", category: "phrase", order: 17, title: "Go back and get it",
      short: "Tap the note where a drill broke, press Loop this spot, and loop only that seam until it is clean.", layout: "horizontal", sequence: "seam", count: 0,
      articulation: "picked-line", sourceIds: ["mayer-ig-2018", "fujita-mayer-teacher", "tuttle-guitarcom", "tzinellis-sync"],
      theory: "Most of a fast line is already clean; the weak spot is 2 to 4 notes. Loop only that seam, with the strokes it had in the drill, until it is clean, then put it back. The fragment runs to the next group start, so the landing is part of what you fix.",
      evidence: "John Mayer's Instagram lesson (fan upload) and Tomo Fujita both teach stopping at the flubbed spot and looping only it. Molly Tuttle describes playing a little faster than you can, then slowly fixing the three- or four-note section that fails. Tzinellis sets the stop rule: stop raising the tempo when notes start to sound chewed.",
      sourceLabel: "Mayer (Instagram, fan upload) + Fujita + Tuttle interview + Tzinellis", sourceHref: "https://www.youtube.com/watch?v=0W135SJbP6M",
      steps: ["In any drill, stop where a note buzzed, rushed or double-struck. Tap that note in the rail and press Loop this spot.", "Loop the seam at the failing tempo or 10 BPM below until 10 reps in a row are clean.", "Go back to the full drill. Raise 4 BPM only after three clean full passes."],
      listen: "The seam sounds like the notes around it: same length, same volume, no hesitation into the landing.",
      pass: "Self-scored: 10 clean reps of the seam, then three clean passes of the full drill at the same tempo.",
      boundary: "The method is documented by the listed players and teachers (guitar imports plus Tzinellis). Snapping the fragment to the next group start is Dromos design. With no marked spot, the app loops the first course change of the picked dromos line."
    },
    {
      id: "crossing-bakeoff", category: "cross", order: 30, title: "Crossing bake-off",
      short: "One phrase, three ways to cross the course: keep the one with the highest clean tempo.", layout: "box", sequence: "crossBakeoff", count: 0,
      variants: [{ id: "alternate", label: "A · strict alternation" }, { id: "repick", label: "B · new course starts down" }, { id: "directional", label: "C · directional (import)" }, { id: "even", label: "D · even counts (import)" }],
      articulation: "picked-or-glide", sourceIds: ["tuttle-right-hand", "nygaard-rice", "pennanen", "griffin-billy-analysis"],
      theory: "The phrase crosses to the next course on an upstroke. Solution A keeps strict alternation. B re-picks so the new course starts down. C continues the stroke toward the next course: after a down toward the higher course, after an up toward the lower one. Find each solution's clean ceiling from a down start and an up start, then keep the winner for this phrase. D is a different line that removes the problem: every course gets two or four notes, so each course starts on a downstroke and every crossing follows an upstroke.",
      evidence: "Molly Tuttle says to choose the picking that you can play faster and more accurately. The Tony Rice lessons describe the directional move after a downstroke. Pennanen documents modern Greek players using alternation and warns that heavy cross-string playing gives a diffuse tone, so C is labelled an import. D comes from Hayes Griffin's lesson, a teacher's reading of Billy Strings's fast lines (not Billy's own words): an even number of notes on each string, starting down on the downbeat, with the upstroke lifting out to change string.",
      sourceLabel: "Tuttle (Acoustic Guitar) + Tony Rice lessons + Pennanen + Griffin (YouTube lesson, teacher analysis)", sourceHref: "https://acousticguitar.com/video-lesson-molly-tuttle-breaks-down-her-deft-right-hand-techniques",
      steps: ["Hasaposerviko, solution A: climb 4 BPM at a time to the fastest clean tempo and bank the ceiling.", "Repeat with B and with C, then all three again starting on an upstroke.", "Keep the solution with the highest clean ceiling for this phrase; another phrase may pick another winner."],
      listen: "At the crossing: no volume dip, no flam, no late note.",
      pass: "Self-scored: six ceilings banked (three solutions, two start strokes) and a chosen solution that holds three clean loops.",
      boundary: "The choose-by-clean-tempo rule and the directional move are documented in bluegrass sources (imports). The even-count idea is a teacher's analysis of another player (import). The ten-note phrase, the even-count line through the dromos and the bake-off format are Dromos design."
    },
    {
      id: "double-pick-edge", category: "time", order: 65, title: "Double picks at the edge",
      short: "Exactly two strokes per note, D-U, at the tempo where the pick almost slips.", layout: "horizontal", sequence: "doubled", count: 0, subdivision: 4,
      articulation: "picked-line", sourceIds: ["nistikakis-pick", "kosteli-stefanakis"],
      theory: "Speed lives just under the point where control breaks. Each note gets exactly two clean strokes, never a tremolo. Train at the edge, and back off the moment a pair smears.",
      evidence: "Mihail Nistikakis presents double picking up and down the scale as one of the best exercises for a strong, flexible pick. Konstantina Kosteli's version of Andreas Stefanakis's speed exercise adds the blur rule: drop the tempo when the notes stop being clean.",
      sourceLabel: "Nistikakis + Kosteli (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=PWPmCZ2wlQE",
      steps: ["Start at a clean medium tempo, two strokes per note up and back down the dromos.", "Raise 10 BPM at a time well below your ceiling, then 2 BPM at a time near it.", "Any smeared pair: drop 10 BPM, play three clean passes, return."],
      listen: "Every pair is two distinct attacks of equal volume; the line never turns into a buzz.",
      pass: "Self-scored: three clean passes within 4 BPM of your banked ceiling.",
      boundary: "The double-pick exercise and the blur rule are documented by the listed teachers; the rhythm placement and edge protocol wording are Dromos design."
    },
    {
      id: "spot-run-sprint", category: "route", order: 64, title: "Run on the spot, then sprint",
      short: "Each degree to its 5th and back, climbing the dromos; then sprint the whole line.", layout: "horizontal", sequence: "spotRun", count: 0, subdivision: 2,
      variants: [{ id: "sprint", label: "Sprint at double speed" }, { id: "even", label: "Sprint on the same grid" }],
      articulation: "picked-line", sourceIds: ["kosteli-spot", "kosteli-stefanakis"],
      theory: "Running on the spot: a five-note cell from each degree to its 5th, back and forth, outlines that degree's chord while the hands learn the shape. Then the sprint runs the plain line at double speed, so the burst lands on known ground.",
      evidence: "Konstantina Kosteli teaches running on the spot as a bouzouki speed exercise, and demonstrates Andreas Stefanakis's speed exercise over a roumba at 100 BPM.",
      sourceLabel: "Kosteli (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=JJF6z27cjo0",
      steps: ["Play the on-the-spot cells over a roumba or hasaposerviko at a relaxed tempo.", "Sprint: the whole line at double speed, landing on the next group start.", "Raise the tempo a little each day, and not on a day the notes blur."],
      listen: "The sprint should sound like the cells, just faster; no notes swallowed at the top turn.",
      pass: "Self-scored: three clean sprints at the current tempo with the landing on the group start.",
      boundary: "The exercise is documented by Kosteli; the double-speed sprint grid and rhythm placement are Dromos design."
    },
    {
      id: "double-stop-tremolo-thirds", category: "time", order: 69, title: "Tremolo in 3rds",
      short: "Tremolo two courses at once through the dromos in 3rds, a fixed number of strokes per dyad.", layout: "box", sequence: "dyadTremolo", count: 0, subdivision: 4,
      variants: [{ id: "4", label: "4 strokes per dyad" }, { id: "6", label: "6 strokes per dyad" }, { id: "8", label: "8 strokes per dyad" }],
      articulation: "tremolo-sustain", sourceIds: ["bouzoukiland-tremolo2", "tzinellis-tenuto"],
      theory: "Tremolo across two courses at once, the sound of parallel 3rds in laiko. Count every stroke so each dyad gets the same number, then hold each dyad at four volume levels, from barely audible to as loud as possible.",
      evidence: "Bouzoukiland's tremolo exercise 2 tremolos double stops through the scale. Tzinellis's tenuto lesson trains pick control over held notes.",
      sourceLabel: "Bouzoukiland + Tzinellis (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=HIKlFIjk6FU",
      steps: ["Eighth = 60 with 4 strokes per dyad, counting with your foot.", "Move to 6, then 8 strokes per dyad; both courses sound on every stroke.", "Hold each dyad at four volumes, from barely audible to full."],
      listen: "Both notes on every stroke, and the change to the next dyad on time with no gap.",
      pass: "Self-scored: the 8-stroke variant through the dromos and back with both courses even.",
      boundary: "The exercise is documented by the listed teachers; Dromos generates the dyad placement on adjacent courses from your instrument's in-position box."
    },
    {
      id: "meter-roll", category: "arpeggio", order: 47, title: "Course roll on the meter",
      short: "Roll three courses of the chord in the rhythm's own groups: 3 + 3 + 2 in tsifteteli, 3 + 2 + 2 in kalamatianos.", layout: "box", sequence: "roll", count: 0, subdivision: 2,
      variants: [{ id: "alternate", label: "Alternate" }, { id: "glide", label: "D-D-U glide" }, { id: "reverse", label: "Reverse roll D-U-U (import)" }],
      articulation: "picked-or-glide", sourceIds: ["tuttle-crosspick-101", "tuttle-crosspick-gg", "grier-gg", "sutton-artistworks", "pennanen"],
      theory: "Crosspicking turns a chord into a moving line: low, middle, high in each 3-group; low and high in each 2-group. In tsifteteli and roumba the eighths fall 3 + 3 + 2, so the roll plays the dance. Chords change only on the bar line. Every course at the same volume.",
      evidence: "Molly Tuttle's crosspicking lesson is literally a 3 + 3 + 2 roll over one bar, played with alternate picking, then down-down-up, with a reverse roll added. Grier and Sutton teach every string at the same volume. Pennanen documents D-D-U and U-D-D in Greek triplets but warns that heavy across-the-strings playing is not the bouzouki aesthetic, so this drill is labelled a technique study, not idiom.",
      sourceLabel: "Tuttle + Grier + Sutton (bluegrass imports) + Pennanen", sourceHref: "https://acousticguitar.com/crosspicking-101-a-private-bluegrass-lesson-with-molly-tuttle-video",
      steps: ["Tsifteteli or roumba, 2 per click: roll the first chord with alternate picking until every course is the same volume.", "Switch to the D-D-U glide, then the reverse roll; one grammar per pass.", "Turn on the progression and change chords exactly on the bar line. For kalamatianos, set the grid to 1 per click for 3 + 2 + 2."],
      listen: "Three courses, three equal notes; the group starts are audible but not louder than a light accent.",
      pass: "Self-scored: three clean loops of the progression with every chord change on the downbeat.",
      boundary: "The roll and its stroke families are documented in bluegrass crosspicking (imports); the meter grouping, chord shapes and progression are Dromos design."
    },
    {
      id: "below-the-tonic", category: "route", order: 24, title: "The tonic as equator",
      short: "Play only below the tonic, then only above it, then across it.", layout: "box", sequence: "equator", count: 0, subdivision: 2,
      articulation: "picked-line", sourceIds: ["mayer-ig-2020", "pagiatis-dromoi"],
      theory: "Most players climb up from the root and never use the notes below it. The tonic becomes the equator: the app walks each zone so you see and hear it, then you improvise inside that zone for 8 bars before moving on.",
      evidence: "John Mayer's Instagram Live lesson (fan upload) teaches playing below the root to break out of the climb-up-from-the-root box. Pagiatis's dromoi tables show each dromos as a full map around its tonic.",
      sourceLabel: "Mayer (Instagram Live, fan upload) + Pagiatis", sourceHref: "https://www.youtube.com/watch?v=MXxLR8s4xRQ",
      steps: ["Kalamatianos, counting 3 + 2 + 2 aloud. Listen to the walk below the tonic, then improvise 8 bars using only those notes.", "Do the same above the tonic, then across it.", "Repeat over zeibekiko and syrtos; start phrases on the first group."],
      listen: "Phrases below the tonic should sound like they lean toward home, not like a scale exercise.",
      pass: "Self-scored: 8 bars in each zone without touching a forbidden note, in time.",
      boundary: "The concept is from Mayer's lesson (a guitar import); the zones are generated from your dromos and position."
    },
    {
      id: "pickup-close", category: "phrase", order: 81, title: "Hiotis pickup close",
      short: "A short pickup lands on a held downstroke, a rest, then an accented down on beat 1.", layout: "horizontal", sequence: "pickupClose", count: 0, subdivision: 2,
      articulation: "picked-line", sourceIds: ["pennanen", "zerlentes-zeibekiko"],
      theory: "Plan the stroke at the end of the phrase. A pickup of 3 or 5 notes alternated from a down ends on a down by itself; a pickup of 4 needs the last note re-picked down. The held close is accented, the hand rests, and beat 1 comes in with another accented down.",
      evidence: "Pennanen documents Avramakis opening and ending the upbeat phrase with a downstroke, accenting the held note, breaking briefly, and starting the next bar with an accented downstroke, and calls this typical of Hiotis. Zerlentes's zeibekiko lesson (supporting only) walks a rhythmic part bar by bar.",
      sourceLabel: "Pennanen + Zerlentes (YouTube, professional, supporting)", sourceHref: "https://taju.uniarts.fi/bitstreams/782c4f90-3fb7-4058-bf6b-9631b2c55bb7/download",
      steps: ["Zeibekiko: play the three phrases (pickups of 3, 4 and 5 notes) and say where each close lands.", "Make the held close and the next beat 1 both accented downs; the rest is real silence.", "Switch to hasapiko; the pickup now sits near beat 4."],
      listen: "Two strong downs around the rest, and no rush into beat 1.",
      pass: "Self-scored: three clean closes in a row at the zeibekiko default tempo.",
      boundary: "The phrase-close grammar is documented by Pennanen; the generated pickups and their placement in the bar are Dromos design."
    },
    {
      id: "scale-roads", category: "route", order: 18, title: "Scale roads: box, then the soloing shapes",
      short: "The dromos in the box position, low course to high and back, then the same notes along the other roads: three per string, diagonal, two per string, one course.", layout: "box", sequence: "roads", count: 0, subdivision: 2,
      articulation: "picked-line", sourceIds: ["pennanen", "pagiatis-dromoi", "trigas-method", "leavitt-method"],
      theory: "One scale, five roads. The box shows the dromos in one hand position across every course; the three-per-string and diagonal roads slant through the positions the way a solo line travels; two per string keeps the hand narrow and the crossings constant; one course is the traditional way along the neck. The colours stay the same on every road: the lower half of the scale in blue, the upper half in purple, the tonic in gold, and a ring on the notes that identify the dromos, such as the major third.",
      evidence: "Pennanen documents both layouts in bouzouki practice: in-position playing across the courses and travel along one course. Pagiatis ties each dromos to its fingering and its two halves. Trigas places scale study inside the plectrum curriculum, and Leavitt's method teaches scales as position shapes with notated picking.",
      sourceLabel: "Pennanen + Pagiatis + Trigas + Leavitt (import)", sourceHref: PENNANEN,
      steps: ["Box: up from the lowest course to the highest and back, reading the finger in each dot and the stroke in the strip.", "Stay with the loop: the strip's flag names the next road before it starts, and the neck shows only that road's notes.", "Change the dromos and watch the ringed notes move; then change the key and the whole picture moves with it."],
      listen: "No change of tempo or volume where one road hands over to the next.",
      pass: "Self-scored: all five roads in a row with every hand move on time, in each of the five dromoi.",
      boundary: "The road order and the shapes are Dromos design built from your instrument's tuning; the colours mark the scale's own halves and identifying notes. Nothing here is a transcription."
    },
    {
      id: "dromos-one-course", category: "route", order: 19, title: "Dromos along one course",
      short: "The whole dromos on one course: tonic up to the top, down to the bottom and home, with every hand move marked.", layout: "horizontal", sequence: "courseLine", count: 0, subdivision: 2,
      variants: [{ id: "top", label: "Melody course" }, { id: "second", label: "Second course" }, { id: "third", label: "Third course" }],
      articulation: "picked-line", sourceIds: ["pennanen", "pagiatis-dromoi", "trigas-method"],
      theory: "On one course a dromos is a row of whole steps, half steps and, in hijaz and harmonic minor, one step of three frets. Playing it along the course shows those gaps under the fingers and trains the hand move itself. The strip marks each move with ⇢ and the neck shows where the hand lands.",
      evidence: "Pennanen documents the traditional bouzouki layout as horizontal: the hand travels along the course by shifts and slides. Pagiatis ties each dromos to its fingering, and Trigas places scale study inside the plectrum curriculum.",
      sourceLabel: "Pennanen, The Poetics of the Little Finger", sourceHref: PENNANEN,
      steps: ["Say each degree as you play up from the tonic to the top note; move the hand only where the strip shows ⇢.", "Come down past the tonic to the lowest note and back home without stopping at the hand moves.", "Change the course, then the dromos: the half steps move, so the hand moves fall in new places."],
      listen: "The note after every hand move is as loud and as on time as the note before it.",
      pass: "Self-scored: three loops with every hand move landing on time, in each of the five dromoi.",
      boundary: "The horizontal layout is documented. The range, the hand moves and the finger numbers are generated by Dromos as suggestions; they are not a transcription or a method's fingering."
    },
    {
      id: "position-snake", category: "route", order: 20, title: "Connect three positions",
      short: "Up through one box, down through the next, up through the third, and back: every join is a hand move along one course.", layout: "box", sequence: "line", count: 0, subdivision: 2,
      articulation: "picked-line", sourceIds: ["pennanen", "trigas-method", "pagiatis-dromoi"],
      theory: "A solo phrase rarely stays in one box. This line plays three neighbouring hand positions as one sentence, so the join gets practised: at the top of a box the hand moves up the melody course, at the bottom it moves along the lowest course. The dashed box on the neck shows the next position before you get there.",
      evidence: "Pennanen documents both layouts in use: in-position playing across the courses (the modern layout) and travel along one course (the traditional one). Trigas and Pagiatis tie scale study to fingering.",
      sourceLabel: "Pennanen, The Poetics of the Little Finger", sourceHref: PENNANEN,
      steps: ["Play the first box up, then look at the dashed box: that is where the hand goes next.", "Move the hand on the melody course at the top and along the lowest course at the bottom, in time.", "Loop the whole line, then start on an upstroke so every crossing flips."],
      listen: "No gap and no accent at the joins: three boxes should sound like one line.",
      pass: "Self-scored: three loops where a listener cannot hear where the hand moved.",
      boundary: "The route through three boxes is Dromos design, generated from your dromos and instrument; it is not a transcription."
    },
    {
      id: "diatonic-triads", category: "arpeggio", order: 31, title: "Triads of the dromos up the neck",
      short: "A triad on every degree of the dromos, in order up the neck and back. The strip names each chord as it starts.", layout: "box", sequence: "diatonic", count: 0, subdivision: 3, chordSize: 3,
      variants: [{ id: "up", label: "Up each chord" }, { id: "alternate", label: "Up one, down the next" }],
      articulation: "picked-line", sourceIds: ["trigas-method", "pagiatis-dromoi"],
      theory: "Every degree of the dromos carries a triad made from the scale's own notes: a root, the note two steps above it, and the note two steps above that. Played in order up the neck they show which chords the dromos contains and where each one sits. Each chord is one hand shape; the hand moves between chords.",
      evidence: "Trigas's method places arpeggios inside the bouzouki curriculum, and Pagiatis lists the main and secondary chords of each dromos.",
      sourceLabel: "Trigas method overview + Pagiatis foreword", sourceHref: TRIGAS,
      steps: ["Triplets, one chord per click: say the chord name as each one starts.", "Hold each chord as one shape and move the hand between chords, where the strip shows ⇢.", "Switch to Up one, down the next, then change the dromos and hear which chords change."],
      listen: "Three even notes per chord and no gap when the hand moves to the next shape.",
      pass: "Self-scored: up and back through the dromos with every chord named aloud and every hand move on time.",
      boundary: "Building a triad on every degree is a theory map made by Dromos. Greek accompaniment uses only some of these chords (see Rhythm comp); the diminished and augmented ones are colours for a solo line and are not chords to strum."
    },
    {
      id: "spread-triad-ladder", category: "arpeggio", order: 32, title: "Spread triad ladder · one chord up the neck",
      short: "The tonic triad as spread shapes (1-5-3, 3-1-5, 5-3-1) with the bass on one string, up the neck and back. Hold each grip, then down, down, up.", layout: "box", sequence: "spread", builder: "spreadLadder", count: 0, subdivision: 3,
      variants: [{ id: "top", label: "Top four strings (bouzouki and guitar)" }, { id: "middle", label: "Middle four (guitar)" }, { id: "low", label: "Low four (guitar)" }],
      articulation: "picked-line", sourceIds: ["beato-spread-practice", "marbin-open-triads", "pagiatis-dromoi"],
      theory: "A spread triad is a close triad with its middle note moved up an octave: 1-3-5 becomes 1-5-3. Every voice now leaps, the outer interval is a tenth, and the shape takes one note per string with a string skipped. On tetrachordo C F A D the frets match guitar strings 4 to 1, so the same grips work on both. The three spreads of one chord climb the neck in turn, so learning them maps the chord over the whole fingerboard.",
      evidence: "Rick Beato's practice stream: start with one triad, play each shape as a held chord first, fingering every note (no barre) so each note speaks, then single notes slowly, then descending; alternate or hybrid picking; on the up-down order he uses down, down, up ascending. Marbin: metronome on half notes, switch between the spreads in one area and come back down.",
      sourceLabel: "Rick Beato, Spread Triad Practicing + Marbin, Open Triads (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=c6FHWRgq7Wo",
      steps: ["Hold each grip as a chord first: one finger per note, no barre, every note ringing. Say which tone is in the bass: 1, 3 or 5.", "Then single notes in triplets: bass down, middle down, top up. The upstroke sends the pick back toward the bass for the next grip.", "Back down the neck the strokes alternate. Change the dromos: in minor, ousak and harmonic minor the chord is minor; in major and hijaz it is major."],
      listen: "Three notes as loud as each other, the tenth between bass and top in the root shape, and one chord climbing rather than three different chords.",
      pass: "Self-scored: three clean loops as held grips at half notes, then three clean loops as single notes, naming the bass tone of each shape.",
      boundary: "The spread voicings, string sets and frets are generated from your dromos and tuning; the method is the lesson's, the Greek pairings are Dromos design, labelled as such. On bouzouki the octave strings on the C and F courses partly fill the gaps, so the open sound is clearest on guitar."
    },
    {
      id: "spread-diatonic", category: "arpeggio", order: 33, title: "Spread triads of the dromos · one shape type",
      short: "The seven triads of the dromos as spread triads on one string set, the same shape type the whole way, up the neck and back. The top note decides major, minor, diminished or augmented.", layout: "box", sequence: "spread", builder: "spreadDiatonic", count: 0, subdivision: 3,
      variants: [{ id: "0", label: "1-5-3 type (root in the bass)" }, { id: "1", label: "3-1-5 type (3rd in the bass)" }, { id: "2", label: "5-3-1 type (5th in the bass)" }],
      articulation: "picked-line", sourceIds: ["jens-open-triads", "ry-naylor-spread", "pagiatis-dromoi"],
      theory: "Keep one shape type and one string set and slide it through the dromos: the three voices each walk the scale in parallel, and only the quality of each chord changes. In ousak and hijaz the ♭2 makes the second chord major (♭II); in hijaz the ♭VI is augmented; in harmonic minor the III is augmented and the VII diminished.",
      evidence: "Jens Larsen: play the root-position open triads of the key along the whole neck and keep one fingering type so the skip stays in the same place. Ry Naylor: choose a shape and play the seven diatonic triads up and down on one string set.",
      sourceLabel: "Jens Larsen, Open Triads in solos + Ry Naylor (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=FkXA0Xeto48",
      steps: ["Name each chord as it starts; the strip shows the numeral and the symbol.", "Down, down, up on every grip going up; alternate coming back.", "Switch shape type, then change the dromos and hear which chords change quality."],
      listen: "The same hand shape, three voices moving in parallel, and the chord quality changing with the top note.",
      pass: "Self-scored: up and back in all five dromoi with every chord named and no stop at the shifts.",
      boundary: "The spread voicings, string sets and frets are generated from your dromos and tuning; the method is the lesson's, the Greek pairings are Dromos design, labelled as such."
    },
    {
      id: "spread-chain-etude", category: "arpeggio", order: 34, title: "One voice moves · the dromos as a chain",
      short: "From the tonic spread high on the neck, each chord moves one voice down one step of the dromos (bass, top, middle in turn). Every chord and every inversion of the dromos appears. The moving note is marked.", layout: "box", sequence: "spread", builder: "spreadChain", count: 0, subdivision: 3,
      articulation: "picked-line", sourceIds: ["jared-spread-etude", "pagiatis-dromoi"],
      theory: "Move one voice of a spread triad down one scale step and the chord becomes the triad a third higher in the dromos. Moving the bass, then the top, then the middle walks through every chord and every inversion, and after twenty-one moves the tonic comes back an octave lower. Drilling inversions shows the shapes; this shows how they connect by voice leading. In hijaz one move is an augmented second, three frets.",
      evidence: "Jared's spread-triad etude: all triads of the key in spread voicings, each change moves one note by a step, the moving voice goes bottom, top, middle; practise it chord by chord, then from memory by naming the bass tone and predicting the next chord and which voice moves.",
      sourceLabel: "Sound Guitar Lessons with Jared, Spread Triads Etude (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=EoCkiaF00Go",
      steps: ["Chord by chord: before each grip say its name and which voice moves.", "Only the marked note changes: two fingers stay, one moves by a step.", "From memory: hide the map, start anywhere in the chain and name the next chord."],
      listen: "Two notes held and one moving by a step; the chord name changing while the hand barely moves.",
      pass: "Self-scored: one clean pass down the chain and back at a steady pulse, saying each chord and its moving voice first.",
      boundary: "The etude's method is the lesson's; the chain in your dromos, the course choice per chord and the five-dromos extension are generated by Dromos. On three-course bouzouki the grips stretch further; play it on tetrachordo, guitar or laouto."
    },
    {
      id: "spread-progression-route", category: "arpeggio", order: 35, title: "Spread triads through the changes · three routes",
      short: "The progression as spread triads in one area of the neck: each chord takes the spread nearest the last one. Three routes, one from each inversion of the first chord; root position only to compare.", layout: "box", sequence: "spread", builder: "spreadRoute", count: 0, subdivision: 3,
      variants: [{ id: "route1", label: "Route 1 · start with the root in the bass" }, { id: "route2", label: "Route 2 · start with the 3rd in the bass" }, { id: "route3", label: "Route 3 · start with the 5th in the bass" }, { id: "roots", label: "Root position only (to compare)" }],
      articulation: "picked-line", sourceIds: ["marbin-open-triads", "beato-spread-practice", "pagiatis-dromoi"],
      theory: "In one area of the neck there are three voice-leading routes through any progression, one for each spread of the first chord. Taking the closest spread at every change keeps common notes and moves the rest by step, so the top voice becomes a slow melody. Playing root positions only first, then the routes, shows how inversions glue the changes together.",
      evidence: "Marbin: memorise the progression, then three passes in one area, each starting from a higher inversion, with one flagged step outside the area if needed. Beato: for each chord find the closest available position to where you are.",
      sourceLabel: "Marbin, Open Triads + Rick Beato (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=q8hhEpfnMC8",
      steps: ["Say the progression aloud once before playing. Pick it in the Chord picking or Song Map page; the drill follows it.", "One grip per beat, down, down, up. At each change the strip names the next chord and the neck shows its nearest spread.", "Play root position only, then Route 1, 2 and 3. Listen to the top voice."],
      listen: "The top note moving by step or holding, and no chord change arriving late.",
      pass: "Self-scored: each route three times through with no late change, after saying the progression once.",
      boundary: "The spread voicings, string sets and frets are generated from your dromos and tuning; the method is the lesson's, the Greek pairings are Dromos design, labelled as such. The routes are chosen by the nearest-shape rule; a route can leave the area for one chord when nothing closer exists."
    },
    {
      id: "spread-approach-tones", category: "arpeggio", order: 36, title: "Spread triads with a lead-in",
      short: "Each spread of the tonic with one extra note: a half step below the bass, the dromos's own neighbour (the ♭2 above the tonic in ousak and hijaz), a neighbour after the top, or the leading chord first.", layout: "box", sequence: "spread", builder: "spreadApproach", count: 0, subdivision: 4,
      variants: [{ id: "chromatic", label: "Half step below the bass" }, { id: "dromos", label: "The dromos's own lead-in" }, { id: "neighbour", label: "Neighbour after the top" }, { id: "lead", label: "Leading chord first (V, or ♭II in ousak and hijaz)" }],
      articulation: "picked-line", sourceIds: ["beato-spread-practice", "pagiatis-dromoi"],
      theory: "A note a half step below a chord tone sounds like a leading tone resolving, so four-note groups (lead-in plus the grip) give a rhythm figure that moves forward. The dromos version uses only its own notes: in ousak and hijaz the tonic is approached from the ♭2 above, the cadence colour of those dromoi. The last stage puts the leading chord's nearest spread before each tonic spread.",
      evidence: "Rick Beato's practice stream, stage order: straight arpeggios, then a half step leading into each triad, then a neighbour tone at the end, then the V chord leading into the i; alternate picking; slide into the target with the same finger as a legato option.",
      sourceLabel: "Rick Beato, Spread Triad Practicing (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=c6FHWRgq7Wo",
      steps: ["Half step below the bass: four even notes, lead-in on the beat, alternate picking.", "The dromos's own lead-in, then the neighbour after the top note.", "Leading chord first: the V (or ♭II) spread nearest the tonic grip, then the tonic."],
      listen: "The lead-in resolving into the grip, four even notes per group.",
      pass: "Self-scored: three clean loops of each version over the tonic's three spreads.",
      boundary: "The spread voicings, string sets and frets are generated from your dromos and tuning; the method is the lesson's, the Greek pairings are Dromos design, labelled as such. The ♭2 lead-in for ousak and hijaz is Dromos design."
    },
    {
      id: "spread-colour-triads", category: "arpeggio", order: 37, title: "Colour spreads · sus4 and 1-♭2-5",
      short: "A colour spread, then the tonic spread in the same inversion: sus4 (1-4-5) in every dromos, 1-♭2-5 for ousak and hijaz. Hear the 4 fall to the 3 and the ♭2 fall to 1.", layout: "box", sequence: "spread", builder: "spreadColour", count: 0, subdivision: 3,
      variants: [{ id: "sus4", label: "sus4 · 1-4-5" }, { id: "phrygian", label: "1-♭2-5 · ousak and hijaz" }],
      articulation: "picked-line", sourceIds: ["beato-spread-pros", "beato-spread-practice", "pagiatis-dromoi"],
      theory: "Swap one note of the tonic triad for its neighbour and you get a colour chord that wants to resolve: the sus4 puts the 4 where the 3 was, and the 1-♭2-5 triad puts the ♭2 next to the root. Played as spreads in the same inversion, each pair is one finger moving. The ♭2 falling to 1 is the sound of the ousak and hijaz cadence.",
      evidence: "Rick Beato: sus4 spreads (1-5-4, 4-1-5, 5-4-1) alongside major and minor; alternate sus4 and minor shapes of the same mode to make ideas; the same method for the Phrygian triad 1, ♭2, 5.",
      sourceLabel: "Rick Beato, What the Pros Know About Spread Triads (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=GXBnuhXc2aU",
      steps: ["Colour grip twice, tonic grip twice, down, down, up each time.", "Say which note resolves: the 4 to the 3, or the ♭2 to 1.", "Move to the next inversion. In major, minor and harmonic minor the ♭2 is borrowed, and the drill says so."],
      listen: "One note moving by a step, and the colour pulling toward home.",
      pass: "Self-scored: three clean loops per inversion, naming the resolving note each time.",
      boundary: "The spread voicings, string sets and frets are generated from your dromos and tuning; the method is the lesson's, the Greek pairings are Dromos design, labelled as such. Applying the 1-♭2-5 triad to ousak and hijaz is Dromos design."
    },
    {
      id: "diatonic-arps", category: "arpeggio", order: 40, title: "Four-note arpeggios of the dromos",
      short: "Four notes on every degree, up the neck and back: the triad plus its octave, or the seventh chord.", layout: "box", sequence: "diatonic", count: 0, subdivision: 2, chordSize: 4,
      variants: [{ id: "octave", label: "1-3-5-8 · triad plus octave" }, { id: "seventh", label: "1-3-5-7 · seventh chords" }],
      articulation: "picked-line", sourceIds: ["trigas-method", "pagiatis-dromoi"],
      theory: "The octave form (root, 3rd, 5th, root) is the plain four-note arpeggio. The seventh form adds the dromos's own 7th to each chord: that gives the dominant seventh on the 5th degree of harmonic minor and on the tonic of hijaz, and the diminished seventh on the leading note of harmonic minor. Ascending chords go up; on the way back each chord comes down.",
      evidence: "Trigas's method places arpeggios inside the bouzouki curriculum, and Pagiatis lists the main and secondary chords of each dromos.",
      sourceLabel: "Trigas method overview + Pagiatis foreword", sourceHref: TRIGAS,
      steps: ["Octave form first: four notes per chord, saying the chord name on its root.", "Keep each chord in one hand shape; the 8 or the 7 is the top of the shape, and the hand moves after it.", "Switch to seventh chords and listen for the chords that change sound: the dominant seventh and the diminished seventh."],
      listen: "Four even notes, the top note as clear as the root, and the next root on time after the hand moves.",
      pass: "Self-scored: both forms up and back in major, minor, harmonic minor, ousak and hijaz at one steady tempo.",
      boundary: "The octave form is the common arpeggio shape. Putting a seventh on every degree is a theory map made by Dromos, labelled as such; it is not a claim about how any one player harmonises the dromos."
    },
    {
      id: "chord-picking", category: "arpeggio", order: 41, title: "Chord picking through a progression",
      short: "Hold each chord and pick a fixed string pattern through it, down and up marked, changing chords on the bar line.", layout: "box", sequence: "chordPick", count: 0, subdivision: 2,
      articulation: "picked-line", sourceIds: ["pagiatis-dromoi", "tuttle-crosspick-101", "sutton-artistworks", "leavitt-method"],
      theory: "The left hand holds one shape per bar; the right hand does all the work. The pattern names the strings from the chord itself (bass, then counted from the top), so the same pattern fits a six-string chord, a four-course grip or a triad. The number of notes is set by the bar: in hasapiko eight eighths, in zeibekiko eighteen, and the pattern cycles to fill it exactly.",
      evidence: "Pagiatis lists the main and secondary chords of each dromos, which is where the progressions come from. Tuttle's crosspicking lesson and Sutton's rhythm lesson document picked chord rolls; Leavitt's method notates picking over chord shapes. The house pattern and the alternating-bass and sweep patterns are Dromos's own.",
      sourceLabel: "Pagiatis + Tuttle + Sutton + Leavitt (imports)", sourceHref: "https://acousticguitar.com/crosspicking-101-a-private-bluegrass-lesson-with-molly-tuttle-video",
      steps: ["One chord, one pattern: play it until the strokes are automatic and every string sounds.", "Turn on the progression; change the shape exactly on beat one while the right hand keeps going.", "Switch pattern, then chord type: triads, the progression's own chords, or sevenths on every chord."],
      listen: "Eight even notes with the bass on beat one, and no gap or rush at the chord change.",
      pass: "Self-scored: three clean loops of the progression with the house pattern, then with one other pattern.",
      boundary: "The progressions are the app's documented chord maps; the patterns are generated string orders with marked strokes, not a transcription of any player."
    },
    {
      id: "pair-triads-ddu", category: "arpeggio", order: 42, title: "Triplet triads on two strings · down, down, wide up",
      short: "Each triad of the dromos as one note on the lower string and two on the upper, picked down-down-up; the upstroke swings wide to clear the low string.", layout: "box", sequence: "pairTriads", count: 0, subdivision: 3,
      variants: [{ id: "root", label: "Root position 1-3-5" }, { id: "fifth", label: "From the 5th · 5-1-3" }, { id: "third", label: "From the 3rd · 3-5-1 (wider)" }, { id: "cross", label: "Cross the string pairs" }],
      articulation: "picked-line", sourceIds: ["marbin-speed", "pagiatis-dromoi"],
      theory: "One note on the lower string, two on the upper, three strokes: down, down, up. The beat falls on the low string. The upstroke is the whole trick: make it wide, a circle that clears the low string and leaves the pick ready for the next downstroke. Then the same shape runs through every triad of the dromos, in any inversion, on any adjacent pair of strings.",
      evidence: "Dani Rabin (Marbin) shows Joe Pass's triplet triads from Falling in Love with Love as 1 + 2 shapes picked down-down-up, with the wide upstroke he credits to gypsy jazz players, moved through the C major triads in root position, from the 5th and from the 3rd, and across every string pair. Pagiatis lists the chords of each dromos that the triads here come from.",
      sourceLabel: "Marbin, Speed Practice For Jazz Guitar (YouTube, professional, jazz import)", sourceHref: "https://www.youtube.com/watch?v=8C56xRK2SB4",
      steps: ["Root position on the top two strings: down, down, and a wide upstroke that swings past the low string. The strip flags every wide up.", "From the 5th, then from the 3rd. The wider shape needs more repeats before it feels like a shape.", "Cross the string pairs: the same triads on every adjacent pair, lowest pair first, so the pattern gives you mobility anywhere."],
      listen: "Three even notes per triad, the low string carrying the beat, and no clipped upstroke and no snapped string on the wide one.",
      pass: "Self-scored: all three inversions through the dromos at one tempo, then the crossing, with the upstroke never late.",
      boundary: "The 1 + 2 shape and the down-down-up grammar are documented in the lesson. The triads are built from your dromos by Dromos; nothing here is a transcription of Joe Pass."
    },
    {
      id: "double-time-cell", category: "route", order: 62, title: "Double-time cell · down up down, sweep, big up, pull, down up",
      short: "Eight notes on two strings: three up the lower string, two on the upper and back, picked with one sweep and one pull-off. Moved by thirds so no note repeats.", layout: "box", sequence: "doubleCell", count: 0, subdivision: 4,
      variants: [{ id: "up-top", label: "Up by thirds · top pair" }, { id: "down-top", label: "Down by thirds · top pair" }, { id: "up-middle", label: "Up by thirds · middle pair" }],
      articulation: "picked-legato", sourceIds: ["marbin-speed", "pennanen"],
      theory: "It looks like everything is picked; it is not. Down, up, down on the lower string; the third downstroke sweeps on to the upper string; a big upstroke on the fifth note; a pull-off back; then down, up home. Two notes share one downstroke and one note is legato, which is where the speed comes from. Move the cell by thirds through the dromos: moved by steps, the last note of one cell is the first of the next. In hijaz the cell from the tonic is the sound Joe Pass plays over a dominant chord; in harmonic minor start it on the leading note.",
      evidence: "Rabin breaks down Joe Pass's double-time line as an eight-note cell on the D and G strings in harmonic minor: down, up, down, sweep, big up, pull, down, up. He warns that a small upstroke on the upper string leaves you late for the next downstroke, that the big upstroke must not snap the string, and that moving the cell by steps repeats a note, so move it by thirds. Pennanen documents glide strokes and legato in bouzouki playing.",
      sourceLabel: "Marbin, Speed Practice For Jazz Guitar (YouTube, professional, jazz import)", sourceHref: "https://www.youtube.com/watch?v=8C56xRK2SB4",
      steps: ["Slow, one cell: say the strokes. Down, up, down, sweep, big up, pull, down, up. The strip flags the sweep, the wide up and the pull-off.", "Move it up by thirds through the dromos and back. Each cell is one hand position; the hand moves between cells.", "Descend on the same pair, then take it to the middle pair. Then put it over the rhythm: eighths, then the double-time cell, then eighths again."],
      listen: "The pull-off speaks on time without a pick, the sweep sounds like two notes, not a strum, and the big upstroke is bigger, not louder.",
      pass: "Self-scored: the cell up and back by thirds with every pull-off on time, at a tempo where the eighths before it feel slow.",
      boundary: "The cell's stroke grammar and the move-by-thirds rule come from the lesson. The notes are generated from your dromos and tuning; the hijaz and harmonic-minor placements are Dromos's reading of the same cell, not a transcription."
    },
    {
      id: "six-note-cell", category: "route", order: 63, title: "Six-note cell · four picks and two pull-offs",
      short: "Down on the lower string, down, up, down on the upper, then two pull-offs: six notes for four picks, and the pull-offs are when the pick travels home.", layout: "box", sequence: "sixCell", count: 0, subdivision: 3,
      variants: [{ id: "up-top", label: "Up by thirds · top pair" }, { id: "down-top", label: "Down by thirds · top pair" }, { id: "up-middle", label: "Up by thirds · middle pair" }],
      articulation: "picked-legato", sourceIds: ["marbin-speed", "pennanen"],
      theory: "Four picks per six notes: down on the lower string, down on the upper, up, down, then two pull-offs back down the upper string. The trick is in the pull-offs: after the last downstroke the pick has two notes of time to get back to the lower string, so the next cell starts from rest. Moved by thirds through the dromos it becomes a sequence; it also works on a chromatic cell.",
      evidence: "Rabin's six-note pattern: down on one string, down on the adjacent string, up, down, then two pull-offs, four picks per six notes, with the instruction to use the time of the pull-offs to bring the pick back to the starting point, moved through C major and through a chromatic pattern. Pennanen documents legato ornaments in bouzouki playing.",
      sourceLabel: "Marbin, Speed Practice For Jazz Guitar (YouTube, professional, jazz import)", sourceHref: "https://www.youtube.com/watch?v=8C56xRK2SB4",
      steps: ["One cell slowly: down, down, up, down, pull, pull. Count six.", "On the fourth note start moving the pick back; arrive at the lower string during the second pull-off.", "Move the cell by thirds through the dromos and back; then descend; then the middle pair."],
      listen: "The two pull-offs are as even as the picked notes, and the first note of the next cell is never late.",
      pass: "Self-scored: the cell by thirds up and back with the pick arriving early every time, in two dromoi.",
      boundary: "The grammar and the pick-back cue come from the lesson; the notes are generated from your dromos and tuning."
    },
    {
      id: "changes-etude", category: "arpeggio", order: 50, title: "Changes etude · nearest chord tone, straight eighths",
      short: "Eighth notes through the progression using only chord tones in one hand position: at every change, step to the nearest tone of the next chord, never jump.", layout: "box", sequence: "line", builder: "etude", count: 0, subdivision: 2,
      variants: [{ id: "triads", label: "Triads" }, { id: "written", label: "The progression's own chords" }],
      articulation: "picked-line", sourceIds: ["marbin-caged", "pagiatis-dromoi"],
      theory: "Straight eighths with no rhythm take the rhythm out of the picture so the harmony is exposed: you cannot stop, so every hole shows. Only chord tones, inside one area of the neck. At each change the line steps to the closest tone of the next chord, up or down, like a voice would, and never leaps. The chord strip shows which chord you are inside; the neck shows only its tones.",
      evidence: "Dani Rabin (Marbin, with Pow Music) describes Joe Pass's eighth-note etudes through the changes and his own first layer over any progression: see the root motion in one area, add the chords, then play the chords as lines, taking the nearest note at each change. Pagiatis lists the chords of each dromos.",
      sourceLabel: "Marbin with Pow Music, CAGED masterclass (YouTube, professional, jazz import)", sourceHref: "https://www.youtube.com/watch?v=_emqqJv2hVI",
      steps: ["Triads first: one hand position, eighth notes, chord tones only. Say the chord name as it changes.", "At each change the strip shows the next chord's first note: the nearest tone up or down. Do not reset to a root.", "Switch to the progression's own chords (the sevenths), then move the hand position and do the whole thing in a new area."],
      listen: "No gap at the changes and no leap: the line sounds like one voice walking through the chords.",
      pass: "Self-scored: three loops of the progression without a stop, in two hand positions.",
      boundary: "The method (chord tones as lines, nearest note at each change) is documented in the lesson; the notes are generated from your dromos, progression and tuning."
    },
    {
      id: "wrap-the-change", category: "arpeggio", order: 54, title: "Wrap the change · seventh cells that lean into the next chord",
      short: "Eighth notes on the seventh chord of each bar in one area of the neck. The last four notes of a chord turn so the last one sits next to the coming chord, and the new chord lands on the one.", layout: "box", sequence: "line", builder: "wrapChange", count: 0, subdivision: 2,
      articulation: "picked-line", sourceIds: ["billy-beato", "billy-playback-practice", "pagiatis-dromoi"],
      theory: "Billy Strings says learning Donna Lee was the first time his notes wrapped around the chord changes, and that he then learned the seventh-chord arpeggios up and down the neck. Here every chord takes the dromos's own seventh (the dominant seventh on V in harmonic minor, the ♭II major seventh in hijaz). The line walks its four tones and, before the bar line, turns so the last note is a step from the next chord: C♯ into D, G into F. The next chord starts on that tone, marked on the one.",
      evidence: "Billy on the Rick Beato show and on Playback with his teacher Robb Cappelletto: Donna Lee, seventh-chord arpeggios up and down the neck, lines that wrap around the changes instead of circling one key.",
      sourceLabel: "Billy Strings with Rick Beato + Playback (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=mlzuPGQNahc",
      steps: ["Say the progression once. Then eighth notes, down on the beat, chord tones only, in one area.", "Watch the strip in the last beat of each chord: the line turns toward the next chord. Land its marked tone on the one.", "Change the dromos: in harmonic minor hear the A7 lean into Dm; in hijaz hear D7 and E♭ trade one note."],
      listen: "One voice walking through the changes, never a restart from the root.",
      pass: "Self-scored: three loops of the progression with every change landed on the one, in two dromoi.",
      boundary: "The method is from the interview; the notes are generated from your dromos, progression and tuning by Dromos, not copied from Billy's playing."
    },
    {
      id: "same-lick-next-chord", category: "arpeggio", order: 53, title: "Same lick, next chord · move only what must move",
      short: "One four-note lick on the first chord. At every change the notes that belong to the new chord stay; only the others move, to the nearest note of the new chord. The moved notes are marked.", layout: "box", sequence: "line", builder: "sameLick", count: 0, subdivision: 2,
      articulation: "picked-line", sourceIds: ["billy-playback-fishscale", "pagiatis-dromoi"],
      theory: "On Fishscale, Billy and his teacher talk about keeping one thread: at a change, keep the position and the lick, and change only the notes that clash, instead of moving the hand to the new root and starting again. The ear then hears one idea bending through the harmony. In harmonic minor a Dm lick becomes A7 by moving D to C♯ and F to E; in hijaz, D7 to E♭ moves F♯ to G and A to B♭.",
      evidence: "Playback, Fishscale episode: same position equals one thread; jumping to the root at each change resets the line; Billy makes the same point about Bye Bye Blues.",
      sourceLabel: "Playback · Fishscale with Billy Strings (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=qIHAxGvIwsg",
      steps: ["Learn the lick on the first chord: four notes, down on the beat.", "At each change keep the held notes and move only the marked ones, by the smallest step.", "Say which note moved and why: it was not in the new chord."],
      listen: "The same shape every bar, two notes held and one or two bending into the new chord.",
      pass: "Self-scored: three loops of the progression naming every moved note, in two dromoi.",
      boundary: "The method is from the interview; the notes are generated from your dromos, progression and tuning by Dromos, not copied from Billy's playing."
    },
    {
      id: "triads-in-position", category: "arpeggio", order: 48, title: "Triads of the dromos in one position",
      short: "The hand stays in one place and the chords climb: a triad on every note of the dromos, up and back. The strip names each chord as it starts.", layout: "box", sequence: "spread", builder: "positionTriads", count: 0, subdivision: 3,
      variants: [{ id: "climb", label: "Up each chord going up, down each coming back" }, { id: "alternate", label: "Up one, down the next" }, { id: "fall", label: "Down each chord going up" }],
      articulation: "picked-line", sourceIds: ["trigas-method", "pagiatis-dromoi", "mayer-dead-practice"],
      theory: "Every note of the dromos is the root of a chord made from the dromos's own notes: the root, the note two steps above it, and the note two steps above that. Playing them one after another in one hand position puts every chord of the key under the fingers at once. This is the map the rest of this group reads from: a line can only say a chord when the hand already knows where that chord sits.",
      evidence: "Trigas's method places arpeggios inside the bouzouki curriculum, and Pagiatis lists the main and secondary chords of each dromos. John Mayer describes a riff as part of a scale and the scale as part of a chord shape in one area of the neck.",
      sourceLabel: "Trigas method overview + Pagiatis foreword", sourceHref: TRIGAS,
      steps: ["Triplets, one chord per click. Say the chord name as each one starts.", "Keep the hand still: every chord is inside the same five or six frets.", "Switch to Up one, down the next, then move the hand position and change the dromos."],
      listen: "Three even notes per chord, and the chord names coming without a pause.",
      pass: "Self-scored: up and back in two hand positions with every chord named aloud, in each of the five dromoi.",
      boundary: "Building a triad on every degree is a theory map made by Dromos. Greek accompaniment uses only some of these chords; the diminished and augmented ones are colours for a solo line, not chords to strum."
    },
    {
      id: "chord-places", category: "arpeggio", order: 49, title: "Every chord in three places",
      short: "Each chord of the progression three times up the neck, then the next chord from where the hand already is.", layout: "horizontal", sequence: "spread", builder: "chordPlaces", count: 0, subdivision: 3,
      variants: [{ id: "top", label: "Top three courses" }, { id: "middle", label: "Next three down", minCourses: 4 }],
      articulation: "picked-line", sourceIds: ["mayer-dead-practice", "polykandriotis-method", "pagiatis-dromoi"],
      theory: "A chord is not one shape. It sits in three places on any three courses: root at the bottom, third at the bottom, fifth at the bottom. Mayer plays each chord of a song in several places as it comes round, so that wherever his hand is when the chord changes, the next chord is already under it. The drill walks the first chord up, then brings the next one down from where the hand ended.",
      evidence: "In his practice stream John Mayer plays D in several places, then E in several places, and names two main places for the F sharp minor: as many inversions as he can, to show all the places the line can go. The Polykandriotis method organises chords into three neck positions.",
      sourceLabel: "John Mayer practising Dead and Company songs (YouTube, fan upload of his live stream)", sourceHref: "https://www.youtube.com/watch?v=3UQqVHrkpxM",
      steps: ["Triplets, one shape per click. Say the chord, then the place: low, middle, high.", "When the chord changes, do not go back to the nut: the new chord starts where the hand is.", "Change the progression, then the dromos. On four courses or guitar, try the next three down."],
      listen: "The same chord heard three times, higher each time, and no gap at the change.",
      pass: "Self-scored: three loops of the progression with every shape found on time, in two dromoi.",
      boundary: "The method is from the stream; the shapes are generated by Dromos from your progression and tuning, not copied from what he plays."
    },
    {
      id: "one-course-changes", category: "arpeggio", order: 51, title: "The changes on one course",
      short: "The chord tones of the progression along a single course: at every change, the nearest note of the new chord on the same course.", layout: "horizontal", sequence: "line", builder: "oneCourseChanges", count: 0, subdivision: 2,
      variants: [{ id: "top", label: "Melody course" }, { id: "second", label: "Second course" }],
      articulation: "picked-line", sourceIds: ["mayer-dead-practice", "pennanen", "pagiatis-dromoi"],
      theory: "On one course there is no shape to lean on. The only way to follow the chords is to know which frets belong to each one, so this is the hardest test of whether you know the chords or only their shapes. It is also how the bouzouki sings: the melody lives along the top course.",
      evidence: "John Mayer says you should ideally be able to play the changes on one string and make it interesting. Pennanen documents the traditional bouzouki layout as horizontal, along the course.",
      sourceLabel: "John Mayer practising Dead and Company songs (YouTube, fan upload of his live stream)", sourceHref: "https://www.youtube.com/watch?v=3UQqVHrkpxM",
      steps: ["Eighth notes on one course, chord tones only. Say the chord as it changes.", "At each change take the nearest note of the new chord. Do not jump back to its root.", "Then make it interesting: slide into a note, repeat one, leave one out. The click and the chords stay."],
      listen: "The chord changes heard in a single line with nothing under it.",
      pass: "Self-scored: three loops of the progression on the melody course without a stop, in two dromoi.",
      boundary: "The idea is from the stream and the horizontal layout is documented; the notes are generated by Dromos from your dromos, progression and tuning."
    },
    {
      id: "frame-moves", category: "arpeggio", order: 52, title: "Five notes that move with the chord",
      short: "A five-note frame for each chord in one hand position. The frame changes when the chord does; the notes two chords share are marked, and the line sits on one of them through the change.", layout: "box", sequence: "line", builder: "frameMoves", count: 0, subdivision: 2,
      variants: [{ id: "dromos", label: "Frame from the dromos" }, { id: "plain", label: "Plain pentatonic, as in the stream" }],
      articulation: "picked-line", sourceIds: ["mayer-dead-practice", "pagiatis-dromoi"],
      theory: "Mayer's easiest way in: move the five-note scale when the chord moves, without moving the hand. Each chord gets its triad plus two neighbours. Two chords next to each other share some of those notes, and those shared notes are why one scale can sound right over both. Here the neighbours come from the dromos, so in hijaz the frame keeps the hijaz colour. On a major chord in a major dromos the frame is the ordinary major pentatonic.",
      evidence: "John Mayer shows B pentatonic to E pentatonic without moving the hand, and says B sounds good over both chords because the ear finds the notes they share.",
      sourceLabel: "John Mayer practising Dead and Company songs (YouTube, fan upload of his live stream)", sourceHref: "https://www.youtube.com/watch?v=3UQqVHrkpxM",
      steps: ["Eighth notes up and down the five notes of each chord. The hand does not move when the chord does.", "The cue names the notes the next chord shares. The last note before each change is one of them: stay on it.", "Switch to Plain pentatonic and hear which notes leave the dromos. Then pick your own notes from each frame."],
      listen: "The colour changing with the chord while the hand stays where it is.",
      pass: "Self-scored: three loops with every change crossed on a shared note, in two hand positions.",
      boundary: "Moving a five-note scale with the chord is from the stream. The frame built from the dromos is a Dromos choice, not his: he plays the plain pentatonic, which is the second option."
    },
    {
      id: "leap-the-change", category: "arpeggio", order: 56, title: "Leap and turn back",
      short: "Chord tones through the progression with one wide leap in every bar, then steps back the other way.", layout: "box", sequence: "line", builder: "leapChange", count: 0, subdivision: 2,
      variants: [{ id: "one", label: "One leap in every bar" }, { id: "two", label: "Two leaps in every bar" }],
      articulation: "picked-line", sourceIds: ["mayer-dead-practice", "leavitt-method", "pagiatis-dromoi"],
      theory: "A line that only steps follows a pattern the ear can predict. Mayer calls the wide jump a scene change: a leap of a sixth or more, often over a course, and then a quick turn back the other way. The leap lands on a chord tone, so it still says the chord. For the picking hand it is a crossing with no ladder to climb.",
      evidence: "John Mayer describes non-linear jumps, string skipping and large interval leaps as where he is trying to get to, against lines that move by step, and a quick U-turn after them. Leavitt assigns string-skip etudes with the picking written out.",
      sourceLabel: "John Mayer practising Dead and Company songs (YouTube, fan upload of his live stream)", sourceHref: "https://www.youtube.com/watch?v=3UQqVHrkpxM",
      steps: ["Eighth notes on chord tones, strict down, up. The marked note is the leap: look at where it lands before you play it.", "After the leap the line turns back. Keep the leap note as loud as the notes around it.", "Two leaps in every bar, then a new hand position."],
      listen: "The leap as loud and as on time as a step, and the chord still clear after it.",
      pass: "Self-scored: three loops with every leap landing on time, in two hand positions.",
      boundary: "The idea is from the stream; where the leaps fall and which notes they land on are generated by Dromos, not copied from his playing."
    },
    {
      id: "say-the-changes", category: "arpeggio", order: 57, title: "One line that says the chords",
      short: "A chord tone on every count and the dromos between the counts. Play it with the chords under it, then with the chords gone: the line has to say them alone.", layout: "box", sequence: "line", builder: "sayChanges", count: 0, subdivision: 2,
      variants: [{ id: "swap", label: "Chords on every other loop" }, { id: "with", label: "Chords under every loop" }, { id: "alone", label: "Line alone" }],
      articulation: "picked-line", sourceIds: ["mayer-dead-practice", "marbin-caged", "pagiatis-dromoi"],
      theory: "This is where the group has been going. With a chord tone on each count the ear hears the chord from the line alone; the dromos notes between the counts stop it sounding like an exercise. At each change the line lands on the new chord's nearest note, its third when the third is a step away. With the chords on every other loop you hear the answer, then have to give it yourself.",
      evidence: "John Mayer says he practises lead lines that suggest the chords without playing them, and plays the same line with the chords taken out from under it. He also warns against being too literal about the changes.",
      sourceLabel: "John Mayer practising Dead and Company songs (YouTube, fan upload of his live stream)", sourceHref: "https://www.youtube.com/watch?v=3UQqVHrkpxM",
      steps: ["Chords on every other loop: play the line with the piano chords, then keep the same line when they drop out.", "Line alone. Record a take and listen back: can you hear where each chord changes?", "Leave the written line. Keep a chord tone on the counts and choose the notes between them yourself."],
      listen: "On the loops with no chords, the changes still heard in the line.",
      pass: "Self-scored: a recorded take of the line alone in which a listener can say where every chord changes.",
      boundary: "The practice method is from the stream; the line is generated by Dromos from your dromos and progression, not copied from his playing. The piano chords are a plain strum on each chord's first count."
    },
    {
      id: "arrive-early", category: "arpeggio", order: 55, title: "Arrive early · the next chord before the band",
      short: "Eighth notes on chord tones; the last two notes before every change already belong to the next chord, so the line seems to pull the band forward.", layout: "box", sequence: "line", builder: "arriveEarly", count: 0, subdivision: 2,
      articulation: "picked-line", sourceIds: ["billy-playback-fishscale", "pagiatis-dromoi"],
      theory: "Billy's teacher describes foreshadowing the coming chord: tease its sound just before it arrives and you seem to get there first, as if the band followed your line. In a zeibekiko or hasapiko solo the bouzouki often states the next chord's leading tone before the change; this drill does it on purpose. The early notes are marked.",
      evidence: "Playback, Fishscale episode: foreshadow the next chord so the arrival sounds early; the points where one chord becomes the next matter most.",
      sourceLabel: "Playback · Fishscale with Billy Strings (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=qIHAxGvIwsg",
      steps: ["Eighth notes on chord tones, down on the beat.", "On the last beat before each change, play the two marked notes: they are already the next chord.", "Lean on the second early note and let the change land softly."],
      listen: "The change heard a moment before the bass gets there.",
      pass: "Self-scored: three loops with every early pair on time, in two dromoi.",
      boundary: "The method is from the interview; the notes are generated from your dromos, progression and tuning by Dromos, not copied from Billy's playing."
    },
    {
      id: "ninth-arpeggios", category: "arpeggio", order: 38, title: "Ninth arpeggios · directional picking (the Escanaba exercise)",
      short: "1-3-5-7-9 up and 7-5-3 down on every degree of the dromos, the hand moving up the neck. Down when the next note is on a higher string, up when it is on a lower one, a hammer or pull when it stays on the string.", layout: "box", sequence: "spread", builder: "ninthArps", count: 0, subdivision: 2,
      variants: [{ id: "directional", label: "One octave · directional picking" }, { id: "escanaba", label: "Two octaves · strict alternate (the Escanaba shape)" }],
      articulation: "picked-legato", sourceIds: ["sonora-billy-habits", "billy-playback-practice", "brom-escanaba", "pagiatis-dromoi"],
      theory: "Billy says the main riff of Escanaba came straight from an exercise his teacher gave him: diatonic arpeggios, picked or swept, that work all over the neck; the interviewer calls them ninth arpeggios with directional picking. On every degree of the dromos they show its colour: in hijaz the I chord is D F♯ A C E♭, the dominant with a ♭9; on V in harmonic minor it is A C♯ E G B♭. The pick follows the strings: a small sweep up, a small sweep back.",
      evidence: "Billy in the Sonora interview and on Playback: ninth arpeggios, directional picking, diatonic, all over the neck, the source of the Escanaba riff. B-RoM's tab of Billy's Instagram take shows the riff as a two-octave minor-ninth arpeggio in sixteenths, alternate picked. The drill builds that shape on every degree of your dromos; the tab's notes are not copied.",
      sourceLabel: "Sonora Guitar Intensive · Billy Strings' practice habits (YouTube, professional)", sourceHref: "https://www.youtube.com/watch?v=yLbnfEOsnEg",
      steps: ["Two notes per click. Up 1-3-5-7-9 with downstrokes (a hammer where two notes share a string), back 7-5-3 with upstrokes.", "Let the pick fall through the strings; do not strum. The 9 is the turn.", "Then the two-octave Escanaba shape at four notes per click, strict down, up, as B-RoM's tab of Billy's take picks it. Change the dromos and listen for the ♭9 in hijaz and ousak."],
      listen: "A smooth ripple up and back, every note separate, no strum sound.",
      pass: "Self-scored: up the dromos and back at one tempo with every note sounding, in two dromoi.",
      boundary: "The method is from the interview; the notes are generated from your dromos, progression and tuning by Dromos, not copied from Billy's playing."
    },
    {
      id: "tension-home", category: "arpeggio", order: 43, title: "Tension and home · four notes each",
      short: "Four notes of the home chord, four notes of the leading-note diminished built on the tonic's 2, 4, ♭6 and 7, climbing and back. Say the intervals aloud.", layout: "box", sequence: "line", builder: "tensionHome", count: 0, subdivision: 2,
      articulation: "picked-line", sourceIds: ["marbin-painful", "marbin-diminished", "pagiatis-dromoi"],
      theory: "Horn players play four or five notes of an arpeggio, not two octaves. So: four notes of home (the tonic chord with its 6th or 7th), then four notes of tension (the diminished seventh on 2, 4, ♭6 and 7 of the tonic, which is the dominant without its root), then home again a shape higher. Keep every interval named from the tonic, including the tension notes: they belong to where you are going, not to where you are. In harmonic minor this is the leading-note diminished into the tonic minor, a sound laiko players use constantly.",
      evidence: "Rabin's Barry Harris lesson: stop practising two-octave arpeggios, play four-note chunks saying the intervals aloud, and alternate them with the diminished built on the target's 2, 4, ♭6 and 7, thinking from where you are going. His diminished lesson adds that the dominant's moving notes are 3, 5, ♭7 and ♭9, so the rootless dominant is that diminished. Pagiatis lists the main and secondary chords of each dromos.",
      sourceLabel: "Marbin, The Painful Practice + Diminished Explained (YouTube, professional, jazz import)", sourceHref: "https://www.youtube.com/watch?v=omjeZgrwJgA",
      steps: ["Home: say 1 3 5 6 (or 1 ♭3 5 ♭7) as you play the four notes. Tension: say 7 2 4 ♭6 from the tonic, not from the diminished's own root.", "Follow the strip up: home, tension, home, tension, and back down. Each four-note chunk is one hand shape.", "Change the dromos: in major the home is the six chord, in minor and ousak the minor seventh, in hijaz the dominant seventh. The tension chord stays the same four notes."],
      listen: "Four even notes per chunk, and the tension chunk pulling into the next home chunk rather than sitting on its own.",
      pass: "Self-scored: the climb and return with every interval said aloud, in major and harmonic minor.",
      boundary: "The four-note chunking, the tension set and the intervallic thinking are documented in the lessons. The placement on your instrument and the per-dromos home chord are Dromos design; in ousak and hijaz the tension chord borrows the leading note, which the drill text says."
    },
    {
      id: "articulation-cells", category: "phrase", order: 76, title: "Articulation cells · two picks, two slurs",
      short: "Four scale notes across two strings, one on the first and three on the second: pick, pick, pull, pull going down; pick, pick, hammer, hammer coming up.", layout: "box", sequence: "artic", builder: "artic", count: 0, subdivision: 4,
      variants: [{ id: "top", label: "Top pair" }, { id: "middle", label: "Middle pair" }],
      articulation: "picked-legato", sourceIds: ["marbin-articulation", "pennanen"],
      theory: "Horn players tongue some notes and slur others, which puts a second layer of rhythm inside the line. On a pick: four-note cells with two attacks. Down the neck: a pick on the first string, then pick, pull, pull on the next. Up: pick, then pick, hammer, hammer. The second attack falls just before the beat, so lean on it; the slurs fall on the beat and after it. The cells connect through the whole dromos.",
      evidence: "Rabin's articulation lesson builds the Cannonball Adderley accent pattern from four-note groups with two attacks: down, pull, pull on one string, then up, down, pull, pull, with the accent on the attack before the beat; the scale version splits the mode three and one per string (down, up, pull, pull descending; down, down, hammer, hammer ascending) and connects the chunks through the mode. Pennanen documents legato ornaments in bouzouki playing.",
      sourceLabel: "Marbin, Jazz Articulation (YouTube, professional, jazz import)", sourceHref: "https://www.youtube.com/watch?v=eMvlkJY0xSY",
      steps: ["One cell slowly: pick, pick, pull, pull. Count four; the slurs must be as even as the picks.", "Connect the cells down the dromos on the top pair, then back up with hammers.", "Lean on the second attack and let the slurred notes sit on the beat. Then the middle pair."],
      listen: "Two attacks and two slurred notes per cell, all four the same length; the lean before the beat gives the line its forward push.",
      pass: "Self-scored: down and up through the dromos with every slur on time, in two dromoi.",
      boundary: "The cell grammar is documented in the lesson; the notes are generated from your dromos and tuning."
    },
    {
      id: "enclosure-cells", category: "phrase", order: 77, title: "Enclosures around the triad",
      short: "Circle each tone of the tonic triad: the scale note above, the half step below, then the target on the beat. Then the bebop version with a chromatic neighbour.", layout: "box", sequence: "offsetLine", builder: "enclosures", count: 0, subdivision: 3,
      variants: [{ id: "na", label: "Neighbour, approach, target" }, { id: "an", label: "Approach, neighbour, target" }, { id: "bebop", label: "Bebop: approach, neighbour, chromatic, target" }],
      articulation: "picked-line", sourceIds: ["marbin-enclosures", "pagiatis-dromoi"],
      theory: "An enclosure draws a circle around a chord tone: the neighbour is the next note of the dromos above it, the approach is the half step below it, and the target lands on the beat. Where the dromos has a half step above a tone (the tonic and third in hijaz, the third and seventh in major) the neighbour is a half step. The bebop version adds a chromatic neighbour, tucked in so it is never exposed. The line starts after the beat so every target falls on one.",
      evidence: "Rabin's bebop lesson defines the enclosure as neighbour harmony above, approach a half step below, then the target, in both orders; adds the chromatic neighbour for the bebop enclosure (approach, neighbour, chromatic, target) and a chromatic pickup in front; and insists on the displacement that keeps the targets on the beat. Pagiatis lists the chords of each dromos that the targets come from.",
      sourceLabel: "Marbin, The #1 Bebop Guitar Concept (YouTube, professional, jazz import)", sourceHref: "https://www.youtube.com/watch?v=8VBzpzCqb1s",
      steps: ["Neighbour, approach, target in triplets: the target is the accented note on the beat. Say the chord tone you are circling.", "Flip the order. Then the bebop cell in 16ths: approach, neighbour, chromatic, target.", "Change the dromos and listen to which neighbours become half steps."],
      listen: "The target speaks on the beat every time and the chromatic note is tucked inside, never the loudest note.",
      pass: "Self-scored: all three cells around every triad tone, up and back, with the targets on the beat.",
      boundary: "The enclosure grammar is documented in the lesson; the targets and neighbours are generated from your dromos and tuning. Jazz import, labelled as such."
    },
    {
      id: "passing-tone-scale", category: "phrase", order: 78, title: "Passing-tone scale · chord tones on the beats",
      short: "The dromos with one extra note so its chord tones land on the beats in eighth notes: the ♭6 in major, the major 7 in minor, ousak and hijaz, the ♭7 in harmonic minor.", layout: "box", sequence: "line", builder: "passing", count: 0, subdivision: 2,
      variants: [{ id: "root", label: "From the root" }, { id: "third", label: "From the 3rd" }, { id: "fifth", label: "From the 5th" }],
      articulation: "picked-line", sourceIds: ["marbin-passing", "pagiatis-dromoi"],
      theory: "Seven notes in eighths put a different chord tone on the beat every bar. Add one passing note and the chord tones line up: in major add the ♭6 and the six chord sits on the beats; in a scale with a ♭7 add the major 7 and the seventh chord sits on the beats, which in hijaz is the dominant seventh and in minor and ousak the minor seventh; harmonic minor already has the 7, so the ♭7 is the passing note. The strip marks the chord tones; they fall on the counts.",
      evidence: "Rabin's passing-tone lesson: any mode with a major 6 takes the ♭6 to put the six chord on strong beats; any mode with a ♭7 takes the major 7 to put the seventh chord on strong beats; weak beats lead to strong ones (forward motion), and every harmony owns the eighth note before it. Pagiatis lists the chords of each dromos.",
      sourceLabel: "Marbin, Bebop Scales BAD, Passing Tone Scales GOOD (YouTube, professional, jazz import)", sourceHref: "https://www.youtube.com/watch?v=EHjKEDir4wE",
      steps: ["From the root, down an octave and back up in eighths. Watch the marked chord tones land on the counts.", "Start from the 3rd, then from the 5th: the alignment holds because the cycle is eight notes.", "Change the dromos: in hijaz you hear the dominant seventh on the beats; in major the six chord."],
      listen: "Every count carries a chord tone; the passing note is never on a count.",
      pass: "Self-scored: from the root, 3rd and 5th in all five dromoi with the chord tones on the counts.",
      boundary: "The rule and its reasoning are documented in the lesson (a jazz import); choosing the passing note per dromos and placing the line on your instrument are Dromos design."
    },
    {
      id: "rhythm-comp", category: "time", order: 70, title: "Rhythm comp",
      short: "Bass, strum, and chop patterns that drive the chords in each Greek rhythm - voiced for your instrument.", layout: "box", sequence: "comp", count: 0,
      articulation: "picked-line", sourceIds: ["mystakidis-laiki-kithara", "krikonis-skarvelis", "bolder-greek-drums", "pafranidis-sample"],
      theory: "Accompaniment is the right hand keeping the dance: the bass marks where each group begins, strums and chops fill between, and the chord changes land on the bar line. Downstrokes take the strong steps and upstrokes the weak ones (the thesi convention). On guitar the app voices full chord shapes; on bouzouki and laouto it uses compact four-note or triad grips, so every pattern works on any instrument.",
      evidence: "The patterns are transcribed from a Greek laiko guitar method (Mystakidis, which also notes downstrokes are generally preferred), an Aristotle University thesis on Skarvelis's rebetiko guitar (Krikonis), and Bolder's Greek dance-rhythm drum grids; Greek methods couple the strong beat with the downstroke (thesi/arsi - Pafranidis). Each pattern shows its own sources below its name; the skeletons are the Comp page's trainer anchors. No source documents a skiladiko-specific pattern.",
      sourceLabel: "Thesi convention + per-pattern sources", sourceHref: "https://fagottobooks.gr/blog/wp-content/uploads/2020/04/trixordo-sample.pdf",
      steps: ["Pick a rhythm and a pattern; play it on one chord until the bass, strums, and chops sit inside the click.", "Turn on the progression: change the chord exactly on the bar line without breaking the right hand.", "Raise the tempo one level only when the pattern feels like a dancer could follow it."],
      listen: "The bass and the bar line: the dance has to be readable from your right hand alone.",
      pass: "Self-scored: three clean loops of the progression at the current level, with every chord change landing on the downbeat.",
      boundary: "The step grids are Dromos transcriptions of the documented or skeleton patterns into one notation; they are not copied from a method and not a claim about any one recording."
    },
    {
      id: "phrase-workbench", category: "route", order: 87, title: "Phrase workbench",
      short: "Any cell, any direction, anywhere on the neck - driven by the picking pattern and rhythm you choose.", layout: "box", sequence: "workbench", count: 0,
      articulation: "picked-line", sourceIds: ["avlonitis-101", "karantinis-lessons", "pafranidis-sample", "skamnelos-review", "leavitt-method"],
      theory: "A phrase is a small cell carried through the scale. Choose the cell, the direction, where on the neck it lives, and how the right hand drives it: the line spans the whole route, closes on itself, and loops with no dead air. 'Downstroke on every rhythm group' applies the Greek thesi convention - the strong beat takes the downstroke - so when a group holds an odd number of notes the next group starts with a double down. Gear shifts, accent walks, bursts, and tremolo landings are Dromos practice design around one unchanged click.",
      evidence: "Sequenced scale cells and skips are declared study families (Avlonitis dexterity collection; Leavitt string-skip etudes, an import); mode positions across the neck are a Karantinis lesson topic; Greek methods couple the strong beat with the downstroke (thesi/arsi - Pafranidis sample, Skamnelos review). Every combination here is generated.",
      sourceLabel: "Avlonitis dexterity + Karantinis positions + the thesi convention", sourceHref: "https://fagottobooks.gr/en/1037-4_979-0-801151-59-9.html",
      steps: ["Tap a preset, or build one: the cell, the direction, where on the neck, and the picking pattern.", "Loop it where every note is even and the landing rings to the bar line; say the cell's first degree each time you pass it.", "Change ONE setting - start degree, route, or direction - and loop again: the phrase should feel the same wherever it lives."],
      listen: "The turn-arounds and the shifts: the pulse must not bend where the direction or the hand position changes.",
      pass: "Self-scored: three clean loops, then the same cell from a different start degree and route without stopping to find it.",
      boundary: "The workbench is a Dromos generation: it combines sourced study families into lines you choose, and no combination is a copied exercise or a claim about a specific performer."
    }
  ];

  EXERCISES.sort((left, right) => left.order - right.order);

  function byId(id) {
    return EXERCISES.find((exercise) => exercise.id === id) || EXERCISES[0];
  }

  function cloneNode(node) {
    return Object.assign({}, node, { note: Object.assign({}, node.note || {}) });
  }

  function repeatTo(nodes, count) {
    if (!nodes || !nodes.length) return [];
    return Array.from({ length: count }, (_, index) => cloneNode(nodes[index % nodes.length]));
  }

  // ---- Loop law (FR-76): a looping drill fills whole bars of its rhythm.
  // The engine used to pad a short phrase with SILENCE up to the bar line, so
  // the motion stopped every loop. The phrase now lands and its last note
  // rings to the bar line instead; the click never loses the hand.
  function fillToBars(events, subdivision, barBeats) {
    if (!events || !events.length) return events;
    const sub = Math.max(1, subdivision || 1);
    const bar = Math.max(1, barBeats || 1);
    const beats = events.reduce((sum, event) => sum + (event.durMult > 0 ? event.durMult : 1), 0) / sub;
    const rest = Math.ceil(beats / bar - 1e-9) * bar - beats;
    if (rest > 1e-6) {
      const last = events[events.length - 1];
      last.durMult = (last.durMult > 0 ? last.durMult : 1) + rest * sub;
      last.hold = +rest.toFixed(3);
    }
    return events;
  }

  // ---- Phrase workbench (FR-76): cell x direction x route x picking. The
  // app supplies the route's pitch pool (ascending, placed on the neck); the
  // library sequences it and drives it with a right-hand pattern.
  const WORKBENCH = {
    cells: [
      { id: "scale", label: "Scale run" },
      { id: "threes", label: "Groups of 3" },
      { id: "fours", label: "Groups of 4" },
      { id: "thirds", label: "Thirds" },
      { id: "triads", label: "Triad on each note" },
      { id: "turns", label: "Turn around each note" }
    ],
    directions: [
      { id: "upback", label: "Up and back" },
      { id: "downback", label: "Down and back" },
      { id: "up", label: "Up only" },
      { id: "down", label: "Down only" }
    ],
    routes: [
      { id: "position", label: "In one position, across the strings" },
      { id: "diagonal", label: "Climb the neck across the strings" },
      { id: "top", label: "Along the top string" },
      { id: "middle", label: "Along a middle string" }
    ],
    patterns: [
      { id: "alternate", label: "Alternate down-up (ta-ka)" },
      { id: "thesi", label: "Downstroke on every rhythm group" },
      { id: "rhythm", label: "Accent the rhythm's groups" },
      { id: "gear", label: "Gear shift: 2, 3, 4, 3 per click" },
      { id: "accentwalk", label: "Accent walk through the click" },
      { id: "burst", label: "Burst, then land" },
      { id: "tremolo", label: "Tremolo each landing" }
    ],
    presets: [
      { id: "greek-run", label: "Greek run", cell: "fours", direction: "upback", route: "position", pattern: "thesi" },
      { id: "climb", label: "Climb the neck", cell: "threes", direction: "upback", route: "diagonal", pattern: "alternate" },
      { id: "one-string", label: "One-string shifts", cell: "scale", direction: "upback", route: "top", pattern: "alternate" },
      { id: "turns", label: "Ornament turns", cell: "turns", direction: "downback", route: "top", pattern: "alternate" },
      { id: "bursts", label: "Speed bursts", cell: "fours", direction: "upback", route: "position", pattern: "burst" },
      { id: "gears", label: "Gear shift", cell: "scale", direction: "upback", route: "position", pattern: "gear" },
      { id: "tsifteteli", label: "Tsifteteli 16ths", cell: "fours", direction: "upback", route: "position", pattern: "rhythm", rhythm: "tsifteteli", subdivision: 4 },
      { id: "zeibekiko", label: "Zeibekiko phrase", cell: "turns", direction: "downback", route: "diagonal", pattern: "thesi", rhythm: "zeibekiko", subdivision: 2 },
      { id: "serviko-crossing", label: "Hasaposerviko crossing", cell: "fours", direction: "upback", route: "position", pattern: "alternate", rhythm: "hasaposerviko", subdivision: 2 }
    ]
  };

  const CELL_SHAPES = { scale: [0], threes: [0, 1, 2], fours: [0, 1, 2, 3], thirds: [0, 2], triads: [0, 2, 4], turns: [1, 0, -1, 0] };

  function workbenchRun(size, cell, ascending) {
    const shape = CELL_SHAPES[cell] || CELL_SHAPES.scale;
    const low = Math.min.apply(null, shape);
    const high = Math.max.apply(null, shape);
    const place = (index) => ascending ? index : size - 1 - index;
    const out = [];
    for (let base = -low; base + high <= size - 1; base++) {
      shape.forEach((offset, k) => out.push({ i: place(base + offset), cellStart: cell === "scale" ? base % 4 === 0 : k === 0 }));
    }
    return out;
  }

  // Pool indices for a cell walked in a direction. Two-way directions are
  // CLOSED: the line ends one step from where it began, so the loop seam is
  // a step, never a leap back across the neck.
  function workbenchIndices(size, cell, direction) {
    if (!size || size < 2) return [];
    const up = workbenchRun(size, cell, true);
    const down = workbenchRun(size, cell, false);
    if (direction === "up") return up;
    if (direction === "down") return down;
    const first = direction === "downback" ? down : up;
    const second = direction === "downback" ? up : down;
    // A plain scale does not restate the turn-around note or the loop start;
    // cells do restate it (...6789 9876...), as players play them.
    if (cell === "scale" || !CELL_SHAPES[cell]) return first.concat(second.slice(1)).slice(0, -1);
    return first.concat(second);
  }

  function workbenchEvents(pool, settings, pulse, firstStroke, subdivision) {
    const s = Object.assign({ cell: "fours", direction: "upback", pattern: "alternate" }, settings || {});
    const sub = Math.max(1, subdivision || 1);
    const beats = pulse && pulse.length ? pulse : [{ first: true, group: 1, beat: 1 }];
    const barBeats = beats.length;
    const oneWay = s.direction === "up" || s.direction === "down";
    const startIndex = Math.max(0, Math.min(pool.length - 1, s.startIndex || 0));
    // One-way lines begin on the chosen degree by trimming the pool; two-way
    // lines are CYCLES, so they keep every note under the hand and rotate to
    // begin at the chosen degree's first cell on the way up.
    const source = oneWay && pool.length - startIndex >= 5 ? pool.slice(startIndex) : pool;
    let steps = workbenchIndices(source.length, s.cell, s.direction);
    if (!oneWay && startIndex > 0) {
      const half = steps.length / 2;
      const at = steps.findIndex((step, index) => index < half && step.i >= startIndex && (s.cell === "scale" || step.cellStart));
      if (at > 0) steps = steps.slice(at).concat(steps.slice(0, at));
      // A plain scale re-counts its groups of four from the new first note.
      if (s.cell === "scale") steps = steps.map((step, index) => ({ i: step.i, cellStart: index % 4 === 0 }));
    }
    const line = steps.map((step) => Object.assign(cloneNode(source[step.i]), { cellStart: step.cellStart }));
    if (!line.length) return [];
    const startDown = firstStroke !== "up";
    const strokeOf = (down) => down ? { stroke: "down", technique: "D" } : { stroke: "up", technique: "U" };
    const groupStartAt = (index, perClick) => index % perClick === 0 && !!beats[Math.floor(index / perClick) % barBeats].first;
    const numbered = (events) => events.map((event, index) => Object.assign(event, { order: index + 1 }));

    // Pass-based patterns replay the whole closed line once per pass; every
    // pass lands and rings to its bar line before the next gear.
    if (s.pattern === "gear" || s.pattern === "accentwalk") {
      const ordinal = ["the click", "the 2nd note", "the 3rd note", "the 4th note", "the 5th note", "the 6th note", "the 7th note", "the 8th note"];
      const passes = s.pattern === "gear"
        ? [2, 3, 4, 3].map((n) => ({ n, label: `${n} per click` }))
        : Array.from({ length: Math.max(2, sub) }, (_, k) => ({ n: Math.max(2, sub), at: k, label: `accent on ${ordinal[k]}` }));
      const out = [];
      passes.forEach((pass) => {
        const events = line.map((node, index) => Object.assign(cloneNode(node), strokeOf((index % 2 === 0) === startDown), {
          durMult: sub / pass.n,
          accent: pass.at == null ? index % pass.n === 0 : index % pass.n === pass.at,
          phrase: pass.label, passStart: index === 0
        }));
        out.push.apply(out, fillToBars(events, sub, barBeats));
      });
      return numbered(out);
    }
    if (s.pattern === "burst") {
      // One click of notes at full speed, then land and hold one click.
      const out = [];
      let count = 0;
      line.forEach((node) => {
        const landing = count === sub;
        out.push(Object.assign(cloneNode(node), { durMult: landing ? sub : 1, accent: count === 0, phrase: landing ? "land and hold" : "burst", landing }));
        count = landing ? 0 : count + 1;
      });
      out.forEach((event, index) => Object.assign(event, strokeOf((index % 2 === 0) === startDown)));
      return numbered(out);
    }
    if (s.pattern === "tremolo") {
      // Each cell's last note becomes a measured two-click tremolo landing.
      const out = [];
      line.forEach((node, index) => {
        const cellEnd = index === line.length - 1 || !!line[index + 1].cellStart;
        out.push(Object.assign(cloneNode(node), { accent: !!node.cellStart, phrase: "cell" }));
        if (cellEnd) {
          for (let k = 1; k < 2 * sub; k++) out.push(Object.assign(cloneNode(node), { accent: false, phrase: "tremolo landing", gesture: "tremolo" }));
        }
      });
      out.forEach((event, index) => Object.assign(event, strokeOf((index % 2 === 0) === startDown)));
      return numbered(out);
    }
    // Stream patterns: alternate, rhythm accents, thesi.
    let down = startDown;
    const out = line.map((node, index) => {
      const groupStart = groupStartAt(index, sub);
      let doubled = false;
      if (s.pattern === "thesi" && groupStart && !down) { down = true; doubled = index > 0; }
      const event = Object.assign(cloneNode(node), strokeOf(down), {
        accent: s.pattern === "alternate" ? !!node.cellStart : groupStart,
        phrase: doubled ? "double down: new group" : s.pattern === "alternate" ? (node.cellStart ? "cell" : "") : groupStart ? `group ${beats[Math.floor(index / sub) % barBeats].group}` : ""
      });
      down = !down;
      return event;
    });
    return numbered(out);
  }

  function workbenchLabel(settings) {
    const s = Object.assign({ cell: "fours", direction: "upback", route: "position", pattern: "alternate" }, settings || {});
    const find = (list, id) => (list.find((item) => item.id === id) || list[0]).label;
    return `${find(WORKBENCH.cells, s.cell)} · ${find(WORKBENCH.directions, s.direction).toLowerCase()} · ${find(WORKBENCH.routes, s.route).toLowerCase()} · ${find(WORKBENCH.patterns, s.pattern).toLowerCase()}`;
  }

  // A closed walk of `count` notes over the ascending part of a line: up to
  // a peak and back, so a one-bar loop never restarts with an octave leap.
  function zigzag(nodes, count) {
    if (!nodes.length) return [];
    let peak = 0;
    nodes.forEach((node, index) => { if ((node.midi || 0) > (nodes[peak].midi || 0)) peak = index; });
    const rise = nodes.slice(0, peak + 1);
    const top = Math.max(1, Math.min(rise.length - 1, Math.floor(count / 2)));
    return Array.from({ length: count }, (_, k) => {
      const step = k % (2 * top);
      return cloneNode(rise[step <= top ? step : 2 * top - step]);
    });
  }

  // ---- Rhythm comp (FR-77): right-hand accompaniment patterns over the
  // progression, voiced for whatever instrument is selected. Step grammar:
  // B bass (chord root, picked down) · b alternate bass (chord fifth) ·
  // D downstroke strum · U upstroke strum · X muted chop · - let it ring.
  // `stepsPerUnit` is relative to the rhythm's pulse unit (the click).
  const COMP_PATTERNS = [
    // Skeletons: the Comp page's existing level-2 anchors, one per rhythm.
    { rhythm: "zeibekiko", id: "zeib-skeleton", name: "Skeleton: bass and chord anchors", style: "general", stepsPerUnit: 1, steps: "B-D-B-D--", cue: "Bass and chord on 1, 3, 5, 7; leave the 8-9 tail open so the last group breathes.", status: "skeleton" },
    { rhythm: "kalamatianos", id: "kal-skeleton", name: "Skeleton: bass on every group", style: "general", stepsPerUnit: 1, steps: "B-DBDBD", cue: "Bass on each 3 + 2 + 2 group start, one compact chord after it.", status: "skeleton" },
    { rhythm: "syrtos", id: "syr-skeleton", name: "Skeleton: long step, two short", style: "general", stepsPerUnit: 1, steps: "BDBD", cue: "Bass on the long first step, chords on the quick ones.", status: "skeleton" },
    { rhythm: "hasapiko", id: "has-skeleton", name: "Skeleton: bass, chord, walk, chord", style: "general", stepsPerUnit: 1, steps: "BDbD", cue: "Bass on 1, chord on 2, one walking tone on 3, chord on 4.", status: "skeleton" },
    { rhythm: "hasaposerviko", id: "ser-skeleton", name: "Skeleton: bass, chord", style: "general", stepsPerUnit: 1, steps: "BD", cue: "Keep the fast bar binary: bass on 1, compact chord on 2.", status: "skeleton" },
    { rhythm: "hasaposerviko", id: "ser-pompe", name: "Boom chick-ka (pompe, import)", style: "gypsy import", stepsPerUnit: 2, steps: "B-DU",
      cue: "The bass stroke crushes only the low strings; the chord stroke takes all of them and the left hand cuts it short; the upstroke ka is the lift before the next bass. You are the pulse: feel the quarters in the body, not the feet.",
      status: "documented", sources: [{ name: "Marbin (Dani Rabin), Gypsy Jazz Rhythm Guitar: How To La Pompe", url: "https://www.youtube.com/watch?v=XaNcyB41Fvg", grade: "VIDEO-LESSON" }] },
    { rhythm: "hasapiko", id: "has-pompe", name: "Boom chick-ka, twice (pompe, import)", style: "gypsy import", stepsPerUnit: 2, steps: "B-DUB-DU",
      cue: "Bass on 1 and 3 through the low strings, chord on 2 and 4 through all strings, cut short, with the upstroke ka as the lift. Keep the top note of the chord still or a step away when the chord changes.",
      status: "documented", sources: [{ name: "Marbin (Dani Rabin), Gypsy Jazz Rhythm Guitar: How To La Pompe", url: "https://www.youtube.com/watch?v=XaNcyB41Fvg", grade: "VIDEO-LESSON" }] },
    { rhythm: "tsifteteli", id: "tsif-skeleton", name: "Skeleton: 3 + 3 + 2 stress", style: "general", stepsPerUnit: 2, steps: "B--D--D-", cue: "Eight eighths grouped 3 + 3 + 2: bass, then chords on the 4th and 7th.", status: "skeleton" },
    { rhythm: "roumba", id: "roum-skeleton", name: "Skeleton: bass, chord, bass, chord", style: "general", stepsPerUnit: 1, steps: "BDBD", cue: "A bass anchor on each half, one economical chord after it.", status: "skeleton" },
    // Researched patterns (2026-09-30): transcribed from Mystakidis's laiko
    // guitar method, the Krikonis AUTh thesis on Skarvelis, and Bolder's Greek
    // dance-rhythm drum grids, with teacher videos as corroboration; each
    // link was checked to load. No source documents a skiladiko-specific
    // pattern - skiladiko uses the laiko tsifteteli, zeibekiko and roumba grids.
    {"rhythm": "zeibekiko", "id": "zei-old", "name": "Old zeibekiko (palio)", "style": "rebetiko", "stepsPerUnit": 2, "steps": "B-DDb-D-B-DDb-D-D-", "cue": "Bass on 1, 3, 5, 7 (root, fifth, root, fifth); the paired chords on 2 and 6 are quick and short.", "status": "documented", "sources": [{"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.19", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}, {"name": "Krikonis, AUTh thesis 2009 (Skarvelis), p.72; primes symbol p.79", "url": "https://sophia.mus.auth.gr/xmlui/bitstream/handle/123456789/104/AEM_1188.pdf?sequence=3&isAllowed=n", "grade": "ACADEMIC"}, {"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.18 (downstrokes preferred)", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}]},
    {"rhythm": "zeibekiko", "id": "zei-new", "name": "New zeibekiko (kainourgio / diplo)", "style": "laiko", "stepsPerUnit": 2, "steps": "BD-Db-D-BD-Db-D-D-", "cue": "Two quick strokes open each half (bass then chord), the way tsifteteli opens; close with chords on 8 and 9.", "status": "documented", "sources": [{"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.20", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}, {"name": "Fred Bolder, Greek Dance Rhythms for Drums (sample), p.17 and p.228", "url": "https://www.dansblad.nl/grdrums/sample.pdf", "grade": "METHOD-BOOK"}, {"name": "Bouzoukiland, Ρυθμός Ζεϊμπέκικο, corroboration, content not re-verified", "url": "https://www.youtube.com/watch?v=Gzk0F0tmnLY", "grade": "TEACHER"}]},
    {"rhythm": "zeibekiko", "id": "zei-fast", "name": "Fast zeibekiko / karsilamas, one stroke per eighth", "style": "rebetiko", "stepsPerUnit": 1, "steps": "BDbDBDbDD", "cue": "For fast 9/8 songs: bass and chord alternate root, fifth, root, fifth, then two chords close the bar.", "status": "documented", "sources": [{"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.19 (Καρσιλαμάς, 'ή' form)", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}, {"name": "Krikonis, AUTh thesis 2009 (Skarvelis), p.72", "url": "https://sophia.mus.auth.gr/xmlui/bitstream/handle/123456789/104/AEM_1188.pdf?sequence=3&isAllowed=n", "grade": "ACADEMIC"}]},
    {"rhythm": "kalamatianos", "id": "kal-basic", "name": "Kalamatianos, all downstrokes", "style": "general", "stepsPerUnit": 1, "steps": "BDDb-D-", "cue": "Root and two chords for the long group, then fifth and one ringing chord.", "status": "documented", "sources": [{"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.19 (Επτάρι bar 1)", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}, {"name": "Krikonis, AUTh thesis 2009 (Skarvelis), p.72 (Καλαματιανός)", "url": "https://sophia.mus.auth.gr/xmlui/bitstream/handle/123456789/104/AEM_1188.pdf?sequence=3&isAllowed=n", "grade": "ACADEMIC"}]},
    {"rhythm": "kalamatianos", "id": "kal-updown", "name": "Kalamatianos, bass down / chord up", "style": "laiko", "stepsPerUnit": 1, "steps": "BU-bUbU", "cue": "One bass and one up-chord per group; the bass goes root, fifth, fifth.", "status": "derived", "sources": [{"name": "Bouzoukiland, Ρυθμός Καλαματιανό, variants", "url": "https://www.youtube.com/watch?v=rbdhwYR1sPk", "grade": "TEACHER"}, {"name": "Bouzoukiland, Ρυθμός Χασάπικο, bass down, chord up", "url": "https://www.youtube.com/watch?v=qMzsZHAaKHY", "grade": "TEACHER"}, {"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.19 (bass onsets)", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}]},
    {"rhythm": "syrtos", "id": "syr-skarvelis", "name": "Syrtos, Skarvelis 2/4", "style": "rebetiko", "stepsPerUnit": 2, "steps": "B-DDB-D-", "cue": "Bass, two quick chords, bass, one chord; keep the chords short.", "status": "documented", "sources": [{"name": "Krikonis, AUTh thesis 2009 (Skarvelis), p.72", "url": "https://sophia.mus.auth.gr/xmlui/bitstream/handle/123456789/104/AEM_1188.pdf?sequence=3&isAllowed=n", "grade": "ACADEMIC"}]},
    {"rhythm": "syrtos", "id": "syr-cut-a", "name": "Syrtos cut time, bar A", "style": "laiko", "stepsPerUnit": 2, "steps": "B--U--D-", "cue": "Long bass, an up-chord held over beat 3, a down-chord on 4; alternate with bar B.", "status": "documented", "sources": [{"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.19 bar 1", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}, {"name": "Fred Bolder, Greek Dance Rhythms for Drums (sample), index, Syrtos 3-3-2", "url": "https://www.dansblad.nl/grdrums/sample.pdf", "grade": "METHOD-BOOK"}]},
    {"rhythm": "syrtos", "id": "syr-cut-b", "name": "Syrtos cut time, bar B", "style": "laiko", "stepsPerUnit": 2, "steps": "B-DU-UD-", "cue": "Bass, down-up, up again off beat 3, down on 4; play after bar A.", "status": "documented", "sources": [{"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.19 bar 2", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}]},
    {"rhythm": "hasapiko", "id": "has-basic", "name": "Hasapiko, bass-chord all down", "style": "rebetiko", "stepsPerUnit": 1, "steps": "BDbD", "cue": "Root, chord, fifth, chord; accent the basses and keep the chords short.", "status": "documented", "sources": [{"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.18", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}, {"name": "Krikonis, AUTh thesis 2009 (Skarvelis), p.72; p.147", "url": "https://sophia.mus.auth.gr/xmlui/bitstream/handle/123456789/104/AEM_1188.pdf?sequence=3&isAllowed=n", "grade": "ACADEMIC"}, {"name": "Spourdalakis, Για την κατασκευή και χρήση της λαϊκής κιθάρας, pick always strikes bass to treble", "url": "https://www.music-instruments.gr/dimosieusis/arthra/laiki_kithara_neorion_gr.pdf", "grade": "PRO (luthier)"}]},
    {"rhythm": "hasapiko", "id": "has-updown", "name": "Hasapiko, bass down / chord up", "style": "laiko", "stepsPerUnit": 1, "steps": "BUbU", "cue": "One down, one up: root down, chord up, fifth down, chord up.", "status": "documented", "sources": [{"name": "Bouzoukiland, Ρυθμός Χασάπικο, two-bar cycle", "url": "https://www.youtube.com/watch?v=qMzsZHAaKHY", "grade": "TEACHER"}, {"name": "mathimata mpouzoukiou, Ρυθμός Χασάπικο Μέρος 1ο, part 1", "url": "https://www.youtube.com/watch?v=N3v78WgihMQ", "grade": "TEACHER"}]},
    {"rhythm": "hasapiko", "id": "has-baglamas", "name": "Hasapiko, full-chord eighths (baglamas role)", "style": "rebetiko", "stepsPerUnit": 1, "steps": "DUDU", "cue": "Strike the whole chord down-up; cut strokes 2 and 4 short by easing the fretting fingers.", "status": "documented", "sources": [{"name": "Thanasis Zerlentes, Χασάπικο με τον μπαγλαμά, chapters 01:02 staccato, 01:40 metronome exercise", "url": "https://www.youtube.com/watch?v=7S4MQ6gqatY", "grade": "TEACHER"}]},
    {"rhythm": "hasaposerviko", "id": "hsv-basic", "name": "Hasaposerviko, fast hasapiko all down", "style": "general", "stepsPerUnit": 2, "steps": "BDbD", "cue": "The hasapiko grid at double speed: root, chord, fifth, chord.", "status": "documented", "sources": [{"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.18", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}]},
    {"rhythm": "hasaposerviko", "id": "hsv-updown", "name": "Hasaposerviko, bass down / chord up", "style": "laiko", "stepsPerUnit": 2, "steps": "BUbU", "cue": "Root down, chord up, fifth down, chord up; no arpeggios at this speed.", "status": "documented", "sources": [{"name": "Bouzoukiland, Ρυθμός Χασαποσέρβικο, no-arpeggio version", "url": "https://www.youtube.com/watch?v=5e8w_WystKI", "grade": "TEACHER"}, {"name": "Η Κιθάρα του Βασίλη, Χασαποσέρβικος ρυθμός, 00:38 rhythm section", "url": "https://www.youtube.com/watch?v=J-PKwGkeybk", "grade": "TEACHER"}]},
    {"rhythm": "tsifteteli", "id": "tsi-basic", "name": "Tsifteteli, all downstrokes", "style": "laiko", "stepsPerUnit": 2, "steps": "BD-Db-D-", "cue": "Bass on 1 and 3 (root, fifth), short chords on 1&, 2& and 4; the gaps make the groove.", "status": "documented", "sources": [{"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.18", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}, {"name": "Fred Bolder, Greek Dance Rhythms for Drums (sample), p.16; p.191", "url": "https://www.dansblad.nl/grdrums/sample.pdf", "grade": "METHOD-BOOK"}]},
    {"rhythm": "tsifteteli", "id": "tsi-updown", "name": "Tsifteteli, up-chords on the offbeats", "style": "laiko", "stepsPerUnit": 2, "steps": "BU-Ub-D-", "cue": "Root down, chord up, skip 2, chord up, fifth down on 3, chord down on 4.", "status": "documented", "sources": [{"name": "Bouzoukiland, Ρυθμός Τσιφτετέλι, guitarist's part", "url": "https://www.youtube.com/watch?v=M_nP0VvvJ-g", "grade": "TEACHER"}, {"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.18", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}, {"name": "Fred Bolder, Greek Dance Rhythms for Drums (sample), p.16", "url": "https://www.dansblad.nl/grdrums/sample.pdf", "grade": "METHOD-BOOK"}]},
    {"rhythm": "tsifteteli", "id": "tsi-chop", "name": "Tsifteteli with a muted chop on 4", "style": "laiko", "stepsPerUnit": 2, "steps": "BD-Db-X-", "cue": "Basic tsifteteli, but on 4 lift the fretting hand so the strum cracks like the snare.", "status": "derived", "sources": [{"name": "Mystakidis, Η Λαϊκή Κιθάρα (2010), forum-hosted copy, p.18", "url": "https://rembetiko.gr/uploads/default/original/2X/4/45a61d0b42b469532e2d02abbcf2b3bb29771838.pdf", "grade": "METHOD-BOOK"}, {"name": "Fred Bolder, Greek Dance Rhythms for Drums (sample), p.16; p.191", "url": "https://www.dansblad.nl/grdrums/sample.pdf", "grade": "METHOD-BOOK"}, {"name": "Krikonis, AUTh thesis 2009 (Skarvelis), p.147", "url": "https://sophia.mus.auth.gr/xmlui/bitstream/handle/123456789/104/AEM_1188.pdf?sequence=3&isAllowed=n", "grade": "ACADEMIC"}, {"name": "Spourdalakis, Για την κατασκευή και χρήση της λαϊκής κιθάρας, staccato basses, three-treble-string strike", "url": "https://www.music-instruments.gr/dimosieusis/arthra/laiki_kithara_neorion_gr.pdf", "grade": "PRO (luthier)"}]},
    {"rhythm": "roumba", "id": "rou-basic", "name": "Laiko roumba", "style": "laiko", "stepsPerUnit": 2, "steps": "B-DU-UDU", "cue": "Bass down, then down-up, a skipped down, up, down-up; keep the hand moving down-up the whole bar.", "status": "documented", "sources": [{"name": "V. Margaritis, Η γυναίκα της ζωής σου", "url": "https://www.youtube.com/watch?v=gwxhaMJu36c", "grade": "TEACHER"}, {"name": "V. Margaritis, Ας τα λέμε καλά, option 1", "url": "https://www.youtube.com/watch?v=yHYAi_Y-pxE", "grade": "TEACHER"}, {"name": "V. Margaritis, Θυμάμαι, counted in 2/4", "url": "https://www.youtube.com/watch?v=NowUuOfhhe4", "grade": "TEACHER"}, {"name": "Η Κιθάρα του Βασίλη, Ρούμπα, 01:13 roumba section", "url": "https://www.youtube.com/watch?v=WZymzGhBZSw", "grade": "TEACHER"}, {"name": "Bouzoukiland, Ρυθμός Ρούμπα, first stroke", "url": "https://www.youtube.com/watch?v=gVAUMBCwhLc", "grade": "TEACHER"}, {"name": "musicking.gr dictionary, Rumba: 4/4 or 8/8, 3-3-2", "url": "https://www.musicking.gr/%CE%A1%CF%85%CE%B8%CE%BC%CF%8C%CF%82?lemma=&culture=GR", "grade": "REFERENCE"}]},
    {"rhythm": "roumba", "id": "rou-full", "name": "Roumba, busier opening", "style": "laiko", "stepsPerUnit": 2, "steps": "BUDU-UDU", "cue": "Fill the first half with down-up strokes, then the same skipped-down finish.", "status": "documented", "sources": [{"name": "V. Margaritis, Ας τα λέμε καλά, option 2", "url": "https://www.youtube.com/watch?v=yHYAi_Y-pxE", "grade": "TEACHER"}, {"name": "Η Κιθάρα του Βασίλη, Ρούμπα, 01:13 roumba section", "url": "https://www.youtube.com/watch?v=WZymzGhBZSw", "grade": "TEACHER"}, {"name": "Bouzoukiland, Ρυθμός Ρούμπα, first stroke", "url": "https://www.youtube.com/watch?v=gVAUMBCwhLc", "grade": "TEACHER"}]},
    {"rhythm": "roumba", "id": "rou-tied", "name": "Roumba, tied ending", "style": "laiko", "stepsPerUnit": 2, "steps": "BUDU-U-U", "cue": "Busy first half, then two up-strokes that ring through the skipped downs.", "status": "documented", "sources": [{"name": "V. Margaritis, Ας τα λέμε καλά, option 3", "url": "https://www.youtube.com/watch?v=yHYAi_Y-pxE", "grade": "TEACHER"}, {"name": "Η Κιθάρα του Βασίλη, Ρούμπα, 01:13 roumba section", "url": "https://www.youtube.com/watch?v=WZymzGhBZSw", "grade": "TEACHER"}]}
  ];

  function compPatternsFor(rhythmId) {
    // Skeleton first (the simplest), then the researched patterns in order.
    return COMP_PATTERNS.filter((pattern) => pattern.rhythm === rhythmId);
  }

  function compPattern(rhythmId, patternId) {
    const list = compPatternsFor(rhythmId);
    return list.find((pattern) => pattern.id === patternId) || list[0] || COMP_PATTERNS[0];
  }

  // bars: [{ symbol, degreeLabel, tones: [{freq, midi, stringIndex, fret}] low->high,
  //          bass: node, alt: node, top: node }]
  function compEvents(bars, pattern, subdivision) {
    const sub = Math.max(1, subdivision || 1);
    const per = sub / Math.max(1, pattern.stepsPerUnit || 1);
    const out = [];
    bars.forEach((bar) => {
      Array.from(pattern.steps).forEach((step, index) => {
        const barStart = index === 0;
        const label = { symbol: bar.symbol, chordSymbol: bar.symbol, barStart };
        if (step === "-") {
          if (out.length) { out[out.length - 1].durMult += per; return; }
          out.push(Object.assign({}, bar.bass, label, { silent: true, durMult: per, technique: "hold", stroke: null, phrase: "let it ring" }));
          return;
        }
        if (step === "B" || step === "b") {
          const source = step === "B" ? bar.bass : (bar.alt || bar.bass);
          out.push(Object.assign({}, source, label, {
            bass: true, stroke: "down", technique: "D", durMult: per, accent: barStart,
            phrase: step === "B" ? `bass · ${bar.symbol}` : `alt bass · ${bar.symbol}`
          }));
          return;
        }
        out.push(Object.assign({}, bar.top, label, {
          chord: bar.tones, mute: step === "X", durMult: per, accent: barStart,
          stroke: step === "U" ? "up" : "down", technique: step === "U" ? "U" : step === "X" ? "X" : "D",
          note: { name: bar.symbol, degree: bar.degreeLabel, roleLabel: bar.degreeLabel, colorGroup: "root" },
          phrase: step === "X" ? `chop · ${bar.symbol}` : `strum ${step === "U" ? "up" : "down"} · ${bar.symbol}`
        }));
      });
    });
    return out.map((event, index) => Object.assign(event, { order: index + 1 }));
  }

  // ---- Fingering (FR-79): a finger for EVERY fretted note. The hand sits
  // in a four-fret window (one finger per fret, index on `base`). A note one
  // fret outside is a stretch; anything further is a shift. A small dynamic
  // program picks the windows with the fewest and shortest shifts, so a
  // traveling line gets real shift points instead of no numbers at all.
  const FINGER_STRETCH = 2.5, FINGER_SHIFT = 3, FINGER_SHIFT_PER_FRET = 0.4, FINGER_REPEAT = 3;

  function fingerAt(fret, base) {
    return fret <= 0 ? 0 : Math.max(1, Math.min(4, fret - base + 1));
  }

  function assignFingers(events) {
    const out = events.map(() => ({ finger: null, base: null, shift: false, stretch: false }));
    const items = [];
    events.forEach((event, index) => {
      if (!event || event.bass) return;
      const tones = event.chord && event.chord.length ? event.chord : [event];
      if (tones.length > 2) return;                       // strummed grips read from the chord shape
      const frets = tones.map((tone) => tone.fret).filter((fret) => fret > 0);
      if (!frets.length) { out[index].finger = 0; return; }
      items.push({ index, lo: Math.min.apply(null, frets), hi: Math.max.apply(null, frets), fret: event.fret, tones });
    });
    if (!items.length) return out;
    const trail = [];
    items.forEach((item, k) => {
      const current = new Map();
      const bases = [];
      // A chord placed as one hand shape names its own position (shapeBase).
      const shape = events[item.index].shapeBase;
      if (shape >= 1 && item.lo >= shape - 1 && item.hi <= shape + 4) bases.push(shape);
      else for (let base = Math.max(1, item.hi - 4); base <= item.lo + 1; base++) bases.push(base);
      if (!bases.length) bases.push(Math.max(1, item.lo));
      bases.forEach((base) => {
        const local = (item.lo === base - 1 ? FINGER_STRETCH : 0) + (item.hi === base + 4 ? FINGER_STRETCH : 0)
          + (item.lo >= base ? 0.02 * (item.lo - base) : 0);
        if (!k) { current.set(base, { cost: local, from: null }); return; }
        const before = items[k - 1];
        let best = null;
        trail[k - 1].forEach((state, prevBase) => {
          let cost = state.cost + local;
          if (prevBase !== base) cost += FINGER_SHIFT + FINGER_SHIFT_PER_FRET * Math.abs(base - prevBase);
          else if (before.fret !== item.fret && before.fret > 0 && item.fret > 0
            && fingerAt(before.fret, base) === fingerAt(item.fret, base)) cost += FINGER_REPEAT;
          if (!best || cost < best.cost - 1e-9) best = { cost, from: prevBase };
        });
        current.set(base, best);
      });
      trail.push(current);
    });
    let endBase = null, endCost = Infinity;
    trail[trail.length - 1].forEach((state, base) => { if (state.cost < endCost - 1e-9) { endCost = state.cost; endBase = base; } });
    const bases = new Array(items.length);
    for (let k = items.length - 1, base = endBase; k >= 0; k--) { bases[k] = base; base = trail[k].get(base).from; }
    // A hand window that reaches a fifth fret (base + 4) spreads the fingers:
    // the pinky takes the top fret and the ring finger the one below it, so
    // two different frets never share a finger inside one window.
    const stretchRun = new Array(items.length).fill(false);
    for (let k = 0; k < items.length;) {
      let end = k;
      while (end + 1 < items.length && bases[end + 1] === bases[k]) end++;
      const wide = items.slice(k, end + 1).some((item) => item.fret === bases[k] + 4);
      for (let at = k; at <= end; at++) stretchRun[at] = wide;
      k = end + 1;
    }
    const spread = (fret, base, wide, hasThird) => {
      if (fret <= 0) return 0;
      if (!wide) return fingerAt(fret, base);
      const offset = fret - base;
      if (offset >= 4) return 4;
      if (offset === 3) return 3;
      if (offset === 2) return hasThird ? 2 : 3;
      return Math.max(1, offset + 1);
    };
    items.forEach((item, k) => {
      const base = bases[k];
      const slot = out[item.index];
      slot.base = base;
      let runStart = k, runEnd = k;
      while (runStart > 0 && bases[runStart - 1] === base) runStart--;
      while (runEnd + 1 < items.length && bases[runEnd + 1] === base) runEnd++;
      const hasThird = items.slice(runStart, runEnd + 1).some((other) => other.fret === base + 3);
      slot.finger = spread(item.fret, base, stretchRun[k], hasThird);
      slot.stretch = item.fret > 0 && (item.fret === base - 1 || item.fret === base + 4);
      slot.shift = k > 0 && bases[k - 1] !== base;
      if (slot.shift) slot.shiftFrom = bases[k - 1];
      if (item.tones.length > 1) slot.fingers = item.tones.map((tone) => spread(tone.fret, base, stretchRun[k], hasThird));
    });
    // Open strings and strums keep the hand where it is (or where it goes first).
    let carry = bases[0];
    out.forEach((slot) => { if (slot.base == null) slot.base = carry; else carry = slot.base; });
    return out;
  }

  // ---- Chord picking (FR-81): a fixed string-and-stroke pattern over a held
  // chord, moving through a progression. Strings are named from the chord
  // itself: B = the lowest sounding string, A = the next one up (the
  // alternate bass), 1 = the highest, 2 = second from the top, and so on.
  // A string the chord does not have falls back to the bass, so the same
  // pattern plays on a six-string chord, a four-course grip or a triad.
  const CHORD_PICK_PATTERNS = [
    { id: "house", name: "House pattern · 6 4 3 2 3 1 3 2", steps: "B/D 4/D 3/D 2/D 3/U 1/D 3/U 2/D",
      cue: "Four downstrokes climbing the chord, then rock between the inside and the top: up on 3, down on 1, up on 3, down on 2.", best: "four", status: "house" },
    { id: "crosspick-332", name: "Crosspick 3 + 3 + 2 · 4 3 2, 4 3 2, 4 2", steps: "4/D 3/D 2/U 4/D 3/D 2/U 4/D 2/U",
      cue: "Three strings as a roll, twice, then the outer pair. Down-down-up keeps the roll even.", best: "triad", status: "documented", sourceIds: ["tuttle-crosspick-101"] },
    { id: "alternating-bass", name: "Alternating bass · B 2 A 1", steps: "B/D 2/U A/D 1/U B/D 2/U A/D 1/U",
      cue: "The bass alternates between the two lowest strings on the downstrokes; the trebles answer on upstrokes.", best: "four", status: "house" },
    { id: "sweep", name: "Sweep up, sweep down", steps: "B/D 4/D 3/D 2/D 1/U 2/U 3/U 4/U",
      cue: "All downstrokes rising through the chord, all upstrokes falling back. One motion per direction.", best: "four", status: "house" },
    { id: "alternate-roll", name: "Strict alternate roll · B 3 2 1 2 3 2 1", steps: "B/D 3/U 2/D 1/U 2/D 3/U 2/D 1/U",
      cue: "Down-up never breaks, so every crossing is a different stroke. The hardest one for accuracy.", best: "triad", status: "house" }
  ];

  function chordPickPattern(patternId) {
    return CHORD_PICK_PATTERNS.find((pattern) => pattern.id === patternId) || CHORD_PICK_PATTERNS[0];
  }

  function chordPickSteps(pattern) {
    return pattern.steps.split(/\s+/).map((step) => { const [where, stroke] = step.split("/"); return { where, stroke: stroke === "U" ? "up" : "down" }; });
  }

  // bars: [{ symbol, degreeLabel, tones: [{stringIndex, fret, midi, freq, note}] }]
  function chordPickEvents(bars, pattern, subdivision, barBeats) {
    const steps = chordPickSteps(pattern);
    const slots = Math.max(1, barBeats || 1) * Math.max(1, subdivision || 1);
    const out = [];
    bars.forEach((bar, barIndex) => {
      // Sounding pitch, not course index: on the re-entrant laouto (C3 G2
      // D3 A3) the 3rd course sounds below the 4th, so "B" is the lowest
      // note wherever it sits. On a monotonic tuning the two orders agree.
      const tones = bar.tones.slice().sort((left, right) =>
        (left.midi != null && right.midi != null ? left.midi - right.midi : 0) || left.stringIndex - right.stringIndex);
      if (!tones.length) return;
      const pick = (where) => {
        if (where === "B") return tones[0];
        if (where === "A") return tones[1] || tones[0];
        const fromTop = parseInt(where, 10);
        return tones[tones.length - fromTop] || tones[0];
      };
      const fretted = tones.map((tone) => tone.fret).filter((fret) => fret > 0);
      const shapeBase = fretted.length ? Math.min.apply(null, fretted) : null;
      for (let slot = 0; slot < slots; slot++) {
        const step = steps[slot % steps.length];
        const tone = pick(step.where);
        out.push(Object.assign(cloneNode(tone), {
          stroke: step.stroke, technique: step.stroke === "up" ? "U" : "D", accent: slot === 0,
          barStart: slot === 0, chordStart: slot === 0, chordSymbol: bar.symbol, shapeBase,
          roadIndex: barIndex, roadShort: bar.symbol, roadLabel: `${bar.degreeLabel || ""} ${bar.symbol}`.trim(), roadStart: slot === 0,
          phrase: `${bar.symbol} · string ${step.where === "B" ? "bass" : step.where === "A" ? "alt bass" : step.where}`
        }));
      }
    });
    return out.map((event, index) => Object.assign(event, { order: index + 1 }));
  }

  // ---- Pair cells (FR-82): cells on two adjacent strings, from the Marbin
  // speed lesson (Dani Rabin on Joe Pass). The right-hand grammar is fixed per
  // cell and the cells move through the dromos by thirds, so no note repeats
  // at the join. Each event carries its cue for the strip and the readout.
  const WIDE_UP = "wide upstroke: swing past the low string so the next downstroke is already in place; bigger motion, not louder";
  function upAndBack(list, startFromTop) {
    const ordered = startFromTop ? list.slice().reverse() : list.slice();
    const plan = ordered.slice();
    for (let index = ordered.length - 2; index >= 1; index--) plan.push(ordered[index]);
    return plan;
  }
  function cellEvents(cells, startFromTop, order, techniques, cues, firstLabel) {
    const out = [];
    upAndBack(cells.filter((cell) => cell && cell.tones && cell.tones.length >= order.reduce((max, i) => Math.max(max, i), 0) + 1), startFromTop).forEach((cell) => {
      const fretted = cell.tones.map((tone) => tone.fret).filter((fret) => fret > 0);
      const shapeBase = fretted.length && Math.max.apply(null, fretted) - Math.min.apply(null, fretted) <= 4 ? Math.min.apply(null, fretted) : null;
      order.forEach((toneIndex, step) => {
        const technique = techniques[step];
        out.push(Object.assign(cloneNode(cell.tones[toneIndex]), {
          technique, stroke: technique.charAt(0) === "D" ? "down" : technique.charAt(0) === "U" ? "up" : null,
          gesture: technique === "DG" ? "glide" : technique === "P" ? "legato" : "pick",
          accent: step === 0, chordStart: step === 0, chordSymbol: cell.symbol || null, shapeBase,
          cue: cues[step] || null, cueShort: cues[step] ? cues[step].split(":")[0] : null,
          phrase: `${cell.label || cell.symbol || firstLabel}`
        }));
      });
    });
    return out.map((event, index) => Object.assign(event, { order: index + 1 }));
  }

  // Chord groups (an arpeggio, an inversion) that fit one hand keep one
  // hand position: the group's lowest fretted note sits under finger 1.
  function markShapes(events) {
    let start = -1;
    const close = (end) => {
      if (start < 0) return;
      const frets = events.slice(start, end).map((event) => event.fret).filter((fret) => fret > 0);
      if (!frets.length) return;
      const low = Math.min.apply(null, frets), high = Math.max.apply(null, frets);
      if (high - low <= 4) for (let index = start; index < end; index++) if (events[index].shapeBase == null) events[index].shapeBase = low;
    };
    events.forEach((event, index) => {
      if (event.chordStart || event.inversionStart) { close(index); start = index; }
    });
    close(events.length);
    return events;
  }

  // ---- Timeline (FR-79): where each event sits in its bar, in grid slots.
  // The tab strip draws bars from this, so "now" and "next" are whole bars.
  function timeline(events, subdivision, barBeats) {
    const barSlots = Math.max(1, barBeats || 1) * Math.max(1, subdivision || 1);
    let cursor = 0;
    const starts = [];
    const bars = [];
    events.forEach((event, index) => {
      const dur = event.durMult > 0 ? event.durMult : 1;
      const bar = Math.floor(cursor / barSlots + 1e-9);
      starts.push({ bar, slot: cursor - bar * barSlots, dur });
      (bars[bar] = bars[bar] || []).push(index);
      cursor += dur;
    });
    const barCount = Math.max(1, Math.ceil(cursor / barSlots - 1e-9));
    for (let bar = 0; bar < barCount; bar++) if (!bars[bar]) bars[bar] = [];
    return { starts, bars, barSlots, barCount };
  }


  // ---- Video-sourced drills (FR-78): Greek teachers on YouTube, bluegrass
  // flatpickers and the Mayer/Fujita practice method, each rebuilt inside
  // the Greek rhythms. Finger cells walk ONE course by fret (base = frets
  // 0..15 of the melody course); groups are counted in grid slots.
  const FINGER_PAIRS = { "12": [1, 2], "13": [1, 3], "23": [2, 3], "14": [1, 4], "34": [3, 4] };
  const SYNC_CELLS = { "1232": [1, 2, 3, 2], "123432": [1, 2, 3, 4, 3, 2], "1242": [1, 2, 4, 2], "134": [1, 3, 4] };
  // Tsifteteli and roumba click in 2 + 2 but their eighths fall 3 + 3 + 2.
  const EIGHTH_GROUPS = { tsifteteli: [3, 3, 2], roumba: [3, 3, 2] };

  // One bar's groups at `sub` slots per click: [{ start, size }].
  function slotGroups(beats, sub, rhythmId) {
    const total = beats.length * sub;
    let sizes = EIGHTH_GROUPS[rhythmId] && total === 8 ? EIGHTH_GROUPS[rhythmId] : null;
    if (!sizes) {
      const starts = [];
      beats.forEach((beat, index) => { if (beat.first || index === 0) starts.push(index * sub); });
      sizes = starts.map((start, index) => (index + 1 < starts.length ? starts[index + 1] : total) - start);
    }
    let cursor = 0;
    return sizes.map((size) => { const group = { start: cursor, size }; cursor += size; return group; });
  }

  function slotGroupStart(groups, slot) {
    return groups.some((group) => group.start === slot);
  }

  function setStroke(node, stroke, technique) {
    return Object.assign(node, { stroke, technique: technique || (stroke === "down" ? "D" : "U") });
  }

  function alternate(nodes, accents, firstStroke) {
    const startDown = firstStroke !== "up";
    return nodes.map((node, index) => Object.assign(cloneNode(node), {
      order: index + 1,
      stroke: ((index % 2 === 0) === startDown) ? "down" : "up",
      technique: ((index % 2 === 0) === startDown) ? "D" : "U",
      accent: accents ? accents(index) : index === 0
    }));
  }

  function buildSequence(exerciseId, baseNodes, pulse, firstStroke, variant, subdivision, settings) {
    const exercise = byId(exerciseId);
    const beats = pulse && pulse.length ? pulse : [{ first: true, group: 1, beat: 1 }];
    const sub = Math.max(1, subdivision || 1);
    let nodes;
    if (exercise.sequence === "workbench") return workbenchEvents(baseNodes, settings, beats, firstStroke, sub);
    if (exercise.sequence === "comp") {
      const rhythmId = (settings && settings.rhythm) || (COMP_PATTERNS.find((pattern) => pattern.steps.length === beats.length) || COMP_PATTERNS[0]).rhythm;
      return compEvents(baseNodes, compPattern(rhythmId, settings && settings.patternId), sub);
    }
    const grooveId = settings && settings.grooveId;
    if (exercise.sequence === "fingerPairs") {
      // Two fingers walk the melody course a fret at a time, up and back.
      const pair = FINGER_PAIRS[variant] || FINGER_PAIRS["12"];
      const gap = pair[1] - pair[0];
      if (baseNodes.length < 13) return [];
      nodes = [];
      const push = (fret, finger, low) => nodes.push(Object.assign(cloneNode(baseNodes[fret]), { phrase: `fingers ${pair[0]}-${pair[1]} · fret ${low}`, fingerHint: finger }));
      for (let low = 1; low + gap <= 12; low++) { push(low, pair[0], low); push(low + gap, pair[1], low); }
      for (let low = 12 - gap; low >= 1; low--) { push(low + gap, pair[1], low); push(low, pair[0], low); }
      const beatOf = (index) => beats[Math.floor(index / sub) % beats.length];
      return alternate(nodes, (index) => index % sub === 0 && !!beatOf(index).first, firstStroke);
    }
    if (exercise.sequence === "fretCells") {
      // A fret-shape cell on one course, twice per position, up three frets and back.
      const cell = SYNC_CELLS[variant] || SYNC_CELLS["1232"];
      if (baseNodes.length < 13) return [];
      nodes = [];
      [1, 2, 3, 4, 3, 2].forEach((position) => {
        for (let rep = 0; rep < 2; rep++) {
          cell.forEach((finger, step) => nodes.push(Object.assign(cloneNode(baseNodes[position + finger - 1]), {
            phrase: `cell ${cell.join("-")} · fret ${position}`, fingerHint: finger, cellStart: step === 0
          })));
        }
      });
      return alternate(nodes, (index) => !!nodes[index].cellStart, firstStroke);
    }
    if (exercise.sequence === "ghost") {
      // The arm never stops: bar 1 sounds every stroke, bar 2 sounds only the
      // chosen slots and the rest are air strokes that keep the direction.
      const slots = beats.length * sub;
      const groups = slotGroups(beats, sub, grooveId);
      nodes = zigzag(baseNodes, slots * 2);
      const sounding = (slot) => variant === "offbeats" ? (sub > 1 ? slot % sub !== 0 : slot % 2 === 1)
        : variant === "beats" ? slot % sub === 0
        : slotGroupStart(groups, slot);
      return alternate(nodes, (index) => slotGroupStart(groups, index % slots), firstStroke).map((node, index) => {
        const ghost = index >= slots && !sounding(index % slots);
        return Object.assign(node, ghost
          ? { silent: true, accent: false, phrase: "air stroke · the pick swings past the course" }
          : { phrase: index < slots ? "bar 1 · every stroke sounds" : "bar 2 · sounding stroke" });
      });
    }
    if (exercise.sequence === "groupReset") {
      // Every rhythm group starts down (thesi), so an odd group ends down and
      // the next group re-picks down; or strict alternation for the A/B.
      const slots = beats.length * sub;
      const groups = slotGroups(beats, sub, grooveId);
      nodes = zigzag(baseNodes, slots * 2);
      const starts = (index) => slotGroupStart(groups, index % slots);
      if (variant === "alternate") {
        return alternate(nodes, starts, firstStroke).map((node) => Object.assign(node, { phrase: "strict alternation · accent the group starts" }));
      }
      let prior = null;
      return nodes.map((node, index) => {
        const start = starts(index);
        const stroke = start || !prior ? "down" : prior === "down" ? "up" : "down";
        const twice = start && prior === "down";
        prior = stroke;
        return setStroke(Object.assign(cloneNode(node), {
          order: index + 1, accent: start,
          phrase: twice ? "group start · second down in a row" : start ? "group start · down" : "inside the group"
        }), stroke);
      });
    }
    if (exercise.sequence === "roll") {
      // baseNodes: one bar per chord, each with a three-course `trio` low to
      // high. The roll follows the meter's groups; chords change on the bar line.
      const groups = slotGroups(beats, sub, grooveId);
      const shapeFor = (size) => size === 1 ? [0] : size === 2 ? [0, 2] : size === 3 ? [0, 1, 2]
        : Array.from({ length: size }, (_, index) => [0, 1, 2, 1][index % 4]);
      nodes = [];
      baseNodes.forEach((bar) => {
        if (!bar.trio || bar.trio.length < 3) return;
        groups.forEach((group, groupIndex) => {
          const shape = shapeFor(group.size);
          (variant === "reverse" ? shape.map((tone) => 2 - tone) : shape).forEach((tone, step) => nodes.push(Object.assign(cloneNode(bar.trio[tone]), {
            groupStart: step === 0, groupSize: group.size, groupStep: step, barStart: groupIndex === 0 && step === 0,
            chordSymbol: bar.symbol, phrase: `${bar.symbol} · roll ${group.size}`
          })));
        });
      });
      if (variant !== "glide" && variant !== "reverse") return alternate(nodes, (index) => !!nodes[index].groupStart, firstStroke);
      // Glide: D-DG-U on a 3-group, D-U on a 2-group. Reverse roll (high to
      // low): D-U-UG, the up stroke carried through the next course.
      const grammar = variant === "glide" ? ["D", "DG", "U"] : ["D", "U", "UG"];
      return nodes.map((node, index) => {
        const technique = node.groupSize === 2 ? (node.groupStep === 0 ? "D" : "U")
          : node.groupStep < 3 ? grammar[node.groupStep] : node.groupStep % 2 ? "U" : "D";
        return setStroke(Object.assign(cloneNode(node), { order: index + 1, accent: !!node.groupStart, gesture: technique.length > 1 ? "glide" : "pick" }),
          technique.charAt(0) === "D" ? "down" : "up", technique);
      });
    }
    if (exercise.sequence === "doubled") {
      // Two clean strokes per note, never a tremolo: D-U on each pitch.
      nodes = [];
      baseNodes.forEach((node) => {
        nodes.push(Object.assign(cloneNode(node), { phrase: "double pick · stroke 1" }));
        nodes.push(Object.assign(cloneNode(node), { phrase: "double pick · stroke 2" }));
      });
      const beatOf = (index) => beats[Math.floor(index / sub) % beats.length];
      return alternate(nodes, (index) => index % sub === 0 && !!beatOf(index).first, firstStroke);
    }
    if (exercise.sequence === "spotRun") {
      // Run on the spot: each degree to its 5th and back, climbing; then
      // sprint the whole line (double speed unless the variant says even).
      let peak = 0;
      baseNodes.forEach((node, index) => { if (node.midi > baseNodes[peak].midi) peak = index; });
      const up = baseNodes.slice(0, peak + 1);
      nodes = [];
      for (let start = 0; start + 4 < up.length && start < 4; start++) {
        [0, 1, 2, 3, 4, 3, 2, 1].forEach((offset) => nodes.push(Object.assign(cloneNode(up[start + offset]), {
          phrase: `on the spot · degree ${start + 1} to its 5th`, cellStart: offset === 0
        })));
      }
      const sprintStart = nodes.length;
      baseNodes.forEach((node, index) => nodes.push(Object.assign(cloneNode(node), {
        phrase: variant === "even" ? "sprint · same grid" : "sprint · double speed", sprint: true,
        durMult: variant === "even" ? 1 : 0.5, cellStart: index === 0
      })));
      return alternate(nodes, (index) => !!nodes[index].cellStart || index === sprintStart, firstStroke);
    }
    if (exercise.sequence === "dyadTremolo") {
      // baseNodes: [{ lower, upper, label }] 3rds on two adjacent courses.
      const strokes = Math.max(2, parseInt(variant, 10) || 4);
      nodes = [];
      baseNodes.forEach((pair) => {
        for (let stroke = 0; stroke < strokes; stroke++) nodes.push(Object.assign(cloneNode(pair.upper), {
          chord: [pair.lower, pair.upper], dyadStart: stroke === 0, phrase: `3rd ${pair.label} · stroke ${stroke + 1} of ${strokes}`
        }));
      });
      return alternate(nodes, (index) => !!nodes[index].dyadStart, firstStroke);
    }
    if (exercise.sequence === "equator") {
      // baseNodes: the position's scale notes low to high, tonicIndex marked.
      const tonic = baseNodes.tonicIndex || 0;
      const span = (from, to) => {
        const list = [];
        const step = from <= to ? 1 : -1;
        for (let index = from; step > 0 ? index <= to : index >= to; index += step) if (baseNodes[index]) list.push(index);
        return list;
      };
      const zones = [
        { label: "below the tonic", walk: span(tonic - 1, tonic - 5).concat(span(tonic - 4, tonic - 2)) },
        { label: "above the tonic", walk: span(tonic + 1, tonic + 5).concat(span(tonic + 4, tonic + 2)) },
        { label: "across the tonic", walk: span(tonic - 3, tonic + 3).concat(span(tonic + 2, tonic - 2)) }
      ];
      nodes = [];
      zones.forEach((zone) => zone.walk.forEach((nodeIndex, step) => nodes.push(Object.assign(cloneNode(baseNodes[nodeIndex]), {
        phrase: zone.label, zoneStart: step === 0
      }))));
      return alternate(nodes, (index) => !!nodes[index].zoneStart, firstStroke);
    }
    if (exercise.sequence === "pickupClose") {
      // Hiotis close: a 3, 4 or 5 note pickup lands on a held downstroke,
      // a short rest, then an accented downstroke on beat 1. Odd pickups
      // close down by alternation; even ones re-pick the last note down.
      let peak = 0;
      baseNodes.forEach((node, index) => { if (node.midi > baseNodes[peak].midi) peak = index; });
      const up = baseNodes.slice(0, peak + 1);
      if (up.length < 2) return [];
      const slots = beats.length * sub;
      nodes = [];
      [3, 4, 5].forEach((length) => {
        // The phrase fills one bar; a short bar on a coarse grid gets two.
        const span = slots - (length - 1) - 2 >= 1 ? slots : slots * 2;
        let hold = sub, rest = sub;
        let first = span - (length - 1) - hold - rest;
        if (first < 1) { hold = 1; rest = 1; first = span - (length - 1) - 2; }
        const run = Array.from({ length }, (_, step) => up[Math.min(up.length - 1, 1 + step)]);
        nodes.push(setStroke(Object.assign(cloneNode(up[0]), { accent: true, durMult: first, barStart: true, phrase: "beat 1 · accented downstroke" }), "down"));
        run.forEach((note, step) => {
          const last = step === length - 1;
          nodes.push(setStroke(Object.assign(cloneNode(note), {
            accent: last, durMult: last ? hold : 1,
            phrase: last ? (length % 2 ? "held close · down by alternation" : "held close · re-pick down") : `pickup ${step + 1} of ${length}`
          }), last || step % 2 === 0 ? "down" : "up"));
        });
        nodes.push(Object.assign(cloneNode(run[length - 1]), { silent: true, stroke: null, technique: "hold", durMult: rest, phrase: "rest · next note is a down on beat 1" }));
      });
      return nodes.map((node, index) => Object.assign(node, { order: index + 1 }));
    }
    if (exercise.sequence === "crossBakeoff") {
      // baseNodes: lower-course notes then upper-course notes (crossing cell).
      // Ten notes; the first crossing falls on an upstroke under alternation.
      const lower = baseNodes.filter((node) => node.cell === "lower");
      const upper = baseNodes.filter((node) => node.cell === "upper");
      if (variant === "even") {
        // baseNodes: the dromos in position, two or four notes on every course,
        // down the courses and back up. Always a downstroke first, so each
        // course starts down and every crossing follows an upstroke.
        const evens = baseNodes.filter((node) => node.evenCount);
        if (evens.length < 4) return [];
        return alternate(evens.map(cloneNode), (index) => !!evens[index].courseStart, "down").map((node, index) => {
          const start = !!evens[index].courseStart;
          const crosses = index > 0 && evens[index - 1].stringIndex !== evens[index].stringIndex;
          return Object.assign(node, {
            phrase: crosses ? `new course · ${evens[index].evenCount} notes, down first` : start ? `${evens[index].evenCount} notes, down first` : "same course",
            cue: crosses ? "Cross after the up. Never after a down." : null,
            cueShort: crosses ? "after up" : null
          });
        });
      }
      if (lower.length < 3 || upper.length < 2) return [];
      nodes = [lower[0], lower[1], lower[2], upper[0], upper[1], upper[0], lower[2], lower[1], lower[0], lower[1]].map(cloneNode);
      if (variant !== "repick" && variant !== "directional") return alternate(nodes, (index) => index === 0, firstStroke);
      let prior = null;
      return nodes.map((node, index) => {
        const previous = nodes[index - 1];
        const crosses = !!previous && previous.stringIndex !== node.stringIndex;
        let technique;
        if (!prior) technique = firstStroke === "up" ? "U" : "D";
        else if (crosses && variant === "repick") technique = "D";
        else if (crosses && variant === "directional" && prior === "down" && node.stringIndex > previous.stringIndex) technique = "DG";
        else if (crosses && variant === "directional" && prior === "up" && node.stringIndex < previous.stringIndex) technique = "UG";
        else technique = prior === "down" ? "U" : "D";
        prior = technique.charAt(0) === "D" ? "down" : "up";
        return setStroke(Object.assign(node, {
          order: index + 1, accent: index === 0,
          phrase: crosses ? (technique.length > 1 ? "crossing · same direction" : variant === "repick" ? "crossing · new course starts down" : "crossing") : "same course"
        }), prior, technique);
      });
    }
    if (exercise.sequence === "depthLadder") {
      // Bar 1 at normal depth, bar 2 no deeper than the string (lighter);
      // group starts keep a little depth for the accent in both bars.
      const target = baseNodes[0];
      if (!target) return [];
      const slots = beats.length * sub;
      const groups = slotGroups(beats, sub, grooveId);
      return alternate(repeatTo([target], slots * 2), (index) => slotGroupStart(groups, index % slots), firstStroke).map((node, index) => {
        const shallow = index >= slots;
        return Object.assign(node, {
          accent: node.accent ? true : shallow ? false : undefined,
          phrase: shallow ? "shallow · no deeper than the string" : "normal depth"
        });
      });
    }
    if (exercise.sequence === "seam") {
      // baseNodes: the marked fragment of another drill, strokes kept as played there.
      return baseNodes.map((node, index) => Object.assign(cloneNode(node), {
        order: index + 1, accent: index === 0 || !!node.accent,
        phrase: `seam · ${node.phrase || "fragment"}`
      }));
    }
    if (exercise.sequence === "offsetLine") {
      // A leading rest shifts the line so every cell's target lands on a
      // beat (Marbin: hear the pattern on the displacement that keeps the
      // targets on the beat). Rest nodes pass through silent; the rest
      // alternate, accents on the targets.
      const rests = baseNodes.filter((node) => node.rest);
      const played = alternate(baseNodes.filter((node) => !node.rest).map(cloneNode), (index) => false, firstStroke)
        .map((event) => Object.assign(event, { accent: !!event.target }));
      const out = rests.map((rest) => Object.assign(cloneNode(rest), { silent: true, stroke: null, technique: "hold", durMult: rest.durMult || 1, phrase: "rest · the cell starts after the beat" })).concat(played);
      return out.map((event, index) => Object.assign(event, { order: index + 1 }));
    }
    if (exercise.sequence === "artic") {
      // baseNodes: cells of four scale notes, 1 + 3 across a string pair.
      // Down the neck: pick, pick, pull, pull. Up: pick, pick, hammer, hammer.
      const out = [];
      baseNodes.forEach((cell) => {
        if (!cell || !cell.tones || cell.tones.length < 4) return;
        const techniques = cell.ascending ? ["D", "D", "H", "H"] : ["D", "U", "P", "P"];
        cell.tones.slice(0, 4).forEach((tone, step) => {
          const technique = techniques[step];
          out.push(Object.assign(cloneNode(tone), {
            technique, stroke: technique === "D" ? "down" : technique === "U" ? "up" : null,
            gesture: technique === "D" || technique === "U" ? "pick" : "legato",
            accent: step === 1, chordStart: step === 0, shapeBase: null,
            cue: step === 1 ? "second attack: this is the one before the beat, lean on it" : step > 1 ? (cell.ascending ? "hammer-on: no pick, in time" : "pull-off: no pick, in time") : null,
            cueShort: step === 1 ? "lean" : step > 1 ? (cell.ascending ? "hammer" : "pull") : null,
            phrase: cell.label || (cell.ascending ? "up the pair" : "down the pair")
          }));
        });
      });
      return out.map((event, index) => Object.assign(event, { order: index + 1 }));
    }
    if (exercise.sequence === "spread") {
      // baseNodes: spread-triad grips from the app, each note carrying its
      // own stroke (down, down, up on a rising grip; alternating otherwise).
      // Notes without one alternate.
      if (baseNodes.length < 2) return [];
      return alternate(baseNodes.map(cloneNode), (index) => !!baseNodes[index].chordStart, firstStroke).map((event, index) => {
        const preset = baseNodes[index].presetTechnique;
        if (preset) Object.assign(event, { technique: preset, stroke: preset === "D" ? "down" : preset === "U" ? "up" : null, gesture: preset === "H" || preset === "P" ? "legato" : "pick" });
        return Object.assign(event, { order: index + 1, accent: !!baseNodes[index].chordStart });
      });
    }
    if (exercise.sequence === "pairTriads") {
      // One note on the lower string, two on the upper: down, down, wide up.
      return cellEvents(baseNodes, false, [0, 1, 2], ["D", "D", "U"], [null, null, WIDE_UP], "triad");
    }
    if (exercise.sequence === "doubleCell") {
      // Three on the lower string, two on the upper, and back: eight notes.
      return cellEvents(baseNodes, /down/.test(variant || ""), [0, 1, 2, 3, 4, 3, 2, 1],
        ["D", "U", "D", "DG", "U", "P", "D", "U"],
        [null, null, null, "sweep: the downstroke carries on to the upper string", WIDE_UP, "pull-off: one legato note, no pick", null, null], "cell");
    }
    if (exercise.sequence === "sixCell") {
      // One on the lower string, three on the upper, two pull-offs back down.
      return cellEvents(baseNodes, /down/.test(variant || ""), [0, 1, 2, 3, 2, 1],
        ["D", "D", "U", "D", "P", "P"],
        [null, null, null, "last pick: start bringing the pick back now", "pull-off: the pick travels home", "pull-off: be at the first string before the next down"], "cell");
    }
    if (exercise.sequence === "chordPick") {
      return chordPickEvents(baseNodes, chordPickPattern(settings && settings.chordPick && settings.chordPick.patternId), sub, beats.length);
    }
    if (exercise.sequence === "roads") {
      // baseNodes: [{ id, label, short, nodes }] - one closed route each.
      // Every road starts on the chosen first stroke and fills whole bars,
      // so the next road always begins on beat one.
      const beatOf = (index) => beats[Math.floor(index / sub) % beats.length];
      const out = [];
      baseNodes.forEach((road, roadIndex) => {
        if (!road || !road.nodes || road.nodes.length < 2) return;
        const events = alternate(road.nodes.map(cloneNode), (index) => index % sub === 0 && !!beatOf(index).first, firstStroke)
          .map((event, index) => Object.assign(event, {
            roadIndex, roadId: road.id, roadLabel: road.label, roadShort: road.short, roadStart: index === 0,
            phrase: road.label
          }));
        fillToBars(events, sub, beats.length);
        events.forEach((event) => out.push(event));
      });
      return out.map((event, index) => Object.assign(event, { order: index + 1 }));
    }
    if (exercise.sequence === "courseLine") {
      // baseNodes: one course's scale notes low to high, tonicIndex marked.
      // From the tonic up to the top, down to the bottom, back to the tonic.
      const tonic = Math.max(0, Math.min(baseNodes.length - 1, baseNodes.tonicIndex || 0));
      const order = [];
      for (let index = tonic; index < baseNodes.length; index++) order.push(index);
      for (let index = baseNodes.length - 2; index >= (tonic === 0 ? 1 : 0); index--) order.push(index);
      for (let index = 1; index < tonic; index++) order.push(index);
      if (order.length < 2) return [];
      nodes = order.map((index) => cloneNode(baseNodes[index]));
      const beatOf = (index) => beats[Math.floor(index / sub) % beats.length];
      return alternate(nodes, (index) => index % sub === 0 && !!beatOf(index).first, firstStroke).map((node, index) =>
        Object.assign(node, { phrase: order[index] === tonic ? "tonic" : index > 0 && order[index] > order[index - 1] ? "up the course" : "down the course" }));
    }
    if (exercise.sequence === "line") {
      // baseNodes: an already ordered closed line (the app builds the route).
      if (baseNodes.length < 2) return [];
      nodes = baseNodes.map(cloneNode);
      const beatOf = (index) => beats[Math.floor(index / sub) % beats.length];
      return alternate(nodes, (index) => !!nodes[index].lineStart || (index % sub === 0 && !!beatOf(index).first), firstStroke);
    }
    if (exercise.sequence === "diatonic") {
      // baseNodes: the dromos's chords in degree order, each { symbol,
      // numeral, tones: [nodes low to high] }. Up the neck chord by chord,
      // then back down; the loop restarts on the first chord.
      const chords = baseNodes.filter((chord) => chord && chord.tones && chord.tones.length >= 3);
      if (!chords.length) return [];
      const plan = chords.map((chord, index) => ({ chord, down: variant === "alternate" && index % 2 === 1 }));
      for (let index = chords.length - 2; index >= 1; index--) plan.push({ chord: chords[index], down: variant !== "alternate" || (chords.length - 2 - index) % 2 === 0 });
      nodes = [];
      plan.forEach((step) => {
        const tones = step.down ? step.chord.tones.slice().reverse() : step.chord.tones;
        const fretted = step.chord.tones.map((tone) => tone.fret).filter((fret) => fret > 0);
        const shapeBase = fretted.length ? Math.min.apply(null, fretted) : null;
        tones.forEach((tone, toneIndex) => nodes.push(Object.assign(cloneNode(tone), {
          shapeBase, chordStart: toneIndex === 0, chordSymbol: step.chord.symbol, numeral: step.chord.numeral,
          phrase: `${step.chord.numeral} · ${step.chord.symbol} · ${step.down ? "down" : "up"}`
        })));
      });
      return alternate(nodes, (index) => !!nodes[index].chordStart, firstStroke);
    }
    if (exercise.sequence === "single") {
      nodes = repeatTo(baseNodes.slice(0, 1), exercise.count);
      return alternate(nodes, (index) => index === 0, firstStroke).map((node) => Object.assign(node, { phrase: "ta–ka clock" }));
    }
    if (exercise.sequence === "degreeWindow") {
      const source = baseNodes.slice(0, 7);
      if (!source.length) return [];
      nodes = [];
      for (let start = 0; start < 4; start++) {
        [0, 1, 2, 3].forEach((offset) => nodes.push(cloneNode(source[(start + offset) % source.length])));
      }
      // ...and the mirror: windows walking back down, ending on the start.
      const top = source.length - 1;
      for (let start = 0; start < 4; start++) {
        [0, 1, 2, 3].forEach((offset) => nodes.push(cloneNode(source[Math.max(0, top - start - offset)])));
      }
      return alternate(nodes, (index) => index % 4 === 0, firstStroke).map((node, index) =>
        Object.assign(node, { phrase: `${index < 16 ? "up" : "down"} window ${(Math.floor(index / 4) % 4) + 1}` }));
    }
    if (exercise.sequence === "phraseCell") {
      const source = baseNodes.slice(0, 4);
      if (!source.length) return [];
      nodes = [0, 1, 2, 3, 2, 1, 0].map((index) => cloneNode(source[index % source.length]));
      return alternate(nodes, (index) => index === 0 || index === 3 || index === 6, firstStroke).map((node, index) =>
        Object.assign(node, { phrase: index < 3 ? "rise" : index === 3 ? "turn" : index < 6 ? "return" : "home" }));
    }
    if (exercise.sequence === "pulse") {
      // A whole bar of the selected rhythm at the current grid: sub notes per
      // click, accents on the group starts (it used to emit one note per
      // click and leave the rest of the bar silent).
      nodes = zigzag(baseNodes, beats.length * sub);
      const beatOf = (index) => beats[Math.floor(index / sub) % beats.length];
      return alternate(nodes, (index) => index % sub === 0 && !!beatOf(index).first, firstStroke).map((node, index) =>
        Object.assign(node, { group: beatOf(index).group, pulseUnit: beatOf(index).beat }));
    }
    if (exercise.sequence === "tremolo") {
      const target = baseNodes[0];
      if (!target) return [];
      nodes = [];
      [2, 4, 6, 8].forEach((size, groupIndex) => {
        repeatTo([target], size).forEach((node, index) => nodes.push(Object.assign(node, {
          burst: size, group: groupIndex + 1, groupStart: index === 0
        })));
      });
      return alternate(nodes, (index) => !!nodes[index].groupStart, firstStroke);
    }
    if (exercise.sequence === "ornament") {
      if (!baseNodes.length) return [];
      const picks = [0, 1, 2, 1, 2, 3].map((index) => cloneNode(baseNodes[index % baseNodes.length]));
      const techniques = firstStroke === "up" ? ["U", "H", "H", "P", "D", "SL"] : ["D", "H", "H", "P", "U", "SL"];
      return picks.map((node, index) => Object.assign(node, {
        order: index + 1, technique: techniques[index], accent: index === 0 || index === picks.length - 1,
        stroke: techniques[index] === "D" ? "down" : techniques[index] === "U" ? "up" : null
      }));
    }
    if (exercise.sequence === "arpeggio") {
      if (!baseNodes.length) return [];
      const picks = [0, 1, 2, 1, 3].map((index) => cloneNode(baseNodes[Math.min(index, baseNodes.length - 1)]));
      return alternate(picks, (index) => index === 0 || index === picks.length - 1, firstStroke);
    }
    if (exercise.sequence === "echo") {
      nodes = repeatTo(baseNodes, 4).concat(repeatTo(baseNodes, 4));
      const zones = variant === "zones";
      return alternate(nodes, (index) => index === 0 || index === 4, firstStroke).map((node, index) =>
        Object.assign(node, {
          phrase: !zones ? (index < 4 ? "call" : "answer") : index < 4 ? "call · pick over the sound hole" : "answer · pick near the bridge",
          cue: !zones ? null : index === 0 ? "Pick over the sound hole: round and soft." : index === 4 ? "Same notes, move the pick toward the bridge: bright, with more resistance." : null,
          cueShort: !zones ? null : index === 0 ? "soft" : index === 4 ? "edge" : null
        }));
    }
    if (exercise.sequence === "tripletGrammar") {
      let source = baseNodes;
      const firstCourseChange = source.findIndex((node, index) =>
        index > 0 && node.stringIndex !== source[index - 1].stringIndex);
      if (firstCourseChange > 0) {
        const start = firstCourseChange - 1;
        source = source.slice(start).concat(source.slice(0, start));
      }
      nodes = repeatTo(source, exercise.count);
      if (variant !== "glide") return alternate(nodes, (index) => index % 3 === 0, firstStroke);
      const downFirst = firstStroke !== "up";
      const techniques = [];
      for (let start = 0; start < nodes.length; start += 3) {
        const firstCrosses = nodes[start + 1] && nodes[start].stringIndex !== nodes[start + 1].stringIndex;
        const secondCrosses = nodes[start + 2] && nodes[start + 1].stringIndex !== nodes[start + 2].stringIndex;
        // Put the continued same-direction gesture ON the course change. A
        // two-notes-per-course route alternates which triplet boundary crosses,
        // naturally producing the documented D-D-U and U-D-D families.
        const crossFirst = firstCrosses || !secondCrosses;
        techniques.push(...(downFirst
          ? crossFirst ? ["D", "DG", "U"] : ["U", "D", "DG"]
          : crossFirst ? ["U", "UG", "D"] : ["D", "U", "UG"]));
      }
      return nodes.map((node, index) => {
        const technique = techniques[index];
        return Object.assign(cloneNode(node), {
          order: index + 1,
          technique,
          stroke: technique.charAt(0) === "D" ? "down" : "up",
          gesture: technique.length > 1 ? "glide" : "pick",
          accent: index % 3 === 0,
          phrase: technique.length > 1 ? "continue through course" : "single attack"
        });
      });
    }
    if (exercise.sequence === "openCourses") {
      // baseNodes: one open-course node per course, low to high (app-built).
      nodes = [];
      baseNodes.forEach((course, courseIndex) => {
        repeatTo([course], 8).forEach((node, index) => nodes.push(Object.assign(node, {
          phrase: course.note && course.note.name ? `${course.note.name} course` : `course ${courseIndex + 1}`, courseStart: index === 0
        })));
      });
      return alternate(nodes, (index) => !!nodes[index].courseStart, firstStroke);
    }
    if (exercise.sequence === "formationLadder") {
      // Same 12 notes, four rhythm formations: the notes never change, only
      // the grouping and accent map (Trigas's rhythm-formation category).
      const source = zigzag(baseNodes, 12);
      nodes = [];
      const passes = [
        { name: "straight 8ths", copies: 1, accent: (i) => i % 4 === 0, durMult: () => 1 },
        { name: "dotted pairs", copies: 1, accent: (i) => i % 2 === 0, durMult: (i) => (i % 2 === 0 ? 1.5 : 0.5) },
        { name: "triplet regroup", copies: 1, accent: (i) => i % 3 === 0, durMult: () => 1 },
        { name: "3+3+2 drive", copies: 2, accent: (i) => i % 8 === 0 || i % 8 === 3 || i % 8 === 6, durMult: () => 1 }
      ];
      passes.forEach((pass, passIndex) => {
        repeatTo(source, 12 * pass.copies).forEach((node, index) => nodes.push(Object.assign(node, {
          phrase: pass.name, formationAccent: pass.accent(index), durMult: pass.durMult(index), passIndex
        })));
      });
      return alternate(nodes, (index) => !!nodes[index].formationAccent, firstStroke);
    }
    if (exercise.sequence === "pulseAccentMap") {
      // 16ths against the active Greek pulse: accents come from the pulse's
      // own group map (styles.js), never invented. One pitch: this is rhythm
      // practice, and the pitch staying still is what exposes the accents.
      const target = baseNodes[0];
      if (!target) return [];
      const sub = 4;
      nodes = [];
      beats.forEach((beat) => {
        for (let unit = 0; unit < sub; unit++) {
          nodes.push(Object.assign(cloneNode(target), {
            phrase: `beat ${beat.beat}`,
            strong: !!beat.first && unit === 0,
            beatStart: unit === 0,
            clickEvery: true, clickGroups: !!beat.first && unit === 0, clickBarOne: beat.beat === 1 && unit === 0
          }));
        }
      });
      return alternate(nodes, (index) => !!nodes[index].strong, firstStroke).map((node) =>
        Object.assign(node, { softAccent: node.beatStart && !node.strong }));
    }
    if (exercise.sequence === "skeletonFill") {
      // Skeleton first: tonic, the tetrachord joint, the 3rd, the octave —
      // then the same line with every note, skeleton notes still weighted.
      const skeleton = baseNodes.filter((node) => node.skeleton);
      nodes = [];
      skeleton.forEach((node) => nodes.push(Object.assign(cloneNode(node), { phrase: "skeleton", durMult: 2 })));
      baseNodes.forEach((node) => nodes.push(Object.assign(cloneNode(node), { phrase: "filled", fillAccent: !!node.skeleton })));
      baseNodes.slice(0, -1).reverse().forEach((node) => nodes.push(Object.assign(cloneNode(node), { phrase: "filled · back", fillAccent: !!node.skeleton })));
      return alternate(nodes, (index) => nodes[index].phrase === "skeleton" || !!nodes[index].fillAccent, firstStroke);
    }
    if (exercise.sequence === "tripletDrive") {
      // One pitch, continuous triplets, the two documented glide families.
      const target = baseNodes[0];
      if (!target) return [];
      const family = variant === "udd" ? ["U", "D", "DG"] : variant === "dud" ? ["D", "U", "D"] : ["D", "DG", "U"];
      nodes = repeatTo([target], 12);
      return nodes.map((node, index) => {
        const technique = family[index % 3];
        return Object.assign(node, {
          order: index + 1, technique,
          stroke: technique.charAt(0) === "D" ? "down" : "up",
          gesture: technique.length > 1 ? "glide" : "pick",
          accent: index % 3 === 0, phrase: variant === "udd" ? "U–D–D family" : "D–D–U family"
        });
      });
    }
    if (exercise.sequence === "sextoletGlide") {
      // Two sextolets over a two-notes-per-course segment; the glide binds
      // the course crossing (Pennanen 2024: Hiotis used glides "especially
      // in triplets and sextolets").
      let source = baseNodes.slice(0, 6);
      if (source.length < 6) source = repeatTo(baseNodes, 6);
      nodes = repeatTo(source, 12);
      const downFirst = firstStroke !== "up";
      return nodes.map((node, index) => {
        const posInGroup = index % 6;
        const crosses = index > 0 && node.stringIndex !== nodes[index - 1].stringIndex;
        const technique = crosses ? (downFirst ? "DG" : "UG") : (posInGroup % 2 === 0) === downFirst ? "D" : "U";
        return Object.assign(node, {
          order: index + 1, technique,
          stroke: technique.charAt(0) === "D" ? "down" : "up",
          gesture: technique.length > 1 ? "glide" : "pick",
          accent: posInGroup === 0, phrase: `sextolet ${Math.floor(index / 6) + 1}`
        });
      });
    }
    if (exercise.sequence === "countedTremolo") {
      // The measured bridge toward free tremolo: counted bursts with a
      // controlled landing stroke (MandoIsland groupings), one course at a
      // time so it doubles as course coverage.
      const target = baseNodes[0];
      if (!target) return [];
      nodes = [];
      [[4, 1], [6, 1], [8, 1], [4, 2], [6, 4]].forEach(([burst, tail], groupIndex) => {
        repeatTo([target], burst + tail).forEach((node, index) => nodes.push(Object.assign(node, {
          phrase: `${burst}+${tail}`, burstStart: index === 0, landing: index >= burst, group: groupIndex + 1
        })));
      });
      return alternate(nodes, (index) => nodes[index].burstStart || nodes[index].landing, firstStroke);
    }
    if (exercise.sequence === "entryExit") {
      // Picked line -> free tremolo on the marked note -> picked exit that
      // lands with the click. Bickford's rule: the tremolo itself is
      // unmeasured; only its edges are timed.
      const rise = baseNodes.slice(0, 5);
      if (rise.length < 5) return [];
      // Climb, sustain the top in free tremolo, then pick back down home: the
      // loop closes on the note it started from.
      nodes = [0, 1, 2, 3, 4, 3, 2, 1, 0].map((index) => cloneNode(rise[index]));
      const marked = 4;
      return alternate(nodes, (index) => index === 0 || index === marked + 1, firstStroke).map((node, index) =>
        Object.assign(node, index === marked
          ? { technique: "TR", stroke: null, gesture: "free-tremolo", durMult: 4, phrase: "free tremolo: uncounted" }
          : { phrase: index < marked ? "picked entry" : "picked exit: land with the click" }));
    }
    if (exercise.sequence === "trebleCell") {
      // Anchor + D-U-D treble, twice. An Irish plectrum import wearing its
      // badge; a triplet-cell workout, not a Greek prescription.
      const target = baseNodes[0];
      if (!target) return [];
      const cell = ["D", "D", "U", "D"];
      nodes = repeatTo([target], 8);
      return nodes.map((node, index) => {
        const technique = cell[index % 4];
        return Object.assign(node, {
          order: index + 1, technique, stroke: technique === "D" ? "down" : "up",
          accent: index % 4 === 0, durMult: index % 4 === 0 ? 2 : 0.66,
          phrase: index % 4 === 0 ? "anchor" : "treble"
        });
      });
    }
    if (exercise.sequence === "registerContrast") {
      // The era-documented poles: sparse accented strokes versus dense
      // stroke-plus-slide playing, on one generated contour.
      const contour = repeatTo(baseNodes, 8);
      nodes = [];
      [0, 2, 4, 7].forEach((slot) => nodes.push(Object.assign(cloneNode(contour[slot]), {
        phrase: "sparse register", durMult: 2, sparse: true
      })));
      contour.concat(contour.slice(0, -1).reverse()).forEach((node, index) => nodes.push(Object.assign(cloneNode(node), {
        phrase: "dense register", gesture: index % 2 === 1 ? "slide" : "pick"
      })));
      return alternate(nodes, (index) => !!nodes[index].sparse || (nodes[index].phrase === "dense register" && index % 4 === 0), firstStroke);
    }
    if (exercise.sequence === "chunkBuilder") {
      // The dromos as named chunks: lower tetrachord twice, upper twice,
      // then the joined octave line. Chunk names ride on the nodes (app).
      const lower = baseNodes.filter((node) => node.chunk === "lower");
      const upper = baseNodes.filter((node) => node.chunk === "upper");
      nodes = [];
      repeatTo(lower, lower.length * 2).forEach((node, index) => nodes.push(Object.assign(node, {
        phrase: "lower chunk", chunkStart: index % Math.max(1, lower.length) === 0
      })));
      repeatTo(upper, upper.length * 2).forEach((node, index) => nodes.push(Object.assign(node, {
        phrase: "upper chunk", chunkStart: index % Math.max(1, upper.length) === 0
      })));
      baseNodes.forEach((node) => nodes.push(Object.assign(cloneNode(node), { phrase: "joined road" })));
      baseNodes.slice(0, -1).reverse().forEach((node) => nodes.push(Object.assign(cloneNode(node), { phrase: "joined road · home" })));
      return alternate(nodes, (index) => !!nodes[index].chunkStart, firstStroke);
    }
    if (exercise.sequence === "ghammazPivot") {
      // Home phrase ends ON the pivot note — which IS the next key's tonic —
      // then the destination's lower chunk launches from that same pitch.
      nodes = baseNodes.map((node) => cloneNode(node));
      return alternate(nodes, (index) => !!baseNodes[index].pivot || !!baseNodes[index].launch, firstStroke).map((node, index) =>
        Object.assign(node, baseNodes[index].pivot
          ? { durMult: 2, phrase: "pivot: this note IS the new tonic" }
          : { phrase: baseNodes[index].launch ? "new key, lower chunk" : "home key" }));
    }
    if (exercise.sequence === "arpCircuit") {
      // Triads through the active progression: root accented, chord tones
      // alternate-picked, chord label riding each group.
      nodes = baseNodes.map((node) => cloneNode(node));
      return alternate(nodes, (index) => !!baseNodes[index].chordStart, firstStroke).map((node, index) =>
        Object.assign(node, { phrase: baseNodes[index].chordSymbol || "chord" }));
    }
    if (exercise.sequence === "sequenceLadder") {
      // Mimisis: state the cell, restate it from the second chord's tone,
      // vary it, resolve (Papasolomontos: imitation in 10/10 taximia).
      nodes = baseNodes.map((node) => cloneNode(node));
      return alternate(nodes, (index) => !!baseNodes[index].cellStart, firstStroke).map((node, index) =>
        Object.assign(node, { phrase: baseNodes[index].cellPhase || "cell" }));
    }
    if (exercise.sequence === "skeletonDescent") {
      // The minore descent: skeleton pass (every other tone, held), then the
      // full run — generated from descendingRun, never a transcription.
      nodes = [];
      baseNodes.forEach((node, index) => {
        if (index % 2 === 0) nodes.push(Object.assign(cloneNode(node), { phrase: "skeleton", durMult: 2 }));
      });
      baseNodes.forEach((node) => nodes.push(Object.assign(cloneNode(node), { phrase: "full descent" })));
      return alternate(nodes, (index) => nodes[index].phrase === "skeleton", firstStroke);
    }
    if (exercise.sequence === "skipThirds") {
      // Broken thirds: pair starts accented; the skip itself is the drill.
      nodes = baseNodes.map((node) => cloneNode(node));
      return alternate(nodes, (index) => !!baseNodes[index].pairStart, firstStroke);
    }
    if (exercise.sequence === "mairLadder") {
      // One unchanged click, four densities (Mair import): quarters down,
      // 8ths down, 16ths alternate, 32nds alternate. At subdivision 4 the
      // durMults are 4 / 2 / 1 / 0.5 - the tempo itself never moves.
      const target = baseNodes[0];
      if (!target) return [];
      const passes = [
        { label: "quarters · all down", count: 4, durMult: 4, forced: "D" },
        { label: "8ths · all down", count: 8, durMult: 2, forced: "D" },
        { label: "16ths · alternate", count: 16, durMult: 1, forced: null },
        { label: "32nds · alternate", count: 32, durMult: 0.5, forced: null }
      ];
      nodes = [];
      passes.forEach((pass) => {
        for (let rep = 0; rep < pass.count; rep++) nodes.push(Object.assign(cloneNode(target), {
          phrase: pass.label, passStart: rep === 0, durMult: pass.durMult, forced: pass.forced
        }));
      });
      const line = alternate(nodes, (index) => !!nodes[index].passStart, firstStroke);
      return line.map((node, index) => nodes[index].forced
        ? Object.assign(node, { technique: nodes[index].forced, stroke: "down", crossing: null })
        : node);
    }
    if (exercise.sequence === "throughStroke") {
      // Rest-stroke trainer (import, labelled): landing downstroke with a
      // held rest on the next course, free upstroke home. Hold shrinks by
      // variant; the through-depth is the one graded variable.
      const hold = variant === "rebound" ? 1 : variant === "holdHalf" ? 1.5 : 2;
      nodes = [];
      baseNodes.forEach((course) => {
        for (let rep = 0; rep < 4; rep++) {
          nodes.push(Object.assign(cloneNode(course), { phrase: "land on next course", courseStart: rep === 0, durMult: hold, landing: true }));
          nodes.push(Object.assign(cloneNode(course), { phrase: "free return", durMult: 1 }));
        }
      });
      return nodes.map((node, index) => Object.assign(node, {
        order: index + 1,
        technique: node.landing ? "D" : "U",
        stroke: node.landing ? "down" : "up",
        accent: !!node.courseStart
      }));
    }
    if (exercise.sequence === "monopenies") {
      // Direction isolation: all-down pass (silent return), all-up pass,
      // then strict alternation. Crossing labels stay off forced passes -
      // they describe alternation, which those passes deliberately break.
      const passes = [["D", "monopenies · all down"], ["U", "all up"], [null, "diplopenies · alternate"]];
      nodes = [];
      passes.forEach(([forced, label]) => {
        baseNodes.forEach((node, index) => nodes.push(Object.assign(cloneNode(node), { phrase: label, passStart: index === 0, forced })));
      });
      const line = alternate(nodes, (index) => !!nodes[index].passStart, firstStroke);
      return line.map((node, index) => nodes[index].forced
        ? Object.assign(node, { technique: nodes[index].forced, stroke: nodes[index].forced === "D" ? "down" : "up", crossing: null })
        : node);
    }
    if (exercise.sequence === "traversalCountdown") {
      // Settle time per course shrinks 4 -> 2 -> 1; every arrival on a new
      // course is a downstroke (Stahl import), strokes alternate inside the
      // course block.
      const per = variant === "one" ? 1 : variant === "two" ? 2 : 4;
      nodes = [];
      baseNodes.forEach((course) => {
        for (let rep = 0; rep < per; rep++) nodes.push(Object.assign(cloneNode(course), { phrase: `${per} per course`, courseStart: rep === 0 }));
      });
      let step = 0;
      return nodes.map((node, index) => {
        if (node.courseStart) step = 0; else step++;
        const down = step % 2 === 0;
        return Object.assign(node, { order: index + 1, technique: down ? "D" : "U", stroke: down ? "down" : "up", accent: !!node.courseStart });
      });
    }
    if (exercise.sequence === "crossingFlip") {
      // Cell x4, two beats of clicked silence, the one-note-flipped cell x4.
      // Silent nodes keep the alternation clock honest; only the re-entry
      // is scored, and it is self-scored.
      const lower = baseNodes.filter((node) => node.cell === "lower");
      const upper = baseNodes.filter((node) => node.cell === "upper");
      if (!lower.length || !upper.length) return [];
      const small = variant === "one-one";
      const cellA = small ? [lower[0], upper[0]] : lower.slice(0, 3).concat(upper.slice(0, 1));
      const cellB = small ? [lower[0], upper[0], lower[1] || lower[0]] : lower.slice(0, 2).concat(upper.slice(0, 1));
      nodes = [];
      const pushBlock = (cell, label) => {
        for (let rep = 0; rep < 4; rep++) cell.forEach((node, index) => nodes.push(Object.assign(cloneNode(node), { phrase: label, blockStart: rep === 0 && index === 0 })));
        for (let rest = 0; rest < 4; rest++) nodes.push(Object.assign(cloneNode(cell[0]), { silent: true, phrase: "silence · hand floats" }));
      };
      pushBlock(cellA, small ? "cell A · 1+1" : "cell A · 3+1");
      pushBlock(cellB, small ? "cell B · one note added" : "cell B · one note removed");
      pushBlock(cellA, "cell A again");
      pushBlock(cellB, small ? "cell B again" : "cell B again");
      return alternate(nodes, (index) => !!nodes[index].blockStart, firstStroke);
    }
    if (exercise.sequence === "triadLadder") {
      // Root, 1st, 2nd inversion climbing then descending; inversion labels
      // ride the nodes (app supplies placements + labels).
      nodes = baseNodes.map((node) => cloneNode(node));
      return alternate(nodes, (index) => !!baseNodes[index].inversionStart, firstStroke).map((node, index) =>
        Object.assign(node, { phrase: baseNodes[index].inversionLabel || "ladder" }));
    }
    if (exercise.sequence === "featherTouch") {
      // One pitch, four dynamic passes. The pass labels ride the tiles; the
      // reference audio carries timing only, at one volume - the screen
      // never promises dynamics the audio does not play.
      const target = baseNodes[0];
      if (!target) return [];
      nodes = [];
      ["whisper pass", "half volume", "full volume", "whisper again"].forEach((phase) => {
        repeatTo([target], 8).forEach((node, index) => nodes.push(Object.assign(node, {
          phrase: phase, passStart: index === 0
        })));
      });
      return alternate(nodes, (index) => !!nodes[index].passStart, firstStroke);
    }
    if (exercise.sequence === "courseTarget") {
      // Isolated attacks: each note held double so the silence after the
      // attack is part of the drill. Skip landings carry the accent - they
      // are where the aim fails first.
      nodes = baseNodes.map((node) => Object.assign(cloneNode(node), {
        durMult: 2, phrase: node.skip ? "skip landing" : "adjacent walk"
      }));
      return alternate(nodes, (index) => !!baseNodes[index].skip, firstStroke);
    }
    if (exercise.sequence === "neckLadder") {
      // The ladder: same road, each practical position in turn; accents mark
      // the shifts so the ear checks the hand's travel against the pulse.
      nodes = baseNodes.map((node) => cloneNode(node));
      return alternate(nodes, (index) => !!baseNodes[index].positionShift, firstStroke).map((node, index) =>
        Object.assign(node, { phrase: baseNodes[index].positionLabel || "ladder" }));
    }
    if (exercise.sequence === "arpChunks") {
      // Four-note chord chunks: root accented, chord label riding each group,
      // the octave top flagged as the launch toward the next change.
      nodes = baseNodes.map((node) => cloneNode(node));
      return alternate(nodes, (index) => !!baseNodes[index].chordStart, firstStroke).map((node, index) =>
        Object.assign(node, { phrase: baseNodes[index].octaveTop ? `${baseNodes[index].chordSymbol || "chunk"} · launch` : baseNodes[index].chordSymbol || "chunk" }));
    }
    if (exercise.sequence === "instantTranspose") {
      // Phrase in the home key, a cue chord, the same phrase in the cue key.
      nodes = baseNodes.map((node) => cloneNode(node));
      return alternate(nodes, (index) => !!baseNodes[index].cue || !!baseNodes[index].phraseStart, firstStroke).map((node, index) =>
        Object.assign(node, baseNodes[index].cue
          ? { technique: "CHORD", stroke: null, gesture: "cue", durMult: 2, phrase: "cue chord: go" }
          : { phrase: baseNodes[index].keyLabel || "phrase" }));
    }
    // The whole path, never a count-truncated slice: truncation cut the
    // up-and-back path back to an ascending-only octave with a leap at the seam.
    nodes = baseNodes.map((node) => cloneNode(node));
    return alternate(nodes, null, firstStroke);
  }

  // A practice run stays deliberately small: repeat one exact motor problem,
  // or evolve it through playable positions and/or a circle-of-fourths key
  // route. The caller supplies positions already verified for the instrument.
  function buildPracticePlan(options) {
    const o = Object.assign({
      tonic: "D", position: 5, repeats: 4, runMode: "loop", movement: "position",
      tonics: ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"],
      positions: [{ position: 5, lowFret: 5 }]
    }, options || {});
    const repeats = [1, 2, 4, 6].includes(+o.repeats) ? +o.repeats : 4;
    const runMode = o.runMode === "evolve" ? "evolve" : "loop";
    const movement = ["position", "key", "both"].includes(o.movement) ? o.movement : "position";
    const tonics = Array.isArray(o.tonics) && o.tonics.length ? o.tonics : [o.tonic];
    const normalizedPositions = (Array.isArray(o.positions) ? o.positions : [])
      .map((item) => typeof item === "number" ? { position: item, lowFret: item } : item)
      .filter((item) => item && Number.isFinite(+item.position))
      .sort((left, right) => (+left.lowFret || +left.position) - (+right.lowFret || +right.position));
    if (!normalizedPositions.length) normalizedPositions.push({ position: +o.position || 0, lowFret: +o.position || 0 });
    const startPositionIndex = normalizedPositions.reduce((best, item, index) =>
      Math.abs(+item.position - +o.position) < Math.abs(+normalizedPositions[best].position - +o.position) ? index : best, 0);
    const positionRoute = normalizedPositions.slice(startPositionIndex).concat(normalizedPositions.slice(0, startPositionIndex));
    const startTonicIndex = Math.max(0, tonics.indexOf(o.tonic));

    return Array.from({ length: repeats }, (_, index) => {
      const advances = runMode === "evolve" ? index : 0;
      const movePosition = movement === "position" || movement === "both";
      const moveKey = movement === "key" || movement === "both";
      const position = movePosition ? positionRoute[advances % positionRoute.length] : { position: +o.position || 0, lowFret: +o.position || 0 };
      const tonic = moveKey ? tonics[(startTonicIndex + advances * 5) % tonics.length] : o.tonic;
      return {
        index, tonic, position: +position.position, lowFret: Number.isFinite(+position.lowFret) ? +position.lowFret : +position.position,
        label: runMode === "loop" ? `Loop ${index + 1}` : `Stage ${index + 1}`
      };
    });
  }

  function selfTest() {
    const results = [];
    // check(name, pass) or check(name, want, got): the three-argument form
    // compares, so an expectation can actually fail.
    const check = (name, ...rest) => results.push(rest.length > 1
      ? { name, pass: rest[0] === rest[1], detail: rest[0] === rest[1] ? "" : `want ${rest[0]}, got ${rest[1]}` }
      : { name, pass: !!rest[0], detail: "" });
    const knowledge = window.BouzoukiKnowledge;
    check("picking exercise ids are unique", new Set(EXERCISES.map((item) => item.id)).size === EXERCISES.length);
    check("picking curriculum order is continuous", EXERCISES.every((item, index) => item.order === index + 1));
    check("every picking category has an exercise", CATEGORIES.every((category) => EXERCISES.some((item) => item.category === category.id)));
    check("every exercise is actionable and bounded", EXERCISES.every((item) =>
      item.steps.length === 3 && item.listen && item.pass && item.theory && /Dromos|not a|not copied|not his/i.test(item.boundary)));
    check("every named claim links to a source", EXERCISES.every((item) => /^https:\/\//.test(item.sourceHref) && item.evidence && item.sourceLabel));
    check("every exercise declares a valid articulation", EXERCISES.every((item) => !!ARTICULATIONS[item.articulation]));
    check("every exercise belongs to one mastery phase", !!knowledge && EXERCISES.every((item) => !!knowledge.phaseForExercise(item.id)));
    check("every exercise provenance resolves", !!knowledge && EXERCISES.every((item) =>
      item.sourceIds.length && item.sourceIds.every((id) => !!knowledge.sourceById(id))));
    check("community evidence cannot be an exercise's only authority", !!knowledge && EXERCISES.every((item) =>
      item.sourceIds.some((id) => knowledge.sourceById(id).rank < 3)));
    const sample = Array.from({ length: 12 }, (_, index) => ({ midi: 60 + index, stringIndex: Math.floor(index / 3), fret: index, note: { degree: String(index + 1) } }));
    const clock = buildSequence("down-up-clock", sample, []);
    check("ta-ka clock repeats one pitch with eight distinct attacks", clock.length === 8 && new Set(clock.map((event) => event.midi)).size === 1 && clock.every((event) => /^(D|U)$/.test(event.technique)));
    const line = buildSequence("picked-dromos-line", sample, []);
    check("articulated dromos line picks every displayed note", line.length === sample.length && line.every((event) => /^(D|U)$/.test(event.technique)));
    const strict = buildSequence("mixed-crossings", sample, []);
    check("strict alternate plan never repeats a stroke", strict.every((event, index) => index === 0 || event.stroke !== strict[index - 1].stroke));
    const pulse = buildSequence("grouped-accents", sample, [
      { beat: 1, group: 1, first: true }, { beat: 2, group: 1, first: false },
      { beat: 3, group: 2, first: true }, { beat: 4, group: 2, first: false }
    ]);
    check("grouped accents follow group starts", "1,3", pulse.map((event, index) => event.accent ? index + 1 : null).filter(Boolean).join(","));
    check("tremolo ladder is 2+4+6+8", 20, buildSequence("tremolo-ladder", sample, []).length);
    const windows = buildSequence("degree-window", sample, []);
    check("dexterity windows climb four cells and walk four back", windows.length === 32 && windows.filter((event) => event.accent).length === 8);
    check("grouped accents fill a whole bar at the grid", 8, buildSequence("grouped-accents", sample, [
      { beat: 1, group: 1, first: true }, { beat: 2, group: 1, first: false },
      { beat: 3, group: 2, first: true }, { beat: 4, group: 2, first: false }], "down", null, 2).length);
    // Enclosures: a leading rest puts every target on a beat.
    const circled = buildSequence("enclosure-cells", [{ rest: true, durMult: 1 }].concat([0, 1, 2, 3, 4, 5].map((index) => ({ stringIndex: 0, fret: 3 + index, midi: 60 + index, note: {}, target: index % 3 === 2 }))), [{ first: true }, {}, { first: true }, {}], "down", "na", 3, {});
    check("the enclosure line opens with a silent rest", true, circled[0].silent === true && circled[0].stroke === null);
    check("enclosure targets land on beats", "3,6", circled.map((event, index) => event.accent ? index : null).filter((index) => index != null).join(","));
    // Articulation cells: two attacks and two slurs.
    const artic = buildSequence("articulation-cells", [{ ascending: false, tones: [4, 3, 2, 1].map((fret, i) => ({ stringIndex: i ? 0 : 1, fret, midi: 60 - i, note: {} })) }, { ascending: true, tones: [1, 2, 3, 4].map((fret, i) => ({ stringIndex: i ? 1 : 0, fret, midi: 60 + i, note: {} })) }], [{ first: true }], "down", "top", 4, {});
    check("down the pair is pick, pick, pull, pull; up is pick, pick, hammer, hammer", "D,U,P,P,D,D,H,H", artic.map((event) => event.technique).join(","));
    check("slurs carry no stroke", true, artic[2].stroke === null && artic[6].stroke === null);
    // Pair cells: fixed grammar per cell, cells move up and back, cues ride the events.
    const pairTone = (stringIndex, fret) => ({ stringIndex, fret, midi: 50 + stringIndex * 5 + fret, freq: 440, note: {} });
    const pairCells = [[2, 4, 5], [4, 5, 7], [5, 7, 9]].map((frets, index) => ({ label: `cell ${index + 1}`, tones: [pairTone(0, frets[0]), pairTone(1, frets[1]), pairTone(1, frets[2])] }));
    const ddu = cellEvents(pairCells, false, [0, 1, 2], ["D", "D", "U"], [null, null, WIDE_UP], "triad");
    check("pair triads go up and back without doubling the ends", 12, ddu.length);
    check("pair triads are picked down, down, up", "D,D,U", ddu.slice(0, 3).map((event) => event.technique).join(","));
    check("the wide upstroke carries its cue", true, ddu[2].cue === WIDE_UP && !ddu[0].cue);
    const eight = cellEvents([{ label: "c", tones: [2, 4, 5, 4, 6].map((fret, i) => pairTone(i < 3 ? 0 : 1, fret)) }], false, [0, 1, 2, 3, 4, 3, 2, 1], ["D", "U", "D", "DG", "U", "P", "D", "U"], [], "cell");
    check("the double-time cell is eight notes with one sweep and one pull-off", "D,U,D,DG,U,P,D,U", eight.map((event) => event.technique).join(","));
    check("a pull-off has no stroke", true, eight[5].stroke === null && eight[3].stroke === "down");
    // Chord picking: the pattern reads strings from the chord and fills the bar.
    const six = { symbol: "Em7", degreeLabel: "ii", tones: [0, 1, 2, 3, 4, 5].map((stringIndex) => ({ stringIndex, fret: stringIndex % 2 ? 2 : 0, midi: 40 + stringIndex * 5, freq: 440, note: {} })) };
    const house = chordPickEvents([six], chordPickPattern("house"), 2, 4);
    check("the house pattern walks 6 4 3 2 3 1 3 2", "0,2,3,4,3,5,3,4", house.map((event) => event.stringIndex).join(","));
    check("the house pattern picks down down down down up down up down", "D,D,D,D,U,D,U,D", house.map((event) => event.technique).join(","));
    const four = { symbol: "D", degreeLabel: "I", tones: [2, 3, 4, 5].map((stringIndex) => ({ stringIndex, fret: 2, midi: 50 + stringIndex * 5, freq: 440, note: {} })) };
    check("a string the chord lacks falls back to the bass", "2,2,3,4,3,5,3,4", chordPickEvents([four], chordPickPattern("house"), 2, 4).map((event) => event.stringIndex).join(","));
    // Re-entrant laouto grip: G2 sits on course 1, C3 on course 0. The bass is
    // the sounding lowest note, so B reads course 1 first.
    const reentrant = { symbol: "C", degreeLabel: "I", tones: [{ stringIndex: 0, fret: 0, midi: 48, freq: 440, note: {} }, { stringIndex: 1, fret: 0, midi: 43, freq: 440, note: {} }, { stringIndex: 2, fret: 2, midi: 52, freq: 440, note: {} }] };
    check("chord picking names the bass by sounding pitch on a re-entrant tuning", "1,0,0,2", chordPickEvents([reentrant], chordPickPattern("alternating-bass"), 1, 4).map((event) => event.stringIndex).join(","));
    check("the pattern cycles to fill a long bar exactly", 18, chordPickEvents([six], chordPickPattern("house"), 2, 9).length);
    check("every chord-pick pattern parses", true, CHORD_PICK_PATTERNS.every((pattern) => chordPickSteps(pattern).every((step) => /^(B|A|[1-6])$/.test(step.where))));
    // Fingering: every fretted note gets a finger, shifts are marked.
    const fretLine = (frets) => frets.map((fret) => ({ stringIndex: 0, fret }));
    const oneCourse = assignFingers(fretLine([2, 4, 5, 7, 9, 11, 12, 11, 9, 7, 5, 4, 2]));
    check("every fretted note on a traveling line gets a finger", true, oneCourse.every((slot) => slot.finger >= 1 && slot.finger <= 4));
    check("a traveling line marks its shifts", true, oneCourse.filter((slot) => slot.shift).length >= 2);
    check("a note is never more than one fret outside its hand window", true,
      oneCourse.every((slot, index) => { const fret = [2, 4, 5, 7, 9, 11, 12, 11, 9, 7, 5, 4, 2][index]; return fret >= slot.base - 1 && fret <= slot.base + 4; }));
    const inBox = assignFingers(fretLine([6, 7, 9, 6, 7, 9]));
    check("a four-fret box needs no shift", 0, inBox.filter((slot) => slot.shift).length);
    check("box fingers are one per fret", "1,2,4,1,2,4", inBox.map((slot) => slot.finger).join(","));
    const grips = assignFingers(markShapes([{ fret: 9, chordStart: true }, { fret: 9 }, { fret: 7 }, { fret: 4, chordStart: true }, { fret: 2 }, { fret: 2 }].map((event, index) => Object.assign({ stringIndex: index % 3 }, event))));
    check("a chord shape keeps one hand position with the low fret under finger 1", "3,3,1,3,1,1", grips.map((slot) => slot.finger).join(","));
    check("a five-fret cell spreads the fingers: 1, 3, 4 on frets 1, 4, 5", "4,1,3,4", assignFingers([{ stringIndex: 0, fret: 5, shapeBase: 1 }, { stringIndex: 1, fret: 1, shapeBase: 1 }, { stringIndex: 1, fret: 4, shapeBase: 1 }, { stringIndex: 1, fret: 5, shapeBase: 1 }]).map((slot) => slot.finger).join(","));
    check("open strings are finger 0", 0, assignFingers([{ stringIndex: 0, fret: 0 }, { stringIndex: 0, fret: 2 }])[0].finger);
    const grid = timeline([{ durMult: 1 }, { durMult: 1 }, { durMult: 2 }, { durMult: 4 }], 2, 2);
    check("timeline puts events in bars", "0,0,0,1", grid.starts.map((start) => start.bar).join(","));
    // Rhythm comp: every pattern fills exactly one bar of its rhythm.
    const styles = window.StyleLibrary;
    COMP_PATTERNS.forEach((pattern) => {
      const style = styles && styles.byId(pattern.rhythm);
      check(`comp ${pattern.id} uses only B b D U X -`, true, /^[BbDUX-]+$/.test(pattern.steps));
      if (style && style.id === pattern.rhythm) check(`comp ${pattern.id} fills one ${pattern.rhythm} bar`, style.beats * pattern.stepsPerUnit, pattern.steps.length);
    });
    check("every researched comp pattern names a source that links out", true,
      COMP_PATTERNS.every((pattern) => pattern.status === "skeleton" || (pattern.sources || []).some((source) => /^https?:\/\//.test(source.url))));
    const tone = (midi, stringIndex, fret) => ({ midi, freq: 440, stringIndex, fret, note: {} });
    const bar = { symbol: "G", degreeLabel: "I", tones: [tone(55, 0, 0), tone(59, 1, 0), tone(62, 2, 0)], bass: tone(55, 0, 0), alt: tone(62, 2, 0), top: tone(62, 2, 0) };
    const comp = compEvents([bar], { stepsPerUnit: 2, steps: "B-DUX-DU" }, 2);
    check("comp strums carry the chord and the right stroke", "D,D,U,X,D,U", comp.map((event) => event.technique).join(","));
    check("comp let-ring ties onto the previous step", 2, comp[0].durMult);
    // Loop law + workbench closure.
    const filled = fillToBars([{ durMult: 1 }, { durMult: 1 }, { durMult: 1 }], 2, 4);
    check("fillToBars rings the landing to the bar line", 8, filled.reduce((sum, event) => sum + event.durMult, 0));
    ["scale", "threes", "fours", "thirds", "triads", "turns"].forEach((cell) => {
      ["upback", "downback"].forEach((direction) => {
        const steps = workbenchIndices(10, cell, direction);
        const inside = steps.every((step) => step.i >= 0 && step.i < 10);
        const seam = Math.abs(steps[steps.length - 1].i - steps[0].i);
        check(`workbench ${cell} ${direction} stays on the route and closes`, true, inside && seam <= 2);
      });
    });
    check("groups of 4 walk the scale one step at a time", "0,1,2,3,1,2,3,4", workbenchIndices(5, "fours", "up").map((step) => step.i).join(","));
    const thesi = workbenchEvents(Array.from({ length: 8 }, (_, index) => ({ midi: 60 + index, stringIndex: 0, fret: index, note: {} })),
      { cell: "scale", direction: "up", pattern: "thesi" }, [{ first: true }, { first: false }, { first: true }, { first: false }, { first: false }], "down", 1);
    check("thesi puts a downstroke on every group start, doubling across odd groups", "D,U,D,U,D,D,U,D", thesi.map((event) => event.technique).join(","));
    check("ornament plan separates picked and legato events", "D,H,H,P,U,SL", buildSequence("pick-legato", sample, []).map((event) => event.technique).join(","));
    check("phrase cell rises, turns, and returns home", "rise,rise,rise,turn,return,return,home", buildSequence("mode-phrase-cell", sample, []).map((event) => event.phrase).join(","));
    check("Pennanen A/B keeps twelve pitches while changing stroke grammar", 12, buildSequence("triplet-grammar", sample, [], "down", "glide").length);
    const twoPerCourse = Array.from({ length: 12 }, (_, index) => ({ midi: 60 + index, stringIndex: Math.floor(index / 2), fret: index, note: { degree: String(index + 1) } }));
    const glide = buildSequence("triplet-grammar", twoPerCourse, [], "down", "glide");
    check("glide comparison exposes documented D-D-U and U-D-D families", "D,DG,U,U,D,DG", glide.slice(0, 6).map((event) => event.technique).join(","));
    check("glide comparison honours the selected first stroke", "down", glide[0].stroke);
    check("every glide lands on a real course crossing", true, glide.every((event, index) =>
      event.gesture !== "glide" || index > 0 && event.stringIndex !== glide[index - 1].stringIndex));
    const positions = [{ position: 2, lowFret: 2 }, { position: 5, lowFret: 5 }, { position: 7, lowFret: 7 }, { position: 10, lowFret: 10 }];
    const loopPlan = buildPracticePlan({ tonic: "D", position: 5, repeats: 4, runMode: "loop", movement: "both", positions });
    check("loop plan preserves one exact problem", true, loopPlan.every((stage) => stage.tonic === "D" && stage.position === 5));
    const keyPlan = buildPracticePlan({ tonic: "D", position: 5, repeats: 4, runMode: "evolve", movement: "key", positions });
    check("key evolution follows circle of fourths", "D,G,C,F", keyPlan.map((stage) => stage.tonic).join(","));
    const positionPlan = buildPracticePlan({ tonic: "D", position: 5, repeats: 4, runMode: "evolve", movement: "position", positions });
    check("position evolution visits practical shapes then wraps", "5,7,10,2", positionPlan.map((stage) => stage.position).join(","));
    return { ok: results.every((result) => result.pass), results };
  }

  window.PickingLab = {
    BAND_KEY_CYCLE, bandPivotPc, CATEGORIES, ARTICULATIONS, EXERCISES, byId, buildSequence, buildPracticePlan,
    WORKBENCH, workbenchIndices, workbenchEvents, workbenchLabel, fillToBars,
    COMP_PATTERNS, compPatternsFor, compPattern, compEvents, assignFingers, markShapes, timeline,
    CHORD_PICK_PATTERNS, chordPickPattern, chordPickEvents, cellEvents, upAndBack, selfTest };
})();
