/* page-guides.js — answer-first teaching copy for every Dromos workspace.
 * Pure data and selection logic; the app owns rendering and focus behavior.
 */
(function () {
  "use strict";

  const GUIDES = {
    today: {
      purpose: "Choose the right practice",
      answer: "Use Today when you are not sure where to begin.",
      result: "It gives you a short order: hear the change, name it, then find it on your instrument.",
      steps: ["Choose the first practice card you have not done today.", "Stay with that exercise until its success check is true.", "Return here and choose the next card; one clear pass is enough."],
      done: "You can describe what changed before you try to play it.",
      why: "A fixed order prevents random practice. Your ear learns the sound first, your mind gives it a name, and your hands receive a clear destination.",
      terms: [["Practice card", "A button that opens one exercise."], ["Pass", "One honest attempt where you can hear or explain the goal; it does not mean perfect performance."]],
      notes: ["The spacing (1, 3, 7, 16, 35, 80 days), the three-clean-loop set and the five-part session are the app's method, built on spacing, mixing and recall findings in motor-skill research."],
      targetId: "todayApp"
    },
    explore: {
      purpose: "See a scale on the whole neck",
      answer: "Pick the instrument, a key and a scale, or tap notes to build your own.",
      result: "Every note you turn on shows on every string at once, and the chords those notes make sit under the neck.",
      steps: ["Choose the instrument, the key and a scale, then set the frets you want to see.", "Tap a note on the neck or under Notes on the neck (in Settings on a phone) to add or remove it everywhere. Set root, then a note, moves the root.", "Tap a chord or open a progression under the neck to mark the notes to aim for; Scale only goes back to the scale."],
      done: "You can find the root, 3rd and 5th of the scale on every string without counting frets.",
      why: "Seeing one note on every string at once joins the positions up, so the neck stops being a set of separate boxes.",
      terms: [["Root", "The home note of the scale, drawn with a double ring."], ["Custom", "A set of notes changed from a named scale. Save keeps it under My scales on this device."], ["Octave pair", "On the laouto the C, G and D courses pair a thick string with a thin one an octave higher."],
        ["Extra notes", "Small notes in brackets, like (♭7), are notes a source says the scale also uses, for example coming down or in passing. Tap one in the line under the scale name, or on the neck, to read what the source says."],
        ["Scale list", "Group the scales by family, by major or minor, or by where they are played; Mine holds your recent and saved scales. Typing searches every scale whatever the group."],
        ["Moves to and Back", "Moves to lists the scales a source shows this dromos moving to; a tap changes the key and the scale together. Back goes back one move at a time."],
        ["About", "Opens the scale sheet, the last block on the page: the scale's notes, your own notes, the family, where the dromos moves, the tunes Zotos names, what the teachers say and the sources. Tap its title to close or open it; the page remembers that choice."],
        ["My notes", "Your own notes on the scale, in the scale sheet under the scale's notes; Note, beside About, starts a new one. A note belongs to the scale, not the key: a note on Nikriz shows in every key, here and on the Chords page. Notes stay on this device, kept for each player; nothing is sent."],
        ["Research", "Research, under one of your notes, asks an AI service to look for sources on it. It shows only when that service is set up. Before anything is sent you see exactly what goes: the note, the scale name and your instrument, and none of your other notes. The answer is an AI draft, not checked: each finding carries its sources, and it stays with that note on this device until you remove it."]],
      targetId: "exploreNeck"
    },
    chords: {
      purpose: "The chords of a scale by number, and every way to hold them",
      answer: "Pick a key and a scale, read its chords by number, tap one to see every way to hold it and hear it.",
      result: "The number row shows one chord for each degree of the scale; the table under the neck shows the best grip for each bass note, or for the whole family, in each part of the neck.",
      steps: ["Choose the key and the scale; they are the same key and scale as the Fretboard page. Any chord drops the scale and picks a chord by root and type.", "Choose how much of the chord: the root, the root and 5th, the chord, or the 7th. Tap a number, or press 1 to 7, to put that chord on the neck.", "Read the table: This chord shows each bass note in each part of the neck; The family shows every chord of the scale. Tap a box to hear it, use the arrow keys to walk the grips, and Strum or Arpeggiate to play it again."],
      done: "You can play the main chords of a dromos in two parts of the neck and say each one's number.",
      why: "A number names a chord's place in the scale, so the same row works in every key; the lowest note decides how the chord sits under a melody.",
      terms: [
        ["Number", "The chord's degree in the scale, in Roman numerals: uppercase is major, lowercase minor, ° diminished, + augmented, ♭ a degree below the major scale's."],
        ["Main", "On the laouto, the chords the named teacher gives as the main chords of this dromos. Off the laouto the page names no teacher."],
        ["Adds", "A chord that uses a note outside the scale says which note it adds."],
        ["Chord box", "Courses run left to right as they sit on the instrument, frets run down. A dot is a fretted note with its finger number, ○ is an open course, × is a course you do not play, a long bar is an index barre. A number at the side is the first fret shown."],
        ["Bass note", "The lowest sounding note of the grip. On the laouto the G course is the lowest string, so near the nut the bass is whatever the G course plays: open C is C with G in the bass; A (1-2-2-0) and G (2-0-0-2) have the root in the bass. From about fret 5 up the C course can be lower."],
        ["One finger per note", "Christos Zotos teaches one finger for each note of the chord."],
        ["Index barre", "Dimitris Mystakidis lays the index across two courses and the other fingers take the rest; his movable shapes come in two families, root on the C course and root on the G course (Skotis 2008, Machairiotis 2015)."],
        ["Stretch", "A grip wider than a comfortable hand on this neck, measured in millimetres. On the 71 cm laouto two frets fit the hand anywhere, three from about fret 3 up, four from about fret 7 up."],
        ["Scale list", "Group the scales by family, by major or minor, or by where they are played; Mine holds your recent and saved scales. Typing searches every scale whatever the group."],
        ["Moves to and Back", "Moves to lists the scales a source shows this dromos moving to; a tap changes the key and the scale together. Back goes back one move at a time."],
        ["About the scale", "The last block on the page, as on the Fretboard page: the scale's notes, your own notes on the scale, the family, where the dromos moves, each laouto teacher's chords for it, what the teachers say, and every source the page cites. What the teachers say about chords opens their notes on Concepts. Your notes are the same ones the Fretboard page shows (Note starts a new one), and they stay on this device."]
      ],
      notes: [
        "The laouto keeps the beat and holds the tonal centre with few chords: the main chords of the dromos, about one per bar (Zotos, reported in Sarakatsianos 2011).",
        "Teachers disagree about the 3rd. Dimitris Mystakidis teaches root-and-5th chords under klarino, violin or oud, because those instruments do not play tempered 3rds, and Dimitris Grigoriadis starts from a drone or a root-and-5th chord. Christos Zotos rejects that and plays chords with their 3rd.",
        "Two ways to finger a chord are taught: Zotos, one finger for each note; Mystakidis, an index barre with two families of movable shapes. Options switches between them."
      ],
      targetId: "chordsNeck"
    },
    cycle: {
      purpose: "Hear where the chords are going",
      answer: "Learn to hear the next chord before it arrives.",
      result: "The Changes Gym repeats ii–V–I, then turns the old home chord into the ii chord of a new key.",
      steps: ["Press ▶ Play in the bottom bar and watch the Now chord.", "Say ii, V, or I aloud while the chord sounds; the card after it is the next chord.", "When I becomes the next ii, keep hearing the same root but notice its new minor job."],
      done: "You expect the next chord before its card turns orange.",
      why: "Live players do not wait for a chord name and then search. They hear the pull in advance and move the nearest important notes into the new chord.",
      terms: [["ii–V–I", "Chord jobs numbered from the key; these are not fret numbers."], ["Pivot", "One chord or root is reinterpreted as a different job in the next key."], ["Home / I", "The chord that sounds settled or finished."]],
      targetId: "btnPlay"
    },
    cycleComp: {
      purpose: "Turn the movement into playable chords",
      answer: "Choose the smallest practical shape that still makes each chord clear.",
      result: "This view compares full chords, triads, and compact four-note grips without losing the progression.",
      steps: ["Choose the dromos and progression before choosing a chord shape.", "Start with Triad 3; try Full 6 or Compact 4 only after the small move is comfortable.", "Play the route slowly and listen for a held note or a 3rd moving by one or two frets."],
      done: "You can change chords on time without lifting every finger or losing the 3rd.",
      why: "Close voice leading sounds connected and is easier to execute. More notes are useful only when they preserve the musical job and the rhythm.",
      terms: [["Triad", "The root, 3rd, and 5th: the three-note identity of a chord."], ["Voice leading", "How each note in one chord moves into a note of the next chord."], ["Grip", "One playable fingering for a chord."]],
      targetId: "cycleCompingControls"
    },
    prog: {
      purpose: "Understand a song's chord map",
      answer: "Choose a home and dromos, then learn one common progression as numbered chord jobs.",
      result: "The chord names change with the key, but the Roman-numeral map keeps the same musical meaning.",
      steps: ["Choose Scale / dromos, then choose Key.", "Choose one card under Common song maps and read its Roman numerals from left to right.", "Press ▶ Play, point to each chord, and say its number before its name."],
      done: "You can sing or say where the progression returns home without looking at the fretboard.",
      why: "Remembering a map by function lets you recognize and transpose the same movement in another song or key.",
      terms: [["Dromos", "The selected note collection and its characteristic melodic/harmonic behavior."], ["Roman numeral", "A chord's numbered job in the current key; uppercase usually means major and lowercase means minor."], ["Progression", "An ordered path of chords."]],
      targetId: "tonicSel"
    },
    chordmap: {
      purpose: "See every chord inside a scale",
      answer: "Use the Matrix as a reference: choose a key, then click one chord to learn how to play, enter, and leave it.",
      result: "Each row is one scale; each numbered column is the chord built on that scale degree.",
      steps: ["Choose Key and leave Triads selected for the clearest foundation.", "Read across one scale row, then click the chord you want to understand.", "Use Play it, Outline it, Enter it, and Leave it in order before opening a sister scale."],
      done: "You can name the selected chord's number, find a usable shape, and hear one likely next chord.",
      why: "The table separates chords that mathematically belong to the scale from chords that the verified Song Maps actually use often.",
      terms: [["Scale degree", "A note's numbered position in the selected scale."], ["Home", "The chord on degree 1, where the scale rests."], ["Returns home", "Returns directly to home: the next chord is the home chord in at least one of this dromos's Song Maps. It is not a claim about a formal cadence."], ["Primary", "Primary working chord: it appears in at least half of this dromos's Song Maps."], ["Working colour", "It appears in at least one of this dromos's Song Maps, but in fewer than half."], ["Derived only", "The chord belongs to the notes, but this curriculum does not claim it is a common working chord."], ["Sister scale", "A closely related scale reached through shared notes, one changed color, or a documented progression door."]],
      notes: ["Read across for the chords inside one scale. Read down to compare what changes between scales. The role word in each cell shows documented working use; it never turns a mathematical chord into a claim about an entire Greek style.", "Chord tones are derived from the displayed equal-tempered scale. Progression strips are the separate, verified working layer."],
      targetId: "chordMapCompare"
    },
    earColour: {
      purpose: "Recognize the sound of a scale family",
      answer: "Keep the home known, then identify whether the cadence sounds Major, minor, Harmonic minor, Ousak, or Hijaz.",
      result: "This trains relative hearing–the color and pull around a known home–not perfect pitch.",
      steps: ["Press ▶ Start question and listen to the cadence twice.", "Choose one color family; the choice stays editable, and one hint is available.", "Press Check + reveal; read the exact chords and replay the answer before starting another."],
      done: "You can explain which color note or chord quality separated your answer from the nearest alternative.",
      why: "Knowing the home removes a guessing variable. You can concentrate on the 2nd, 3rd, leading tone, and the way the cadence resolves.",
      terms: [["Cadence", "A short chord movement that creates arrival or resolution."], ["Relative hearing", "Hearing a note or chord by its relationship to a known home."], ["Color family", "The scale or dromos choice that gives the example its characteristic sound."], ["Training home", "The known key the example is built on; change or hear it inside Setup."]],
      targetId: "btnEarNew"
    },
    earMap: {
      purpose: "Recognize the home and complete progression",
      answer: "Hear a short chord map, then identify its home, scale family, and Roman-numeral change boxes.",
      result: "You are identifying three separate facts; the page does not score anything until you press Check + reveal map.",
      steps: ["Press ▶ Start map and listen for the chord that feels finished.", "Choose Home key, Harmonic / dromos family, and Change boxes.", "Press Check + reveal map; nothing is scored until you do."],
      done: "You can point to the home chord and describe at least one chord's pull toward it.",
      why: "Separating home, family, and progression prevents a partly correct label from hiding the exact thing your ear missed.",
      terms: [["Home key", "The note and chord that feel settled."], ["Change boxes", "The Roman-numeral order of the chords that played."], ["Blind", "The Setup choice that hides the home, so naming it becomes part of the question."]],
      targetId: "btnEarMapNew"
    },
    melody: {
      purpose: "Connect one melody note to harmony",
      answer: "Hear one note against a known home, name its scale-degree job, then compare the chords that can support it.",
      result: "One melody note can belong to several chords; this page explains the valid choices instead of pretending there is one automatic answer.",
      steps: ["Press ▶ Start next note: the known home sounds first, then the note twice. Home, scale, and harmony depth live in Setup.", "Choose the degree you heard, then press Check + build harmony map.", "Read the note's job and what can follow it, then open More for the chord colours, counter-lines, and sing-back."],
      done: "You can sing the note, name its number, and explain why two different chords give it different meanings.",
      why: "Melodic hearing becomes useful in a band when you can place the note inside the current chord and anticipate where its nearest voice may move next.",
      terms: [["Scale degree", "The note's number measured from the home note."], ["Chord tone", "A note that is part of the chord sounding underneath."], ["Counter-melody", "A small answering line that supports the main melody instead of covering it."]],
      boundary: "Chord membership is derived from the selected scale; “can follow” appears only where this trainer's documented progression bank contains that exact degree-to-degree move.",
      targetId: "btnMelodyNew"
    },
    triads: {
      purpose: "Accompany the song in time",
      answer: "Make the Greek pulse clear first, then place the closest triad on the chord beats.",
      result: "This teaches comping as rhythm plus voice leading–not as a list of disconnected chord diagrams.",
      steps: ["Clap or mute the Level 1 accents until the grouped pulse is easy to feel.", "Add only roots on bass slots and the highlighted triad on chord slots.", "Use Previous / next chord and keep the smallest movement that preserves the rhythm."],
      done: "A listener can identify the pulse and the chord changes even when you remove every fill.",
      why: "The dance feel carries the accompaniment. Extra chord tones and ornaments help only after the time and harmonic direction are stable.",
      terms: [["Comping", "Rhythmic chord accompaniment behind a singer or soloist."], ["Pulse", "The repeating beat grouping that makes the rhythm recognizable."], ["Close position", "Chord notes placed near one another so changes require less movement."]],
      boundary: "The pulse skeleton is a trainer, not a complete style arrangement.",
      notes: ["Bass and drums are optional timing aids in Settings → Practice ensemble."],
      targetId: "compSkeleton"
    },
    soloTargets: {
      purpose: "Make a solo follow the chord changes",
      answer: "Keep the full scale visible, but aim for the current chord's 3rd and prepare the next chord's 3rd before it arrives.",
      result: "The scale is your road; the solid triad is the current harmony; the thick Now ring and the dashed Next diamond are your landing targets.",
      steps: ["Choose home, dromos, and progression in the setup above the fretboard.", "Leave 3rds · start here selected and sing the Now note in the thick ring.", "Press ▶ Play and move to the dashed Next diamond only when the chord changes and it becomes Now."],
      done: "The chord change is audible from your landing note even without a fast phrase.",
      why: "Scale notes provide motion, but chord tones reveal the song. Pre-hearing the next 3rd turns a shape into a melodic destination.",
      terms: [["Landing target", "The note you intend to reach on a strong beat."], ["3rd", "The chord tone that most clearly tells major from minor."], ["Now / Next", "Now belongs to the sounding chord; Next previews the coming chord."]],
      targetId: "btnPlay"
    },
    soloRoad: {
      purpose: "Understand the complete dromos on the neck",
      answer: "See the lower tetrachord, upper tetrachord, and octave as one connected road.",
      result: "This page explains the note layout before asking you to improvise through chord changes.",
      steps: ["Choose home and dromos, then locate the two root notes that frame one octave.", "Say each interval number while following the lower and upper color groups.", "Play slowly up and down; pause on the characteristic color notes and return to the root."],
      done: "You can find the root and characteristic notes in more than one neck area without restarting the pattern.",
      why: "A road is easier to remember as two meaningful note groups than as one long diagram of unrelated dots.",
      terms: [["Tetrachord", "A four-note segment used to understand part of a scale or dromos."], ["Octave", "The next higher or lower version of the same note name."], ["Characteristic note", "A note whose distance from home strongly identifies the selected sound."]],
      targetId: "soloRoad"
    },
    soloPath: {
      purpose: "Turn the road into a playable picking path",
      answer: "Choose one compact fretboard layout and make its string changes clean before adding speed.",
      result: "Different layouts show the same notes with different physical routes; none is the one universal shape.",
      steps: ["Leave 3/str selected, choose a comfortable position, and use the displayed first stroke.", "Choose one Landing lens and one Melodic route so every note has a job.", "Press ▶ Play, copy the path slowly, and change the string break before raising the tempo."],
      done: "The rhythm stays even across every string change and the final target sounds intentional.",
      why: "Technical repetition becomes musical practice when the path ends on a chord-aware destination instead of merely reaching the top of a scale.",
      terms: [["3/str", "Three notes per string."], ["Position", "The neck area where the first finger is centered."], ["Melodic route", "A rule for choosing and grouping notes, not a fixed lick."]],
      targetId: "btnLabPlay"
    },
    soloPhrase: {
      purpose: "Create melodic phrases from note numbers",
      answer: "Say and sing one short number pattern, then place it on the instrument with one clear rhythm.",
      result: "The contour can move to another key or chord because you remember relationships, not only fret addresses.",
      steps: ["Choose one four-note pattern and say its numbers aloud.", "Sing the contour without the instrument and decide which final note is the landing point.", "Press ▶ Play, copy it, then keep the notes while changing only the rhythm."],
      done: "You can sing the pattern first and move it to another home without guessing each fret.",
      why: "A small reusable cell is easier to hear, vary, and place over harmony than a long memorized scale run.",
      terms: [["Contour", "The up-and-down shape of a melody."], ["Cell", "A short group of notes that can be repeated or varied."], ["Transpose", "Move the same musical relationship to a different home note."]],
      targetId: "btnLabPlay"
    },
    soloCell: {
      purpose: "Shape an unmetered taximi arc",
      answer: "Set the dromos over a drone: begin low, expand high, then return home.",
      result: "The three-stage arc gives a free introduction direction without turning it into a fixed copied solo.",
      steps: ["Press ▶ Drone on the tonic and listen until the home feels stable.", "Choose 1 Low, make one short phrase, and leave silence before choosing 2 High.", "Choose 3 Home, sing the hidden target, then press Reveal target to check it."],
      done: "Your final phrase makes the tonic feel settled and the rests sound intentional.",
      why: "A taximi establishes modal character through register, characteristic notes, tension, silence, and return–not through constant speed.",
      terms: [["Taximi", "An unmetered modal improvisation that can introduce the dromos and emotional space."], ["Drone", "A sustained home note used as a hearing reference."], ["Register", "The low, middle, or high area of the instrument's range."]],
      targetId: "btnTaximiDrone"
    },
    picking: {
      purpose: "Make the pick serve the music",
      answer: "Loop one exact movement until it is easy; then evolve only the position, key, or both while the attack and pulse stay unchanged.",
      result: "Two ways in: a guided plan of right-hand and neck drills in eleven categories, from stroke and pulse through scales, triads and playing the chord changes to speed and phrasing, or the Phrase workbench, which builds any cell in any direction anywhere on the neck and drives it with the picking pattern and rhythm you choose. Every loop fills whole bars with no dead air.",
      steps: ["Set Key, Dromos, and Rhythm in the chips at the top; then match every ↓ downstroke and ↑ upstroke at a tempo where the hand stays loose.", "Follow the guided plan in order, or tap Phrase workbench and build a phrase - cell, direction, where on the neck, picking pattern - then change one setting at a time.", "Tap Clean or Missed after each loop (C / X). Autopilot raises 4 BPM after three clean loops, fades the map as you learn it, and brings it back when you miss."],
      done: "The pulse and note destination remain clear through a course change, accent, tremolo burst, or ornament–and you can stop without tightening.",
      why: "Speed is useful only when attack, time, timbre, and harmonic destination survive. Small measurable drills reveal which part fails before it reaches a song.",
      terms: [["↓ / D", "Downstroke: the pick moves toward the floor."], ["↑ / U", "Upstroke: the pick returns toward you."], ["Glide", "One directed pick gesture continues through an adjacent course."], ["Clean pass", "One complete repetition with even time, relaxed motion, and the exercise's listening goal intact."]],
      targetId: "btnPickingClean"
    },
    stylesFoundation: {
      purpose: "Build transferable musical habits",
      answer: "Learn the general skills first; then place them inside a specific Greek pulse and dromos.",
      result: "This keeps universal soloing ideas separate from claims about one Greek style.",
      steps: ["Read the foundation cards from top to bottom and choose the first weak skill.", "Practise only its small instruction for five slow repetitions.", "Open Greek pulse and test the same skill inside one pulse family."],
      done: "You can explain the skill without naming a favorite lick or player.",
      why: "Targeting, motif development, space, voice leading, and rhythmic control transfer across instruments; style determines how they are voiced and timed.",
      terms: [["Foundation", "A general skill that supports many styles."], ["Motif", "A short recognizable musical idea that can be repeated or changed."], ["Style", "A shared language of rhythm, phrasing, articulation, and repertoire practice."]],
      targetId: "foundationGuide"
    },
    stylesGreek: {
      purpose: "Put the musical map inside a Greek pulse",
      answer: "Choose a rhythm family, feel its grouped beats, then return to Song Map for the actual harmony and dromos.",
      result: "Rhythm and dromos work together, but one does not automatically determine the other.",
      steps: ["Choose one style card and clap the displayed beat groups.", "Read Comp first and Phrase job; try each without adding extra notes.", "Press Use this pulse, then Open Song Map to choose the tune's harmony."],
      done: "The pulse remains recognizable when you play only muted accents or one repeated note.",
      why: "Separating time from pitch lets you diagnose whether a phrase feels wrong because of its rhythm, harmony, or melodic language.",
      terms: [["Meter", "How beats are counted in a repeating bar."], ["Grouped beats", "The smaller accent groups you feel inside the meter."], ["Phrase job", "What the melody should do rhythmically, such as lean, answer, or leave space."]],
      targetId: "styleExplorer"
    },
    video: {
      purpose: "Turn a video into one usable lesson",
      answer: "Loop only a few seconds, slow them down, and identify one physical or musical event.",
      result: "The goal is not to watch more video; it is to observe one move and reproduce it from memory.",
      steps: ["Choose one public lesson and move the playhead to the beginning of the useful moment.", "Press Set A, move to the end, press Set B, and choose a slower Speed.", "Play the loop three times, stop the video, then name and reproduce the idea yourself."],
      done: "You can perform and explain the small event without replaying the video.",
      why: "Short deliberate loops keep attention on timing, fingering, articulation, or harmonic destination instead of passive watching.",
      terms: [["A–B loop", "A selected start point A and end point B that repeat."], ["Playhead", "The current time position in the video."], ["Articulation", "How a note begins, connects, bends, slides, or ends."]],
      targetId: "videoStudy"
    },
    examples: {
      purpose: "Turn a named idea into something playable",
      answer: "Choose a source-backed concept, then practise the exact notes, timing, listening goal, and pass test shown for your current key and dromos.",
      result: "Every entry separates what the research actually supports from the new Dromos exercise built from it.",
      steps: ["Pick an example from the list below it; Setup holds the key and dromos.", "Play the numbered steps on your instrument–Hear the note path previews the pitches only.", "Meet the Pass when test, then open the example in Solo or Picking Path; the source and its evidence boundary are one fold away."],
      done: "You can demonstrate the idea on your instrument and explain both its musical purpose and its evidence boundary.",
      why: "A famous name is not an instruction. Concrete notes, timing, listening criteria, and honest attribution turn inspiration into repeatable practice without inventing a player's lick.",
      terms: [["Tactical example", "A playable sequence of actions with specific notes or functions and a success test."], ["Source-bounded", "The app states exactly what the source supports and labels the generated drill as an adaptation, not a transcription."], ["Note path", "A pitch-only preview; articulation and groove still come from your hands and the selected exercise."]],
      targetId: "tacticalExamples"
    },
    analyze: {
      purpose: "Explain music you are studying",
      answer: "Enter a chord map or MusicXML score you own, then turn the analysis into one specific practice decision.",
      result: "The analyzer explains written harmony and notes; it does not claim to transcribe recordings or judge every outside note as wrong.",
      steps: ["Type chord symbols such as Dm Gm A7 Dm, tap a try: starter, or import MusicXML with chord symbols.", "Press Analyze chord map; open Setup to change Key or dromos, or to add a chord-aligned line.", "Read the strong targets and take one recommendation to Triads or Solo."],
      done: "You can state the home, each chord's function, and one strong target note for the next practice pass.",
      why: "Analysis is useful when it reduces a real passage to an audible question you can test, not when it produces labels without practice.",
      terms: [["MusicXML", "A notation-file format exported by many score-writing apps; it is not a PDF or audio file."], ["Chord symbol", "A short name such as Dm or A7."], ["Outside note", "A note outside the selected scale or chord; it may still work as intentional tension or approach."]],
      targetId: "analysisChords"
    },
    songs: {
      purpose: "Play from the band's own chart",
      answer: "Read the chart section by section, exactly as it was written for the band.",
      result: "The app keeps the author's spelling and adds two moves paper cannot: send these chords to the analyzer, or open the Solo map in the chart's home and leading dromos.",
      steps: ["Read the Chart tab one section at a time; each bar shows its chord and four beat slashes.", "Open the Lyrics tab to see which word each chord lands on.", "Press Analyze these changes for the evidence, or the Solo button to take the chart's home to the neck."],
      done: "You can play through a section without stopping to work out where the next chord starts.",
      why: "A working chart is a rehearsal document, not an analysis. Reading it in sections and bars is how the music is actually passed between players; naming the dromos is a second question, asked after the chart is legible.",
      terms: [["Bar", "One measure of time; the four slashes stand for its beats."], ["Stab", "A short accented hit, written in the chart with an exclamation mark."], ["Held bar", "A % bar: keep the previous chord sounding for one more bar."]],
      targetId: "songChart"
    },
    concepts: {
      purpose: "Diagnose the real musical problem",
      answer: "Decide whether the weak layer is time, harmony, fretboard route, hearing, or touch–then practise only that layer.",
      result: "The concept pyramid prevents every problem from becoming another scale exercise.",
      steps: ["Read the top answer of each concept card before opening its detail.", "Choose the one layer that most clearly breaks in your playing.", "Do its smallest drill, then return to the original phrase and listen for one improvement."],
      done: "You can name the cause of the problem and test it with a smaller exercise.",
      why: "Separating causes makes practice faster: timing is not repaired by more note choices, and unclear harmony is not repaired by playing faster.",
      terms: [["Pyramid", "The main answer comes first; supporting reasons and details follow underneath."], ["Layer", "One part of playing, such as time, harmony, route, or articulation."], ["Smallest drill", "The least complicated version that still tests the problem."],
        ["What the teachers say", "What named laouto teachers say, each line with its source and page: their words in summary, not the app's advice. Choose a topic or search with two letters or more; a link such as Nikriz on the neck opens that scale on the Fretboard page in your key."],
        ["My notes", "The switch at the top of What the teachers say shows your own notes instead, grouped by scale, pinned first. Add a general note here, with a topic if you like. Notes stay on this device, kept for each player; nothing is sent. Export my notes saves them as a text file; Import notes adds the notes from such a file that are not here yet."],
        ["Research", "Research, under one of your notes, asks an AI service to look for sources on it. It shows only when that service is set up. Before anything is sent you see exactly what goes: the note, the scale name and your instrument, and none of your other notes. The answer is an AI draft, not checked: each finding carries its sources, and it stays with that note on this device until you remove it."]],
      targetId: "conceptPyramid"
    },
    coach: {
      purpose: "Get one precise next exercise",
      answer: "Ask the coach one concrete question about the music you selected, then open only the recommended drill that matches your ear.",
      result: "The coach can use your current map and practice history, but it is advice–not the source of truth for a score or recording.",
      steps: ["Choose a suggested question or type one problem in the Ask the coach box.", "Read the privacy choice, then press Ask coach.", "Read the answer first; open its exercise only if the explanation matches what you hear."],
      done: "You leave with one exercise, one reason for it, and one condition for stopping.",
      why: "Specific questions produce useful coaching. Your ear, the written score, and documented musical evidence remain the final check.",
      terms: [["Practice context", "Your selected key, dromos, progression, instrument, and recent local results."], ["Recommendation", "A suggested next action, not an automatic musical fact."], ["Local history", "Practice information stored separately for this player in this browser."]],
      targetId: "coachQuestion"
    },
    progress: {
      purpose: "Use results to choose the next difficulty",
      answer: "Look for reliable understanding, not just a streak: compare correct answers with total attempts for each player.",
      result: "These profiles and scores are stored on this device and are not password-protected online accounts.",
      steps: ["Find the active player's Colour, Map, and Sing-back totals.", "Choose the lowest reliable area for the next short practice block.", "If accuracy falls, slow down or return to a known home before adding more theory."],
      done: "Your next exercise is based on a specific weak result rather than habit or guesswork.",
      why: "A streak can be motivating, but correct / attempts reveals whether the skill is becoming dependable across multiple questions.",
      terms: [["Profile", "A local player name with separate settings and scores on this browser."], ["Accuracy", "Correct answers divided by total checked attempts."], ["Streak", "Correct answers in a row; it does not replace the accuracy total."]],
      targetId: "progressApp"
    }
  };

  const SOLO_KEYS = { targets: "soloTargets", road: "soloRoad", path: "soloPath", phrase: "soloPhrase", cell: "soloCell" };

  function guideKey(context) {
    const current = context || {};
    if (current.view === "cycle" && current.cycleFocus === "chords") return "cycleComp";
    if (current.view === "ear") return current.earDrill === "map" ? "earMap" : "earColour";
    if (current.view === "solo") return SOLO_KEYS[current.soloSection] || "soloTargets";
    if (current.view === "styles") return current.styleSection === "greek" ? "stylesGreek" : "stylesFoundation";
    return GUIDES[current.view] ? current.view : "cycle";
  }

  // The Chords page's "About this page" notes come from js/chord-practice.js
  // (where teachers agree and disagree) when it has any; otherwise the
  // hand-written notes above stand.
  function practiceNotes() {
    const practice = typeof window !== "undefined" ? window.ChordPractice : null;
    const views = practice && Array.isArray(practice.VIEWS) ? practice.VIEWS : [];
    const teachers = (practice && practice.TEACHERS) || {};
    const out = [];
    views.forEach((view) => {
      if (!view || !Array.isArray(view.points) || !view.points.length) return;
      const said = view.points.filter((p) => p && p.says).map((p) => {
        const who = Object.prototype.hasOwnProperty.call(teachers, p.who) ? teachers[p.who] : String(p.who || "");
        return (who ? who + ": " : "") + String(p.says);
      });
      if (said.length) out.push((view.title ? String(view.title) + ". " : "") + said.join(" "));
    });
    return out;
  }

  // Research shows in a guide only when the service is set up on this device, or the
  // player already keeps an AI draft on one of their notes.
  function researchShown() {
    const nr = window.NoteResearch;
    if (nr && typeof nr.ready === "function" && nr.ready()) return true;
    const mn = window.MyNotes;
    try {
      const store = mn && typeof mn.current === "function" ? mn.current() : null;
      return !!(store && Array.from(store.list()).some((n) => n && n.research));
    } catch (error) { return false; }
  }
  const STAY = "and they stay on this device.";
  function resolve(context) {
    const key = guideKey(context);
    const guide = Object.assign({ key }, GUIDES[key]);
    // Off: the v124 words exactly. On: the Research entry, and no "nothing is sent".
    if (guide.terms && !researchShown()) guide.terms = guide.terms.filter(([term]) => term !== "Research");
    else if (guide.terms) guide.terms = guide.terms.map(([term, text]) => [term,
      term === "About the scale" && text.endsWith(STAY) ? text.slice(0, -STAY.length) + "and they stay on this device unless you send one for Research."
        : term === "My notes" ? text.replace("kept for each player; nothing is sent.", "kept for each player.") : text]);
    if (key === "chords") {
      const notes = practiceNotes();
      if (notes.length) guide.notes = notes;
    }
    return guide;
  }

  function selfTest() {
    const results = [];
    const requiredViews = ["today", "explore", "chords", "cycle", "prog", "chordmap", "ear", "melody", "triads", "solo", "styles", "video", "examples", "songs", "analyze", "concepts", "coach", "progress"];
    // A view with no entry of its own silently inherits the Cycle guide, so a
    // page can ship teaching copy about a different page. That is the failure
    // this checks for — not merely that resolve() returned an object.
    const missingViews = requiredViews.filter((view) => view !== "cycle" && resolve({ view }).key === "cycle");
    results.push({ name: "every workspace resolves to its own guide", pass: missingViews.length === 0, got: missingViews.join(", "), want: "" });
    const incomplete = Object.entries(GUIDES).filter(([, guide]) => !guide.answer || !guide.result || guide.steps.length !== 3 || !guide.done || !guide.why || !guide.targetId || guide.terms.length < 2).map(([key]) => key);
    results.push({ name: "every guide has the full answer-first pyramid", pass: incomplete.length === 0, got: incomplete.join(", "), want: "" });
    const subviews = ["targets", "road", "path", "phrase", "cell"].map((soloSection) => resolve({ view: "solo", soloSection }).key);
    results.push({ name: "every Solo activity has its own guide", pass: new Set(subviews).size === 5, got: subviews.join(", "), want: "five distinct guides" });
    return { ok: results.every((result) => result.pass), results };
  }

  window.PageGuides = { GUIDES, guideKey, resolve, selfTest, researchShown };
})();
