/* app.js — views, wiring, animation, playback sync, shortcuts.
 * Implements FR-04..07, FR-11, FR-12, FR-15, FR-57, FR-65..68 / MI-27, MI-34..37. See docs/REQUIREMENTS.md.
 */
(function () {
  "use strict";
  const T = window.Theory, FB = window.Fretboard, AU = window.AudioEngine, M = window.Modes, S = window.StyleLibrary, A = window.AnalysisEngine,
    U = window.StudyLibrary, Q = window.MusicXmlImport, R = window.ResourceLibrary, V = window.VideoStudy, C = window.PracticeCoach, GV = window.GuitarVoicings, E = window.EarDrills,
    PP = window.PlayerProfiles, HJ = window.HarmonyJourney, SL = window.SongLibrary, CM = window.ChordMap, CP = window.ChordPath, MH = window.MelodyHarmony, PL = window.PitchLab, TK = window.SoloToolkit,
    PG = window.PageGuides, TE = window.TacticalExamples, BK = window.BouzoukiKnowledge, PK = window.PickingLab, PV = window.PickingView, PE = window.PracticeEngine, OL = window.OnsetListener, TAKES = window.TakeRecorder,
    EX = window.Explorer, CX = window.ChordsPage, SH = window.ScaleSheet;
  // The Concepts page's "From the laouto teachers" (js/scale-sheet.js), and a
  // topic a link asked for (#concepts?topic=chords), shown once the page is drawn.
  let teachersUi = null;
  let teachersTopic = null;
  let teachersMine = false;
  // After a control that switches pages: the first of these ids on screen takes focus.
  let focusAfterView = null;

  const cycle = T.buildCycle();
  const N = cycle.length;

  const state = {
    view: "cycle",             // cycle | prog | ear | melody | triads | solo | picking | styles | video | analyze | concepts | coach
    // --- cycle view ---
    index: 0,
    cycleMode: "pivot",        // the Changes Gym; "full"/"iiVI" survive only as legacy preference values
    // Changes Gym settings: how many keys the wheel chains, the whole-note
    // skeleton drill, and the unmetered taximi bridge between keys.
    gym: { keys: 6, anchor: 0, skeleton: false, bridging: false, bridgeTimer: null },
    cycleComping: { focus: "hear", step: 0, kind: "full", voicingIndex: 0, stringSet: null, zone: "mid" },
    // --- progression view ---
    tonic: "D",
    modeId: "major",
    progId: "ii-V-I",
    progStep: 0,
    scaleOverlay: false,
    chordMap: { depth: "triad", degree: 0, targetIndex: 1, shapeIndex: 0, pathLens: "play" },
    // --- ear trainer ---
    ear: {
      drill: "colour", tonic: "D", answer: null, guess: null, hintLevel: 0, score: 0, total: 0, streak: 0, best: 0, locked: false,
      map: { answer: null, homePreset: "D", keyOptions: [], keyGuess: null, familyGuess: null, progressionGuess: null, hintLevel: 0, locked: false, score: 0, total: 0, streak: 0, best: 0 }
    },
    // --- melody note -> harmonic choices ---
    melody: {
      prompt: null, guess: null, revealed: false, hintLevel: 0, depth: "triad", selectedDegree: null, selectedSuccessor: 0,
      score: 0, total: 0, message: "The home stays known so the question trains relative hearing, not perfect pitch.",
      sing: { listening: false, requesting: false, deviceId: "", inputLabel: "Default system input", inputDevices: [], history: [], stableSince: 0, holdMs: 0, success: false, recorded: false, voicedFrames: 0 }
    },
    // --- triads ---
    triads: { step: 0, stringSet: null, zone: "mid", showAll: true, rhythmLevel: 1 },
    // --- solo lab ---
    solo: { section: "targets", focus: "third", lens: "full", oneCourse: false, phraseId: "ladder", routeId: "nearest-link", matrixBeat: 0, matrixPlan: [], neckZone: "both", allTargets: true,
      // Soloist Toolkit (FR-58): active pillar/tool and the phrase-arc phase.
      toolkit: { pillar: "land", toolId: "arrivals", phase: 0, formulaDeck: [0, 1, 2, 3] },
      // visual layers on the Changes map: the scale road and the targets are
      // meant to be seen TOGETHER, so both default on.
      layers: { scale: true, pentatonic: false, triads: false, next: true, shapes: true, flavour: false }, neckMode: "auto", layersOpen: false },
    // --- foundation and Greek styles ---
    styles: { section: "greek", styleId: "zeibekiko" },
    // --- source-bounded tactical example index ---
    examples: { selectedId: "chiotis-mimisis" },
    // --- repertoire songs ---
    songs: { openId: "ta-mavra-matia-sou", tab: "chart" },
    // --- transparent analysis ---
    analysis: { tonic: "D", modeId: "minor", selected: 0, studyId: null, importStatus: "" },
    // --- scale lab ---
    lab: {
      drill: "path",           // path | phrase | cell
      layout: "3nps", position: 5, startDegree: 1, startString: 0,
      firstStroke: "down", updown: true, pathIndex: null,
      cellIdx: 0, audiate: true, revealed: false
    },
    // --- dedicated plectrum curriculum ---
    picking: {
      exerciseId: "scale-roads", route: "tiered", lastPlanExerciseId: "scale-roads", userSubdivision: 2, seam: null, markedIndex: null, travel: true, fadePasses: 0, reveal: false, ladder: null, skipCountIn: false,
      autopilot: loadAutopilot(),
      variant: "alternate",
      subdivision: 2, firstStroke: "down", pathIndex: null, cleanPasses: 0, rungHistory: [], ceilingBpm: null, playing: false,
      runMode: "loop", repeats: 4, movement: "position", metronome: true, countIn: true,
      runIndex: null, activeSegment: null, voice: "bouzouki",
      takeOn: false, takeMix: null, takeRun: null,
      workbench: { cell: "fours", direction: "upback", route: "position", pattern: "alternate", startDegree: 0 },
      comp: { patternId: null, voicing: "auto" },
      chordPick: { patternId: "house", voicing: "written" }
    },
    // --- shared ---
    labelMode: "interval",
    ghosts: false,
    lefty: false,
    pedal: (() => { try { return localStorage.getItem("dromos-pedal") === "1"; } catch (error) { return false; } })(),
    position: null,
    bpm: 84,
    metronome: false,
    holdI: true,
    loop: true,
    strumStyle: "strum",
    // chord reference voice: sampled studio piano is the pitch-stable default.
    chordVoice: "studio",
    // optional "five of two": a dominant pickup on beat 3 of the phrase's
    // last bar that pulls the ear back to the ii chord (A7 -> Dm7 in C).
    pickupV2: false,
    // The pulse is deliberately a practice ensemble: grouped timing and
    // functional roots, not a substitute for a real rhythm section or a
    // claim that one generic pattern represents a whole Greek style.
    groove: { styleId: "hasapiko", bass: false, drums: false }
  };

  const $ = (id) => document.getElementById(id);
  const svg = () => $("fretboard");

  // UI-only preferences (voice, pickup) live outside the validated player
  // profile document so the profile schema and its tests stay untouched.
  const UI_PREFS_KEY = "dromos-ui-v14";
  function loadUiPreferences() {
    try {
      const raw = JSON.parse(localStorage.getItem(UI_PREFS_KEY) || "{}");
      // Old modeled clean/match voices migrate to the reliable piano. Picking
      // has its own short paired-course voice and no longer changes harmony.
      if (["studio", "piano"].includes(raw.chordVoice)) state.chordVoice = raw.chordVoice;
      if (["bouzouki", "studio", "piano"].includes(raw.pickingVoice)) state.picking.voice = raw.pickingVoice;
      if (typeof raw.pickupV2 === "boolean") state.pickupV2 = raw.pickupV2;
      if ([1, 3, 6].includes(raw.gymKeys)) state.gym.keys = raw.gymKeys;
      if (typeof raw.gymSkeleton === "boolean") state.gym.skeleton = raw.gymSkeleton;
    } catch { /* first run or blocked storage */ }
  }
  function saveUiPreferences() {
    try { localStorage.setItem(UI_PREFS_KEY, JSON.stringify({ chordVoice: state.chordVoice, pickingVoice: state.picking.voice, pickupV2: state.pickupV2, gymKeys: state.gym.keys, gymSkeleton: state.gym.skeleton })); } catch { /* private mode */ }
  }
  // Harmony keeps a pitch-stable piano. Technique defaults to a short paired-
  // course pluck so attack timing is audible without changing ear-test timbre.
  function chordReferenceVoice() {
    return state.chordVoice === "piano" ? "piano" : "studio";
  }
  function pickingReferenceVoice() {
    return ["studio", "piano"].includes(state.picking.voice) ? state.picking.voice : "bouzouki";
  }

  // The audio line stays empty while sound works. It speaks only after a
  // start was blocked, or when running audio was suspended or interrupted.
  let audioStartBlocked = false;
  let audioWasRunning = false;
  function updateAudioReadyStatus(status, message) {
    const snapshot = status || AU.audioStatus();
    if (snapshot.ready) { audioStartBlocked = false; audioWasRunning = true; }
    const dropped = !snapshot.ready && audioWasRunning && (snapshot.state === "suspended" || snapshot.state === "interrupted");
    const copy = audioStartBlocked ? (message || "Audio is blocked · tap Test sound again")
      : dropped ? "Sound stopped · tap Test sound to restore it" : "";
    [$("audioReadyStatus"), $("pickingAudioReadyStatus")].filter(Boolean).forEach((target) => {
      target.dataset.state = snapshot.ready ? "ready" : snapshot.state;
      target.textContent = copy;
    });
  }

  async function readyPracticeAudio(referenceVoice) {
    updateAudioReadyStatus({ state: "starting", ready: false, studio: AU.studioStatus() }, "Starting audio…");
    const running = await AU.ensureRunning();
    if (!running) {
      audioStartBlocked = true;
      updateAudioReadyStatus(AU.audioStatus(), "Audio is blocked · tap Test sound again");
      return false;
    }
    if (referenceVoice === "studio") {
      updateAudioReadyStatus({ state: "running", ready: true, studio: "loading" });
      await AU.prepareStudioPiano();
    }
    updateAudioReadyStatus(AU.audioStatus());
    return true;
  }

  async function playSoundCheck() {
    stopPlay();
    const voice = chordReferenceVoice();
    if (!await readyPracticeAudio(voice)) return;
    AU.playSequence([60, 64, 67, 72].map((midi) => ({ freq: T.midiToFreq(midi) })), 0.22, undefined, voice);
    updateAudioReadyStatus(AU.audioStatus(), `${voice === "studio" ? "Sampled piano" : "Warm keys"} playing`);
  }

  async function playPickingSoundCheck() {
    stopPlay();
    const voice = pickingReferenceVoice();
    if (!await readyPracticeAudio(voice)) return;
    AU.playSequence([62, 64, 65, 67, 69, 70, 72, 74].map((midi) => ({ freq: T.midiToFreq(midi) })), 0.18, undefined, voice);
    updateAudioReadyStatus(AU.audioStatus(), `${voice === "bouzouki" ? "Bouzouki pick" : voice === "studio" ? "Sampled piano" : "Warm keys"} playing · separate attacks`);
  }
  const escapeHtml = (value) => String(value == null ? "" : value).replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
  }[character]));


  function stablePreferences() {
    return {
      tuningId: window.Tuning.currentId(), view: PP && PP.VIEWS && PP.VIEWS.includes(state.view) ? state.view : "today", tonic: state.tonic,
      modeId: state.modeId, progressionId: state.progId, bpm: state.bpm,
      cycleMode: state.cycleMode, cycleZone: state.cycleComping.zone,
      triadZone: state.triads.zone, labelMode: state.labelMode,
      lefty: state.lefty, loop: state.loop,
      ghosts: state.ghosts, scaleOverlay: state.scaleOverlay,
      metronome: state.metronome, holdI: state.holdI
    };
  }

  function persistPreferences(patch) {
    if (PP) PP.updatePreferences(Object.assign(stablePreferences(), patch || {}));
    // Every setting change passes through here: keep the context bar honest.
    if (typeof renderContextBar === "function" && state.view) renderContextBar();
  }

  function applyPlayerProfile(profile) {
    if (!profile) return;
    // The player's own notes (js/my-notes.js): their store, on this device only.
    if (window.MyNotes) window.MyNotes.use(profile.id);
    const preferences = profile.preferences;
    window.Tuning.set(preferences.tuningId);
    state.tonic = preferences.tonic;
    state.modeId = preferences.modeId;
    state.progId = (M.PROGRESSIONS[state.modeId] || []).some((item) => item.id === preferences.progressionId)
      ? preferences.progressionId : M.PROGRESSIONS[state.modeId][0].id;
    state.bpm = preferences.bpm;
    // Legacy modes fold into the gym: "full" was the 6-key wheel, "iiVI" the
    // single-key on-ramp. Both are now key-count settings of one exercise.
    state.cycleMode = "pivot";
    if (preferences.cycleMode === "iiVI") state.gym.keys = 1;
    state.index = 0;
    state.gym.anchor = 0;
    state.cycleComping.zone = preferences.cycleZone;
    state.triads.zone = preferences.triadZone;
    state.labelMode = preferences.labelMode;
    state.lefty = preferences.lefty;
    state.loop = preferences.loop;
    if (typeof preferences.ghosts === "boolean") state.ghosts = preferences.ghosts;
    if (typeof preferences.scaleOverlay === "boolean") state.scaleOverlay = preferences.scaleOverlay;
    if (typeof preferences.metronome === "boolean") state.metronome = preferences.metronome;
    if (typeof preferences.holdI === "boolean") state.holdI = preferences.holdI;
    if (AU && AU.setMetronome) AU.setMetronome(state.metronome);
    state.ear.tonic = preferences.tonic;
    state.ear.score = profile.progress.earColour.correct;
    state.ear.total = profile.progress.earColour.attempts;
    state.ear.streak = profile.progress.earColour.streak;
    state.ear.best = profile.progress.earColour.best;
    state.ear.map.score = profile.progress.earMap.correct;
    state.ear.map.total = profile.progress.earMap.attempts;
    state.ear.map.streak = profile.progress.earMap.streak;
    state.ear.map.best = profile.progress.earMap.best;
    state.melody.sing.listening = false; state.melody.sing.requesting = false; state.melody.sing.history = []; state.melody.sing.stableSince = 0;
    state.melody.sing.holdMs = 0; state.melody.sing.success = false; state.melody.sing.recorded = false; state.melody.sing.voicedFrames = 0;
    state.ear.answer = null; state.ear.guess = null; state.ear.locked = false;
    state.ear.map.answer = null; state.ear.map.keyGuess = null; state.ear.map.familyGuess = null; state.ear.map.progressionGuess = null; state.ear.map.locked = false;
  }

  function instrumentShortName(tuningId) {
    return ({ guitar: "Guitar", guitarDropD: "Guitar drop D", bouzouki4: "Bouzouki 4", bouzouki3: "Bouzouki 3", laouto4: "Laouto 4" })[tuningId] || "Instrument";
  }

  function renderPlayerProfiles(keepOpen) {
    const root = $("profileApp");
    if (!root || !PP) return;
    const profiles = PP.list();
    const active = PP.active();
    root.innerHTML = `<details class="player-menu"${keepOpen ? " open" : ""}><summary aria-label="Player profile ${escapeHtml(active.displayName)}">
      <span class="player-avatar">${escapeHtml(active.displayName.slice(0, 1).toUpperCase())}</span><span class="player-summary"><b>${escapeHtml(active.displayName)}</b><span>${escapeHtml(instrumentShortName(active.preferences.tuningId))} · this device</span></span><span class="player-chevron">▾</span></summary>
      <div class="player-panel"><div class="player-panel-head"><b>Player profiles · this device</b><span>Separate instrument settings, ear scores, sing-back locks, and coach history. These are local profiles, not password-protected accounts.</span></div>
      <div class="player-list">${profiles.map((profile) => `<button class="player-choice${profile.id === active.id ? " active" : ""}" data-player-id="${profile.id}"><b>${escapeHtml(profile.displayName)}</b><span>${escapeHtml(instrumentShortName(profile.preferences.tuningId))} · ${profile.progress.earColour.correct + profile.progress.earMap.correct}/${profile.progress.earColour.attempts + profile.progress.earMap.attempts} ear checks · ${profile.progress.singPitch.correct} pitch locks</span><i>${profile.id === active.id ? "Active" : "Switch"}</i></button>`).join("")}</div>
      <form id="renamePlayerForm" class="player-form"><input id="renamePlayerName" maxlength="32" value="${escapeHtml(active.displayName)}" aria-label="Rename active player" /><button>Rename</button></form>
      <form id="addPlayerForm" class="player-form"><input id="newPlayerName" maxlength="32" placeholder="New player name" aria-label="New player name" /><button>Add player</button></form>
      <div class="player-manage"><span class="player-privacy">Stored only in this browser.</span>${profiles.length > 1 ? '<button id="removePlayer" type="button">Remove active</button>' : ""}</div></div></details>`;
    root.querySelectorAll("[data-player-id]").forEach((button) => {
      button.onclick = () => switchPlayer(button.getAttribute("data-player-id"));
    });
    root.querySelector("#renamePlayerForm").onsubmit = (event) => {
      event.preventDefault(); PP.rename(active.id, root.querySelector("#renamePlayerName").value); renderPlayerProfiles(true);
    };
    root.querySelector("#addPlayerForm").onsubmit = (event) => {
      event.preventDefault();
      const created = PP.create(root.querySelector("#newPlayerName").value);
      if (created) switchPlayer(created.id);
    };
    const remove = root.querySelector("#removePlayer");
    if (remove) remove.onclick = () => {
      if (window.confirm(`Remove ${active.displayName}'s local practice profile, scores and notes from this browser?`)) {
        const gone = active.id;
        const next = PP.remove(gone);
        // Their own notes go with the profile.
        if (window.MyNotes) window.MyNotes.removeAll(gone);
        switchPlayer(next.id);
      }
    };
  }

  function syncPersistentControls() {
    const tuning = $("tuningSel");
    if (tuning) tuning.value = window.Tuning.currentId();
    if ($("tuningSub")) $("tuningSub").textContent = window.Tuning.current().sub;
    if ($("bpm")) { $("bpm").value = state.bpm; $("bpmVal").textContent = state.bpm; }
    if ($("tonicSel")) $("tonicSel").value = state.tonic;
    if ($("tglLabel")) $("tglLabel").checked = state.labelMode === "note";
    if ($("tglLefty")) $("tglLefty").checked = state.lefty;
    if ($("tglPedal")) $("tglPedal").checked = state.pedal;
    if ($("tglLoop")) $("tglLoop").checked = state.loop;
    if ($("tglHoldI")) $("tglHoldI").checked = state.holdI;
    if ($("tglGhost")) $("tglGhost").checked = state.ghosts;
    if ($("tglScale")) $("tglScale").checked = state.scaleOverlay;
    if ($("tglMetro")) $("tglMetro").checked = state.metronome;
    if ($("voiceSel")) $("voiceSel").value = state.chordVoice;
    if ($("tglPickup")) $("tglPickup").checked = state.pickupV2;
    syncHarmonyTabs();
  }

  function switchPlayer(profileId) {
    stopPitchListening({ record: false, quiet: true }); stopPlay();
    // The Fretboard page saves to the outgoing player before the switch.
    if (EX) EX.hide();
    if (CX) CX.hide();
    const profile = PP.switchTo(profileId);
    if (!profile) return;
    applyPlayerProfile(profile);
    state.position = null; state.progStep = 0; state.cycleComping.step = 0;
    syncPersistentControls(); renderPlayerProfiles(false);
    if (C && C.switchProfile) C.switchProfile(profile.id);
    setView(profile.preferences.view);
  }

  // ====================== primary navigation model ======================
  // Primary destinations follow the player's journey: orient, hear, connect
  // melody to harmony, map/comp, then solo. Reference tools follow beneath.
  const NAV_DEFAULT_VIEW = { today: "today", explore: "explore", chords: "chords", hear: "ear", melody: "melody", harmony: "cycle", matrix: "chordmap", solo: "solo", picking: "picking", repertoire: "songs", learn: "styles", coach: "coach", progress: "progress" };
  const VIEW_NAV = { today: "today", explore: "explore", chords: "chords", ear: "hear", melody: "melody", cycle: "harmony", prog: "harmony", chordmap: "matrix", triads: "harmony", solo: "solo", picking: "picking", songs: "repertoire", analyze: "repertoire", styles: "learn", video: "learn", examples: "learn", concepts: "learn", coach: "coach", progress: "progress" };

  // One sentence per workspace answering "what is this FOR" — the purposes the
  // pedagogy research settled on, in the player's language.
  function syncHarmonyTabs() {
    document.querySelectorAll("[data-harmony-mode]").forEach((button) =>
      button.classList.toggle("active", state.view === "cycle" && button.getAttribute("data-harmony-mode") === state.cycleMode));
  }

  const PRACTICE_STEPS = [
    { view: "cycle", label: "1 · Changes", detail: "Follow the ii–V–I pivot until the next key feels inevitable." },
    { view: "ear", label: "2 · Recall", detail: "Hear a colour or cadence, then name its home and change boxes." },
    { view: "melody", label: "3 · Melody", detail: "Name one melody note's scale job, compare its chords, and anticipate the next move." },
    { view: "prog", label: "4 · Map", detail: "Name the dromos, progression, and chord function before you play." },
    { view: "chordmap", label: "Matrix · Reference", detail: "Compare the five verified roads by number, then open a working progression or a justified sister scale." },
    { view: "triads", label: "5 · Comp", detail: "Clap the grouped pulse, add its bass/chord skeleton, then keep the changes close with practical triads." },
    { view: "solo", label: "6 · Solo", detail: "Use a pentatonic frame, then land on chord tones at each change." },
    { view: "picking", label: "7 · Picking", detail: "Make the attack, course changes, and accents survive inside the phrase." },
    { view: "styles", label: "8 · Pulse", detail: "Fit the phrase to a real Greek pulse without confusing rhythm and dromos." },
    { view: "video", label: "9 · Study", detail: "Watch one legal public lesson in a short A–B loop, then explain its map." }
  ];


  function pageGuideContext() {
    const instrument = window.Tuning.current().name;
    if (state.view === "cycle") return `${instrument} · ${state.gym.keys} key${state.gym.keys === 1 ? "" : "s"} · ${state.bpm} BPM`;
    if (state.view === "ear") {
      // "random" is the blind-training value the home select actually writes;
      // testing for "blind" here always fell through to the known-home copy.
      const home = state.ear.drill === "map" ? state.ear.map.homePreset : state.ear.tonic;
      return `${home === "random" ? "Home hidden · training blind" : `Known home ${home}`} · sampled studio piano`;
    }
    if (state.view === "analyze") return `${instrument} · ${state.analysis.tonic} ${M.MODES[state.analysis.modeId].name}`;
    if (state.view === "songs") {
      const song = SL ? (SL.byId(state.songs.openId) || SL.SONGS[0]) : null;
      return song ? `${instrument} · ${song.title} · home ${song.home} · ${song.meter}` : instrument;
    }
    if (state.view === "picking") return `${instrument} · ${state.tonic} ${M.MODES[state.modeId].name} · ${S.byId(state.groove.styleId).title} · ${state.bpm} BPM`;
    if (state.view === "styles") return state.styles.section === "greek" ? `Greek pulse · ${S.byId(state.styles.styleId).title}` : "Foundation · general musical skills";
    if (["video", "concepts", "progress", "today"].includes(state.view)) return instrument;
    if (state.view === "explore") return `${instrument} · ${state.tonic}`;
    if (state.view === "chords") return instrument;
    const mode = M.MODES[state.modeId];
    return `${instrument} · ${state.tonic} ${mode ? mode.name : ""}`;
  }


  // ---- Shell v2 (FR-84): context bar, Coach drawer, Focus mode ----------
  const VIEW_TITLE = {
    today: "Today", explore: "Fretboard", chords: "Chords", ear: "Ear", melody: "Melody", cycle: "Changes Gym", prog: "Song Map", triads: "Comp",
    chordmap: "Matrix", solo: "Solo", picking: "Picking", songs: "Songs", analyze: "Analyze", styles: "Greek Pulse",
    video: "Video Study", examples: "Tactical Examples", concepts: "Concepts", coach: "Practice Coach", progress: "Progress"
  };
  // Pages whose music follows the global key and dromos, and the ones that
  // play in a rhythm. Everything else hides those chips.
  const CTX_KEY_VIEWS = new Set(["cycle", "prog", "triads", "chordmap", "solo", "picking", "melody"]);
  const CTX_RHYTHM_VIEWS = new Set(["cycle", "prog", "triads", "picking"]);

  // Drawn icons (FR-88): a leading or trailing glyph in a control's label
  // (play, stop, back, forward, replay, sound, check, cross) becomes an SVG
  // from the same stroke set as the bottom bar. The pick-stroke arrows stay:
  // they are notation, not icons.
  const ICON_PATHS = {
    "▶": ['<path d="M8 5.5v13l10.5-6.5z"/>', true], "■": ['<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/>', true],
    "◀": ['<path d="M15 5l-7 7 7 7"/>', false], "↻": ['<path d="M19 12a7 7 0 1 1-2.05-4.95"/><path d="M19 4.5V8h-3.5"/>', false],
    "♪": ['<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>', false],
    "✓": ['<path d="M5 12.5l4.5 4.5L19 7"/>', false], "✗": ['<path d="M6 6l12 12M18 6L6 18"/>', false]
  };
  const ICON_RE = /^([▶■◀↻♪✓✗])\s?/;
  const TRAIL_RE = /\s([▶◀])$/;
  const iconSvg = (glyph, after) => {
    const [path, fill] = ICON_PATHS[glyph];
    const svgEl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svgEl.setAttribute("viewBox", "0 0 24 24"); svgEl.setAttribute("aria-hidden", "true");
    svgEl.setAttribute("class", "ico" + (fill ? " ico-fill" : "") + (after ? " ico-after" : ""));
    svgEl.innerHTML = glyph === "▶" && after ? '<path d="M9 5l7 7-7 7"/>' : path;
    if (glyph === "▶" && after) svgEl.setAttribute("class", "ico ico-after");
    return svgEl;
  };
  function iconize(root) {
    const walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT);
    const hits = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.data;
      if (!text || !/[▶■◀↻♪✓✗]/.test(text)) continue;
      const parent = node.parentElement;
      if (!parent || parent.closest("svg, script, style, textarea, option, .pt-stroke")) continue;
      if (ICON_RE.test(text.trimStart()) || TRAIL_RE.test(text.trimEnd())) hits.push(node);
    }
    hits.forEach((node) => {
      const lead = node.data.trimStart().match(ICON_RE);
      if (lead) {
        node.data = node.data.trimStart().replace(ICON_RE, "");
        node.parentNode.insertBefore(iconSvg(lead[1], false), node);
        return;
      }
      const trail = node.data.trimEnd().match(TRAIL_RE);
      if (trail) {
        node.data = node.data.trimEnd().replace(TRAIL_RE, "");
        node.parentNode.insertBefore(iconSvg(trail[1], true), node.nextSibling);
      }
    });
  }
  let iconQueued = false;
  if (typeof MutationObserver !== "undefined" && typeof document !== "undefined") {
    new MutationObserver(() => {
      if (iconQueued) return;
      iconQueued = true;
      queueMicrotask(() => { iconQueued = false; iconize(document.body); });
    }).observe(document.documentElement, { subtree: true, childList: true, characterData: true });
  }

  // The martyria (FR-88): as a chant book states the echos in red before a
  // line, every neck is headed by the dromos and its tonic, in Greek first.
  const DROMOS_GREEK = { major: "Ματζόρε", minor: "Μινόρε", harmonicMinor: "Αρμονικό μινόρε", ousak: "Ουσάκ", hijaz: "Χιτζάζ" };
  const NOTE_GREEK = { C: "Ντο", D: "Ρε", E: "Μι", F: "Φα", G: "Σολ", A: "Λα", B: "Σι" };
  const greekNote = (name) => (NOTE_GREEK[String(name).charAt(0)] || name) + String(name).slice(1);
  function renderMartyria() {
    const sign = $("martyria");
    if (!sign) return;
    const mode = M.MODES[state.modeId] || M.MODES.major;
    const greek = DROMOS_GREEK[state.modeId] || mode.name;
    const signature = `${state.modeId}|${state.tonic}`;
    sign.querySelector(".m-name").textContent = greek;
    sign.querySelector(".m-tonic").textContent = `σε ${greekNote(state.tonic)}`;
    sign.setAttribute("aria-label", `Dromos: ${mode.name} on ${state.tonic}`);
    if (sign.dataset.signature && sign.dataset.signature !== signature && motionOK()) {
      sign.classList.remove("ink-settle"); void sign.offsetWidth; sign.classList.add("ink-settle");
    }
    sign.dataset.signature = signature;
  }

  function renderContextBar() {
    if (!$("ctxPage")) return;
    renderMartyria();
    const view = state.view || "today";
    const keyed = CTX_KEY_VIEWS.has(view);
    const mode = M.MODES[state.modeId] || M.MODES.major;
    const style = S.byId(state.groove.styleId);
    $("ctxPage").textContent = VIEW_TITLE[view] || "Dromos";
    $("ctxKey").textContent = keyed ? `${state.tonic} ${mode.name}` : "";
    $("chipKeyVal").textContent = state.tonic;
    $("chipModeVal").textContent = mode.name;
    $("chipRhythmVal").textContent = style ? style.title : "";
    $("chipKey").classList.toggle("hidden", !keyed);
    $("chipMode").classList.toggle("hidden", !keyed);
    $("chipRhythm").classList.toggle("hidden", !CTX_RHYTHM_VIEWS.has(view));
    const seen = guidesSeen();
    const key = $("pageGuide").querySelector("[data-guide-key]");
    $("coachDot").classList.toggle("hidden", !key || seen.has(key.getAttribute("data-guide-key")));
  }

  function guidesSeen() {
    try { return new Set(JSON.parse(localStorage.getItem("dromos-guides-seen") || "[]")); } catch (error) { return new Set(); }
  }

  function markGuideSeen() {
    const key = $("pageGuide").querySelector("[data-guide-key]");
    if (!key) return;
    const seen = guidesSeen();
    seen.add(key.getAttribute("data-guide-key"));
    try { localStorage.setItem("dromos-guides-seen", JSON.stringify([...seen])); } catch (error) { /* storage unavailable */ }
    $("coachDot").classList.add("hidden");
  }

  function setCoachDrawer(open) {
    const drawer = $("coachDrawer");
    if (!drawer) return;
    drawer.hidden = !open;
    $("btnCoachDrawer").setAttribute("aria-expanded", String(open));
    $("btnCoachDrawer").classList.toggle("active", open);
    if (open) { markGuideSeen(); $("coachDrawerClose").focus(); }
  }

  function setFocusMode(on) {
    document.body.classList.toggle("focus-mode", on);
    $("btnFocus").setAttribute("aria-pressed", String(on));
    $("btnFocus").classList.toggle("active", on);
    try { sessionStorage.setItem("dromos-focus", on ? "1" : "0"); } catch (error) { /* storage unavailable */ }
  }

  // One choice per chip: a key, a dromos, or a rhythm. The page re-renders
  // from the shared state, so every practice area follows the same home.
  function openContextChoice(kind, anchor) {
    const pop = $("ctxPop");
    let html = "";
    if (kind === "key") {
      html = `<h4>Key · the note that feels like home</h4><div class="ctx-keys">${M.TONICS.map((name) =>
        `<button type="button" data-ctx-value="${escapeHtml(name)}" class="${name === state.tonic ? "active" : ""}">${escapeHtml(name)}</button>`).join("")}</div>`;
    } else if (kind === "mode") {
      html = `<h4>Dromos</h4><div class="ctx-opts">${M.MODE_ORDER.map((id) => {
        const mode = M.MODES[id];
        const degrees = mode.scale.map((offset) => M.DEGREE_LABEL[offset]).join("  ");
        return `<button type="button" data-ctx-value="${id}" class="${id === state.modeId ? "active" : ""}"><b>${escapeHtml(mode.name)}</b><small>${escapeHtml(degrees)}</small></button>`;
      }).join("")}</div>`;
    } else {
      html = `<h4>Rhythm</h4><div class="ctx-opts">${S.STYLES.map((style) =>
        `<button type="button" data-ctx-value="${style.id}" class="${style.id === state.groove.styleId ? "active" : ""}"><b>${escapeHtml(style.title)}</b><small>${escapeHtml(style.meter)} · ${escapeHtml(style.pulse)}</small></button>`).join("")}</div>`;
    }
    pop.innerHTML = html;
    pop.hidden = false;
    const box = anchor.getBoundingClientRect();
    pop.style.left = `${Math.max(12, Math.min(window.innerWidth - pop.offsetWidth - 12, box.left))}px`;
    pop.style.top = `${box.bottom + 8}px`;
    pop.querySelectorAll("[data-ctx-value]").forEach((button) => button.onclick = () => {
      const value = button.getAttribute("data-ctx-value");
      pop.hidden = true;
      stopPlay();
      if (kind === "key") { state.tonic = value; state.progStep = 0; }
      else if (kind === "mode") { state.modeId = value; state.progId = M.PROGRESSIONS[value][0].id; state.progStep = 0; }
      else selectGrooveStyle(value);
      if (state.picking) state.picking.cleanPasses = 0;
      persistPreferences();
      applyView(state.view);
    });
    const first = pop.querySelector(".active") || pop.querySelector("button");
    if (first) first.focus();
  }

  function renderPageGuide() {
    const guide = PG.resolve({
      view: state.view,
      cycleFocus: state.cycleComping.focus,
      earDrill: state.ear.drill,
      soloSection: state.solo.section,
      styleSection: state.styles.section
    });
    $("pageGuide").innerHTML = `<article class="learning-pyramid" data-guide-key="${escapeHtml(guide.key)}">
      <header class="guide-answer"><span>Answer first · ${escapeHtml(guide.purpose)}</span><h1>${escapeHtml(guide.answer)}</h1><p>${escapeHtml(guide.result)}</p><small>Current setup · ${escapeHtml(pageGuideContext())}</small></header>
      <div class="guide-first"><i>1</i><div><span>Start here</span><b>${escapeHtml(guide.steps[0])}</b></div></div>
      <details class="guide-workflow"><summary><span>Open the complete practice guide</span><b>3 steps · listening goal · success test</b></summary><div class="guide-workflow-body">
        <ol class="guide-steps" aria-label="How to use this page">${guide.steps.map((step, index) => `<li class="${index === 0 ? "is-first" : ""}"><i>${index + 1}</i><div><span>${index === 0 ? "Start here" : index === 1 ? "Then" : "Finish"}</span><b>${escapeHtml(step)}</b></div></li>`).join("")}</ol>
        <div class="guide-reason"><div><span>What to listen or look for</span><p>${escapeHtml(guide.why)}</p></div><div class="guide-success"><span>You are ready to move on when…</span><b>${escapeHtml(guide.done)}</b></div></div>
        ${guide.boundary ? `<p class="guide-boundary"><b>What this page does not claim:</b> ${escapeHtml(guide.boundary)}</p>` : ""}
        ${guide.notes && guide.notes.length ? `<div class="guide-notes"><span>About this page</span>${guide.notes.map((note) => `<p>${escapeHtml(note)}</p>`).join("")}</div>` : ""}
        <details class="guide-explain"><summary>New here? Explain the words and screen controls</summary><div><dl>${guide.terms.map(([term, meaning]) => `<div><dt>${escapeHtml(term)}</dt><dd>${escapeHtml(meaning)}</dd></div>`).join("")}</dl><p><b>Using the screen:</b> Tap a button once. The selected choice is highlighted. You may change choices until an exercise says <i>Check</i>. Use <i>Stop</i> whenever you need silence; changing pages also stops the sound.</p></div></details>
      </div></details>
    </article>`;
  }


  function currentPulse() {
    const style = S.byId(state.groove.styleId);
    return { style, beats: S.beatMap(style) };
  }

  function renderGrooveControls() {
    const select = $("grooveStyle");
    if (!select) return;
    select.innerHTML = S.STYLES.map((style) =>
      `<option value="${style.id}"${style.id === state.groove.styleId ? " selected" : ""}>${style.title} · ${style.meter} · ${style.pulse}</option>`
    ).join("");
    $("tglBass").checked = state.groove.bass;
    $("tglDrums").checked = state.groove.drums;
    const pulse = currentPulse();
    $("grooveHint").textContent = `${pulse.style.title}: ${pulse.style.pulse}. Root-and-fifth bass plus grouped percussion make the destination audible; this is a timing aid, not a full traditional arrangement.`;
  }

  function selectGrooveStyle(id) {
    stopPlay();
    state.groove.styleId = S.byId(id).id;
    state.styles.styleId = state.groove.styleId;
    state.solo.matrixBeat = 0;
    renderGrooveControls();
    if (state.view === "solo") renderSoloSection();
    if (state.view === "triads") renderTriads();
    if (state.view === "styles") renderStyles();
    // The picking panel shows the active pulse and its documented tempo band.
    if (state.view === "picking") renderPickingLab();
  }

  function rootPcOf(chord) {
    if (chord.rootPc != null) return chord.rootPc;
    const root = chord.notes && chord.notes.find((note) => note.role === "R");
    return root ? root.pc : null;
  }

  // ======================= shared fretboard draw =========================
  // A folded 24-fret neck draws frets 13 to 24 as a second row. On Comp, Song
  // map and Changes gym that row is often empty; when nothing is marked above
  // fret 12, show the first row only. It comes back as soon as a mark needs it.
  const CROP_UPPER_VIEWS = new Set(["cycle", "prog", "triads"]);
  function cropEmptyUpperRow() {
    const node = svg();
    if (!node || node.getAttribute("data-neck-layout") !== "folded") return;
    if (!CROP_UPPER_VIEWS.has(state.view)) return;
    const used = [...node.querySelectorAll(".fb-dot[data-fret]")].some((dot) => Number(dot.getAttribute("data-fret")) > 12);
    if (used) return;
    const box = (node.getAttribute("viewBox") || "").split(/\s+/).map(Number);
    if (box.length !== 4 || !box[3]) return;
    const rows = Math.ceil(FB.N_FRETS / 12);
    if (rows < 2) return;
    // The folded height is rows * rowHeight - 18 (see fretboard.js).
    const rowHeight = (box[3] + 18) / rows;
    node.setAttribute("viewBox", `${box[0]} ${box[1]} ${box[2]} ${Math.round(rowHeight)}`);
    node.setAttribute("data-neck-cropped", "first-row");
  }

  function drawChord(chordNotes, moveClass, extra) {
    const grip = FB.findGrip(chordNotes, state.position);
    FB.render(svg(), Object.assign({
      grip,
      ghosts: state.ghosts,
      allPositions: state.ghosts ? FB.allTonePositions(chordNotes) : null,
      labelMode: state.labelMode,
      lefty: state.lefty,
      moveClass: moveClass
    }, extra || {}));
    if (!grip) console.warn("no playable grip found", chordNotes);
    svg().setAttribute("aria-label", window.Tuning.current().name + " fretboard");
    cropEmptyUpperRow();
    return grip;
  }

  function pulseMoved() {
    requestAnimationFrame(() => {
      svg().querySelectorAll(".fb-dot.moved").forEach((n) => {
        n.classList.remove("flash"); void n.getBBox(); n.classList.add("flash");
      });
    });
  }

  function animateChangeGuide() {
    const guide = $("changeGuide");
    if (!guide || guide.classList.contains("hidden")) return;
    guide.classList.remove("is-cued");
    void guide.offsetWidth;
    guide.style.setProperty("--bar-ms", `${Math.round((60 / state.bpm) * currentPulse().beats.length * 1000)}ms`);
    guide.classList.add("is-cued");
  }

  function renderChangeGuide(journey, currentShape, nextShape) {
    const guide = $("changeGuide");
    if (!guide || !journey || !journey.now) return;
    const now = journey.now;
    const next = journey.next;
    const span = (shape) => shape && shape.placements && shape.placements.length
      ? `frets ${Math.min(...shape.placements.map((placement) => placement.fret))}–${Math.max(...shape.placements.map((placement) => placement.fret))}` : "hear the chord";
    const nowDetail = currentShape && (currentShape.inversionName || currentShape.label) || span(currentShape);
    const nextDetail = nextShape && (nextShape.inversionName || nextShape.label) || span(nextShape);
    const transition = journey.transition;
    const movement = !transition ? "End" : transition.kind === "pivot" ? "role pivot" : transition.kind === "resolution" ? "resolve" : transition.kind === "loop" ? "loop home" : "voice lead";
    const held = transition ? `${transition.heldPcs.length} tone${transition.heldPcs.length === 1 ? "" : "s"} stay` : "stop and recall";
    guide.innerHTML = `<article class="change-card now"><span>Now · ${escapeHtml(journey.label)} · ${journey.cursor + 1}/${journey.items.length}</span><strong>${escapeHtml(now.functionLabel)}</strong><b>${escapeHtml(now.symbol)}${now.keyLabel ? ` · ${escapeHtml(now.keyLabel)}` : ""}</b><small>${escapeHtml(nowDetail)}</small></article>
      <div class="change-motion"><b>${escapeHtml(movement)}</b><span>→</span><small>${escapeHtml(held)}</small></div>
      <article class="change-card next"><span>Next${next && journey.transition && journey.transition.kind === "pivot" ? " · new role" : ""}</span><strong>${next ? escapeHtml(next.functionLabel) : "End"}</strong><b>${next ? `${escapeHtml(next.symbol)}${next.keyLabel ? ` · ${escapeHtml(next.keyLabel)}` : ""}` : "Loop is off"}</b><small>${next ? escapeHtml(nextDetail) : "Let the home settle"}</small></article>
`;
    // The listening cue sits under the neck as one quiet line, where the eyes
    // already are; Song Map's strip carries now and next on its own.
    const cue = $("neckCue");
    if (cue) cue.innerHTML = `<span>Hear / think</span> ${escapeHtml(transition ? transition.cue : `Let ${now.symbol} finish before you move.`)}${state.pickupV2 && next && isTowardIi(next.chord) ? ` <span class="change-pickup">Pickup: <b>${escapeHtml(T.spell((rootPcOf(next.chord) + 7) % 12, next.chord.keyAcc || "flat"))}7</b> on beat 3 of the last bar → ${escapeHtml(next.symbol)} · the “five of two”</span>` : ""}`;
    $("journeyAnnouncement").textContent = next
      ? `Now ${now.functionLabel}, ${now.symbol}${now.keyLabel ? ` in ${now.keyLabel}` : ""}. Next ${next.functionLabel}, ${next.symbol}${next.keyLabel ? ` in ${next.keyLabel}` : ""}.`
      : `Now ${now.functionLabel}, ${now.symbol}. Next, end.`;
    animateChangeGuide();
  }

  function cycleJourney() {
    // The Changes Gym plays ii-V-I-(I) and then the old I is reinterpreted as
    // the new ii a whole step down. Keys=1 stays inside one group (the
    // on-ramp); keys=3/6 chain groups. The shared journey model owns the key
    // count so the visible look-ahead wraps on the same chord as the audio.
    const journey = HJ.buildJourney({ kind: "cycle", cycle, mode: state.gym.keys === 1 ? "iiVI" : "full", keyCount: state.gym.keys, startIndex: state.gym.anchor, index: state.index, loop: state.loop, holdI: state.holdI });
    journey.label = "Changes Gym";
    return journey;
  }

  // Six-chord look-ahead: enough context to read a complete ii–V–I and the
  // beginning of the next key without shrinking the whole 18-chord wheel into
  // illegible chips. The same journey object also drives playback.
  function renderCycleRoadmap(journey) {
    const root = $("cycleRoadmap");
    if (!root || !journey || !journey.items.length || state.cycleComping.focus !== "hear") {
      if (root) root.classList.add("hidden");
      return;
    }
    const count = Math.min(6, journey.items.length);
    const visible = Array.from({ length: count }, (_, offset) =>
      journey.items[(journey.cursor + offset) % journey.items.length]);
    root.classList.remove("hidden");
    const pair = sequenceFor("pivot", state.index);
    const oldI = cycle[pair[0]], newIi = cycle[pair[1]];
    root.innerHTML = `<header><div><span>Chord roadmap · now + next ${count - 1}</span><b>Read ahead while your hands stay on the current shape</b></div><div class="roadmap-keys"><button data-roadmap-key="-1" class="mini" aria-label="Previous key in the pivot wheel">◀</button><span><b>${escapeHtml(oldI.symbol)}</b> I of ${escapeHtml(oldI.key)} → <b>${escapeHtml(newIi.symbol)}</b> ii of ${escapeHtml(newIi.key)}</span><button data-roadmap-key="1" class="mini" aria-label="Next key in the pivot wheel">▶</button></div></header>
      <div class="cycle-roadmap-grid">${visible.map((entry, offset) => {
        const previous = offset ? visible[offset - 1] : null;
        const pivot = previous && /^i$/i.test(previous.chord.fn || "") && /^ii/i.test(entry.chord.fn || "") && previous.keyLabel !== entry.keyLabel;
        const timing = offset === 0 ? "Now" : offset === 1 ? "Next" : `+${offset}`;
        return `<button data-cycle-roadmap="${entry.sourceIndex}" class="roadmap-chord${offset === 0 ? " now" : ""}${offset === 1 ? " next" : ""}">
          <span>${timing}${pivot ? " · pivot" : ""}</span><strong>${escapeHtml(entry.functionLabel)}</strong><b>${escapeHtml(entry.symbol)}</b><small>${escapeHtml(entry.keyLabel)}${entry.durationBars > 1 ? " · 2 bars" : " · 1 bar"}</small></button>`;
      }).join("")}</div>`;
    root.querySelectorAll("[data-roadmap-key]").forEach((button) => button.onclick = () => {
      stopPlay(); cancelTaximiBridge(); stepPivotPair(+button.getAttribute("data-roadmap-key"));
    });
    root.querySelectorAll("[data-cycle-roadmap]").forEach((button) => {
      button.onclick = () => { stopPlay(); setCycleIndex(+button.getAttribute("data-cycle-roadmap")); auditionCurrent("block"); };
    });
  }

  function renderProgressionWorkoutRoadmap(entries, cursor) {
    const root = $("cycleRoadmap");
    if (!root || !entries.length) return;
    const count = Math.min(6, entries.length);
    const visible = Array.from({ length: count }, (_, offset) => entries[(cursor + offset) % entries.length]);
    root.classList.remove("hidden");
    root.innerHTML = `<header><div><span>Progression roadmap · next ${count}</span><b>Same Greek/modal route, transposed by fourths</b></div><p>The key label changes only at a complete progression boundary.</p></header>
      <div class="cycle-roadmap-grid">${visible.map((entry, offset) => `<button data-cycle-workout-step="${entries.indexOf(entry)}" class="roadmap-chord${offset === 0 ? " now" : ""}${offset === 1 ? " next" : ""}">
        <span>${offset === 0 ? "Now" : offset === 1 ? "Next" : `+${offset}`} · key ${escapeHtml(entry.tonic)}</span><strong>${escapeHtml(entry.chord.degreeLabel)}</strong><b>${escapeHtml(entry.chord.symbol)}</b><small>${escapeHtml(entry.chord.phraseRole)} · ${entry.chord.durationBars} bar${entry.chord.durationBars === 1 ? "" : "s"} · ${escapeHtml(M.MODES[state.modeId].name)}</small></button>`).join("")}</div>`;
    root.querySelectorAll("[data-cycle-workout-step]").forEach((button) => button.onclick = () => {
      stopPlay(); state.cycleComping.step = +button.getAttribute("data-cycle-workout-step"); state.cycleComping.voicingIndex = 0; renderCycle(); auditionCurrent("block");
    });
  }

  // The gym's playable sequence: keys*3 chords starting at the current key
  // group, wrapping around the six-key wheel.
  function gymSequence(idx) {
    return HJ.sequenceForKeyCount(state.gym.anchor == null ? idx : state.gym.anchor, cycle, state.gym.keys);
  }

  // Progression workouts move by fourths: a standard transposition route that
  // keeps the selected Greek/modal progression intact instead of pretending
  // every map has the major ii-V-I pivot's special whole-step modulation.
  const PRACTICE_KEY_OFFSETS = [0, 5, 10, 3, 8, 1];
  function practiceTonicAt(startTonic, offset) {
    const pc = (M.parseName(startTonic).pc + offset + 12) % 12;
    return M.TONICS.find((name) => M.parseName(name).pc === pc) || startTonic;
  }
  function cycleCompingEntries() {
    const count = Math.max(1, Math.min(state.gym.keys, PRACTICE_KEY_OFFSETS.length));
    const entries = [];
    PRACTICE_KEY_OFFSETS.slice(0, count).forEach((offset, keyIndex) => {
      const tonic = practiceTonicAt(state.tonic, offset);
      const built = M.buildProgression(tonic, state.modeId, state.progId);
      built.chords.forEach((chord, chordIndex) => entries.push({
        keyIndex, chordIndex, tonic,
        chord: Object.assign({}, chord, { key: tonic })
      }));
    });
    return entries;
  }

  function songJourney(chords, step) {
    return HJ.buildJourney({ kind: "song", chords, step, loop: state.loop, holdI: state.holdI });
  }

  // ============================ CYCLE VIEW ===============================
  function sequenceFor(mode, idx) {
    return HJ.sequenceForCycle(mode, idx, cycle);
  }
  const prevIndex = (i) => (i - 1 + N) % N;

  function fourNoteCompVoicing(chord) {
    if (chord.notes.length >= 4) return chord.notes.slice(0, 4);
    const root = chordTone(chord, "R");
    const third = chordTone(chord, "3") || chordTone(chord, "b3");
    const fifth = chordTone(chord, "5") || chordTone(chord, "b5") || chordTone(chord, "#5");
    return [root, fifth, Object.assign({}, root), third].filter(Boolean);
  }

  function compactFourVoicings(chord) {
    const seen = new Set();
    return [0, 2, 3, 5, 7, 9, 12, 15].map((position) => {
      const grip = FB.findGrip(fourNoteCompVoicing(chord), position);
      if (!grip || grip.placements.some((placement) => placement.fret > 15)) return null;
      const key = grip.placements.map((placement) => `${placement.stringIndex}:${placement.fret}`).join(",");
      if (seen.has(key)) return null;
      seen.add(key);
      return Object.assign({ label: `Compact 4 · fret ${grip.lowFret}`, family: "compact four" }, grip);
    }).filter(Boolean);
  }

  // Whole-chord grips for the course instruments (bouzouki, laouto) from the
  // chord-shape engine: the full strum a player would hold, one per bass note
  // per part of the neck, with the true lowest note named. Placements run
  // from the lowest sounding note up, as FB.findGrip returns them.
  const ENGINE_TYPE = { maj: "maj", min: "min", dim: "dim", aug: "aug", maj7: "maj7", dom7: "dom7", m7: "min7", m7b5: "m7b5", dim7: "dim7" };
  function engineChordVoicings(chord) {
    const CS = window.ChordShapes;
    const typeId = ENGINE_TYPE[chord.quality];
    if (!CS || !typeId) return [];
    const bassWord = { R: "Root", 3: "3rd", b3: "3rd", 5: "5th", b5: "5th", "#5": "5th", b7: "7th", 7: "7th", bb7: "7th" };
    const tuning = window.Tuning.current();
    const all = CS.shapes(tuning, chord.rootPc, typeId);
    const CP = window.ChordPractice;
    // Grips a published chart prints come first, then the engine's shortlist.
    const printed = CP ? all.filter((shape) => CP.printed(tuning.id, chord.rootPc, typeId, shape.id)) : [];
    const rest = CS.core(all).filter((shape) => !printed.some((p) => p.id === shape.id));
    return printed.concat(rest).map((shape) => {
      const placements = shape.notes.slice().sort((a, b) => a.midi - b.midi).map((n) => {
        const own = chordTone(chord, n.role);
        return {
          stringIndex: n.course, fret: n.fret, midi: n.midi,
          note: Object.assign({}, own || {}, {
            pc: n.pc, role: n.role, roleLabel: n.roleLabel, colorGroup: n.group === "other" ? "root" : n.group,
            name: own && own.name ? own.name : spellPc(n.pc)
          })
        };
      });
      const bass = `${bassWord[shape.bass.role] || "Root"} in the bass`;
      const tags = [bass];
      if (printed.includes(shape)) tags.push("In print");
      if (shape.effort === "stretch") tags.push("Stretch");
      return {
        // The grip as a player writes it, lowest course to highest; x is a course left out.
        label: shape.frets.map((f) => (f == null ? "x" : String(f))).join(" "),
        detail: tags.join(" · "), family: bass, placements, span: shape.fretSpan, lowFret: shape.lowFret, highFret: shape.highFret, gripId: shape.id
      };
    });
  }

  function cycleChordVoicings(chord) {
    const kind = state.cycleComping.kind;
    // Six-string CAGED/barre forms are useful on guitar, but they are not a
    // valid visual answer for a three- or four-course instrument. Bouzouki and
    // laouto use a course-safe four-note search instead of silently drawing a
    // guitar grip with impossible string indexes.
    if (kind === "full") {
      const isGuitar = /^guitar/.test(window.Tuning.currentId());
      if (isGuitar && GV) return GV.fullVoicings(chord);
      const engine = engineChordVoicings(chord);
      return engine.length ? engine : compactFourVoicings(chord);
    }
    if (kind === "triad") {
      const triadId = TR.TRIAD_OF[chord.quality] || "maj";
      return TR.allShapes(chord.rootPc, triadId, spellPc)
        .filter((shape) => shape.placements.every((placement) => placement.fret <= 15))
        .map((shape) => Object.assign({}, shape, { label: `${shape.inversionShort} triad · fret ${shape.lowFret}`, family: "triad" }));
    }
    return compactFourVoicings(chord);
  }

  function renderCycleCompingControls() {
    const root = $("cycleCompingControls");
    const c = state.cycleComping;
    root.classList.toggle("hidden", c.focus !== "chords");
    if (c.focus !== "chords") { root.innerHTML = ""; return; }
    const mode = M.MODES[state.modeId];
    const progressions = M.PROGRESSIONS[state.modeId];
    const { prog } = currentProgression();
    const entries = cycleCompingEntries();
    const chords = entries.map((entry) => entry.chord);
    c.step = Math.min(c.step, chords.length - 1);
    const entry = entries[c.step];
    const chord = entry.chord;
    const voicings = cycleChordVoicings(chord);
    c.voicingIndex = Math.min(c.voicingIndex, Math.max(0, voicings.length - 1));
    const isGuitar = /^guitar/.test(window.Tuning.currentId());
    const kindCopy = {
      full: isGuitar ? ["Full 6", "open + E/A-family"] : ["Full chord", "every course you strum"],
      triad: ["Triad 3", "nearest 3-string forms"],
      four: ["Compact 4", "root + colour + guide"]
    };
    root.innerHTML = `
      <p class="cycle-voicing-help"><b>Progression workout:</b> choose a key, dromos, and common route. One key learns the sound; three or six transpose the same route by fourths. The original ii–V–I wheel remains in Voice-led triad route.</p>
      <div class="cycle-workout-key"><label for="cycleWorkoutTonic">Starting key<select id="cycleWorkoutTonic">${M.TONICS.map((tonic) => `<option value="${tonic}"${tonic === state.tonic ? " selected" : ""}>${tonic}</option>`).join("")}</select></label><span>${state.gym.keys} key${state.gym.keys === 1 ? "" : "s"} · same progression</span></div>
      <span class="panel-label">Dromos · ${mode.name} ${mode.greek}</span>
      <div class="cycle-mode-grid">${M.MODE_ORDER.map((modeId) => `<button data-cycle-chord-mode="${modeId}" class="${modeId === state.modeId ? "active" : ""}">${M.MODES[modeId].name}</button>`).join("")}</div>
      <div class="cycle-progression-list">${progressions.map((item) => `<button data-cycle-prog="${item.id}" class="${item.id === prog.id ? "active" : ""}"><b>${item.label}</b><span>${item.tag}</span></button>`).join("")}</div>
      <p class="cycle-voicing-help"><b>Why this route:</b> ${escapeHtml(prog.why)}</p>
      <div class="cycle-key-route" aria-label="Progression transposition route">${Array.from(new Set(entries.map((item) => item.tonic))).map((tonic, keyIndex) => `<button data-cycle-workout-key="${keyIndex}" class="${keyIndex === entry.keyIndex ? "active" : ""}"><i>${keyIndex + 1}</i><b>${tonic}</b><span>${escapeHtml(prog.label)}</span></button>`).join("")}</div>
      <span class="panel-label">Voicing weight</span>
      <div class="cycle-voice-kinds">${Object.entries(kindCopy).map(([id, [label, detail]]) => `<button data-cycle-voice-kind="${id}" class="${id === c.kind ? "active" : ""}"><b>${label}</b><span>${detail}</span></button>`).join("")}</div>
      <div class="cycle-chord-steps">${entries.map((item, index) => `<button data-cycle-chord-step="${index}" class="${index === c.step ? "active" : ""}"><i>${item.chord.degreeLabel}</i><b>${item.chord.symbol}</b><span>${item.tonic}</span></button>`).join("<span class=\"pchip-arrow\">→</span>")}</div>
      ${voicings.length ? `<div class="cycle-voicing-options">${voicings.map((item, index) => `<button data-cycle-voicing="${index}" class="${index === c.voicingIndex ? "active" : ""}"><b>${item.label}</b><span>${item.detail || `${item.family} · frets ${item.lowFret}–${item.highFret || Math.max(...item.placements.map((placement) => placement.fret))}`}</span></button>`).join("")}</div>` : `<p class="cycle-voicing-help"><b>No six-string full form is defined for ${chord.symbol}.</b> Use Compact 4: it keeps the chord's defining tones without inventing an awkward barre.</p>`}
      <p class="cycle-voicing-help">Hear/think: roots locate the chord, 3rds name major or minor colour, and 7ths carry dominant pull. Prefer the smallest useful move; a full shape is an option, not a requirement.</p>`;
    $("cycleWorkoutTonic").onchange = (event) => {
      stopPlay(); state.tonic = event.target.value; c.step = 0; c.voicingIndex = 0; persistPreferences(); renderCycle();
    };
    root.querySelectorAll("[data-cycle-chord-mode]").forEach((button) => button.onclick = () => {
      stopPlay(); state.modeId = button.getAttribute("data-cycle-chord-mode"); state.progId = M.PROGRESSIONS[state.modeId][0].id;
      state.progStep = 0; c.step = 0; c.voicingIndex = 0; renderCycle();
    });
    root.querySelectorAll("[data-cycle-prog]").forEach((button) => button.onclick = () => {
      stopPlay(); state.progId = button.getAttribute("data-cycle-prog"); state.progStep = 0; c.step = 0; c.voicingIndex = 0; renderCycle();
    });
    root.querySelectorAll("[data-cycle-workout-key]").forEach((button) => button.onclick = () => {
      stopPlay();
      const keyIndex = +button.getAttribute("data-cycle-workout-key");
      const target = entries.findIndex((item) => item.keyIndex === keyIndex);
      c.step = Math.max(0, target); c.voicingIndex = 0; renderCycle(); auditionCurrent("block");
    });
    root.querySelectorAll("[data-cycle-voice-kind]").forEach((button) => button.onclick = () => {
      stopPlay(); c.kind = button.getAttribute("data-cycle-voice-kind"); c.voicingIndex = 0; renderCycle();
    });
    root.querySelectorAll("[data-cycle-chord-step]").forEach((button) => button.onclick = () => {
      stopPlay(); c.step = +button.getAttribute("data-cycle-chord-step"); c.voicingIndex = 0; renderCycle();
    });
    root.querySelectorAll("[data-cycle-voicing]").forEach((button) => button.onclick = () => {
      stopPlay(); c.voicingIndex = +button.getAttribute("data-cycle-voicing"); renderCycle();
    });
  }

  function syncCyclePathControls() {
    const c = state.cycleComping;
    const root = $("cyclePathControls");
    root.classList.toggle("hidden", c.focus !== "hear");
    if (c.focus !== "hear") return;
    const sets = TR.stringSets3();
    const names = window.Tuning.names();
    const automatic = TR.defaultStringSet ? TR.defaultStringSet() : Math.max(0, window.Tuning.count() - 3);
    if (c.stringSet != null && !sets.some((set) => set[0] === c.stringSet)) c.stringSet = null;
    $("cycleSetSel").innerHTML = `<option value="">Auto · ${names.slice(automatic, automatic + 3).join("–")}</option>` +
      sets.slice().reverse().map((set) => `<option value="${set[0]}"${c.stringSet === set[0] ? " selected" : ""}>${names.slice(set[0], set[0] + 3).join("–")}</option>`).join("");
    $("cycleZoneSel").innerHTML = Object.values(TR.POSITION_ZONES).map((zone) =>
      `<option value="${zone.id}"${c.zone === zone.id ? " selected" : ""}>${zone.label}</option>`).join("");
    $("cycleSetSel").onchange = (event) => {
      stopPlay(); c.stringSet = event.target.value === "" ? null : +event.target.value; renderCycle();
    };
    $("cycleZoneSel").onchange = (event) => {
      stopPlay(); c.zone = event.target.value; persistPreferences(); renderCycle();
    };
  }

  function cycleTriadPath() {
    return TR.pathThrough(cycle, {
      stringSet: state.cycleComping.stringSet,
      zone: state.cycleComping.zone,
      closeLoop: true,
      nameFor: (pc) => T.spell(pc, cycle[state.index].keyAcc)
    });
  }

  function shapeAudioNotes(shape) {
    const open = window.Tuning.open();
    return shape.placements.map((placement) => {
      const midi = placement.midi == null ? open[placement.stringIndex] + placement.fret : placement.midi;
      // The course rides along so a laouto octave course sounds both strings.
      return { midi, stringIndex: placement.stringIndex, freq: 440 * Math.pow(2, (midi - 69) / 12) };
    });
  }

  function renderCycleTriadRoute() {
    const path = cycleTriadPath();
    const cur = path[state.index];
    const previous = path[prevIndex(state.index)];
    const journey = cycleJourney();
    const nextShape = journey.next ? path[journey.next.sourceIndex] : null;
    if (!cur || !previous) return;
    const moveClass = cur.placements.map((placement, index) =>
      placement.midi === previous.placements[index].midi ? "held" : "moved");
    FB.render(svg(), {
      grip: { placements: cur.placements },
      nextGrip: nextShape ? { placements: nextShape.placements } : null,
      labelMode: state.labelMode,
      lefty: state.lefty,
      moveClass
    });
    svg().setAttribute("aria-label", `${window.Tuning.current().name} ${cur.setLabel} triad route for ${cur.chord.symbol}`);
    cropEmptyUpperRow();

    const metrics = TR.pathMetrics(path, true);
    const move = TR.pathMetrics([previous, cur], false).moves[0];
    const pathStats = $("cyclePathStats");
    pathStats.innerHTML = `<span><b>${path.length}</b> shapes</span><span><b>${metrics.averagePerVoice.toFixed(1)}</b> semitones / voice</span><span><b>${cur.setLabel}</b> fixed strings</span>`;
    const notes = cur.placements.slice().reverse().map((placement, reverseIndex) => {
      const originalIndex = cur.placements.length - 1 - reverseIndex;
      const cls = moveClass[originalIndex];
      return `<div class="note-chip ${cls}" data-group="${placement.note.colorGroup}">
        <span class="chip-role">${placement.note.roleLabel}</span>
        <span class="chip-name">${placement.note.name}</span>
        <span class="chip-tag">string ${window.Tuning.names()[placement.stringIndex]} · fret ${placement.fret}${cls === "held" ? " · hold" : ""}</span>
      </div>`;
    }).join("");
    $("readout").innerHTML = `<div class="ro-head">
      <span class="fn-badge ${cur.chord.fn === "ii" ? "fn-ii" : cur.chord.fn === "V" ? "fn-v" : "fn-i"}">${cur.chord.fn}</span>
      <span class="ro-symbol">${cur.chord.symbol}</span>
      <span class="ro-key">play ${cur.triadName} triad · ${cur.inversionName}</span>
    </div>
    <div class="tri-tags"><span class="tri-set">${cur.setLabel} strings</span><span class="tri-fret">frets ${cur.lowFret}–${Math.max(...cur.placements.map((placement) => placement.fret))}</span></div>
    <div class="tri-move">${(() => { const moved = move ? move.voices.filter((distance) => distance > 0).length : 0; const total = move ? move.total : 0; return `<b>${moved}</b> voice${moved === 1 ? "" : "s"} move${moved === 1 ? "s" : ""} · <b>${total}</b> semitone${total === 1 ? "" : "s"} in all from ${previous.chord.symbol}`; })()}</div>
    <div class="ro-notes">${notes}</div>
    <div class="ro-foot"><b>Think ${cur.chord.symbol}, play its triad skeleton</b>: keep the top line singable.</div>`;

    renderChangeGuide(journey, cur, nextShape);
    renderCycleRoadmap(journey);
    const pivotPair = sequenceFor("pivot", state.index);
    if (state.index === pivotPair[0]) {
      // The banner fires only when the CURRENT chord is the pivot - the I
      // that is about to become the next key's ii. On every other chord it
      // was noise firing at the wrong moment.
      const pair = pivotPair;
      const oldI = cycle[pair[0]], newIi = cycle[pair[1]];
      const oldThird = chordTone(oldI, "3");
      const newThird = chordTone(newIi, "b3");
      $("pivotBanner").innerHTML = state.gym.bridging
        ? $("pivotBanner").innerHTML
        : `<b>Same chord, new job.</b> Its 3rd drops one fret${oldThird && newThird ? ` (${escapeHtml(oldThird.name)} → ${escapeHtml(newThird.name)})` : ""} and your I becomes the next key's ii: <b>${oldI.symbol}</b> (I of ${oldI.key}) → <b>${newIi.symbol}</b> (ii of ${newIi.key}), a whole step down.`;
      $("pivotBanner").classList.add("show");
    } else {
      // The shared guide describes the forward transition. Do not add a second
      // banner about the chord we just left; past/future messages compete at the
      // exact moment a learner needs one clear destination.
      $("pivotBanner").classList.remove("show");
    }
    pulseMoved();
  }

  function renderCycleComping() {
    const entries = cycleCompingEntries();
    const chords = entries.map((entry) => entry.chord);
    const c = state.cycleComping;
    c.step = Math.min(c.step, Math.max(0, chords.length - 1));
    const chord = chords[Math.min(c.step, chords.length - 1)];
    const journey = songJourney(chords, c.step);
    journey.label = "Progression workout";
    const voicings = cycleChordVoicings(chord);
    const voicing = voicings[c.voicingIndex];
    const nextVoicings = journey.next ? cycleChordVoicings(journey.next.chord) : [];
    const nextVoicing = nextVoicings.length ? nextVoicings[Math.min(c.voicingIndex, nextVoicings.length - 1)] : null;
    if (!voicing) {
      FB.render(svg(), { labelMode: state.labelMode, lefty: state.lefty });
      $("readout").innerHTML = `<div class="ro-head"><span class="fn-badge fn-deg">${chord.degreeLabel}</span><span class="ro-symbol">${chord.symbol}</span></div><div class="ro-foot">Full/open forms are a guitar-specific vocabulary. Switch to guitar for six-string forms, or choose Compact 4 for a playable chord-tone set on this tuning.</div>`;
      renderChangeGuide(journey, null, nextVoicing);
      renderProgressionWorkoutRoadmap(entries, c.step);
      return;
    }
    FB.render(svg(), { grip: { placements: voicing.placements }, nextGrip: nextVoicing ? { placements: nextVoicing.placements } : null, labelMode: state.labelMode, lefty: state.lefty, flavourPcs: M.flavourPcs(state.tonic, state.modeId) });
    svg().setAttribute("aria-label", `${window.Tuning.current().name} ${voicing.label} for ${chord.symbol} in key ${entries[c.step].tonic}`);
    const tones = voicing.placements.slice().reverse().map((placement) => `<div class="note-chip held" data-group="${placement.note.colorGroup}"><span class="chip-role">${placement.note.roleLabel}</span><span class="chip-name">${placement.note.name}</span><span class="chip-tag">fret ${placement.fret}</span></div>`).join("");
    $("readout").innerHTML = `<div class="ro-head"><span class="fn-badge fn-deg">${chord.degreeLabel}</span><span class="ro-symbol">${chord.symbol}</span><span class="ro-key">key ${entries[c.step].tonic} · ${voicing.label}</span></div><div class="tri-tags">${voicing.detail ? voicing.detail.split(" · ").map((tag) => `<span class="tri-set">${tag}</span>`).join("") : `<span class="tri-set">${voicing.family}</span><span class="tri-fret">frets ${voicing.lowFret}–${voicing.highFret || Math.max(...voicing.placements.map((placement) => placement.fret))}</span>`}</div><div class="ro-notes">${tones}</div><div class="ro-foot">Play the lowest note as a bass cue, then listen for the 3rd${chord.notes.some((note) => note.role === "7" || note.role === "b7") ? " and 7th" : ""}. Finish the complete route before the next key begins; its Roman numerals stay the same while every chord name moves.</div>`;
    renderChangeGuide(journey, voicing, nextVoicing);
    renderProgressionWorkoutRoadmap(entries, c.step);
  }

  function renderCycle() {
    document.querySelectorAll("[data-cycle-focus]").forEach((button) =>
      button.classList.toggle("active", button.getAttribute("data-cycle-focus") === state.cycleComping.focus));
    syncGymControls();
    syncCyclePathControls();
    renderCycleCompingControls();
    if (state.cycleComping.focus === "chords") { $("pivotBanner").classList.remove("show"); renderCycleComping(); return; }
    renderCycleTriadRoute();
  }


  function stepCycle(delta) {
    const seq = gymSequence(state.index);
    let pos = seq.indexOf(state.index); if (pos < 0) pos = 0;
    setCycleIndex(seq[(pos + delta + seq.length) % seq.length]);
  }
  function stepCycleComping(delta) {
    const chords = cycleCompingEntries();
    const c = state.cycleComping;
    c.step = (c.step + delta + chords.length) % chords.length;
    c.voicingIndex = 0;
    renderCycle();
  }
  function setCycleIndex(i) { state.index = ((i % N) + N) % N; renderCycle(); }

  function stepPivotPair(delta) {
    const pair = sequenceFor("pivot", state.index);
    state.index = (pair[0] + delta * 3 + N) % N;
    state.gym.anchor = state.index;
    renderCycle();
  }

  // ============================ SONGS ===================================
  // A repertoire chart, written the way a band writes one: sections, bars,
  // chords. The app adds what a paper chart cannot — send the song's own
  // chord vocabulary to the analyzer, or open the Solo map in its home key.
  function renderSongs() {
    if (!SL) return;
    const list = $("songList");
    if (list) {
      // A picker for one chart is chrome, not a choice: it appears only when
      // there is something to choose between.
      list.classList.toggle("hidden", SL.SONGS.length < 2);
      list.innerHTML = SL.SONGS.map((song) => {
        const open = song.id === state.songs.openId;
        return `<button data-song="${escapeHtml(song.id)}" class="song-card${open ? " active" : ""}" aria-pressed="${open}">
          <b>${escapeHtml(song.title)}</b>
          <i>${escapeHtml(song.titleGreek || "")}</i>
          <span>${escapeHtml(song.home)} · ${escapeHtml(song.meter)} · ${escapeHtml(song.feel || "")}${song.arrangement ? " · " + escapeHtml(song.arrangement) : ""}</span>
        </button>`;
      }).join("");
      list.querySelectorAll("[data-song]").forEach((b) => b.onclick = () => {
        state.songs.openId = b.getAttribute("data-song");
        renderSongs();
      });
    }
    renderSongChart();
  }

  // Which dromos explains this chart best? Computed, never asserted: run the
  // song's own chord vocabulary through the analyzer in every dromos and
  // count how many chords the mode can name. A chord the mode cannot name is
  // reported as chromatic — that count IS the evidence.
  function dromosFit(song) {
    if (!A || !SL) return [];
    const map = SL.chordMap(song);
    return M.MODE_ORDER.map((modeId) => {
      let named = 0, total = 0;
      try {
        const result = A.analyzeProgression(map, { tonic: song.home, modeId });
        (result.records || []).forEach((record) => {
          total += 1;
          if (record.degree && record.degree.label) named += 1;
        });
      } catch (error) { return null; }
      return { modeId, name: M.MODES[modeId].name, named, total, chromatic: total - named };
    }).filter(Boolean).sort((a, b) => b.named - a.named);
  }

  // The full count is evidence you can audit, so it stays — folded under the
  // chart. Only the leading line is inline, next to the chart's own facts.
  function fitHtml(fit) {
    if (!fit.length) return "";
    const best = fit[0];
    return `<div class="song-fit">
      <span>Which dromos explains this chart?</span>
      ${fit.map((f) => `<b class="${f.modeId === best.modeId ? "best" : ""}">
        ${escapeHtml(f.name)}<i>${f.named}/${f.total}</i></b>`).join("")}
      <em>Counted by the analyzer from this chart's own chords: evidence, not a verdict.</em>
    </div>`;
  }

  function barHtml(bar) {
    if (bar.kind === "break") return `<span class="song-break" aria-hidden="true"></span>`;
    if (bar.kind === "hold") return `<span class="song-bar held"><em>%</em><span class="song-slashes">/ / / /</span></span>`;
    const chords = bar.chords.map((c) =>
      `<b class="${c.stab ? "stab" : ""}">${escapeHtml(c.label)}${c.stab ? "<u>!</u>" : ""}</b>`).join("");
    return `<span class="song-bar${bar.accent ? " accent" : ""}">
      <span class="song-bar-chords">${chords}</span>
      <span class="song-slashes">/ / / /</span></span>`;
  }

  function renderSongChart() {
    const root = $("songChart");
    if (!root || !SL) return;
    const song = SL.byId(state.songs.openId) || SL.SONGS[0];
    if (!song) { root.innerHTML = ""; return; }
    const tab = state.songs.tab;
    const hasLyrics = (song.lyricSections || []).length > 0;

    const chartHtml = song.sections.map((section) => `
      <section class="song-section">
        <header><b>${escapeHtml(section.name)}</b>${section.repeat ? `<i>${escapeHtml(section.repeat)}</i>` : ""}</header>
        ${section.lines.map((line) => `<div class="song-line">${line.map(barHtml).join("")}</div>`).join("")}
        ${section.alternates ? `<p class="song-alt">${escapeHtml(section.alternates)}</p>` : ""}
        ${section.cue ? `<p class="song-cue">→ ${escapeHtml(section.cue)}</p>` : ""}
      </section>`).join("");

    const lyricsHtml = (song.lyricSections || []).map((section) => `
      <section class="song-section">
        <header><b>${escapeHtml(section.name)}</b></header>
        ${section.lines.map((line) => `<div class="lyric-line">${line.map((seg) => `
          <span class="lyric-seg">
            <b class="${seg.stab ? "stab" : ""}">${seg.chord ? escapeHtml(seg.chord) : ""}</b>
            <span>${escapeHtml(seg.text)}</span>
          </span>`).join("")}</div>`).join("")}
      </section>`).join("");

    // One fit computation per render: the inline chip, the folded breakdown,
    // and both action buttons all read the same numbers.
    const fit = dromosFit(song);
    const best = fit[0] || null;
    const fitChip = best
      ? `<span class="song-fit-chip" title="Counted by running this chart's own chords through the analyzer. It is the leading count, not a verdict on the song.">${escapeHtml(best.name)} names ${best.named}/${best.total}</span>`
      : "";

    root.innerHTML = `
      <header class="song-head">
        <div>
          <b>${escapeHtml(song.title)}</b>
          <span>${escapeHtml(song.titleGreek || "")}${song.composer ? " · " + escapeHtml(song.composer) : ""}</span>
        </div>
        <div class="song-meta">
          <span>${escapeHtml(song.home)}</span><span>${escapeHtml(song.meter)}</span>
          <span>${escapeHtml(song.feel || "")}</span><span>${SL.barCount(song)} bars</span>${fitChip}
        </div>
      </header>
      <div class="song-tabs">
        <div class="song-tablist" role="tablist" aria-label="Song view">
          <button role="tab" data-song-tab="chart" aria-selected="${tab === "chart"}" class="${tab === "chart" ? "active" : ""}">Chart</button>
          ${hasLyrics ? `<button role="tab" data-song-tab="lyrics" aria-selected="${tab === "lyrics"}" class="${tab === "lyrics" ? "active" : ""}">Lyrics</button>` : ""}
        </div>
        <span class="song-actions">
          <button data-song-analyze>Analyze these changes</button>
          <button data-song-solo${best ? ` title="Opens the Solo map in this chart's home key and the dromos that names the most of its chords."` : ""}>Solo in ${escapeHtml(song.home)}${best ? " " + escapeHtml(best.name) : ""}</button>
        </span>
      </div>
      <div class="song-body">${tab === "lyrics" && hasLyrics ? lyricsHtml : chartHtml}</div>
      <details class="song-evidence">
        <summary>What this chart is made of</summary>
        <div>
          ${song.note ? `<p class="song-note">${escapeHtml(song.note)}</p>` : ""}
          ${fitHtml(fit)}
        </div>
      </details>
      <footer class="song-credit">${escapeHtml(song.credit || "")}</footer>`;

    root.querySelectorAll("[data-song-tab]").forEach((b) => b.onclick = () => {
      state.songs.tab = b.getAttribute("data-song-tab");
      renderSongChart();
    });
    const analyze = root.querySelector("[data-song-analyze]");
    if (analyze) analyze.onclick = () => {
      // Hand the analyzer the song's OWN chord vocabulary — no invented map.
      const field = $("analysisChords");
      if (field) field.value = SL.chordMap(song);
      state.analysis.tonic = song.home;
      if (best) state.analysis.modeId = best.modeId;
      setView("analyze");
      syncAnalysisControls();
      const run = $("btnAnalyze");
      if (run) run.click();
    };
    const solo = root.querySelector("[data-song-solo]");
    if (solo) solo.onclick = () => {
      // Carry the chart's colour, not just its home note: opening the Solo map
      // in D while the dromos stayed on the last page's scale would improvise
      // over a different set of notes than the chart's.
      stopPlay();
      state.tonic = song.home;
      if (best && M.MODES[best.modeId]) {
        state.modeId = best.modeId;
        state.progId = M.PROGRESSIONS[state.modeId][0].id;
        state.progStep = 0;
      }
      persistPreferences();
      syncProgControls();
      setView("solo");
    };
  }

  // ========================= PROGRESSION VIEW ============================
  function currentProgression() {
    return M.buildProgression(state.tonic, state.modeId, state.progId);
  }

  // "Moved" and "held" are claims about a change the player just heard. On the
  // first paint of a map, step 0's predecessor is the last bar of a loop that
  // has not sounded yet, so the colouring would describe motion nobody made.
  // The claim unlocks once the player actually moves inside THIS map; any new
  // map (from this page, the coach, Ear, Examples…) invalidates it by key.
  let progMotionKey = null;
  function progMapKey() { return state.modeId + "/" + state.progId; }
  function markProgMoved() { progMotionKey = progMapKey(); }

  function renderProg() {
    const { prog, chords } = currentProgression();
    const idx = Math.min(state.progStep, chords.length - 1);
    const cur = chords[idx];
    const prev = chords[(idx - 1 + chords.length) % chords.length];
    const journey = songJourney(chords, idx);
    const nextChord = journey.next ? journey.next.chord : null;
    const nextGrip = nextChord ? FB.findGrip(nextChord.notes, state.position) : null;
    const moveClass = progMotionKey === progMapKey()
      ? cur.notes.map((n) => prev.notes.some((p) => p.pc === n.pc) ? "held" : "moved")
      : cur.notes.map(() => "");

    const scale = M.scaleOf(state.tonic, state.modeId);
    drawChord(cur.notes, moveClass, {
      nextGrip,
      flavourPcs: M.flavourPcs(state.tonic, state.modeId),
      scaleNotes: state.scaleOverlay ? scale : null
    });

    const mode = M.MODES[state.modeId];
    renderChordReadout(cur.symbol, cur.degreeLabel, mode.name + " on " + state.tonic,
      cur.notes, moveClass, prog.why);

    // Song map strip — one chip per bar, so a held tonic shows its second bar
    // explicitly (ii · V · I · I) instead of hiding it in the audio. The held
    // bar is a TAIL on the same chip, never a second chord: it repeats neither
    // the numeral nor the name, and it carries its own step attribute so the
    // playback cursor cannot light two chips for one sounding chord.
    const nextIndex = journey.next ? journey.next.sourceIndex : -1;
    $("progStrip").innerHTML = chords.map((c, i) => {
      const main = `<button class="pchip${i < idx ? " played" : ""}${i === idx ? " active" : ""}${i === nextIndex ? " is-next" : ""}" data-step="${i}">
         <span class="pchip-deg">${c.degreeLabel}</span>
         <span class="pchip-sym">${c.symbol}</span></button>`;
      const held = barsFor(c) > 1 ? `<button class="pchip-tail" data-hold-step="${i}" data-held-for="${i}" aria-label="${c.symbol} holds through a second bar">
         <span class="pchip-hold">hold</span></button>` : "";
      return `<span class="pchip-pair${i === idx ? " on" : ""}${i < idx ? " played" : ""}">${main}${held}</span>`;
    }).join('<span class="pchip-arrow">→</span>');
    $("progStrip").querySelectorAll("[data-step], [data-hold-step]").forEach((b) => {
      const step = +(b.getAttribute("data-step") || b.getAttribute("data-hold-step"));
      b.onclick = () => { markProgMoved(); state.progStep = step; renderProg(); auditionProg(); };
    });

    renderScaleStrip(scale, mode);
    renderChangeGuide(journey, FB.findGrip(cur.notes, state.position), nextGrip);
    pulseMoved();
    $("pivotBanner").classList.remove("show");
  }

  // The strip shows the selected collection only. Its old five-mode comparator
  // was a second mode switcher standing next to the seg; the signature tones it
  // compared now ride on the seg buttons themselves (see syncProgControls), so
  // one visible control writes state.modeId.
  function renderScaleStrip(scale, mode) {
    let html = `<div class="scale-head"><b>${escapeHtml(mode.name)}</b> <span class="greek">${escapeHtml(mode.greek)}</span></div><div class="scale-notes">`;
    scale.forEach((n) => {
      const cls = n.isTonic ? "tonic" : n.isFlavour ? "flavour" : "";
      html += `<span class="snote ${cls}"><b>${n.name}</b><i>${n.degree}</i></span>`;
    });
    html += `</div>`;
    $("scaleStrip").innerHTML = html;
  }

  // Signature tones for one dromos in the current key — the comparison the
  // deleted scale-strip comparator used to make, now attached to the control
  // that actually selects the mode.
  function modeSignatureTones(id) {
    const s = M.scaleOf(state.tonic, id);
    return M.MODES[id].flavour.map((off) => {
      const note = s.find((x) => x.off === off);
      return note ? note.name : "?";
    }).join(" ");
  }

  function selectMode(id) {
    stopPlay();
    state.modeId = id;
    state.progId = M.PROGRESSIONS[id][0].id;
    state.progStep = 0;
    persistPreferences();
    syncProgControls();
    if (state.view === "solo") { renderSoloMapControls(); renderSoloSection(); }
    else renderProg();
    renderPageGuide();
  }

  function syncProgControls() {
    document.querySelectorAll("[data-modeid]").forEach((b) =>
      b.classList.toggle("active", b.getAttribute("data-modeid") === state.modeId));
    // One mode control: each choice shows its own signature tones in the
    // current key, and the selected map's documented note sits under the seg
    // instead of a standing explainer paragraph.
    document.querySelectorAll("#panelProg [data-modeid]").forEach((b) => {
      const id = b.getAttribute("data-modeid");
      const mode = M.MODES[id];
      if (!mode) return;
      b.innerHTML = `<b>${escapeHtml(mode.name)}</b><small>${escapeHtml(modeSignatureTones(id))}</small>`;
      b.title = `Signature tones: ${mode.signature}`;
    });
    const note = $("progModeNote");
    if (note) note.textContent = M.MODES[state.modeId] ? M.MODES[state.modeId].blurb : "";
    const list = M.PROGRESSIONS[state.modeId];
    const tiers = [];
    list.forEach((progression) => {
      const tierName = progression.tier || "Practice maps";
      let tier = tiers.find((item) => item.name === tierName);
      if (!tier) { tier = { name: tierName, jobs: [] }; tiers.push(tier); }
      const jobName = progression.group || "Core maps";
      let job = tier.jobs.find((item) => item.name === jobName);
      if (!job) { job = { name: jobName, items: [] }; tier.jobs.push(job); }
      job.items.push(progression);
    });
    // A heading is only worth its space when it groups more than one choice.
    // The major bank framed four cards with EIGHT heading elements. A tier of
    // one or two maps loses its header, and so does a job holding a single
    // map; the collapsed names ride on the card, so the documented historical
    // layering is never lost - only its chrome.
    $("progList").innerHTML = tiers.map((tier) => {
      const count = tier.jobs.reduce((total, job) => total + job.items.length, 0);
      const flat = count <= 2;
      return `<section class="progression-tier">
      ${flat ? "" : `<header><span>Layer</span><h3>${tier.name}</h3></header>`}
      ${tier.jobs.map((job) => {
        const jobHeader = !flat && tier.jobs.length > 1 && job.items.length > 1;
        const caption = [flat ? tier.name : "", jobHeader ? "" : job.name].filter(Boolean).join(" · ");
        return `<div class="progression-job">${jobHeader ? `<h4>${job.name}</h4>` : ""}
      ${job.items.map((progression) => {
        const symbols = M.buildProgression(state.tonic, state.modeId, progression.id).chords.map((chord) => chord.symbol).join(" → ");
        return `<button class="prog-item${progression.id === state.progId ? " active" : ""}" data-prog="${progression.id}">
          <span class="prog-function"><b>${progression.label}</b><i>${progression.tag}</i></span>
          <span class="prog-symbols">${symbols}</span>
          ${caption ? `<span class="prog-layer">${escapeHtml(caption)}</span>` : ""}
          <span class="prog-why">${progression.why}</span></button>`;
      }).join("")}</div>`;
      }).join("")}
    </section>`;
    }).join("");
    $("progList").querySelectorAll("[data-prog]").forEach((b) => {
      b.onclick = () => {
        stopPlay();
        state.progId = b.getAttribute("data-prog"); state.progStep = 0;
        persistPreferences();
        syncProgControls(); renderProg(); auditionProg();
      };
    });
  }

  // ======================= HARMONY MATRIX ==============================
  function chordMapShapes(chord) {
    const preferred = state.position == null ? 5 : state.position;
    return TR.allShapes(chord.rootPc, TR.TRIAD_OF[chord.quality] || chord.quality, spellPc)
      .filter((shape) => shape.placements.every((placement) => placement.fret <= 15))
      .sort((a, b) => Math.abs(a.lowFret - preferred) - Math.abs(b.lowFret - preferred) || a.lowFret - b.lowFret);
  }

  function chordMapVoicings(chord) {
    const triads = chordMapShapes(chord);
    const full = GV ? GV.fullVoicings(chord) : [];
    const compact = FB.findGrip(chord.notes, state.position);
    const choices = [];
    if (state.chordMap.depth === "triad") {
      triads.forEach((shape) => choices.push({
        kind: "triad", shape,
        label: `${shape.inversionName} · ${shape.setLabel}`,
        detail: `frets ${shape.lowFret}–${Math.max(...shape.placements.map((placement) => placement.fret))}`
      }));
      full.forEach((shape) => choices.push({
        kind: "full", shape,
        label: shape.label,
        detail: `${shape.family} · frets ${shape.lowFret}–${shape.highFret}`
      }));
    } else {
      if (compact) choices.push({
        kind: "compact", shape: compact,
        label: "Compact four-note grip",
        detail: `frets ${Math.min(...compact.placements.map((placement) => placement.fret))}–${Math.max(...compact.placements.map((placement) => placement.fret))}`
      });
      full.forEach((shape) => choices.push({
        kind: "full", shape,
        label: shape.label,
        detail: `${shape.family} · frets ${shape.lowFret}–${shape.highFret}`
      }));
    }
    if (!choices.length && compact) choices.push({ kind: "compact", shape: compact, label: "Compact grip", detail: "Auto-positioned" });
    return { triads, choices };
  }

  function currentChordMapSelection() {
    const chords = CM.harmonize(state.tonic, state.modeId, state.chordMap.depth);
    state.chordMap.degree = Math.max(0, Math.min(6, state.chordMap.degree));
    const chord = chords[state.chordMap.degree];
    const voicings = chordMapVoicings(chord);
    state.chordMap.shapeIndex = voicings.choices.length ? state.chordMap.shapeIndex % voicings.choices.length : 0;
    const choice = voicings.choices[state.chordMap.shapeIndex] || null;
    return {
      chords, chord,
      shapes: voicings.choices.map((item) => item.shape),
      triadShapes: voicings.triads,
      voicings: voicings.choices,
      voicing: choice,
      shape: choice ? choice.shape : FB.findGrip(chord.notes, state.position)
    };
  }

  function auditionChordMap(style) {
    const selected = currentChordMapSelection();
    const notes = selected.shape && selected.shape.placements ? shapeAudioNotes(selected.shape) : selected.chord.notes;
    AU.playChord(notes, style || "strum", undefined, chordReferenceVoice());
  }

  function selectChordMapDegree(index, shouldPlay) {
    stopPlay();
    state.chordMap.degree = Math.max(0, Math.min(6, Number(index) || 0));
    state.chordMap.targetIndex = 1;
    state.chordMap.shapeIndex = 0;
    renderChordMap();
    if (shouldPlay !== false) auditionChordMap("strum");
  }

  function revealChordPath() {
    const path = $("matrixChordPath");
    if (!path) return;
    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    path.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest", inline: "nearest" });
  }

  function renderChordMapRoad() {
    const lanes = CM.road(state.tonic, state.modeId);
    const laneHtml = (label, notes) => `<div class="chord-road-lane"><span>${label}</span><div>${notes.map((note, index) => {
      const degree = lanes.scale.findIndex((scaleNote) => scaleNote.pc === note.pc);
      return `<button data-chord-degree="${Math.max(0, degree)}" class="road-note${degree === state.chordMap.degree ? " active" : ""}${note.isFlavour ? " flavour" : ""}"><b>${escapeHtml(note.degree)}</b><strong>${escapeHtml(note.name)}</strong></button>${note.gap != null ? `<i aria-label="${note.gap} semitone${note.gap === 1 ? "" : "s"}"><span>${escapeHtml(note.gapLabel)}</span><small>step</small></i>` : ""}`;
    }).join("")}</div></div>`;
    $("chordMapRoad").innerHTML = laneHtml("Lower road · 1–4", lanes.lower) + laneHtml("Upper road · 5–8", lanes.upper);
  }

  function matrixProgressionChords(modeId, progression) {
    return CP.progressionChords(state.tonic, modeId, progression, state.chordMap.depth);
  }

  function matrixProgressionCopy(modeId, progression) {
    const symbols = matrixProgressionChords(modeId, progression).map((chord) => chord.symbol).join(" → ");
    return { symbols, label: progression.label, why: progression.why, group: progression.group || "Working route" };
  }

  function chordPathLocation(notes, shape) {
    const placements = shape && shape.placements ? notes.map((note) =>
      shape.placements.find((placement) => placement.note.role === note.role) ||
      shape.placements.find((placement) => placement.note.pc === note.pc)) : [];
    if (placements.length === notes.length && placements.every(Boolean)) {
      return {
        placements,
        label: placements.map((placement) => `${window.Tuning.names()[placement.stringIndex]}${placement.fret}`).join(" → ")
      };
    }
    const path = CP.instrumentPath(notes);
    return path ? { placements: path.placements, label: `${path.course} course · frets ${path.frets.join(" → ")}` } : { placements: [], label: "Hear first; locate near the selected grip." };
  }

  function chordPathNoteRun(notes) {
    return notes.map((note) => `<span data-group="${escapeHtml(note.colorGroup || "root")}"><i>${escapeHtml(note.roleLabel || note.degree || "·")}</i><b>${escapeHtml(note.name)}</b></span>`).join("");
  }

  function renderChordPathPlay(selected) {
    return `<div class="chord-shape-rail" aria-label="Playable ${escapeHtml(selected.chord.symbol)} voicings">${selected.voicings.map((item, index) => {
        const roles = item.shape.placements.map((placement) => placement.note.roleLabel).join(" · ");
        const locations = item.shape.placements.map((placement) => `${window.Tuning.names()[placement.stringIndex]}${placement.fret}`).join(" · ");
        return `<button data-chord-path-shape="${index}" class="${index === state.chordMap.shapeIndex ? "active" : ""}"><i>${escapeHtml(item.kind === "full" ? "Full chord" : item.kind === "compact" ? "Four notes" : "Triad")}</i><b>${escapeHtml(item.label)}</b><span>${escapeHtml(item.detail)}</span><small>${escapeHtml(roles)} · ${escapeHtml(locations)}</small></button>`;
      }).join("")}</div>
      <details class="page-more"><summary>About these shapes</summary><p class="chord-path-honesty">The selected ${selected.voicing ? selected.voicing.kind : "compact"} form is solid on the full neck. Choose another card to move the grip without changing the chord. Every displayed fret comes from ${escapeHtml(window.Tuning.current().name)} and stays at or below fret 15. Full guitar forms appear only when the validated library has one; other instruments use tuning-derived grips.</p></details>`;
  }

  function renderChordPathOutline(selected, model) {
    const extension = model.extension;
    const extensionCopy = extension.added
      ? `${extension.chord.symbol} adds ${extension.added.roleLabel} ${extension.added.name}, derived from the selected scale.`
      : `${extension.chord.symbol} keeps R–3–5 as the foundation under the selected seventh chord.`;
    return `<div class="chord-path-copy"><b>Turn the chord shape into a melodic object.</b><span>Start with the 3rd: it tells your ear what kind of chord this is. These are technique cells—not quoted Greek phrases.</span></div>
      <div class="chord-extension-card"><div><i>Scale-locked enhancement</i><b>${escapeHtml(extension.label)} · ${escapeHtml(extension.chord.symbol)}</b><span>${escapeHtml(extensionCopy)}</span></div><button data-chord-path-extension>▶ Hear</button></div>
      <div class="chord-pattern-grid">${model.arpeggios.map((pattern, index) => {
        const location = chordPathLocation(pattern.notes, selected.shape);
        return `<button data-chord-path-arp="${index}"><i>Arpeggio cell ${index + 1}</i><b>${escapeHtml(pattern.label)}</b><span class="chord-note-run">${chordPathNoteRun(pattern.notes)}</span><small>${escapeHtml(location.label)}</small><em>${escapeHtml(pattern.intent)}</em></button>`;
      }).join("")}</div>
      <p class="chord-path-honesty">Practice sequence: sing the note names, play the cell slowly, then change its rhythm while keeping the same chord-tone order.</p>`;
  }

  function renderChordPathConnect(selected, model) {
    const target = selected.chord.notes[state.chordMap.targetIndex % selected.chord.notes.length];
    return `<div class="chord-path-copy"><b>Enter ${escapeHtml(target.roleLabel)} ${escapeHtml(target.name)} so the chord sounds intentional.</b><span>Choose the landing first. The app then finds a short single-course line using only ${escapeHtml(state.tonic)} ${escapeHtml(M.MODES[state.modeId].name)}.</span></div>
      <div class="chord-path-targets"><span>Landing tone</span>${selected.chord.notes.map((note, index) => `<button data-chord-path-target="${index}" class="${index === state.chordMap.targetIndex ? "active" : ""}" data-group="${escapeHtml(note.colorGroup)}"><i>${escapeHtml(note.roleLabel)}</i><b>${escapeHtml(note.name)}</b></button>`).join("")}</div>
      <div class="chord-pattern-grid">${model.approaches.map((pattern, index) => {
        const location = CP.instrumentPath(pattern.notes);
        const locationCopy = location ? `${location.course} course · frets ${location.frets.join(" → ")}` : "Choose the nearest course by ear.";
        return `<button data-chord-path-approach="${index}"><i>Scale-only connector</i><b>${escapeHtml(pattern.label)}</b><span class="chord-note-run">${chordPathNoteRun(pattern.notes)}</span><small>${escapeHtml(locationCopy)}</small><em>${escapeHtml(pattern.intent)}</em></button>`;
      }).join("")}</div>
      <p class="chord-path-honesty">No automatic chromatic filler: each connector stays inside the displayed fixed-fret collection. Add ornaments only after the scale-only arrival is audible and repertoire supports them.</p>`;
  }

  function successorCard(item, index) {
    const common = item.guide.common.length ? item.guide.common.map((note) => note.name).join(" · ") : "none";
    const maps = item.maps.map((map) => map.label).join(" · ");
    return `<article class="chord-route-card"><header><div><i>${escapeHtml(item.maps[0].group)}</i><b>${escapeHtml(item.chord.symbol)}</b></div><button data-chord-path-successor="${index}">▶ Hear move</button></header><p><strong>3rd thread:</strong> ${escapeHtml(item.guide.from.name)} → ${escapeHtml(item.guide.to.name)} · ${escapeHtml(item.guide.motion.label)}.</p><p><strong>Common tones:</strong> ${escapeHtml(common)}.</p><small>Verified adjacency in ${escapeHtml(maps)}.</small></article>`;
  }

  function doorCard(door, index) {
    return `<article class="chord-door-card"><header><div><i>${escapeHtml(door.kind === "pivot" ? "Same chord · new job" : door.kind === "recolour" ? "Change the colour" : "Role-change chain")}</i><b>${escapeHtml(door.label)} · ${escapeHtml(door.tonic)} ${escapeHtml(M.MODES[door.modeId].name)}</b></div><span>${door.shared}/7 shared</span></header><p>${escapeHtml(door.instruction)}</p><small>${escapeHtml(door.why)}</small><footer><button data-chord-path-door-hear="${index}">▶ Hear context</button><button data-chord-path-door-open="${index}">Open ${escapeHtml(door.targetChord.roman)} ${escapeHtml(door.targetChord.symbol)} →</button></footer></article>`;
  }

  function renderChordPathContinue(selected, model) {
    return `<div class="chord-path-copy"><b>Separate song evidence from theory doors.</b><span>“Can follow” means an exact next chord in the app’s verified maps. A door shows a defensible way to re-hear or recolour the chord; it does not claim that a song has modulated.</span></div>
      <div class="chord-continue-grid"><section><h4>Likely next · inside this scale</h4><div class="chord-route-list">${model.successors.length ? model.successors.map(successorCard).join("") : `<p class="chord-path-empty">No verified Song Map places another chord directly after this exact ${state.chordMap.depth}. It remains a valid derived chord, but the app will not invent a route.</p>`}</div></section>
      <section><h4>Mode and key doors</h4><div class="chord-route-list">${model.doors.length ? model.doors.map(doorCard).join("") : `<p class="chord-path-empty">No chord-specific door is justified from this selection. Open a scale relationship below to compare the collections without calling it a modulation.</p>`}</div></section></div>`;
  }

  function renderChordPathInline(selected) {
    const model = CP.build(state.tonic, state.modeId, selected.chord, state.chordMap.depth, state.chordMap.targetIndex);
    const lens = state.chordMap.pathLens;
    const body = lens === "outline" ? renderChordPathOutline(selected, model)
      : lens === "connect" ? renderChordPathConnect(selected, model)
        : lens === "continue" ? renderChordPathContinue(selected, model)
          : renderChordPathPlay(selected);
    const tabs = [
      ["play", "1", "Play it", "voicings"],
      ["outline", "2", "Outline it", "arpeggios"],
      ["connect", "3", "Enter it", "scale lines"],
      ["continue", "4", "Leave it", "next + change"]
    ];
    return `<section id="matrixChordPath" class="matrix-chord-path" aria-label="Chord path for ${escapeHtml(selected.chord.symbol)}"><header class="chord-path-head"><div><span>Chord path</span><h3>${escapeHtml(selected.chord.roman)} · ${escapeHtml(selected.chord.symbol)}</h3></div><p>target ${escapeHtml(selected.chord.notes[state.chordMap.targetIndex % selected.chord.notes.length].roleLabel)}</p></header>
      <nav class="chord-path-tabs" aria-label="Chord path questions">${tabs.map((tab) => `<button data-chord-path-lens="${tab[0]}" class="${lens === tab[0] ? "active" : ""}"><i>${tab[1]}</i><b>${tab[2]}</b><span>${tab[3]}</span></button>`).join("")}</nav>
      <div class="chord-path-body">${body}</div></section>`;
  }

  function renderChordMapComparison(selected) {
    const rows = CM.comparison(state.tonic, state.chordMap.depth);
    $("chordMapCompare").innerHTML = `<table class="harmony-matrix"><thead><tr><th scope="col">Scale / dromos</th>${Array.from({ length: 7 }, (_, degree) => `<th scope="col"><span class="visually-hidden">Degree </span><b>${degree + 1}</b></th>`).join("")}</tr></thead><tbody>${rows.map((row) => {
      const selectedRow = row.modeId === state.modeId;
      const scaleNames = row.scale.map((note) => note.name).join(" · ");
      const chordCells = row.chords.map((chord, degree) => {
        const active = selectedRow && degree === state.chordMap.degree;
        const evidence = `${chord.prominence.mapsUsed}/${chord.prominence.totalMaps} maps`;
        return `<td class="matrix-cell role-${chord.workingRole.id}"><button class="${active ? "active" : ""}" data-compare-mode="${row.modeId}" data-chord-degree="${degree}" aria-label="${escapeHtml(row.mode.name)} degree ${degree + 1}, ${chord.roman}, ${chord.symbol}, ${chord.workingRole.label}, used in ${evidence}"><span class="matrix-cell-top"><i>${escapeHtml(chord.roman)}</i><em>${escapeHtml(chord.workingRole.label)}</em></span><b>${escapeHtml(chord.symbol)}</b><small>${chord.notes.map((note) => escapeHtml(note.name)).join(" · ")}</small><strong>${escapeHtml(evidence)}</strong></button></td>`;
      }).join("");
      const routes = row.progressions.map((progression) => {
        const copy = matrixProgressionCopy(row.modeId, progression);
        return `<button data-matrix-prog="${progression.id}" data-matrix-mode="${row.modeId}" title="${escapeHtml(copy.why)}"><b>${escapeHtml(copy.label)}</b><span>${escapeHtml(copy.symbols)}</span></button>`;
      }).join("");
      const chordPath = selectedRow ? `<tr class="matrix-path-row"><td colspan="8">${renderChordPathInline(selected)}</td></tr>` : "";
      return `<tr class="matrix-scale-row${selectedRow ? " selected" : ""}"><th scope="row"><button data-matrix-mode="${row.modeId}"><span>${escapeHtml(row.mode.name)}</span><b>${escapeHtml(row.mode.greek)}</b><small>${escapeHtml(row.mode.signature)}</small><em>${escapeHtml(scaleNames)}</em></button></th>${chordCells}</tr><tr class="matrix-route-row${selectedRow ? " selected" : ""}"><td colspan="8"><div><span>Working routes</span>${routes}</div></td></tr>${chordPath}`;
    }).join("")}</tbody></table>`;
  }

  function renderMatrixProgressions() {
    $("matrixProgressions").innerHTML = M.PROGRESSIONS[state.modeId].map((progression) => {
      const copy = matrixProgressionCopy(state.modeId, progression);
      return `<button data-matrix-prog="${progression.id}" data-matrix-mode="${state.modeId}"><span><i>${escapeHtml(copy.group)}</i><b>${escapeHtml(copy.label)}</b></span><strong>${escapeHtml(copy.symbols)}</strong><small>${escapeHtml(copy.why)}</small><em>▶ hear and compare</em></button>`;
    }).join("");
  }

  function renderMatrixRelationships() {
    const groups = CM.relationships(state.tonic, state.modeId);
    const relationships = groups.exact.concat(groups.parallel, groups.transitions);
    $("matrixRelationships").innerHTML = relationships.length ? relationships.map((relationship) => {
      const targetMode = M.MODES[relationship.modeId];
      const evidence = relationship.doorMaps.length ? `Door: ${relationship.doorMaps.join(" · ")}` : relationship.kind === "exact" ? "Same seven notes" : "Theory comparison";
      return `<button data-matrix-relation-mode="${relationship.modeId}" data-matrix-relation-tonic="${relationship.tonic}"><span><i>${escapeHtml(relationship.label)}</i><b>${escapeHtml(relationship.tonic)} ${escapeHtml(targetMode.name)}</b></span><strong>${relationship.shared}/7 notes shared</strong><small>${escapeHtml(relationship.why)}</small><em>${escapeHtml(evidence)} · open scale →</em></button>`;
    }).join("") : `<p>No verified sister-scale door is available from this row yet.</p>`;
  }

  function selectMatrixMode(modeId, shouldPlay) {
    stopPlay();
    state.modeId = modeId;
    state.progId = M.PROGRESSIONS[modeId][0].id;
    state.chordMap.degree = 0;
    state.chordMap.targetIndex = 1;
    state.chordMap.shapeIndex = 0;
    persistPreferences();
    renderChordMap();
    if (shouldPlay) auditionChordMap("strum");
  }

  function playMatrixProgression(modeId, progressionId) {
    stopPlay();
    state.modeId = modeId;
    state.progId = progressionId;
    state.chordMap.degree = 0;
    const progression = M.PROGRESSIONS[modeId].find((item) => item.id === progressionId) || M.PROGRESSIONS[modeId][0];
    const chords = matrixProgressionChords(modeId, progression);
    persistPreferences();
    renderChordMap();
    AU.playProgressionPrompt(chords, state.bpm, chordReferenceVoice());
  }

  function renderChordMap() {
    const selected = currentChordMapSelection();
    const chord = selected.chord;
    const scale = M.scaleOf(state.tonic, state.modeId);
    const mode = M.MODES[state.modeId];
    const targetIndex = state.chordMap.targetIndex % chord.notes.length;
    const nextTargetIndex = (targetIndex + 1) % chord.notes.length;
    const target = chord.notes[targetIndex];
    const nextTarget = chord.notes[nextTargetIndex];
    const grip = selected.shape && selected.shape.placements ? { placements: selected.shape.placements } : selected.shape;
    FB.render(svg(), {
      grip,
      otherShapes: selected.voicing && selected.voicing.kind === "triad" ? selected.triadShapes.filter((shape) => shape !== selected.shape) : [],
      scaleNotes: scale,
      targetNowPcs: [target.pc],
      targetNextPcs: [nextTarget.pc],
      flavourPcs: M.flavourPcs(state.tonic, state.modeId),
      labelMode: state.labelMode,
      lefty: state.lefty
    });
    svg().setAttribute("aria-label", `${window.Tuning.current().name} ${state.tonic} ${mode.name} chord map: ${chord.roman} ${chord.symbol}; ${target.roleLabel} ${target.name} is the current target and ${nextTarget.roleLabel} ${nextTarget.name} is next in the target sequence`);
    $("stageLayers").innerHTML = `<span class="layer-chip on is-static"><i class="layer-swatch lc-scale"></i>full scale</span><span class="layer-chip on is-static"><i class="layer-swatch lc-triad"></i>${escapeHtml(chord.roman)} ${state.chordMap.depth === "seventh" ? "7th chord" : "triad"}</span><span class="layer-chip on is-static"><i class="layer-swatch lc-now"></i>target now · ${escapeHtml(target.roleLabel)} ${escapeHtml(target.name)}</span><span class="layer-chip on is-static"><i class="layer-swatch lc-next"></i>then · ${escapeHtml(nextTarget.roleLabel)} ${escapeHtml(nextTarget.name)}</span><span class="layer-note">${state.chordMap.depth === "triad" ? "Solid dots are this grip; faint dots are its other 0–15 fret inversions." : "The compact grip preserves the most useful available voices on the selected tuning."}</span>`;

    document.querySelectorAll("[data-chord-map-depth]").forEach((button) =>
      button.classList.toggle("active", button.getAttribute("data-chord-map-depth") === state.chordMap.depth));
    $("chordMapTonicSel").value = state.tonic;
    renderChordMapComparison(selected);
    $("chordMapDegrees").innerHTML = `<span><b>${escapeHtml(state.tonic)} ${escapeHtml(mode.name)}</b><small>${scale.map((note) => escapeHtml(note.name)).join(" · ")}</small></span><span><i>Selected ${state.chordMap.depth}</i><b>${escapeHtml(chord.roman)} · ${escapeHtml(chord.symbol)}</b><small>${escapeHtml(chord.workingRole.label)} · ${chord.prominence.mapsUsed}/${chord.prominence.totalMaps} working maps</small></span>`;
    renderChordMapRoad();
    renderMatrixProgressions();
    renderMatrixRelationships();

    const shapeCopy = selected.shape && selected.shape.placements
      ? `${selected.voicing ? selected.voicing.label : selected.shape.inversionName || "compact grip"} · frets ${Math.min(...selected.shape.placements.map((placement) => placement.fret))}–${Math.max(...selected.shape.placements.map((placement) => placement.fret))}`
      : "compact grip";
    const specialQuality = chord.quality === "dim" || chord.quality === "dim7" || chord.quality === "m7b5"
      ? "This diminished-family result is truthful scale stacking. Treat it as tension and voice-leading material; its working-map count says whether the curriculum actually asks for it."
      : chord.quality === "aug" || chord.quality === "maj7sharp5"
        ? "This augmented-family result is truthful scale stacking. Hear the raised 5th as colour before treating it as a default comping chord."
        : "Root locates the harmony, the 3rd names its colour, the 5th stabilizes or alters it, and the optional 7th sharpens its function.";
    const variants = chord.prominence.variants.length
      ? `Map versions: ${chord.prominence.variants.map((variant) => escapeHtml(variant.symbol)).join(" · ")}.`
      : "No current Song Map prescribes this degree; it remains visible because it is genuinely inside the selected collection.";
    $("readout").innerHTML = `<div class="ro-head"><span class="fn-badge fn-deg">${escapeHtml(chord.roman)}</span><span class="ro-symbol">${escapeHtml(chord.symbol)}</span><span class="ro-key">${escapeHtml(mode.name)} on ${escapeHtml(state.tonic)}</span></div>
      <div class="chord-map-evidence"><b>${escapeHtml(chord.workingRole.label)} · ${escapeHtml(chord.prominence.label)}</b><span>Used in ${chord.prominence.mapsUsed} of ${chord.prominence.totalMaps} documented Song Maps · ${chord.prominence.occurrences} appearance${chord.prominence.occurrences === 1 ? "" : "s"}. The role badge and the usage count are separate evidence.</span></div>
      <div class="chord-target-sequence"><span>Target sequence · not a predicted melody</span>${chord.notes.map((note, index) => `<button data-chord-target="${index}" class="${index === targetIndex ? "active" : index === nextTargetIndex ? "next" : ""}" data-group="${note.colorGroup}"><i>${escapeHtml(note.roleLabel)}</i><b>${escapeHtml(note.name)}</b><small>${index === targetIndex ? "hear now" : index === nextTargetIndex ? "then" : "after"}</small></button>`).join("")}</div>
      <p class="chord-target-cue"><b>Hear now:</b> ${escapeHtml(target.roleLabel)} ${escapeHtml(target.name)}. <b>Then:</b> ${escapeHtml(nextTarget.roleLabel)} ${escapeHtml(nextTarget.name)}. Sing it before touching the highlighted fret.</p>
      <div class="chord-map-actions"><button data-hear-chord>Hear chord</button><button data-hear-target>Hear ${escapeHtml(target.roleLabel)}</button><button data-hear-triad>Hear ${chord.notes.map((note) => escapeHtml(note.roleLabel)).join(" → ")}</button><button data-next-chord-shape${selected.shapes.length < 2 ? " disabled" : ""}>Next voicing · ${selected.shapes.length ? state.chordMap.shapeIndex + 1 : 1}/${Math.max(1, selected.shapes.length)}</button></div>
      <div class="tri-tags"><span class="tri-set">${escapeHtml(window.Tuning.current().name)}</span><span class="tri-fret">${escapeHtml(shapeCopy)}</span></div>
      <div class="ro-foot"><b>${escapeHtml(specialQuality)}</b> ${variants}${chord.practiceNote ? ` <span class="chord-practice-note">${escapeHtml(chord.practiceNote)}</span>` : ""}</div>`;

    document.querySelectorAll("[data-chord-degree]").forEach((button) => button.onclick = () => {
      const comparisonMode = button.getAttribute("data-compare-mode");
      if (comparisonMode) {
        state.modeId = comparisonMode;
        if (!M.PROGRESSIONS[state.modeId].some((progression) => progression.id === state.progId)) state.progId = M.PROGRESSIONS[state.modeId][0].id;
      }
      selectChordMapDegree(button.getAttribute("data-chord-degree"), true);
      revealChordPath();
    });
    document.querySelectorAll("[data-matrix-mode]").forEach((button) => {
      if (button.hasAttribute("data-matrix-prog")) return;
      button.onclick = () => selectMatrixMode(button.getAttribute("data-matrix-mode"), false);
    });
    document.querySelectorAll("[data-matrix-prog]").forEach((button) => button.onclick = () =>
      playMatrixProgression(button.getAttribute("data-matrix-mode"), button.getAttribute("data-matrix-prog")));
    document.querySelectorAll("[data-matrix-relation-mode]").forEach((button) => button.onclick = () => {
      stopPlay();
      state.tonic = button.getAttribute("data-matrix-relation-tonic");
      state.modeId = button.getAttribute("data-matrix-relation-mode");
      state.progId = M.PROGRESSIONS[state.modeId][0].id;
      state.chordMap.degree = 0; state.chordMap.targetIndex = 1; state.chordMap.shapeIndex = 0;
      persistPreferences(); renderChordMap(); auditionChordMap("strum");
    });
    document.querySelectorAll("[data-chord-path-lens]").forEach((button) => button.onclick = () => {
      state.chordMap.pathLens = button.getAttribute("data-chord-path-lens");
      renderChordMap();
    });
    document.querySelectorAll("[data-chord-path-shape]").forEach((button) => button.onclick = () => {
      stopPlay();
      state.chordMap.shapeIndex = +button.getAttribute("data-chord-path-shape");
      renderChordMap(); auditionChordMap("block");
    });
    document.querySelectorAll("[data-chord-path-target]").forEach((button) => button.onclick = () => {
      state.chordMap.targetIndex = +button.getAttribute("data-chord-path-target");
      renderChordMap();
    });
    const chordPathModel = CP.build(state.tonic, state.modeId, chord, state.chordMap.depth, state.chordMap.targetIndex);
    document.querySelectorAll("[data-chord-path-arp]").forEach((button) => button.onclick = () => {
      stopPlay();
      const pattern = chordPathModel.arpeggios[+button.getAttribute("data-chord-path-arp")];
      if (pattern) AU.playSequence(pattern.notes, 0.34);
    });
    document.querySelectorAll("[data-chord-path-approach]").forEach((button) => button.onclick = () => {
      stopPlay();
      const pattern = chordPathModel.approaches[+button.getAttribute("data-chord-path-approach")];
      if (pattern) AU.playSequence(pattern.notes, 0.32);
    });
    document.querySelectorAll("[data-chord-path-extension]").forEach((button) => button.onclick = () => {
      stopPlay(); AU.playSequence(chordPathModel.extension.chord.notes, 0.36);
    });
    document.querySelectorAll("[data-chord-path-successor]").forEach((button) => button.onclick = () => {
      stopPlay();
      const route = chordPathModel.successors[+button.getAttribute("data-chord-path-successor")];
      if (route) AU.playProgressionPrompt([chord, route.chord], state.bpm, chordReferenceVoice());
    });
    document.querySelectorAll("[data-chord-path-door-hear]").forEach((button) => button.onclick = () => {
      stopPlay();
      const door = chordPathModel.doors[+button.getAttribute("data-chord-path-door-hear")];
      if (door) AU.playProgressionPrompt(door.preview, state.bpm, chordReferenceVoice());
    });
    document.querySelectorAll("[data-chord-path-door-open]").forEach((button) => button.onclick = () => {
      const door = chordPathModel.doors[+button.getAttribute("data-chord-path-door-open")];
      if (!door) return;
      stopPlay(); state.tonic = door.tonic; state.modeId = door.modeId; state.progId = M.PROGRESSIONS[door.modeId][0].id;
      state.chordMap.degree = door.targetDegree; state.chordMap.targetIndex = 1; state.chordMap.shapeIndex = 0;
      persistPreferences(); renderChordMap(); auditionChordMap("strum");
    });
    $("readout").querySelectorAll("[data-chord-target]").forEach((button) => button.onclick = () => {
      state.chordMap.targetIndex = +button.getAttribute("data-chord-target"); renderChordMap();
    });
    $("readout").querySelector("[data-hear-chord]").onclick = () => auditionChordMap("strum");
    $("readout").querySelector("[data-hear-target]").onclick = () => AU.playSequence([target], 0.3);
    $("readout").querySelector("[data-hear-triad]").onclick = () => AU.playSequence(chord.notes, 0.38);
    $("readout").querySelector("[data-next-chord-shape]").onclick = () => {
      if (selected.shapes.length < 2) return;
      state.chordMap.shapeIndex = (state.chordMap.shapeIndex + 1) % selected.shapes.length;
      renderChordMap(); auditionChordMap("block");
    };
  }

  function stepProg(delta) {
    const { chords } = currentProgression();
    markProgMoved();
    state.progStep = (state.progStep + delta + chords.length) % chords.length;
    state.view === "solo" ? renderSoloSection() : renderProg();
  }
  function auditionProg() {
    const { chords } = currentProgression();
    AU.playChord(chords[Math.min(state.progStep, chords.length - 1)].notes, state.strumStyle, undefined, chordReferenceVoice());
  }

  // ====================== FOUNDATION & STYLE LAB ========================
  // This is deliberately separate from the dromos engine: a pulse tells a
  // player where a phrase belongs in time, while the Song Map tells them what
  // melodic/harmonic colour they are hearing.
  function renderStyles() {
    const section = state.styles.section;
    $("foundationGuide").classList.toggle("hidden", section !== "foundation");
    $("styleExplorer").classList.toggle("hidden", section !== "greek");
    document.querySelectorAll("[data-style-section]").forEach((button) =>
      button.classList.toggle("active", button.getAttribute("data-style-section") === section));

    if (section === "foundation") {
      // The page guide already says what these cards are for; a standing
      // intro paragraph would be a second purpose sentence. The provenance
      // note folds into the last card instead of standing alone.
      const last = S.FOUNDATION.length - 1;
      $("foundationGuide").innerHTML = `
        <div class="foundation-list">${S.FOUNDATION.map((item, index) => `
          <article class="foundation-card"><span>${index + 1}</span><div><h3>${item.title}</h3><p>${item.detail}</p>${index === last
            ? `<p class="style-source">Modern input: pentatonic triad clusters and chord-tone targeting are a route between familiar shapes and real harmony. The goal here is musical decision-making, not copying another player’s licks.</p>`
            : ""}</div></article>`).join("")}</div>`;
      return;
    }

    const style = S.byId(state.styles.styleId);
    const beats = S.beatMap(style);
    // Answer first: pick a pulse, see the grouped beats, act. The "Map next"
    // job block was the fourth restatement of "then open Song Map"; the
    // button below the strip is that instruction in its actionable form.
    $("styleExplorer").innerHTML = `
      <div class="style-list" aria-label="Greek style maps">${S.STYLES.map((item) =>
        `<button class="style-choice${item.id === style.id ? " active" : ""}" data-style-id="${item.id}"><b>${item.title}</b><span>${item.greek} · ${item.meter}</span></button>`
      ).join("")}</div>
      <article class="style-detail">
        <div class="style-detail-head"><div><h3>${style.title} <i>${style.greek}</i> <span class="style-meter">${style.meter}</span></h3></div><strong>${style.pulse}</strong></div>
        <div class="pulse-strip" aria-label="${style.title} pulse: ${style.pulse}">${beats.map((beat) =>
          `<span class="pulse-beat${beat.first ? " group-start" : ""}" data-group="${beat.group}"><b>${beat.beat}</b>${beat.first ? `<i>${beat.size}</i>` : ""}</span>`
        ).join("")}</div>
        <div class="style-actions">
          <button id="btnOpenSongMap" class="mini primary-mini">Open Song Map: choose the dromos</button>
          <button id="btnUseStyleGroove" class="mini">${state.groove.styleId === style.id ? "✓ Selected in Practice Ensemble" : "Use this pulse in Practice Ensemble"}</button>
        </div>
        <p>${style.character}</p>
        <div class="style-jobs">
          <p><span>Comp first:</span> ${style.comp}</p>
          <p><span>Phrase job:</span> ${style.phrase}</p>
        </div>
      </article>`;
    $("styleExplorer").querySelectorAll("[data-style-id]").forEach((button) => {
      button.onclick = () => { state.styles.styleId = button.getAttribute("data-style-id"); renderStyles(); };
    });
    $("btnUseStyleGroove").onclick = () => selectGrooveStyle(style.id);
    $("btnOpenSongMap").onclick = () => setView("prog");
  }

  function setStyleSection(section) {
    state.styles.section = section;
    renderStyles();
    renderPageGuide();
  }

  // ====================== TACTICAL EXAMPLE INDEX ======================
  // Named-source claims and app-authored drills remain visibly separate.
  // A source can support the observed technique without implying that the
  // generated notes below are a transcription of a player's recorded phrase.
  function tacticalContext() {
    const style = S.byId(state.groove.styleId);
    return {
      tonic: state.tonic,
      modeId: state.modeId,
      progId: state.progId,
      instrument: window.Tuning.current().name,
      pulse: `${style.title} · ${style.meter} · ${style.pulse}`
    };
  }

  function openTacticalExample(id) {
    if (!TE) return;
    const template = TE.byId(id);
    if (!template) return;
    if (template.modeGate && !template.modeGate.includes(state.modeId)) {
      state.modeId = state.modeId === "minor" && template.modeGate.includes("harmonicMinor")
        ? "harmonicMinor" : template.modeGate[0];
      state.progId = M.PROGRESSIONS[state.modeId][0].id;
      state.progStep = 0;
      persistPreferences();
    }
    state.examples.selectedId = template.id;
    setView("examples");
  }

  function useTacticalExample(example) {
    if (!example) return;
    if (example.toolId && TK) {
      const tool = TK.byId(example.toolId);
      if (!tool) return;
      state.solo.section = "targets";
      state.solo.toolkit.pillar = tool.pillar;
      state.solo.toolkit.toolId = tool.id;
      state.solo.toolkit.phase = 0;
      applyToolChoreo();
      setView("solo");
      // The player arrived FOR this tool: surface the folded toolkit.
      const fold = $("soloToolkitFold");
      if (fold) fold.open = true;
      return;
    }
    // Pennanen's tactile comparison belongs in the dedicated Picking Lab,
    // where horizontal and tiered versions are shown on the selected tuning.
    state.picking.exerciseId = "tactile-ab";
    setView("picking");
  }

  let tacticalPlaybackRequest = 0;
  function playTacticalExample(example) {
    if (!example || !example.notes.length) return;
    stopPlay();
    const request = ++tacticalPlaybackRequest;
    AU.prepareStudioPiano().then((ready) => {
      if (request !== tacticalPlaybackRequest || state.view !== "examples" || state.examples.selectedId !== example.id) return;
      AU.playSequence(example.notes, 0.34, undefined, ready ? "studio" : "piano");
    });
  }

  function tacticalInstrumentRoute(notes) {
    const tuning = window.Tuning.current();
    const maxFret = Math.min(15, tuning.frets);
    let previous = null;
    return notes.slice(0, 8).map((note) => {
      const candidates = [];
      tuning.open.forEach((openMidi, stringIndex) => {
        for (let fret = 0; fret <= maxFret; fret++) {
          if (((openMidi + fret) % 12 + 12) % 12 === note.pc) candidates.push({ stringIndex, fret });
        }
      });
      candidates.sort((left, right) => {
        const leftCost = previous
          ? Math.abs(left.fret - previous.fret) + Math.abs(left.stringIndex - previous.stringIndex) * 1.7
          : Math.abs(left.fret - 5) - left.stringIndex * 0.35;
        const rightCost = previous
          ? Math.abs(right.fret - previous.fret) + Math.abs(right.stringIndex - previous.stringIndex) * 1.7
          : Math.abs(right.fret - 5) - right.stringIndex * 0.35;
        return leftCost - rightCost || right.stringIndex - left.stringIndex || left.fret - right.fret;
      });
      previous = candidates[0] || previous;
      return previous ? { note, stringIndex: previous.stringIndex, fret: previous.fret, course: tuning.names[previous.stringIndex] } : null;
    }).filter(Boolean);
  }

  // Redesign PR 15 (blueprint 2.13): the example article leads - its numbered
  // steps and "Hear the note path" are the answer. One grouped picker replaces
  // the category filter plus the parallel index list (17 controls -> 1), key
  // and dromos live in the single Setup fold, and the evidence, the source and
  // the compact route fold into the article's own details. Both folds keep
  // their open state across re-renders, because the controls that trigger a
  // re-render live inside them.
  let examplesSetupOpen = false;
  let examplesEvidenceOpen = false;

  function renderTacticalExamples() {
    const root = $("tacticalExamples");
    if (!root || !TE) return;
    const ctx = tacticalContext();
    const built = new Map(TE.available(ctx).map((example) => [example.id, example]));
    let selected = built.get(state.examples.selectedId);
    if (!selected) {
      selected = built.values().next().value;
      if (selected) state.examples.selectedId = selected.id;
    }
    const tuning = window.Tuning.current();
    const courseWord = tuning.open.length === 6 ? "string" : "course";
    const instrumentRoute = selected ? tacticalInstrumentRoute(selected.notes) : [];
    const modeName = (id) => (M.MODES[id] ? M.MODES[id].name : id);
    const gateNote = (template) => ` · needs ${template.modeGate.map(modeName).join(" or ")}`;
    const picker = TE.CATEGORIES.map((category) => {
      const items = TE.TEMPLATES.filter((template) => template.category === category.id);
      if (!items.length) return "";
      return `<optgroup label="${escapeHtml(category.name)} · ${escapeHtml(category.question)}">${items.map((template) => {
        const ready = built.has(template.id);
        return `<option value="${escapeHtml(template.id)}"${selected && template.id === selected.id ? " selected" : ""}${ready ? "" : " disabled"}>${escapeHtml(template.title)} · ${escapeHtml(template.figure)}${ready ? "" : escapeHtml(gateNote(template))}</option>`;
      }).join("")}</optgroup>`;
    }).join("");
    root.innerHTML = `<div class="examples-head">
      <label class="examples-picker" for="examplePick"><span class="visually-hidden">Example</span>
        <select id="examplePick">${picker}</select>
      </label>
      <details class="examples-setup"${examplesSetupOpen ? " open" : ""}>
        <summary>Setup · ${escapeHtml(state.tonic)} ${escapeHtml(modeName(state.modeId))}</summary>
        <div class="examples-setup-body">
          <label for="examplesTonicSel">Key<select id="examplesTonicSel">${M.TONICS.map((tonic) => `<option value="${escapeHtml(tonic)}"${tonic === state.tonic ? " selected" : ""}>${escapeHtml(tonic)}</option>`).join("")}</select></label>
          <div class="seg seg-5" aria-label="Scale or dromos">${M.MODE_ORDER.map((modeId) => `<button data-example-mode="${modeId}" class="${modeId === state.modeId ? "active" : ""}">${escapeHtml(modeName(modeId))}</button>`).join("")}</div>
        </div>
      </details></div>
      ${selected ? `<article class="example-detail">
        <p class="example-setup"><b>${escapeHtml(selected.setup)}</b><span>${escapeHtml(selected.noteLine)}</span></p>
        <div class="example-do">
          <button class="example-hear" data-example-hear="${escapeHtml(selected.id)}">♪ Hear the note path</button>
          <button class="mini" data-example-stop>■ Stop</button>
          <button class="mini" data-example-practise="${escapeHtml(selected.id)}">Open in ${selected.toolId ? "Solo Toolkit" : "Picking Path"}</button>
        </div>
        <ol class="example-steps">${selected.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
        <p class="example-check"><b>Listen for:</b> ${escapeHtml(selected.listen)}</p>
        <p class="example-check"><b>Pass when:</b> ${escapeHtml(selected.pass)}</p>
        <details class="example-evidence"${examplesEvidenceOpen ? " open" : ""}>
          <summary>Source · ${escapeHtml(selected.source.name)}</summary>
          <div class="example-evidence-body">
            <p>${escapeHtml(selected.evidence)}</p>
            ${selected.source.href
              ? `<a href="${escapeHtml(selected.source.href)}" target="_blank" rel="noopener noreferrer">Open source · ${escapeHtml(selected.source.name)}</a>`
              : `<small>${escapeHtml(selected.source.name)}</small>`}
            <div class="example-route">
              <span>One compact starting route</span>
              <div>${instrumentRoute.map((placement) => `<b><i>${escapeHtml(placement.note.name)}</i><small>${escapeHtml(placement.course)} ${courseWord} · fret ${placement.fret}</small></b>`).join("")}</div>
              <p>First ${instrumentRoute.length} note${instrumentRoute.length === 1 ? "" : "s"} only, kept at fret 15 or lower. This is one practical start—not the only fingering.</p>
            </div>
            <p class="example-boundary"><b>Evidence boundary:</b> ${escapeHtml(selected.boundary)}</p>
          </div>
        </details>
      </article>` : `<div class="empty-state"><b>No example fits ${escapeHtml(state.tonic)} ${escapeHtml(modeName(state.modeId))}</b><span>Open Setup and choose another dromos.</span></div>`}
`;
    const setupFold = root.querySelector(".examples-setup");
    if (setupFold) setupFold.addEventListener("toggle", () => { examplesSetupOpen = setupFold.open; });
    const evidenceFold = root.querySelector(".example-evidence");
    if (evidenceFold) evidenceFold.addEventListener("toggle", () => { examplesEvidenceOpen = evidenceFold.open; });
    $("examplePick").onchange = (event) => {
      state.examples.selectedId = event.target.value;
      renderTacticalExamples();
      $("examplePick").focus();
    };
    $("examplesTonicSel").onchange = (event) => {
      stopPlay(); state.tonic = event.target.value; state.progId = M.PROGRESSIONS[state.modeId][0].id; state.progStep = 0;
      persistPreferences(); renderTacticalExamples(); renderPageGuide();
      $("examplesTonicSel").focus();
    };
    root.querySelectorAll("[data-example-mode]").forEach((button) => button.onclick = () => {
      const modeId = button.getAttribute("data-example-mode");
      stopPlay(); state.modeId = modeId; state.progId = M.PROGRESSIONS[state.modeId][0].id; state.progStep = 0;
      persistPreferences(); renderTacticalExamples(); renderPageGuide();
      root.querySelector(`[data-example-mode="${modeId}"]`)?.focus();
    });
    root.querySelector("[data-example-hear]")?.addEventListener("click", () => playTacticalExample(selected));
    root.querySelector("[data-example-stop]")?.addEventListener("click", stopPlay);
    root.querySelector("[data-example-practise]")?.addEventListener("click", () => useTacticalExample(selected));
  }

  // ============================ ANALYZER ================================
  function syncAnalysisControls() {
    $("analysisTonic").value = state.analysis.tonic;
    document.querySelectorAll("[data-analysis-mode]").forEach((button) =>
      button.classList.toggle("active", button.getAttribute("data-analysis-mode") === state.analysis.modeId));
  }

  function analysisContext() {
    return { tonic: state.analysis.tonic, modeId: state.analysis.modeId };
  }

  function renderStudyStarters() {
    if (!U || !$("studyStarters")) return;
    // One row of chips; each chip's focus + authorised source live in its title.
    $("studyStarters").innerHTML = `<span class="analysis-label">Try:</span>${U.STUDIES.map((study) =>
      `<button class="study-chip${study.id === state.analysis.studyId ? " active" : ""}" data-study-id="${escapeHtml(study.id)}" title="${escapeHtml(study.style + " · " + study.focus + " (" + study.source + ")")}">${escapeHtml(study.title)}</button>`
    ).join("")}`;
    $("studyStarters").querySelectorAll("[data-study-id]").forEach((button) => {
      button.onclick = () => {
        const study = U.byId(button.getAttribute("data-study-id"));
        state.analysis.tonic = study.tonic;
        state.analysis.modeId = study.modeId;
        state.analysis.studyId = study.id;
        state.analysis.selected = 0;
        $("analysisChords").value = study.chords;
        $("analysisLine").value = "";
        syncAnalysisControls(); renderAnalyzer();
      };
    });
  }

  function setScoreImportStatus(message, tone) {
    state.analysis.importStatus = { message: message || "", tone: tone || "" };
    const status = $("scoreImportStatus");
    if (!status) return;
    status.textContent = state.analysis.importStatus.message;
    status.className = "score-import-status" + (state.analysis.importStatus.tone ? " " + state.analysis.importStatus.tone : "");
  }

  function colourGroup(role) {
    if (role === "R") return "root";
    if (role === "3" || role === "♭3") return "third";
    if (role === "5" || role === "♭5" || role === "♯5") return "fifth";
    return "seventh";
  }

  function analysisVoicing(record) {
    return record.tones.map((tone) => ({
      pc: tone.pc, name: tone.name, role: tone.role, roleLabel: tone.role, colorGroup: colourGroup(tone.role)
    }));
  }

  function tabForGrip(grip) {
    const tuning = window.Tuning.current();
    if (!grip) return "No compact grip found in the displayed range.";
    const placements = new Map(grip.placements.map((placement) => [placement.stringIndex, placement]));
    const lines = [];
    for (let stringIndex = tuning.open.length - 1; stringIndex >= 0; stringIndex--) {
      const placement = placements.get(stringIndex);
      lines.push(tuning.names[stringIndex].padEnd(2, " ") + "|" + (placement ? "--" + String(placement.fret).padStart(2, "-") + "--" : "------"));
    }
    return lines.join("\n");
  }

  function renderAnalysisInstrument(result) {
    const holder = $("analysisInstrument");
    if (!holder) return;
    if (!result.records.length) { holder.innerHTML = ""; return; }
    state.analysis.selected = Math.max(0, Math.min(state.analysis.selected, result.records.length - 1));
    const record = result.records[state.analysis.selected];
    const grip = FB.findGrip(analysisVoicing(record), state.position);
    const location = grip ? (grip.lowFret === 0 ? "open / first position" : "around fret " + grip.lowFret) + " · " + grip.span + "-fret span" : null;
    // The position button is a soft preference in findGrip, so say "near",
    // never "Auto-selected", once the player has pinned one.
    const chosen = !location ? "No compact shape in this range"
      : state.position == null ? "Auto-selected " + location
        : "Near pinned position " + state.position + " · " + location;
    holder.innerHTML = `<section class="instrument-answer"><div><span>Instrument map</span><h3>${escapeHtml(record.chord.raw)} on ${escapeHtml(window.Tuning.current().name)}</h3><p>${escapeHtml(chosen)}. Rings mark the strong arrival tones.</p></div><div class="analysis-fretboard-wrap"><svg id="analysisFretboard" role="img" aria-label="${escapeHtml(record.chord.raw)} chord chart"></svg></div><div class="analysis-tab"><b>Playable tab · ${window.Tuning.isMonotonic() ? "high to low" : "1st course to 4th"}</b><pre>${escapeHtml(tabForGrip(grip))}</pre><p>Strong targets: ${record.strong.map((tone) => escapeHtml(tone.name + " (" + tone.role + ")")).join(" · ")}</p></div></section>`;
    if (!grip) return;
    FB.render($("analysisFretboard"), {
      grip,
      ghosts: false,
      labelMode: state.labelMode,
      lefty: state.lefty,
      targetPcs: record.strong.map((tone) => tone.pc)
    });
  }

  function renderAnalyzer() {
    renderStudyStarters();
    const result = A.analyzeProgression($("analysisChords").value, analysisContext());
    const concepts = result.concepts.length
      ? `<div class="analysis-concepts">${result.concepts.map((concept) =>
        `<article class="analysis-concept"><span>${escapeHtml(concept.chord)}</span><div><b>${escapeHtml(concept.title)}</b><p>${escapeHtml(concept.detail)}</p></div></article>`
      ).join("")}</div>`
      : "";
    const map = result.records.length
      ? `<div class="analysis-map">${result.records.map((record, index) =>
        `<button class="analysis-chord${index === state.analysis.selected ? " active" : ""}" data-analysis-chord="${index}"><span class="analysis-function">${escapeHtml(record.label)}</span><b>${escapeHtml(record.chord.raw)}</b>
          <p>${record.strong.map((tone) => escapeHtml(tone.name + " (" + tone.role + ")")).join(" · ")}</p></button>`
      ).join("")}</div>`
      : "";
    const linePlan = result.linePlan.length
      ? `<div class="analysis-plan">${result.linePlan.map((step) =>
        `<article><b>Over ${escapeHtml(step.chord)}</b><span>Land now: ${escapeHtml(step.now)}</span><span>Hear next: ${escapeHtml(step.arriving)}</span></article>`
      ).join("")}</div>`
      : "";
    const lineText = $("analysisLine").value.trim();
    if ($("analysisLineHelp")) $("analysisLineHelp").classList.toggle("hidden", !lineText && document.activeElement !== $("analysisLine"));
    const line = lineText ? A.analyzeLine(lineText, analysisContext()) : null;
    const lineResult = line && line.segments.length
      ? `<section class="analysis-line"><h3>Line annotation</h3><p>${escapeHtml(line.summary)}</p>${line.segments.map((segment) =>
        `<div class="line-segment"><b>${escapeHtml(segment.chord)}</b>${segment.notes.map((note) =>
          `<span class="line-note ${note.kind}">${escapeHtml(note.name)}<i>${escapeHtml(note.role)}</i></span>`
        ).join("")}</div>`
      ).join("")}</section>`
      : lineText ? `<section class="analysis-line"><h3>Line annotation</h3><p>Use the form <b>Chord: notes | Chord: notes</b> so the app can explain each note against the harmony.</p></section>` : "";

    // Answer and chord map first, the fretboard directly under them; the
    // longer explanations land after the instrument in #analysisDetail.
    $("analysisResult").innerHTML = `
      <section class="analysis-answer"><span>Answer first</span><h3>${escapeHtml(result.summary)}</h3></section>
      ${map}`;
    $("analysisDetail").innerHTML = [
      concepts ? `<section class="analysis-section"><h3>What is happening</h3>${concepts}</section>` : "",
      linePlan ? `<section class="analysis-section"><h3>Solo plan</h3>${linePlan}</section>` : "",
      lineResult
    ].filter(Boolean).join("");
    $("analysisResult").querySelectorAll("[data-analysis-chord]").forEach((button) => {
      button.onclick = () => { state.analysis.selected = +button.getAttribute("data-analysis-chord"); renderAnalyzer(); };
    });
    renderAnalysisInstrument(result);
  }

  function renderConcepts() {
    const shelf = (items) => items.map((item) =>
      `<a href="${escapeHtml(item.href)}" target="_blank" rel="noopener noreferrer"><b>${escapeHtml(item.title)}</b><span>${escapeHtml(item.focus)}</span><i><strong>App use:</strong> ${escapeHtml(item.use)}</i></a>`
    ).join("");
    $("conceptPyramid").innerHTML = `
      <section class="concept-apex"><h2>Make a phrase that reveals the song, sits in the pulse, and sounds like you.</h2><p>Work top-down: first the musical conclusion, then four non-overlapping causes. Do not solve a rhythm problem with a new scale, or a target-note problem with more speed.</p></section>
      <div class="concept-layers">${A.PYRAMID.map((item) => `
        <article class="concept-layer concept-${item.id}"><div><span>${escapeHtml(item.title)}</span><h3>${escapeHtml(item.question)}</h3></div><p>${escapeHtml(item.why)}</p><p class="concept-greek"><b>Greek/Balkan lens:</b> ${item.id === "time" ? "Feel the additive group first: 9/4, 7/8, 5/8, or the song’s actual dance pulse, not a generic click." : item.id === "map" ? "Treat dromos as directional melodic behaviour plus harmony; a scale name by itself is not the whole map." : item.id === "line" ? "Use local triads and tetrachord/seira ideas to connect arrivals, rather than importing unrelated licks." : "Let bouzouki, guitar, or laouto articulation serve the vocal line and accompaniment role; ornament follows function."}</p><p class="concept-drill"><b>One drill:</b> ${escapeHtml(item.drill)}</p></article>`).join("")}</div>
      `;
    $("conceptShelf").innerHTML = `<section class="reference-shelf"><div><span>Research shelf</span><h2>Bouzouki methods inform the curriculum without reproducing them.</h2><p>Use a source you own alongside the app: analyse its form, identify the map, choose targets, then test the answer in the correct pulse.</p></div><h3>Vangelis Trigas · verified course and material families</h3><div class="reference-list">${R ? shelf(R.TRIGAS) : ""}</div><h3>Other strong Greek bouzouki references</h3><div class="reference-list">${R ? shelf(R.OTHER) : ""}</div><h3>Community learning index · verify rights at the original source</h3><div class="reference-list">${R ? shelf(R.COMMUNITY) : ""}</div></section>`;
    if (teachersUi) { teachersUi.setProfile(PP ? PP.active().id : null); teachersUi.leave(); teachersUi.render(); }
  }
  // A note's scale as the player knows it: a library scale's short name, a
  // saved board's own name, "" when that board is no longer saved.
  function noteScaleName(id) {
    const XM = window.ExplorerModel;
    if (/^my:/.test(String(id))) {
      if (!XM || !PP) return "";
      const saved = XM.cleanPrefs(PP.active().preferences.explore).saved || [];
      const hit = saved.find((x) => "my:" + x.id === id);
      return hit ? hit.name : "";
    }
    return window.ScaleLibrary && window.ScaleLibrary.get(id) && SH ? SH.scaleName(id) : "";
  }
  // A teacher's note names a dromos: the Fretboard page on that scale, in the current key.
  function openScaleOnFretboard(id) {
    const host = chordsHost();
    if (!host.setScale(id)) return;
    if (window.ScalePicker) window.ScalePicker.clearTrail();
    focusAfterView = ["exploreScaleBtn", "exploreTitle"];
    setView("explore");
  }
  // A link to the teachers' notes. "#concepts?topic=chords" opens Concepts
  // there; a bare "#concepts" opens it at the top. A broken address opens
  // Concepts and nothing else.
  function readTeachersHash() {
    let asked = null;
    try { asked = SH ? SH.parseHash(location.hash) : null; } catch (error) { asked = /^#concepts/.test(location.hash) ? { topic: "" } : null; }
    if (!asked) return false;
    teachersTopic = asked.topic || null;
    teachersMine = asked.notes === "mine" && !teachersTopic;
    if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
    return true;
  }
  // The Chords page's link to the teachers on a topic: one history entry, so
  // the browser's Back returns to the page it came from in one press.
  function openTeachersTopic(topic) {
    teachersTopic = topic || null;
    if (history.pushState && history.replaceState) {
      history.replaceState(Object.assign({}, history.state, { dromosView: state.view }), "");
      history.pushState({ dromosView: "concepts", topic: topic || "" }, "", location.pathname + location.search);
    }
    setView("concepts");
  }
  function focusFirst(ids) {
    for (const id of ids) {
      const el = $(id);
      if (!el || !el.getClientRects().length) continue;
      if (!el.matches("a[href], button, input, select, textarea, [tabindex]")) el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
      return;
    }
  }

  // =========================== PRACTICE COACH ===========================
  function coachContext() {
    return {
      view: state.view,
      tonic: state.tonic,
      modeId: state.modeId,
      progressionId: state.progId,
      progressionStep: state.progStep,
      tuningId: window.Tuning.currentId(),
      soloSection: state.solo.section,
      styleId: state.styles.styleId,
      studyId: state.analysis.studyId,
      bpm: state.bpm,
      analysisChords: $("analysisChords") ? $("analysisChords").value : "",
      analysisLine: $("analysisLine") ? $("analysisLine").value : "",
      chords: state.view === "chords" && CX && CX.context ? CX.context() : null
    };
  }

  function useCoachAction(action) {
    if (!action || typeof action !== "object") return;
    if (action.kind === "navigate") { setView(action.view); return; }
    if (action.kind === "song_map") {
      state.tonic = action.tonic; state.modeId = action.modeId; state.progId = action.progressionId; state.progStep = 0;
      setView("prog"); return;
    }
    if (action.kind === "study") {
      const study = U.byId(action.studyId);
      state.analysis.tonic = study.tonic; state.analysis.modeId = study.modeId; state.analysis.studyId = study.id; state.analysis.selected = 0;
      $("analysisChords").value = study.chords; $("analysisLine").value = "";
      setView("analyze"); return;
    }
    if (action.kind === "style") {
      state.styles.section = action.section;
      if (action.styleId) state.styles.styleId = action.styleId;
      setView("styles"); return;
    }
    if (action.kind === "solo_lab") {
      state.solo.section = action.section;
      setView("solo"); return;
    }
    if (action.kind === "analyzer") {
      state.analysis.tonic = action.tonic; state.analysis.modeId = action.modeId; state.analysis.studyId = null; state.analysis.selected = 0;
      $("analysisChords").value = action.chords; $("analysisLine").value = action.line || "";
      setView("analyze");
    }
  }

  // =========================== EAR TRAINER ===============================
  function earTonicNote() {
    const pc = M.parseName(state.ear.tonic).pc;
    const midi = 50 + pc;
    return { freq: 440 * Math.pow(2, (midi - 69) / 12) };
  }

  function earAudioStatus(message, stateName) {
    const status = $("earAudioStatus");
    if (!status) return;
    status.textContent = message;
    status.className = `ear-audio-status${stateName ? ` ${stateName}` : ""}`;
  }

  async function playEarTonic() {
    stopPlay();
    earAudioStatus(AU.studioStatus() === "ready" ? `Playing ${state.ear.tonic} home pitch` : "Loading the sampled studio piano…", "playing");
    const played = await AU.playReferenceChord([earTonicNote()], "block");
    if (played) earAudioStatus(`Home pitch: ${state.ear.tonic} · sampled studio piano · Stop anytime`, "playing");
  }

  // ONE home control with two states (blueprint 2.5): the colour drill always
  // names a training home, the map drill may hide it ("random" = train blind).
  function earHomeValue() {
    return state.ear.drill === "map" ? state.ear.map.homePreset : state.ear.tonic;
  }

  function renderEarHome() {
    const select = $("earHomeSel");
    if (!select) return;
    const isMap = state.ear.drill === "map";
    const value = earHomeValue();
    const blind = isMap && value === "random";
    select.innerHTML = (isMap ? `<option value="random">Blind: the app hides the home</option>` : "")
      + M.TONICS.map((tonic) => `<option value="${tonic}">${tonic}${isMap ? ": known home" : ""}</option>`).join("");
    select.value = value;
    $("btnEarHome").disabled = blind;
    $("btnEarHome").textContent = blind ? "Home hidden · training blind"
      : isMap ? `♪ Hear ${value} home chord` : `♪ Hear ${value}`;
    $("earHomeNote").textContent = blind
      ? "Blind: the home is part of the question, so nothing here plays it before you answer."
      : isMap ? `Known home ${value}: the map is built on it, and you can re-hear its home chord at any time.`
        : `Known home ${value}: the cadence is built on it, so you are naming colour, not absolute pitch.`;
  }

  function renderColourChoices() {
    document.querySelectorAll("[data-guess]").forEach((button) => {
      const id = button.getAttribute("data-guess");
      button.className = "guess-btn";
      button.disabled = state.ear.locked;
      if (!state.ear.locked && id === state.ear.guess) button.classList.add("selected");
      if (state.ear.locked && id === state.ear.answer) button.classList.add("right");
      else if (state.ear.locked && id === state.ear.guess) button.classList.add("wrong");
    });
    $("btnEarHint").disabled = state.ear.locked;
    $("btnEarCheck").disabled = state.ear.locked;
  }

  function newEarQuestion() {
    stopPlay();
    const ids = E ? E.FAMILY_ORDER : M.MODE_ORDER;
    // avoid repeating the same answer twice running
    let pick;
    do { pick = ids[Math.floor(Math.random() * ids.length)]; }
    while (ids.length > 1 && pick === state.ear.answer);
    state.ear.answer = pick;
    state.ear.guess = null;
    state.ear.hintLevel = 0;
    state.ear.locked = false;
    $("earReveal").classList.add("hidden");
    $("earReveal").innerHTML = "";
    $("btnEarNew").textContent = "▶ Next question";
    $("earFeedback").className = "ear-feedback";
    $("earFeedback").textContent = `Training home ${state.ear.tonic}. The cadence plays twice. Choose one colour family, ask for a hint if you need one, then Check + reveal.`;
    renderColourChoices();
    renderEarHome();
    playEarPrompt();
    renderEarScore();
  }

  // Changing the home invalidates the sounding question. Clear it back to the
  // idle state instead of firing a fresh cadence the player never asked for.
  function resetEarQuestion() {
    stopPlay();
    state.ear.answer = null;
    state.ear.guess = null;
    state.ear.hintLevel = 0;
    state.ear.locked = false;
    $("earReveal").classList.add("hidden");
    $("earReveal").innerHTML = "";
    $("btnEarNew").textContent = "▶ Start question";
    $("earFeedback").className = "ear-feedback";
    $("earFeedback").textContent = `Training home ${state.ear.tonic}. Press ▶ Start question when you are ready; the cadence then plays twice.`;
    renderColourChoices();
    renderEarScore();
  }

  async function playEarPrompt() {
    stopPlay();
    const id = state.ear.answer;
    if (!id) return;
    const prog = M.PROGRESSIONS[id][0];
    const { chords } = M.buildProgression(state.ear.tonic, id, prog.id);
    earAudioStatus(AU.studioStatus() === "ready" ? "Playing the cadence twice…" : "Loading the sampled studio piano…", "playing");
    const played = await AU.playProgressionPrompt(chords, state.bpm, "studio");
    if (played && id === state.ear.answer) earAudioStatus("Cadence playing twice · chords only · Stop anytime", "playing");
  }

  function selectColourGuess(guess) {
    if (state.ear.locked) return;
    state.ear.guess = guess;
    const label = E ? E.choicePrompt(guess) : `Test ${M.MODES[guess].name} against the home.`;
    $("earFeedback").className = "ear-feedback";
    $("earFeedback").textContent = label + " When you are ready, use Check + reveal.";
    renderColourChoices();
  }

  function hintColour() {
    if (!state.ear.answer || state.ear.locked) return;
    state.ear.hintLevel = Math.min(2, state.ear.hintLevel + 1);
    $("earFeedback").className = "ear-feedback";
    $("earFeedback").textContent = E ? E.hint({ tonic: state.ear.tonic, modeId: state.ear.answer, progressionId: M.PROGRESSIONS[state.ear.answer][0].id }, state.ear.hintLevel) : "Sing the home, then compare its characteristic degrees.";
  }

  function checkColourGuess() {
    if (state.ear.locked || !state.ear.guess) {
      if (!state.ear.locked) $("earFeedback").textContent = "Choose the colour family you hear first. Selection is reversible until you press Check + reveal.";
      return;
    }
    state.ear.locked = true;
    const correct = state.ear.guess === state.ear.answer;
    state.ear.total++;
    if (correct) {
      state.ear.score++; state.ear.streak++;
      state.ear.best = Math.max(state.ear.best, state.ear.streak);
    } else { state.ear.streak = 0; }

    if (PP) PP.recordProgress({ kind: "ear", drill: "colour", correct });
    if (C) C.track("ear_answered", { result: correct ? "correct" : "incorrect" }, coachContext(), false);
    renderPlayerProfiles(false);

    renderColourChoices();
    const answer = { tonic: state.ear.tonic, modeId: state.ear.answer, progressionId: M.PROGRESSIONS[state.ear.answer][0].id };
    const detail = E ? E.explanation(answer) : { label: M.MODES[state.ear.answer].name, signature: "signature tones", scale: "" };
    const built = M.buildProgression(answer.tonic, answer.modeId, answer.progressionId);
    const fb = $("earFeedback");
    fb.className = "ear-feedback " + (correct ? "ok" : "no");
    fb.innerHTML = (correct ? "✓ Correct: " : "✗ It was ") +
      `<b>${detail.label}</b> (${detail.category || "map"}). Signature: <b>${detail.signature}</b>. Scale: <b>${detail.scale}</b>.`;
    renderEarReveal("earReveal", answer, built, {
      summary: `You chose ${M.MODES[state.ear.guess].name}; the played answer was ${detail.label}.`,
      progression: detail.progression,
      why: detail.why
    });
    renderEarScore();
  }

  function renderEarReveal(rootId, answer, built, copy) {
    const root = $(rootId);
    const scale = M.scaleOf(answer.tonic, answer.modeId);
    root.classList.remove("hidden");
    root.innerHTML = `<header><span>Exactly what played</span><h3>${escapeHtml(E ? E.answerLabel(answer) : `${answer.tonic} ${M.MODES[answer.modeId].name}`)}</h3><p>${escapeHtml(copy.summary)}</p></header>
      <div class="ear-reveal-context"><span><b>Scale</b>${scale.map((note) => `${escapeHtml(note.name)} <i>${escapeHtml(note.degree)}</i>`).join(" · ")}</span><span><b>Boxes</b>${escapeHtml(copy.progression || built.prog.label)}</span></div>
      <div class="ear-played-chords">${built.chords.map((chord, index) => `<button data-ear-reveal-chord="${index}" aria-label="Play chord ${index + 1}: ${escapeHtml(chord.degreeLabel)} ${escapeHtml(chord.symbol)}"><span>${index + 1} · ${escapeHtml(chord.degreeLabel)}</span><b>${escapeHtml(chord.symbol)}</b><small>${chord.notes.map((note) => `${escapeHtml(note.name)} (${escapeHtml(note.roleLabel)})`).join(" · ")}</small><em>♪ hear this chord</em></button>`).join('<i aria-hidden="true">→</i>')}</div>
      <p class="ear-reveal-why"><b>Why it belongs:</b> ${escapeHtml(copy.why || "The chord tones and scale collection agree with the named map.")}</p>
      <div class="ear-reveal-actions"><button data-ear-reveal-replay>↻ Replay this exact sequence</button><button data-ear-reveal-map>Open it in Song Map</button></div>`;
    root.querySelectorAll("[data-ear-reveal-chord]").forEach((button) => button.onclick = () => {
      stopPlay();
      const chord = built.chords[+button.getAttribute("data-ear-reveal-chord")];
      earAudioStatus(`Playing ${chord.degreeLabel} · ${chord.symbol} · Stop anytime`, "playing");
      AU.playReferenceChord(chord.notes, "block");
    });
    root.querySelector("[data-ear-reveal-replay]").onclick = () => {
      stopPlay();
      earAudioStatus("Replaying the exact revealed sequence twice…", "playing");
      AU.playProgressionPrompt(built.chords, state.bpm, "studio");
    };
    root.querySelector("[data-ear-reveal-map]").onclick = () => {
      state.tonic = answer.tonic; state.modeId = answer.modeId; state.progId = answer.progressionId; state.progStep = 0; setView("prog");
    };
  }

  function earMapLabel(answer) {
    return E ? E.answerLabel(answer) : answer.tonic + " " + M.MODES[answer.modeId].name;
  }

  function selectEarMapChoices(answer) {
    const candidates = M.TONICS.filter((tonic) => tonic !== answer.tonic);
    const picked = [answer.tonic];
    while (picked.length < 4 && candidates.length) {
      picked.push(candidates.splice(Math.floor(Math.random() * candidates.length), 1)[0]);
    }
    return picked.sort(() => Math.random() - 0.5);
  }

  function newEarMap() { prepareEarMap(true); }

  // Opening the tab (or changing the home) must never make sound: the drill is
  // armed silently and only the player's Start press plays the map.
  function prepareEarMap(play) {
    stopPlay();
    const map = state.ear.map;
    const ids = E ? E.FAMILY_ORDER : M.MODE_ORDER;
    const modeId = ids[Math.floor(Math.random() * ids.length)];
    const tonic = map.homePreset === "random"
      ? ["C", "D", "E♭", "F", "G", "A", "B♭"][Math.floor(Math.random() * 7)]
      : map.homePreset;
    const bank = E ? E.progressions(modeId) : M.PROGRESSIONS[modeId];
    const progression = bank[Math.floor(Math.random() * bank.length)];
    map.answer = { tonic, modeId, progressionId: progression.id };
    map.keyOptions = map.homePreset === "random" ? selectEarMapChoices(map.answer) : [tonic];
    map.keyGuess = map.homePreset === "random" ? null : tonic;
    map.familyGuess = null; map.progressionGuess = null; map.hintLevel = 0; map.locked = false;
    $("earMapReveal").classList.add("hidden");
    $("earMapReveal").innerHTML = "";
    $("btnEarMapNew").textContent = play ? "▶ Next map" : "▶ Start map";
    $("earMapFeedback").className = "ear-feedback";
    $("earMapFeedback").textContent = play
      ? (map.homePreset === "random"
        ? "Listen twice. Choose the home, then the harmonic/dromos family and its change boxes."
        : `Training home ${tonic}. Listen twice, then identify the harmonic/dromos family and its change boxes.`)
      : (map.homePreset === "random"
        ? "Press ▶ Start map when you are ready. The changes play twice and the home stays hidden until you check."
        : `Training home ${tonic}. Press ▶ Start map when you are ready; the changes then play twice.`);
    renderEarHome();
    renderEarMap();
    if (play) playEarMapPrompt();
  }

  async function playEarMapPrompt() {
    stopPlay();
    const answer = state.ear.map.answer;
    if (!answer) return;
    const { chords } = M.buildProgression(answer.tonic, answer.modeId, answer.progressionId);
    earAudioStatus(AU.studioStatus() === "ready" ? "Playing the map twice…" : "Loading the sampled studio piano…", "playing");
    const played = await AU.playProgressionPrompt(chords, state.bpm, "studio");
    if (played && answer === state.ear.map.answer) earAudioStatus("Map playing twice · Stop anytime", "playing");
  }

  async function playEarMapHome() {
    stopPlay();
    const answer = state.ear.map.answer;
    if (!answer || state.ear.map.homePreset === "random") return;
    const chord = E ? E.homeChord(answer) : M.buildProgression(answer.tonic, answer.modeId, answer.progressionId).chords.slice(-1)[0];
    earAudioStatus(AU.studioStatus() === "ready" ? `Playing ${answer.tonic} home chord` : "Loading the sampled studio piano…", "playing");
    const played = await AU.playReferenceChord(chord.notes, "block");
    if (played) earAudioStatus(`Home chord: ${chord.symbol} · Stop anytime`, "playing");
  }

  function renderEarMap() {
    const map = state.ear.map;
    if (!map.answer) return;
    $("btnEarMapHint").disabled = map.locked;
    $("btnEarMapCheck").disabled = map.locked;
    $("earKeyChoices").innerHTML = map.homePreset === "random"
      ? map.keyOptions.map((tonic) => `<button data-ear-key="${tonic}" class="${map.keyGuess === tonic ? "selected " : ""}${map.locked && tonic === map.answer.tonic ? "right" : map.locked && tonic === map.keyGuess ? "wrong" : ""}"${map.locked ? " disabled" : ""}>${tonic}</button>`).join("")
      : `<div class="ear-home-anchor"><b>${map.answer.tonic}</b><span>Known training home. Open Setup to hear it again or to train blind.</span></div>`;
    $("earFamilyChoices").innerHTML = (E ? E.families() : M.MODE_ORDER.map((id) => ({ id, label: M.MODES[id].name, signature: "signature tones" }))).map((item) =>
      `<button data-ear-family="${item.id}" class="${map.familyGuess === item.id ? "selected " : ""}${map.locked && item.id === map.answer.modeId ? "right" : map.locked && item.id === map.familyGuess ? "wrong" : ""}"${map.locked ? " disabled" : ""}><b>${item.label}</b><span>${item.signature}</span></button>`
    ).join("");
    const progressions = map.familyGuess ? (E ? E.progressions(map.familyGuess) : M.PROGRESSIONS[map.familyGuess]) : [];
    $("earProgressionChoices").innerHTML = progressions.length
      ? progressions.map((progression) => `<button data-ear-prog="${progression.id}" class="${map.progressionGuess === progression.id ? "selected " : ""}${map.locked && map.familyGuess === map.answer.modeId && progression.id === map.answer.progressionId ? "right" : map.locked && progression.id === map.progressionGuess ? "wrong" : ""}"${map.locked ? " disabled" : ""}><b>${progression.label}</b><span>${progression.chords.map((chord) => M.DEGREE_LABEL[chord[0]]).join(" → ")}</span></button>`).join("")
      : `<p class="ear-choice-empty">Choose the map family first; the progression choices will then use its own Roman-numeral language.</p>`;
    $("earKeyChoices").querySelectorAll("[data-ear-key]").forEach((button) => button.onclick = () => {
      if (map.locked) return;
      map.keyGuess = button.getAttribute("data-ear-key"); renderEarMap();
    });
    $("earFamilyChoices").querySelectorAll("[data-ear-family]").forEach((button) => button.onclick = () => {
      if (map.locked) return;
      map.familyGuess = button.getAttribute("data-ear-family"); map.progressionGuess = null; renderEarMap();
    });
    $("earProgressionChoices").querySelectorAll("[data-ear-prog]").forEach((button) => button.onclick = () => {
      if (map.locked) return;
      map.progressionGuess = button.getAttribute("data-ear-prog"); renderEarMap();
    });
  }

  function hintEarMap() {
    const map = state.ear.map;
    if (!map.answer || map.locked) return;
    map.hintLevel = Math.min(2, map.hintLevel + 1);
    $("earMapFeedback").className = "ear-feedback";
    $("earMapFeedback").textContent = E ? E.hint(map.answer, map.hintLevel) : "Find the chord that feels final, then listen for the colour note above it.";
  }

  function checkEarMap() {
    const map = state.ear.map;
    if (map.locked) return;
    if (!map.keyGuess || !map.familyGuess || !map.progressionGuess) {
      $("earMapFeedback").className = "ear-feedback";
      $("earMapFeedback").textContent = "Complete the home, family, and change-box selections. You can change any selection before checking.";
      return;
    }
    map.locked = true; map.total++;
    const rightKey = map.keyGuess === map.answer.tonic;
    const rightFamily = map.familyGuess === map.answer.modeId;
    const rightProgression = map.progressionGuess === map.answer.progressionId;
    const correct = rightKey && rightFamily && rightProgression;
    if (correct) { map.score++; map.streak++; map.best = Math.max(map.best, map.streak); }
    else map.streak = 0;
    if (PP) PP.recordProgress({ kind: "ear", drill: "map", correct });
    if (C) C.track("ear_answered", { result: correct ? "correct" : "incorrect" }, coachContext(), false);
    renderPlayerProfiles(false);
    const detail = E ? E.explanation(map.answer) : null;
    const progression = E ? E.progression(map.answer.modeId, map.answer.progressionId) : M.PROGRESSIONS[map.answer.modeId].find((item) => item.id === map.answer.progressionId);
    const built = M.buildProgression(map.answer.tonic, map.answer.modeId, map.answer.progressionId);
    const chords = built.chords;
    const feedback = $("earMapFeedback");
    feedback.className = "ear-feedback " + (correct ? "ok" : "no");
    feedback.innerHTML = (correct ? "✓ You heard the whole map. " : "✗ Check the map. ") +
      `Home/map: <b>${earMapLabel(map.answer)}</b> (${detail ? detail.category : "map"}). Scale: <b>${detail ? detail.scale : ""}</b>. Boxes: <b>${progression.label}</b> · ${chords.map((chord) => `<b>${chord.symbol}</b>`).join(" → ")}. ${detail ? detail.why : ""}`;
    renderEarReveal("earMapReveal", map.answer, built, {
      summary: `You chose ${map.keyGuess} ${M.MODES[map.familyGuess].name} · ${(E ? E.progression(map.familyGuess, map.progressionGuess) : null)?.label || map.progressionGuess}; the played map is shown below.`,
      progression: progression.label,
      why: detail ? detail.why : ""
    });
    renderEarMap(); renderEarScore();
  }

  function setEarDrill(drill) {
    stopPlay();
    state.ear.drill = drill;
    $("earColour").classList.toggle("hidden", drill !== "colour");
    $("earMap").classList.toggle("hidden", drill !== "map");
    document.querySelectorAll("[data-ear-drill]").forEach((button) =>
      button.classList.toggle("active", button.getAttribute("data-ear-drill") === drill));
    const studioState = AU.studioStatus();
    earAudioStatus(studioState === "ready"
      ? "Sampled studio piano ready · Start, replay, or stop without changing your answer"
      : studioState === "fallback"
        ? "Warm-keys fallback ready · Start, replay, or stop without changing your answer"
        : "Studio piano loads on first play · Stop always keeps your answer choices", studioState === "ready" ? "ready" : "");
    if (drill === "map" && !state.ear.map.answer) prepareEarMap(false);
    else if (drill === "map") { renderEarHome(); renderEarMap(); }
    else renderEarHome();
    renderEarScore();
    if (state.view === "ear") renderPageGuide();
  }

  // The score line answers the drill you are actually doing; the other drill's
  // totals stay one tap away instead of competing with the answer.
  function renderEarScore() {
    const e = state.ear;
    const pct = e.total ? Math.round((e.score / e.total) * 100) : 0;
    const mpct = e.map.total ? Math.round((e.map.score / e.map.total) * 100) : 0;
    const isMap = e.drill === "map";
    const line = $("earScoreLine");
    if (!line) return;
    line.innerHTML = isMap
      ? `<span>Home + changes <b>${e.map.score}</b>/${e.map.total} <i>(${mpct}%)</i></span><span>Map streak <b>${e.map.streak}</b></span>`
      : `<span>Colour ID <b>${e.score}</b>/${e.total} <i>(${pct}%)</i></span><span>Colour streak <b>${e.streak}</b></span>`;
    $("earScoreTotals").innerHTML =
      `<span>Colour ID <b>${e.score}</b>/${e.total} <i>(${pct}%)</i> · best streak <b>${e.best}</b></span>
       <span>Home + changes <b>${e.map.score}</b>/${e.map.total} <i>(${mpct}%)</i> · best streak <b>${e.map.best}</b></span>`;
  }

  // ======================= MELODY -> HARMONY ===========================
  let melodyPlaybackRequest = 0;
  let pitchStream = null;
  let pitchContext = null;
  let pitchSource = null;
  let pitchAnalyser = null;
  let pitchDetector = null;
  let pitchBuffer = null;
  let pitchFrame = 0;
  let pitchLastAt = 0;

  function resetPitchSession() {
    const sing = state.melody.sing;
    sing.history = []; sing.stableSince = 0; sing.holdMs = 0;
    sing.success = false; sing.recorded = false; sing.voicedFrames = 0;
  }

  function pitchErrorMessage(error) {
    if (!window.isSecureContext) return "Microphone access needs HTTPS (or localhost). Open the deployed Vercel app, then try again.";
    const name = error && error.name;
    if (name === "NotAllowedError" || name === "SecurityError") return "Microphone access was blocked. Allow it in this site's browser settings, then press Enable mic again.";
    if (name === "NotFoundError") return "No microphone input is available. Connect or enable an input, then try again.";
    if (name === "NotReadableError" || name === "AbortError") return "The input is busy or unavailable. Close another recording app, reconnect the interface, and try again.";
    if (name === "OverconstrainedError") return "That input is no longer available. Choose Default system input and try again.";
    return "The browser could not start this microphone. Check its site permission and the system input, then try again.";
  }

  function setSingStatus(message, kind) {
    const status = $("singStatus");
    if (!status) return;
    status.textContent = message;
    status.className = `sing-status${kind ? ` ${kind}` : ""}`;
  }

  function renderSingInputs() {
    const select = $("singInputSel");
    if (!select) return;
    const sing = state.melody.sing;
    const current = sing.deviceId;
    select.innerHTML = `<option value="">Default system input</option>${sing.inputDevices.map((device, index) =>
      `<option value="${escapeHtml(device.deviceId)}">${escapeHtml(device.label || `Microphone ${index + 1}`)}</option>`).join("")}`;
    select.value = sing.inputDevices.some((device) => device.deviceId === current) ? current : "";
    select.disabled = !sing.inputDevices.length;
  }

  function renderSingTrainer(options) {
    const settings = options || {};
    const sing = state.melody.sing;
    const prompt = state.melody.prompt;
    if ($("singTargetName")) $("singTargetName").textContent = prompt ? prompt.note.name : "–";
    if ($("singTargetRole")) $("singTargetRole").textContent = prompt
      ? `degree ${prompt.note.degree} · ${prompt.hearing.short}` : "Check the note first";
    if ($("btnSingTarget")) $("btnSingTarget").disabled = !prompt || !state.melody.revealed || sing.listening || sing.requesting;
    if ($("btnSingStart")) {
      $("btnSingStart").disabled = !prompt || !state.melody.revealed || sing.listening || sing.requesting;
      $("btnSingStart").textContent = sing.requesting ? "● Requesting…" : sing.listening ? "● Listening…" : "● Enable mic + sing";
    }
    if ($("btnSingStop")) $("btnSingStop").disabled = !sing.listening && !sing.requesting;
    renderSingInputs();
    if (!settings.preserveFeedback && $("melodySing")) {
      $("melodySing").setAttribute("data-pitch", "idle");
      $("singDetectedNote").textContent = "–";
      $("singDetectedHz").textContent = "Waiting for a clear pitch";
      $("singCents").textContent = "–";
      $("singStabilityText").textContent = "–";
      $("singHold").textContent = "0.0 s";
      $("singNeedle").style.left = "50%";
      $("singGauge").setAttribute("aria-valuenow", "0");
      $("singStabilityFill").style.width = "0%";
      $("singInstruction").textContent = "Start the mic, sing on ‘ah,’ and keep the needle near the center for one second.";
    }
  }

  async function refreshPitchInputs() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      state.melody.sing.inputDevices = devices.filter((device) => device.kind === "audioinput");
      renderSingInputs();
    } catch { /* the active track still works when device enumeration is restricted */ }
  }

  function updatePitchUi(reading, raw, summary) {
    const sing = state.melody.sing;
    const section = $("melodySing");
    if (!section) return;
    if (!reading || raw.clarity < 0.72) {
      section.setAttribute("data-pitch", "idle");
      $("singDetectedNote").textContent = "–";
      $("singDetectedHz").textContent = raw.reason === "quiet" ? "Sing a little more clearly" : "Finding one steady note…";
      $("singInstruction").textContent = "Hold one comfortable ‘ah.’ Reduce room noise and keep the mic away from the speakers.";
      $("singHold").textContent = "0.0 s";
      return;
    }

    const cents = Math.round(reading.cents);
    const target = state.melody.prompt.note.name;
    const gaugeCents = Math.max(-50, Math.min(50, reading.cents));
    section.setAttribute("data-pitch", reading.status === "close" || reading.status === "adjust" ? "voiced" : reading.status);
    $("singDetectedNote").textContent = `${reading.note.name}${reading.note.octave}`;
    $("singDetectedHz").textContent = `${raw.frequency.toFixed(1)} Hz · ${Math.round(raw.clarity * 100)}% clear`;
    $("singCents").textContent = reading.correctPitchClass ? `${cents > 0 ? "+" : ""}${cents}¢` : "wrong note";
    $("singStabilityText").textContent = `${summary.stability}%`;
    $("singHold").textContent = `${(sing.holdMs / 1000).toFixed(1)} s`;
    $("singNeedle").style.left = `${50 + gaugeCents}%`;
    $("singGauge").setAttribute("aria-valuenow", String(Math.round(gaugeCents)));
    $("singStabilityFill").style.width = `${summary.stability}%`;
    if (!reading.correctPitchClass) {
      $("singInstruction").textContent = `You are singing ${reading.note.name}; the target is ${target}. Hear the scale degree, then move ${reading.direction === "flat" ? "up" : "down"} to it.`;
    } else if (reading.status === "locked") {
      $("singInstruction").textContent = sing.success ? `Locked: ${target} is now coming from your ear, not the instrument.` : "Centered. Keep the air and vowel steady until the hold completes.";
    } else if (reading.direction === "flat") {
      $("singInstruction").textContent = "Right note, slightly flat. Support the air and let the pitch rise toward center.";
    } else {
      $("singInstruction").textContent = "Right note, slightly sharp. Relax toward the center without dropping the tone.";
    }
  }

  function recordSingResult(correct) {
    const sing = state.melody.sing;
    if (sing.recorded || !PP) return;
    PP.recordProgress({ kind: "sing", correct: !!correct });
    sing.recorded = true;
    renderPlayerProfiles(false);
    if (state.view === "progress") renderProgress();
  }

  function pitchLoop(timestamp) {
    if (!state.melody.sing.listening || !pitchAnalyser || !pitchDetector) return;
    pitchFrame = window.requestAnimationFrame(pitchLoop);
    if (timestamp - pitchLastAt < 72) return;
    pitchLastAt = timestamp;
    pitchAnalyser.getFloatTimeDomainData(pitchBuffer);
    const raw = pitchDetector.detect(pitchBuffer, pitchContext.sampleRate);
    const sing = state.melody.sing;
    const prompt = state.melody.prompt;
    if (!prompt) { stopPitchListening({ record: false, quiet: true }); return; }
    const reading = raw.frequency && raw.clarity >= 0.72 ? PL.analyzeAgainstTarget(raw.frequency, prompt.note.midi, raw.clarity) : null;
    if (!reading) {
      sing.stableSince = 0; sing.holdMs = 0;
      updatePitchUi(null, raw, PL.summarize(sing.history));
      return;
    }
    sing.voicedFrames++;
    const previousReading = sing.history[sing.history.length - 1];
    if (previousReading && previousReading.note.pc !== reading.note.pc) sing.history = [];
    sing.history.push(reading);
    if (sing.history.length > 18) sing.history.shift();
    const summary = PL.summarize(sing.history);
    if (reading.absoluteCents <= 25 && raw.clarity >= 0.78) {
      if (!sing.stableSince) sing.stableSince = timestamp;
      sing.holdMs = timestamp - sing.stableSince;
    } else {
      sing.stableSince = 0; sing.holdMs = 0;
    }
    if (!sing.success && sing.holdMs >= 1000) {
      sing.success = true;
      recordSingResult(true);
      setSingStatus(`Pitch locked · ${prompt.note.name} held in tune for one second · saved to ${PP ? PP.active().displayName : "this profile"}`, "success");
    }
    updatePitchUi(reading, raw, summary);
  }

  function stopPitchListening(options) {
    const settings = Object.assign({ record: false, quiet: false }, options || {});
    const sing = state.melody.sing;
    const wasListening = sing.listening;
    const wasRequesting = sing.requesting;
    sing.listening = false; sing.requesting = false;
    if (pitchFrame) window.cancelAnimationFrame(pitchFrame);
    pitchFrame = 0; pitchLastAt = 0;
    if (navigator.mediaDevices && navigator.mediaDevices.removeEventListener) navigator.mediaDevices.removeEventListener("devicechange", refreshPitchInputs);
    if (pitchSource) { try { pitchSource.disconnect(); } catch { /* already disconnected */ } }
    if (pitchAnalyser) { try { pitchAnalyser.disconnect(); } catch { /* already disconnected */ } }
    if (pitchStream) pitchStream.getTracks().forEach((track) => track.stop());
    if (pitchContext && pitchContext.state !== "closed") pitchContext.close().catch(() => {});
    pitchStream = null; pitchContext = null; pitchSource = null; pitchAnalyser = null; pitchDetector = null; pitchBuffer = null;
    if (settings.record && wasListening && sing.voicedFrames >= 8 && !sing.success) recordSingResult(false);
    renderSingTrainer({ preserveFeedback: true });
    if (!settings.quiet && wasRequesting) setSingStatus("Microphone start cancelled. If the browser permission prompt remains open, dismiss it there too.");
    else if (!settings.quiet && wasListening && !sing.success) setSingStatus("Microphone stopped · your last feedback stays visible. Start again whenever you are ready.");
  }

  async function startPitchListening() {
    const prompt = state.melody.prompt;
    if (!prompt || !state.melody.revealed || state.melody.sing.requesting || state.melody.sing.listening) return;
    stopPlay();
    stopPitchListening({ record: false, quiet: true });
    resetPitchSession();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !PL) {
      setSingStatus("This browser does not provide live microphone analysis. Use current Safari, Chrome, or Edge over HTTPS.", "error");
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      setSingStatus("This browser does not provide Web Audio input analysis. Use current Safari, Chrome, or Edge.", "error");
      return;
    }
    state.melody.sing.requesting = true;
    renderSingTrainer({ preserveFeedback: true });
    setSingStatus("Requesting microphone permission… audio stays inside this page.");
    const requestedDeviceId = state.melody.sing.deviceId;
    const audio = {
      channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false
    };
    if (requestedDeviceId) audio.deviceId = { exact: requestedDeviceId };
    try {
      // Create/resume during the original button gesture. This matters on iOS,
      // where doing it only after the asynchronous permission prompt can leave
      // the capture context suspended even though the stream was granted.
      pitchContext = new AudioContextClass({ latencyHint: "interactive" });
      if (pitchContext.state === "suspended") await pitchContext.resume();
      if (!state.melody.sing.requesting || state.view !== "melody" || state.melody.prompt !== prompt) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio, video: false });
      if (state.view !== "melody" || state.melody.prompt !== prompt || !state.melody.revealed || !state.melody.sing.requesting) {
        stream.getTracks().forEach((track) => track.stop()); return;
      }
      pitchStream = stream;
      pitchSource = pitchContext.createMediaStreamSource(stream);
      pitchAnalyser = pitchContext.createAnalyser();
      pitchAnalyser.fftSize = 2048;
      pitchAnalyser.smoothingTimeConstant = 0;
      pitchSource.connect(pitchAnalyser); // Never connect the microphone to destination: no feedback path.
      pitchBuffer = new Float32Array(pitchAnalyser.fftSize);
      pitchDetector = PL.createDetector(pitchAnalyser.fftSize, { minFrequency: 70, maxFrequency: 1050 });
      const track = stream.getAudioTracks()[0];
      const settings = track && track.getSettings ? track.getSettings() : {};
      state.melody.sing.inputLabel = track && track.label || "Browser-selected microphone";
      if (settings.deviceId) state.melody.sing.deviceId = settings.deviceId;
      state.melody.sing.requesting = false; state.melody.sing.listening = true;
      if (track) track.addEventListener("ended", () => {
        if (!state.melody.sing.listening) return;
        stopPitchListening({ record: false, quiet: true });
        setSingStatus("The microphone input disconnected. Reconnect it or choose another input, then start again.", "error");
      }, { once: true });
      await refreshPitchInputs();
      if (navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener("devicechange", refreshPitchInputs);
      renderSingTrainer({ preserveFeedback: false });
      setSingStatus(`Listening through ${state.melody.sing.inputLabel} · sing ${prompt.note.name} in any comfortable octave`);
      pitchFrame = window.requestAnimationFrame(pitchLoop);
    } catch (error) {
      stopPitchListening({ record: false, quiet: true });
      setSingStatus(pitchErrorMessage(error), "error");
    }
  }

  function playSingTarget() {
    const prompt = state.melody.prompt;
    if (!prompt || !state.melody.revealed) return;
    stopPitchListening({ record: false, quiet: true });
    resetPitchSession();
    renderSingTrainer({ preserveFeedback: false });
    withMelodyVoice((voice, when) => {
      AU.playSequence([prompt.note], 0.42, when, voice);
      AU.playSequence([prompt.note], 0.42, when + 0.8, voice);
    });
    setSingStatus(`Reference: ${prompt.note.name}, degree ${prompt.note.degree}. Let it stop, imagine it, then enable the mic and sing.`);
  }

  function melodyPromptFor(degreeIndex) {
    return MH.buildPrompt({ tonic: state.tonic, modeId: state.modeId, degreeIndex, depth: state.melody.depth });
  }

  function selectedMelodyCandidate() {
    const prompt = state.melody.prompt;
    if (!prompt) return null;
    return prompt.candidates.find((candidate) => candidate.chord.degreeIndex === state.melody.selectedDegree) || prompt.candidates[0] || null;
  }

  async function withMelodyVoice(callback) {
    const request = ++melodyPlaybackRequest;
    AU.stopAll(); AU.ensure();
    if ($("melodyAudioStatus")) $("melodyAudioStatus").textContent = "Loading the pitch-stable reference…";
    const studio = await AU.prepareStudioPiano();
    if (request !== melodyPlaybackRequest) return;
    if ($("melodyAudioStatus")) $("melodyAudioStatus").textContent = `${studio ? "Sampled studio piano" : "Warm-keys fallback"} · Stop sits in Setup`;
    callback(studio ? "studio" : "piano", AU.now() + 0.06);
  }

  function playMelodyPrompt(homeOnly) {
    const prompt = state.melody.prompt || melodyPromptFor(0);
    withMelodyVoice((voice, when) => {
      AU.playChord(prompt.homeChord.notes, "block", when, voice, 1.05);
      if (!homeOnly && state.melody.prompt) {
        AU.playSequence([prompt.note], 0.35, when + 1.15, voice);
        AU.playSequence([prompt.note], 0.35, when + 2.1, voice);
      }
    });
  }

  function playMelodyCandidate(candidate) {
    const prompt = state.melody.prompt;
    if (!prompt || !candidate) return;
    withMelodyVoice((voice, when) => {
      AU.playChord(candidate.chord.notes, "block", when, voice, 1.7);
      AU.playSequence([prompt.note], 0.3, when + 0.08, voice);
    });
  }

  function playMelodySuccessor(candidate, successor) {
    const prompt = state.melody.prompt;
    if (!prompt || !candidate || !successor) return;
    const moves = MH.enhancementMoves(prompt, candidate, successor);
    const thread = moves.find((move) => move.id === "guide-thread") || moves.find((move) => move.id === "common-tone");
    withMelodyVoice((voice, when) => {
      AU.playChord(candidate.chord.notes, "block", when, voice, 1.25);
      AU.playSequence([prompt.note], 0.3, when + 0.06, voice);
      AU.playChord(successor.chord.notes, "block", when + 1.45, voice, 1.45);
      if (thread) AU.playSequence([thread.notes[1]], 0.3, when + 1.51, voice);
    });
  }

  function playMelodyMove(move) {
    if (!move) return;
    withMelodyVoice((voice, when) => {
      if (move.kind === "pair") {
        AU.playChord(move.chords[0].notes, "block", when, voice, 1.55);
        AU.playChord(move.notes, "block", when + 0.06, voice, 1.45);
        return;
      }
      AU.playChord(move.chords[0].notes, "block", when, voice, 1.2);
      AU.playSequence([move.notes[0]], 0.3, when + 0.05, voice);
      if (move.chords[1]) AU.playChord(move.chords[1].notes, "block", when + 1.42, voice, 1.45);
      AU.playSequence([move.notes[1]], 0.3, when + 1.48, voice);
    });
  }

  function renderMelodyReveal() {
    const root = $("melodyReveal");
    const more = $("melodyMore");
    const prompt = state.melody.prompt;
    if (!prompt || !state.melody.revealed) { root.classList.add("hidden"); if (more) more.open = false; return; }
    root.classList.remove("hidden");
    $("melodyIdentity").innerHTML = `<div><span>Heard note</span><strong>${escapeHtml(prompt.note.name)}</strong><b>degree ${escapeHtml(prompt.note.degree)} · ${prompt.note.off} semitone${prompt.note.off === 1 ? "" : "s"} above ${escapeHtml(prompt.tonic)}</b></div>
      <div><span>Hear its job</span><strong>${escapeHtml(prompt.hearing.short)}</strong><p>${escapeHtml(prompt.hearing.hear)}</p></div>
      <div><span>Road location</span><strong>${escapeHtml(prompt.hearing.zone)}</strong><p>${prompt.hearing.flavour ? "Identity tone in this trainer: compare it directly with the tonic." : "Supporting scale tone: let the chord tell you whether it rests or travels."}</p></div>`;

    const selected = selectedMelodyCandidate();
    $("melodyCandidates").innerHTML = prompt.candidates.map((candidate) => `<button data-melody-candidate="${candidate.chord.degreeIndex}" class="melody-candidate${selected && candidate.chord.degreeIndex === selected.chord.degreeIndex ? " selected" : ""}" data-evidence="${candidate.evidenceKind}">
      <span>${escapeHtml(candidate.rankLabel)} · ${escapeHtml(candidate.chord.workingRole.label)}</span>
      <strong>${escapeHtml(candidate.chord.roman)}</strong><b>${escapeHtml(candidate.chord.symbol)}</b>
      <div><i>melody is ${escapeHtml(candidate.chordTone.roleLabel)}</i><em>${escapeHtml(prompt.note.name)}</em></div>
      <p>${escapeHtml(candidate.roleReason)}</p><small>${escapeHtml(candidate.evidence)}</small></button>`).join("");
    $("melodyCandidates").querySelectorAll("[data-melody-candidate]").forEach((button) => {
      button.onclick = () => {
        state.melody.selectedDegree = +button.getAttribute("data-melody-candidate");
        state.melody.selectedSuccessor = 0;
        const candidate = selectedMelodyCandidate();
        renderMelodyReveal(); playMelodyCandidate(candidate);
      };
    });

    const successors = selected ? selected.successors : [];
    const activeSuccessor = successors[Math.min(state.melody.selectedSuccessor, Math.max(0, successors.length - 1))] || null;
    // The chord colours now live behind "More", so the anticipation heading
    // has to name the chord these moves actually come from.
    $("melodyNextTitle").textContent = selected
      ? `What can follow ${selected.chord.symbol}?`
      : "What can follow?";
    $("melodyNext").innerHTML = successors.length ? successors.map((successor, index) => `<button data-melody-next="${index}" class="melody-next-card${successor === activeSuccessor ? " selected" : ""}">
      <span>${escapeHtml(successor.evidenceLabel)}${successor.returnsHome ? " · returns home" : ""}</span><strong>→ ${escapeHtml(successor.chord.degreeLabel)}</strong><b>${escapeHtml(successor.chord.symbol)}</b>
      <p>${escapeHtml(successor.routes.map((route) => route.label).join(" · "))}</p><small>${escapeHtml(successor.routes[0].group)} · ${escapeHtml(successor.routes[0].tier)}</small></button>`).join("")
      : `<div class="melody-empty"><b>No route is claimed here.</b><p>${escapeHtml(selected.chord.roman)} is a lawful scale-derived chord, but this trainer's verified ${escapeHtml(prompt.mode.name)} maps do not use that degree. Compare the colour; do not memorise it as a common next move.</p></div>`;
    $("melodyNext").querySelectorAll("[data-melody-next]").forEach((button) => {
      button.onclick = () => {
        state.melody.selectedSuccessor = +button.getAttribute("data-melody-next");
        const successor = selectedMelodyCandidate().successors[state.melody.selectedSuccessor];
        renderMelodyReveal(); playMelodySuccessor(selectedMelodyCandidate(), successor);
      };
    });

    const moves = MH.enhancementMoves(prompt, selected, activeSuccessor);
    const moveExamples = Array.from(new Map(moves.filter((move) => move.exampleId).map((move) => [move.exampleId, move])).values());
    $("melodyMoves").innerHTML = moves.map((move, index) => `<button data-melody-move="${index}" class="melody-move">
      <span>${escapeHtml(move.badge)}</span><strong>${escapeHtml(move.label)}</strong><b>♪ ${escapeHtml(move.detail)}</b><p><i>Listen:</i> ${escapeHtml(move.listen)}</p></button>`).join("") +
      (moveExamples.length ? `<div class="melody-example-links">${moveExamples.map((move) => `<button class="mini" data-open-tactical-example="${escapeHtml(move.exampleId)}">Why ${escapeHtml(move.label)}? See the exact practice example →</button>`).join("")}</div>` : "");
    $("melodyMoves").querySelectorAll("[data-melody-move]").forEach((button) => {
      button.onclick = () => playMelodyMove(moves[+button.getAttribute("data-melody-move")]);
    });
    $("melodyMoves").querySelectorAll("[data-open-tactical-example]").forEach((button) => {
      button.onclick = () => openTacticalExample(button.getAttribute("data-open-tactical-example"));
    });
    renderSingTrainer({ preserveFeedback: state.melody.sing.listening || state.melody.sing.voicedFrames > 0 });
  }

  function renderMelodyLab() {
    const m = state.melody;
    $("melodyTonicSel").innerHTML = M.TONICS.map((tonic) => `<option value="${tonic}"${tonic === state.tonic ? " selected" : ""}>${tonic}</option>`).join("");
    document.querySelectorAll("[data-melody-mode]").forEach((button) =>
      button.classList.toggle("active", button.getAttribute("data-melody-mode") === state.modeId));
    document.querySelectorAll("[data-melody-depth]").forEach((button) =>
      button.classList.toggle("active", button.getAttribute("data-melody-depth") === m.depth));
    const scale = m.prompt ? m.prompt.scale : M.scaleOf(state.tonic, state.modeId);
    // One row of seven, not two: the scale rail and the answer buttons showed
    // the same seven degrees side by side. The button now carries everything
    // the rail carried - tetrachord, degree, spelled name (hidden until the
    // reveal), identity-tone marker, and the heard degree.
    $("melodyChoices").innerHTML = scale.map((note, index) => {
      const heard = m.revealed && m.prompt && index === m.prompt.degreeIndex;
      const classes = [
        m.guess === index ? "selected" : "",
        heard ? "right" : "",
        m.revealed && m.guess === index && !heard ? "wrong" : "",
        note.isFlavour ? "flavour" : ""
      ].filter(Boolean).join(" ");
      return `<button data-melody-degree="${index}" class="${classes}"${!m.prompt || m.revealed ? " disabled" : ""}>
      ${index === 0 ? "<i>lower tetrachord</i>" : index === 4 ? "<i>upper tetrachord</i>" : "<i aria-hidden=\"true\"></i>"}<b>${escapeHtml(note.degree)}</b><em>${m.revealed ? escapeHtml(note.name) : "?"}</em></button>`;
    }).join("");
    $("melodyChoices").querySelectorAll("[data-melody-degree]").forEach((button) => {
      button.onclick = () => { if (!m.revealed) { m.guess = +button.getAttribute("data-melody-degree"); renderMelodyLab(); } };
    });
    $("melodyQuestionTitle").textContent = m.prompt
      ? `Which scale degree did you hear in ${state.tonic} ${M.MODES[state.modeId].name}?`
      : `Known home: ${state.tonic} ${M.MODES[state.modeId].name}`;
    $("melodyFeedback").innerHTML = escapeHtml(m.message);
    $("melodyScore").textContent = `${m.score} / ${m.total}`;
    $("btnMelodyReplay").disabled = !m.prompt;
    $("btnMelodyHint").disabled = !m.prompt || m.revealed;
    $("btnMelodyCheck").disabled = !m.prompt || m.revealed;
    renderMelodyReveal();
  }

  function newMelodyQuestion() {
    stopPitchListening({ record: false, quiet: true });
    const previous = state.melody.prompt ? state.melody.prompt.degreeIndex : -1;
    let degreeIndex = Math.floor(Math.random() * 7);
    if (degreeIndex === previous) degreeIndex = (degreeIndex + 1) % 7;
    state.melody.prompt = melodyPromptFor(degreeIndex);
    state.melody.guess = null;
    state.melody.revealed = false;
    state.melody.hintLevel = 0;
    state.melody.selectedDegree = null;
    state.melody.selectedSuccessor = 0;
    state.melody.message = "Listen for distance and gravity against the known home; sing the answer before choosing.";
    renderMelodyLab(); playMelodyPrompt(false);
  }

  function hintMelodyQuestion() {
    const m = state.melody;
    if (!m.prompt || m.revealed) return;
    m.hintLevel = Math.min(2, m.hintLevel + 1);
    m.message = m.hintLevel === 1
      ? `It sits in the ${m.prompt.hearing.zone}. Hear the home and note again; do not count frets.`
      : `${m.prompt.hearing.flavour ? "It is one of this trainer's identity tones." : "It is a supporting scale tone."} Compare its pull with 1, then commit.`;
    renderMelodyLab(); playMelodyPrompt(false);
  }

  function checkMelodyQuestion() {
    const m = state.melody;
    if (!m.prompt || m.revealed) return;
    if (m.guess == null) { m.message = "Choose a scale degree before checking; your choice stays reversible until then."; renderMelodyLab(); return; }
    m.revealed = true; m.total++;
    const correct = m.guess === m.prompt.degreeIndex;
    if (correct) m.score++;
    m.selectedDegree = m.prompt.candidates[0].chord.degreeIndex;
    m.selectedSuccessor = 0;
    m.message = `${correct ? "✓" : "Not yet:"} the note was ${m.prompt.note.name}, degree ${m.prompt.note.degree}, ${m.prompt.hearing.short}. Now compare what changes when the chord beneath it changes.`;
    renderMelodyLab();
  }

  // ============================ SCALE LAB ================================
  const P = window.Practice;

  function soloTargetLabel(notes) {
    return notes.map((note) => `${note.name} (${note.roleLabel})`).join(" · ");
  }

  // Which landing target suits where you are in the phrase. The phrase roles
  // (Establish / Move / Cadence / Resolve) come from the progression's own
  // timing metadata, so this advice transposes with the route and never
  // hardcodes a key. It is a suggestion the player can ignore — the lens
  // stays whatever they picked.
  const ROLE_ADVICE = {
    Establish: { lens: "root", why: "state the home clearly before you colour it" },
    Move: { lens: "third", why: "the 3rd names each chord as it passes" },
    Cadence: { lens: "guide", why: "guide tones make the pull to home audible" },
    Resolve: { lens: "root", why: "land the root and let the phrase close" }
  };
  function roleAdviceHtml(chord) {
    const advice = chord && ROLE_ADVICE[chord.phraseRole];
    if (!advice) return "";
    const suits = advice.lens === state.solo.focus;
    // A suggestion the player can follow with the ONE lens control — never a
    // second writer of state.solo.focus.
    return `<p class="role-advice${suits ? " suits" : ""}">
      <span>${escapeHtml(chord.phraseRole)}</span>
      ${suits
        ? `Your target fits this bar: ${escapeHtml(advice.why)}.`
        : `On this bar, try the <b>${escapeHtml(landingLensName(advice.lens))}</b> lens: ${escapeHtml(advice.why)}.`}
    </p>`;
  }

  function landingLensName(focus) {
    if (focus === "root") return "roots";
    if (focus === "seam") return "resting tones";
    if (focus === "enclose") return "enclosed 3rds";
    if (focus === "triad") return "triad tones";
    if (focus === "guide") return "guide tones";
    if (focus === "sweet") return "sweet 2→3 leans";
    if (focus === "pedal") return "one common note";
    return "colour 3rds";
  }

  // ---- "one note over everything" (common-tone / pedal drill) ----------
  // Find the single pitch that sits best inside EVERY chord of the current
  // progression, name what it becomes over each chord, and let the last
  // chord resolve it. Interval labels are relative to each chord's root.
  const PEDAL_LABEL = { 0: "R", 1: "♭9", 2: "9", 3: "♭3", 4: "3", 5: "11", 6: "♯11", 7: "5", 8: "♭13", 9: "13", 10: "♭7", 11: "7" };
  const PEDAL_SCORE = { 0: 3, 3: 3, 4: 3, 7: 3, 10: 2.5, 11: 2.5, 2: 2, 9: 2, 5: 1, 6: 0.5, 1: 0.4, 8: 0.4 };
  function pedalRole(pc, chord) {
    const off = (((pc - rootPcOf(chord)) % 12) + 12) % 12;
    return { off, label: PEDAL_LABEL[off], score: PEDAL_SCORE[off] || 0 };
  }
  function commonTone() {
    const { chords } = currentProgression();
    let best = null;
    for (let pc = 0; pc < 12; pc++) {
      const roles = chords.map((chord) => pedalRole(pc, chord));
      const minScore = Math.min(...roles.map((role) => role.score));
      // reward a strong resolution on the final chord: the pedal must land home
      const total = roles.reduce((sum, role) => sum + role.score, 0) + (roles[roles.length - 1].score >= 3 ? 1.5 : 0);
      if (!best || minScore > best.minScore || (minScore === best.minScore && total > best.total)) {
        best = { pc, minScore, total };
      }
    }
    if (!best) return null;
    return { pc: best.pc, name: spellPc(best.pc), role: "pedal", roleLabel: "●", degree: "●" };
  }

  function targetRoleLabel(note, phase, focus) {
    // Ring style already says Now (thick solid ring) versus Next (dashed
    // diamond). Keep the text inside the dot musical: 3/♭3, R, 5, or 7.
    // A player should never have to trade the note's job for a timing label.
    return note.roleLabel || note.degree || phase;
  }

  function triadTones(chord) {
    return chord.notes.filter((note) => ["R", "3", "b3", "5", "b5", "#5"].includes(note.role));
  }

  function triadSpelling(chord) {
    return triadTones(chord).map((note) => `${note.roleLabel} ${note.name}`).join(" · ");
  }

  function placementKey(placement) {
    return `${placement.stringIndex}:${placement.fret}`;
  }

  // Put each selected landing in the actual voice-led shape when possible.
  // Non-triad targets (2→3 leans, real sevenths, common tones) get one nearby
  // playable address—not every occurrence of that pitch across the neck.
  function targetPlacementsForGrip(targets, grip) {
    const shape = grip && grip.placements ? grip.placements : [];
    const used = new Set();
    return (targets || []).map((target) => {
      const inside = shape.find((placement) => placement.note.pc === target.pc && !used.has(placementKey(placement)));
      const candidates = inside ? [inside] : FB.allTonePositions([target]).slice().sort((a, b) => {
        const distance = (placement) => shape.length
          ? Math.min(...shape.map((anchor) => Math.abs(anchor.fret - placement.fret) + 2 * Math.abs(anchor.stringIndex - placement.stringIndex)))
          : Math.abs(placement.fret - 5);
        return distance(a) - distance(b) || Math.abs(a.fret - 5) - Math.abs(b.fret - 5);
      });
      const placement = candidates.find((candidate) => !used.has(placementKey(candidate)));
      if (!placement) return null;
      used.add(placementKey(placement));
      return Object.assign({}, placement, {
        note: Object.assign({}, target, { roleLabel: targetRoleLabel(target, "target", state.solo.focus), colorGroup: "target" })
      });
    }).filter(Boolean);
  }

  function renderPathTargetRoute(cur, next, curTargets, nextTargets) {
    const focus = state.solo.focus;
    const route = P.melodicRoute(state.solo.routeId);
    const focusRoot = $("pathTargetFocus");
    const routeRoot = $("targetRouteGrid");
    const hintRoot = $("targetRouteHint");
    if (!focusRoot || !routeRoot || !hintRoot) return;

    focusRoot.innerHTML = [
      ["third", "3rds · start here", "the colour note that makes each chord audible"],
      ["sweet", "Lean 2→3", "the 2 leans into the chord's 3rd"],
      ["triad", "Triad", "R, 3/♭3, 5"],
      ["guide", "Guides", "3rd + 7th, or 3rd + root"],
      ["pedal", "Common tone", "one note that the chords re-name"]
    ].map(([id, label, detail]) => `<button data-path-focus="${id}" class="${focus === id ? "active" : ""}"><b>${label}</b><span>${detail}</span></button>`).join("");
    focusRoot.querySelectorAll("[data-path-focus]").forEach((button) => {
      button.onclick = () => {
        stopPlay();
        state.solo.focus = button.getAttribute("data-path-focus");
        state.lab.pathIndex = null;
        renderLabPath();
      };
    });

    routeRoot.innerHTML = P.MELODIC_ROUTES.map((item) =>
      `<button data-melodic-route="${item.id}" class="${item.id === route.id ? "active" : ""}">
        <b>${item.label}</b><span>${item.budget}</span></button>`
    ).join("");
    routeRoot.querySelectorAll("[data-melodic-route]").forEach((button) => {
      button.onclick = () => {
        stopPlay();
        state.solo.routeId = button.getAttribute("data-melodic-route");
        state.lab.pathIndex = null;
        renderLabPath();
      };
    });

    hintRoot.innerHTML = `
      <div class="route-map"><span>Now · ${cur.degreeLabel} <b>${cur.symbol}</b></span><strong>${soloTargetLabel(curTargets)}</strong>
      <i>→</i><span>Next · ${next.degreeLabel} <b>${next.symbol}</b></span><strong>${soloTargetLabel(nextTargets)}</strong></div>
      <div class="route-rule"><span>${route.label} · ${route.budget}</span><b>${route.path}</b><p><em>Hear:</em> ${route.hear}</p><p><em>Think:</em> ${route.think}</p></div>
      <p class="route-instrument">On ${window.Tuning.current().name}, keep the destination in your ear while you choose the closest string set. The position is only the route's address; the target is the musical reason for moving.</p>`;
  }

  function labPathOpts() {
    const L = state.lab;
    return {
      layout: L.layout, position: L.position, startDegree: L.startDegree,
      startString: crossStartString(L.layout, L.startString), firstStroke: L.firstStroke, updown: L.updown
    };
  }

  function renderLab() {
    const L = state.lab;
    $("labPath").classList.toggle("hidden", L.drill !== "path");
    $("labPhrase").classList.toggle("hidden", L.drill !== "phrase");
    $("labCell").classList.toggle("hidden", L.drill !== "cell");
    $("labSharedControls").classList.toggle("hidden", L.drill === "phrase");
    document.querySelectorAll("[data-drill]").forEach((b) =>
      b.classList.toggle("active", b.getAttribute("data-drill") === L.drill));
    $("btnLabPlay").textContent = L.drill === "phrase" ? "▶ Hear phrase (Space)" :
      L.drill === "cell" ? "▶ Hear cell (Space)" : "▶ Play path (Space)";
    if (L.drill === "path") renderLabPath();
    else if (L.drill === "phrase") renderLabPhrase();
    else renderLabCell();
  }

  function renderLabPath() {
    const L = state.lab;
    const path = P.buildPath(state.tonic, state.modeId, labPathOpts());
    if (!path) {
      $("readout").innerHTML = `<div class="ro-foot">No playable path here: try another position or layout.</div>`;
      return;
    }
    const { chords } = currentProgression();
    const index = Math.min(state.progStep, chords.length - 1);
    const cur = chords[index];
    const next = chords[(index + 1) % chords.length];
    const curTargets = soloTargets(cur, state.solo.focus);
    const nextTargets = soloTargets(next, state.solo.focus);
    FB.render(svg(), {
      path: path.nodes, pathIndex: L.pathIndex,
      labelMode: state.labelMode, lefty: state.lefty,
      flavourPcs: M.flavourPcs(state.tonic, state.modeId),
      targetNowPcs: curTargets.map((note) => note.pc),
      targetNextPcs: nextTargets.map((note) => note.pc),
      showStrokes: true
    });
    svg().setAttribute("aria-label", window.Tuning.current().name + " picking path");

    const m = path.meta;
    const mode = M.MODES[state.modeId];
    const layoutCue = {
      "3nps": "Three notes per string creates a repeatable alternate-picking cycle. Notice where inside and outside crossings alternate; do not speed up until both feel equally relaxed.",
      "2nps": "Two notes per string puts the string change in one consistent place. Keep the crossing that feels awkward visible and practise it as a two-string loop before playing the whole road.",
      box: "A box keeps the hand local. Use it to connect a target with a short, singable answer–not to prove that every note in the box must be played.",
      horizontal: "The horizontal road makes one string carry the line. Hear the destination first, then shift only after the phrase has a reason to change register."
    }[m.layout] || "Keep the target in your ear before you move the pick.";
    $("readout").innerHTML = `
      <div class="ro-head">
        <span class="fn-badge fn-deg">${m.layout}</span>
        <span class="ro-symbol ro-symbol-sm">${mode.name} on ${state.tonic}</span>
        <span class="ro-key">${cur.degreeLabel} · ${cur.symbol} → ${next.degreeLabel} · ${next.symbol}</span>
      </div>
      <div class="lab-stats">
        <span><b>${m.length}</b> notes</span>
        <span>frets <b>${m.lowFret}–${m.highFret}</b></span>
        <span class="x-out"><b>${m.outside}</b> outside</span>
        <span class="x-in"><b>${m.inside}</b> inside</span>
      </div>
      <div class="ro-foot">
        <b>Technique:</b> ${layoutCue}<br /><br />
        Strict alternate picking starts with a <b>${m.firstStroke}</b>stroke.
        <b class="x-out">Outside</b> crossings sweep around the pair;
        <b class="x-in">inside</b> ones trap the pick between the strings, those are
        the ones that break down first. Loose wrist, pick barely clearing the string,
        and drop the tempo until every crossing is clean. The rings are the ${landingLensName(state.solo.focus)} for this and the next chord: practise the road, then stop on one ring and hear why it belongs.
      </div>`;
    renderPathTargetRoute(cur, next, curTargets, nextTargets);
    $("posLabel").textContent = "Pos " + L.position;
  }

  function renderLabCell() {
    const L = state.lab;
    const cells = P.buildCells(state.tonic, state.modeId, { startDegree: L.startDegree });
    L.cellIdx = Math.min(L.cellIdx, cells.length - 1);
    const cell = cells[L.cellIdx];
    const laid = P.layCell(cell, L.position);

    FB.render(svg(), {
      path: laid.map((n, i) => Object.assign({ stroke: i % 2 === 0 ? "down" : "up" }, n)),
      pathIndex: L.revealed || !L.audiate ? laid.length - 1 : laid.length - 2,
      labelMode: state.labelMode, lefty: state.lefty, showStrokes: false
    });
    svg().setAttribute("aria-label", window.Tuning.current().name + " audiation cell");

    const hidden = L.audiate && !L.revealed;
    $("cellProgress").innerHTML = cells.map((c, i) =>
      `<span class="cellpip${i === L.cellIdx ? " on" : ""}${c.phase === "contract" ? " down" : ""}">${c.size}</span>`
    ).join("");

    $("cellBody").innerHTML = `
      <div class="cell-head">
        <span class="cell-size">${cell.size} notes</span>
        <span class="cell-phase ${cell.phase}">${cell.phase === "expand" ? "adding ↑" : "removing ↓"}</span>
        ${cell.isOctave ? '<span class="cell-oct">octave</span>' : ""}
      </div>
      <div class="cell-notes">
        ${cell.notes.map((n, i) => {
          const isT = i === cell.targetIdx;
          return `<span class="cnote${isT ? " target" : ""}${n.isTonic ? " tonic" : ""}${n.isFlavour ? " flavour" : ""}">
            <b>${isT && hidden ? "?" : n.name}</b><i>${isT && hidden ? "•" : n.degree}</i></span>`;
        }).join("")}
      </div>
      <div class="cell-target">
        ${hidden
          ? `Target is the <b>last</b> note. Hear it before you play it: the app leaves a
             silent beat where it belongs. <b>Sing it internally</b>, then reveal.`
          : `Target: <b>${cell.target.name}</b>: degree <b>${cell.target.degree}</b>${
             cell.isOctave ? " (the octave)" : ""}.`}
      </div>`;
    $("btnReveal").textContent = hidden ? "Reveal target" : "Hide target";
    $("readout").innerHTML = `
      <div class="ro-head"><span class="fn-badge fn-deg">${cell.size}</span>
      <span class="ro-symbol ro-symbol-sm">Audiation cell</span></div>
      <div class="ro-foot">Play the cell, leave the last note silent, sing it internally,
      then check yourself. Add a note each pass to the octave, then take one away.</div>`;
    $("posLabel").textContent = "Pos " + L.position;
  }

  function playLabPath() {
    const L = state.lab;
    const path = P.buildPath(state.tonic, state.modeId, labPathOpts());
    if (!path) return;
    AU.stopAll(); AU.ensure();
    AU.playPath(path.nodes, 60 / state.bpm / 2, {
      onStep: (i) => { L.pathIndex = i; renderLabPath(); },
      onDone: () => { L.pathIndex = null; renderLabPath(); }
    });
  }

  function playLabPhrase() {
    const L = state.lab;
    const phrase = P.buildPhrase(state.tonic, state.modeId, state.solo.phraseId, {
      position: L.position, firstStroke: L.firstStroke
    });
    AU.stopAll(); AU.ensure();
    AU.playPath(phrase.nodes, 60 / state.bpm / 2, {
      onStep: (index) => { L.pathIndex = index; renderLabPhrase(); },
      onDone: () => { L.pathIndex = null; renderLabPhrase(); }
    });
  }

  function playLabCell() {
    const L = state.lab;
    const cells = P.buildCells(state.tonic, state.modeId, { startDegree: L.startDegree });
    const cell = cells[L.cellIdx];
    AU.stopAll(); AU.ensure();
    const silent = (L.audiate && !L.revealed) ? [cell.targetIdx] : [];
    AU.playPath(cell.notes, 60 / state.bpm / 2, { silentIndices: silent });
  }

  function stepCell(delta) {
    const L = state.lab;
    const cells = P.buildCells(state.tonic, state.modeId, { startDegree: L.startDegree });
    L.cellIdx = (L.cellIdx + delta + cells.length) % cells.length;
    L.revealed = false;
    renderLabCell();
    playLabCell();
  }

  function shiftPosition(delta) {
    const L = state.lab;
    L.position = Math.max(0, Math.min(12, L.position + delta));
    renderLab();
    if (L.drill === "path") playLabPath();
    if (L.drill === "phrase") playLabPhrase();
  }

  // ============================ PICKING LAB =============================
  // Pennanen and the method sources support the technique categories. The
  // exact event rails are generated here for the selected tuning, key, road,
  // pulse and chord map; they are not copied repertoire or method notation.
  let pickingRunToken = 0;

  const PICKING_TREMOLO_FAMILY = {
    "mair-density-ladder": true, "tremolo-ladder": true,
    "counted-tremolo-groupings": true, "tremolo-entry-exit": true, "double-stop-tremolo-thirds": true
  };

  // Drills whose mechanics REQUIRE a layout (crossing grammars) keep their own.
  const ROUTE_LOCKED = { "outside-pairs": true, "mixed-crossings": true, "triplet-grammar": true, "sextolet-glide": true, "full-neck-ladder": true };
  // Sequences with fixed node builders that never read state.picking.route
  // (open courses, arpeggio circuits, ladders, traversals): the route seg is
  // meaningless for them, so it hides instead of silently doing nothing.
  const PICKING_FIXED_SEQUENCES = new Set(["spread", "arpeggio", "openCourses", "arpCircuit", "skeletonDescent", "featherTouch", "throughStroke", "mairLadder", "traversalCountdown", "monopenies", "triadLadder", "courseTarget", "neckLadder", "arpChunks", "workbench", "comp", "crossingFlip",
    "fingerPairs", "fretCells", "roll", "dyadTremolo", "equator", "crossBakeoff", "depthLadder", "seam",
    "courseLine", "line", "diatonic", "roads", "chordPick", "pairTriads", "doubleCell", "sixCell", "offsetLine", "artic"]);
  // Drills that already travel, or own their route: no position tour on top.
  const PICKING_NO_TOUR = new Set(["spread", "comp", "roads", "chordPick", "pairTriads", "doubleCell", "sixCell", "offsetLine", "artic", "seam", "neckLadder", "fingerPairs", "fretCells", "courseLine", "line", "diatonic", "triadLadder", "arpChunks"]);
  function pickingExerciseRoutes(exercise) {
    return !ROUTE_LOCKED[exercise.id] && !PICKING_FIXED_SEQUENCES.has(exercise.sequence);
  }

  // BPM level ladders. Anchors are printed sources (Trinity grade minima,
  // the Manolopoulos bouzouki thesis, Mair's 50-60 band, Julin's relayed
  // 100-130 tremolo band); every unanchored step is an app-design default
  // and the UI says so. Triplet values are ENTIRELY app defaults.
  const PICKING_TEMPO_LEVELS = {
    slowTech: [60, 72, 88, 100, 120],
    triplet: [55, 65, 75, 85, 95],
    sixteenth: [60, 80, 100, 120, 140],
    tremolo: [60, 100, 115, 130, 65]
  };

  function pickingTempoFamily(exercise) {
    if (PICKING_TREMOLO_FAMILY[exercise.id]) return "tremolo";
    if (exercise.subdivision === 3) return "triplet";
    if (exercise.subdivision === 4) return "sixteenth";
    return "slowTech";
  }

  function pickingExercise() {
    return PK.byId(state.picking.exerciseId);
  }

  function pickingNode(placement, note) {
    const midi = window.Tuning.open()[placement.stringIndex] + placement.fret;
    return {
      stringIndex: placement.stringIndex, fret: placement.fret, midi,
      freq: 440 * Math.pow(2, (midi - 69) / 12),
      note: Object.assign({}, note, {
        roleLabel: note.roleLabel || note.degree || note.role || "·",
        colorGroup: note.colorGroup || (String(note.role || "").includes("3") ? "third" : note.role === "R" ? "root" : "scaledeg")
      })
    };
  }

  // ---- Course order on re-entrant tunings ---------------------------------
  // The laouto's courses are C3 G2 D3 A3: pitch does not rise with the course
  // index. These helpers give "higher course" a pitch meaning. On every
  // monotonic tuning the rank IS the index and the rising tail starts at 0,
  // so the drills built on them are unchanged there.
  function coursePitchRank() {
    const open = window.Tuning.open();
    const rank = [];
    open.map((midi, index) => index).sort((a, b) => open[a] - open[b] || a - b)
      .forEach((stringIndex, position) => { rank[stringIndex] = position; });
    return rank;
  }
  // First course of the highest run of courses that rise in pitch one after
  // another (laouto: G D A, index 1). Runs across the strings start there.
  function risingTailStart() {
    const open = window.Tuning.open();
    let start = open.length - 1;
    while (start > 0 && open[start - 1] < open[start]) start--;
    return start;
  }
  // Start course for a run that crosses the strings in index order (n per
  // string): never below the rising tail, so each new course is higher.
  function crossStartString(layout, requested) {
    return layout === "horizontal" ? requested : Math.max(requested || 0, risingTailStart());
  }

  function nearestPickingPlacement(note, anchor, position) {
    // Placements stay inside the working position (a one-hand fret window)
    // and cross at most one course per step: heavy cross-course jumps are
    // counter-idiomatic on bouzouki (Pennanen 1999), and a drill that leaps
    // two courses mid-chunk trains a movement no phrase uses.
    const all = FB.allTonePositions([note]).filter((placement) => placement.fret <= 15);
    const windowed = all.filter((placement) =>
      placement.fret === 0 || (placement.fret >= Math.max(1, position - 1) && placement.fret <= position + 5));
    const candidates = windowed.length ? windowed : all;
    const courseCost = [0, 1.4, 7, 11];
    candidates.sort((left, right) => {
      const score = (placement) => anchor
        ? Math.abs(placement.fret - anchor.fret) + courseCost[Math.min(3, Math.abs(placement.stringIndex - anchor.stringIndex))]
        : Math.abs(placement.fret - position);
      return score(left) - score(right) || left.fret - right.fret;
    });
    return candidates[0] || null;
  }

  function pickingArpeggioNodes(context) {
    const tonic = context.tonic;
    const position = context.position;
    const { chords } = M.buildProgression(tonic, pickingModeId(context), state.progId);
    const index = Math.min(state.progStep, chords.length - 1);
    const current = chords[index];
    const next = chords[(index + 1) % chords.length];
    const tones = [
      current.notes.find((note) => note.role === "R"),
      current.notes.find((note) => String(note.role).includes("3")),
      current.notes.find((note) => String(note.role).includes("5"))
    ].filter(Boolean);
    const grip = FB.findGrip(tones, position);
    const nodes = tones.map((tone) => {
      const placement = grip && grip.placements.find((item) => item.note.pc === tone.pc);
      return placement ? pickingNode(placement, tone) : null;
    }).filter(Boolean);
    const nextThird = next.notes.find((note) => String(note.role).includes("3")) || next.notes[0];
    const landing = nextThird && nearestPickingPlacement(nextThird, nodes[nodes.length - 1], position);
    if (landing) nodes.push(pickingNode(landing, Object.assign({}, nextThird, { colorGroup: "target" })));
    return { nodes, current, next };
  }

  // ---- node prep for the research-backed exercise families (FR-70) ----
  function pickingModeId(context) {
    return (context && context.modeId) || state.modeId;
  }

  function pickingScalePathNodes(context, count) {
    const layout = state.picking.route === "tiered" ? "box" : "horizontal";
    // An along-the-string line lives where bouzouki melody lives — the top
    // course — while an across-the-strings run has to start low to climb.
    const startString = layout === "horizontal" ? window.Tuning.open().length - 1 : state.lab.startString;
    const path = P.buildPath(context.tonic, pickingModeId(context), {
      layout, position: context.position,
      startDegree: 1, startString, firstStroke: state.picking.firstStroke
    });
    return path ? path.nodes.slice(0, count || path.nodes.length) : [];
  }

  function pickingOpenCourseNodes() {
    return window.Tuning.open().map((midiOpen, stringIndex) => pickingNode(
      { stringIndex, fret: 0 },
      { degree: "open", name: window.Tuning.names()[stringIndex], colorGroup: "root" }
    ));
  }

  function pickingSkeletonNodes(context) {
    // Skeleton = tonic, tetrachord joint, 3rd, octave — degrees fixed by the
    // app's own chunk model, marked on a full one-position line.
    const modeId = pickingModeId(context);
    const road = M.tetrachordsOf(context.tonic, modeId);
    const jointPc = road.upper[0] ? road.upper[0].pc : road.lower[road.lower.length - 1].pc;
    const scale = M.scaleOf(context.tonic, modeId);
    const thirdPc = scale[2] ? scale[2].pc : scale[0].pc;
    const tonicPc = scale[0].pc;
    const nodes = pickingScalePathNodes(context, 8);
    return nodes.map((node, index) => Object.assign({}, node, {
      skeleton: node.note && (node.note.pc === tonicPc || node.note.pc === jointPc || node.note.pc === thirdPc) || index === nodes.length - 1
    }));
  }

  function pickingChunkNodes(context) {
    // The chunks ARE the scale in order, so the route comes from the same
    // position-true path builder every scale drill uses — no greedy
    // note-by-note placement that can wander off the position. Each node is
    // tagged lower/upper by its pitch class in the tetrachord road.
    const modeId = pickingModeId(context);
    const road = M.tetrachordsOf(context.tonic, modeId);
    const lowerPcs = new Set(road.lower.map((note) => note.pc));
    const nodes = pickingScalePathNodes(context, 8);
    return nodes.map((node, index) => Object.assign({}, node, {
      chunk: index < nodes.length - 1 && node.note && lowerPcs.has(node.note.pc) && index < 4 ? "lower" : "upper"
    }));
  }

  function pickingPivotNodes(context) {
    // Home phrase ending ON the pivot (= next band key's tonic), then the
    // destination's lower chunk launched from that pitch.
    const cycle = PK.BAND_KEY_CYCLE;
    const quality = ["minor", "harmonicMinor", "ousak"].includes(pickingModeId(context)) ? "minor" : "major";
    const fromIndex = Math.max(0, cycle.findIndex((stage) => stage.tonic === context.tonic && stage.quality === quality));
    const to = cycle[(fromIndex + 1) % cycle.length];
    const toModeId = bandStageModeId(to.quality);
    const pivotPc = PK.bandPivotPc(fromIndex);
    const home = pickingScalePathNodes(context, 6);
    const nodes = home.map((node) => Object.assign({}, node));
    const scale = M.scaleOf(context.tonic, pickingModeId(context));
    const pivotNote = scale.find((note) => note.pc === pivotPc) || scale[0];
    let anchor = nodes[nodes.length - 1] || null;
    const pivotPlacement = nearestPickingPlacement(pivotNote, anchor, context.position);
    if (pivotPlacement) { const n = Object.assign(pickingNode(pivotPlacement, pivotNote), { pivot: true }); nodes.push(n); anchor = n; }
    const destRoad = M.tetrachordsOf(to.tonic, toModeId);
    const dest = [];
    destRoad.lower.forEach((note, index) => {
      const placement = nearestPickingPlacement(note, anchor, context.position);
      if (placement) { const n = Object.assign(pickingNode(placement, note), { launch: index === 0 }); nodes.push(n); dest.push(n); anchor = n; }
    });
    // ...and walks back down to the pivot, the new key's tonic.
    dest.slice(0, -1).reverse().forEach((node) => nodes.push(Object.assign({}, node, { launch: false })));
    return nodes;
  }

  function pickingArpCircuitNodes(context) {
    const { chords } = M.buildProgression(context.tonic, pickingModeId(context), state.progId);
    const nodes = [];
    let anchor = null;
    chords.forEach((chord, chordIndex) => {
      const triad = chord.notes.filter((note) => ["R", "3", "b3", "5", "b5", "#5"].includes(note.role));
      const chunk = [];
      triad.concat(triad.length ? [triad[0]] : []).forEach((note) => {
        const placement = nearestPickingPlacement(note, anchor, context.position);
        if (!placement) return;
        const n = Object.assign(pickingNode(placement, note), { chordStart: false, chordSymbol: chord.symbol });
        chunk.push(n); anchor = n;
      });
      // Zig-zag like the chord chunks: the last chord descends, so the
      // circuit closes where it began instead of climbing out of position.
      if ((chords.length - 1 - chordIndex) % 2 === 0) chunk.reverse();
      if (chunk.length) chunk[0].chordStart = true;
      nodes.push.apply(nodes, chunk);
      anchor = chunk[chunk.length - 1] || anchor;
    });
    return nodes;
  }

  function pickingSequenceLadderNodes(context) {
    const modeId = pickingModeId(context);
    const { chords } = M.buildProgression(context.tonic, modeId, state.progId);
    const cell = pickingScalePathNodes(context, 6);
    const nodes = [];
    const pushCell = (phase, startNote) => {
      let anchor = nodes[nodes.length - 1] || null;
      if (startNote) {
        const placement = nearestPickingPlacement(startNote, anchor, context.position);
        if (placement) { nodes.push(Object.assign(pickingNode(placement, startNote), { cellStart: true, cellPhase: phase })); anchor = nodes[nodes.length - 1]; }
      }
      cell.slice(startNote ? 1 : 0).forEach((node, index) => {
        if (startNote) {
          // The restatement lives in the ANCHOR's register: each cell note is
          // re-placed by the chained window scorer, not copied at its home
          // frets — mimisis restates near the chord tone, it does not leap
          // back across the neck to the original shape.
          const placement = node.note && nearestPickingPlacement(node.note, anchor, context.position);
          if (placement) {
            const replaced = Object.assign(pickingNode(placement, node.note), { cellPhase: phase });
            nodes.push(replaced); anchor = replaced;
          }
          return;
        }
        nodes.push(Object.assign({}, node, { cellStart: index === 0, cellPhase: phase }));
      });
    };
    pushCell("state the cell", null);
    const anchorChord = chords[1] || chords[0];
    const anchorTone = anchorChord.notes.find((note) => note.role === "R") || anchorChord.notes[0];
    pushCell(`restate on ${anchorChord.symbol}`, anchorTone);
    pushCell("vary, then resolve", null);
    return nodes;
  }

  function pickingDescentNodes(context) {
    const run = M.descendingRun(context.tonic, pickingModeId(context));
    const nodes = [];
    let anchor = null;
    const scale = M.scaleOf(context.tonic, pickingModeId(context));
    run.forEach((tone) => {
      const pc = ((tone.midi % 12) + 12) % 12;
      const note = scale.find((entry) => entry.pc === pc) || { pc, name: "·", degree: "·" };
      const placement = nearestPickingPlacement(note, anchor, context.position);
      if (placement) { const n = pickingNode(placement, note); nodes.push(n); anchor = n; }
    });
    return nodes;
  }

  function pickingTransposeNodes(context) {
    // Phrase in the reference tonic D, a cue chord, the phrase in the cue key
    // (the next band key). The testimony warrants the mechanic; the phrase is
    // generated.
    const phrase = pickingScalePathNodes(Object.assign({}, context, { tonic: "D" }), 8)
      .map((node, index) => Object.assign({}, node, { phraseStart: index === 0, keyLabel: "phrase in D" }));
    const cycle = PK.BAND_KEY_CYCLE;
    const cueStage = cycle[(Math.max(0, cycle.findIndex((stage) => stage.tonic === "D")) + 1) % cycle.length];
    const cueModeId = bandStageModeId(cueStage.quality);
    const cueChord = M.buildProgression(cueStage.tonic, cueModeId, M.PROGRESSIONS[cueModeId][0].id).chords[0];
    const cueNode = Object.assign({}, phrase[phrase.length - 1] || {}, { cue: true, note: { degree: "cue", name: cueChord.symbol } });
    const target = pickingScalePathNodes(Object.assign({}, context, { tonic: cueStage.tonic, modeId: cueModeId }), 8)
      .map((node, index) => Object.assign({}, node, { phraseStart: index === 0, keyLabel: `same phrase in ${cueChord.symbol}` }));
    const home = target.slice(0, -1).reverse().map((node) => Object.assign({}, node, { phraseStart: false, keyLabel: `home in ${cueChord.symbol}` }));
    return phrase.concat([cueNode]).concat(target).concat(home);
  }

  function pickingSkipThirdsNodes(context) {
    // Broken thirds on the routed road: 1-3, 2-4, 3-5... up, then 8-6, 7-5...
    // back down - the loop closes on the note it began with.
    const road = pickingScalePathNodes(context, 8);
    const nodes = [];
    for (let index = 0; index + 2 < road.length; index++) {
      nodes.push(Object.assign({}, road[index], { pairStart: true }));
      nodes.push(Object.assign({}, road[index + 2]));
    }
    for (let index = road.length - 1; index - 2 >= 0; index--) {
      nodes.push(Object.assign({}, road[index], { pairStart: true }));
      nodes.push(Object.assign({}, road[index - 2]));
    }
    return nodes;
  }

  // Rhythm comp voicings: full shapes on guitar, compact four-note grips on
  // three- and four-course instruments, or triads anywhere. The same pattern
  // therefore plays on every instrument.
  const PICKING_STRING_SETS = ["top4", "mid4", "low4"];
  function pickingCompVoicings(chord, fullOnly) {
    if (PICKING_STRING_SETS.includes(state.picking.comp.voicing) && !fullOnly) {
      const cut = pickingStringSetVoicings(chord, state.picking.comp.voicing);
      if (cut.length) return cut;
    }
    if (state.picking.comp.voicing === "triad" && !fullOnly) {
      const triadId = TR.TRIAD_OF[chord.quality] || "maj";
      return TR.allShapes(chord.rootPc, triadId, spellPc).filter((shape) => shape.placements.every((placement) => placement.fret <= 15));
    }
    const isGuitar = /^guitar/.test(window.Tuning.currentId());
    const full = isGuitar && GV ? GV.fullVoicings(chord) : [];
    return full.length ? full : compactFourVoicings(chord);
  }

  function pickingCompBars(context) {
    const modeId = pickingModeId(context);
    const { chords } = M.buildProgression(context.tonic, modeId, state.progId);
    const lowOf = (voicing) => {
      const frets = voicing.placements.map((placement) => placement.fret).filter((fret) => fret > 0);
      return frets.length ? Math.min.apply(null, frets) : 0;
    };
    let anchor = context.position;
    const bars = [];
    chords.forEach((chord) => {
      const voicings = pickingCompVoicings(chord);
      if (!voicings.length) return;
      // Voice-lead: the shape nearest the last one (the first nearest the position).
      const voicing = voicings.slice().sort((left, right) => Math.abs(lowOf(left) - anchor) - Math.abs(lowOf(right) - anchor))[0];
      anchor = lowOf(voicing);
      const tones = voicing.placements
        .map((placement) => pickingNode(placement, Object.assign({ pc: placement.note && placement.note.pc }, placement.note || {})))
        .sort((left, right) => left.midi - right.midi);
      const pcOf = (node) => ((node.midi % 12) + 12) % 12;
      const fifths = chord.notes.filter((note) => String(note.role).includes("5")).map((note) => note.pc);
      const bass = tones.find((node) => pcOf(node) === chord.rootPc) || tones[0];
      const alt = tones.find((node) => fifths.includes(pcOf(node))) || bass;
      const bar = {
        symbol: chord.symbol, degreeLabel: chord.degreeLabel, tones, placements: voicing.placements,
        bass, alt, top: tones[tones.length - 1]
      };
      for (let count = 0; count < barsFor(chord); count++) bars.push(bar);
    });
    return bars;
  }

  // Open courses walked low to high AND back, so a looping course drill never
  // leaps from the top course to the bottom one at the seam.
  function pickingOpenCourseLoop() {
    const open = pickingOpenCourseNodes();
    return open.concat(open.slice(1, -1).reverse());
  }

  // Frets 0..15 of the melody course: the finger-pair and finger-cell drills
  // walk it by fret, with no scale to think about.
  function pickingChromaticCourse() {
    const open = window.Tuning.open();
    const stringIndex = open.length - 1;
    const names = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
    return Array.from({ length: 16 }, (_, fret) => {
      const pc = ((open[stringIndex] + fret) % 12 + 12) % 12;
      return pickingNode({ stringIndex, fret }, { degree: `fret ${fret}`, name: names[pc], roleLabel: `f${fret}`, colorGroup: "scaledeg", pc });
    });
  }

  // Course roll: each progression bar's grip reduced to three ADJACENT
  // courses (the highest such set), low to high.
  function pickingRollBars(context) {
    return pickingCompBars(context).map((bar) => {
      const byCourse = bar.tones.slice().sort((left, right) => left.stringIndex - right.stringIndex);
      let trio = null;
      for (let index = byCourse.length - 3; index >= 0 && !trio; index--) {
        const set = byCourse.slice(index, index + 3);
        if (set[1].stringIndex === set[0].stringIndex + 1 && set[2].stringIndex === set[1].stringIndex + 1) trio = set;
      }
      return Object.assign({}, bar, { trio: trio || (byCourse.length >= 3 ? byCourse.slice(-3) : null) });
    }).filter((bar) => bar.trio);
  }

  // Diatonic 3rds on two adjacent courses: the lower note from the
  // in-position box road, the upper a 3rd above on the next course up,
  // inside a three-fret reach. Up the dromos and back.
  function pickingDyadNodes(context) {
    const box = P.buildPath(context.tonic, pickingModeId(context), {
      layout: "box", position: context.position, startDegree: 1, startString: 0, firstStroke: state.picking.firstStroke, updown: false
    });
    const road = box ? box.nodes : [];
    const open = window.Tuning.open();
    const pairs = [];
    for (let index = 0; index + 2 < road.length && pairs.length < 7; index++) {
      const lower = road[index], third = road[index + 2];
      // The next course up in PITCH among the two neighbours: course + 1 on
      // a monotonic tuning; on the laouto the G course's other neighbour, C,
      // also sits above it.
      const reach = (stringIndex) => {
        if (stringIndex < 0 || stringIndex >= open.length || open[stringIndex] <= open[lower.stringIndex]) return null;
        const at = third.midi - open[stringIndex];
        return at < 0 || at > 15 || Math.abs(at - lower.fret) > 3 ? null : at;
      };
      const course = reach(lower.stringIndex + 1) != null ? lower.stringIndex + 1 : lower.stringIndex - 1;
      const fret = reach(course);
      if (fret == null) continue;
      pairs.push({
        lower: Object.assign({}, lower),
        upper: pickingNode({ stringIndex: course, fret }, Object.assign({}, third.note)),
        label: `${(lower.note && lower.note.degree) || "·"}-${(third.note && third.note.degree) || "·"}`
      });
    }
    return pairs.concat(pairs.slice(1, -1).reverse());
  }

  // The position's scale notes low to high, with the tonic that has the
  // most room on both sides marked as the equator.
  function pickingEquatorPool(context) {
    const box = P.buildPath(context.tonic, pickingModeId(context), {
      layout: "box", position: context.position, startDegree: 1, startString: 0, firstStroke: state.picking.firstStroke, updown: false
    });
    const seen = new Set();
    const pool = (box ? box.nodes : []).slice().sort((left, right) => left.midi - right.midi)
      .filter((node) => !seen.has(node.midi) && seen.add(node.midi)).map((node) => Object.assign({}, node));
    const tonicPc = M.parseName(context.tonic).pc;
    let best = 0, room = -1;
    pool.forEach((node, index) => {
      const pc = ((node.midi % 12) + 12) % 12;
      const space = Math.min(index, pool.length - 1 - index);
      if (pc === tonicPc && space > room) { best = index; room = space; }
    });
    pool.tonicIndex = best;
    return pool;
  }

  // Go back and get it: the marked spot of another drill, from that note to
  // the next rhythm-group start (so the landing is part of the fix), with
  // the strokes it had in the drill. No mark: the picked dromos line's
  // first course change.
  function pickingSeamNodes(context) {
    const seam = state.picking.seam;
    const sourceId = seam && seam.exerciseId !== "seam-loop" ? seam.exerciseId : "picked-dromos-line";
    const saved = { exerciseId: state.picking.exerciseId, variant: state.picking.variant };
    let session = null;
    try {
      state.picking.exerciseId = sourceId;
      state.picking.variant = seam ? seam.variant : "alternate";
      session = buildPickingSession(context);
    } finally {
      state.picking.exerciseId = saved.exerciseId;
      state.picking.variant = saved.variant;
    }
    const nodes = session ? session.nodes : [];
    if (nodes.length < 2) return [];
    let start = seam ? Math.min(Math.max(0, seam.index), nodes.length - 2) : 0;
    if (!seam) {
      const change = nodes.findIndex((node, index) => index > 0 && node.stringIndex !== nodes[index - 1].stringIndex);
      start = change > 0 ? change - 1 : 0;
    }
    let end = -1;
    for (let index = start + 2; index < nodes.length && index - start <= 7; index++) {
      if (nodes[index].rhythmBeat && nodes[index].rhythmGroup !== (nodes[index - 1] || {}).rhythmGroup) { end = index; break; }
    }
    if (end < 0) end = Math.min(nodes.length - 1, start + 3);
    return nodes.slice(start, end + 1).map((node) => {
      const copy = Object.assign({}, node, { note: Object.assign({}, node.note || {}) });
      ["rhythmBeat", "rhythmFirst", "rhythmGroup", "crossing", "passRepeat", "order", "hold"].forEach((key) => delete copy[key]);
      if (copy.durMult > 4) copy.durMult = 1;
      return copy;
    });
  }

  function pickingSeamLabel() {
    const seam = state.picking.seam;
    if (!seam) return "No spot marked yet: looping the first course change of the picked dromos line. In any drill, tap the note that broke and press Loop this spot.";
    return `Looping ${PK.byId(seam.exerciseId).title} from note ${seam.index + 1} to the next group start, with the strokes it had there.`;
  }

  // Phrase workbench pool: the route's scale notes in ascending pitch, each
  // placed on the neck, starting on the chosen degree. The library sequences
  // the pool into cells and drives it with the chosen right-hand pattern.
  function pickingWorkbenchPool(context) {
    const wb = state.picking.workbench;
    const modeId = pickingModeId(context);
    const scale = M.scaleOf(context.tonic, modeId);
    const startNote = scale[wb.startDegree] || scale[0];
    const open = window.Tuning.open();
    let pool = [];
    if (wb.route === "top" || wb.route === "middle") {
      const stringIndex = wb.route === "top" ? open.length - 1 : Math.max(0, open.length - 2);
      for (let fret = 0; fret <= 15; fret++) {
        const pc = ((open[stringIndex] + fret) % 12 + 12) % 12;
        const note = scale.find((item) => item.pc === pc);
        if (note) pool.push(pickingNode({ stringIndex, fret }, Object.assign({}, note)));
      }
    } else {
      const path = P.buildPath(context.tonic, modeId, {
        layout: wb.route === "diagonal" ? "3nps" : "box", position: context.position,
        startDegree: wb.route === "diagonal" ? wb.startDegree + 1 : 1, startString: crossStartString(wb.route === "diagonal" ? "3nps" : "box", 0),
        firstStroke: state.picking.firstStroke, updown: false
      });
      pool = path ? path.nodes.map((node) => Object.assign({}, node)) : [];
    }
    // The library rotates (two-way) or trims (one-way) to the start degree.
    pool.startIndex = Math.max(0, pool.findIndex((node) => node.note && node.note.pc === startNote.pc));
    return pool;
  }

  function pickingTraversalNodes() {
    // Every course low to high and back: the countdown's crossing chain.
    const open = pickingOpenCourseNodes();
    const order = [];
    for (let i = 0; i < open.length; i++) order.push(i);
    for (let i = open.length - 2; i >= 0; i--) order.push(i);
    return order.map((stringIndex) => Object.assign({}, open[stringIndex]));
  }

  function pickingMonopeniesNodes(context) {
    if (state.picking.variant === "fretted") {
      // Fretted tier: 1-2-3-4 chromatic cell on each course at the position.
      const open = window.Tuning.open();
      const base = Math.max(1, context.position || 1);
      const nodes = [];
      open.forEach((openMidi, stringIndex) => {
        for (let step = 0; step < 4; step++) {
          const fret = base + step;
          const midi = openMidi + fret;
          nodes.push({
            stringIndex, fret, midi,
            freq: 440 * Math.pow(2, (midi - 69) / 12),
            note: { degree: String(step + 1), name: "·", roleLabel: String(step + 1), colorGroup: "scaledeg", pc: ((midi % 12) + 12) % 12 }
          });
        }
      });
      return nodes;
    }
    return pickingTraversalNodes();
  }

  // Even counts (FR-94): the dromos in position with two or four notes on
  // every course, from the top course down and back up. Three notes on a
  // course become four by turning back one step; one note is played twice.
  function pickingEvenCountNodes(context) {
    const box = P.buildPath(context.tonic, pickingModeId(context), {
      layout: "box", position: context.position, startDegree: 1, startString: 0, firstStroke: "down", updown: false
    });
    const byCourse = {};
    (box ? box.nodes : []).forEach((node) => { (byCourse[node.stringIndex] = byCourse[node.stringIndex] || []).push(node); });
    const courses = Object.keys(byCourse).map(Number).sort((a, b) => a - b);
    if (courses.length < 2) return [];
    const group = (course, descending) => {
      const notes = byCourse[course].slice().sort((a, b) => a.midi - b.midi);
      let line = notes.length >= 4 ? notes.slice(0, 4) : notes.length === 3 ? [notes[0], notes[1], notes[2], notes[1]] : notes.length === 2 ? notes : [notes[0], notes[0]];
      if (descending) line = notes.length >= 4 ? notes.slice(-4).reverse() : notes.length === 3 ? [notes[2], notes[1], notes[0], notes[1]] : notes.length === 2 ? [notes[1], notes[0]] : line;
      return line.map((node, index) => Object.assign({}, node, { evenCount: line.length, courseStart: index === 0 }));
    };
    const down = courses.slice().reverse().map((course) => group(course, true));
    const up = courses.map((course) => group(course, false));
    return down.concat(up).flat();
  }

  function pickingCrossingCellNodes(context) {
    // A two-course cell from the in-position box road: up to three notes on
    // one course, up to two on the course above it - the flip material.
    // Always the in-position box road: an along-the-string route has one
    // course and left this drill with nothing to play.
    const box = P.buildPath(context.tonic, pickingModeId(context), {
      layout: "box", position: context.position, startDegree: 1, startString: 0, firstStroke: state.picking.firstStroke, updown: false
    });
    const road = box ? box.nodes.slice(0, 12) : [];
    const byCourse = {};
    road.forEach((node) => { (byCourse[node.stringIndex] = byCourse[node.stringIndex] || []).push(node); });
    const courses = Object.keys(byCourse).map(Number).sort((a, b) => a - b);
    let best = null;
    const openMidi = window.Tuning.open();
    for (let i = 0; i + 1 < courses.length; i++) {
      // The cell climbs: skip a pair whose next course sounds lower (the
      // laouto's C course sits above its G course in pitch).
      if (openMidi[courses[i + 1]] <= openMidi[courses[i]]) continue;
      const lower = byCourse[courses[i]], upper = byCourse[courses[i + 1]];
      if (!best || Math.min(lower.length, 3) + Math.min(upper.length, 2) > best.score) {
        best = { lower, upper, score: Math.min(lower.length, 3) + Math.min(upper.length, 2) };
      }
    }
    if (!best) return [];
    return best.lower.slice(0, 3).map((node) => Object.assign({}, node, { cell: "lower" }))
      .concat(best.upper.slice(0, 2).map((node) => Object.assign({}, node, { cell: "upper" })));
  }

  function pickingTriadLadderNodes(context) {
    // The same chord three times up the neck: root position, then each
    // inversion in the next window up, then back down. Placements ascend by
    // exact midi so every shape is the chord, never a re-voicing.
    const modeId = pickingModeId(context);
    const { chords } = M.buildProgression(context.tonic, modeId, state.progId);
    const tonicChord = chords.find((chord) => chord.notes.some((note) => note.role === "R" && note.pc === M.parseName(context.tonic).pc)) || chords[0];
    const triad = [
      tonicChord.notes.find((note) => note.role === "R"),
      tonicChord.notes.find((note) => String(note.role).includes("3")),
      tonicChord.notes.find((note) => String(note.role).includes("5"))
    ].filter(Boolean);
    if (triad.length < 3) return [];
    const open = window.Tuning.open();
    const all = FB.allTonePositions(triad).filter((placement) => placement.fret <= 15);
    const midiOf = (placement) => open[placement.stringIndex] + placement.fret;
    const lowestRoot = all.filter((placement) => placement.note.pc === triad[0].pc)
      .sort((left, right) => midiOf(left) - midiOf(right))[0];
    if (!lowestRoot) return [];
    const labels = ["root position · 1-3-5", "1st inversion · 3-5-1", "2nd inversion · 5-1-3"];
    const rotations = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
    const climb = [];
    let floorMidi = midiOf(lowestRoot);
    // "A higher course" means higher in pitch order (the same as the index
    // everywhere but the re-entrant laouto).
    const rank = coursePitchRank();
    rotations.forEach((rotation, inversionIndex) => {
      let prevMidi = floorMidi - 1;
      let prevString = -1;
      const shape = [];
      rotation.forEach((toneIndex, noteIndex) => {
        const tone = triad[toneIndex];
        // A shape is a GRIP: each tone sits on a higher course than the last
        // (falling back to any course only when the tuning runs out), so the
        // ladder never degrades into a one-string crawl.
        // Each shape STARTS on the root shape's course, so the three
        // inversions are three climbing windows on one string set - the
        // ladder form - instead of collapsing onto the open strings.
        const pool = all.filter((placement) => placement.note.pc === tone.pc && midiOf(placement) > prevMidi
          && (noteIndex > 0 || placement.stringIndex === lowestRoot.stringIndex));
        const climbing = pool.filter((placement) => rank[placement.stringIndex] > prevString);
        // After the shape's first note fixes the window, later tones stay in
        // that window (closest fret wins) - a CLOSED, movable shape, not a
        // voicing that borrows open strings and stops being transposable.
        const baseFret = shape.length ? shape[0].placement.fret : null;
        const usable = climbing.length ? climbing : pool;
        // Pitch first, window second: the tone is the NEXT chord tone above
        // the previous one (exact midi), and only among placements of that
        // pitch does window proximity choose - otherwise fret-closeness can
        // grab the right note name an octave too high.
        const targetMidi = usable.length ? Math.min.apply(null, usable.map(midiOf)) : null;
        const candidates = usable.filter((placement) => midiOf(placement) === targetMidi)
          .sort((left, right) => baseFret == null
            ? left.fret - right.fret
            : Math.abs(left.fret - baseFret) - Math.abs(right.fret - baseFret));
        if (candidates.length) {
          shape.push({ placement: candidates[0], tone });
          prevMidi = midiOf(candidates[0]);
          prevString = rank[candidates[0].stringIndex];
        }
      });
      if (shape.length === 3) {
        shape.forEach((entry, noteIndex) => climb.push(Object.assign(pickingNode(entry.placement, entry.tone), {
          inversionStart: noteIndex === 0, positionShift: noteIndex === 0, inversionLabel: labels[inversionIndex]
        })));
        floorMidi = midiOf(shape[0].placement) + (inversionIndex === 0 ? 3 : 3);
      }
    });
    const descent = climb.slice(0, Math.max(0, climb.length - 3)).reverse().map((node, index) => Object.assign({}, node, {
      inversionStart: index % 3 === 0, positionShift: index % 3 === 0,
      inversionLabel: (node.inversionLabel || "") + " · down"
    }));
    return climb.concat(descent);
  }

  function pickingCourseTargetNodes() {
    // The targeting map: walk every course up and down, then every skip
    // pair (both directions). Built from the LIVE tuning so the 3-course
    // trichordo gets a valid map too, not an out-of-range course index.
    const open = pickingOpenCourseNodes();
    const last = open.length - 1;
    const order = [];
    for (let i = 0; i <= last; i++) order.push(i);
    for (let i = last - 1; i >= 0; i--) order.push(i);
    for (let from = 0; from <= last; from++) {
      for (let to = from + 2; to <= last; to++) { order.push(from, to, from); }
    }
    return order.map((stringIndex, index) => Object.assign({}, open[stringIndex], {
      skip: index > 0 && Math.abs(stringIndex - order[index - 1]) > 1
    }));
  }

  function pickingNeckLadderNodes(context) {
    // The same octave road rebuilt in each practical position, lowest to
    // highest and back down. Positions come from the app's own position
    // model; the ladder ORDER is Dromos design, stated in the exercise copy.
    const modeId = pickingModeId(context);
    // The ladder uses the box layout: every rung is a one-position window
    // played ACROSS all four courses, and the windows climb the whole neck.
    // Overlapping windows are thinned so each shift is a real hand move.
    const options = { layout: "box", startDegree: 1, firstStroke: state.picking.firstStroke, updown: false };
    const allRungs = P.positionsFor(context.tonic, modeId, options, context.position)
      .filter((rung) => rung.lowFret <= 12)
      .sort((left, right) => left.lowFret - right.lowFret);
    let ladder = [];
    allRungs.forEach((rung) => {
      if (!ladder.length || rung.lowFret >= ladder[ladder.length - 1].lowFret + 3) ladder.push(rung);
    });
    ladder = ladder.slice(0, 4);
    if (!ladder.length) ladder = [{ position: context.position, lowFret: context.position }];
    const segment = (rung) => {
      const path = P.buildPath(context.tonic, modeId, Object.assign({}, options, { position: rung.position }));
      if (!path) return [];
      // The box window often opens below the tonic; the road is 1 → 8.
      const start = path.nodes.findIndex((node) => node.note && String(node.note.degree) === "1");
      const from = start >= 0 ? start : 0;
      return path.nodes.slice(from, from + 8);
    };
    const nodes = [];
    ladder.forEach((rung) => segment(rung).forEach((node, index) => nodes.push(Object.assign({}, node, {
      positionShift: index === 0, positionLabel: `near fret ${rung.lowFret}`
    }))));
    ladder.slice(0, -1).reverse().forEach((rung) => segment(rung).reverse().forEach((node, index) => nodes.push(Object.assign({}, node, {
      positionShift: index === 0, positionLabel: `back to ${rung.lowFret}`
    }))));
    return nodes;
  }

  function pickingArpChunkNodes(context) {
    // Root-3rd-5th-octave per chord of the active progression. The octave is
    // placed at the exact midi an octave above the chunk's root so the top of
    // every chunk is a real launch note, never a unison restatement.
    const modeId = pickingModeId(context);
    const { chords } = M.buildProgression(context.tonic, modeId, state.progId);
    const openMidi = window.Tuning.open();
    const nodes = [];
    let anchor = null;
    chords.forEach((chord, chordIndex) => {
      const chunk = [];
      const triad = [
        chord.notes.find((note) => note.role === "R"),
        chord.notes.find((note) => String(note.role).includes("3")),
        chord.notes.find((note) => String(note.role).includes("5"))
      ].filter(Boolean);
      if (!triad.length) return;
      // A chunk is a GRIP, not a line: the triad sits as one in-position
      // hand shape across the courses (same placement model as the
      // arpeggio-arrival drill), never chained up a single string.
      const grip = FB.findGrip(triad, context.position);
      let rootNode = null;
      triad.forEach((tone, index) => {
        const placement = (grip && grip.placements.find((item) => item.note.pc === tone.pc))
          || nearestPickingPlacement(tone, anchor, context.position);
        if (!placement) return;
        const node = Object.assign(pickingNode(placement, tone), { chordStart: false, chordSymbol: chord.symbol });
        chunk.push(node); anchor = node;
        if (index === 0) rootNode = node;
      });
      if (rootNode) {
        const targetMidi = rootNode.midi + 12;
        const octaveCourseCost = [0, 1.4, 7, 11];
        const octaveScore = (placement) =>
          Math.abs(placement.fret - anchor.fret) +
          octaveCourseCost[Math.min(3, Math.abs(placement.stringIndex - anchor.stringIndex))] +
          (placement.fret < context.position - 1 || placement.fret > context.position + 5 ? 6 : 0);
        const tops = FB.allTonePositions([triad[0]])
          .filter((placement) => placement.fret <= 15 && openMidi[placement.stringIndex] + placement.fret === targetMidi)
          .sort((left, right) => octaveScore(left) - octaveScore(right));
        if (tops.length) {
          const node = Object.assign(
            pickingNode(tops[0], Object.assign({}, triad[0], { degree: "8", roleLabel: "8", colorGroup: "root" })),
            { chordSymbol: chord.symbol, octaveTop: true });
          chunk.push(node); anchor = node;
        }
      }
      // Zig-zag: chunks alternate up (R-3-5-8) and down (8-5-3-R), arranged
      // so the LAST chunk descends - the hand stays in its window and the
      // loop returns to where it began instead of leaping.
      if ((chords.length - 1 - chordIndex) % 2 === 0) chunk.reverse();
      if (chunk.length) chunk[0].chordStart = true;
      nodes.push.apply(nodes, chunk);
      anchor = chunk[chunk.length - 1] || anchor;
    });
    return nodes;
  }

  function pickingContourNodes(context) {
    return pickingScalePathNodes(context, 8);
  }

  // ---- Spread triads (FR-86) ---------------------------------------------
  // A spread (open) triad is a close triad with its middle voice moved up an
  // octave: 1-5-3, 3-1-5, 5-3-1. One note per string with a string skipped,
  // so the shape suits any instrument tuned in fourths (guitar strings 4 to 1
  // and tetrachordo C F A D share the same fret pattern).
  const SPREAD_MAX_FRET = 17;
  const spreadMod = (value) => ((value % 12) + 12) % 12;
  const spreadUp = (from, pc) => from + (spreadMod(pc - from) || 12);
  // The four-string group a drill works in: the top four by default; the
  // guitar can also use the middle and low groups. Three-course instruments
  // use all three courses (no course to skip).
  // A re-entrant tuning (the laouto, C3 G2 D3 A3, in fifths) works on its
  // highest run of rising courses, G D A: in fifths a spread fits three
  // neighbouring courses with no skip.
  function spreadGroup(kind) {
    const count = window.Tuning.open().length;
    if (count < 4) return [0, count - 1];
    const tail = risingTailStart();
    if (tail > count - 4) return [tail, count - 1];
    if (kind === "middle" && count >= 5) return [count - 5, count - 2];
    if (kind === "low" && count >= 6) return [count - 6, count - 3];
    return [count - 4, count - 1];
  }
  // The triad on one degree of the dromos, as close root-position tones.
  function spreadDegreeTriad(scale, degree) {
    const root = scale[degree % 7], third = scale[(degree + 2) % 7], fifth = scale[(degree + 4) % 7];
    const i3 = spreadMod(third.off - root.off), i5 = spreadMod(fifth.off - root.off);
    const quality = i3 === 4 ? (i5 === 8 ? "aug" : "maj") : (i5 === 6 ? "dim" : "min");
    return {
      degree, quality, symbol: root.name + { maj: "", min: "m", dim: "°", aug: "+" }[quality],
      tones: [{ pc: root.pc, role: "1", name: root.name }, { pc: third.pc, role: i3 === 4 ? "3" : "♭3", name: third.name }, { pc: fifth.pc, role: i5 === 7 ? "5" : i5 === 6 ? "♭5" : "♯5", name: fifth.name }]
    };
  }
  // Voice order of a spread from its close inversion: the middle voice goes up.
  function spreadOrder(tones, inversion) {
    const close = [tones[inversion % 3], tones[(inversion + 1) % 3], tones[(inversion + 2) % 3]];
    return [close[0], close[2], close[1]];
  }
  function spreadOnStrings(order, bassMidi, strings) {
    const open = window.Tuning.open();
    const mid = spreadUp(bassMidi, order[1].pc), top = spreadUp(mid, order[2].pc);
    const midis = [bassMidi, mid, top];
    const frets = midis.map((midi, index) => midi - open[strings[index]]);
    if (frets.some((fret) => fret < 0 || fret > SPREAD_MAX_FRET)) return null;
    const fretted = frets.filter((fret) => fret > 0);
    const stretch = fretted.length ? Math.max.apply(null, fretted) - Math.min.apply(null, fretted) : 0;
    return { strings: strings.slice(), frets, midis, stretch, order };
  }
  // Every playable spread of a triad inside a string group, one per bass
  // pitch and inversion, on its narrowest string set. bassString pins the
  // bass to one string (the ladder); otherwise any string of the group.
  function spreadVoicings(tones, group, options) {
    const opts = options || {};
    const open = window.Tuning.open();
    const [low, high] = group;
    const needSkip = high - low >= 3;
    const out = [];
    const inversions = opts.inversions || [0, 1, 2];
    inversions.forEach((inversion) => {
      const order = spreadOrder(tones, inversion);
      for (let bass = low; bass <= high - 2; bass++) {
        if (opts.bassString != null && bass !== opts.bassString) continue;
        for (let fret = 0; fret <= SPREAD_MAX_FRET; fret++) {
          const bassMidi = open[bass] + fret;
          if (spreadMod(bassMidi) !== order[0].pc) continue;
          let best = null;
          for (let mid = bass + 1; mid <= high - 1; mid++) {
            for (let top = mid + 1; top <= high; top++) {
              if (needSkip && top - bass < 3) continue;
              const voicing = spreadOnStrings(order, bassMidi, [bass, mid, top]);
              if (!voicing || voicing.stretch > (opts.maxStretch || 4)) continue;
              const mean = voicing.frets.reduce((sum, value) => sum + value, 0) / 3;
              if (!best || voicing.stretch < best.stretch || (voicing.stretch === best.stretch && mean < best.mean)) best = Object.assign(voicing, { mean });
            }
          }
          if (best) out.push(Object.assign(best, { inversion }));
        }
      }
    });
    return out.sort((left, right) => left.mean - right.mean || left.midis[0] - right.midis[0]);
  }
  const SPREAD_INVERSION_NAME = ["root in the bass", "3rd in the bass", "5th in the bass"];
  const spreadShapeName = (voicing) => voicing.order.map((tone) => tone.role).join("-");
  const spreadMean = (voicing) => voicing.frets.reduce((sum, value) => sum + value, 0) / 3;
  // The voicing that moves least from the last one: pitch motion first, then
  // the hand's travel along the neck.
  function spreadNearest(voicings, previous, position) {
    if (!voicings.length) return null;
    const cost = (voicing) => previous
      ? voicing.midis.reduce((sum, midi, index) => sum + Math.abs(midi - previous.midis[index]), 0) + 0.6 * Math.abs(spreadMean(voicing) - spreadMean(previous)) + 0.4 * voicing.stretch
      : Math.abs(spreadMean(voicing) - position) + 0.4 * voicing.stretch;
    return voicings.slice().sort((left, right) => cost(left) - cost(right))[0];
  }
  // One grip as three events. Ascending grips are down, down, up (Beato);
  // a descending grip alternates on from the stroke before it, so the pick
  // never takes two upstrokes in a row on the top string.
  function spreadGrip(voicing, info, strokes) {
    const descending = info.direction === "down";
    const indexes = descending ? [2, 1, 0] : [0, 1, 2];
    return indexes.map((voice, step) => {
      const tone = voicing.order[voice];
      let technique;
      if (!descending && info.pattern !== "alternate") technique = ["D", "D", "U"][step];
      else technique = strokes.last === "D" ? "U" : "D";
      strokes.last = technique;
      const node = pickingNode({ stringIndex: voicing.strings[voice], fret: voicing.frets[voice] }, {
        pc: tone.pc, degree: tone.role, name: tone.name || spellPc(tone.pc), roleLabel: tone.role,
        colorGroup: info.moving === voice || (info.colour && voice !== 0 && !/5/.test(tone.role) && tone.role !== "1") ? "target" : tone.role === "1" ? "root" : /3/.test(tone.role) ? "third" : "scaledeg"
      });
      return Object.assign(node, {
        presetTechnique: technique, chordStart: step === 0, chordSymbol: info.symbol,
        roadIndex: info.road, roadShort: info.roadShort || info.symbol, roadLabel: info.roadLabel || info.symbol, roadStart: step === 0 && info.roadStart !== false,
        moving: info.moving === voice,
        cue: step === 0 ? info.cue || `${info.symbol} · ${spreadShapeName(voicing)} · ${SPREAD_INVERSION_NAME[voicing.inversion]}` : step === 2 && technique === "U" && !descending ? "upstroke on the top note: the pick is already on its way back to the bass" : null,
        cueShort: step === 0 ? spreadShapeName(voicing) : null,
        phrase: `${info.symbol} · ${spreadShapeName(voicing)}`
      });
    });
  }

  // Drill 1: one chord's spreads up the neck on one bass string and back.
  function pickingSpreadLadderNodes(context) {
    const scale = M.scaleOf(context.tonic, pickingModeId(context));
    const triad = spreadDegreeTriad(scale, 0);
    const group = spreadGroup(state.picking.variant);
    const ladder = spreadVoicings(triad.tones, group, { bassString: group[0], maxStretch: 4 })
      .filter((voicing) => voicing.frets.every((fret) => fret <= 16))
      .sort((left, right) => left.midis[0] - right.midis[0]);
    if (ladder.length < 2) return [];
    const nodes = [], strokes = { last: "U" };
    const plan = ladder.map((voicing) => ({ voicing, direction: "up" })).concat(ladder.slice(1, -1).reverse().map((voicing) => ({ voicing, direction: "down" })));
    plan.forEach((step, index) => spreadGrip(step.voicing, {
      symbol: triad.symbol, road: index, roadShort: spreadShapeName(step.voicing), roadLabel: `${triad.symbol} ${spreadShapeName(step.voicing)}`, direction: step.direction,
      cue: `${triad.symbol} · ${spreadShapeName(step.voicing)}: ${SPREAD_INVERSION_NAME[step.voicing.inversion]}. ${step.direction === "up" ? "Hold the grip, then down, down, up." : "Coming back down: alternate."}`
    }, strokes).forEach((node) => nodes.push(node)));
    return nodes;
  }

  // Drill 2: the seven triads of the dromos on one string set, one shape
  // type the whole way, up the neck and back (Jens Larsen: keep the skip).
  // Three courses cannot skip a course, so the drills built on one shape
  // type or a chain fall back to the ladder there and say why.
  function spreadThreeCourseFallback(context, what) {
    const nodes = pickingSpreadLadderNodes(context);
    if (nodes.length) nodes[0].cue = `Three-course bouzouki: ${what} needs grips wider than five frets here, so this plays the ladder. Use tetrachordo, guitar or laouto for it.`;
    return nodes;
  }
  function pickingSpreadDiatonicNodes(context) {
    if (window.Tuning.open().length < 4) return spreadThreeCourseFallback(context, "one shape type through the dromos");
    const scale = M.scaleOf(context.tonic, pickingModeId(context));
    const inversion = Number(state.picking.variant) || 0;
    const group = spreadGroup("top");
    // Start on the tonic when the whole run fits the neck; otherwise on the
    // lowest degree that lets all eight chords fit (the run still covers
    // every chord of the dromos).
    const runFrom = (startDegree) => {
      const start = spreadDegreeTriad(scale, startDegree);
      const first = spreadVoicings(start.tones, group, { bassString: group[0], inversions: [inversion], maxStretch: 4 })
        .sort((left, right) => left.frets[0] - right.frets[0])[0];
      if (!first) return [];
      const list = [];
      let bassMidi = first.midis[0];
      for (let step = 0; step <= 7; step++) {
        const triad = spreadDegreeTriad(scale, startDegree + step);
        const order = spreadOrder(triad.tones, inversion);
        if (step > 0) bassMidi = spreadUp(bassMidi, order[0].pc);
        const voicing = spreadOnStrings(order, bassMidi, first.strings);
        if (!voicing) break;
        list.push({ triad, voicing: Object.assign(voicing, { inversion }) });
      }
      return list;
    };
    let chords = [];
    for (let startDegree = 0; startDegree < 7 && chords.length < 8; startDegree++) {
      const attempt = runFrom(startDegree);
      if (attempt.length > chords.length) chords = attempt;
    }
    if (chords.length < 3) return [];
    const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "I"];
    const plan = chords.concat(chords.slice(1, -1).reverse());
    const nodes = [], strokes = { last: "U" };
    plan.forEach((chord, index) => spreadGrip(chord.voicing, {
      symbol: chord.triad.symbol, road: index, roadShort: chord.triad.symbol, roadLabel: `${NUMERALS[chord.triad.degree % 7]} ${chord.triad.symbol}`,
      cue: `${NUMERALS[chord.triad.degree % 7]} ${chord.triad.symbol} (${chord.triad.quality === "maj" ? "major" : chord.triad.quality === "min" ? "minor" : chord.triad.quality === "dim" ? "diminished" : "augmented"}): same shape, the top note decides the quality`
    }, strokes).forEach((node) => nodes.push(node)));
    return nodes;
  }

  // Drill 3: one voice moves (Jared's etude). Start on the tonic spread high
  // on the neck; each chord moves one voice down one step of the dromos,
  // bottom, top, middle, which lands on the triad a third higher. Down the
  // chain and back up it.
  function pickingSpreadChainNodes(context) {
    const scale = M.scaleOf(context.tonic, pickingModeId(context));
    const open = window.Tuning.open();
    if (open.length < 4) return spreadThreeCourseFallback(context, "the one-voice chain");
    const group = spreadGroup("top");
    const [bassString, topString] = [group[0], group[1]];
    const midStrings = [];
    for (let string = bassString + 1; string < topString; string++) midStrings.push(string);
    const tonicPc = scale[0].pc;
    const VOICE_NAME = ["bass", "middle", "top"];
    const place = (midis, previous) => {
      let best = null;
      (midStrings.length ? midStrings : [bassString + 1]).forEach((mid) => {
        const strings = [bassString, mid, topString];
        const frets = midis.map((midi, index) => midi - open[strings[index]]);
        if (frets.some((fret) => fret < 0 || fret > SPREAD_MAX_FRET)) return;
        const fretted = frets.filter((fret) => fret > 0);
        const stretch = fretted.length ? Math.max.apply(null, fretted) - Math.min.apply(null, fretted) : 0;
        const travel = previous ? Math.abs(frets[1] - previous.frets[1]) : 0;
        if (!best || stretch + 0.2 * travel < best.score) best = { strings, frets, midis, stretch, score: stretch + 0.2 * travel };
      });
      return best;
    };
    const describe = (voices) => {
      // The chord is the degree whose triad these three scale steps spell.
      const classes = voices.map((step) => ((step % 7) + 7) % 7);
      const root = [0, 1, 2, 3, 4, 5, 6].find((degree) => classes.every((value) => [degree, (degree + 2) % 7, (degree + 4) % 7].includes(value)));
      const triad = spreadDegreeTriad(scale, root);
      const roleOf = (value) => triad.tones[[root, (root + 2) % 7, (root + 4) % 7].indexOf(value)];
      return { triad, order: classes.map(roleOf), inversion: [0, 1, 2].find((index) => classes[0] === [root, (root + 2) % 7, (root + 4) % 7][index]) };
    };
    // Start as high as the neck allows; a high tonic that runs off the top
    // of the neck starts an octave lower and runs part of the chain.
    const buildChain = (startFret) => {
      const tonicMidi = open[bassString] + startFret;
      const steps = [0, 4, 9];
      const list = [];
      let previous = null;
      for (let move = 0; move <= 21; move++) {
        if (move > 0) steps[[0, 2, 1][(move - 1) % 3]] -= 1;
        const voicing = place(steps.map((step) => pickingDegreeMidi(scale, tonicMidi, step)), previous);
        if (!voicing) break;
        const info = describe(steps);
        list.push(Object.assign(voicing, { order: info.order, inversion: info.inversion, triad: info.triad, moving: move > 0 ? [0, 2, 1][(move - 1) % 3] : null }));
        previous = voicing;
      }
      return list;
    };
    let chain = [];
    for (let fret = 16; fret >= 0 && chain.length < 22; fret--) {
      if (spreadMod(open[bassString] + fret) !== tonicPc) continue;
      const attempt = buildChain(fret);
      if (attempt.length > chain.length) chain = attempt;
    }
    // Stop on the last tonic in range (moves 7, 14 or 21), then climb back.
    const ends = [21, 14, 7].filter((end) => end < chain.length);
    const endAt = ends.length ? ends[0] : chain.length - 1;
    if (endAt < 3) return pickingSpreadLadderNodes(context);
    const down = chain.slice(0, endAt + 1);
    const plan = down.map((item) => ({ item, moving: item.moving })).concat(down.slice(0, -1).reverse().map((item, index, list) => ({ item, moving: down[down.length - 1 - index].moving })));
    const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII"];
    const nodes = [], strokes = { last: "U" };
    plan.forEach((step, index) => spreadGrip(step.item, {
      symbol: step.item.triad.symbol, road: index, roadShort: step.item.triad.symbol, roadLabel: `${NUMERALS[step.item.triad.degree]} ${step.item.triad.symbol}`,
      moving: step.moving,
      cue: index === 0 ? `${step.item.triad.symbol}: the tonic, high on the neck. Each chord moves one voice by one step.` : `${step.item.triad.symbol}: the ${VOICE_NAME[step.moving]} voice moves${index >= down.length ? " back up" : ""}; say the chord before you play it`
    }, strokes).forEach((node) => nodes.push(node)));
    return nodes;
  }

  // Drill 4: spread triads through the progression in one area, each chord
  // on the spread nearest the last (Marbin's three routes; Beato's closest
  // position). One ascending grip per beat.
  function pickingSpreadRouteNodes(context) {
    const modeId = pickingModeId(context);
    const { chords } = M.buildProgression(context.tonic, modeId, state.progId);
    const pulse = S.beatMap(S.byId(state.groove.styleId));
    const variant = state.picking.variant || "route1";
    const group = spreadGroup("top");
    const nodes = [], strokes = { last: "U" };
    let previous = null;
    chords.forEach((chord, chordIndex) => {
      const pick = (pattern) => chord.notes.find((note) => pattern.test(String(note.role)));
      const tones = [pick(/^R$/), pick(/^b?3$/) || pick(/^(sus)?4$/) || pick(/^b?2$/), pick(/^(#|b)?5$/)];
      if (tones.some((tone) => !tone)) return;
      const triadTones = tones.map((note, index) => ({ pc: note.pc, role: index === 0 ? "1" : pickingRoleLabel(note.role), name: note.name }));
      const inversions = variant === "roots" ? [0] : !previous ? [{ route1: 0, route2: 1, route3: 2 }[variant] || 0] : [0, 1, 2];
      let candidates = spreadVoicings(triadTones, group, { inversions, maxStretch: 4 });
      if (!candidates.length) candidates = spreadVoicings(triadTones, group, { maxStretch: 4 });
      const voicing = spreadNearest(candidates, previous, context.position);
      if (!voicing) return;
      const beats = barsFor(chord) * pulse.length;
      for (let beat = 0; beat < beats; beat++) spreadGrip(voicing, {
        symbol: chord.symbol, road: chordIndex, roadShort: chord.symbol, roadLabel: `${chord.degreeLabel} ${chord.symbol}`, roadStart: beat === 0,
        cue: beat === 0 ? `${chord.symbol}: ${spreadShapeName(voicing)}, ${previous ? "the nearest spread to the last chord" : "the route starts here"}` : null
      }, strokes).forEach((node, step) => nodes.push(Object.assign(node, beat > 0 ? { chordStart: false, cue: step === 2 ? node.cue : null, cueShort: null } : {})));
      previous = voicing;
    });
    return nodes;
  }

  // The tonic triad's spreads nearest the hand position, low to high: the
  // working set for the approach and colour drills.
  function spreadAreaGrips(tones, context) {
    const group = spreadGroup("top");
    const all = spreadVoicings(tones, group, { bassString: group[0], maxStretch: 4 }).sort((left, right) => left.midis[0] - right.midis[0]);
    if (!all.length) return [];
    let start = 0;
    all.forEach((voicing, index) => { if (Math.abs(spreadMean(voicing) - context.position - 2) < Math.abs(spreadMean(all[start]) - context.position - 2)) start = index; });
    start = Math.max(0, Math.min(start - 1, all.length - 3));
    return all.slice(start, start + 3);
  }

  // Drill 5: a lead-in note into each spread (Beato): a half step below the
  // bass, or the dromos's own neighbour, or a neighbour after the top note,
  // or the leading chord (V, or ♭II in ousak and hijaz) before the tonic.
  function pickingSpreadApproachNodes(context) {
    const modeId = pickingModeId(context);
    const scale = M.scaleOf(context.tonic, modeId);
    const offs = scale.map((note) => note.off);
    const triad = spreadDegreeTriad(scale, 0);
    const grips = spreadAreaGrips(triad.tones, context);
    if (!grips.length) return [];
    const variant = state.picking.variant || "chromatic";
    const open = window.Tuning.open();
    const nodes = [], strokes = { last: "U" };
    const lead = spreadDegreeTriad(scale, offs.includes(1) ? 1 : 4);
    const leadName = offs.includes(1) ? "♭II" : "V";
    const extra = (midi, stringIndex, label, cue) => {
      let fret = midi - open[stringIndex];
      const placement = fret >= 0 && fret <= SPREAD_MAX_FRET ? { stringIndex, fret } : pickingPlaceMidi(midi, { stringIndex, fret: Math.max(0, fret) }, context.position);
      // Below the lowest open string there is nowhere to put it: skip it.
      if (!placement) return null;
      const pc = spreadMod(midi);
      const scaleNote = scale.find((note) => note.pc === pc);
      const technique = strokes.last === "D" ? "U" : "D";
      strokes.last = technique;
      return Object.assign(pickingNode(placement, { pc, degree: label, name: scaleNote ? scaleNote.name : spellPc(pc), roleLabel: label, colorGroup: "target" }), { presetTechnique: technique, cue, cueShort: label });
    };
    const plan = grips.concat(grips.slice(0, -1).reverse());
    plan.forEach((voicing, index) => {
      const info = { symbol: triad.symbol, road: index, roadShort: spreadShapeName(voicing), roadLabel: `${triad.symbol} ${spreadShapeName(voicing)}`, pattern: "alternate" };
      if (variant === "lead") {
        const before = spreadNearest(spreadVoicings(lead.tones, spreadGroup("top"), { maxStretch: 4 }), voicing, context.position);
        if (before) spreadGrip(before, Object.assign({}, info, { symbol: lead.symbol, roadStart: true, cue: `${leadName} ${lead.symbol} leads in: pick the shape nearest the tonic grip` }), strokes).forEach((node) => nodes.push(node));
        spreadGrip(voicing, Object.assign({}, info, { roadStart: false, cue: `${triad.symbol}: the leading chord resolves here` }), strokes).forEach((node) => nodes.push(node));
        return;
      }
      if (variant === "neighbour") {
        spreadGrip(voicing, info, strokes).forEach((node) => nodes.push(node));
        const top = voicing.midis[2];
        let above = top + 1;
        while (!scale.some((note) => note.pc === spreadMod(above))) above++;
        const neighbour = extra(above, voicing.strings[2], "N", above - top > 1 ? "neighbour a whole step above the top: slide up to it, then let it go" : "neighbour: the next dromos note above the top, then let it go");
        if (neighbour) nodes.push(neighbour);
        return;
      }
      const bass = voicing.midis[0];
      let approach = bass - 1, label = "½", cue = "lead-in a half step below the bass: it resolves up into the grip";
      if (variant === "dromos") {
        const tonicBass = spreadMod(bass) === scale[0].pc;
        if (tonicBass && offs.includes(1)) { approach = bass + 1; label = "♭2"; cue = "the ♭2 above the tonic falls into it: the sound of ousak and hijaz"; }
        else { approach = bass - 1; while (!scale.some((note) => note.pc === spreadMod(approach))) approach--; label = "↗"; cue = bass - approach > 1 ? "lead-in a whole step below the bass: slide up into it with the same finger" : "lead-in from the dromos note below the bass"; }
      }
      const first = extra(approach, voicing.strings[0], label, cue);
      if (first) nodes.push(Object.assign(first, { chordStart: true, roadIndex: index, roadShort: info.roadShort, roadLabel: info.roadLabel, roadStart: true }));
      spreadGrip(voicing, Object.assign({}, info, { roadStart: !first }), strokes).forEach((node, step) => nodes.push(Object.assign(node, step === 0 && first ? { chordStart: false } : {})));
    });
    return nodes;
  }

  // Drill 6: colour spreads against the tonic: sus4 (1-4-5) in every dromos,
  // 1-♭2-5 in ousak and hijaz. Each colour grip twice, then its tonic grip
  // twice, in the same inversion.
  function pickingSpreadColourNodes(context) {
    const modeId = pickingModeId(context);
    const scale = M.scaleOf(context.tonic, modeId);
    const offs = scale.map((note) => note.off);
    const triad = spreadDegreeTriad(scale, 0);
    const phrygian = state.picking.variant === "phrygian";
    const colourPc = phrygian ? spreadMod(scale[0].pc + 1) : scale[3].pc;
    const colourRole = phrygian ? "♭2" : "4";
    const colour = { symbol: phrygian ? `${scale[0].name}(♭2)` : `${scale[0].name}sus4`, tones: [triad.tones[0], { pc: colourPc, role: colourRole, name: phrygian && !offs.includes(1) ? spellPc(colourPc) : (scale.find((note) => note.pc === colourPc) || {}).name }, triad.tones[2]] };
    const grips = spreadAreaGrips(triad.tones, context);
    if (!grips.length) return [];
    const group = spreadGroup("top");
    const nodes = [], strokes = { last: "U" };
    const borrowed = phrygian && !offs.includes(1);
    grips.forEach((voicing, index) => {
      const shade = spreadNearest(spreadVoicings(colour.tones, group, { inversions: [voicing.inversion], maxStretch: 4 }), voicing, context.position);
      if (!shade) return;
      [0, 1].forEach((rep) => spreadGrip(shade, {
        symbol: colour.symbol, road: index, roadShort: spreadShapeName(voicing), roadLabel: `${colour.symbol} → ${triad.symbol}`, roadStart: rep === 0, colour: true,
        cue: rep === 0 ? `${colour.symbol}: the ${colourRole} wants to fall to ${phrygian ? "1" : triad.tones[1].role}${borrowed ? " (♭2 borrowed: this dromos has a natural 2)" : ""}` : null
      }, strokes).forEach((node) => nodes.push(rep ? Object.assign(node, { chordStart: false, cueShort: null }) : node)));
      [0, 1].forEach((rep) => spreadGrip(voicing, {
        symbol: triad.symbol, road: index, roadShort: spreadShapeName(voicing), roadLabel: `${colour.symbol} → ${triad.symbol}`, roadStart: false,
        cue: rep === 0 ? `${triad.symbol}: home. Which note moved?` : null
      }, strokes).forEach((node) => nodes.push(rep ? Object.assign(node, { chordStart: false, cueShort: null }) : node)));
    });
    return nodes;
  }

  // ?debug exposes the drill builders for silent matrix checks in the browser.
  if (typeof location !== "undefined" && /[?&]debug\b/.test(location.search)) {
    window.DromosDebug = { state, build: (id, variant) => { state.picking.exerciseId = id; state.picking.variant = variant; return buildPickingPass({ tonic: state.tonic, position: state.lab.position }); } };
  }
  const PICKING_BUILDERS = {
    etude: (context) => pickingEtudeNodes(context),
    tensionHome: (context) => pickingTensionHomeNodes(context),
    passing: (context) => pickingPassingNodes(context),
    enclosures: (context) => pickingEnclosureNodes(context),
    artic: (context) => pickingArticNodes(context),
    spreadLadder: (context) => pickingSpreadLadderNodes(context),
    spreadDiatonic: (context) => pickingSpreadDiatonicNodes(context),
    spreadChain: (context) => pickingSpreadChainNodes(context),
    spreadRoute: (context) => pickingSpreadRouteNodes(context),
    spreadApproach: (context) => pickingSpreadApproachNodes(context),
    spreadColour: (context) => pickingSpreadColourNodes(context),
    wrapChange: (context) => pickingEtudeNodes(context, { tones: "sevenths", lean: true }),
    arriveEarly: (context) => pickingEtudeNodes(context, { tones: "written", early: true }),
    sameLick: (context) => pickingSameLickNodes(context),
    ninthArps: (context) => pickingNinthArpNodes(context),
    lightTouch: (context) => pickingLightTouchNodes(context),
    positionTriads: (context) => pickingPositionTriadNodes(context),
    chordPlaces: (context) => pickingChordPlacesNodes(context),
    oneCourseChanges: (context) => pickingOneCourseChangesNodes(context),
    frameMoves: (context) => pickingFrameMovesNodes(context),
    leapChange: (context) => pickingEtudeNodes(context, { tones: "triads", leap: state.picking.variant === "two" ? 2 : 1 }),
    sayChanges: (context) => pickingSayChangesNodes(context)
  };

  function pickingBaseNodes(exercise, context) {
    if (exercise.builder && PICKING_BUILDERS[exercise.builder]) return { nodes: PICKING_BUILDERS[exercise.builder](context), current: null, next: null };
    if (exercise.sequence === "arpeggio") return pickingArpeggioNodes(context);
    if (exercise.sequence === "workbench") return { nodes: pickingWorkbenchPool(context), current: null, next: null };
    if (exercise.sequence === "comp") return { nodes: pickingCompBars(context), current: null, next: null };
    if (exercise.sequence === "openCourses") return { nodes: pickingOpenCourseLoop(), current: null, next: null };
    if (exercise.sequence === "skeletonFill") return { nodes: pickingSkeletonNodes(context), current: null, next: null };
    if (exercise.sequence === "registerContrast") return { nodes: pickingContourNodes(context), current: null, next: null };
    if (exercise.sequence === "chunkBuilder") return { nodes: pickingChunkNodes(context), current: null, next: null };
    if (exercise.sequence === "ghammazPivot") return { nodes: pickingPivotNodes(context), current: null, next: null };
    if (exercise.sequence === "arpCircuit") return { nodes: pickingArpCircuitNodes(context), current: null, next: null };
    if (exercise.sequence === "sequenceLadder") return { nodes: pickingSequenceLadderNodes(context), current: null, next: null };
    if (exercise.sequence === "skeletonDescent") return { nodes: pickingDescentNodes(context), current: null, next: null };
    if (exercise.sequence === "instantTranspose") return { nodes: pickingTransposeNodes(context), current: null, next: null };
    if (exercise.sequence === "featherTouch") return { nodes: pickingOpenCourseNodes().slice(0, 1), current: null, next: null };
    if (exercise.sequence === "throughStroke") return { nodes: pickingOpenCourseLoop(), current: null, next: null };
    if (exercise.sequence === "mairLadder") return { nodes: pickingOpenCourseNodes().slice(0, 1), current: null, next: null };
    if (exercise.sequence === "skipThirds") return { nodes: pickingSkipThirdsNodes(context), current: null, next: null };
    if (exercise.sequence === "monopenies") return { nodes: pickingMonopeniesNodes(context), current: null, next: null };
    if (exercise.sequence === "traversalCountdown") return { nodes: pickingTraversalNodes(), current: null, next: null };
    if (exercise.sequence === "crossingFlip") return { nodes: pickingCrossingCellNodes(context), current: null, next: null };
    if (exercise.sequence === "triadLadder") return { nodes: pickingTriadLadderNodes(context), current: null, next: null };
    if (exercise.sequence === "courseTarget") return { nodes: pickingCourseTargetNodes(), current: null, next: null };
    if (exercise.sequence === "neckLadder") return { nodes: pickingNeckLadderNodes(context), current: null, next: null };
    if (exercise.sequence === "arpChunks") return { nodes: pickingArpChunkNodes(context), current: null, next: null };
    if (exercise.sequence === "fingerPairs" || exercise.sequence === "fretCells") return { nodes: pickingChromaticCourse(), current: null, next: null };
    if (exercise.sequence === "roll") return { nodes: pickingRollBars(context), current: null, next: null };
    if (exercise.sequence === "dyadTremolo") return { nodes: pickingDyadNodes(context), current: null, next: null };
    if (exercise.sequence === "equator") return { nodes: pickingEquatorPool(context), current: null, next: null };
    if (exercise.sequence === "crossBakeoff") return { nodes: state.picking.variant === "even" ? pickingEvenCountNodes(context) : pickingCrossingCellNodes(context), current: null, next: null };
    if (exercise.sequence === "depthLadder") return { nodes: pickingOpenCourseNodes().slice(-1), current: null, next: null };
    if (exercise.sequence === "seam") return { nodes: pickingSeamNodes(context), current: null, next: null };
    if (exercise.sequence === "courseLine") return { nodes: pickingCourseLineNodes(context), current: null, next: null };
    if (exercise.sequence === "roads") return { nodes: pickingRoadNodes(context), current: null, next: null };
    if (exercise.sequence === "chordPick") return { nodes: pickingChordPickBars(context), current: null, next: null };
    if (exercise.sequence === "pairTriads") return { nodes: pickingPairTriads(context), current: null, next: null };
    if (exercise.sequence === "doubleCell") return { nodes: pickingPairCells(context, 3, 2), current: null, next: null };
    if (exercise.sequence === "sixCell") return { nodes: pickingPairCells(context, 1, 3), current: null, next: null };
    if (exercise.sequence === "line") return { nodes: pickingSnakeNodes(context), current: null, next: null };
    if (exercise.sequence === "diatonic") return { nodes: pickingDiatonicChords(context, exercise.chordSize || 3, state.picking.variant === "seventh"), current: null, next: null };
    // Across the strings = the box window: in-position on every course and it
    // FOLLOWS the position control ("2nps" is one fixed shape per key that
    // ignores position — it parked beginners at fret 14). Along the string =
    // horizontal on the top course, where bouzouki melody lives. Drills whose
    // mechanics REQUIRE a layout (crossing grammars) keep their own.
    const routedLayout = state.picking.route === "tiered" ? "box" : "horizontal";
    const layout = ROUTE_LOCKED[exercise.id] ? exercise.layout : routedLayout;
    const path = P.buildPath(context.tonic, pickingModeId(context), {
      layout, position: context.position, startDegree: state.lab.startDegree,
      startString: layout === "horizontal" ? window.Tuning.open().length - 1 : crossStartString(layout, state.lab.startString),
      firstStroke: state.picking.firstStroke,
      // Every generic line goes up AND back: an ascending-only loop leaps an
      // octave back to its start every pass, drilling a jump no phrase uses.
      updown: true
    });
    const { chords } = M.buildProgression(context.tonic, pickingModeId(context), state.progId);
    const index = Math.min(state.progStep, chords.length - 1);
    return { nodes: path ? path.nodes : [], current: chords[index], next: chords[(index + 1) % chords.length] };
  }

  // A band-cycle stage's quality mapped onto the ACTIVE dromos family: minor
  // slots use the minor-family version, major slots the major-family. The
  // chunks are the invariant; the quality follows the singer.
  function bandStageModeId(quality) {
    const minorFamily = ["minor", "harmonicMinor", "ousak"];
    if (quality === "minor") return minorFamily.includes(state.modeId) ? state.modeId : "minor";
    return minorFamily.includes(state.modeId) ? "major" : state.modeId;
  }

  // ---- Traveling studies (FR-79): scale, triads and four-note arpeggios
  // that move along the neck inside the line itself.

  // One course's scale notes around the tonic, low to high: about a fifth
  // below to a fifth above it (a full octave when the tonic sits low).
  function pickingCourseLineNodes(context) {
    const open = window.Tuning.open();
    const top = open.length - 1;
    const stringIndex = state.picking.variant === "second" ? Math.max(0, top - 1)
      : state.picking.variant === "third" ? Math.max(0, top - 2) : top;
    const scale = M.scaleOf(context.tonic, pickingModeId(context));
    const tonicFret = (((scale[0].pc - open[stringIndex]) % 12) + 12) % 12;
    const lo = Math.max(0, tonicFret - 7);
    const hi = Math.min(17, Math.max(tonicFret + 7, lo + 12));
    const nodes = [];
    for (let fret = lo; fret <= hi; fret++) {
      const pc = (((open[stringIndex] + fret) % 12) + 12) % 12;
      const note = scale.find((item) => item.pc === pc);
      if (note) nodes.push(pickingNode({ stringIndex, fret }, Object.assign({}, note)));
    }
    nodes.tonicIndex = Math.max(0, nodes.findIndex((node) => node.fret === tonicFret));
    return nodes;
  }

  // Three neighbouring boxes joined into one line: up through the first,
  // down through the second, up through the third, and the mirror back.
  // Every join is a shift along one course.
  function pickingSnakeNodes(context) {
    const modeId = pickingModeId(context);
    const options = { layout: "box", startDegree: 1, firstStroke: state.picking.firstStroke, updown: false };
    const rungs = [];
    P.positionsFor(context.tonic, modeId, options, context.position)
      .filter((rung) => rung.lowFret <= 12).sort((left, right) => left.lowFret - right.lowFret)
      .forEach((rung) => { if (!rungs.length || rung.lowFret >= rungs[rungs.length - 1].lowFret + 3) rungs.push(rung); });
    let start = 0;
    rungs.forEach((rung, index) => { if (Math.abs(rung.position - context.position) < Math.abs(rungs[start].position - context.position)) start = index; });
    start = Math.max(0, Math.min(start, rungs.length - 3));
    const boxes = rungs.slice(start, start + 3).map((rung) => {
      const path = P.buildPath(context.tonic, modeId, Object.assign({}, options, { position: rung.position }));
      return path && path.nodes.length > 2 ? { low: rung.lowFret, nodes: path.nodes } : null;
    }).filter(Boolean);
    if (!boxes.length) return [];
    const run = (box, ascending) => (ascending ? box.nodes : box.nodes.slice().reverse())
      .map((node) => Object.assign({}, node, { phrase: `${ascending ? "up" : "down"} through the box at fret ${box.low}` }));
    const line = [];
    const add = (nodes) => nodes.forEach((node, index) => {
      const last = line[line.length - 1];
      if (index === 0 && last && last.midi === node.midi) return;
      line.push(index === 0 ? Object.assign(node, { lineStart: true }) : node);
    });
    boxes.forEach((box, index) => add(run(box, index % 2 === 0)));
    for (let index = boxes.length - 1; index >= 0; index--) add(run(boxes[index], index % 2 !== 0));
    if (line.length > 2 && line[line.length - 1].midi === line[0].midi) line.pop();
    return line;
  }

  // A chord's tones placed as ONE hand shape: the root fixed on its course,
  // each higher tone on the same or a higher course, smallest stretch wins.
  function pickingArpShape(pitches, rootCourse, rootFret) {
    const open = window.Tuning.open();
    const rank = coursePitchRank();
    const byRank = [];
    rank.forEach((position, stringIndex) => { byRank[position] = stringIndex; });
    const limit = pitches.length > 3 ? 5 : 4;
    let best = null;
    const walk = (index, placed) => {
      if (index === pitches.length) {
        const fretted = placed.map((item) => item.fret).filter((fret) => fret > 0);
        const span = fretted.length ? Math.max.apply(null, fretted) - Math.min.apply(null, fretted) : 0;
        let cost = span * 3 + (span > limit ? 50 : 0);
        placed.forEach((item, at) => {
          if (!at) return;
          const before = placed[at - 1];
          if (item.stringIndex === before.stringIndex) cost += 2 + Math.abs(item.fret - before.fret) * 0.5;
          if (Math.abs(item.stringIndex - before.stringIndex) > 1) cost += 4;
          if (item.fret === 0 && rootFret > 3) cost += 6;
        });
        if (!best || cost < best.cost) best = { cost, placed: placed.slice() };
        return;
      }
      const before = placed[index - 1];
      // Same or higher course in pitch order (string order on monotonic tunings).
      for (let r = rank[before.stringIndex]; r < open.length; r++) {
        const stringIndex = byRank[r];
        const fret = pitches[index] - open[stringIndex];
        if (fret < 0 || fret > 19) continue;
        placed.push({ stringIndex, fret });
        walk(index + 1, placed);
        placed.pop();
      }
    };
    walk(1, [{ stringIndex: rootCourse, fret: rootFret }]);
    return best ? best.placed : null;
  }

  // The dromos harmonised in stacked thirds: one chord per degree, its root
  // walking up one course, so the chords climb the neck in scale order.
  // size 3 = triads; size 4 = triad plus octave, or the seventh chord.
  function pickingDiatonicChords(context, size, seventh) {
    const scale = M.scaleOf(context.tonic, pickingModeId(context));
    const open = window.Tuning.open();
    let rootCourse = 0, tonicFret = 99;
    for (let course = 0; course <= Math.max(0, open.length - 3); course++) {
      const fret = (((scale[0].pc - open[course]) % 12) + 12) % 12;
      if (fret <= tonicFret) { tonicFret = fret; rootCourse = course; }
    }
    const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII"];
    const chords = [];
    for (let step = 0; step <= 7; step++) {
      const degree = step % 7;
      const rootFret = tonicFret + scale[degree].off + (step === 7 ? 12 : 0);
      if (rootFret > 15) break;
      const above = (skip) => {
        const note = scale[(degree + skip) % 7];
        return { note, semis: (((note.off - scale[degree].off) % 12) + 12) % 12 };
      };
      const third = above(2), fifth = above(4), top = above(6);
      const parts = [
        { note: scale[degree], semis: 0, role: "R", group: "root" },
        { note: third.note, semis: third.semis, role: third.semis === 3 ? "♭3" : "3", group: "third" },
        { note: fifth.note, semis: fifth.semis, role: fifth.semis === 6 ? "♭5" : fifth.semis === 8 ? "♯5" : "5", group: "fifth" }
      ];
      if (size === 4) parts.push(seventh
        ? { note: top.note, semis: top.semis, role: top.semis === 11 ? "7" : top.semis === 10 ? "♭7" : "°7", group: "seventh" }
        : { note: scale[degree], semis: 12, role: "8", group: "root" });
      const rootMidi = open[rootCourse] + rootFret;
      const shape = pickingArpShape(parts.map((part) => rootMidi + part.semis), rootCourse, rootFret);
      if (!shape) continue;
      const minor = third.semis === 3;
      const triad = minor ? (fifth.semis === 6 ? "dim" : fifth.semis === 8 ? "m(♯5)" : "m") : (fifth.semis === 8 ? "aug" : fifth.semis === 6 ? "(♭5)" : "");
      const quality = size === 4 && seventh
        ? ({ "4-7-11": "maj7", "4-7-10": "7", "3-7-10": "m7", "3-6-10": "m7♭5", "3-6-9": "dim7", "3-7-11": "m(maj7)", "4-8-11": "maj7♯5", "4-8-10": "7♯5", "4-6-10": "7♭5" })[`${third.semis}-${fifth.semis}-${top.semis}`] || `${triad}7`
        : triad;
      const accidental = String(scale[degree].degree).replace(/[0-9]/g, "");
      const numeral = accidental + (minor ? NUMERALS[degree].toLowerCase() : NUMERALS[degree])
        + (fifth.semis === 6 && minor ? "°" : fifth.semis === 8 && !minor ? "+" : "");
      chords.push({
        symbol: scale[degree].name + quality, numeral, rootFret,
        tones: shape.map((placement, index) => pickingNode(placement, Object.assign({}, parts[index].note, {
          roleLabel: parts[index].role, colorGroup: parts[index].group
        })))
      });
    }
    return chords;
  }

  // Chord picking (FR-81): one voiced chord per bar of the progression.
  // Chord type: the progression's own chords (the practical default), plain
  // triads, or the dromos's seventh stacked on every chord (a theory map).
  function pickingChordPickBars(context) {
    const modeId = pickingModeId(context);
    const { chords } = M.buildProgression(context.tonic, modeId, state.progId);
    const mode = state.picking.chordPick.voicing;
    const scale = M.scaleOf(context.tonic, modeId);
    const lowOf = (voicing) => {
      const frets = voicing.placements.map((placement) => placement.fret).filter((fret) => fret > 0);
      return frets.length ? Math.min.apply(null, frets) : 0;
    };
    let anchor = context.position;
    let previousPlacements = null;
    const bars = [];
    chords.forEach((chord) => {
      const shaped = mode === "seventh" || mode === "shell" ? pickingSeventhChord(chord, context, modeId) : chord;
      const cut = PICKING_STRING_SETS.includes(mode) ? pickingStringSetVoicings(shaped, mode) : [];
      const all = mode === "triad" ? pickingTriadVoicings(shaped) : mode === "shell" ? pickingShellVoicings(shaped) : cut.length ? cut : pickingCompVoicings(shaped, true);
      // Stay in one area (Billy Strings: the whole tune inside four frets):
      // only shapes inside the chosen window, unless none fits.
      const area = PICKING_AREAS[state.picking.chordPick.area || "free"];
      const inArea = area ? all.filter((voicing) => voicing.placements.every((placement) => placement.fret === 0 || (placement.fret >= area[0] && placement.fret <= area[1]))) : [];
      const voicings = inArea.length ? inArea : all;
      if (!voicings.length) return;
      // Nearest shape to the last one; a triad also prefers the top strings,
      // where a picked triad rings instead of rumbling.
      const top = window.Tuning.open().length - 1;
      // In an area the nearest shape is the one whose notes move least.
      const motion = (voicing) => previousPlacements ? voicing.placements.reduce((sum, placement) => sum + Math.min.apply(null, previousPlacements.map((old) => Math.abs((window.Tuning.open()[placement.stringIndex] + placement.fret) - (window.Tuning.open()[old.stringIndex] + old.fret)))), 0) : 0;
      const cost = (voicing) => (area ? motion(voicing) : Math.abs(lowOf(voicing) - anchor))
        + (mode === "triad" ? 3 * (top - Math.max.apply(null, voicing.placements.map((placement) => placement.stringIndex))) : 0);
      const voicing = voicings.slice().sort((left, right) => cost(left) - cost(right))[0];
      anchor = lowOf(voicing);
      previousPlacements = voicing.placements;
      const tones = voicing.placements
        .map((placement) => pickingNode(placement, Object.assign({ pc: placement.note && placement.note.pc }, placement.note || {})))
        .sort((left, right) => left.midi - right.midi);
      const bar = { symbol: shaped.symbol, degreeLabel: shaped.degreeLabel, tones, placements: voicing.placements };
      for (let count = 0; count < barsFor(shaped); count++) bars.push(bar);
    });
    return bars;
  }

  const PICKING_AREAS = { free: null, low: [1, 5], mid: [5, 9], high: [9, 13] };
  // Shell chords: root in the bass, then the 3rd and the 7th (the 6th on a
  // minor-major tonic, the m6 sound laiko uses), one note per string, within
  // four frets. Built from the tuning, so every instrument gets them.
  function pickingShellVoicings(chord) {
    const open = window.Tuning.open();
    const third = chord.notes.find((note) => /^b?3$/.test(String(note.role)));
    let seventh = chord.notes.find((note) => /7/.test(String(note.role))) || chord.notes.find((note) => String(note.role) === "6");
    const root = chord.notes.find((note) => note.role === "R");
    if (!root || !third) return [];
    if (seventh && /^7$/.test(String(seventh.role)) && /^b3$/.test(String(third.role))) {
      seventh = { pc: (root.pc + 9) % 12, role: "6", name: spellPc((root.pc + 9) % 12), roleLabel: "6" };
    }
    const tones = [root, third].concat(seventh ? [seventh] : [chord.notes.find((note) => /5/.test(String(note.role)))]).filter(Boolean);
    if (tones.length < 3) return [];
    const out = [];
    // Courses walked in pitch order (string order on monotonic tunings), so
    // the laouto's G course can carry the bass under its C course.
    const rank = coursePitchRank();
    const byRank = [];
    rank.forEach((position, stringIndex) => { byRank[position] = stringIndex; });
    for (let b = 0; b < open.length - 2; b++) for (let fret = 0; fret <= 13; fret++) {
      const bass = byRank[b];
      if ((((open[bass] + fret) % 12) + 12) % 12 !== root.pc) continue;
      for (let r1 = b + 1; r1 < open.length - 1; r1++) for (let r2 = r1 + 1; r2 < open.length && r2 <= b + 3; r2++) {
        const s1 = byRank[r1], s2 = byRank[r2];
        [[tones[1], tones[2]], [tones[2], tones[1]]].forEach(([low, high]) => {
          const f1 = (((low.pc - open[s1]) % 12) + 12) % 12, f2 = (((high.pc - open[s2]) % 12) + 12) % 12;
          const options1 = [f1, f1 + 12].filter((value) => value <= 15), options2 = [f2, f2 + 12].filter((value) => value <= 15);
          options1.forEach((a1) => options2.forEach((a2) => {
            const midis = [open[bass] + fret, open[s1] + a1, open[s2] + a2];
            if (!(midis[0] < midis[1] && midis[1] < midis[2]) || midis[2] - midis[0] > 19) return;
            const fretted = [fret, a1, a2].filter((value) => value > 0);
            if (fretted.length && Math.max.apply(null, fretted) - Math.min.apply(null, fretted) > 4) return;
            const make = (stringIndex, value, note) => ({ stringIndex, fret: value, note: Object.assign({}, note, { roleLabel: pickingRoleLabel(note.role === "R" ? "1" : note.role), colorGroup: note.role === "R" ? "root" : /3/.test(String(note.role)) ? "third" : "seventh" }) });
            out.push({ placements: [make(bass, fret, root), make(s1, a1, low), make(s2, a2, high)] });
          }));
        });
      }
    }
    return out;
  }

  function pickingTriadVoicings(chord) {
    const triadId = TR.TRIAD_OF[chord.quality] || "maj";
    return TR.allShapes(chord.rootPc, triadId, spellPc).filter((shape) => shape.placements.every((placement) => placement.fret <= 15));
  }

  function renderChordPickControls() {
    const settings = state.picking.chordPick;
    const pattern = PK.chordPickPattern(settings.patternId);
    settings.patternId = pattern.id;
    const best = settings.voicing === "triad" ? "triad" : "four";
    $("cpPattern").innerHTML = PK.CHORD_PICK_PATTERNS.map((item) =>
      `<option value="${item.id}"${item.id === pattern.id ? " selected" : ""}>${escapeHtml(item.name)}${item.best === best ? " · recommended" : ""}</option>`).join("");
    $("cpPattern").onchange = (event) => { stopPlay(); settings.patternId = event.target.value; state.picking.cleanPasses = 0; renderPickingLab(); };
    $("cpProgression").innerHTML = M.PROGRESSIONS[state.modeId].map((item) =>
      `<option value="${item.id}"${item.id === state.progId ? " selected" : ""}>${escapeHtml(item.label)}${item.tier ? ` · ${escapeHtml(item.tier)}` : ""}</option>`).join("");
    $("cpProgression").onchange = (event) => { stopPlay(); state.progId = event.target.value; state.progStep = 0; persistPreferences(); renderPickingLab(); };
    const guitar = /^guitar/.test(window.Tuning.currentId());
    $("cpVoicing").innerHTML = [
      ["written", "The progression's own chords (recommended)"],
      ["shell", "Shells: root, 3rd, 7th (Billy Strings)"],
      ["triad", "Triads (three notes)"],
      ["seventh", "The dromos's seventh on every chord"]
    ].concat(guitar ? [["top4", "Top four strings, voice-led"], ["mid4", "Middle four strings, voice-led"], ["low4", "Low four strings, voice-led"]] : [])
      .map(([id, label]) => `<option value="${id}"${id === settings.voicing ? " selected" : ""}>${label}</option>`).join("");
    $("cpVoicing").onchange = (event) => { stopPlay(); settings.voicing = ["triad", "seventh", "shell"].concat(PICKING_STRING_SETS).includes(event.target.value) ? event.target.value : "written"; renderPickingLab(); };
    $("cpArea").innerHTML = [["free", "Anywhere: nearest shape"], ["low", "Stay in frets 1 to 5"], ["mid", "Stay in frets 5 to 9"], ["high", "Stay in frets 9 to 13"]]
      .map(([id, label]) => `<option value="${id}"${id === (settings.area || "free") ? " selected" : ""}>${label}</option>`).join("");
    $("cpArea").onchange = (event) => { stopPlay(); settings.area = PICKING_AREAS.hasOwnProperty(event.target.value) ? event.target.value : "free"; renderPickingLab(); };
    const grid = pattern.steps.split(/\s+/).map((step) => { const [where, stroke] = step.split("/"); return `${where === "B" ? "bass" : where === "A" ? "alt" : where}${stroke === "U" ? "↑" : "↓"}`; }).join("  ");
    const sources = (pattern.sourceIds || []).map((id) => BK.sourceById(id)).filter(Boolean);
    const provenance = pattern.status === "documented" && sources.length
      ? `Documented in: ${sources.map((source) => `<a href="${escapeHtml(source.href)}" target="_blank" rel="noreferrer">${escapeHtml(source.name)} ↗</a>`).join(" · ")}`
      : "A Dromos pattern: a string order with marked strokes, not a transcription.";
    $("cpCue").innerHTML = `<b class="comp-grid">${escapeHtml(grid)}</b><span>${escapeHtml(pattern.cue)} Strings are counted from the chord: bass is its lowest note, 1 its highest.</span><small>${provenance}</small>`;
  }

  // Neck travel (FR-79): a position-bound drill loops as a tour of hand
  // positions about three frets apart - up from the selected position to
  // the top, back through it to the bottom, and around - so no loop sits in
  // one box. The first stop is always the selected position. Long drills
  // tour one side only so a loop stays a practical length.
  // ---- Marbin channel drills (FR-83) ------------------------------------
  // One exact pitch placed on the neck: the placement nearest the anchor
  // (fret distance plus a course cost), preferring the hand position window.
  function pickingPlaceMidi(midi, anchor, position) {
    const open = window.Tuning.open();
    const all = [];
    open.forEach((openMidi, stringIndex) => {
      const fret = midi - openMidi;
      if (fret >= 0 && fret <= 17) all.push({ stringIndex, fret });
    });
    if (!all.length) return null;
    const windowed = all.filter((placement) => placement.fret === 0 || (placement.fret >= Math.max(1, position - 1) && placement.fret <= position + 5));
    const candidates = windowed.length ? windowed : all;
    const courseCost = [0, 1.4, 7, 11, 14, 18];
    const score = (placement) => anchor
      ? Math.abs(placement.fret - anchor.fret) + courseCost[Math.min(5, Math.abs(placement.stringIndex - anchor.stringIndex))]
      : Math.abs(placement.fret - position);
    return candidates.slice().sort((left, right) => score(left) - score(right) || left.fret - right.fret)[0];
  }

  const pickingRoleLabel = (role) => String(role || "").replace(/b/g, "♭").replace(/#/g, "♯");

  // Changes etude: eighth notes through the progression, chord tones only,
  // inside one hand position; at each change the nearest tone of the next
  // chord, up or down, never a leap. Each chord fills its own bars.
  // Chord tones of one chord inside a hand area, low to high, one per pitch.
  function pickingAreaTones(chord, context, width, triadsOnly) {
    const open = window.Tuning.open();
    const notes = chord.notes.filter((note) => !triadsOnly || /^(R|b?3|#?b?5)$/.test(String(note.role)));
    const lo = Math.max(0, context.position - width), hi = context.position + 4 + width;
    const list = [];
    FB.allTonePositions(notes).forEach((placement) => {
      if (placement.fret > 15 || (placement.fret > 0 && (placement.fret < lo || placement.fret > hi))) return;
      if (placement.fret === 0 && context.position > 4) return;
      list.push({ stringIndex: placement.stringIndex, fret: placement.fret, midi: open[placement.stringIndex] + placement.fret, note: placement.note });
    });
    list.sort((left, right) => left.midi - right.midi || right.stringIndex - left.stringIndex);
    const seen = new Set();
    return list.filter((tone) => !seen.has(tone.midi) && seen.add(tone.midi));
  }
  function pickingAreaTonesWide(chord, context, triadsOnly) {
    const tones = pickingAreaTones(chord, context, 1, triadsOnly);
    return tones.length >= 3 ? tones : pickingAreaTones(chord, context, 3, triadsOnly);
  }
  // The dromos's own seventh chord on a progression chord; a chord that
  // already carries a seventh keeps it.
  function pickingSeventhChord(chord, context, modeId) {
    if (chord.notes.length >= 4) return chord;
    const scale = M.scaleOf(context.tonic, modeId);
    const degreeIndex = scale.findIndex((note) => note.pc === chord.rootPc);
    if (degreeIndex < 0) return chord;
    const third = scale[(degreeIndex + 2) % 7], fifth = scale[(degreeIndex + 4) % 7], seventh = scale[(degreeIndex + 6) % 7];
    const offsets = [third, fifth, seventh].map((note) => (((note.pc - chord.rootPc) % 12) + 12) % 12).join(",");
    // The harmonic-minor tonic takes the sixth (m6), the colour laiko uses,
    // rather than the minor-major seventh.
    const quality = ({ "4,7,11": "maj7", "4,7,10": "dom7", "3,7,10": "m7", "3,6,10": "m7b5", "3,6,9": "dim7", "3,7,11": "m6", "4,8,11": "maj7sharp5" })[offsets];
    if (!quality) return chord;
    return Object.assign({}, M.buildChord(context.tonic, modeId, (((chord.rootPc - M.parseName(context.tonic).pc) % 12) + 12) % 12, quality, null), { degreeLabel: chord.degreeLabel, fn: chord.fn, durationBars: chord.durationBars });
  }

  // Changes etude: eighth notes through the progression, chord tones only,
  // inside one hand position; at each change the nearest tone of the next
  // chord, up or down, never a leap. Each chord fills its own bars.
  // options.tones: triads | written | sevenths. options.lean: the last four
  // notes of a chord turn so the last one sits next to the coming chord
  // (Billy Strings: lines that wrap around the changes). options.early: the
  // last two notes of a chord already belong to the next one (arrive early).
  function pickingEtudeNodes(context, options) {
    const opts = options || { tones: state.picking.variant === "written" ? "written" : "triads" };
    const modeId = pickingModeId(context);
    const built = M.buildProgression(context.tonic, modeId, state.progId).chords;
    const chords = opts.tones === "sevenths" ? built.map((chord) => pickingSeventhChord(chord, context, modeId)) : built;
    const pulse = S.beatMap(S.byId(state.groove.styleId));
    const sub = Math.max(1, state.picking.subdivision || 2);
    const triadsOnly = opts.tones === "triads";
    const toneSets = opts.toneSets ? chords.map((chord, at) => opts.toneSets(chord, at, chords)) : chords.map((chord) => pickingAreaTonesWide(chord, context, triadsOnly));
    const nodes = [];
    let current = null, direction = 1;
    // options.leap: that many wide leaps in every bar, each followed by a
    // turn back (John Mayer: non-linear jumps, then a quick U-turn).
    const barSlots = pulse.length * sub;
    const leapSlots = opts.leap === 2 ? [Math.floor(barSlots / 4), Math.floor(3 * barSlots / 4)] : opts.leap ? [Math.floor(barSlots / 2)] : [];
    let leapCount = 0;
    const nearestIndex = (tones, from, avoidSame) => tones.map((tone, at) => ({ at, gap: Math.abs(tone.midi - from.midi), same: tone.midi === from.midi, ahead: Math.sign(tone.midi - from.midi) === direction }))
      .sort((left, right) => (avoidSame ? (left.same - right.same) : 0) || (left.gap - right.gap) || (right.ahead - left.ahead))[0].at;
    const stepFrom = (tones, index, dir) => {
      let next = dir;
      if (index + next < 0 || index + next >= tones.length) next = -next;
      return { index: tones.length > 1 ? index + next : index, dir: next };
    };
    chords.forEach((chord, chordIndex) => {
      let tones = toneSets[chordIndex];
      if (!tones.length) return;
      const nextChord = chords[(chordIndex + 1) % chords.length];
      const nextTones = toneSets[(chordIndex + 1) % chords.length];
      let index = current ? nearestIndex(tones, current, !opts.pivot)
        : opts.startFret != null ? tones.reduce((best, tone, at) => Math.abs(tone.fret - opts.startFret) < Math.abs(tones[best].fret - opts.startFret) ? at : best, 0) : 0;
      const slots = barsFor(chord) * pulse.length * sub;
      let early = false;
      for (let slot = 0; slot < slots; slot++) {
        let leaped = null, pivot = false;
        if (leapSlots.length && slot > 0 && leapSlots.includes(slot % barSlots) && current && tones.length >= 4) {
          // From the note just played, jump two or three chord tones (a sixth
          // to an octave) and turn round: the next notes step back the other way.
          const from = tones.reduce((best, tone, at) => Math.abs(tone.midi - current.midi) < Math.abs(tones[best].midi - current.midi) ? at : best, 0);
          const size = leapCount++ % 2 ? 2 : 3;
          const room = (dir) => dir > 0 ? tones.length - 1 - from : from;
          let dir = direction;
          if (room(dir) < size && room(-dir) > room(dir)) dir = -dir;
          const target = Math.max(0, Math.min(tones.length - 1, from + dir * Math.min(size, room(dir))));
          if (Math.abs(target - from) >= 2) { leaped = { from: current, dir }; index = target; direction = -dir; }
        }
        if (opts.pivot && slot === slots - 1 && nextTones.length && nextChord.symbol !== chord.symbol) {
          // The last note before the change is one both chords own.
          const shared = tones.map((tone, at) => ({ tone, at })).filter((item) => nextTones.some((other) => other.midi === item.tone.midi));
          if (shared.length) {
            const want = tones[index];
            index = shared.sort((left, right) => Math.abs(left.tone.midi - want.midi) - Math.abs(right.tone.midi - want.midi))[0].at;
            pivot = true;
          }
        }
        if (opts.lean && slot === slots - 4 && nextTones.length && slots >= 8) {
          // Try both turns; keep the one whose fourth note lands nearest the next chord.
          const ends = [1, -1].map((dir) => {
            let at = index, d = dir;
            for (let k = 0; k < 3; k++) { const step = stepFrom(tones, at, d); at = step.index; d = step.dir; }
            const gap = Math.min.apply(null, nextTones.map((tone) => Math.abs(tone.midi - tones[at].midi) || 99));
            return { dir, gap };
          }).sort((left, right) => left.gap - right.gap);
          direction = ends[0].dir;
        }
        if (opts.early && slot === slots - 2 && nextTones.length && chords.length > 1) {
          tones = nextTones; early = true;
          index = nearestIndex(tones, current || tones[0], true);
        }
        const tone = tones[index];
        const arrival = slot === 0 && chordIndex >= 0;
        const role = pickingRoleLabel(tone.note.role);
        const held = opts.pivot && tone.shared && nextChord.symbol !== chord.symbol;
        const leapSpan = leaped ? Math.abs(tone.midi - leaped.from.midi) : 0;
        nodes.push(Object.assign(pickingNode({ stringIndex: tone.stringIndex, fret: tone.fret }, Object.assign({}, tone.note, { roleLabel: role, colorGroup: early || leaped ? "target" : tone.note.role === "R" ? "root" : held ? "target" : arrival && (opts.lean || opts.early) ? "third" : "scaledeg" })), {
          roadIndex: chordIndex, roadShort: chord.symbol, roadLabel: `${chord.degreeLabel} ${chord.symbol}`, roadStart: slot === 0, chordStart: slot === 0, chordSymbol: chord.symbol,
          cue: early && slot === slots - 2 ? `early: ${role} of ${nextChord.symbol} before the band gets there`
            : leaped ? `leap ${leaped.dir > 0 ? "up" : "down"} ${leapSpan >= 12 ? "an octave or more" : leapSpan >= 8 ? "a sixth" : "a fifth"} to the ${role}, then turn back`
            : pivot ? `${tone.note.name} is in ${chord.symbol} and in ${nextChord.symbol}: stay on it through the change`
            : opts.cueStart && slot === 0 ? opts.cueStart(chord, nextChord, chordIndex)
            : arrival && (opts.lean || opts.early) ? `land the ${role} of ${chord.symbol} on the one` : null,
          cueShort: early && slot === slots - 2 ? "early" : leaped ? "leap" : pivot ? "shared" : null,
          phrase: `${early ? nextChord.symbol : chord.symbol} · ${role}`
        }));
        current = tone;
        const step = stepFrom(tones, index, direction);
        index = step.index; direction = step.dir;
      }
    });
    return nodes;
  }

  // ---- Billy Strings drills (FR-87) -------------------------------------
  // Same lick, next chord (Rob Cappelletto and Billy on Fishscale): a four-
  // note motif stays in one place; at each change only the notes that are
  // not in the new chord move, to the nearest tone of it.
  function pickingSameLickNodes(context) {
    const modeId = pickingModeId(context);
    const { chords } = M.buildProgression(context.tonic, modeId, state.progId);
    const pulse = S.beatMap(S.byId(state.groove.styleId));
    const sub = Math.max(1, state.picking.subdivision || 2);
    const first = pickingAreaTonesWide(chords[0], context, false);
    if (first.length < 3) return [];
    const centre = context.position + 2;
    let k = first.reduce((best, tone, at) => Math.abs(tone.fret - centre) < Math.abs(first[best].fret - centre) ? at : best, 0);
    k = Math.max(0, Math.min(k, first.length - 3));
    let motif = [first[k], first[k + 1], first[k + 2], first[k + 1]].map((tone) => Object.assign({}, tone, { moved: false }));
    const nodes = [];
    chords.forEach((chord, chordIndex) => {
      const tones = pickingAreaTonesWide(chord, context, false);
      if (!tones.length) return;
      if (chordIndex > 0) {
        // Each distinct pitch of the lick finds a home in the new chord: kept
        // if it belongs, otherwise one of its three nearest chord tones. The
        // lick keeps distinct notes, with the least total movement.
        const pitches = Array.from(new Set(motif.map((tone) => tone.midi)));
        const choices = pitches.map((midi) => {
          const kept = chord.notes.some((note) => note.pc === ((midi % 12) + 12) % 12);
          const near = tones.slice().sort((left, right) => Math.abs(left.midi - midi) - Math.abs(right.midi - midi)).slice(0, 3);
          return kept ? [{ midi, keep: true }] : near.map((tone) => ({ midi: tone.midi, tone }));
        });
        let best = null;
        const walk = (at, picked, cost) => {
          if (at === pitches.length) { if (!best || cost < best.cost) best = { cost, picked: picked.slice() }; return; }
          choices[at].forEach((choice) => {
            if (picked.some((other) => other.midi === choice.midi)) return;
            picked.push(choice); walk(at + 1, picked, cost + Math.abs(choice.midi - pitches[at])); picked.pop();
          });
        };
        walk(0, [], 0);
        const mapping = new Map(pitches.map((midi, at) => [midi, best ? best.picked[at] : { midi, keep: true }]));
        motif = motif.map((tone) => {
          const target = mapping.get(tone.midi);
          if (target.keep) {
            const note = chord.notes.find((candidate) => candidate.pc === ((tone.midi % 12) + 12) % 12) || tone.note;
            return Object.assign({}, tone, { note, moved: false });
          }
          return Object.assign({}, target.tone, { moved: true, from: tone.midi });
        });
      }
      const slots = barsFor(chord) * pulse.length * sub;
      for (let slot = 0; slot < slots; slot++) {
        const tone = motif[slot % motif.length];
        const role = pickingRoleLabel(tone.note.role);
        nodes.push(Object.assign(pickingNode({ stringIndex: tone.stringIndex, fret: tone.fret }, Object.assign({}, tone.note, { roleLabel: role, colorGroup: tone.moved ? "target" : "scaledeg" })), {
          roadIndex: chordIndex, roadShort: chord.symbol, roadLabel: `${chord.degreeLabel} ${chord.symbol}`, roadStart: slot === 0, chordStart: slot === 0, chordSymbol: chord.symbol,
          cue: slot < motif.length && tone.moved ? `moves: ${role} of ${chord.symbol}` : slot === 0 ? (chordIndex === 0 ? `${chord.symbol}: the lick` : `${chord.symbol}: same lick, the held notes stay`) : null,
          cueShort: slot < motif.length && tone.moved ? "moves" : null,
          phrase: `${chord.symbol} · ${tone.moved ? "moved" : "held"} ${role}`
        }));
      }
    });
    return nodes;
  }

  // ---- Triads to changes (FR-91) ----------------------------------------
  // The path from the triads of the dromos to one line that says the chords
  // (John Mayer practising Dead and Company songs: lead lines that suggest
  // the chords without the chords under them).
  const INTERVAL_ROLE = { 0: "R", 1: "b2", 2: "2", 3: "b3", 4: "3", 5: "4", 6: "b5", 7: "5", 8: "b6", 9: "6", 10: "b7", 11: "7" };
  function pickingTriadNotes(chord) {
    return [chord.notes.find((note) => note.role === "R"), chord.notes.find((note) => /3/.test(String(note.role))), chord.notes.find((note) => /5/.test(String(note.role)))].filter(Boolean);
  }
  function degreeNumeral(scale, degree, quality) {
    const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII"];
    const accidental = String(scale[degree % 7].degree).replace(/[0-9]/g, "");
    const lower = quality === "min" || quality === "dim";
    return accidental + (lower ? NUMERALS[degree % 7].toLowerCase() : NUMERALS[degree % 7]) + (quality === "dim" ? "°" : quality === "aug" ? "+" : "");
  }

  // Triads of the dromos in one position: the hand stays, the chords climb.
  // A triad on every note the hand can reach, low to high, then back.
  function pickingPositionTriadNodes(context) {
    const scale = M.scaleOf(context.tonic, pickingModeId(context));
    const tones = pickingAreaTones({ notes: scale }, context, 1, false);
    if (tones.length < 6) return [];
    // Every note in the hand that has a triad above it is a root. The tour
    // starts on the tonic chord: up to the top, down to the bottom, and back
    // up to the chord below the tonic, so the loop comes home.
    const last = tones.length - 5;
    const tonicAt = Math.max(0, tones.findIndex((tone, at) => at <= last && tone.note.pc === scale[0].pc));
    const tour = [];
    for (let at = tonicAt; at <= last; at++) tour.push({ at, rising: true });
    for (let at = last - 1; at >= (tonicAt === 0 ? 1 : 0); at--) tour.push({ at, rising: false });
    for (let at = 1; at < tonicAt; at++) tour.push({ at, rising: true });
    const variant = state.picking.variant || "climb";
    const plan = tour.map((item, step) => ({ at: item.at, down: variant === "alternate" ? step % 2 === 1 : variant === "fall" ? item.rising : !item.rising }));
    const nodes = [];
    plan.forEach((item, planIndex) => {
      const degree = scale.findIndex((note) => note.pc === tones[item.at].note.pc);
      const triad = spreadDegreeTriad(scale, degree);
      const numeral = degreeNumeral(scale, degree, triad.quality);
      const cell = [0, 2, 4].map((skip, part) => ({ tone: tones[item.at + skip], part }));
      (item.down ? cell.reverse() : cell).forEach((entry, step) => {
        const info = triad.tones[entry.part];
        nodes.push(Object.assign(pickingNode({ stringIndex: entry.tone.stringIndex, fret: entry.tone.fret }, Object.assign({}, entry.tone.note, { roleLabel: info.role, colorGroup: entry.part === 0 ? "root" : entry.part === 1 ? "third" : "fifth" })), {
          roadIndex: planIndex, roadShort: triad.symbol, roadLabel: `${numeral} ${triad.symbol}`, roadStart: step === 0, chordStart: step === 0, chordSymbol: triad.symbol, numeral,
          cue: step === 0 ? `${numeral} · ${triad.symbol}: say it as it starts` : null,
          phrase: `${numeral} · ${triad.symbol} · ${item.down ? "down" : "up"}`
        }));
      });
    });
    return nodes;
  }

  // Each chord of the progression in three places up the neck: the three
  // lowest closed shapes on one string set, arpeggiated. The next chord
  // starts where the hand already is.
  function pickingChordPlacesNodes(context) {
    const modeId = pickingModeId(context);
    const scale = M.scaleOf(context.tonic, modeId);
    const nameOf = (pc) => { const hit = scale.find((note) => note.pc === pc); return hit ? hit.name : M.simplify(M.nameFor(0, pc)); };
    const { chords } = M.buildProgression(context.tonic, modeId, state.progId);
    const open = window.Tuning.open();
    // Default: the triads' own default set (the top three strings, or C-G-D
    // on the re-entrant laouto, whose G-D-A set is too wide for close triads).
    const lowString = state.picking.variant === "middle" ? Math.max(0, open.length - 4) : (TR.defaultStringSet ? TR.defaultStringSet() : open.length - 3);
    const nodes = [];
    let rising = true;
    chords.forEach((chord, chordIndex) => {
      const triadId = TR.TRIAD_OF[chord.quality] || "maj";
      const places = TR.allShapes(chord.rootPc, triadId, nameOf)
        .filter((shape) => shape.stringSet[0] === lowString && shape.placements.every((placement) => placement.fret <= 15))
        .sort((left, right) => left.placements[0].midi - right.placements[0].midi).slice(0, 3);
      if (places.length < 2) return;
      (rising ? places : places.slice().reverse()).forEach((shape, placeIndex) => {
        const tones = rising ? shape.placements : shape.placements.slice().reverse();
        tones.forEach((placement, step) => {
          const role = pickingRoleLabel(placement.note.role === "R" ? "1" : placement.note.role);
          nodes.push(Object.assign(pickingNode(placement, Object.assign({}, placement.note, { roleLabel: role, colorGroup: placement.note.role === "R" ? "root" : /3/.test(String(placement.note.role)) ? "third" : "fifth" })), {
            roadIndex: chordIndex, roadShort: chord.symbol, roadLabel: `${chord.degreeLabel} ${chord.symbol} · three places`, roadStart: placeIndex === 0 && step === 0, chordStart: step === 0, chordSymbol: chord.symbol,
            shapeBase: shape.lowFret || null,
            cue: step === 0 ? `${chord.symbol} · ${shape.inversionName} · fret ${shape.lowFret}` : null,
            cueShort: step === 0 && placeIndex === 0 ? chord.symbol : null,
            phrase: `${chord.symbol} · ${shape.inversionName}`
          }));
        });
      });
      rising = !rising;
    });
    return nodes;
  }

  // The chord's tones along one course, nut to fret 15.
  function pickingCourseTones(chord, stringIndex) {
    const open = window.Tuning.open();
    const triad = pickingTriadNotes(chord);
    const list = [];
    for (let fret = 0; fret <= 15; fret++) {
      const pc = (((open[stringIndex] + fret) % 12) + 12) % 12;
      const note = triad.find((item) => item.pc === pc);
      if (note) list.push({ stringIndex, fret, midi: open[stringIndex] + fret, note });
    }
    return list;
  }
  function pickingOneCourseChangesNodes(context) {
    const top = window.Tuning.open().length - 1;
    const stringIndex = state.picking.variant === "second" ? Math.max(0, top - 1) : top;
    return pickingEtudeNodes(context, {
      tones: "triads", startFret: context.position + 2,
      toneSets: (chord) => pickingCourseTones(chord, stringIndex),
      cueStart: (chord) => `${chord.symbol}: its notes on this one course`
    });
  }

  // The five-note frame of a chord: its triad plus two neighbours. Inside
  // the dromos the neighbours are the dromos notes above the root and above
  // the fifth (on a major chord of a major dromos that is the major
  // pentatonic). Plain: the guitar pentatonic, major or minor by the chord.
  function pickingFrameNotes(chord, scale, plain) {
    const triad = pickingTriadNotes(chord);
    if (triad.length < 3) return triad;
    const semis = (pc) => (((pc - chord.rootPc) % 12) + 12) % 12;
    const third = semis(triad[1].pc), fifth = semis(triad[2].pc);
    let extra, second = null;
    if (plain && fifth === 7) extra = third === 3 ? [5, 10] : [2, 9];
    else {
      const above = (pc) => { for (let step = 1; step <= 3; step++) { const hit = scale.find((note) => note.pc === (pc + step) % 12); if (hit) return semis(hit.pc); } return null; };
      extra = [above(triad[0].pc), above(triad[2].pc)].filter((value) => value != null);
      if (extra[0] === 3 && third === 4) second = "#2";
    }
    const nameOf = (pc) => { const hit = scale.find((note) => note.pc === pc); return hit ? hit.name : M.simplify(M.nameFor(0, pc)); };
    const notes = triad.map((note) => Object.assign({}, note));
    extra.forEach((value) => {
      const pc = (chord.rootPc + value) % 12;
      if (!notes.some((note) => note.pc === pc)) notes.push({ pc, role: value === 3 && second ? second : INTERVAL_ROLE[value], name: nameOf(pc) });
    });
    return notes;
  }
  function pickingFrameMovesNodes(context) {
    const scale = M.scaleOf(context.tonic, pickingModeId(context));
    const plain = state.picking.variant === "plain";
    const frames = new Map();
    const frameOf = (chord) => { if (!frames.has(chord)) frames.set(chord, pickingFrameNotes(chord, scale, plain)); return frames.get(chord); };
    return pickingEtudeNodes(context, {
      tones: "frame", pivot: true,
      toneSets: (chord, at, chords) => {
        const next = frameOf(chords[(at + 1) % chords.length]);
        return pickingAreaTonesWide({ notes: frameOf(chord) }, context, false)
          .map((tone) => Object.assign({}, tone, { shared: chords.length > 1 && next.some((note) => note.pc === tone.note.pc) }));
      },
      cueStart: (chord, nextChord) => {
        const next = frameOf(nextChord);
        const shared = frameOf(chord).filter((note) => next.some((other) => other.pc === note.pc)).map((note) => note.name);
        return chord.symbol === nextChord.symbol ? `${chord.symbol}: its five notes` : `${chord.symbol} frame. Shared with ${nextChord.symbol}: ${shared.length ? shared.join(", ") : "none"}`;
      }
    });
  }

  // One line that says the chords: a chord tone on every count, the dromos
  // between the counts, and at each change the nearest tone of the new chord
  // (its third when that is a step away). The chords can sound under it,
  // on every other loop, or not at all.
  function pickingSayChangesNodes(context) {
    const modeId = pickingModeId(context);
    const scale = M.scaleOf(context.tonic, modeId);
    const { chords } = M.buildProgression(context.tonic, modeId, state.progId);
    const pulse = S.beatMap(S.byId(state.groove.styleId));
    const sub = Math.max(1, state.picking.subdivision || 2);
    const road = pickingAreaTonesWide({ notes: scale }, context, false);
    const nodes = [];
    let current = null, direction = 1;
    chords.forEach((chord, chordIndex) => {
      const triad = pickingTriadNotes(chord);
      const chordTones = pickingAreaTonesWide(chord, context, true);
      if (!chordTones.length) return;
      const isChord = (tone) => triad.some((note) => note.pc === ((tone.midi % 12) + 12) % 12);
      // The road for this chord: the dromos in the hand plus any chord tone
      // the dromos does not hold, low to high.
      const pool = road.filter((tone) => !chordTones.some((other) => other.midi === tone.midi)).map((tone) => Object.assign({}, tone, { passing: true }))
        .concat(chordTones).sort((left, right) => left.midi - right.midi);
      const slots = barsFor(chord) * pulse.length * sub;
      for (let slot = 0; slot < slots; slot++) {
        const onCount = slot % sub === 0;
        let tone;
        if (!current) {
          const centre = context.position + 2;
          tone = chordTones.filter((item) => item.note.role === "R").sort((left, right) => Math.abs(left.fret - centre) - Math.abs(right.fret - centre))[0] || chordTones[0];
        } else if (slot === 0) {
          // Arrival: the third if it is a step away, else the nearest tone.
          const near = chordTones.filter((item) => item.midi !== current.midi).sort((left, right) => Math.abs(left.midi - current.midi) - Math.abs(right.midi - current.midi));
          const third = near.find((item) => /3/.test(String(item.note.role)) && Math.abs(item.midi - current.midi) <= 2);
          tone = third || near[0] || chordTones[0];
          if (tone.midi !== current.midi) direction = Math.sign(tone.midi - current.midi) || direction;
        } else {
          const ahead = (dir) => (dir > 0 ? pool.filter((item) => item.midi > current.midi) : pool.filter((item) => item.midi < current.midi).reverse());
          let line = ahead(direction);
          if (!line.length || (onCount && !line.some(isChord))) { direction = -direction; line = ahead(direction); }
          tone = onCount ? (line.find(isChord) || line[0]) : line[0];
          if (!tone) tone = current;
        }
        const strong = isChord(tone);
        const role = strong ? pickingRoleLabel((triad.find((note) => note.pc === ((tone.midi % 12) + 12) % 12) || {}).role) : "·";
        const arrival = slot === 0;
        nodes.push(Object.assign(pickingNode({ stringIndex: tone.stringIndex, fret: tone.fret }, Object.assign({}, tone.note, { roleLabel: role, colorGroup: !strong ? "scaledeg" : role === "R" ? "root" : arrival ? "target" : /3/.test(role) ? "third" : "fifth" })), {
          roadIndex: chordIndex, roadShort: chord.symbol, roadLabel: `${chord.degreeLabel} ${chord.symbol}`, roadStart: arrival, chordStart: arrival, chordSymbol: chord.symbol,
          backChord: arrival ? chord.notes : null, backBars: barsFor(chord),
          cue: arrival ? `${chord.symbol}: land its ${role === "R" ? "root" : role}` : null,
          phrase: strong ? `${chord.symbol} · ${role}${onCount ? " on the count" : ""}` : `${chord.symbol} · between the counts`
        }));
        current = tone;
      }
    });
    return nodes;
  }
  // With the chords on every other loop, the Stop button says which loop this is.
  function pickingLoopNote() {
    if (pickingBackingMode() !== "swap" || state.picking.runMode !== "loop" || (micListening() && micCalibration().speakers)) return "";
    return (Math.max(1, state.picking.loopCount || 1) - 1) % 2 === 0 ? " · chords" : " · line alone";
  }
  // Which loops carry the chords under the line. Null when the drill has none.
  function pickingBackingMode() {
    if (pickingExercise().builder !== "sayChanges") return null;
    return state.picking.variant === "alone" ? null : state.picking.variant === "swap" ? "swap" : "with";
  }

  // Directional picking: down when the next note is on a higher string, up
  // when it is on a lower one, a hammer or pull when it stays on the string.
  function pickingDirectional(nodes) {
    let previous = null;
    nodes.forEach((node) => {
      let technique;
      if (!previous) technique = "D";
      else if (node.stringIndex === previous.stringIndex) technique = node.midi > previous.midi ? "H" : node.midi < previous.midi ? "P" : (previous.presetTechnique === "D" ? "U" : "D");
      else technique = node.stringIndex > previous.stringIndex ? "D" : "U";
      node.presetTechnique = technique;
      previous = node;
    });
    return nodes;
  }

  // Ninth arpeggios with directional picking (the exercise behind Escanaba,
  // as Billy describes it): 1-3-5-7-9 up and 7-5-3 down on every degree of
  // the dromos, the hand moving up the neck degree by degree.
  // Variant "escanaba": the two-octave shape from B-RoM's tab of Billy's
  // Instagram take (bar 5: 1-3-5-7-9 then 3-5-7-9-3, turning on 9 and 7),
  // sixteenths, strict alternate picking from the low string.
  function pickingNinthArpNodes(context) {
    const scale = M.scaleOf(context.tonic, pickingModeId(context));
    const open = window.Tuning.open();
    const twoOctaves = state.picking.variant === "escanaba";
    const rootString = twoOctaves ? 0 : open.length >= 6 ? 1 : 0;
    let fret = ((scale[0].pc - open[rootString]) % 12 + 12) % 12;
    while (fret < context.position - 2 && fret + 12 <= 9) fret += 12;
    const tonicMidi = open[rootString] + fret;
    const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "I"];
    const ROLES = twoOctaves ? ["1", "3", "5", "7", "9", "3", "5", "7", "9", "3", "9", "7"] : ["1", "3", "5", "7", "9", "7", "5", "3"];
    const UP = twoOctaves ? [2, 4, 6, 8, 9, 11, 13, 15, 16] : [2, 4, 6, 8];
    const OFFSETS = twoOctaves ? [0, 2, 4, 6, 8, 9, 11, 13, 15, 16, 15, 13] : [0, 2, 4, 6, 8, 6, 4, 2];
    const nodes = [];
    for (let degree = 0; degree <= 7; degree++) {
      const steps = OFFSETS.map((step) => degree + step);
      const rootMidi = pickingDegreeMidi(scale, tonicMidi, degree);
      const rootFret = rootMidi - open[rootString];
      if (rootFret > 15) break;
      const triad = spreadDegreeTriad(scale, degree);
      // Up: each note on the next string up when it fits the hand (one fret
      // below the root to four above); a hammer only when it does not.
      // Down: the same places in reverse.
      const up = [{ stringIndex: rootString, fret: rootFret }];
      UP.forEach((step) => {
        const midi = pickingDegreeMidi(scale, tonicMidi, degree + step);
        const previous = up[up.length - 1];
        const candidates = [];
        open.forEach((openMidi, stringIndex) => {
          const value = midi - openMidi;
          if (value < 0 || value > 17 || stringIndex < previous.stringIndex) return;
          const inHand = value === 0 || (value >= rootFret - (twoOctaves ? 2 : 1) && value <= rootFret + (twoOctaves ? 5 : 4));
          candidates.push({ stringIndex, fret: value, score: (inHand ? 0 : 6 + Math.abs(value - rootFret)) + (stringIndex === previous.stringIndex ? 1.5 : 0) + Math.max(0, stringIndex - previous.stringIndex - 1) * 4 });
        });
        candidates.sort((left, right) => left.score - right.score);
        // Two octaves only while the hand holds them (guitar); a four- or
        // three-course neck turns where the hand runs out.
        if (twoOctaves && (up.stopped || (up.length >= 5 && candidates[0] && candidates[0].score >= 6))) { up.stopped = true; return; }
        up.push(candidates[0] || previous);
      });
      const climbed = [0].concat(UP.slice(0, up.length - 1));
      const cellSteps = twoOctaves ? climbed.concat([climbed[climbed.length - 2], climbed[climbed.length - 3]]) : OFFSETS;
      const places = twoOctaves ? up.concat([up[up.length - 2], up[up.length - 3]]) : up.concat([up[3], up[2], up[1]]);
      const roleOf = (offset) => ({ 0: "1", 1: "9", 2: "3", 4: "5", 6: "7" })[offset % 7] || "·";
      cellSteps.map((offset) => degree + offset).forEach((step, at) => {
        const midi = pickingDegreeMidi(scale, tonicMidi, step);
        const placement = places[at];
        const role = twoOctaves ? roleOf(cellSteps[at]) : ROLES[at];
        const pc = ((midi % 12) + 12) % 12;
        const scaleNote = scale.find((note) => note.pc === pc) || {};
        nodes.push(Object.assign(pickingNode(placement, { pc, degree: role, name: scaleNote.name || spellPc(pc), roleLabel: role, colorGroup: at === 0 ? "root" : role === "3" ? "third" : role === "9" ? "target" : "scaledeg" }), {
          roadIndex: degree, roadShort: NUMERALS[degree], roadLabel: `${NUMERALS[degree]} ${triad.symbol} · ${twoOctaves ? "two octaves" : "1-3-5-7-9"}`, roadStart: at === 0, chordStart: at === 0, chordSymbol: triad.symbol,
          cue: at === 0 ? (twoOctaves ? `${NUMERALS[degree]} ${triad.symbol}: two octaves up, turn on the 9. Strict down, up.` : `${NUMERALS[degree]} ${triad.symbol}: up 1-3-5-7-9, back 7-5-3. Down going up, up coming down.`) : at === (twoOctaves ? cellSteps.length - 3 : 4) ? "the turn: the pick is already on its way back" : null,
          cueShort: at === (twoOctaves ? cellSteps.length - 3 : 4) ? "turn" : null,
          phrase: `${NUMERALS[degree]} · ${role}`
        }));
      });
    }
    if (twoOctaves) { nodes.forEach((node, index) => { node.presetTechnique = index % 2 === 0 ? "D" : "U"; }); return nodes; }
    return pickingDirectional(nodes);
  }

  // Light touch (Billy on playing Tony Rice's guitar; Bryan Sutton's pencil
  // pressure): the same line twice at one tempo, the second pass half as hard.
  function pickingLightTouchNodes(context) {
    const scale = M.scaleOf(context.tonic, pickingModeId(context));
    const open = window.Tuning.open();
    const top = open.length - 1;
    const string = Math.max(0, top - 1);
    let tonic = open[string] + ((scale[0].pc - open[string]) % 12 + 12) % 12;
    if (tonic - open[string] < context.position - 3) tonic += 12;
    const line = [];
    for (let step = 0; step <= 7; step++) line.push(step);
    for (let step = 6; step >= 1; step--) line.push(step);
    const nodes = [];
    let anchor = { stringIndex: string, fret: tonic - open[string] };
    [0, 1].forEach((pass) => line.forEach((step, at) => {
      const midi = pickingDegreeMidi(scale, tonic, step);
      const placement = pickingPlaceMidi(midi, anchor, Math.max(1, tonic - open[string] - 1)) || anchor;
      anchor = placement;
      const note = scale[step % 7];
      nodes.push(Object.assign(pickingNode(placement, Object.assign({}, note, { roleLabel: note.degree, colorGroup: step % 7 === 0 ? "root" : "scaledeg" })), {
        presetTechnique: at % 2 === 0 ? "D" : "U",
        roadIndex: pass, roadShort: pass ? "Half as hard" : "Normal", roadLabel: pass ? "Pass 2 · half as hard" : "Pass 1 · your normal touch", roadStart: at === 0, chordStart: at === 0,
        cue: at === 0 ? (pass ? "Half as hard: pencil pressure, same time, let the string do the work" : "Your normal touch. Listen to the tone.") : null,
        phrase: pass ? "half as hard" : "normal touch"
      }));
    }));
    return nodes;
  }

  // Tension and home: four notes of the tonic chord (with its 6th or 7th),
  // four notes of the leading-note diminished (2, 4, ♭6, 7 of the tonic),
  // climbing two shapes and back. Intervals are named from the tonic.
  function pickingTensionHomeNodes(context) {
    const modeId = pickingModeId(context);
    const scale = M.scaleOf(context.tonic, modeId);
    const offs = scale.map((note) => note.off);
    const tonicPc = scale[0].pc;
    const third = offs.includes(4) ? 4 : 3;
    const top = offs.includes(9) ? 9 : offs.includes(10) ? 10 : 12;
    const home = [0, third, 7, top];
    const tension = [2, 5, 8, 11];
    const homeName = scale[0].name + (third === 4 ? (top === 9 ? "6" : top === 10 ? "7" : "") : (top === 10 ? "m7" : top === 9 ? "m6" : "m"));
    const leading = M.scaleOf(context.tonic, "harmonicMinor")[6];
    const tensionName = `${leading.name}°7`;
    const open = window.Tuning.open();
    const tonicMidi = open[0] + (((tonicPc - open[0]) % 12) + 12) % 12 + (context.position >= 7 ? 12 : 0);
    const borrowed = !offs.includes(11);
    const chunks = [];
    let floor = tonicMidi;
    const nextChunk = (set, label, road) => {
      const pitches = [];
      let midi = floor;
      while (pitches.length < 4) {
        if (set.includes((((midi - tonicMidi) % 12) + 12) % 12)) pitches.push(midi);
        midi++;
      }
      floor = pitches[pitches.length - 1] + 1;
      chunks.push({ label, road, pitches });
    };
    for (let round = 0; round < 2; round++) { nextChunk(home, homeName, 0); nextChunk(tension, tensionName, 1); }
    const plan = chunks.concat(chunks.slice(0, -1).reverse().map((chunk) => Object.assign({}, chunk, { pitches: chunk.pitches.slice().reverse(), down: true })));
    const nodes = [];
    let anchor = null;
    plan.forEach((chunk) => chunk.pitches.forEach((midi, step) => {
      const placement = pickingPlaceMidi(midi, anchor, context.position);
      if (!placement) return;
      anchor = placement;
      const interval = M.DEGREE_LABEL[(((midi - tonicMidi) % 12) + 12) % 12];
      const pc = ((midi % 12) + 12) % 12;
      const scaleNote = scale.find((note) => note.pc === pc);
      nodes.push(Object.assign(pickingNode(placement, { pc, degree: interval, name: scaleNote ? scaleNote.name : (pc === leading.pc ? leading.name : "·"), roleLabel: interval, colorGroup: chunk.road ? "target" : pc === tonicPc ? "root" : "scaledeg" }), {
        roadIndex: chunk.road, roadShort: chunk.road ? "Tension" : "Home", roadLabel: chunk.label, roadStart: step === 0, chordStart: step === 0, chordSymbol: chunk.label,
        cue: step === 0 ? (chunk.road ? `tension ${chunk.label}: say 7 2 4 ♭6 from the tonic${borrowed ? " (borrowed leading note)" : ""}` : `home ${chunk.label}: say the intervals`) : null,
        cueShort: null,
        phrase: `${chunk.label} · ${interval}`
      }));
    }));
    return nodes;
  }

  // Passing-tone scale: the dromos plus one passing note so the chord tones
  // fall on the beats in eighths. Down from the start tone, then back up.
  function pickingPassingNodes(context) {
    const modeId = pickingModeId(context);
    const scale = M.scaleOf(context.tonic, modeId);
    const offs = scale.map((note) => note.off);
    const passing = offs.includes(9) ? 8 : offs.includes(10) && !offs.includes(11) ? 11 : 10;
    const eight = offs.concat([passing]).sort((left, right) => left - right);
    const chordTone = (off) => (offs.includes(9) ? [0, offs.includes(4) ? 4 : 3, 7, 9] : [0, offs.includes(4) ? 4 : 3, 7, offs.includes(11) && passing === 10 ? 10 : passing === 11 ? 10 : 10]).includes(off);
    const open = window.Tuning.open();
    const tonicPc = scale[0].pc;
    const tonicLow = open[0] + (((tonicPc - open[0]) % 12) + 12) % 12 + (context.position >= 7 ? 12 : 0);
    const startOff = state.picking.variant === "third" ? (offs.includes(4) ? 4 : 3) : state.picking.variant === "fifth" ? 7 : 0;
    const startIndex = eight.indexOf(startOff);
    const midiAt = (index) => tonicLow + 12 * Math.floor(index / 8) + eight[((index % 8) + 8) % 8];
    const order = [];
    for (let index = startIndex + 8; index > startIndex; index--) order.push(index);
    for (let index = startIndex; index < startIndex + 8; index++) order.push(index);
    const nodes = [];
    let anchor = null;
    order.forEach((index, step) => {
      const midi = midiAt(index);
      const off = eight[((index % 8) + 8) % 8];
      const placement = pickingPlaceMidi(midi, anchor, context.position);
      if (!placement) return;
      anchor = placement;
      const pc = ((midi % 12) + 12) % 12;
      const scaleNote = scale.find((note) => note.pc === pc);
      const strong = chordTone(off);
      nodes.push(Object.assign(pickingNode(placement, { pc, degree: M.DEGREE_LABEL[off], name: scaleNote ? scaleNote.name : M.DEGREE_LABEL[off], roleLabel: strong ? M.DEGREE_LABEL[off] : "·", colorGroup: strong ? "root" : "scaledeg" }), {
        lineStart: step === 0, strong,
        cue: !scaleNote ? "passing note: between two counts, never on one" : null, cueShort: !scaleNote ? "passing" : null,
        phrase: strong ? `chord tone ${M.DEGREE_LABEL[off]} on the count` : !scaleNote ? "passing note" : `${M.DEGREE_LABEL[off]} off the count`
      }));
    });
    return nodes;
  }

  // Enclosures around the tonic triad: neighbour (next dromos note above),
  // approach (half step below), target; or the bebop cell with a chromatic
  // neighbour. A one-slot rest in front puts every target on a beat.
  function pickingEnclosureNodes(context) {
    const modeId = pickingModeId(context);
    const scale = M.scaleOf(context.tonic, modeId);
    const triadPcs = [scale[0], scale[2], scale[4]].map((note) => note.pc);
    const box = P.buildPath(context.tonic, modeId, { layout: "box", position: context.position, startDegree: 1, startString: 0, firstStroke: state.picking.firstStroke, updown: false });
    const seen = new Set();
    const targets = (box ? box.nodes : []).filter((node) => node.note && triadPcs.includes(node.note.pc) && !seen.has(node.midi) && seen.add(node.midi))
      .sort((left, right) => left.midi - right.midi).slice(0, 6);
    if (!targets.length) return [];
    const plan = targets.concat(targets.slice(1, -1).reverse());
    const variant = state.picking.variant || "na";
    const nodes = [{ rest: true, durMult: 1, stringIndex: targets[0].stringIndex, fret: targets[0].fret, midi: targets[0].midi, note: {} }];
    plan.forEach((target) => {
      const pc = target.note.pc;
      const degreeIndex = scale.findIndex((note) => note.pc === pc);
      const above = scale[(degreeIndex + 1) % 7];
      const stepUp = (((above.off - scale[degreeIndex].off) % 12) + 12) % 12;
      const neighbour = { midi: target.midi + stepUp, note: Object.assign({}, above, { roleLabel: "N", colorGroup: "scaledeg" }), cue: `neighbour: the next dromos note above, ${stepUp === 1 ? "a half step here" : "a whole step"}`, cueShort: "N" };
      const approach = { midi: target.midi - 1, note: { pc: ((target.midi - 1) % 12 + 12) % 12, degree: "appr.", name: "·", roleLabel: "A", colorGroup: "target" }, cue: "approach: a half step below the target", cueShort: "A" };
      const chromatic = { midi: target.midi + 1, note: { pc: ((target.midi + 1) % 12 + 12) % 12, degree: "chr.", name: "·", roleLabel: "C", colorGroup: "target" }, cue: "chromatic neighbour, tucked in: never the loud one", cueShort: "chr" };
      const home = { midi: target.midi, note: Object.assign({}, target.note, { colorGroup: "root" }), target: true, cue: `target ${target.note.degree} on the beat`, cueShort: "target" };
      const cell = variant === "an" ? [approach, neighbour, home] : variant === "bebop" ? [approach, neighbour, chromatic, home] : [neighbour, approach, home];
      cell.forEach((item) => {
        const placement = pickingPlaceMidi(item.midi, target, context.position) || { stringIndex: target.stringIndex, fret: Math.max(0, target.fret + (item.midi - target.midi)) };
        nodes.push(Object.assign(pickingNode(placement, item.note), { target: !!item.target, cue: item.cue, cueShort: item.cueShort, phrase: `around ${target.note.degree}` }));
      });
    });
    return nodes;
  }

  // Articulation cells: the dromos on a string pair in fours, one note on
  // the first string and three on the next. Down the pair, then back up.
  function pickingArticNodes(context) {
    const modeId = pickingModeId(context);
    const scale = M.scaleOf(context.tonic, modeId);
    const open = window.Tuning.open();
    const [lower, upper] = pickingPairStrings(state.picking.variant === "middle" ? "up-middle" : "up-top");
    const tonicLow = open[lower] + (((scale[0].pc - open[lower]) % 12) + 12) % 12;
    const pitches = [];
    for (let step = 0; step < 24; step++) {
      const midi = pickingDegreeMidi(scale, tonicLow, step);
      if (midi - open[upper] > 15) break;
      pitches.push({ midi, note: scale[step % 7] });
    }
    const usable = pitches.slice(0, pitches.length - (pitches.length % 4));
    if (usable.length < 8) return [];
    const descending = usable.slice().reverse();
    const cells = [];
    for (let at = 0; at + 3 < descending.length; at += 4) {
      const group = descending.slice(at, at + 4);
      const frets = [group[0].midi - open[upper]].concat(group.slice(1).map((item) => item.midi - open[lower]));
      if (frets.some((fret) => fret < 0)) break;
      cells.push({ ascending: false, label: `down from ${group[0].note.degree}`, tones: group.map((item, index) => pickingNode({ stringIndex: index ? lower : upper, fret: frets[index] }, Object.assign({}, item.note))) });
    }
    const covered = cells.length * 4;
    const ascending = usable.slice(usable.length - covered);
    for (let at = 0; at + 3 < ascending.length; at += 4) {
      const group = ascending.slice(at, at + 4);
      const frets = [group[0].midi - open[lower]].concat(group.slice(1).map((item) => item.midi - open[upper]));
      if (frets.some((fret) => fret < 0)) continue;
      cells.push({ ascending: true, label: `up from ${group[0].note.degree}`, tones: group.map((item, index) => pickingNode({ stringIndex: index ? upper : lower, fret: frets[index] }, Object.assign({}, item.note))) });
    }
    return cells;
  }

  // Four-string voicings cut from the full guitar shapes (Marbin's CAGED
  // routine): top, middle or low four strings; the parts voice-lead.
  function pickingStringSetVoicings(chord, set) {
    const count = window.Tuning.open().length;
    if (!GV || count < 6) return [];
    const lowString = set === "top4" ? count - 4 : set === "mid4" ? Math.max(0, count - 5) : 0;
    const seen = new Set();
    return GV.fullVoicings(chord).map((voicing) => {
      const placements = voicing.placements.filter((placement) => placement.stringIndex >= lowString && placement.stringIndex < lowString + 4);
      if (placements.length < 3) return null;
      const key = placements.map((placement) => `${placement.stringIndex}:${placement.fret}`).join(",");
      if (seen.has(key)) return null;
      seen.add(key);
      return Object.assign({}, voicing, { placements, label: `${voicing.label} · ${set === "top4" ? "top" : set === "mid4" ? "middle" : "low"} four` });
    }).filter(Boolean);
  }

  // ---- Pair cells (FR-82): two adjacent strings, from the Marbin speed lesson.
  // The pair is the top two courses unless the variant names the middle pair.
  function pickingPairStrings(variant) {
    const top = window.Tuning.open().length - 1;
    const upper = /middle/.test(variant || "") ? Math.max(1, top - 1) : top;
    return [upper - 1, upper];
  }

  // The dromos's degree `step` (0 = tonic, 7 = the octave) placed on one
  // string, climbing from the tonic's lowest fret on that string.
  function pickingDegreeMidi(scale, tonicMidi, step) {
    return tonicMidi + 12 * Math.floor(step / 7) + scale[((step % 7) + 7) % 7].off;
  }

  function pickingTriadName(scale, degree) {
    const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII"];
    const semis = (skip) => (((scale[(degree + skip) % 7].off - scale[degree].off) % 12) + 12) % 12;
    const third = semis(2), fifth = semis(4);
    const minor = third === 3;
    const quality = minor ? (fifth === 6 ? "dim" : fifth === 8 ? "m(♯5)" : "m") : (fifth === 8 ? "aug" : fifth === 6 ? "(♭5)" : "");
    const accidental = String(scale[degree].degree).replace(/[0-9]/g, "");
    return { symbol: scale[degree].name + quality, numeral: accidental + (minor ? NUMERALS[degree].toLowerCase() : NUMERALS[degree]) + (fifth === 6 && minor ? "°" : fifth === 8 && !minor ? "+" : "") };
  }

  // Triads as 1 + 2: the lowest tone on the lower string, the other two on
  // the upper. Inversion picks which chord tone is lowest. "cross" runs the
  // root-position triads that fit the hand position on every string pair.
  function pickingPairTriads(context) {
    const modeId = pickingModeId(context);
    const scale = M.scaleOf(context.tonic, modeId);
    const open = window.Tuning.open();
    const variant = state.picking.variant;
    const offsets = variant === "fifth" ? [4, 7, 9] : variant === "third" ? [2, 4, 7] : [0, 2, 4];   // scale steps above the chord root
    const buildOn = (lower, upper, fretWindow) => {
      const tonicLow = open[lower] + (((scale[0].pc - open[lower]) % 12) + 12) % 12;
      const list = [];
      for (let degree = 0; degree <= 7; degree++) {
        const pitches = offsets.map((offset) => pickingDegreeMidi(scale, tonicLow, degree + offset));
        const lowFret = pitches[0] - open[lower];
        const upperFrets = pitches.slice(1).map((midi) => midi - open[upper]);
        if (lowFret < 0 || lowFret > 15 || upperFrets.some((fret) => fret < 0 || fret > 17)) continue;
        if (fretWindow && (lowFret < fretWindow[0] || lowFret > fretWindow[1])) continue;
        const name = pickingTriadName(scale, degree % 7);
        const roles = offsets.map((offset) => ["R", "3", "5", "", "", "", "", "R"][offset % 7] || (offset % 7 === 2 ? "3" : "5"));
        const tones = pitches.map((midi, index) => pickingNode({ stringIndex: index ? upper : lower, fret: index ? upperFrets[index - 1] : lowFret },
          Object.assign({}, scale[(degree + offsets[index]) % 7], { roleLabel: index === 0 ? ["R", "3", "5"][[0, 2, 4].indexOf(offsets[0])] : ["R", "3", "5"][[0, 2, 4].indexOf(offsets[index] % 7)] || "R", colorGroup: "root" })));
        list.push({ symbol: name.symbol, numeral: name.numeral, label: `${name.numeral} ${name.symbol}`, tones });
      }
      return list;
    };
    if (variant !== "cross") { const [lower, upper] = pickingPairStrings(variant); return buildOn(lower, upper); }
    const window_ = [Math.max(0, context.position - 1), context.position + 5];
    const cells = [];
    for (let course = 0; course + 1 < open.length; course++) {
      // The lower-tuned course of the pair takes the low tone (on the laouto
      // the G course sits under the C course next to it).
      const [lower, upper] = open[course + 1] > open[course] ? [course, course + 1] : [course + 1, course];
      buildOn(lower, upper, window_).forEach((cell) => cells.push(Object.assign(cell, { label: `${cell.numeral} ${cell.symbol} · pair ${window.Tuning.names()[lower]}-${window.Tuning.names()[upper]}` })));
    }
    return cells;
  }

  // Scale cells on a string pair: `lowerCount` consecutive degrees on the
  // lower string, the next `upperCount` on the upper. Cells start on degrees
  // 1, 3, 5, 7, ... (thirds), so one cell's last note never opens the next.
  function pickingPairCells(context, lowerCount, upperCount) {
    const modeId = pickingModeId(context);
    const scale = M.scaleOf(context.tonic, modeId);
    const open = window.Tuning.open();
    const [lower, upper] = pickingPairStrings(state.picking.variant);
    const tonicLow = open[lower] + (((scale[0].pc - open[lower]) % 12) + 12) % 12;
    const cells = [];
    for (let start = 0; start <= 14; start += 2) {
      const tones = [];
      let ok = true;
      for (let step = 0; step < lowerCount + upperCount; step++) {
        const stringIndex = step < lowerCount ? lower : upper;
        const midi = pickingDegreeMidi(scale, tonicLow, start + step);
        const fret = midi - open[stringIndex];
        if (fret < 0 || fret > 17) { ok = false; break; }
        tones.push(pickingNode({ stringIndex, fret }, Object.assign({}, scale[(start + step) % 7])));
      }
      if (!ok) break;
      cells.push({ label: `from degree ${scale[start % 7].degree}`, tones });
    }
    return cells;
  }

  // Scale roads (FR-80): the same dromos along five routes, one after the
  // other. The box sits at the selected position; the slanted and narrow
  // shapes take the start degree that lands them nearest to it.
  const SCALE_ROADS = [
    { id: "box", label: "Box · in position, low course to high", short: "Box", layout: "box", degrees: [1] },
    { id: "3nps", label: "Three notes per string", short: "3 per string", layout: "3nps", degrees: [1] },
    { id: "diagonal", label: "Diagonal · down, then up", short: "Diagonal", layout: "3nps", degrees: [3, 5, 2, 4, 6, 7], descendFirst: true },
    { id: "2nps", label: "Two notes per string", short: "2 per string", layout: "2nps", degrees: [1, 2, 3, 4, 5, 6, 7] },
    { id: "course", label: "Along one course", short: "One course", layout: "horizontal", degrees: [1] }
  ];

  function pickingRoadNodes(context) {
    const modeId = pickingModeId(context);
    const top = window.Tuning.open().length - 1;
    const used = new Set();
    const signature = (nodes) => nodes.map((node) => `${node.stringIndex}:${node.fret}`).sort().join(" ");
    const roads = [];
    SCALE_ROADS.forEach((road) => {
      let best = null;
      road.degrees.forEach((startDegree) => {
        const path = P.buildPath(context.tonic, modeId, {
          layout: road.layout, position: context.position, startDegree,
          startString: road.layout === "horizontal" ? top : crossStartString(road.layout, 0), firstStroke: state.picking.firstStroke, updown: true
        });
        if (!path || path.nodes.length < 3) return;
        const key = signature(path.nodes);
        if (used.has(key)) return;
        const distance = Math.abs(path.meta.lowFret - context.position);
        if (!best || distance < best.distance) best = { path, distance, key };
      });
      if (!best) return;
      used.add(best.key);
      let nodes = best.path.nodes.map((node) => Object.assign({}, node));
      if (road.descendFirst) {
        // The path is up-and-back; turn it into down-and-back from the top.
        const ascending = nodes.slice(0, Math.ceil(nodes.length / 2) + (nodes.length % 2 ? 0 : 1));
        const top_ = ascending.length - 1;
        nodes = ascending.slice().reverse().concat(ascending.slice(1, top_));
      }
      roads.push({ id: road.id, label: road.label, short: road.short, nodes });
    });
    return roads;
  }

  function pickingTourStops(context, long) {
    const options = { layout: "box", startDegree: 1, firstStroke: state.picking.firstStroke, updown: false };
    const all = P.positionsFor(context.tonic, pickingModeId(context), options, context.position)
      .filter((rung) => rung.lowFret <= 12).sort((left, right) => left.lowFret - right.lowFret);
    if (!all.length) return [];
    const here = all.reduce((best, rung) => Math.abs(rung.position - context.position) < Math.abs(best.position - context.position) ? rung : best, all[0]);
    const collect = (list, step) => {
      const found = [];
      let last = here.lowFret;
      list.forEach((rung) => { if (found.length < 2 && (rung.lowFret - last) * step >= 3) { found.push(rung); last = rung.lowFret; } });
      return found;
    };
    const up = collect(all, 1);
    const down = long && up.length ? [] : collect(all.slice().reverse(), -1);
    if (!up.length && !down.length) return [];
    const first = { position: context.position, lowFret: here.lowFret };
    const loop = (side) => side.length === 2 ? [side[0], side[1], side[0]] : side.length === 1 ? [side[0]] : [];
    return [first].concat(loop(up), up.length && down.length ? [first] : [], loop(down));
  }

  function buildPickingSession(context) {
    const first = buildPickingPass(context);
    first.travel = { eligible: false, on: false, stops: [] };
    const exercise = first.exercise;
    if (state.picking.runMode !== "loop" || PICKING_NO_TOUR.has(exercise.sequence) || !first.nodes.length || first.nodes.length > 96) return first;
    const stops = pickingTourStops(first.context, first.nodes.length > 40);
    if (stops.length < 2) return first;
    const signature = (nodes) => nodes.map((node) => `${node.stringIndex}:${node.fret}`).join(" ");
    const passes = [first].concat(stops.slice(1).map((stop) => buildPickingPass(Object.assign({}, first.context, { position: stop.position }))));
    const home = signature(first.nodes);
    if (!passes.some((pass) => pass.nodes.length && signature(pass.nodes) !== home)) return first;
    first.travel.eligible = true;
    if (!state.picking.travel) return first;
    const nodes = [];
    passes.forEach((pass, passIndex) => pass.nodes.forEach((node, index) =>
      nodes.push(Object.assign({}, node, { tourStop: passIndex + 1 }, index === 0 ? { positionShift: true } : null))));
    const frets = nodes.map((node) => node.fret);
    return Object.assign({}, first, {
      nodes,
      meta: Object.assign({}, first.meta, { lowFret: Math.min.apply(null, frets), highFret: Math.max.apply(null, frets) }),
      travel: { eligible: true, on: true, stops: passes.map((pass) => pass.nodes.filter((node) => node.fret > 0).reduce((low, node) => Math.min(low, node.fret), 99)).map((fret) => fret === 99 ? 0 : fret) }
    });
  }

  function buildPickingPass(context) {
    const exercise = pickingExercise();
    const resolved = Object.assign({ tonic: state.tonic, position: state.lab.position }, context || {});
    const base = pickingBaseNodes(exercise, resolved);
    const pulse = S.beatMap(S.byId(state.groove.styleId));
    const compMode = exercise.sequence === "comp";
    if (compMode) {
      // The pattern owns the grid: its steps per click become the subdivision.
      const pattern = PK.compPattern(state.groove.styleId, state.picking.comp.patternId);
      state.picking.comp.patternId = pattern.id;
      state.picking.subdivision = pattern.stepsPerUnit;
    }
    let nodes = PK.buildSequence(exercise.id, base.nodes, pulse, state.picking.firstStroke, state.picking.variant,
      state.picking.subdivision, compMode ? Object.assign({ rhythm: state.groove.styleId }, state.picking.comp)
        : Object.assign({}, state.picking.workbench, { startIndex: base.nodes.startIndex || 0, grooveId: state.groove.styleId, chordPick: state.picking.chordPick }));
    if (compMode) {
      // Each event remembers its bar's grip so the board can show the shape.
      let barIndex = -1;
      nodes.forEach((node) => { if (node.barStart) barIndex++; node.barIndex = Math.max(0, barIndex); });
    }
    // Loop law: a loop fills whole bars of the rhythm. If one pass would leave
    // more than a third of a bar ringing, play two or three passes first so
    // the hand keeps moving; then the landing rings to the bar line.
    const sub = state.picking.subdivision;
    const barBeats = pulse.length;
    const passBeats = nodes.reduce((sum, node) => sum + (node.durMult > 0 ? node.durMult : 1), 0) / sub;
    const restFor = (count) => Math.ceil(count * passBeats / barBeats - 1e-9) * barBeats - count * passBeats;
    let passes = 1;
    // Only SHORT loops repeat before landing; a long line simply lands and rings.
    if (passBeats > 0 && passBeats < 2 * barBeats && restFor(1) > barBeats / 3 + 1e-9) {
      for (let count = 2; count <= 3; count++) if (restFor(count) <= barBeats / 3 + 1e-9) { passes = count; break; }
    }
    if (passes > 1) {
      const single = nodes;
      nodes = [];
      for (let pass = 0; pass < passes; pass++) single.forEach((node) => nodes.push(Object.assign({}, node, pass ? { passRepeat: pass + 1 } : {})));
    }
    let priorPick = state.picking.firstStroke;
    for (let index = 0; index < nodes.length; index++) {
      const node = nodes[index];
      if (index > 0 && !node.chord && !node.bass && !nodes[index - 1].chord && !nodes[index - 1].bass) node.crossing = P.crossingType(nodes[index - 1].stringIndex, node.stringIndex, priorPick);
      if (node.stroke) priorPick = node.stroke;
    }
    // The notes follow the selected RHYTHM, not just the click: each event
    // learns which beat of the rhythm it lands on (duration-aware, so dotted
    // formations stay honest). Group starts and beat one get visible marks;
    // drills that own structural accents keep them - this is a second,
    // rhythm-coloured channel, never an overwrite.
    let beatCursor = 0;
    for (let index = 0; index < nodes.length; index++) {
      const node = nodes[index];
      const onBeat = Math.abs(beatCursor - Math.round(beatCursor)) < 1e-6;
      if (onBeat) {
        const beatIndex = Math.round(beatCursor) % pulse.length;
        node.rhythmBeat = beatIndex + 1;
        node.rhythmFirst = !!pulse[beatIndex].first;
        node.rhythmGroup = pulse[beatIndex].group;
      }
      beatCursor += (node.durMult > 0 ? node.durMult : 1) / state.picking.subdivision;
    }
    PK.fillToBars(nodes, sub, barBeats);
    const frets = nodes.map((node) => node.fret);
    return {
      exercise, nodes, pulse, current: base.current, next: base.next, context: resolved,
      bars: compMode ? base.nodes : null,
      meta: {
        lowFret: frets.length ? Math.min(...frets) : 0,
        highFret: frets.length ? Math.max(...frets) : 0,
        inside: nodes.filter((node) => node.crossing === "inside").length,
        outside: nodes.filter((node) => node.crossing === "outside").length
      }
    };
  }

  // ---- Autopilot (FR-85): tempo ladder, fading map, mixed keys --------------
  function loadAutopilot() {
    // The mic always starts off: it needs permission each visit.
    try { return Object.assign({ tempo: true, two: false, fade: true, mix: false }, JSON.parse(localStorage.getItem("dromos-autopilot") || "{}"), { mic: false }); }
    catch (error) { return { tempo: true, two: false, fade: true, mix: false, mic: false }; }
  }
  function saveAutopilot() {
    try { localStorage.setItem("dromos-autopilot", JSON.stringify(state.picking.autopilot)); } catch (error) { /* storage unavailable */ }
  }
  function pickingMapLevel() {
    if (state.picking.reveal || !state.picking.autopilot.fade) return "full";
    // A fourth level past memory: eyes closed (Billy practised like Doc
    // Watson, without looking): neck and strip hidden, count and ears only.
    if (state.picking.fadePasses >= 3) return "eyes";
    return PE ? PE.fadeLevel(state.picking.fadePasses) : "full";
  }
  // The ladder starts where the drill starts and climbs toward the rhythm's
  // band (or 24 BPM above the start when the rhythm has no printed band).
  function pickingLadder() {
    if (!state.picking.ladder) {
      const band = S.byId(state.groove.styleId).tempoBand;
      const start = state.bpm;
      const goal = Math.min(220, Math.max(start + 24, band && band.high ? band.high : 0));
      state.picking.ladder = { start, goal };
    }
    return state.picking.ladder;
  }
  const MIX_RING = ["D", "G", "A", "E", "C"];
  function pickingMixRing() {
    const ring = MIX_RING.filter((tonic) => tonic !== state.tonic);
    return [state.tonic].concat(ring);
  }

  let toastTimer = 0;
  function toast(message) {
    const node = $("toast");
    if (!node) return;
    node.textContent = message;
    node.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { node.hidden = true; }, 3200);
  }

  function renderPickingAutopilot() {
    const ap = state.picking.autopilot;
    const level = pickingMapLevel();
    [["apTempo", ap.tempo], ["apTwo", ap.two], ["apFade", ap.fade], ["apMix", ap.mix], ["apMic", ap.mic], ["apRec", state.picking.takeOn]].forEach(([id, on]) => {
      $(id).setAttribute("aria-pressed", String(on));
      $(id).classList.toggle("active", on);
    });
    const apOn = [ap.tempo, ap.two, ap.fade, ap.mix, ap.mic, state.picking.takeOn].filter(Boolean).length;
    renderTakes();
    if ($("apSheetCount")) $("apSheetCount").textContent = apOn ? `${apOn} on` : "off";
    $("stage").classList.toggle("eyes-closed", state.view === "picking" && level === "eyes");
    const ladder = pickingLadder();
    const steps = [];
    for (let bpm = ladder.start; bpm <= ladder.goal; bpm += 4) steps.push(bpm);
    const width = 150 / Math.max(1, steps.length);
    $("pickingLadder").innerHTML = steps.map((bpm, index) => {
      const here = bpm === state.bpm || (index === steps.length - 1 && state.bpm >= bpm);
      const done = bpm < state.bpm;
      return `<rect x="${(index * width + 1).toFixed(1)}" y="${here ? 2 : 8}" width="${Math.max(1, width - 2).toFixed(1)}" height="${here ? 18 : 12}" rx="2" class="${here ? "here" : done ? "done" : ""}"/>`;
    }).join("");
    $("pickingLadderText").textContent = ap.two ? `Two tempos · ${state.picking.twoPhase === "free" ? "free pass" : `near tempo ${Math.round(ladder.goal * 0.85)}`}` : ap.tempo ? `${ladder.start} to ${ladder.goal} · +4 after 3 clean` : "Ladder off";
    $("pickingCleanDots").innerHTML = [0, 1, 2].map((index) => `<i class="${index < state.picking.cleanPasses ? "ok" : ""}"></i>`).join("");
    const segment = state.picking.activeSegment;
    const nowTonic = segment && segment.tonic ? segment.tonic : state.tonic;
    const ring = pickingMixRing();
    const next = ring[(Math.max(0, ring.indexOf(nowTonic)) + 1) % ring.length];
    const modeName = (M.MODES[state.modeId] || M.MODES.major).name.toLowerCase();
    const pills = [
      `<span class="ps-pill strong">${level === "full" ? "Map: full" : level === "hints" ? "Map: next note only" : level === "eyes" ? "Eyes closed · count and listen" : "Map: hidden · from memory"}${level === "memory" || level === "eyes" ? ` <button type="button" id="btnPickingReveal">Show</button>` : ""}</span>`,
      `<span class="ps-pill">Clean ${state.picking.cleanPasses} of 3 at ${state.bpm}</span>`
    ];
    const todayIndex = PE ? todayActiveStep() : null;
    if (todayIndex != null) {
      const plan = todayPlan();
      const step = plan[todayIndex];
      if (step) {
        const done = todayStepDone(step, PE.load(), PE.dayStamp());
        pills.push(`<span class="ps-pill today">Today ${todayIndex + 1} of ${plan.length} · ${TODAY_KIND[step.kind]}${done ? ` · done <button type="button" id="btnTodayNext">${todayIndex + 1 < plan.length ? "Next step" : "Finish"}</button>` : ""}</span>`);
      }
    }
    if (micStatus) {
      const last = state.picking.micLast;
      pills.push(`<span class="ps-pill mic">🎙 ${escapeHtml(micStatus)}${last && ap.mic ? ` · last loop ${last.hits}/${last.expected}, spread ${last.spreadMs} ms` : ""}${ap.mic && micCalibration() ? ` <button type="button" id="btnMicRecal">Recalibrate</button>` : ""}</span>`);
    }
    if (ap.mix) pills.push(`<span class="ps-pill">${state.picking.playing ? `Now in ${nowTonic} · next ${next}` : `Mixes ${ring.join(" ")}`} ${escapeHtml(modeName)}</span>`);
    $("pickingStatus").innerHTML = pills.join("");
    const recal = $("btnMicRecal");
    if (recal) recal.onclick = micRecalibrate;
    const todayNext = $("btnTodayNext");
    if (todayNext) todayNext.onclick = () => startTodayStep(todayIndex + 1);
    const reveal = $("btnPickingReveal");
    if (reveal) reveal.onclick = () => {
      state.picking.reveal = true; renderPickingLab();
      setTimeout(() => { state.picking.reveal = false; if (state.view === "picking") renderPickingLab(); }, 2500);
    };
  }

  // ---- Mic scoring (FR-85, step 6) ------------------------------------------
  // The microphone hears each loop on the playback clock; the loop scores
  // itself Clean or Missed through the same path as the buttons. On speakers
  // the guide notes are muted and the click plays only the count-in, so the
  // mic hears the player and not the app (calibration finds out which).
  let pickMic = null;
  const micExpected = new Map();
  let micStatus = "";
  function micCalibration() {
    try { return JSON.parse(localStorage.getItem("dromos-mic-cal") || "null"); } catch (error) { return null; }
  }
  const micListening = () => !!(state.picking.autopilot.mic && pickMic && pickMic.active() && micCalibration());
  const waitMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  async function micClicks(count, gap) {
    const start = AU.now() + 0.6;
    const times = [];
    for (let k = 0; k < count; k++) { const time = start + k * gap; AU.click(time, k === 0); times.push(time); }
    await waitMs((count * gap + 0.9) * 1000);
    return { times, heard: pickMic.between(start - 0.1, start + count * gap + 0.5, 0) };
  }
  async function micCalibrate() {
    micStatus = "Calibrating · stay silent for eight clicks"; renderPickingAutopilot();
    const silent = await micClicks(8, 0.5);
    let latency = OL.calibrate(silent.times, silent.heard);
    let speakers = latency != null;
    if (!speakers) {
      micStatus = "Headphones · now pick an open string on each of eight clicks"; renderPickingAutopilot();
      await waitMs(900);
      const played = await micClicks(8, 0.6);
      latency = OL.calibrate(played.times, played.heard);
    }
    if (latency == null) throw new Error("calibration");
    const calibration = { latency, speakers, at: PE ? PE.dayStamp() : "" };
    try { localStorage.setItem("dromos-mic-cal", JSON.stringify(calibration)); } catch (error) { /* storage unavailable */ }
    return calibration;
  }
  // ---- Take recorder (FR-90): record the run, listen back, keep the best ----
  const takeShelf = TAKES ? TAKES.createShelf(6) : null;
  let takeRec = null;
  let takePlayer = null;
  let takePlayingId = null;
  function takeMixDefault() {
    try { const saved = localStorage.getItem("dromos-take-mix"); if (saved != null) return saved === "1"; } catch (error) { /* storage unavailable */ }
    const cal = micCalibration();
    return !!cal && !cal.speakers;
  }
  async function setTakeRecording(on) {
    stopPlay();
    const rec = state.picking;
    if (!on) {
      rec.takeOn = false;
      if (takeRec) takeRec.disarm();
      renderPickingLab(); return;
    }
    if (!TAKES || typeof MediaRecorder === "undefined" || !navigator.mediaDevices) { toast("This browser cannot record. Use current Chrome, Safari or Edge."); return; }
    try {
      if (!await readyPracticeAudio(pickingReferenceVoice())) throw new Error("audio");
      takeRec = takeRec || TAKES.createRecorder();
      await takeRec.arm(AU.context());
      rec.takeOn = true;
      if (rec.takeMix == null) rec.takeMix = takeMixDefault();
    } catch (error) {
      rec.takeOn = false;
      if (takeRec) takeRec.disarm();
      toast("No microphone. Allow it in the browser and try again.");
    }
    renderPickingLab();
  }
  function startTake() {
    const rec = state.picking;
    if (!rec.takeOn || !takeRec || !takeRec.armed()) return;
    stopTakePlayback();
    const exercise = PK.EXERCISES.find((item) => item.id === state.picking.exerciseId);
    rec.takeRun = {
      bpm: state.bpm, loops: 0, clean: 0,
      title: exercise ? exercise.title : "Take",
      context: `${state.tonic} ${(M.MODES[state.modeId] || M.MODES.major).name}`
    };
    try { takeRec.start({ appOutput: AU.outputNode(), includeApp: !!rec.takeMix, delay: TAKES.mixDelay(micCalibration(), AU.context()) }); }
    catch (error) { rec.takeRun = null; }
  }
  function finishTake() {
    const rec = state.picking;
    if (!takeRec || !takeRec.recording()) return;
    const run = rec.takeRun || { bpm: state.bpm, loops: 0, clean: 0, title: "Take", context: "" };
    rec.takeRun = null;
    takeRec.stop().then((result) => {
      // Under two seconds is a false start, not a take.
      if (!result || !result.blob.size || result.seconds < 2) return;
      const added = takeShelf.add(Object.assign({}, run, { seconds: result.seconds, mime: result.mime, url: URL.createObjectURL(result.blob) }));
      added.dropped.forEach((take) => URL.revokeObjectURL(take.url));
      renderTakes();
    });
  }
  function stopTakePlayback() {
    if (takePlayer) { takePlayer.pause(); takePlayer.currentTime = 0; }
    takePlayingId = null;
  }
  function playTake(id) {
    const take = takeShelf.get(id);
    if (!take) return;
    if (takePlayingId === id) { stopTakePlayback(); renderTakes(); return; }
    if (state.picking.playing) { stopPlay(); renderPickingLab(); }
    if (!takePlayer) {
      takePlayer = new Audio();
      takePlayer.addEventListener("ended", () => { takePlayingId = null; renderTakes(); });
      takePlayer.addEventListener("timeupdate", () => {
        const bar = document.querySelector(`#pickingTakes [data-take="${takePlayingId}"] .ptake-bar i`);
        const current = takeShelf.get(takePlayingId);
        if (bar && current) bar.style.width = `${Math.min(100, (takePlayer.currentTime / Math.max(0.1, current.seconds)) * 100).toFixed(1)}%`;
      });
    }
    takePlayer.src = take.url;
    takePlayingId = id;
    takePlayer.play().catch(() => { takePlayingId = null; renderTakes(); });
    renderTakes();
  }
  function renderTakes() {
    const host = $("pickingTakes");
    if (!host) return;
    const rec = state.picking;
    const takes = takeShelf ? takeShelf.list() : [];
    const show = state.view === "picking" && (rec.takeOn || takes.length > 0);
    host.classList.toggle("hidden", !show);
    if (!show) { host.innerHTML = ""; return; }
    const rows = takes.map((take) => `<li class="ptake${take.kept ? " kept" : ""}${takePlayingId === take.id ? " playing" : ""}" data-take="${take.id}">
        <button type="button" class="ptake-play" data-take-play="${take.id}" aria-label="${takePlayingId === take.id ? "Stop" : "Play"} take ${take.number}">${takePlayingId === take.id ? "■ Stop" : "▶ Play"}</button>
        <div class="ptake-what"><b>${escapeHtml(TAKES.label(take))}</b><small>${escapeHtml(take.title)} · ${escapeHtml(take.context)}</small><span class="ptake-bar" aria-hidden="true"><i></i></span></div>
        <button type="button" class="ptake-keep" data-take-keep="${take.id}" aria-pressed="${take.kept}">${take.kept ? "Kept" : "Keep"}</button>
        <a class="ptake-save" href="${take.url}" download="${escapeHtml(TAKES.fileName(take))}">Save</a>
        <button type="button" class="ptake-delete" data-take-delete="${take.id}" aria-label="Delete take ${take.number}">Delete</button>
      </li>`).join("");
    host.innerHTML = `<header class="ptakes-head"><h3>Takes</h3>${rec.takeOn ? `<span class="ptakes-state">${state.picking.playing ? "Recording this run" : "Recording is on · press Start"}</span>` : ""}
        <label class="ptakes-mix"><input type="checkbox" id="takeMix"${rec.takeMix ? " checked" : ""}${rec.takeOn ? "" : " disabled"} /> Include the click and guide notes (with headphones)</label></header>
      ${takes.length ? `<ol class="ptakes-list">${rows}</ol>` : `<p class="ptakes-empty">Press Start, play the loop, then Stop. The take lands here so you can listen back.</p>`}
      <p class="ptakes-note">Take it again. Keep the best one. Takes live in this tab until you reload, so save the ones you want. Billy Strings records a tune 15 to 20 times before he sends one to his teacher: <a href="https://www.learnwithsonora.com/case-studies/billystrings" target="_blank" rel="noopener">Sonora Guitar Intensive case study</a> (the program's own account).</p>`;
    const mix = $("takeMix");
    if (mix) mix.onchange = () => {
      rec.takeMix = mix.checked;
      try { localStorage.setItem("dromos-take-mix", mix.checked ? "1" : "0"); } catch (error) { /* storage unavailable */ }
    };
  }
  function takesTap(event) {
    const play = event.target.closest("[data-take-play]");
    if (play) { playTake(play.dataset.takePlay); return; }
    const keep = event.target.closest("[data-take-keep]");
    if (keep) { takeShelf.keep(keep.dataset.takeKeep).dropped.forEach((take) => URL.revokeObjectURL(take.url)); renderTakes(); return; }
    const remove = event.target.closest("[data-take-delete]");
    if (remove) {
      if (takePlayingId === remove.dataset.takeDelete) stopTakePlayback();
      const take = takeShelf.remove(remove.dataset.takeDelete);
      if (take) URL.revokeObjectURL(take.url);
      renderTakes();
    }
  }

  async function setMicScoring(on) {
    stopPlay();
    if (!on) {
      state.picking.autopilot.mic = false;
      if (pickMic) pickMic.stop();
      micStatus = ""; renderPickingLab(); return;
    }
    if (!OL || !navigator.mediaDevices) { toast("This browser cannot listen. Use current Chrome, Safari or Edge."); return; }
    state.picking.autopilot.mic = true;
    micStatus = "Asking for the microphone · audio stays in this page"; renderPickingAutopilot();
    try {
      if (!await readyPracticeAudio(pickingReferenceVoice())) throw new Error("audio");
      pickMic = pickMic || OL.createMic();
      if (!pickMic.active()) await pickMic.start(AU.context());
      if (!micCalibration()) await micCalibrate();
      const cal = micCalibration();
      micStatus = `Listening · ${cal.speakers ? "speakers: guide notes off, click on the count-in only" : "headphones"} · ${Math.round(cal.latency * 1000)} ms`;
    } catch (error) {
      state.picking.autopilot.mic = false;
      if (pickMic) pickMic.stop();
      micStatus = "";
      toast(error && error.message === "calibration" ? "Could not hear the clicks or the string. Move closer to the mic and try again." : "No microphone. Allow it in the browser and try again.");
    }
    renderPickingLab();
  }
  function micRecalibrate() {
    try { localStorage.removeItem("dromos-mic-cal"); } catch (error) { /* storage unavailable */ }
    setMicScoring(true);
  }
  // Score one finished loop from what the mic heard.
  function scoreMicLoop(iteration, spacing) {
    const expected = micExpected.get(iteration);
    micExpected.delete(iteration);
    if (!expected || !expected.length || !micListening()) return;
    const cal = micCalibration();
    const heard = pickMic.between(expected[0] - 0.12, expected[expected.length - 1] + 0.12, cal.latency);
    const result = OL.scoreLoop(heard, expected, { tolerance: Math.min(0.07, spacing * 0.45), spreadLimit: Math.max(0.015, spacing * 0.12) });
    state.picking.micLast = result;
    const late = result.meanMs > 0 ? `${result.meanMs} ms late` : result.meanMs < 0 ? `${-result.meanMs} ms early` : "on the beat";
    scorePickingLoop(result.clean, ` Heard ${result.hits} of ${result.expected}, ${late} on average${result.clean ? "" : ` · ${result.reason}`}.`);
  }

  // One scoring tap. Records the card for spaced review, climbs or drops the
  // ladder, fades or restores the map, and says what changed.
  function scorePickingLoop(clean, heardNote) {
    const ap = state.picking.autopilot;
    if (state.picking.takeRun) { state.picking.takeRun.loops += 1; if (clean) state.picking.takeRun.clean += 1; }
    const segment = state.picking.activeSegment;
    const tonic = segment && segment.tonic ? segment.tonic : state.tonic;
    const modeId = segment && segment.modeId ? segment.modeId : state.modeId;
    let note = "";
    if (PE) {
      const store = PE.load();
      const result = PE.record(store, { drill: state.picking.exerciseId, tonic, mode: modeId, clean, tempo: state.bpm });
      PE.save(store);
      if (result.advanced) note = ` Set banked at ${state.bpm}: back for review in ${PE.INTERVALS[result.card.step]} day${PE.INTERVALS[result.card.step] === 1 ? "" : "s"}.`;
      if (result.lapsed) note = " This one comes back tomorrow.";
    }
    const before = state.bpm;
    if (clean) state.picking.fadePasses += 1; else state.picking.fadePasses = 0;
    let message;
    if (ap.two) {
      // Two tempos (Rob Cappelletto): a free pass with no click to check the
      // fingering and picking, then near full tempo. No 1 BPM creep.
      const goal = pickingLadder().goal;
      if (state.picking.twoPhase === "free") {
        if (clean) {
          state.picking.twoPhase = "near"; state.picking.metronome = state.picking.twoClick !== false;
          state.bpm = Math.round(goal * 0.85); state.picking.cleanPasses = 0; state.picking.fadePasses = 0;
          message = `Free pass clean. Now near tempo: ${state.bpm}.`;
        } else message = "Free pass again: slower is fine, the click is off.";
      } else if (clean) {
        state.picking.cleanPasses = Math.min(3, state.picking.cleanPasses + 1);
        message = "Clean near tempo.";
        if (state.picking.cleanPasses >= 3) {
          const held = state.bpm;
          state.picking.ladder.goal = Math.min(240, goal + 4); state.picking.cleanPasses = 0; state.picking.fadePasses = 0;
          state.bpm = Math.round(state.picking.ladder.goal * 0.85);
          message = `Three clean near tempo at ${held}. Goal up 4: near tempo is now ${state.bpm}.`;
        }
      } else {
        state.picking.twoPhase = "free"; state.picking.twoClick = state.picking.metronome; state.picking.metronome = false;
        state.bpm = Math.max(40, Math.round(goal * 0.6)); state.picking.cleanPasses = 0;
        message = "Missed: one free pass, no click, slow. Check every finger and every stroke.";
      }
    } else if (ap.tempo && PE) {
      const ladder = pickingLadder();
      const step = PE.ladderStep({ tempo: state.bpm, cleans: state.picking.cleanPasses, need: 3, step: 4, start: ladder.start, goal: ladder.goal }, clean);
      state.picking.cleanPasses = step.ladder.cleans;
      state.bpm = step.ladder.tempo;
      if (step.raised) { state.picking.fadePasses = 0; message = `Three clean loops · tempo up to ${state.bpm}. The map comes back for the new speed.`; }
      else if (step.reachedGoal) message = `Goal ${ladder.goal} held clean.`;
      else if (step.dropped) message = `Missed · back to ${state.bpm} with the full map.`;
      else message = clean ? (ap.fade ? (state.picking.fadePasses === 1 ? "Clean · next loop shows only the next note." : "Clean · next loop is from memory.") : "Clean.") : "Missed · the full map is back.";
      if (state.bpm !== before) recordRung(state.bpm);
    } else {
      if (clean) state.picking.cleanPasses = Math.min(3, state.picking.cleanPasses + 1);
      else { state.picking.cleanPasses = 0; state.bpm = Math.max(30, state.bpm - 4); recordRung(state.bpm); }
      message = clean ? "Clean." : `Missed · ${state.bpm} BPM.`;
    }
    toast(message + (heardNote || "") + note);
    if (state.bpm !== before) {
      AU.setBpm(state.bpm); persistPreferences(); syncPersistentControls();
      // A new tempo restarts the loop at the new speed, without a count-in.
      // On speakers with the mic on, the count-in is the only click, so keep it.
      if (state.picking.playing) { state.picking.skipCountIn = !(micListening() && micCalibration().speakers); playPickingExercise(); return; }
    }
    renderPickingLab();
  }

  // Practice minutes for Today and the streak: any playback counts.
  let playingSince = 0;
  function bankPracticeTime(playing) {
    if (playing) { if (!playingSince) playingSince = Date.now(); return; }
    if (!playingSince || !PE) { playingSince = 0; return; }
    const minutes = Math.min(30, (Date.now() - playingSince) / 60000);
    playingSince = 0;
    if (minutes < 0.05) return;
    const store = PE.load();
    PE.addMinutes(store, PE.dayStamp(), minutes);
    PE.save(store);
  }

  function pickingPracticalPositions(tonic) {
    const exercise = pickingExercise();
    const compareLayout = state.picking.route === "tiered" ? "2nps" : "horizontal";
    const layout = exercise.sequence === "arpeggio" ? "2nps" : exercise.compare ? compareLayout : exercise.layout;
    const options = {
      layout, position: state.lab.position, startDegree: state.lab.startDegree,
      startString: crossStartString(layout, state.lab.startString), firstStroke: state.picking.firstStroke,
      updown: exercise.id === "outside-pairs" || exercise.id === "mixed-crossings" || exercise.id === "triplet-grammar"
    };
    const positions = P.positionsFor(tonic, state.modeId, options, state.lab.position).filter((item) => item.lowFret <= 15);
    if (!positions.some((item) => item.position === state.lab.position)) {
      const current = P.buildPath(tonic, state.modeId, options);
      positions.push({ position: state.lab.position, lowFret: current ? current.meta.lowFret : state.lab.position });
    }
    return positions;
  }

  function pickingRunPlan() {
    if (state.picking.runMode === "loop" && state.picking.autopilot.mix) {
      // Mixed keys: the same drill, one pass per key, round and round.
      return pickingMixRing().map((tonic) => ({ tonic, position: state.lab.position, label: tonic, mix: true }));
    }
    if (state.picking.runMode === "loop") {
      // Infinite loop: one stage; the audio engine repeats it seamlessly.
      return [{ tonic: state.tonic, position: state.lab.position, label: "loop" }];
    }
    if (state.picking.runMode === "evolve" && state.picking.movement === "band") {
      // The band route: G D Dm Am E Em, ordered so each hop's pivot note IS
      // the destination tonic. Minor slots use the minor-family dromos.
      return PK.BAND_KEY_CYCLE.map((stage) => ({
        tonic: stage.tonic,
        modeId: bandStageModeId(stage.quality),
        position: state.lab.position,
        label: `${stage.tonic}${stage.quality === "minor" ? "m" : ""}`
      }));
    }
    return PK.buildPracticePlan({
      tonic: state.tonic, position: state.lab.position, repeats: state.picking.repeats,
      runMode: state.picking.runMode, movement: state.picking.movement,
      tonics: M.TONICS, positions: pickingPracticalPositions(state.tonic)
    });
  }

  function selectPickingExercise(id) {
    stopPlay();
    const exercise = PK.byId(id);
    state.picking.exerciseId = exercise.id;
    state.picking.variant = exercise.variants && exercise.variants.length ? exercise.variants[0].id : "alternate";
    // A triplet drill opened at subdivision 2 would play its grammar as
    // straight eighths — the drill's own grid wins, the seg still overrides.
    // A drill's own grid wins while it is open; a drill without one returns
    // to the player's chosen grid (it used to inherit the last drill's).
    state.picking.subdivision = exercise.id === "seam-loop" && state.picking.seam ? state.picking.seam.subdivision
      : exercise.subdivision || state.picking.userSubdivision || 2;
    state.picking.markedIndex = null;
    if (exercise.id !== "phrase-workbench" && exercise.id !== "rhythm-comp") state.picking.lastPlanExerciseId = exercise.id;
    // 32nds (8/click) are measured-tremolo pedagogy (Mair/Calace import) and
    // unlock only inside the tremolo family; leaving it clamps back down.
    if (state.picking.subdivision === 8 && !PICKING_TREMOLO_FAMILY[exercise.id]) {
      state.picking.subdivision = exercise.subdivision || 2;
    }
    state.picking.pathIndex = null;
    state.picking.cleanPasses = 0;
    state.picking.fadePasses = 0;
    state.picking.ladder = null;
    // Ceilings belong to one drill: clear the last drill's, then restore this
    // drill's if it was banked today.
    state.picking.rungHistory = [];
    state.picking.ceilingBpm = null;
    try {
      const banked = JSON.parse(localStorage.getItem("dromos-picking-ceilings") || "{}")[`${exercise.id}:${state.picking.variant}`];
      if (banked && banked.date === todayStamp()) state.picking.ceilingBpm = banked.bpm;
    } catch (error) { /* storage unavailable */ }
    renderPickingLab();
    renderPageGuide();
  }

  function selectPickingMode(modeId) {
    stopPlay();
    state.modeId = M.MODES[modeId] ? modeId : "major";
    state.progId = M.PROGRESSIONS[state.modeId][0].id;
    state.progStep = 0;
    state.picking.cleanPasses = 0;
    persistPreferences();
    renderPickingLab();
    renderPageGuide();
  }

  function pickingPositionWindows() {
    const windows = P.positionsFor(state.tonic, state.modeId,
      { layout: "horizontal", startDegree: 1, startString: state.lab.startString, firstStroke: state.picking.firstStroke },
      state.lab.position).filter((rung) => rung.lowFret <= 12);
    if (!windows.some((rung) => rung.position === state.lab.position)) {
      windows.push({ position: state.lab.position, lowFret: state.lab.position });
      windows.sort((left, right) => left.lowFret - right.lowFret);
    }
    return windows;
  }

  function renderWorkbenchControls() {
    const wb = state.picking.workbench;
    const fill = (id, list, value) => {
      $(id).innerHTML = list.map((item) => `<option value="${item.id}"${item.id === value ? " selected" : ""}>${escapeHtml(item.label)}</option>`).join("");
    };
    fill("wbCell", PK.WORKBENCH.cells, wb.cell);
    fill("wbDirection", PK.WORKBENCH.directions, wb.direction);
    fill("wbRoute", PK.WORKBENCH.routes, wb.route);
    fill("wbPattern", PK.WORKBENCH.patterns, wb.pattern);
    const scale = M.scaleOf(state.tonic, state.modeId);
    if (wb.startDegree >= scale.length) wb.startDegree = 0;
    $("wbStart").innerHTML = scale.map((note, index) =>
      `<option value="${index}"${index === wb.startDegree ? " selected" : ""}>${escapeHtml(String(note.degree || index + 1))} · ${escapeHtml(note.name)}</option>`).join("");
    const stringRoute = wb.route === "top" || wb.route === "middle";
    $("wbPosition").innerHTML = stringRoute
      ? `<option>Whole string, frets 0–15</option>`
      : pickingPositionWindows().map((rung) =>
        `<option value="${rung.position}"${rung.position === state.lab.position ? " selected" : ""}>near fret ${rung.lowFret}</option>`).join("");
    $("wbPosition").disabled = stringRoute;
    const change = (key, cast) => (event) => {
      stopPlay(); wb[key] = cast ? cast(event.target.value) : event.target.value;
      state.picking.cleanPasses = 0; renderPickingLab();
    };
    $("wbCell").onchange = change("cell");
    $("wbDirection").onchange = change("direction");
    $("wbRoute").onchange = change("route");
    $("wbPattern").onchange = change("pattern");
    $("wbStart").onchange = change("startDegree", Number);
    $("wbPosition").onchange = (event) => {
      if (stringRoute) return;
      stopPlay(); state.lab.position = +event.target.value; state.picking.cleanPasses = 0;
      persistPreferences(); renderPickingLab();
    };
    $("workbenchPresets").innerHTML = PK.WORKBENCH.presets.map((preset) => {
      const on = ["cell", "direction", "route", "pattern"].every((key) => preset[key] === wb[key]) &&
        (!preset.rhythm || preset.rhythm === state.groove.styleId);
      return `<button type="button" data-wb-preset="${preset.id}" class="${on ? "active" : ""}" aria-pressed="${on}">${escapeHtml(preset.label)}</button>`;
    }).join("");
    $("workbenchPresets").querySelectorAll("[data-wb-preset]").forEach((button) => button.onclick = () => {
      const preset = PK.WORKBENCH.presets.find((item) => item.id === button.getAttribute("data-wb-preset"));
      if (!preset) return;
      stopPlay();
      ["cell", "direction", "route", "pattern"].forEach((key) => { wb[key] = preset[key]; });
      if (preset.subdivision) { state.picking.subdivision = preset.subdivision; state.picking.userSubdivision = preset.subdivision; }
      state.picking.cleanPasses = 0;
      if (preset.rhythm && preset.rhythm !== state.groove.styleId) selectGrooveStyle(preset.rhythm);
      renderPickingLab();
    });
  }

  function renderCompControls() {
    const comp = state.picking.comp;
    const patterns = PK.compPatternsFor(state.groove.styleId);
    const pattern = PK.compPattern(state.groove.styleId, comp.patternId);
    $("compPattern").innerHTML = patterns.map((item) =>
      `<option value="${item.id}"${item.id === pattern.id ? " selected" : ""}>${escapeHtml(item.name)}${item.style !== "general" ? ` · ${escapeHtml(item.style)}` : ""}</option>`).join("");
    $("compPattern").onchange = (event) => { stopPlay(); comp.patternId = event.target.value; state.picking.cleanPasses = 0; renderPickingLab(); };
    $("compProgression").innerHTML = M.PROGRESSIONS[state.modeId].map((item) =>
      `<option value="${item.id}"${item.id === state.progId ? " selected" : ""}>${escapeHtml(item.label)}</option>`).join("");
    $("compProgression").onchange = (event) => { stopPlay(); state.progId = event.target.value; state.progStep = 0; persistPreferences(); renderPickingLab(); };
    const isGuitar = /^guitar/.test(window.Tuning.currentId());
    $("compVoicing").innerHTML = [
      ["auto", isGuitar ? "Full guitar chord shapes" : "Four-note chord grips"],
      ["triad", "Triads (three notes)"]
    ].concat(isGuitar ? [["top4", "Top four strings, voice-led"], ["mid4", "Middle four strings, voice-led"], ["low4", "Low four strings, voice-led"]] : [])
      .map(([id, label]) => `<option value="${id}"${id === comp.voicing ? " selected" : ""}>${label}</option>`).join("");
    $("compVoicing").onchange = (event) => { stopPlay(); comp.voicing = ["triad"].concat(PICKING_STRING_SETS).includes(event.target.value) ? event.target.value : "auto"; renderPickingLab(); };
    const grid = Array.from(pattern.steps).map((step) => ({ B: "B", b: "b", D: "↓", U: "↑", X: "✕", "-": "·" })[step] || step).join(" ");
    const provenance = pattern.status === "skeleton"
      ? "The Comp page's trainer skeleton for this rhythm - start here, then move to the documented patterns."
      : `${pattern.status === "documented" ? "Documented in" : "Built from a documented principle in"}: ${(pattern.sources || []).map((source) =>
        `<a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">${escapeHtml(source.name)} ↗</a>`).join(" · ")}`;
    $("compCue").innerHTML = `<b class="comp-grid">${escapeHtml(grid)}</b><span>${escapeHtml(pattern.cue)}</span><small>${pattern.status === "skeleton" ? escapeHtml(provenance) : provenance}</small>`;
  }

  function renderPickingSetup() {
    const exercise = pickingExercise();
    const currentPhase = BK.phaseForExercise(exercise.id);
    // One dropdown per decision: exercise (grouped by category), key,
    // scale, pulse. The 30-card rail and category nav collapsed into the
    // exercise select; the stage spine below keeps the plan visible.
    $("pickingExerciseSel").innerHTML = BK.MASTERY_PHASES.map((phase) =>
      `<optgroup label="${phase.step} · ${escapeHtml(phase.label)}">${phase.exerciseIds.map((id) => {
        const item = PK.byId(id);
        return `<option value="${item.id}"${item.id === exercise.id ? " selected" : ""}>${item.order}. ${escapeHtml(item.title)}</option>`;
      }).join("")}</optgroup>`
    ).join("");
    $("pickingExerciseSel").onchange = (event) => selectPickingExercise(event.target.value);
    if ($("pickingSourceLine")) $("pickingSourceLine").textContent = pickingExercise().sourceLabel || "";
    if ($("pickingTitleText")) {
      const chosen = $("pickingExerciseSel").selectedOptions[0];
      $("pickingTitleText").textContent = chosen ? chosen.textContent : pickingExercise().title;
    }
    // Two ways in: follow the guided plan, or build any phrase in the workbench.
    const workbenchMode = exercise.id === "phrase-workbench";
    const compMode = exercise.id === "rhythm-comp";
    const labMode = workbenchMode ? "workbench" : compMode ? "comp" : "plan";
    document.querySelectorAll("[data-lab-mode]").forEach((button) => {
      const target = button.getAttribute("data-lab-mode");
      const on = target === labMode;
      button.classList.toggle("active", on);
      button.setAttribute("aria-pressed", String(on));
      button.onclick = () => {
        if (target === labMode) return;
        if (target === "workbench") selectPickingExercise("phrase-workbench");
        else if (target === "comp") selectPickingExercise("rhythm-comp");
        else selectPickingExercise(state.picking.lastPlanExerciseId || "down-up-clock");
      };
    });
    $("pickingExerciseField").classList.toggle("hidden", labMode !== "plan");
    $("pickingMasterySpine").classList.add("hidden");
    $("pickingWorkbench").classList.toggle("hidden", !workbenchMode);
    $("pickingComp").classList.toggle("hidden", !compMode);
    if (compMode) renderCompControls();
    const chordPickMode = exercise.id === "chord-picking";
    $("pickingChordPick").classList.toggle("hidden", !chordPickMode);
    if (chordPickMode) renderChordPickControls();
    // One visible control per state variable: in the workbench, neck position
    // lives in the workbench row, not in More options.
    if ($("pickingPositionSel")) $("pickingPositionSel").closest("label").classList.toggle("hidden", workbenchMode);
    if (workbenchMode) renderWorkbenchControls();
    $("pickingPulseSel").innerHTML = S.STYLES.map((style) => `<option value="${style.id}"${style.id === state.groove.styleId ? " selected" : ""}>${escapeHtml(style.title)} · ${escapeHtml(style.meter)} · ${escapeHtml(style.pulse)}</option>`).join("");
    $("pickingPulseSel").onchange = (event) => { selectGrooveStyle(event.target.value); renderPickingLab(); renderPageGuide(); };
    // Nine number-dots: the category labels live in the exercise select's
    // optgroups; the spine only shows where you are on the nine-category path.
    $("pickingMasterySpine").innerHTML = BK.MASTERY_PHASES.map((phase) =>
      `<span class="${phase.id === currentPhase.id ? "active" : ""}" title="${phase.step} · ${escapeHtml(phase.label)}"><i>${phase.step}</i><b class="visually-hidden">${escapeHtml(phase.label)}</b></span>`
    ).join("");
  }

  function pickingTechniqueName(mark) {
    return ({ D: "downstroke", U: "upstroke", DG: "downstroke glide", UG: "upstroke glide", H: "hammer-on", P: "pull-off", SL: "slide", X: "muted chop" })[mark] || mark || "hold";
  }

  function pickingTechniqueMeta(mark) {
    return ({
      D: { glyph: "↓", short: "TA · DOWN", label: "Ta · downstroke", cue: "Pick moves toward the floor. Make one compact, clean attack.", direction: "down" },
      U: { glyph: "↑", short: "KA · UP", label: "Ka · upstroke", cue: "Pick returns toward you. Match the timing and volume of the downstroke.", direction: "up" },
      DG: { glyph: "↓↘", short: "GLIDE", label: "Downstroke glide", cue: "Continue the same down motion through the adjacent course; do not reset the hand.", direction: "down-glide" },
      UG: { glyph: "↑↖", short: "GLIDE", label: "Upstroke glide", cue: "Continue the same up motion through the adjacent course; keep it one connected gesture.", direction: "up-glide" },
      H: { glyph: "H", short: "HAMMER", label: "Hammer-on", cue: "Do not pick again. The left hand places the next attack exactly in time.", direction: "legato" },
      P: { glyph: "P", short: "PULL", label: "Pull-off", cue: "Do not pick again. Release sideways enough for the lower note to speak in time.", direction: "legato" },
      SL: { glyph: "SL", short: "SLIDE", label: "Slide", cue: "Keep finger pressure while the hand connects the two frets as one syllable.", direction: "legato" },
      X: { glyph: "✕", short: "CHOP", label: "Muted chop", cue: "Strum with the fretting hand relaxed on the strings so they click instead of ring.", direction: "down" }
    })[mark] || { glyph: "·", short: "HOLD", label: "Hold", cue: "Let the previous note continue.", direction: "hold" };
  }

  function renderPickingRunPlan() {
    const plan = pickingRunPlan();
    document.querySelectorAll("[data-picking-run]").forEach((button) =>
      button.classList.toggle("active", button.getAttribute("data-picking-run") === state.picking.runMode));
    document.querySelectorAll("[data-picking-travel]").forEach((button) =>
      button.classList.toggle("active", (button.getAttribute("data-picking-travel") === "on") === !!state.picking.travel));
    $("pickingRepeatsSel").value = String(state.picking.repeats);
    $("pickingBpm").value = String(state.bpm);
    if ($("pickingBpmNum")) $("pickingBpmNum").value = String(state.bpm);
    $("pickingBpmVal").textContent = `${state.bpm} BPM`;
    $("pickingMoveSel").value = state.picking.movement;
    $("pickingMoveSel").disabled = state.picking.runMode !== "evolve";
    $("pickingRepeatsSel").disabled = state.picking.runMode !== "evolve";
    $("tglPickingMetronome").checked = state.picking.metronome;
    $("tglPickingCountIn").checked = state.picking.countIn;
    $("pickingVoiceSel").value = state.picking.voice;
    const windows = pickingPositionWindows();
    $("pickingPositionSel").innerHTML = windows.map((rung) =>
      `<option value="${rung.position}"${rung.position === state.lab.position ? " selected" : ""}>near fret ${rung.lowFret}</option>`).join("");
    $("pickingPositionSel").onchange = (event) => {
      stopPlay(); state.lab.position = +event.target.value; state.picking.cleanPasses = 0;
      persistPreferences(); renderPickingLab();
    };
    const movementLabel = state.picking.movement === "key" ? "circle-of-fourths keys"
      : state.picking.movement === "band" ? "the band keys G D Dm Am E Em"
      : state.picking.movement === "both" ? "keys and practical positions" : "practical positions";
    $("pickingRunSummary").textContent = state.picking.runMode === "loop"
      ? "Loop forever repeats the drill seamlessly until you press stop. With Travel the neck on, each pass moves to the next hand position, up and back."
      : `${plan.length} stages through ${movementLabel}; each stage starts exactly where the last one ends.`;
    // Loop mode is one stage repeating forever — a single-tile roadmap says
    // nothing, so the map renders only for evolve runs.
    $("pickingRunMap").innerHTML = state.picking.runMode === "loop" ? "" : plan.map((stage, index) => {
      const current = state.picking.playing && index === state.picking.runIndex;
      const complete = state.picking.playing && state.picking.runIndex != null && index < state.picking.runIndex;
      const stageMode = M.MODES[stage.modeId] || M.MODES[state.modeId];
      return `<div class="picking-run-stage${current ? " current" : ""}${complete ? " complete" : ""}"><i>${complete ? "✓" : index + 1}</i><span><b>${escapeHtml(stage.tonic)} ${escapeHtml(stageMode.short || stageMode.name)}</b><small>${stage.lowFret != null ? `shape near fret ${stage.lowFret}` : "same shape, new key"}</small></span></div>`;
    }).join("");
  }

  // What the playing lesson is showing: the per-note update reads this
  // instead of rebuilding the session on every note.
  let pickingView = { session: null, view: null, barIndex: -1, road: null };
  let pickingStepFrame = 0;

  function requestPickingStep() {
    if (pickingStepFrame) return;
    pickingStepFrame = requestAnimationFrame(() => {
      pickingStepFrame = 0;
      updatePickingStep(state.picking.pathIndex);
    });
  }

  const pickingCourseWord = () => (String(window.Tuning.currentId()).indexOf("guitar") === 0 ? "string" : "course");

  // One fingered timeline feeds both pictures (neck and tab strip).
  function pickingScoreView(session) {
    const names = window.Tuning.names();
    // The scale's own colours, the same on every page: lower half blue,
    // upper half green, tonic pearl, a ring on the notes that identify the
    // dromos (its flavour notes, such as the major third).
    const roadMap = M.tetrachordsOf(session.context.tonic, pickingModeId(session.context));
    const lowerPcs = new Set(roadMap.lower.map((note) => note.pc));
    const tonicPc = M.parseName(session.context.tonic).pc;
    const flavour = new Set(M.flavourPcs(session.context.tonic, pickingModeId(session.context)));
    const colour = (tone) => {
      const pc = tone && tone.note && tone.note.pc != null ? tone.note.pc : tone && tone.midi != null ? ((tone.midi % 12) + 12) % 12 : null;
      if (pc == null) return "";
      return (pc === tonicPc ? "tonic" : lowerPcs.has(pc) ? "half-lower" : "half-upper") + (flavour.has(pc) ? " flavour" : "");
    };
    return {
      colour,
      mapLevel: pickingMapLevel() === "eyes" ? "memory" : pickingMapLevel(),
      roadIndex: null,
      nodes: session.nodes,
      fingers: PK.assignFingers(PK.markShapes(session.nodes)),
      time: PK.timeline(session.nodes, state.picking.subdivision, session.pulse.length),
      names, lefty: state.lefty, maxFret: window.Tuning.frets(),
      tonicPc,
      escape: escapeHtml,
      glyph: (node) => pickingTechniqueMeta(node.technique).glyph,
      label: (node, index, slot) => {
        const note = node.note || {};
        const where = node.chord && node.chord.length > 2 ? `strum ${node.chordSymbol || note.name || "chord"}`
          : node.fret === 0 ? `open ${names[node.stringIndex] || ""} ${pickingCourseWord()}`
          : `${names[node.stringIndex] || ""} ${pickingCourseWord()} fret ${node.fret}`;
        return `Note ${index + 1}, ${pickingTechniqueName(node.technique)}, ${where}${slot.finger ? `, finger ${slot.finger}` : ""}${slot.shift ? `, move the hand to fret ${slot.base}` : ""}`;
      }
    };
  }

  // "Now" and "Next" in words: stroke, finger, where, and any hand move.
  function pickingReadoutParts(view, index) {
    const node = view.nodes[index] || {};
    const slot = view.fingers[index] || {};
    const names = view.names;
    const meta = pickingTechniqueMeta(node.technique);
    const rest = node.silent && !node.stroke;
    const title = rest ? "Rest" : node.silent ? `${meta.glyph} Air stroke, no sound` : `${meta.glyph} ${meta.label}`;
    const bits = [];
    if (rest && node.phrase) bits.push(node.phrase);
    if (!rest) {
      if (node.chord && node.chord.length > 2) bits.push(`strum ${node.chordSymbol || (node.note && node.note.name) || "the chord"}`);
      else {
        const place = (tone) => tone.fret === 0 ? `open ${names[tone.stringIndex]} ${pickingCourseWord()}` : `${names[tone.stringIndex]} ${pickingCourseWord()}, fret ${tone.fret}`;
        if (slot.fingers) node.chord.forEach((tone, toneIndex) => bits.push(`finger ${slot.fingers[toneIndex]} on ${place(tone)}`));
        else {
          if (slot.finger > 0) bits.push(`finger ${slot.finger}${slot.stretch ? " (stretch)" : ""}`);
          bits.push(place(node));
        }
        const note = node.note || {};
        if (note.name && note.name !== "·") bits.push(`${note.name}${note.roleLabel && note.roleLabel !== note.name ? ` (${note.roleLabel})` : ""}`);
      }
    }
    if (slot.shift) bits.push(`move the hand to fret ${slot.base}`);
    if (node.cue) bits.push(node.cue);
    return { title, detail: bits.join(" · "), direction: meta.direction, accent: !!node.accent };
  }

  function pickingSetReadout(view, index) {
    const host = document.querySelector("#pickingScore .pnow");
    if (!host || !view.nodes.length) return;
    if (view.mapLevel === "memory" && index != null) {
      const node = view.nodes[index] || {};
      const meta = pickingTechniqueMeta(node.technique);
      const nowCell = host.querySelector(".pnow-cell.now"), nextCell = host.querySelector(".pnow-cell.next");
      nowCell.querySelector("span").textContent = `Now · note ${index + 1} of ${view.nodes.length} · from memory`;
      nowCell.querySelector("b").textContent = `${meta.glyph} ${meta.label}`;
      nowCell.querySelector("em").textContent = "The map is hidden this loop. Keep the box's pulse; the notes come back if you tap Missed.";
      nextCell.querySelector("span").textContent = "Next";
      nextCell.querySelector("b").textContent = "From memory";
      nextCell.querySelector("em").textContent = "Show peeks for two seconds.";
      return;
    }
    const count = view.nodes.length;
    const nowIndex = index == null ? 0 : index;
    const now = pickingReadoutParts(view, nowIndex);
    const next = pickingReadoutParts(view, (nowIndex + 1) % count);
    host.dataset.motion = now.direction;
    const fill = (cell, tag, parts) => {
      if (!cell) return;
      cell.querySelector("span").textContent = tag;
      cell.querySelector("b").textContent = parts.title;
      cell.querySelector("em").textContent = parts.detail;
      cell.classList.toggle("accent", parts.accent);
    };
    const roadOf = (i) => { const node = view.nodes[i] || {}; return node.roadShort ? ` · ${node.roadShort}` : ""; };
    fill(host.querySelector(".pnow-cell.now"), (index == null ? "Start with" : `Now · note ${nowIndex + 1} of ${count}`) + roadOf(nowIndex), now);
    fill(host.querySelector(".pnow-cell.next"), "Next" + roadOf((nowIndex + 1) % count), next);
  }

  function renderPickingScore(session, currentIndex) {
    const host = $("pickingScore");
    if (!host) return;
    const view = pickingView.view;
    const startLabel = state.picking.playing
      ? (state.picking.runMode === "loop" ? `■ Stop · loop ${state.picking.loopCount || 1}${pickingLoopNote()}` : `■ Stop · stage ${state.picking.runIndex + 1}/${state.picking.runLength || state.picking.repeats}`)
      : "▶ Start";
    const comp = session.exercise.sequence === "comp";
    const travel = session.travel && session.travel.on
      ? `<p class="pscore-travel"><b>Travels the neck:</b> hand near fret ${session.travel.stops.join(" → ")}, then around again.</p>` : "";
    const seam = !state.picking.playing && state.picking.markedIndex != null && session.exercise.id !== "seam-loop" && !comp
      ? `<button type="button" class="picking-seam-btn" data-picking-seam="${state.picking.markedIndex}">⟲ Loop this spot · note ${state.picking.markedIndex + 1} to the next group start</button>` : "";
    const roads = pickingRoadList(session);
    const roadStrip = roads.length ? `<ol class="proads" aria-label="Roads in this loop">${roads.map((road, index) =>
      `<li data-road="${index}"><i>${index + 1}</i><b>${escapeHtml(road.short)}</b><small>${escapeHtml(road.count)} notes</small></li>`).join("")}</ol>` : "";
    host.innerHTML = `<div class="pnow">
        <section class="pnow-cell now"><span></span><b></b><em></em></section>
        <section class="pnow-cell next"><span></span><b></b><em></em></section>
        <button id="btnPickingMotionStart" class="deck-start picking-motion-start" type="button">${escapeHtml(startLabel)}</button>
      </div>${roadStrip}${travel}
      <div class="ptab-host"></div>
      <details class="pscore-key-wrap"${state.picking.keyOpen ? " open" : ""}><summary>Key to the neck and tab</summary><p class="pscore-key">${comp ? "The neck shows this bar's chord shape and the next one." : "<b>Neck:</b> the number in each dot is the finger (0 = open). The shaded box is where the hand sits; a dashed box is where it moves next. <b>Filled grey dot</b> = lower half of the scale, <b>hollow dot</b> = upper half, <b>boldest dot</b> = tonic, <b>coloured outer ring</b> = a note that identifies this dromos."} <b>Strip:</b> pick stroke, fret on its ${pickingCourseWord()}, finger, note, count. <b>⇢7</b> = move the hand so finger 1 sits at fret 7. Tap any note to hear it.</p></details>${seam}`;
    const keyWrap = host.querySelector(".pscore-key-wrap");
    if (keyWrap) keyWrap.addEventListener("toggle", () => { state.picking.keyOpen = keyWrap.open; });
    PV.updateTab(host.querySelector(".ptab-host"), view, currentIndex);
    pickingSetReadout(view, currentIndex);
    pickingSetRoad(session, currentIndex);
  }

  // One chip per road index: a drill that alternates two roads (home and
  // tension) shows two chips, not one per chunk.
  function pickingRoadList(session) {
    const roads = [];
    session.nodes.forEach((node) => {
      if (node.roadIndex == null) return;
      if (!roads[node.roadIndex]) roads[node.roadIndex] = { short: node.roadShort || node.roadLabel || `Road ${node.roadIndex + 1}`, count: 0 };
      roads[node.roadIndex].count++;
    });
    return roads.filter(Boolean);
  }

  // Which road the playhead is on: light it in the strip and let the neck
  // show only that road's notes (the ghost map), so five shapes never pile up.
  function pickingSetRoad(session, index) {
    const node = session.nodes[index == null ? 0 : index] || {};
    const road = node.roadIndex == null ? null : node.roadIndex;
    document.querySelectorAll("#pickingScore .proads li").forEach((item) => {
      const at = +item.getAttribute("data-road");
      item.classList.toggle("active", at === road);
      item.classList.toggle("next", road != null && at === (road + 1) % Math.max(1, document.querySelectorAll("#pickingScore .proads li").length));
    });
    if (road !== pickingView.road) {
      pickingView.road = road;
      pickingView.view.roadIndex = road;
      if (session.exercise.sequence !== "comp") renderPickingBoard(session, index);
    }
  }

  // Per-note playhead: the neck's live layer, the strip's current note, and
  // the now/next words. The full renderPickingLab runs only on stage and
  // config changes, so Stop, open details panels, and focus survive playback.
  function updatePickingStep(index) {
    const session = pickingView.session;
    if (!session || !pickingView.view || state.view !== "picking" || index == null) return;
    if (session.exercise.sequence === "comp") {
      const barIndex = (session.nodes[index] || {}).barIndex || 0;
      if (barIndex !== pickingView.barIndex) { pickingView.barIndex = barIndex; renderPickingBoard(session, index); }
    } else {
      PV.setNeckIndex(svg(), index);
    }
    PV.updateTab(document.querySelector("#pickingScore .ptab-host"), pickingView.view, index);
    pickingSetReadout(pickingView.view, index);
    pickingSetRoad(session, index);
  }

  function renderPickingBoard(session, currentIndex) {
    const exercise = session.exercise;
    if (exercise.sequence === "comp") {
      const bars = session.bars || pickingCompBars(session.context);
      const nowBar = (session.nodes[currentIndex == null ? 0 : currentIndex] || {}).barIndex || 0;
      const grip = bars[nowBar], nextGrip = bars[(nowBar + 1) % Math.max(1, bars.length)];
      FB.render(svg(), {
        grip: grip ? { placements: grip.placements } : null,
        nextGrip: nextGrip && nextGrip !== grip ? { placements: nextGrip.placements } : null,
        labelMode: state.labelMode, lefty: state.lefty, largeNeck: true, neckMode: "full",
        flavourPcs: M.flavourPcs(state.tonic, state.modeId)
      });
    } else PV.renderNeck(svg(), Object.assign({}, pickingView.view, { index: currentIndex }));
    svg().setAttribute("aria-label", `${window.Tuning.current().name} ${exercise.title} picking path`);
  }

  function renderPickingLab() {
    // A full render supersedes any pending playhead frame (one can sit
    // unfired while the tab is hidden).
    if (pickingStepFrame) { cancelAnimationFrame(pickingStepFrame); pickingStepFrame = 0; }
    renderPickingSetup();
    renderPickingRunPlan();
    const session = buildPickingSession(state.picking.playing ? state.picking.activeSegment : null);
    const exercise = session.exercise;
    const currentIndex = state.picking.pathIndex;
    // The practice surface: a zoomed neck (hand box, now, next three) and a
    // tab strip (this bar and the next), both drawn from one fingered timeline.
    pickingView = {
      session, view: pickingScoreView(session), road: undefined,
      barIndex: (session.nodes[currentIndex == null ? 0 : currentIndex] || {}).barIndex || 0
    };
    const roadNow = session.nodes[currentIndex == null ? 0 : currentIndex] || {};
    pickingView.road = roadNow.roadIndex == null ? null : roadNow.roadIndex;
    pickingView.view.roadIndex = pickingView.road;
    renderPickingBoard(session, currentIndex);
    renderPickingScore(session, currentIndex);
    $("pickingTravelChoice").classList.toggle("hidden", !(session.travel && session.travel.eligible));

    const category = PK.CATEGORIES.find((item) => item.id === exercise.category);
    const mastery = BK.phaseForExercise(exercise.id);
    const articulation = PK.ARTICULATIONS[exercise.articulation];
    const evidenceSources = exercise.sourceIds.map((id) => BK.sourceById(id)).filter(Boolean);
    // Stroke key: only the glyphs this session actually uses.
    const usedMarks = [];
    session.nodes.forEach((node) => { const key = node.technique || "hold"; if (!usedMarks.includes(key)) usedMarks.push(key); });
    const strokeKeyChips = usedMarks.map((markId) => {
      const meta = pickingTechniqueMeta(markId);
      return `<span><b>${escapeHtml(meta.glyph)}${markId && markId !== "hold" ? ` ${escapeHtml(markId)}` : ""}</b> ${escapeHtml(pickingTechniqueName(markId === "hold" ? null : markId))}</span>`;
    }).join("");
    $("pickingLesson").innerHTML = `<header class="picking-lesson-head"><div><span>${exercise.order} of ${PK.EXERCISES.length} · ${escapeHtml(mastery.label)} (${mastery.step} of ${BK.MASTERY_PHASES.length})</span><p>${escapeHtml(exercise.id === "phrase-workbench" ? PK.workbenchLabel(state.picking.workbench) : exercise.id === "seam-loop" ? pickingSeamLabel() : exercise.short)}</p></div></header>
      <div class="picking-articulation"><span>${escapeHtml(articulation.mnemonic)}</span><b>${escapeHtml(articulation.label)}</b><p>${escapeHtml(articulation.detail)}</p></div>
      <div class="picking-stroke-key">${strokeKeyChips}<span><b>1–4</b> finger · <b>0</b> open</span><em>Every fretted note shows a suggested finger.</em></div>
      <div class="picking-this-pass"><span>This pass</span><ol>${exercise.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol><p><b>Listen for:</b> ${escapeHtml(exercise.listen)}</p><p><b>Pass when:</b> ${escapeHtml(exercise.pass)}</p></div>
      <details class="picking-evidence"><summary>Theory · ${evidenceSources.length} evidence source${evidenceSources.length === 1 ? "" : "s"} + what Dromos generated</summary><div><span>Theory inside the motion</span><p class="picking-evidence-wide"><b>Key ${escapeHtml(session.context.tonic)} · ${escapeHtml(M.MODES[pickingModeId(session.context)].name)}.</b> ${escapeHtml(exercise.theory)} <i>${escapeHtml(session.current && session.next ? `${session.current.degreeLabel} ${session.current.symbol} → ${session.next.degreeLabel} ${session.next.symbol}` : "Say every scale degree before you play it.")}</i></p><span>Fingering &amp; layout</span><p class="picking-evidence-wide">Every fretted note shows a suggested finger: one finger per fret inside the shaded hand box, <b>0</b> for an open course, and <b>⇢</b> where the hand moves. The suggestion comes from one rule in the app (the fewest and shortest hand moves); it is not copied from a method. The traditional bouzouki layout travels along the course with three fingers (Pennanen), so change any finger your hand prefers.</p><span>What the source supports</span><p>${escapeHtml(exercise.evidence)}</p><nav>${evidenceSources.map((source) => `<a href="${escapeHtml(source.href)}" target="_blank" rel="noreferrer"><i>${escapeHtml(source.authority)}</i>${escapeHtml(source.name)} ↗</a>`).join("")}</nav><small><b>Generated exercise:</b> ${escapeHtml(exercise.boundary)}</small></div></details>`;
    const motionStart = $("btnPickingMotionStart");
    if (motionStart) motionStart.onclick = () => {
      if (state.picking.playing) { stopPlay(); renderPickingLab(); return; }
      playPickingExercise();
    };

    // The route seg only shows for drills whose notes actually follow it;
    // layout-locked and fixed-sequence drills would silently ignore it.
    $("pickingRouteChoice").classList.toggle("hidden", !pickingExerciseRoutes(exercise));
    document.querySelectorAll("[data-picking-route]").forEach((button) =>
      button.classList.toggle("active", button.getAttribute("data-picking-route") === state.picking.route));
    document.querySelectorAll("[data-picking-subdivision]").forEach((button) => {
      const value = +button.getAttribute("data-picking-subdivision");
      button.classList.toggle("active", value === state.picking.subdivision);
      if (value === 8) button.classList.toggle("hidden", !PICKING_TREMOLO_FAMILY[exercise.id]);
    });
    // A variant that needs more courses than the tuning has is not offered.
    const variants = (exercise.variants || []).filter((variant) => !variant.minCourses || window.Tuning.count() >= variant.minCourses);
    if (variants.length && !variants.some((variant) => variant.id === state.picking.variant) && (exercise.variants || []).some((variant) => variant.id === state.picking.variant)) state.picking.variant = variants[0].id;
    $("pickingVariantChoice").classList.toggle("hidden", variants.length < (exercise.variants || []).length ? variants.length < 2 : !variants.length);
    $("pickingVariantButtons").innerHTML = variants.map((variant) => `<button data-picking-variant="${escapeHtml(variant.id)}" class="${variant.id === state.picking.variant ? "active" : ""}">${escapeHtml(variant.label)}</button>`).join("");
    $("pickingVariantButtons").querySelectorAll("[data-picking-variant]").forEach((button) => button.onclick = () => {
      stopPlay(); state.picking.variant = button.getAttribute("data-picking-variant"); state.picking.cleanPasses = 0; renderPickingLab();
    });
    $("btnPickingStroke").textContent = `Start · ${state.picking.firstStroke === "down" ? "↓ downstroke" : "↑ upstroke"}`;
    $("btnPickingStroke").parentElement.classList.toggle("hidden", exercise.sequence === "comp");
    const gridSeg = document.querySelector(".picking-transport .transport-sub");
    if (gridSeg) gridSeg.classList.toggle("hidden", exercise.sequence === "comp");
    $("btnPickingPlay").textContent = state.picking.playing
      ? (state.picking.runMode === "loop" ? `■ Stop · loop ${state.picking.loopCount || 1}${pickingLoopNote()}` : `■ Stop · stage ${state.picking.runIndex + 1}/${state.picking.runLength || state.picking.repeats}`)
      : "▶ Start";
    $("btnPickingTempoUp").classList.toggle("hidden", state.picking.cleanPasses < 3 || state.picking.autopilot.tempo);
    renderPickingAutopilot();
    const band = S.byId(state.groove.styleId).tempoBand;
    const bandHtml = band
      ? band.low
        ? `<p class="picking-band"><b class="band-${band.strength}">${band.strength}</b> ${escapeHtml(S.byId(state.groove.styleId).title)} band ${band.low}–${band.high} BPM · <button data-picking-band-set="${band.low}">start at ${band.low}</button><small>${escapeHtml(band.note)}</small></p>`
        : `<p class="picking-band"><b class="band-${band.strength}">${band.strength}</b> ${escapeHtml(band.note)}</p>`
      : "";
    const ceiling = state.picking.ceilingBpm
      ? `<p class="picking-ceiling">Ceiling found today: <b>${state.picking.ceilingBpm} BPM</b>: banked (your own logged judgement); retest tomorrow before pushing higher (motor-consolidation research).</p>`
      : "";
    const tempoFamily = pickingTempoFamily(exercise);
    const levels = PICKING_TEMPO_LEVELS[tempoFamily];
    const levelsHtml = `<div class="picking-levels"><span>Levels · ${tempoFamily === "tremolo" ? "tremolo path" : tempoFamily === "triplet" ? "triplets" : tempoFamily === "sixteenth" ? "16ths" : "technique"}</span><b>${levels.map((bpm, index) => {
      const label = tempoFamily === "tremolo" && index === 4 ? `L5 · 32nds ${bpm}` : `L${index + 1} · ${bpm}`;
      const active = tempoFamily === "tremolo" && index === 4 ? state.picking.subdivision === 8 : state.bpm === bpm && state.picking.subdivision !== 8;
      return `<button data-picking-level="${index}" class="${active ? "active" : ""}">${label}</button>`;
    }).join("")}</b><small>Printed anchors: Trinity 60/72/88 · Manolopoulos 60→80→120→140 · Mair 50–60 · Julin 100–130 (relayed). Triplet values and unmarked steps are app defaults.</small></div>`;
    $("pickingPasses").innerHTML = `${levelsHtml}<div><span>Clean passes at ${state.bpm} BPM</span><b>${[0, 1, 2].map((index) => `<i class="${index < state.picking.cleanPasses ? "done" : ""}">${index < state.picking.cleanPasses ? "✓" : index + 1}</i>`).join("")}</b></div><p>${state.picking.cleanPasses < 3 ? "Log only a pass with even time, relaxed motion, and the stated listening goal." : "Three honest passes: raise 4 BPM, or stay here if the sound is not yet easy."}</p><p class="picking-science">Difficulty just past comfort is the documented learning zone (challenge-point research); the 4 BPM step is app design, not a validated size.</p>${bandHtml}${ceiling}`;
    $("pickingPasses").querySelectorAll("[data-picking-level]").forEach((button) => button.onclick = () => {
      const index = +button.getAttribute("data-picking-level");
      stopPlay();
      if (tempoFamily === "tremolo" && index === 4) { state.picking.subdivision = 8; state.bpm = levels[4]; }
      else { if (state.picking.subdivision === 8) state.picking.subdivision = 4; state.bpm = levels[index]; }
      state.picking.cleanPasses = 0;
      AU.setBpm(state.bpm); persistPreferences(); syncPersistentControls(); renderPickingLab();
    });
    const bandBtn = $("pickingPasses").querySelector("[data-picking-band-set]");
    if (bandBtn) bandBtn.onclick = () => {
      state.bpm = +bandBtn.getAttribute("data-picking-band-set");
      state.picking.cleanPasses = 0;
      AU.setBpm(state.bpm); persistPreferences(); syncPersistentControls(); renderPickingLab();
    };

    const pulse = S.byId(state.groove.styleId);
    const chordContext = session.current && session.next ? `${session.current.degreeLabel} ${session.current.symbol} → ${session.next.degreeLabel} ${session.next.symbol}` : "dromos route";
    $("readout").innerHTML = `<div class="ro-head"><span class="fn-badge fn-deg">${escapeHtml(category ? category.label : exercise.category)}</span><span class="ro-key">${escapeHtml(chordContext)}</span></div><div class="ro-foot"><b>Pulse:</b> ${escapeHtml(pulse.title)} · ${escapeHtml(pulse.meter)} · ${escapeHtml(pulse.pulse)}.<br /><b>Route:</b> ${exercise.compare ? escapeHtml(state.picking.route) : escapeHtml(exercise.layout)}. Audio previews pitch and timing; your pick supplies the attack, tremolo continuity, and ornaments.</div>`;
  }

  function finishPickingRun(token, plan) {
    if (token !== pickingRunToken) return;
    if (state.picking.runMode === "evolve" && state.picking.runHome) {
      state.tonic = state.picking.runHome.tonic;
      state.lab.position = state.picking.runHome.position;
      persistPreferences();
    }
    state.picking.playing = false;
    state.picking.pathIndex = null;
    state.picking.runIndex = null;
    state.picking.activeSegment = null;
    setPlayingUI(false);
    if (state.view === "picking") { renderPickingLab(); renderPageGuide(); }
  }

  function playPickingStage(plan, stageIndex, token, startAt) {
    if (token !== pickingRunToken) return;
    if (stageIndex >= plan.length && plan.length && plan[0].mix) stageIndex = 0;
    if (stageIndex >= plan.length) { finishPickingRun(token, plan); return; }
    const stage = plan[stageIndex];
    state.picking.runIndex = stageIndex;
    state.picking.activeSegment = stage;
    state.picking.pathIndex = null;
    const session = buildPickingSession(stage);
    if (!session.nodes.length) { finishPickingRun(token, plan); return; }
    renderPickingLab();
    const beatSpacing = 60 / state.bpm;
    const noteSpacing = beatSpacing / state.picking.subdivision;
    // Loop mode is an INFINITE, seamless loop: one session, scheduled
    // bar-aligned on the audio clock, until the player presses Stop.
    const looping = state.picking.runMode === "loop" && !stage.mix;
    // Gap-click levels: the click thins to group starts, then to bar one.
    const gapLevel = pickingExercise().id === "gap-click-pulse" ? state.picking.variant : null;
    const clickFilter = gapLevel === "groups" ? (beat, pulseBeat) => !!pulseBeat.first
      : gapLevel === "barone" ? (beat, pulseBeat, pulseLength) => beat % pulseLength === 0
      : gapLevel === "fourbars" ? (beat, pulseBeat, pulseLength) => beat % (4 * pulseLength) === 0
      : null;
    const silentIndices = [];
    session.nodes.forEach((node, index) => { if (node.silent) silentIndices.push(index); });
    const listening = looping && micListening();
    const onSpeakers = listening && micCalibration().speakers;
    if (stageIndex === 0) micExpected.clear();
    // The chords under the line (one drill only): a soft piano strum on each
    // chord's first note, on every loop or every other one.
    const backing = onSpeakers ? null : pickingBackingMode();
    const barSeconds = beatSpacing * session.pulse.length;
    const stageEnd = AU.playPath(session.nodes, noteSpacing, {
      muteNotes: onSpeakers,
      onSchedule: listening || backing ? (index, when, silent, iteration) => {
        if (token !== pickingRunToken) return;
        const node = session.nodes[index];
        if (backing && node && node.backChord && (backing === "with" || (iteration || 0) % 2 === 0)) AU.playChord(node.backChord, "strum", when, "piano", Math.max(0.4, node.backBars * barSeconds * 0.94));
        if (!listening || silent) return;
        if (!micExpected.has(iteration)) micExpected.set(iteration, []);
        micExpected.get(iteration).push(when);
      } : null,
      referenceVoice: pickingReferenceVoice(),
      silentIndices,
      metronome: state.picking.metronome,
      beatSpacing,
      clickFilter: onSpeakers ? () => false : clickFilter,
      loop: looping,
      startAt,
      onDoneLead: 0.35,
      pulse: session.pulse,
      countInBeats: stageIndex === 0 && state.picking.countIn && !state.picking.skipCountIn ? session.pulse.length : 0,
      onStep: (index) => {
        if (token === pickingRunToken && state.view === "picking") {
          state.picking.pathIndex = index;
          const stepNode = (pickingView.session || session).nodes[index];
          if (stepNode && stepNode.rhythmBeat) beatPulse(!!stepNode.rhythmFirst, [$("btnPickingPlay")]);
          requestPickingStep();
        }
      },
      onLoop: (iteration) => {
        if (token !== pickingRunToken) return;
        // The loop that just ended is scored once its last notes have reached the mic.
        if (listening && iteration > 0) setTimeout(() => { if (token === pickingRunToken) scoreMicLoop(iteration - 1, noteSpacing); }, 250);
        state.picking.loopCount = iteration + 1;
        // With the chords on every other loop the button says which loop this is.
        ["btnPickingPlay", "btnPickingMotionStart"].forEach((id) => { if ($(id)) $(id).textContent = `■ Stop · loop ${iteration + 1}${pickingLoopNote()}`; });
      },
      onDone: looping ? null : () => {
        if (token !== pickingRunToken) return;
        state.picking.pathIndex = null;
        // Evolve stages hand off ON the audio clock: the next stage starts
        // exactly where this one ended, no restart gap.
        playPickingStage(plan, stageIndex + 1, token, stageEnd);
      }
    });
  }

  async function playPickingExercise() {
    stopPlay();
    if (!await readyPracticeAudio(pickingReferenceVoice())) return;
    const plan = pickingRunPlan();
    if (!plan.length) return;
    state.picking.runLength = plan.length;
    state.picking.markedIndex = null;
    const token = ++pickingRunToken;
    state.picking.playing = true;
    state.picking.runIndex = 0;
    state.picking.loopCount = 0;
    state.picking.runHome = { tonic: state.tonic, position: state.lab.position };
    setPlayingUI(true, "■ Stop picking");
    startTake();
    playPickingStage(plan, 0, token);
    state.picking.skipCountIn = false;
  }

  function stepPickingExercise(delta) {
    const index = PK.EXERCISES.findIndex((exercise) => exercise.id === state.picking.exerciseId);
    selectPickingExercise(PK.EXERCISES[(index + delta + PK.EXERCISES.length) % PK.EXERCISES.length].id);
  }

  function logPickingPass() { scorePickingLoop(true); }

  // The documented ladder protocol (Rawlinson practice-prescription pattern,
  // shown in-app as "documented teaching practice", never "optimal"): climb
  // +4 BPM after three self-scored clean passes, drop back one rung on a
  // miss, and when the session oscillates across the same adjacent rung pair
  // twice, that boundary IS the day's ceiling — bank it and move on.
  function recordRung(bpm) {
    const history = state.picking.rungHistory;
    history.push(bpm);
    if (history.length > 8) history.shift();
    // a→b→a→b→a on adjacent rungs = oscillation: the ceiling is found.
    if (history.length >= 5) {
      const tail = history.slice(-5);
      const a = tail[0], b = tail[1];
      const adjacent = Math.abs(a - b) === 4;
      const alternates = tail.every((value, index) => value === (index % 2 === 0 ? a : b));
      if (adjacent && alternates) {
        state.picking.ceilingBpm = Math.max(a, b);
        try {
          const store = JSON.parse(localStorage.getItem("dromos-picking-ceilings") || "{}");
          store[`${state.picking.exerciseId}:${state.picking.variant}`] =
            { bpm: state.picking.ceilingBpm, date: todayStamp() };
          localStorage.setItem("dromos-picking-ceilings", JSON.stringify(store));
        } catch { /* private mode */ }
      }
    }
  }

  function raisePickingTempo() {
    if (state.picking.cleanPasses < 3) return;
    // Ladder bounds match the transport slider (30-220).
    state.bpm = Math.min(220, state.bpm + 4);
    state.picking.cleanPasses = 0;
    recordRung(state.bpm);
    AU.setBpm(state.bpm); persistPreferences(); syncPersistentControls(); renderPickingLab(); renderPageGuide();
  }

  function missPickingPass() { scorePickingLoop(false); }

  // ============================= TRIADS ==================================
  const TR = window.Triads;

  function spellPc(pc) {
    const scale = M.scaleOf(state.tonic, state.modeId);
    const hit = scale.find((n) => n.pc === pc);
    return hit ? hit.name : M.simplify(M.nameFor(0, pc));
  }

  // The one status line on Comp. It names the control that actually starts the
  // pulse (the panel Play beside the skeleton) and the drawer group that owns
  // bass/drums - the copy used to point at a hidden transport and at a settings
  // group that had been renamed "Practice ensemble".
  const COMP_IDLE_LINE = "Press ▶ Play under this skeleton to move the pulse through it.";

  function renderCompSkeleton(chord) {
    const root = $("compSkeleton");
    if (!root) return;
    const plan = S.compPlan(state.groove.styleId, state.triads.rhythmLevel);
    const labels = {
      accent: ["accent", "mute or clap"], bass: ["bass", "state the root"], chord: ["chord", chord.symbol],
      walk: ["walk", "one tone toward next root"], keep: ["anchor", "keep this audible"],
      free: ["free", "fill or leave space"], space: ["space", "do not fill"]
    };
    root.innerHTML = `<header><div><b>${escapeHtml(plan.style.pulse)}</b><span>${escapeHtml(plan.style.meter)}</span></div></header>
      <div class="comp-levels" role="group" aria-label="Comping rhythm level">${[1, 2, 3].map((level) =>
        `<button data-comp-level="${level}" aria-pressed="${level === plan.level}" class="${level === plan.level ? "active" : ""}"><b>Level ${level}</b><span>${level === 1 ? "accents" : level === 2 ? "bass + chord" : "free hand"}</span></button>`).join("")}</div>
      <div class="comp-pulse-grid" style="--comp-units:${plan.units};--comp-mobile-units:${Math.min(5, plan.units)}" data-comp-units="${plan.units}" aria-label="${escapeHtml(plan.style.title)} level ${plan.level} pulse">${plan.slots.map((slot) => {
        const label = labels[slot.action] || labels.space;
        return `<span data-comp-unit="${slot.unit}" class="comp-slot ${slot.action}${slot.groupStart ? " group-start" : ""}"><i>${slot.unit}</i><b>${escapeHtml(label[0])}</b><small>${escapeHtml(label[1])}</small></span>`;
      }).join("")}</div>
      <p class="comp-level-note">${escapeHtml(plan.note)}</p>
      <p class="comp-pulse-now" data-comp-now aria-live="polite">${COMP_IDLE_LINE}</p>`;
    root.querySelectorAll("[data-comp-level]").forEach((button) => button.onclick = () => {
      stopPlay();
      state.triads.rhythmLevel = +button.getAttribute("data-comp-level");
      renderTriads();
    });
  }

  function updateCompPulse(beatInBar) {
    const root = $("compSkeleton");
    if (!root || state.view !== "triads") return;
    const units = +root.querySelector("[data-comp-units]")?.getAttribute("data-comp-units") || 0;
    const beatCount = currentPulse().beats.length;
    root.querySelectorAll("[data-comp-unit]").forEach((slot) => {
      const unit = +slot.getAttribute("data-comp-unit");
      const slotBeat = Math.floor(((unit - 1) * beatCount) / Math.max(1, units));
      const current = beatInBar >= 0 && slotBeat === beatInBar;
      slot.classList.toggle("current", current);
      if (current) slot.setAttribute("aria-current", "true");
      else slot.removeAttribute("aria-current");
    });
    const now = root.querySelector("[data-comp-now]");
    if (now && beatInBar >= 0) now.textContent = `Beat ${beatInBar + 1} of ${beatCount} · keep the marked job clear.`;
  }

  // When playback stops the skeleton must stop claiming a beat is sounding.
  function resetCompPulse() {
    const root = $("compSkeleton");
    if (!root) return;
    root.querySelectorAll("[data-comp-unit]").forEach((slot) => {
      slot.classList.remove("current");
      slot.removeAttribute("aria-current");
    });
    const now = root.querySelector("[data-comp-now]");
    if (now) now.textContent = COMP_IDLE_LINE;
  }

  function renderTriads() {
    const { chords } = currentProgression();
    const t = state.triads;
    t.step = Math.min(t.step, chords.length - 1);
    const path = TR.pathThrough(chords, {
      stringSet: t.stringSet, zone: t.zone, closeLoop: state.loop, nameFor: spellPc
    });
    const cur = path[t.step];
    if (!cur) return;

    let others = TR.allShapes(chords[t.step].rootPc, cur.triadId, spellPc);
    others = others.filter((shape) => shape.stringSet[0] === cur.stringSet[0]);
    const zone = TR.POSITION_ZONES[t.zone] || TR.POSITION_ZONES.mid;
    const zoned = others.filter((shape) => shape.lowFret >= zone.min &&
      Math.max(...shape.placements.map((placement) => placement.fret)) <= zone.max);
    if (zoned.length) others = zoned;

    FB.render(svg(), {
      grip: { placements: cur.placements },
      otherShapes: t.showAll ? others : [],
      labelMode: state.labelMode, lefty: state.lefty,
      flavourPcs: M.flavourPcs(state.tonic, state.modeId)
    });
    svg().setAttribute("aria-label", window.Tuning.current().name + " triad map");
    cropEmptyUpperRow();

    // movement from the previous shape
    let move = "";
    if (t.step > 0 && path[t.step - 1]) {
      const prev = path[t.step - 1];
      const moved = cur.placements.filter((p, i) => p.fret !== prev.placements[i].fret).length;
      const travel = cur.placements.reduce((a, p, i) => a + Math.abs(p.fret - prev.placements[i].fret), 0);
      move = `<div class="tri-move"><b>${moved}</b> of 3 fingers move · <b>${travel}</b> fret${travel === 1 ? "" : "s"} of travel from ${prev.chord.symbol}</div>`;
    }

    $("readout").innerHTML = `
      <div class="ro-head">
        <span class="fn-badge fn-deg">${cur.chord.degreeLabel}</span>
        <span class="ro-symbol">${cur.chord.symbol}</span>
        <span class="ro-key">${cur.triadName} triad</span>
      </div>
      <div class="tri-tags">
        <span class="tri-inv i-${cur.inversion}">${cur.inversionName}</span>
        <span class="tri-set">${cur.setLabel} strings</span>
        <span class="tri-fret">fret ${cur.lowFret}</span>
      </div>
      ${move}
      <div class="ro-notes">
        ${cur.placements.slice().reverse().map((p) => `
          <div class="note-chip held" data-group="${p.note.colorGroup}">
            <span class="chip-role">${p.note.roleLabel}</span>
            <span class="chip-name">${p.note.name}</span>
            <span class="chip-tag">fret ${p.fret}</span>
          </div>`).join("")}
      </div>
      <details class="page-more"><summary>About this route</summary><p>This is a route, not a chord dictionary. ${others.length} inversions fit the selected string set and neck area; the highlighted one keeps the complete progression compact. Sevenths are colour on top of the triad; over ${cur.chord.symbol} these three notes are the skeleton.</p></details>`;

    $("triadStrip").innerHTML = path.map((p, i) => p ? `
      <button class="pchip${i === t.step ? " active" : ""}" data-tstep="${i}">
        <span class="pchip-deg">${p.inversionShort} · f${p.lowFret}</span>
        <span class="pchip-sym">${p.chord.symbol}</span></button>` : "").join('<span class="pchip-arrow">→</span>');
    $("triadStrip").querySelectorAll("[data-tstep]").forEach((b) => {
      b.onclick = () => { t.step = +b.getAttribute("data-tstep"); renderTriads(); auditionTriad(); };
    });
    renderCompSkeleton(cur.chord);
  }

  function auditionTriad() {
    const { chords } = currentProgression();
    const path = TR.pathThrough(chords, { stringSet: state.triads.stringSet, zone: state.triads.zone, closeLoop: state.loop, nameFor: spellPc });
    const cur = path[Math.min(state.triads.step, path.length - 1)];
    if (!cur) return;
    AU.ensure();
    AU.playChord(cur.placements.map((p) => ({ stringIndex: p.stringIndex, freq: 440 * Math.pow(2, (p.midi - 69) / 12) })), "strum", undefined, chordReferenceVoice());
  }

  function stepTriad(d) {
    const { chords } = currentProgression();
    state.triads.step = (state.triads.step + d + chords.length) % chords.length;
    renderTriads(); auditionTriad();
  }

  function syncTriadControls() {
    const sets = TR.stringSets3();
    const names = window.Tuning.names();
    const automatic = TR.defaultStringSet ? TR.defaultStringSet() : Math.max(0, window.Tuning.count() - 3);
    $("setSel").innerHTML = `<option value="">Auto · ${names.slice(automatic, automatic + 3).join("–")}</option>` +
      sets.map((s) => `<option value="${s[0]}"${state.triads.stringSet === s[0] ? " selected" : ""}>${
        names.slice(s[0], s[0] + 3).join("-")} strings</option>`).join("");
    if (state.triads.stringSet != null && !sets.some((s) => s[0] === state.triads.stringSet)) {
      state.triads.stringSet = null;   // tuning changed under us
    }
    $("triadZoneSel").innerHTML = Object.values(TR.POSITION_ZONES).map((zone) =>
      `<option value="${zone.id}"${state.triads.zone === zone.id ? " selected" : ""}>${zone.label}</option>`).join("");
  }

  // ============================= SOLO LAB ================================
  // Solo's folds re-render on every state change (each bar during playback),
  // so their open/closed state lives outside the markup.
  let soloSetupOpen = false;
  let soloEvidenceOpen = false;
  let soloHtpOpen = false;

  function renderSoloMapControls() {
    const root = $("soloMapControls");
    if (!root) return;
    const mode = M.MODES[state.modeId];
    const progressions = M.PROGRESSIONS[state.modeId];
    const progression = progressions.find((p) => p.id === state.progId);
    root.innerHTML = `
      <div class="solo-map-head music-context"><div><b>${mode.name} on ${state.tonic}</b><span>Key ${state.tonic} · ${mode.greek} · ${window.Tuning.current().name}${progression ? ` · ${progression.label}` : ""}</span></div></div>
      <details class="deck-advanced solo-fold solo-setup" id="soloSetup"${soloSetupOpen ? " open" : ""}>
        <summary>Setup: home · dromos · progression</summary>
        <label class="solo-setup-home">Home <select id="soloTonic">${M.TONICS.map((tonic) =>
          `<option value="${tonic}"${tonic === state.tonic ? " selected" : ""}>${tonic}</option>`).join("")}</select></label>
        <div class="solo-mode-grid">${M.MODE_ORDER.map((modeId) => {
          const item = M.MODES[modeId];
          return `<button data-solo-mode="${modeId}" class="${modeId === state.modeId ? "active" : ""}"><b>${item.name}</b><span>${item.greek}</span></button>`;
        }).join("")}</div>
        <div class="solo-progression-list">${progressions.map((prog) =>
          `<button data-solo-prog="${prog.id}" class="${prog.id === state.progId ? "active" : ""}"><b>${prog.label}</b><span>${prog.tag}</span></button>`
        ).join("")}</div>
      </details>`;

    const setup = $("soloSetup");
    if (setup) setup.ontoggle = () => { soloSetupOpen = setup.open; };
    $("soloTonic").onchange = (event) => {
      stopPlay();
      state.tonic = event.target.value;
      renderSoloMapControls(); renderSoloSection();
    };
    root.querySelectorAll("[data-solo-mode]").forEach((button) => {
      button.onclick = () => {
        stopPlay();
        state.modeId = button.getAttribute("data-solo-mode");
        state.progId = M.PROGRESSIONS[state.modeId][0].id;
        state.progStep = 0;
        syncProgControls(); renderSoloMapControls(); renderSoloSection();
      };
    });
    root.querySelectorAll("[data-solo-prog]").forEach((button) => {
      button.onclick = () => {
        stopPlay();
        state.progId = button.getAttribute("data-solo-prog"); state.progStep = 0;
        renderSoloMapControls(); renderSoloSection(); auditionProg();
      };
    });
  }

  function noteMatrix(notes, lane) {
    return notes.map((note) => `<span class="matrix-note ${lane}${note.isTonic ? " tonic" : ""}${note.isFlavour ? " flavour" : ""}">
      <b>${note.name}</b><i>${note.degree}</i></span>`).join("");
  }

  function renderSoloRoad() {
    const road = M.tetrachordsOf(state.tonic, state.modeId);
    const movement = M.movementPolicy(state.modeId);
    const { chords } = currentProgression();
    const current = chords[Math.min(state.progStep, chords.length - 1)];
    const lower = road.lower;
    const upper = road.upper;
    const lens = state.solo.lens;
    // Mobile ascending tones render as hollow road dots (Ousak's sharpened
    // 2nd/6th); the 2nd lives in the lower cell, the 6th in the upper.
    const mobile = M.mobileTonesOf(state.tonic, state.modeId)
      .map((note) => Object.assign({}, note, { road: note.off < 6 ? "lower" : "upper" }))
      .filter((note) => lens === "full" || (lens === "lower" ? note.road === "lower" : note.road === "upper"));
    const roadNotes = (lens === "lower" ? lower : lens === "upper" ? upper : lower.concat(upper.slice(0, -1))).concat(mobile);
    const focusTargets = soloTargets(current, state.solo.focus);

    FB.render(svg(), {
      roadNotes,
      roadString: state.solo.oneCourse ? "top" : null,
      targetPcs: focusTargets.map((note) => note.pc),
      flavourPcs: M.flavourPcs(state.tonic, state.modeId),
      labelMode: state.labelMode, lefty: state.lefty,
      overlayRange: { from: 0, to: FB.N_FRETS }
    });
    svg().setAttribute("aria-label", window.Tuning.current().name + " full-neck Solo Road");

    $("soloRoad").innerHTML = `
      <div class="road-kicker"><b>Full-neck road</b><span>Each colour is a movable melodic neighbourhood, not a rule that replaces your ear.</span></div>
      <div class="road-lenses" aria-label="Solo road lens">
        <button data-road-lens="full" class="${lens === "full" ? "active" : ""}"><b>Whole road</b><span>1 → 8</span></button>
        <button data-road-lens="lower" class="${lens === "lower" ? "active" : ""}"><b>Lower cell</b><span>1 → 4</span></button>
        <button data-road-lens="upper" class="${lens === "upper" ? "active" : ""}"><b>Upper cell</b><span>5 → 8</span></button>
        <button data-road-one-course class="${state.solo.oneCourse ? "active" : ""}" aria-pressed="${state.solo.oneCourse}"><b>One course</b><span>a single string</span></button>
      </div>
      ${state.modeId === "ousak" ? '<p class="road-mobile-hint">Hollow dots are the two verified ascending alternatives.</p>' : ""}
      <p class="road-direction-boundary ${movement.status}"><b>${escapeHtml(movement.label)}:</b> ${escapeHtml(movement.detail)}</p>
      <div class="tetra-matrix">
        <section class="tetra-card lower"><div><b>First part</b><span>lower tetrachord · 1–4</span></div><div>${noteMatrix(lower, "lower")}</div></section>
        <section class="tetra-card upper"><div><b>Second part</b><span>upper tetrachord · 5–8</span></div><div>${noteMatrix(upper, "upper")}</div></section>
      </div>
      <div class="road-practice"><b>One musical cycle</b><ol><li>Sing 1–2–3–4, then 5–6–7–8.</li><li>Choose one position and find the same two colour lanes.</li><li>Use a four-note number pattern, then finish on a target in <strong>${current.symbol}</strong>.</li></ol></div>`;
    $("soloRoad").querySelectorAll("[data-road-lens]").forEach((button) => {
      button.onclick = () => { state.solo.lens = button.getAttribute("data-road-lens"); renderSoloRoad(); };
    });
    const oneCourse = $("soloRoad").querySelector("[data-road-one-course]");
    if (oneCourse) oneCourse.onclick = () => { state.solo.oneCourse = !state.solo.oneCourse; renderSoloRoad(); };

    $("readout").innerHTML = `<div class="ro-head"><span class="fn-badge fn-deg">${current.degreeLabel}</span>
      <span class="ro-symbol ro-symbol-sm">${current.symbol}</span><span class="ro-key">current box · ${M.MODES[state.modeId].name} on ${state.tonic}</span></div>
      <div class="road-readout"><span class="road-dot lower"></span><b>First part</b> ${lower.map((note) => note.name).join(" · ")}<br />
      <span class="road-dot upper"></span><b>Second part</b> ${upper.map((note) => note.name).join(" · ")}</div>
      <div class="ro-foot">Start with the road in one position. Only then connect it across the neck, so your eye sees intervals and destinations–not unrelated dots.</div>`;
  }

  function chordTone(chord, role) {
    return chord.notes.find((note) => note.role === role) || null;
  }

  // The Solo map's scale background: the full dromos as tetrachord-tagged
  // road notes (lower = blue, upper = violet), including Ousak's mobile
  // ascending tones as hollow dots. Rendered quiet — it is the floor, not
  // the message.
  function soloBackgroundRoad() {
    const road = M.tetrachordsOf(state.tonic, state.modeId);
    const mobile = M.mobileTonesOf(state.tonic, state.modeId)
      .map((note) => Object.assign({}, note, { road: note.off < 6 ? "lower" : "upper" }));
    return road.lower.concat(road.upper.slice(0, -1)).concat(mobile);
  }

  function soloTargets(chord, focus) {
    const third = chordTone(chord, "3") || chordTone(chord, "b3");
    if (focus === "root") {
      // The most final landing there is. Useful precisely because it is
      // blunt: it ends a phrase rather than colouring one.
      const root = chordTone(chord, "R");
      return root ? [root] : chord.notes.slice(0, 1);
    }
    if (focus === "seam") {
      // The dromos's own gravity rather than the chord's: the tones joining
      // the two tetrachords (degrees 4 and 5) are where a modal line rests
      // before it decides to go home. This is the app's tetrachord road
      // used as a landing target, not a claim about any particular song.
      const road = M.tetrachordsOf(state.tonic, state.modeId);
      const seam = [road.lower[road.lower.length - 1], road.upper[0]]
        .filter(Boolean)
        .map((note) => ({ pc: note.pc, name: note.name, role: note.degree, roleLabel: note.degree, degree: note.degree }));
      return seam.length ? seam : chord.notes.slice(0, 1);
    }
    if (focus === "enclose") {
      // Surround the target from a step above and a step below inside the
      // dromos, then land on it. A borrowed device (bebop enclosure), so the
      // UI labels it an import; the neighbours are taken from the dromos so
      // the approach never leaves the collection.
      if (!third) return chord.notes.slice(0, 1);
      const scale = M.scaleOf(state.tonic, state.modeId);
      const idx = scale.findIndex((note) => note.pc === third.pc);
      const out = [third];
      if (idx >= 0) {
        const above = scale[(idx + 1) % scale.length];
        const below = scale[(idx - 1 + scale.length) % scale.length];
        // Label approach notes by DIRECTION, not by scale degree: inside a
        // chord readout "F♯ (3)" reads as that chord's 3rd, which it is not.
        [[below, "↓"], [above, "↑"]].forEach(([note, arrow]) => {
          if (note && note.pc !== third.pc) {
            out.push({ pc: note.pc, name: note.name, role: "approach", roleLabel: arrow, degree: note.degree });
          }
        });
      }
      return out;
    }
    if (focus === "sweet") {
      // The practical Greek "sweet" move: the scale's 2nd (or ♭2 in Ousak and
      // Hijaz) leaning into the chord's 3rd exactly when the change arrives.
      const scale = M.scaleOf(state.tonic, state.modeId);
      const lean = scale[1];
      const sweet = [];
      if (lean) sweet.push({ pc: lean.pc, name: lean.name, role: "2", roleLabel: lean.degree, degree: lean.degree });
      if (third) sweet.push(third);
      return sweet.length ? sweet : chord.notes.slice(0, 1);
    }
    if (focus === "pedal") {
      const tone = commonTone();
      return tone ? [tone] : chord.notes.slice(0, 1);
    }
    if (focus === "triad") {
      return chord.notes.filter((note) => ["R", "3", "b3", "5", "b5", "#5"].includes(note.role));
    }
    if (focus === "guide") {
      const seventh = chordTone(chord, "7") || chordTone(chord, "b7");
      // Many Greek progression-bank chords are intentionally triads. A 7th is
      // the classic jazz guide tone, but inventing one would teach the wrong
      // harmony; on a triad, pair its colour-defining 3rd with the root anchor.
      return [third, seventh || chordTone(chord, "R")].filter(Boolean);
    }
    return third ? [third] : chord.notes.slice(0, 1);
  }

  function preferredSoloTarget(notes) {
    return notes.find((note) => ["3", "b3", "7", "b7"].includes(note.role)) || notes[0];
  }

  // The nearest melodic thread between this chord's landing tones and the next
  // chord's: the smallest real move (a step or a small leap, up to a minor
  // 3rd) that a hand can make without shifting. Returns null when the closest
  // available move is a genuine leap — the app should not draw a line that
  // implies a connection the player cannot hear.
  function soloLandingThread(curTargets, nextTargets) {
    let best = null;
    (curTargets || []).forEach((from) => {
      (nextTargets || []).forEach((to) => {
        const raw = (((to.pc - from.pc) % 12) + 12) % 12;
        const signed = raw > 6 ? raw - 12 : raw;
        const distance = Math.abs(signed);
        if (!distance || distance > 3) return;
        if (!best || distance < best.distance) best = { from, to, distance, direction: signed };
      });
    });
    return best;
  }

  // ---- "Hear the lean" — the audible half of the landing-lens drill ------
  // One bar of the current chord with the lean sung above it, then the next
  // chord arrives and the melody resolves exactly on the downbeat. Hearing
  // the resolution before playing it is the entire point of the lens.
  function melodyMidiAbove(pc, chord) {
    const top = chord.notes[chord.notes.length - 1].midi;
    let midi = top + (((pc - top) % 12) + 12) % 12;
    if (midi <= top) midi += 12;
    return midi;
  }

  function playLeanDemo(cur, next, curTargets, nextTargets) {
    AU.ensure();
    stopPlay();
    AU.stopAll();
    const spb = 60 / state.bpm;
    const t0 = AU.now() + 0.12;
    const voice = chordReferenceVoice();
    const lean = state.solo.focus === "sweet" ? curTargets[0] : preferredSoloTarget(curTargets);
    const landing = preferredSoloTarget(nextTargets);
    const leanMidi = melodyMidiAbove(lean.pc, cur);
    // resolve by the nearest step so a 2 falls/rises into the 3rd instead of
    // leaping registers; the one-note lens collapses to the same pitch.
    let landMidi = leanMidi + (((landing.pc - leanMidi) % 12) + 12) % 12;
    if (landMidi - leanMidi > 6) landMidi -= 12;
    // bar 1 — state the chord, sit on the lean (beat 2, again on the and-of-3)
    AU.playChord(cur.notes, "strum", t0, voice, 4 * spb);
    AU.playSequence([{ freq: T.midiToFreq(leanMidi) }], 0, t0 + spb);
    AU.playSequence([{ freq: T.midiToFreq(leanMidi) }], 0, t0 + 2.5 * spb);
    // bar 2 — the change arrives and the lean resolves on the downbeat
    const t1 = t0 + 4 * spb;
    AU.playChord(next.notes, "strum", t1, voice, 4 * spb);
    AU.playSequence([{ freq: T.midiToFreq(landMidi) }], 0, t1);
    return (t1 - t0) + 2.4 * spb; // seconds until the demo has rung out
  }

  function leanDemoLabel(focus) {
    return focus === "sweet" ? "♪ Hear the lean (2 → 3)"
      : focus === "pedal" ? "♪ Hear the one note re-named"
        : "♪ Hear the landing";
  }

  // This is a timing / target map, not a generated solo. It makes the job of
  // each pulse visible so the player can hear a destination, choose a small
  // connector, and leave enough space for the chord change to register.
  function buildSoloTimingPlan(cur, next, curTargets, nextTargets) {
    const pulse = currentPulse();
    const route = P.melodicRoute(state.solo.routeId);
    const frame = M.pentatonicOf(state.tonic, state.modeId);
    const currentTarget = preferredSoloTarget(curTargets);
    const nextTarget = preferredSoloTarget(nextTargets);
    const connectorNotes = frame.filter((note) => ![currentTarget.pc, nextTarget.pc].includes(note.pc));
    const connectors = connectorNotes.length ? connectorNotes : frame;
    const approachPc = (nextTarget.pc + 11) % 12;
    const approachName = M.simplify(M.nameFor(0, approachPc));

    return pulse.beats.map((beat, index) => {
      const last = index === pulse.beats.length - 1;
      if (index === 0) return { beat, role: "anchor", note: currentTarget, label: "Anchor", why: `State ${cur.symbol}` };
      if (last) return { beat, role: "arrival", note: nextTarget, label: "Arrive", why: `Make ${next.symbol} audible` };
      if (route.id === "triad-first") {
        const note = curTargets[(index - 1) % curTargets.length];
        return { beat, role: "triad", note, label: "Triad", why: `${note.roleLabel} of ${cur.symbol}` };
      }
      if (route.id === "nearest-link") {
        const note = index % 2 ? currentTarget : nextTarget;
        return { beat, role: "link", note, label: "Link", why: "Keep the move small" };
      }
      if (route.id === "sweet-lean") {
        const scale = M.scaleOf(state.tonic, state.modeId);
        const lean = scale[1] || frame[0];
        const note = index % 2 ? { pc: lean.pc, name: lean.name, roleLabel: lean.degree } : currentTarget;
        return { beat, role: index % 2 ? "approach" : "link", note,
          label: index % 2 ? "Lean" : "Sweet",
          why: index % 2 ? `${lean.name} leans toward the 3rd` : `the sweet colour of ${cur.symbol}` };
      }
      if (route.id === "approach-resolve" && index === pulse.beats.length - 2) {
        return {
          beat, role: "approach", note: { pc: approachPc, name: approachName, roleLabel: "±1" },
          label: "Approach", why: `weak pulse → ${nextTarget.name}`
        };
      }
      const note = connectors[(index - 1) % connectors.length];
      return { beat, role: route.id === "motif-space" && index % 2 === 0 ? "space" : "connector", note,
        label: route.id === "motif-space" && index % 2 === 0 ? "Space" : "Connect",
        why: route.id === "motif-space" && index % 2 === 0 ? "Let the phrase breathe" : "Inside the selected frame" };
    });
  }

  function updateSoloMatrixJourney(beatIndex) {
    const plan = state.solo.matrixPlan || [];
    if (!plan.length) return;
    const index = Math.max(0, Math.min(plan.length - 1, +beatIndex || 0));
    state.solo.matrixBeat = index;
    const step = plan[index];
    const root = $("soloTimingMatrix");
    if (root) {
      root.querySelectorAll("[data-matrix-beat]").forEach((button) => {
        const position = +button.getAttribute("data-matrix-beat");
        button.classList.toggle("active", position === index);
        button.classList.toggle("passed", position < index);
      });
    }
    const now = $("soloMatrixNow");
    if (now) now.innerHTML = `<b>${step.label}</b> · ${step.note.name} (${step.note.roleLabel || step.note.degree || "frame"}): ${step.why}`;
    svg().querySelectorAll(".fb-dot.journey-active").forEach((dot) => dot.classList.remove("journey-active"));
    svg().querySelectorAll(`.fb-dot[data-pc="${step.note.pc}"]`).forEach((dot) => dot.classList.add("journey-active"));
    // Choreograph the change: on the lean/approach pulse the NEXT chord's
    // rings glow as a preview; on the arrival they ignite while the old
    // target collapses back to ghost. Pure CSS phases — nothing jumps.
    const lastStep = index === plan.length - 1;
    const leanStep = !lastStep && (step.role === "approach" || index >= plan.length - 2);
    svg().classList.toggle("lean-phase", leanStep);
    svg().classList.toggle("arrive-phase", lastStep);
    const strip = document.querySelector(".solo-progression-roadmap");
    if (strip) {
      strip.classList.toggle("lean-phase", leanStep);
      strip.classList.toggle("arrive-phase", lastStep);
    }
  }

  function renderSoloTimingMatrix(cur, next, curTargets, nextTargets) {
    const root = $("soloTimingMatrix");
    if (!root) return;
    // groupGrid lives on the matrix (where the beats are), not on the neck —
    // a doorway is a rhythmic fact. Applied here because the matrix rebuilds
    // its own markup after applyMapChoreo runs.
    const gTool = activeTool();
    root.classList.toggle("show-onsets", !!(gTool && gTool.choreo && gTool.choreo.groupGrid));
    const pulse = currentPulse();
    const route = P.melodicRoute(state.solo.routeId);
    const plan = buildSoloTimingPlan(cur, next, curTargets, nextTargets);
    state.solo.matrixPlan = plan;
    state.solo.matrixBeat = Math.max(0, Math.min(plan.length - 1, state.solo.matrixBeat));
    root.innerHTML = `
      <header><div><span>Timing matrix · ${pulse.style.title}</span><b>${pulse.style.meter} · ${pulse.style.pulse}</b></div><i>${route.label} · one job per pulse</i></header>
      <details class="matrix-htp"${soloHtpOpen ? " open" : ""} id="soloMatrixHtp">
        <summary>Hear · think · play</summary>
        <ol>
          <li><b>Hear:</b> sing ${soloTargetLabel(nextTargets)} before the chord moves. If you cannot sing it, stay on the current triad.</li>
          <li><b>Think:</b> ${route.path}</li>
          <li><b>Play:</b> ${route.budget}. ${route.think}</li>
        </ol>
      </details>
      <div class="solo-journey" aria-label="${pulse.style.title} melodic timing journey">${plan.map((step, index) =>
        `<button data-matrix-beat="${index}" class="journey-step ${step.role}${step.beat.first ? " group-start" : ""}">
          <i>${step.beat.beat}</i><span>${step.label}</span><b>${step.note.name}</b><em>${step.note.roleLabel || step.note.degree || "frame"}</em></button>`
      ).join("")}</div>
      <p id="soloMatrixNow" class="solo-matrix-now"></p>
      <p class="solo-matrix-note">The cursor follows the selected pulse while transport plays. This is a route map–not a mandatory lick: keep the rhythmic group, change the connector notes, and make the arrival clear.</p>`;
    const htp = $("soloMatrixHtp");
    if (htp) htp.ontoggle = () => { soloHtpOpen = htp.open; };
    root.querySelectorAll("[data-matrix-beat]").forEach((button) => {
      button.onclick = () => updateSoloMatrixJourney(+button.getAttribute("data-matrix-beat"));
    });
    updateSoloMatrixJourney(state.solo.matrixBeat);
  }

  // ===================== Soloist Toolkit (FR-58) ========================
  // Three pillars answering three questions. Choosing a tool re-choreographs
  // the map: it sets the landing lens, may show a phrase-arc meter, and may
  // open a side rail with the material that tool needs in the CURRENT key and
  // dromos — so every tool works in any key without a second diagram.
  function activeTool() {
    if (!TK) return null;
    // toolId === null means the player set the landing lens by hand and no
    // tool drives the map. A pure read: rendering must never mutate state,
    // so an unavailable selection RESOLVES to a fallback without saving it.
    if (state.solo.toolkit.toolId == null) return null;
    const tool = TK.byId(state.solo.toolkit.toolId);
    if (tool && (!tool.modeGate || tool.modeGate.includes(state.modeId))) return tool;
    // The selected tool is not offered in this dromos: fall back to the first
    // available tool of the same pillar rather than showing a dead selection.
    return TK.availableTools(state.solo.toolkit.pillar, state.modeId)[0]
      || TK.availableTools("land", state.modeId)[0] || null;
  }

  function toolPhases(tool) {
    return (tool && tool.choreo && tool.choreo.phases) || null;
  }

  // ---- side rails: the tool's material, computed in the current key -----
  // These dromoi almost always close on the tonic, so listing final chords
  // just repeats it. The information a soloist needs is the APPROACH: which
  // chord hands you home, deduped, in the current key.
  function exitRailHtml() {
    const bank = M.PROGRESSIONS[state.modeId] || [];
    const seen = new Set();
    const exits = [];
    bank.forEach((p) => {
      const chords = M.buildProgression(state.tonic, state.modeId, p.id).chords;
      if (chords.length < 2) return;
      const last = chords[chords.length - 1];
      const approach = chords[chords.length - 2];
      const key = `${approach.symbol}>${last.symbol}`;
      if (seen.has(key)) return;
      seen.add(key);
      exits.push({ approach, last, label: p.label });
    });
    return `<div class="tool-rail"><span>Ways home · ${escapeHtml(M.MODES[state.modeId].name)} on ${escapeHtml(state.tonic)}</span>
      ${exits.map((e) => `<b>${escapeHtml(e.approach.symbol)} → ${escapeHtml(e.last.symbol)}<i>${escapeHtml(e.label)}</i></b>`).join("")}
      <em>Close a section by arriving on a tone of the destination chord. Mid-phrase, land wherever it sounds good.</em></div>`;
  }

  function thirdPairsRailHtml() {
    const scale = M.scaleOf(state.tonic, state.modeId);
    const pairs = scale.map((note, i) => ({ from: note, to: scale[(i + 2) % scale.length] }));
    return `<div class="tool-rail"><span>Parallel 3rds inside ${escapeHtml(M.MODES[state.modeId].name)}</span>
      ${pairs.map((p) => `<b>${escapeHtml(p.from.name)}<i>+ ${escapeHtml(p.to.name)}</i></b>`).join("")}
      <em>Play the phrase alone, then double it with the paired tone. Both voices stay in the dromos.</em></div>`;
  }

  function chromaticRailHtml() {
    const scale = M.scaleOf(state.tonic, state.modeId);
    const gaps = [];
    scale.forEach((note, i) => {
      const next = scale[(i + 1) % scale.length];
      const step = (((next.pc - note.pc) % 12) + 12) % 12;
      // Spell the passing tone from the LOWER note's own letter, so a whole
      // step D→E fills with D♯ rather than an illegal name built off C.
      if (step === 2) {
        const letter = M.parseName(note.name).letterIdx;
        gaps.push({ from: note, to: next, mid: M.simplify(M.nameFor(letter, (note.pc + 1) % 12)) });
      }
    });
    return `<div class="tool-rail"><span>Whole steps you may fill · weak beats only</span>
      ${gaps.length ? gaps.map((g) => `<b>${escapeHtml(g.from.name)} → ${escapeHtml(g.to.name)}<i>via ${escapeHtml(g.mid)}</i></b>`).join("")
        : "<b>–<i>no whole steps to fill</i></b>"}
      <em>The inserted tone must never land on a strong beat.</em></div>`;
  }

  function formulaRailHtml() {
    const routes = P ? P.MELODIC_ROUTES || [] : [];
    const tk = state.solo.toolkit;
    if (!Array.isArray(tk.formulaDeck) || tk.formulaDeck.some((index) => !routes[index])) {
      tk.formulaDeck = TK.dealFormulaDeck(routes.length);
    }
    const deck = tk.formulaDeck.map((index) => routes[index]).filter(Boolean);
    return `<div class="tool-rail"><span>Dealt this round · app-derived starter deck</span>
      ${deck.map((r, i) => `<button data-tk-formula-slot="${i}" class="formula-card" aria-label="Swap ${escapeHtml(["opener", "first mover", "second mover", "cadence"][i] || "card")}: ${escapeHtml(r.label)}"><b>${escapeHtml(["Opener", "Mover", "Mover", "Cadence"][i] || "Card")}</b><i>${escapeHtml(r.label)}</i><small>press to swap</small></button>`).join("")}
      <em>Chain them with no gap. Press one card to deal a different app-derived route; replace a card with a phrase from a recording when you are ready.</em></div>`;
  }

  // The four documented Chiotis arrivals. Selecting one marks the pass you
  // are on; the map names it above the neck so you know which finish is due.
  const ARRIVALS = [
    { id: "penia", name: "Penia", hint: "plain accented pick stroke" },
    { id: "slide", name: "Ghost slide", hint: "slide in from an indeterminate pitch" },
    { id: "tremolo", name: "Tremolo hold", hint: "fill the landing with 16ths or 32nds" },
    { id: "sweep", name: "Sweep", hint: "rake adjacent courses, finish on the target" }
  ];
  function arrivalRailHtml() {
    const active = state.solo.toolkit.arrival || "penia";
    return `<div class="tool-rail"><span>Arrival due this pass</span>
      ${ARRIVALS.map((a) => `<b><button data-tk-arrival="${a.id}" class="tk-arrival${a.id === active ? " active" : ""}">${escapeHtml(a.name)}</button><i>${escapeHtml(a.hint)}</i></b>`).join("")}
      <em>Same line four times, one arrival per pass. The target note does not change, only how you reach it.</em></div>`;
  }

  // The Greek pulse's group onsets are the landing doorways. Rather than
  // invent a second grid, this promotes the group starts already marked in
  // the timing matrix so the doorway is unmissable while the tool is active.
  function groupOnsetLabel() {
    const pulse = currentPulse();
    const starts = pulse.beats.filter((b) => b.first).map((b) => b.beat);
    return `<div class="tool-rail"><span>Group onsets · ${escapeHtml(pulse.style.title)} ${escapeHtml(pulse.style.meter)}</span>
      ${pulse.beats.map((b) => `<b class="${b.first ? "onset" : ""}">${b.beat}<i>${b.first ? "doorway" : "inside"}</i></b>`).join("")}
      <em>Land targets on beats ${starts.join(", ")} to lock to the dance; land inside a group to float.</em></div>`;
  }

  // A pacing reminder, not a judgement: the bar cycles every six seconds so
  // you can see a breath coming. The app has no microphone and never claims
  // to know whether you actually breathed.
  function breathRailHtml() {
    return `<div class="tool-rail"><span>Breath pacing · six seconds</span>
      <div class="breath-bar" aria-hidden="true"><i></i></div>
      <em>Aim the first note after each breath at a landing tone. This is a visual metronome for phrasing, nothing is being listened to.</em></div>`;
  }

  function toolRailHtml(tool) {
    const c = (tool && tool.choreo) || {};
    if (c.breathCue) return breathRailHtml();
    if (c.arrivalBadges) return arrivalRailHtml();
    if (c.groupGrid) return groupOnsetLabel();
    if (c.exitRail) return exitRailHtml();
    if (c.thirdPairsRail) return thirdPairsRailHtml();
    if (c.chromaticRail) return chromaticRailHtml();
    if (c.formulaCards) return formulaRailHtml();
    return "";
  }

  let toolkitFocusRequest = null;
  function focusToolkitControl(root, request) {
    if (!root || !request) return;
    const target = root.querySelector(`[${request.attribute}="${request.value}"]`);
    if (!target) return;
    try { target.focus({ preventScroll: true }); } catch { target.focus(); }
  }

  function restoreToolkitFocus(root) {
    const request = toolkitFocusRequest;
    toolkitFocusRequest = null;
    focusToolkitControl(root, request);
  }

  function wireToolkitKeys(root, selector) {
    const buttons = Array.from(root.querySelectorAll(selector));
    buttons.forEach((button, index) => {
      button.onkeydown = (event) => {
        let next = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % buttons.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + buttons.length) % buttons.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = buttons.length - 1;
        if (next == null) return;
        event.preventDefault();
        const attribute = selector.slice(1, -1);
        const request = { attribute, value: buttons[next].getAttribute(attribute) };
        buttons[next].click();
        // Keydown finishes on a node that renderSolo() just replaced. Restore
        // on the next frame as well so the browser cannot drop focus to body
        // after the removed node's event finishes.
        requestAnimationFrame(() => focusToolkitControl($("soloToolkit"), request));
      };
    });
  }

  function renderSoloToolkit() {
    const root = $("soloToolkit");
    if (!root || !TK) return;
    if (state.view !== "solo" || state.solo.section !== "targets") { root.innerHTML = ""; return; }
    const tool = activeTool();
    const tk = state.solo.toolkit;
    const phases = toolPhases(tool);
    const labels = { "greek-core": "Greek core", "labeled-import": "Import", universal: "Universal" };
    root.innerHTML = `
      <div class="tk-pillars" role="tablist" aria-label="Soloist toolkit pillars">
        ${TK.PILLARS.map((p) => `<button id="tk-pillar-${p.id}" role="tab" aria-selected="${p.id === tk.pillar}" aria-controls="soloToolkitPanel" tabindex="${p.id === tk.pillar ? "0" : "-1"}" data-tk-pillar="${p.id}" class="${p.id === tk.pillar ? "active" : ""}"><b>${escapeHtml(p.name)}</b><span>${escapeHtml(p.question)}</span></button>`).join("")}
      </div>
      <div class="tk-tools" role="toolbar" aria-label="${escapeHtml(TK.PILLARS.find((pillar) => pillar.id === tk.pillar)?.name || "Soloist")} tools">
        ${TK.availableTools(tk.pillar, state.modeId).map((t) =>
          `<button aria-pressed="${!!tool && t.id === tool.id}" data-tk-tool="${t.id}" class="${tool && t.id === tool.id ? "active" : ""}">${escapeHtml(t.name)}</button>`).join("")}
      </div>
      ${tool ? `<article id="soloToolkitPanel" class="tk-card" role="tabpanel" aria-labelledby="tk-pillar-${tk.pillar}" tabindex="0">
        <header><b>${escapeHtml(tool.name)}</b><span class="tk-badge tk-${tool.importLabel}">${labels[tool.importLabel]}</span></header>
        <p class="tk-logic">${escapeHtml(tool.logic)}</p>
        <div class="tk-do"><span>Do this</span><p>${escapeHtml(tool.exercise)}</p></div>
        <div class="tk-pass"><span>Pass</span><p>${escapeHtml(tool.pass)}</p></div>
        ${phases ? `<div class="tk-phases" aria-label="Phrase arc">${phases.map((label, i) =>
          `<button data-tk-phase="${i}" class="${i === tk.phase ? "active" : ""}"><i>${i + 1}</i>${escapeHtml(label)}</button>`).join("")}</div>` : ""}
        ${toolRailHtml(tool)}
        <footer class="tk-origin"><span>${escapeHtml(tool.origin)}</span><button class="mini" data-open-tactical-example="${escapeHtml(tool.exampleId)}">See exact tactical example →</button></footer>
      </article>` : `<p id="soloToolkitPanel" class="tk-none" role="tabpanel" aria-labelledby="tk-pillar-${tk.pillar}">No tool selected: the landing lens is set by hand. Pick a tool above and it takes over the lens.</p>`}`;
    root.querySelectorAll("[data-tk-pillar]").forEach((b) => b.onclick = () => {
      const id = b.getAttribute("data-tk-pillar");
      toolkitFocusRequest = { attribute: "data-tk-pillar", value: id };
      state.solo.toolkit.pillar = id;
      const first = TK.availableTools(id, state.modeId)[0];
      if (first) state.solo.toolkit.toolId = first.id;
      state.solo.toolkit.phase = 0;
      applyToolChoreo(); renderSolo();
    });
    root.querySelectorAll("[data-tk-tool]").forEach((b) => b.onclick = () => {
      const id = b.getAttribute("data-tk-tool");
      toolkitFocusRequest = { attribute: "data-tk-tool", value: id };
      state.solo.toolkit.toolId = id;
      state.solo.toolkit.phase = 0;
      applyToolChoreo(); renderSolo();
    });
    root.querySelectorAll("[data-tk-phase]").forEach((b) => b.onclick = () => {
      const phase = b.getAttribute("data-tk-phase");
      toolkitFocusRequest = { attribute: "data-tk-phase", value: phase };
      state.solo.toolkit.phase = +phase;
      renderSolo();
    });
    root.querySelectorAll("[data-tk-arrival]").forEach((b) => b.onclick = () => {
      const arrival = b.getAttribute("data-tk-arrival");
      toolkitFocusRequest = { attribute: "data-tk-arrival", value: arrival };
      state.solo.toolkit.arrival = arrival;
      renderSolo();
    });
    root.querySelectorAll("[data-tk-formula-slot]").forEach((button) => button.onclick = () => {
      const slot = +button.getAttribute("data-tk-formula-slot");
      toolkitFocusRequest = { attribute: "data-tk-formula-slot", value: String(slot) };
      state.solo.toolkit.formulaDeck = TK.swapFormulaCard(state.solo.toolkit.formulaDeck, slot, (P.MELODIC_ROUTES || []).length);
      renderSoloToolkit();
    });
    root.querySelector("[data-open-tactical-example]")?.addEventListener("click", (event) =>
      openTacticalExample(event.currentTarget.getAttribute("data-open-tactical-example")));
    wireToolkitKeys(root, "[data-tk-pillar]");
    wireToolkitKeys(root, "[data-tk-tool]");
    restoreToolkitFocus(root);
  }

  // The fretboard adapts to the active tool: tetrachord zones brighten per
  // phrase-arc phase, the pulse's group onsets can be emphasised, and the
  // leading-tone colour can shimmer. All driven by classes on the SVG so it
  // works for any key and any dromos without a second diagram.
  function applyMapChoreo() {
    const node = svg();
    if (!node) return;
    const tool = activeTool();
    const c = (tool && tool.choreo) || {};
    const phases = toolPhases(tool);
    const phase = state.solo.toolkit.phase;
    node.classList.remove("zone-lower", "zone-upper", "vii-shimmer");
    if (c.zoneSweep && phases) {
      if (phase === 0) node.classList.add("zone-lower");
      else if (phase === 1) node.classList.add("zone-upper");
    }
    if (c.viiShimmer && phases && phase === phases.length - 1) node.classList.add("vii-shimmer");
    // The leading tone / VII colour is a pitch class, so mark it for CSS.
    const scale = M.scaleOf(state.tonic, state.modeId);
    const seventh = scale[scale.length - 1];
    node.querySelectorAll(".fb-dot.is-vii").forEach((d) => d.classList.remove("is-vii"));
    if (c.viiShimmer && seventh) {
      node.querySelectorAll(`.fb-dot[data-pc="${seventh.pc}"]`).forEach((d) => d.classList.add("is-vii"));
    }
  }

  // A tool owns the landing lens, so selecting one re-points the rings.
  function applyToolChoreo() {
    const tool = activeTool();
    if (tool && tool.choreo && tool.choreo.focus) state.solo.focus = tool.choreo.focus;
    syncSoloFocusButtons();
  }
  function syncSoloFocusButtons() {
    // ONE visible lens control: the select mirrors state.solo.focus whether
    // the player set it or a toolkit tool did.
    const sel = $("soloLensSel");
    if (sel) sel.value = state.solo.focus;
  }

  function applySoloNeckFocus() {
    const node = svg();
    if (!node) return;
    const zone = state.solo.neckZone || "both";
    node.setAttribute("data-solo-neck-zone", zone);
    node.querySelectorAll(".fb-dot[data-fret]").forEach((dot) => {
      const fret = Number(dot.getAttribute("data-fret"));
      const outside = zone === "first" ? fret > 12 : zone === "second" ? fret < 13 : false;
      dot.classList.toggle("neck-muted", outside);
    });
  }

  // Layer chips live directly above the fretboard so the player can stack
  // the scale road, the pentatonic frame, triad shapes, and the now/next
  // landing targets without ever covering the neck.
  function renderSoloLayerChips(cur, next, curTargets, nextTargets, thread) {
    const root = $("stageLayers");
    if (!root) return;
    if (state.view === "chordmap") return;
    if (state.view !== "solo" || state.solo.section !== "targets") { root.innerHTML = ""; return; }
    if (!cur || !next) {
      const progression = currentProgression().chords;
      const index = Math.min(state.progStep, progression.length - 1);
      cur = progression[index];
      next = progression[(index + 1) % progression.length];
      curTargets = soloTargets(cur, state.solo.focus);
      nextTargets = soloTargets(next, state.solo.focus);
      thread = soloLandingThread(curTargets, nextTargets);
    }
    const layers = state.solo.layers;
    const chip = (id, on, swatch, label) => `<button data-solo-layer="${id}" class="layer-chip${on ? " on" : ""}" aria-pressed="${on}"><span class="layer-swatch ${swatch}"></span>${label}</button>`;
    const nowTarget = preferredSoloTarget(curTargets);
    const nextTarget = preferredSoloTarget(nextTargets);
    const mode = M.MODES[state.modeId];
    const holds = nowTarget.pc === nextTarget.pc;
    const progression = currentProgression();
    const nowIdx = state.progStep;
    const nextIdx = (state.progStep + 1) % progression.chords.length;
    // ONE strip carries the whole progression, the Now/Next handoff, and each
    // chord's landing target (it replaces the old current-change strip,
    // roadmap cards, and neck HUD, which restated the same two chords).
    const roadmap = progression.chords.map((chord, index) => {
      const target = preferredSoloTarget(soloTargets(chord, state.solo.focus));
      const endBar = chord.startsAtBar + barsFor(chord) - 1;
      const status = index === nowIdx ? `Play now · ${escapeHtml(cur.degreeLabel)}`
        : index === nextIdx ? `Prepare next · ${escapeHtml(next.degreeLabel)}`
          : `${escapeHtml(chord.phraseRole)} · ${escapeHtml(chord.degreeLabel)}`;
      const hold = barsFor(chord) > 1
        ? `<u class="hold-tail" data-held-for="${index}">hold · bars ${chord.startsAtBar}–${endBar}</u>`
        : `<u class="hold-tail bar-tag">bar ${chord.startsAtBar}</u>`;
      return `<button data-solo-step="${index}" class="solo-roadmap-card${index === nowIdx ? " now" : ""}${index === nextIdx ? " next" : ""}">
        <span>${status}</span><b>${escapeHtml(chord.symbol)}</b>
        <small>target ${escapeHtml(target.roleLabel)} ${escapeHtml(target.name)}</small>${hold}</button>`;
    }).join("");
    // The loop wrap is the moment players lose: the phrase ends on a held
    // tonic and the next chord is the top of the progression again. Nothing
    // on the neck changes across the hold, so say it in words.
    const wrapsToTop = nextIdx === 0 && progression.chords.length > 1;
    const motion = holds
      ? `${nowTarget.name} holds · the chord changes its meaning`
      : thread
      ? `${thread.from.name} ${thread.direction > 0 ? "↗" : "↘"} ${thread.to.name} · ${thread.distance === 1 ? "½ step" : thread.distance === 2 ? "whole step" : "minor 3rd"}`
      : `${nowTarget.name} → ${nextTarget.name} · pre-hear the leap`;
    const zone = state.solo.neckZone || "both";
    const zoneNext = zone === "both" ? "first" : zone === "first" ? "second" : "both";
    const zoneLabel = zone === "both" ? "Zones · whole neck" : zone === "first" ? "Zone 1 · frets 0–12" : `Zone 2 · frets 13–${FB.N_FRETS}`;
    const isoState = {
      scales: layers.scale && !layers.pentatonic && !layers.shapes && !layers.next && !layers.triads,
      triads: !layers.scale && !layers.pentatonic && layers.shapes && layers.next && layers.triads,
      all: layers.scale && !layers.pentatonic && layers.shapes && layers.next && !layers.triads
    };
    const isoLabels = { scales: "Scales only", triads: "Triads only", all: "Show all" };
    const activeLayers = [layers.scale && "scale", layers.pentatonic && "pentatonic", layers.flavour && "flavour notes", layers.shapes && "shapes", layers.shapes && layers.next && "coming triad", layers.triads && "other positions"].filter(Boolean).join(", ");
    root.innerHTML = `
      <section class="solo-progression-roadmap" aria-label="Complete Solo progression with now and next landing" aria-live="polite">
        <header><div><span>${escapeHtml(progression.prog.label)} · ${progression.chords[0].phraseBars}-bar resolved phrase · ${escapeHtml(landingLensName(state.solo.focus))}</span></div></header>
        <div class="solo-roadmap-grid">${roadmap}</div>
        <div class="solo-strip-motion"><span>Smallest useful move</span><b>${escapeHtml(motion)}</b>${wrapsToTop ? "<small>the loop wraps: the next chord is the top of the progression again</small>" : ""}</div>
      </section>
      <div class="solo-layer-row">
        <details class="solo-more solo-layers"${state.solo.layersOpen ? " open" : ""}><summary>Layers <span class="solo-layers-on">${escapeHtml(activeLayers || "none")}</span></summary>
        <div class="solo-layers-body">
        <span class="solo-layer-label">Scales</span>
        ${chip("scale", layers.scale, "lc-scale", `${state.tonic} ${mode.name} · two tetrachords`)}
        ${chip("pentatonic", layers.pentatonic, "lc-penta", `${state.tonic} ${M.PENTATONIC[state.modeId]?.name || "Pentatonic"}`)}
        ${chip("flavour", layers.flavour, "lc-flavour", "Flavour notes")}
        <span class="solo-layer-label">Triads</span>
        ${chip("shapes", layers.shapes, "lc-now", "Current + coming shape")}
        ${chip("next", layers.next, "lc-next", "Coming triad")}
        ${chip("triads", layers.triads, "lc-triad", "Other current positions")}
        <span class="solo-layer-label">Neck</span>
        ${["auto", "full", "split"].map((m) => `<button data-solo-neck="${m}" class="layer-chip${state.solo.neckMode === m ? " on" : ""}" aria-pressed="${state.solo.neckMode === m}">${m === "auto" ? "Auto" : m === "full" ? "Full 24" : "Split 12+12"}</button>`).join("")}
        <button data-solo-neck-zone="${zoneNext}" class="layer-chip${zone !== "both" ? " on" : ""}" aria-pressed="${zone !== "both"}" title="Cycle the zone filter: whole neck → zone 1 → zone 2">${zoneLabel}</button>
        <button data-solo-target-scope class="layer-chip${state.solo.allTargets ? " on" : ""}" aria-pressed="${state.solo.allTargets}" title="Show the target at every playable address, or only in the shape under your hand">All target positions</button>
        <span class="solo-layer-label">Isolate</span>
        <button data-solo-isolate="scales" class="layer-chip${isoState.scales ? " on" : ""}" aria-pressed="${isoState.scales}">${isoLabels.scales}</button>
        <button data-solo-isolate="triads" class="layer-chip${isoState.triads ? " on" : ""}" aria-pressed="${isoState.triads}">${isoLabels.triads}</button>
        <button data-solo-isolate="all" class="layer-chip${isoState.all ? " on" : ""}" aria-pressed="${isoState.all}">${isoLabels.all}</button>
        </div>
        </details>
      </div>`;
    root.querySelectorAll("[data-solo-step]").forEach((button) => {
      button.onclick = () => {
        stopPlay(); state.progStep = +button.getAttribute("data-solo-step");
        renderSolo(); auditionProg();
      };
    });
    root.querySelectorAll("[data-solo-neck]").forEach((button) => button.onclick = () => {
      state.solo.neckMode = button.getAttribute("data-solo-neck");
      renderSolo();
    });
    root.querySelectorAll("[data-solo-isolate]").forEach((button) => button.onclick = () => {
      const mode = button.getAttribute("data-solo-isolate");
      const L = state.solo.layers;
      if (mode === "scales") { L.scale = true; L.pentatonic = false; L.shapes = false; L.next = false; L.triads = false; L.flavour = true; }
      else if (mode === "triads") { L.scale = false; L.pentatonic = false; L.shapes = true; L.next = true; L.triads = true; }
      else { L.scale = true; L.pentatonic = false; L.shapes = true; L.next = true; L.triads = false; L.flavour = false; }
      renderSolo();
    });
    root.querySelectorAll("[data-solo-layer]").forEach((button) => {
      button.onclick = () => {
        // Every layer is independent: a player who wants only the scale, or
        // only the triads, should be able to strip the neck to it.
        const key = button.getAttribute("data-solo-layer");
        state.solo.layers[key] = !state.solo.layers[key];
        renderSolo();
      };
    });
    root.querySelectorAll("[data-solo-neck-zone]").forEach((button) => {
      button.onclick = () => {
        state.solo.neckZone = button.getAttribute("data-solo-neck-zone");
        renderSolo();
      };
    });
    const layerBox = root.querySelector(".solo-layers");
    if (layerBox) layerBox.addEventListener("toggle", () => { state.solo.layersOpen = layerBox.open; });
    const targetScopeButton = root.querySelector("[data-solo-target-scope]");
    if (targetScopeButton) targetScopeButton.onclick = () => {
      state.solo.allTargets = !state.solo.allTargets;
      renderSolo();
    };
  }

  function triadSeatHtml(cur, curTargets) {
    const seatRoles = [["R"], ["3", "b3"], ["5", "b5", "#5"]];
    const targetPcSet = new Set(curTargets.map((note) => note.pc));
    const seats = seatRoles.map((roles) => cur.notes.find((note) => roles.includes(note.role))).filter(Boolean);
    const outside = curTargets.filter((note) => !cur.notes.some((tone) => tone.pc === note.pc));
    return `<div class="triad-seat"><span>Triad of ${escapeHtml(cur.symbol)}</span>
      ${seats.map((note) => `<b class="${targetPcSet.has(note.pc) ? "seat-target" : ""}">${escapeHtml(note.roleLabel)}<i>${escapeHtml(note.name)}</i></b>`).join("")}
      ${outside.length ? `<em>${outside.map((note) => escapeHtml(note.name)).join(" · ")} sits outside the triad: it leans in and resolves</em>` : `<em>every target sits inside the shape under your hand</em>`}</div>`;
  }

  // ---- Shape cards: the progression as small, readable triad patterns ----
  // A player reading a ii–V–I wants to see three shapes and where the target
  // sits in each, not scan a 24-fret neck three times. Each card is the
  // voice-led triad for that chord, drawn at its real frets, with every tone
  // labelled by its role and the active landing target ringed.
  function shapeCardHtml(chord, shape, index) {
    if (!shape || !shape.placements || !shape.placements.length) {
      return `<article class="shape-card empty"><header><b>${escapeHtml(chord.degreeLabel)}</b><span>${escapeHtml(chord.symbol)}</span></header>
        <p>No compact shape on this instrument.</p></article>`;
    }
    const targets = soloTargets(chord, state.solo.focus);
    const targetPcs = new Set(targets.map((t) => t.pc));
    const frets = shape.placements.map((p) => p.fret);
    const lo = Math.max(0, Math.min(...frets) - 1);
    const hi = Math.max(...frets) + 1;
    const span = Math.max(3, hi - lo + 1);
    const strings = window.Tuning.names();
    const isNow = index === state.progStep;
    const isNext = index === (state.progStep + 1) % currentProgression().chords.length;
    const rows = [];
    for (let s = strings.length - 1; s >= 0; s--) {
      const cells = [];
      for (let f = lo; f <= lo + span - 1; f++) {
        const hit = shape.placements.find((p) => p.stringIndex === s && p.fret === f);
        if (hit) {
          const target = targetPcs.has(hit.note.pc);
          cells.push(`<i class="${target ? "t" : ""}">${escapeHtml(hit.note.roleLabel || "")}</i>`);
        } else cells.push(`<i class="e"></i>`);
      }
      rows.push(`<div class="shape-row"><u>${escapeHtml(strings[s])}</u>${cells.join("")}</div>`);
    }
    const fretNums = [];
    for (let f = lo; f <= lo + span - 1; f++) fretNums.push(`<i>${f}</i>`);
    return `<article class="shape-card${isNow ? " now" : ""}${isNext ? " next" : ""}" >
      <header><b>${escapeHtml(chord.degreeLabel)}</b><span>${escapeHtml(chord.symbol)}</span>
        <em>fret ${lo}</em></header>
      <div class="shape-grid">${rows.join("")}<div class="shape-row nums"><u></u>${fretNums.join("")}</div></div>
      <footer>target ${escapeHtml(targets.map((t) => `${t.roleLabel} ${t.name}`).join(" · "))}</footer>
    </article>`;
  }

  function renderShapeCards() {
    const root = $("soloShapeCards");
    if (!root) return;
    if (state.view !== "solo" || state.solo.section !== "targets") { root.innerHTML = ""; return; }
    const { chords, prog } = currentProgression();
    const path = TR.pathThrough(chords, { startFret: 5, nameFor: spellPc, closeLoop: true });
    root.innerHTML = `
      <header class="shape-cards-head">
        <div><span>Shape patterns · ${escapeHtml(prog.label)}</span>
        <b>The whole progression as ${chords.length} small patterns</b></div>
        <p>Each card is one chord's voice-led triad at its real frets; ringed cells are the ${escapeHtml(landingLensName(state.solo.focus))}.</p>
      </header>
      <div class="shape-cards">${chords.map((chord, i) => shapeCardHtml(chord, path[i], i)).join("")}</div>`;
  }

  // One legend per neck, built from the marks on screen right now, in shape
  // words that stay true in every theme. Colour swatches name chord roles
  // only; rings, diamonds and dashes carry timing.
  const NECK_LEGEND = [
    ["root", '.fb-dot:not(.road):not(.scale):not(.ghost)[data-group="root"], .fb-dot:not(.road):not(.scale):not(.ghost)[data-group="tonic"], .fb-dot[data-target-role="root"]', "Root"],
    ["third", '.fb-dot[data-group="third"], .fb-dot[data-target-role="third"]', "3rd"],
    ["fifth", '.fb-dot[data-group="fifth"], .fb-dot[data-target-role="fifth"]', "5th"],
    ["seventh", '.fb-dot[data-group="seventh"], .fb-dot[data-target-role="seventh"]', "7th"],
    ["now", ".dot-now-ring", "Thick ring: land here now"],
    ["next", ".dot-next-ring", "Dashed diamond: aim here next"],
    ["nextshape", ".fb-dot.next-shape", "Dashed circle: the coming chord"],
    ["flavour", ".dot-flavour-ring", "Outer ring: flavour note of the dromos"],
    ["lower", '.fb-dot[data-group="lower-tetra"]', "Filled dot: lower half of the dromos"],
    ["upper", '.fb-dot[data-group="upper-tetra"]', "Hollow dot: upper half"],
    ["other", '.fb-dot.scale, .fb-dot[data-group="pentatonic"], .fb-dot[data-target-role="other"]', "Hollow ring: other scale note"],
    ["shape", ".fb-dot.shape", "Faint dot: the same chord elsewhere"],
    ["moved", ".moved-arrow", "↓ a voice that moved"]
  ];
  let neckLegendQueued = false;
  function renderNeckLegend() {
    neckLegendQueued = false;
    const host = $("neckLegend");
    const node = svg();
    if (!host || !node) return;
    const shown = (sel) => [...node.querySelectorAll(sel)].some((el) => !el.closest(".neck-muted") && getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden");
    const items = NECK_LEGEND.filter(([, sel]) => shown(sel));
    host.innerHTML = items.map(([id, , label]) => `<span class="legend-item lg-${id}"><i aria-hidden="true"></i>${escapeHtml(label)}</span>`).join("");
    host.hidden = !items.length;
  }
  function queueNeckLegend() {
    if (neckLegendQueued) return;
    neckLegendQueued = true;
    requestAnimationFrame(renderNeckLegend);
  }

  // Target dots carry the chord role of their pitch (root, 3rd, 5th, 7th) so
  // the stylesheet can colour them like every other chord tone. A target that
  // is not in its chord (a lean, a seam degree) reads as "other".
  function chordRoleGroup(chord, pc) {
    const tone = chord && chord.notes ? chord.notes.find((note) => note.pc === pc) : null;
    const role = tone ? String(tone.role || "") : "";
    if (!tone) return "other";
    if (role === "R" || role === "1") return "root";
    if (/3/.test(role)) return "third";
    if (/5/.test(role)) return "fifth";
    if (/7/.test(role)) return "seventh";
    return "other";
  }
  function markTargetRoles(node, cur, next) {
    if (!node) return;
    node.querySelectorAll('.fb-dot[data-group="target"]').forEach((dot) => {
      const pc = Number(dot.getAttribute("data-pc"));
      const chord = dot.classList.contains("target-next") ? next : cur;
      dot.setAttribute("data-target-role", chordRoleGroup(chord, pc));
    });
  }

  function renderSolo() {
    const { chords } = currentProgression();
    const idx = Math.min(state.progStep, chords.length - 1);
    const cur = chords[idx];
    const next = chords[(idx + 1) % chords.length];
    const focus = state.solo.focus;
    const curTargets = soloTargets(cur, focus);
    const nextTargets = soloTargets(next, focus);
    const triadPath = TR.pathThrough(chords, { startFret: 5, nameFor: spellPc, closeLoop: true });
    const shape = triadPath[idx];
    const fallbackGrip = shape ? null : FB.findGrip(cur.notes, state.position);
    const activeGrip = shape ? { placements: shape.placements } : fallbackGrip;
    const nextShape = triadPath[(idx + 1) % triadPath.length];
    const nextFallbackGrip = nextShape ? null : FB.findGrip(next.notes, state.position);
    const nextGrip = nextShape ? { placements: nextShape.placements } : nextFallbackGrip;
    const currentTargetPlacements = targetPlacementsForGrip(curTargets, activeGrip);
    const nextTargetPlacements = targetPlacementsForGrip(nextTargets, nextGrip);
    const shapePositions = new Set([...(activeGrip?.placements || []), ...(nextGrip?.placements || [])].map(placementKey));
    const targetPlacements = currentTargetPlacements.concat(state.solo.layers.next ? nextTargetPlacements : [])
      .filter((placement) => !shapePositions.has(placementKey(placement)));
    const currentLanding = currentTargetPlacements.find((placement) => placement.note.pc === preferredSoloTarget(curTargets).pc) || currentTargetPlacements[0];
    const nextLanding = nextTargetPlacements.find((placement) => placement.note.pc === preferredSoloTarget(nextTargets).pc) || nextTargetPlacements[0];
    const triadId = TR.TRIAD_OF[cur.quality] || "maj";
    const allTriads = TR.allShapes(cur.rootPc, triadId, spellPc);
    // The view is deliberately whole-neck so the selected scale remains a
    // complete map. The playable current/coming shapes stay compact, while the
    // selected target pitch is repeated in both 0–12 and 13–24 so the learner
    // can recognise the same harmonic job anywhere on the instrument.
    const overlayRange = { from: 0, to: FB.N_FRETS };
    const pentatonic = M.pentatonicOf(state.tonic, state.modeId);

    const layers = state.solo.layers;
    const targetNotes = [];
    const targetPcs = new Set();
    curTargets.concat(layers.next ? nextTargets : []).forEach((note) => {
      if (targetPcs.has(note.pc)) return;
      targetPcs.add(note.pc);
      targetNotes.push(Object.assign({}, note, {
        roleLabel: targetRoleLabel(note, "target", focus), colorGroup: "target"
      }));
    });
    // The landing thread. Not every change has a stepwise lean (in D major the
    // sweet 2→3 is E→C♯, a minor 3rd), so the tracer connects the NEAREST pair
    // of now/next targets rather than a fixed pair, and stays silent when the
    // closest move is a leap. Nearest-tone connection is the whole lesson.
    const thread = soloLandingThread(curTargets, nextTargets);
    FB.render(svg(), {
      grip: layers.shapes ? activeGrip : null,
      nextGrip: layers.shapes && layers.next ? nextGrip : null,
      otherShapes: state.solo.section === "targets" ? allTriads.filter(() => layers.triads) : [],
      pentatonicNotes: state.solo.section === "targets" && layers.pentatonic ? pentatonic : null,
      // The scale background keeps its tetrachord identity: quiet road dots in
      // the lower/upper hues rather than a flat grey scale, so the two halves
      // of the dromos stay legible UNDER the pentatonic frame and the targets.
      roadNotes: state.solo.section === "targets" && layers.scale ? soloBackgroundRoad() : null,
      roadQuiet: true,
      targetNotes: state.solo.section === "targets" && state.solo.allTargets ? targetNotes : null,
      targetPlacements: state.solo.section === "targets" && !state.solo.allTargets ? targetPlacements : null,
      targetNowPcs: curTargets.map((note) => note.pc),
      targetNextPcs: layers.next ? nextTargets.map((note) => note.pc) : [],
      targetNowPlacements: state.solo.allTargets ? null : currentTargetPlacements,
      targetNextPlacements: state.solo.allTargets ? null : layers.next ? nextTargetPlacements : [],
      targetScope: state.solo.allTargets ? "all" : "positions",
      tracer: layers.next && thread && currentLanding && nextLanding
        ? state.solo.allTargets
          ? { fromPc: thread.from.pc, toPc: thread.to.pc }
          : { fromPc: thread.from.pc, toPc: thread.to.pc, fromPlacement: currentLanding, toPlacement: nextLanding }
        : null,
      overlayRange,
      largeNeck: true,
      neckMode: state.solo.neckMode,
      // Flavour rings are a layer of their own, off by default, so the eye
      // lands on the now ring first and the next diamond second.
      flavourPcs: layers.flavour ? M.flavourPcs(state.tonic, state.modeId) : [],
      labelMode: state.labelMode,
      lefty: state.lefty
    });
    svg().setAttribute("aria-label", `${window.Tuning.current().name} soloing map: ${state.tonic} ${M.MODES[state.modeId].name} background; play ${cur.degreeLabel} ${cur.symbol} triad ${triadSpelling(cur)}, targeting ${soloTargetLabel(curTargets)}; prepare ${next.degreeLabel} ${next.symbol} triad ${triadSpelling(next)}, targeting ${soloTargetLabel(nextTargets)}`);
    // One red ring: the landing the tracer starts from. Other "now" targets stay ink.
    if (currentLanding) svg().querySelectorAll(`.fb-dot.target-now[data-string="${currentLanding.stringIndex}"][data-fret="${currentLanding.fret}"]`).forEach((node) => node.classList.add("now-primary"));
    // One diamond: the next landing. Other "next" positions stay quiet.
    if (nextLanding && layers.next) svg().querySelectorAll(`.fb-dot.target-next[data-string="${nextLanding.stringIndex}"][data-fret="${nextLanding.fret}"]`).forEach((node) => node.classList.add("next-primary"));
    markTargetRoles(svg(), cur, next);
    applyMapChoreo();
    applySoloNeckFocus();
    renderSoloLayerChips(cur, next, curTargets, nextTargets, thread);
    renderShapeCards();
    renderSoloToolkit();

    // Guarded like every other PENTATONIC lookup: a dromos without a defined
    // frame still renders (renderSoloLayerChips uses the same fallback).
    const frame = M.PENTATONIC[state.modeId] || { name: "Pentatonic" };
    const targetLabel = soloTargetLabel;
    const hasSeventhGuide = curTargets.concat(nextTargets).some((note) => note.role === "7" || note.role === "b7");
    const guideInstruction = hasSeventhGuide
      ? "Connect the 3rd and 7th with the smallest move you can hear; the line should explain the harmony even without a chord."
      : "This change uses triads: hear the 3rd as the colour, then land on the root when you want the resolution to feel final.";
    const targetScopeSentence = state.solo.allTargets
      ? "The target ring repeats at every playable address in both neck zones; the solid and dashed shapes show the compact voice-led choice under one hand."
      : "The target ring is limited to the compact voice-led shape; switch to All target positions to learn the same note across both neck zones.";
    const focusSentence = focus === "triad"
      ? `The solid shape is the current voice-led triad; the dashed shape is the coming triad. ${targetScopeSentence}`
      : focus === "guide"
        ? `The solid and dashed shapes show the current and coming triads. ${targetScopeSentence}`
        : focus === "sweet"
          ? "One nearby ring marks the 2nd and one marks the chord's 3rd: sit on the 2, then let it fall or rise into the 3rd exactly when the harmony moves. That lean is where Greek melodies live."
          : focus === "pedal"
            ? "The two rings are playable addresses for the SAME note inside the moving shapes. Hold it through the progression and listen to the harmony re-name it."
            : `The solid shape is the chord sounding now; the dashed shape is the chord coming next. ${targetScopeSentence}`;
    const pedalInfo = focus === "pedal" ? commonTone() : null;
    const pedalTable = pedalInfo ? `<div class="pedal-table">${chords.map((chordItem, chordIndex) => {
      const role = pedalRole(pedalInfo.pc, chordItem);
      const last = chordIndex === chords.length - 1;
      const meaning = last
        ? "resolution: the one note finally sounds at home"
        : role.score >= 3 ? "chord tone: fully inside"
          : role.score >= 2 ? "colour tone: it re-flavours the chord"
            : "tension: hold it with intent, do not apologise for it";
      return `<div class="pedal-row${last ? " resolve" : ""}"><b>${escapeHtml(chordItem.symbol)}</b><i>${escapeHtml(pedalInfo.name)} = ${escapeHtml(role.label)}</i><span>${meaning}</span></div>`;
    }).join("")}</div>` : "";
    $("soloRecipe").innerHTML = `
      <div class="solo-targets"><span>Now · <b>${cur.symbol}</b></span><strong>${targetLabel(curTargets)}</strong>
      <span>Next · <b>${next.symbol}</b></span><strong>${targetLabel(nextTargets)}</strong></div>
      <div class="solo-actions">
        <button class="solo-hear-lean" data-hear-lean>${leanDemoLabel(focus)}</button>
        <button class="solo-open-route" data-open-solo-path>Practise this route in Shape →</button>
      </div>
      <details class="deck-advanced solo-fold" id="soloEvidence"${soloEvidenceOpen ? " open" : ""}>
        <summary>Why these notes: frame, triad, thread</summary>
        <div class="solo-frame"><b>${frame.name}</b><span>${pentatonic.map((note) => note.name).join(" · ")}</span></div>
        ${triadSeatHtml(cur, curTargets)}
        ${roleAdviceHtml(cur)}
        ${thread
          ? `<p class="solo-thread"><b>The thread:</b> ${escapeHtml(thread.from.name)} → ${escapeHtml(thread.to.name)}, ${thread.distance === 1 ? "a half step" : thread.distance === 2 ? "a whole step" : "three frets"} on one string. The neck draws it; play only that move and the change is already audible.</p>`
          : `<p class="solo-thread quiet"><b>No stepwise thread here:</b> the closest landing is a leap, so aim with your ear and let the pentatonic carry you there.</p>`}
        ${pedalTable}
        <p>${focus === "third"
          ? "Treat the pentatonic as the sentence and the 3rd as the punctuation: arrive on it when the chord changes."
          : focus === "triad"
            ? "Treat the triad as the map of meaning: root feels settled, 3rd names the colour, and 5th keeps the line open. Connect only as much scale material as you need to reach the next triad."
            : focus === "sweet"
              ? "Sing the 2nd over the chord, then resolve it into the 3rd on the change. In Ousak and Hijaz the ♭2 leans even harder, one lean per phrase, placed exactly on the arrival, is the whole trick."
              : focus === "pedal"
                ? `One note over everything: hold ${pedalInfo ? pedalInfo.name : "the common tone"} through the full progression. Each chord re-names it (see the table), and the final chord resolves it, that is how a single note explains a whole song.`
                : guideInstruction}</p>
        <p>${focusSentence}</p>
      </details>
      <section id="soloTimingMatrix" class="solo-timing-matrix"></section>`;
    const evidence = $("soloEvidence");
    if (evidence) evidence.ontoggle = () => { soloEvidenceOpen = evidence.open; };
    $("soloRecipe").querySelector("[data-open-solo-path]").onclick = () => setSoloSection("path");
    const leanBtn = $("soloRecipe").querySelector("[data-hear-lean]");
    leanBtn.onclick = () => {
      const seconds = playLeanDemo(cur, next, curTargets, nextTargets);
      leanBtn.disabled = true;
      leanBtn.textContent = "listening…";
      setTimeout(() => {
        if (!leanBtn.isConnected) return;
        leanBtn.disabled = false;
        leanBtn.textContent = leanDemoLabel(state.solo.focus);
      }, Math.round(seconds * 1000));
    };
    renderSoloTimingMatrix(cur, next, curTargets, nextTargets);

    $("readout").innerHTML = `
      <div class="ro-head"><span class="fn-badge fn-deg">${cur.degreeLabel}</span>
      <span class="ro-symbol">${cur.symbol}</span><span class="ro-key">into ${next.degreeLabel} · ${next.symbol}</span></div>
      <div class="tri-tags"><span class="tri-inv i-${shape ? shape.inversion : 0}">${shape ? shape.inversionName : "triad"}</span>
      <span class="tri-set">${frame.name}</span></div>
      <div class="tri-move"><b>Land now:</b> ${targetLabel(curTargets)}<br />
      <b>Hear next:</b> ${targetLabel(nextTargets)}</div>
      <div class="ro-foot">Aim before you move; then use only enough notes to make the arrival feel inevitable.</div>`;
  }

  function renderLabPhrase() {
    const L = state.lab;
    const phrase = P.buildPhrase(state.tonic, state.modeId, state.solo.phraseId, {
      position: L.position, firstStroke: L.firstStroke
    });
    const pattern = phrase.pattern;
    FB.render(svg(), {
      path: phrase.nodes, pathIndex: L.pathIndex,
      labelMode: state.labelMode, lefty: state.lefty,
      flavourPcs: M.flavourPcs(state.tonic, state.modeId), showStrokes: true
    });
    svg().setAttribute("aria-label", window.Tuning.current().name + " number-pattern phrase");

    $("phrasePatternGrid").innerHTML = P.PHRASE_PATTERNS.map((item) =>
      `<button data-phrase="${item.id}" class="${item.id === pattern.id ? "active" : ""}"><b>${item.label}</b><span>${item.job}</span></button>`
    ).join("");
    $("phrasePatternGrid").querySelectorAll("[data-phrase]").forEach((button) => {
      button.onclick = () => { state.solo.phraseId = button.getAttribute("data-phrase"); L.pathIndex = null; renderLabPhrase(); };
    });
    $("phrasePlan").innerHTML = `<div><span>How to use it</span><b>${pattern.job}</b><p>${pattern.cycle}</p></div>
      <div class="phrase-degrees">${pattern.degrees.map((degree, index) =>
        `<span${index === pattern.degrees.length - 1 ? " class=\"arrival\"" : ""}>${degree}</span>`).join("<i>→</i>")}</div>`;
    $("readout").innerHTML = `<div class="ro-head"><span class="fn-badge fn-deg">phrase</span>
      <span class="ro-symbol ro-symbol-sm">${pattern.label}</span></div>
      <div class="lab-stats"><span>frets <b>${phrase.meta.lowFret}–${phrase.meta.highFret}</b></span><span>position <b>${L.position}</b></span></div>
      <div class="ro-foot">Carry ONE cell through every chord of the loop, say the numbers, then let the loop transpose them. 1–2–3–5 is the universal starter; the final note is the landing point for the chord you hear.</div>`;
    $("posLabel").textContent = "Pos " + L.position;
  }

  function renderSoloSection() {
    // renderSolo() renders the stage strip itself (with the targets it just
    // computed); the other sections only need the strip cleared. One render
    // per pass — renderSoloLayerChips used to run twice here and a third
    // time in applyView.
    if (state.solo.section === "road") { renderSoloRoad(); renderSoloLayerChips(); }
    else if (state.solo.section === "targets") renderSolo();
    else { renderLab(); renderSoloLayerChips(); }
  }

  function setSoloSection(section) {
    stopPlay();
    state.solo.section = section;
    document.body.setAttribute("data-solo-section", section);
    $("soloRoad").classList.toggle("hidden", section !== "road");
    $("soloTargets").classList.toggle("hidden", section !== "targets");
    $("panelLab").classList.toggle("hidden", !["path", "phrase", "cell"].includes(section));
    document.querySelectorAll("[data-solo-section]").forEach((button) =>
      button.classList.toggle("active", button.getAttribute("data-solo-section") === section));
    renderSoloMapControls();
    if (["path", "phrase", "cell"].includes(section)) state.lab.drill = section;
    renderSoloSection();
    renderPageGuide();
  }

  // ======================= shared chord readout ==========================
  // ============================ TODAY VIEW ===============================
  const TODAY_LOG_KEY = "dromos-today-visits";
  function todayStamp() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }
  function todayVisits() {
    try {
      const raw = JSON.parse(localStorage.getItem(TODAY_LOG_KEY) || "{}");
      return raw.date === todayStamp() && Array.isArray(raw.views) ? raw.views : [];
    } catch (error) { return []; }
  }
  function recordTodayVisit(view) {
    try {
      const views = todayVisits();
      if (!views.includes(view)) views.push(view);
      localStorage.setItem(TODAY_LOG_KEY, JSON.stringify({ date: todayStamp(), views }));
    } catch (error) { /* storage unavailable: cards simply stay unchecked */ }
  }

  // ---- Today (FR-85): the session the practice engine builds --------------
  const TODAY_KEYS = ["D", "G", "A", "E", "C"];
  const TODAY_MODES = ["major", "minor", "harmonicMinor", "ousak", "hijaz"];
  const TODAY_STEP_KEY = "dromos-today-step";
  const TODAY_KIND = { warm: "Warm-up", due: "Review", new: "New", memory: "From memory", play: "Play it" };
  function todayContext() {
    return {
      curriculum: BK.MASTERY_PHASES.flatMap((phase) => phase.exerciseIds).filter((id) => PK.byId(id) && id !== "phrase-workbench" && id !== "rhythm-comp"),
      tonic: state.tonic, mode: TODAY_MODES.includes(state.modeId) ? state.modeId : "major", modes: TODAY_MODES,
      tonics: [state.tonic].concat(TODAY_KEYS.filter((tonic) => tonic !== state.tonic)),
      warmup: "down-up-clock", memoryDrill: "scale-roads"
    };
  }
  function todayPlan() {
    if (!PE) return [];
    const date = PE.dayStamp();
    // The plan is fixed for the day once built, so finishing a step does not
    // reshuffle the list under the player.
    try {
      const saved = JSON.parse(localStorage.getItem("dromos-today-plan") || "null");
      if (saved && saved.date === date && Array.isArray(saved.plan) && saved.plan.length) return saved.plan;
    } catch (error) { /* storage unavailable */ }
    const plan = PE.buildSession(PE.load(), date, todayContext());
    try { localStorage.setItem("dromos-today-plan", JSON.stringify({ date, plan })); } catch (error) { /* storage unavailable */ }
    return plan;
  }
  function todayStepDone(step, store, date) {
    if (step.kind === "play") return todayVisits().includes("songs");
    const card = store.cards[PE.cardId(step.drill, step.tonic, step.mode)];
    if (!card) return false;
    return step.kind === "warm" ? card.last === date && card.reps > 0 : card.setDay === date;
  }
  function todayActiveStep() {
    try {
      const raw = JSON.parse(sessionStorage.getItem(TODAY_STEP_KEY) || "null");
      return raw && raw.date === PE.dayStamp() ? raw.index : null;
    } catch (error) { return null; }
  }
  function startTodayStep(index) {
    const plan = todayPlan();
    const step = plan[index];
    if (!step) { try { sessionStorage.removeItem(TODAY_STEP_KEY); } catch (error) { /* storage unavailable */ } setView("today"); return; }
    try { sessionStorage.setItem(TODAY_STEP_KEY, JSON.stringify({ date: PE.dayStamp(), index })); } catch (error) { /* storage unavailable */ }
    stopPlay();
    state.tonic = step.tonic;
    if (state.modeId !== step.mode) { state.modeId = step.mode; state.progId = M.PROGRESSIONS[step.mode][0].id; state.progStep = 0; }
    if (step.kind === "play") { persistPreferences(); setView("songs"); return; }
    selectPickingExercise(PK.byId(step.drill) ? step.drill : "scale-roads");
    if (step.tempo) { state.bpm = step.tempo; AU.setBpm(state.bpm); }
    state.picking.ladder = null;
    state.picking.fadePasses = step.fade === "memory" ? 2 : 0;
    persistPreferences(); syncPersistentControls();
    setView("picking");
  }
  const spark = (values) => {
    const top = Math.max.apply(null, values), live = values.filter((value) => value > 0);
    if (!live.length) return `<svg viewBox="0 0 140 30" class="spark"><line x1="0" y1="27" x2="140" y2="27"/></svg>`;
    const low = Math.min.apply(null, live) - 4;
    const x = (index) => (index / Math.max(1, values.length - 1)) * 136 + 2;
    const y = (value) => 27 - ((value - low) / Math.max(1, top - low)) * 22;
    let path = "", last = null;
    values.forEach((value, index) => { if (!value) return; path += `${last == null ? "M" : "L"}${x(index).toFixed(1)} ${y(value).toFixed(1)} `; last = index; });
    return `<svg viewBox="0 0 140 30" class="spark"><path d="${path}"/><circle cx="${x(last).toFixed(1)}" cy="${y(values[last]).toFixed(1)}" r="2.6"/></svg>`;
  };

  function renderToday() {
    const root = $("todayApp");
    if (!root) return;
    const active = PP ? PP.active() : null;
    const name = active ? active.displayName : "Player";
    const visited = todayVisits();
    let nextMarked = false;
    const store = PE ? PE.load() : null;
    const date = PE ? PE.dayStamp() : "";
    const plan = todayPlan();
    const doneFlags = plan.map((step) => store ? todayStepDone(step, store, date) : false);
    const nextIndex = doneFlags.indexOf(false);
    const minutesToday = store ? Math.round(store.minutes[date] || 0) : 0;
    const streakDays = store ? PE.streak(store, date) : 0;
    const week = store ? Math.round(PE.minutesSince(store, date, 7)) : 0;
    const due = store ? PE.dueCards(store, date) : [];
    const title = (id) => (PK.byId(id) || { title: id }).title.split(" · ")[0];
    const modeName = (id) => (M.MODES[id] || { name: id }).name;
    // Trend lines: the drills played most in the last two weeks.
    const counts = {};
    if (store) Object.values(store.cards).forEach((card) => { if (card.hist) counts[card.drill] = (counts[card.drill] || 0) + Object.keys(card.hist).length; });
    const trending = Object.keys(counts).sort((left, right) => counts[right] - counts[left]).slice(0, 4);
    // The three boards show only once they have something to show; until
    // then each is one quiet line (the heatmap stays one tap away).
    const strengthCells = TODAY_MODES.flatMap((mode) => TODAY_KEYS.map((tonic) => ({ tonic, mode, value: store ? PE.cellStrength(store, tonic, mode, date) : 0 })));
    const strengthKnown = strengthCells.some((cell) => cell.value > 0);
    const heatTable = `<table class="today-heat"><thead><tr><th></th>${TODAY_KEYS.map((tonic) => `<th>${tonic}</th>`).join("")}</tr></thead><tbody>${TODAY_MODES.map((mode) => `
            <tr><th>${escapeHtml(modeName(mode))}</th>${TODAY_KEYS.map((tonic) => {
              const value = strengthCells.find((cell) => cell.tonic === tonic && cell.mode === mode).value;
              return `<td><button type="button" data-heat="${tonic}|${mode}" style="--s:${value.toFixed(2)}" title="${tonic} ${escapeHtml(modeName(mode))}: ${value ? Math.round(value * 100) + "%" : "not played yet"}" class="${tonic === state.tonic && mode === state.modeId ? "here" : ""}"></button></td>`;
            }).join("")}</tr>`).join("")}</tbody></table>
          <p class="today-note">Brighter = more clean sets, recently. Tap a square to practise there.</p>`;
    const boards = [];
    const quiet = [];
    if (strengthKnown) boards.push(`<section class="today-board"><h3>Strength by key and dromos</h3>${heatTable}</section>`);
    else quiet.push(`<details class="page-more today-quiet-heat"><summary>Strength by key and dromos · nothing played yet</summary>${heatTable}</details>`);
    if (trending.length) boards.push(`<section class="today-board"><h3>Clean tempo, last 14 days</h3>${trending.map((drill) => {
            const values = PE.tempoTrend(store, drill, date, 14);
            const live = values.filter((value) => value > 0);
            return `<div class="today-trend"><span>${escapeHtml(title(drill))}</span>${spark(values)}<b>${live.length ? live[live.length - 1] : "·"}</b></div>`;
          }).join("")}</section>`);
    else quiet.push(`<p>Clean tempo, last 14 days · appears after your first clean sets.</p>`);
    if (due.length) boards.push(`<section class="today-board"><h3>Due for review · ${due.length}</h3><ul class="today-due">${due.slice(0, 6).map((card) => `
            <li><span>${escapeHtml(title(card.drill))}</span><small>${escapeHtml(card.tonic)} ${escapeHtml(modeName(card.mode))}${card.ceiling ? ` · best ${card.ceiling}` : ""}</small><button type="button" class="mini" data-due="${escapeHtml(PE.cardId(card.drill, card.tonic, card.mode))}">Go</button></li>`).join("")}</ul></section>`);
    else quiet.push(`<p>Due for review · nothing due. Drills come back 1, 3, 7, 16, 35 and 80 days after a clean set.</p>`);
    const todayBoards = `${boards.length ? `<div class="today-boards">${boards.join("")}</div>` : ""}${quiet.length ? `<div class="today-quiet">${quiet.join("")}</div>` : ""}`;
    root.innerHTML = `
      <div class="today-hero">
        <div>
          <h2>Καλή πρόβα, ${escapeHtml(name)}.</h2>
          <p class="today-meta">${plan.length} parts, ${Math.round(plan.reduce((sum, step) => sum + step.minutes, 0))} minutes · ${streakDays} day${streakDays === 1 ? "" : "s"} in a row · ${minutesToday} min today · ${week} min this week</p></div>
        <button type="button" class="deck-start" id="btnTodayStart">${nextIndex < 0 ? "Done for today · go again" : nextIndex === 0 ? "▶ Start today's 20 minutes" : `▶ Continue · step ${nextIndex + 1} of ${plan.length}`}</button>
      </div>
      <ol class="today-plan">${plan.map((step, index) => `
        <li class="${doneFlags[index] ? "done" : ""}${index === nextIndex ? " up-next" : ""}">
          <i>${doneFlags[index] ? "✓" : index + 1}</i>
          <div>
            <b>${step.kind === "play" ? "A song in this dromos" : escapeHtml(title(step.drill))}</b>
            <span>${TODAY_KIND[step.kind] || step.kind} · ${Math.round(step.minutes)} min · ${escapeHtml(step.tonic)} ${escapeHtml(modeName(step.mode))}${step.tempo ? ` · ${step.tempo} BPM` : ""}${step.fade === "memory" ? " · map hidden" : ""}${index === nextIndex && step.why ? ` · ${escapeHtml(String(step.why).replace(/,? map hidden$/, ""))}` : ""}</span></div>
          <button type="button" class="mini" data-today-step="${index}">${doneFlags[index] ? "Again" : "Go"}</button>
        </li>`).join("")}</ol>
      ${todayBoards}
      <details class="today-more"><summary>Every page</summary>
      <div class="today-grid">${PRACTICE_STEPS.map((step) => {
        const guide = PG.resolve({ view: step.view });
        const done = visited.includes(step.view);
        const upNext = !done && !nextMarked;
        if (upNext) nextMarked = true;
        return `<button class="today-card${done ? " done" : ""}" data-today-view="${step.view}"><i>${done ? "✓ " : ""}${escapeHtml(step.label)}</i><b>${escapeHtml(guide ? guide.purpose : step.label)}</b><p>${escapeHtml(step.detail)}</p></button>`;
      }).join("")}</div></details>`;
    root.querySelectorAll("[data-today-view]").forEach((button) => {
      button.onclick = () => setView(button.getAttribute("data-today-view"));
    });
    $("btnTodayStart").onclick = () => startTodayStep(nextIndex < 0 ? 0 : nextIndex);
    root.querySelectorAll("[data-today-step]").forEach((button) => { button.onclick = () => startTodayStep(Number(button.getAttribute("data-today-step"))); });
    root.querySelectorAll("[data-heat]").forEach((button) => {
      button.onclick = () => {
        const [tonic, mode] = button.getAttribute("data-heat").split("|");
        state.tonic = tonic;
        if (state.modeId !== mode) { state.modeId = mode; state.progId = M.PROGRESSIONS[mode][0].id; state.progStep = 0; }
        persistPreferences(); setView("picking");
      };
    });
    root.querySelectorAll("[data-due]").forEach((button) => {
      button.onclick = () => {
        const card = store.cards[button.getAttribute("data-due")];
        if (!card) return;
        stopPlay();
        state.tonic = card.tonic;
        if (state.modeId !== card.mode) { state.modeId = card.mode; state.progId = M.PROGRESSIONS[card.mode][0].id; state.progStep = 0; }
        selectPickingExercise(PK.byId(card.drill) ? card.drill : "scale-roads");
        if (card.ceiling) { state.bpm = Math.max(60, card.ceiling - 8); AU.setBpm(state.bpm); state.picking.ladder = null; }
        persistPreferences(); syncPersistentControls(); setView("picking");
      };
    });
  }

  // =========================== PROGRESS VIEW =============================
  function renderProgress() {
    const root = $("progressApp");
    if (!root || !PP) return;
    const active = PP.active();
    root.innerHTML = `
      <div class="progress-head"><h2>Profiles on this device</h2>
        <p>Separate instrument settings, ear scores, and coach history per player. Stored only in this browser, these are local profiles, not cloud accounts.</p></div>
      <div class="progress-list">${PP.list().map((profile) => {
        const colour = profile.progress.earColour, map = profile.progress.earMap, sing = profile.progress.singPitch;
        return `<div class="progress-card${profile.id === active.id ? " active" : ""}">
          <span class="player-avatar">${escapeHtml(profile.displayName.slice(0, 1).toUpperCase())}</span>
          <b>${escapeHtml(profile.displayName)}${profile.id === active.id ? " · active" : ""}</b>
          <small>${escapeHtml(instrumentShortName(profile.preferences.tuningId))} · last practice ${profile.progress.lastPracticedAt ? escapeHtml(String(profile.progress.lastPracticedAt).slice(0, 10)) : "–"}</small>
          <span class="progress-scores"><span><b>${colour.correct}/${colour.attempts}</b>colour</span><span><b>${map.correct}/${map.attempts}</b>map</span><span><b>${sing.correct}/${sing.attempts}</b>sing-back</span><span><b>${Math.max(colour.best, map.best, sing.best)}</b>best streak</span></span>
        </div>`;
      }).join("")}</div>`;
  }

  function renderChordReadout(symbol, badge, sub, notes, moveClass, foot) {
    const fnClass = { ii: "fn-ii", V: "fn-v", I: "fn-i" }[badge] || "fn-deg";
    let html = `<div class="ro-head">
      <span class="fn-badge ${fnClass}">${badge}</span>
      <span class="ro-symbol">${symbol}</span>
      <span class="ro-key">${sub}</span></div><div class="ro-notes">`;
    notes.slice().reverse().forEach((n, ri) => {
      const vi = notes.length - 1 - ri;
      const cls = moveClass ? moveClass[vi] : "held";
      html += `<div class="note-chip ${cls}" data-group="${n.colorGroup}">
        <span class="chip-role">${n.roleLabel}</span>
        <span class="chip-name">${n.name}</span>
        ${cls === "moved" ? '<span class="chip-tag">moved</span>' :
          cls === "held" ? '<span class="chip-tag held">held</span>' : ""}</div>`;
    });
    html += `</div><div class="ro-foot">${foot}</div>`;
    $("readout").innerHTML = html;
  }

  // ============================ playback =================================
  let pb = null;
  let playbackStartRequest = 0;
  let playbackLoading = false;
  // Prefer the bare roman function; degreeLabel is the display fallback and
  // scaleDegree last (it is numeric, "1"/"2", and must never win over romans).
  function functionTag(c) { return String((c && (c.fn || c.degreeLabel || c.scaleDegree)) || ""); }
  // Progression-bank chords own explicit 4-/8-bar phrase timing. The Changes
  // cycle has no such metadata and retains its user-controlled ii · V · I · I
  // fallback. Keeping the rule here makes visuals, bass motion, and transport
  // consult the same duration instead of guessing from a chord's name.
  function barsFor(c) {
    const declared = Number(c && c.durationBars);
    if (Number.isFinite(declared) && declared > 0) return Math.round(declared);
    return state.holdI && /^i$/i.test(functionTag(c)) ? 2 : 1;
  }
  function isTowardIi(c) { return /^ii(?![iv])/i.test(functionTag(c)); }

  // Skeleton mode: the documented first "playing the changes" exercise — one
  // whole note per chord, just the 3rd, until the guide-tone line is in the ear.
  function gymNotes(chord) {
    if (!state.gym.skeleton) return chord.notes;
    const third = chordTone(chord, "3") || chordTone(chord, "b3");
    return third ? [third] : chord.notes.slice(0, 1);
  }

  // Taximi bridge: instead of pivoting, the band stops, a drone sounds on the
  // NEXT key's tonic, and the player re-centers with a free, unmetered phrase
  // — the documented kompania device — then the cycle resumes in the new key.
  function cancelTaximiBridge() {
    if (!state.gym.bridging) return;
    if (state.gym.bridgeTimer) clearInterval(state.gym.bridgeTimer);
    state.gym.bridgeTimer = null;
    state.gym.bridging = false;
    const button = $("btnTaximiBridge");
    if (button) button.textContent = "Taximi bridge";
  }

  // A tonic drone: root + fifth + octave, low register, re-struck gently so
  // it sustains under an unmetered phrase. Returns the interval id.
  function startDrone(tonicPc) {
    let bottom = 36 + tonicPc;
    if (bottom < 38) bottom += 12;
    const notes = [bottom, bottom + 7, bottom + 12].map((midi) => ({ freq: 440 * Math.pow(2, (midi - 69) / 12) }));
    const strike = () => AU.playChord(notes, "block", undefined, chordReferenceVoice(), 6);
    strike();
    return setInterval(strike, 5000);
  }

  function taximiBridge() {
    if (state.gym.bridging) {
      cancelTaximiBridge();
      AU.stopAll();
      const pair = sequenceFor("pivot", state.index);
      setCycleIndex(pair[1]);
      startPlay();
      return;
    }
    stopPlay();
    AU.ensure();
    const pair = sequenceFor("pivot", state.index);
    const newIi = cycle[pair[1]];
    const tonicPc = (newIi.rootPc + 10) % 12;
    state.gym.bridging = true;
    state.gym.bridgeTimer = startDrone(tonicPc);
    const button = $("btnTaximiBridge");
    if (button) button.textContent = "Resume the band ▶";
    const banner = $("pivotBanner");
    banner.innerHTML = `Taximi bridge: drone on <b>${escapeHtml(newIi.key)}</b>. Set the new dromos with a free phrase, no meter, no count, then bring the band back in.`;
    banner.classList.add("show");
  }

  function syncGymControls() {
    document.querySelectorAll("[data-gym-keys]").forEach((button) =>
      button.classList.toggle("active", +button.getAttribute("data-gym-keys") === state.gym.keys));
    if ($("tglGymSkeleton")) $("tglGymSkeleton").checked = state.gym.skeleton;
    const progressionWorkout = state.cycleComping.focus === "chords";
    if ($("gymNote")) $("gymNote").textContent = progressionWorkout
      ? "Roman numerals stay fixed while the key moves by fourths, a practice route from the selected bank, not a claim that performances modulate this way."
      : "Each key drops a whole step (old I becomes the next ii), a voice-leading gym, not folklore; Greek bands usually re-center with a taximi or a relative move.";
    if ($("btnTaximiBridge")) $("btnTaximiBridge").classList.toggle("hidden", progressionWorkout);
  }

  // Taximi capstone drone (Solo lab step 5): unmetered, tonic of the current
  // dromos, held until the player stops it.
  let soloDroneTimer = null;
  function cancelSoloDrone() {
    if (!soloDroneTimer) return;
    clearInterval(soloDroneTimer);
    soloDroneTimer = null;
    const button = $("btnTaximiDrone");
    if (button) button.textContent = "▶ Drone on the tonic";
  }

  // The strips render one chip per BAR (a held tonic gets a second "hold"
  // chip), so the moving highlight can show ii · V · I · I literally.
  function markHeldBar(index) {
    document.querySelectorAll("[data-held-for]").forEach((el) => {
      el.classList.toggle("held-sounding", +el.getAttribute("data-held-for") === index);
    });
  }

  function updateProgStripCursor() {
    markHeldBar(-1);
    document.querySelectorAll("#progStrip [data-step]").forEach((el) => {
      const on = +el.getAttribute("data-step") === state.progStep;
      el.classList.toggle("active", on);
      // The hold tail belongs to the same chip, so the pair carries the
      // outline; only ONE element per sounding chord ever reads as selected.
      if (el.parentElement) el.parentElement.classList.toggle("on", on);
    });
    document.querySelectorAll(".solo-progression-roadmap [data-solo-step]").forEach((el) => {
      el.classList.toggle("active", +el.getAttribute("data-solo-step") === state.progStep);
    });
  }

  // "Five of two": on beat 3 of the phrase's final bar, sound the dominant of
  // the upcoming ii (A7 -> Dm7 in C). A pickup, not a new harmony lane.
  function schedulePickup(nextChord, barStart) {
    if (!state.pickupV2 || !nextChord || !isTowardIi(nextChord)) return;
    const iiRoot = rootPcOf(nextChord);
    if (iiRoot == null) return;
    const rootPc = (iiRoot + 7) % 12;
    let bottom = 48 + rootPc;                 // keep the pickup mid-register
    while (bottom < 50) bottom += 12;
    const notes = [0, 4, 7, 10].map((off) => ({ freq: 440 * Math.pow(2, ((bottom + off) - 69) / 12) }));
    // Ring for roughly the remaining two beats so the pickup leads into the
    // next downbeat without sustaining over the new ii chord.
    AU.playChord(notes, "block", barStart + 2 * (60 / state.bpm), chordReferenceVoice(), Math.min(1.4, 2 * (60 / state.bpm)));
  }

  async function startPlay() {
    const request = ++playbackStartRequest;
    cancelTaximiBridge();
    cancelSoloDrone();
    AU.ensure();
    if (chordReferenceVoice() === "studio" && AU.studioStatus() !== "ready") {
      playbackLoading = true;
      setPlayingUI(true, "■ Stop loading");
      await AU.prepareStudioPiano();
      if (request !== playbackStartRequest) return;
      playbackLoading = false;
    }
    const pulse = currentPulse();
    if (state.view === "cycle" && state.cycleComping.focus === "chords") {
      const chords = cycleCompingEntries().map((entry) => entry.chord);
      pb = { kind: "comping", chords, len: chords.length, pos: state.cycleComping.step, barsLeft: 0, started: false };
    } else if (state.view === "cycle") {
      const seq = gymSequence(state.index);
      pb = { kind: "cycle", seq, pos: Math.max(0, seq.indexOf(state.index)), barsLeft: 0, started: false };
    } else if (state.view === "triads") {
      const { chords } = currentProgression();
      pb = { kind: "triads", len: chords.length, pos: state.triads.step, barsLeft: 0, started: false };
    } else if (state.view === "prog" || state.view === "solo") {
      const { chords } = currentProgression();
      pb = { kind: "prog", len: chords.length, pos: state.progStep, barsLeft: 0, started: false };
    } else {
      return;
    }

    AU.startTransport({
      bpm: state.bpm, beatsPerBar: pulse.beats.length, pulse: pulse.beats,
      groove: state.groove, metronome: state.metronome, strumStyle: state.strumStyle,
      onStop: () => setPlayingUI(false),
      onBar: (bar, when, now) => {
        const delay = Math.max(0, (when - now) * 1000);
        if (pb.kind === "cycle") {
          if (pb.barsLeft > 0) {
            pb.barsLeft--;
            setTimeout(animateChangeGuide, delay);
            if (pb.barsLeft === 0 && !state.gym.skeleton) schedulePickup(cycle[pb.seq[(pb.pos + 1) % pb.seq.length]], when);
            // Held bars still comp: the pulse stays solid through the long tonic.
            const held = cycle[pb.seq[pb.pos]];
            return { hold: true, notes: gymNotes(held), referenceVoice: chordReferenceVoice() };
          }
          if (pb.started) {
            const next = pb.pos + 1;
            if (next >= pb.seq.length && !state.loop) return null;
            pb.pos = next % pb.seq.length;
          }
          pb.started = true;
          const idx = pb.seq[pb.pos];
          const chord = cycle[idx];
          pb.barsLeft = barsFor(chord) - 1;
          setTimeout(() => setCycleIndex(idx), delay);
          const nextIndex = pb.seq[(pb.pos + 1) % pb.seq.length];
          const nextChord = cycle[nextIndex] || chord;
          if (pb.barsLeft === 0 && !state.gym.skeleton) schedulePickup(nextChord, when);
          return { notes: gymNotes(chord), referenceVoice: chordReferenceVoice(), bass: { rootPc: rootPcOf(chord), nextRootPc: rootPcOf(nextChord) } };
        }
        // progression playback
        if (pb.barsLeft > 0) {
          pb.barsLeft--;
          setTimeout(animateChangeGuide, delay);
          const heldPos = pb.pos;
          setTimeout(() => markHeldBar(heldPos), delay);
          const heldChords = pb.kind === "comping" ? pb.chords : currentProgression().chords;
          if (pb.barsLeft === 0) {
            schedulePickup(heldChords[(pb.pos + 1) % heldChords.length], when);
          }
          // Held bars still comp: the pulse stays solid through the long tonic.
          const held = heldChords[pb.pos];
          return { hold: true, notes: held ? held.notes : null, referenceVoice: chordReferenceVoice() };
        }
        if (pb.started) {
          const next = pb.pos + 1;
          if (next >= pb.len && !state.loop) return null;
          pb.pos = next % pb.len;
        }
        pb.started = true;
        const chords = pb.kind === "comping" ? pb.chords : currentProgression().chords;
        const c = chords[pb.pos];
        const nextChord = chords[(pb.pos + 1) % chords.length] || c;
        setTimeout(() => {
          if (pb.kind === "comping") {
            state.cycleComping.step = pb.pos;
            state.cycleComping.voicingIndex = 0;
            renderCycle();
          } else if (pb.kind === "triads") {
            state.triads.step = pb.pos;
            renderTriads();
          } else {
            markProgMoved();
            state.progStep = pb.pos;
            state.solo.matrixBeat = 0;
            state.view === "solo" ? renderSoloSection() : renderProg();
            updateProgStripCursor();
          }
        }, delay);
        pb.barsLeft = barsFor(c) - 1;
        if (pb.barsLeft === 0) schedulePickup(nextChord, when);
        return { notes: c.notes, referenceVoice: chordReferenceVoice(), bass: { rootPc: rootPcOf(c), nextRootPc: rootPcOf(nextChord) } };
      },
      onBeat: (bar, beatInBar, pulseBeat, event, when, now) => {
        const delay = Math.max(0, (when - now) * 1000);
        setTimeout(() => beatPulse(!!(pulseBeat && pulseBeat.first)), delay);
        if (state.view === "triads") {
          setTimeout(() => updateCompPulse(beatInBar), delay);
          return;
        }
        if (state.view !== "solo" || state.solo.section !== "targets") return;
        setTimeout(() => {
          if (state.view === "solo" && state.solo.section === "targets") updateSoloMatrixJourney(beatInBar);
        }, delay);
      }
    });
    setPlayingUI(true);
  }

  function stopPlay() {
    playbackStartRequest++; melodyPlaybackRequest++; tacticalPlaybackRequest++; playbackLoading = false;
    pickingRunToken++;
    finishTake();
    state.picking.playing = false; state.picking.pathIndex = null; state.picking.runIndex = null; state.picking.activeSegment = null;
    AU.stopAll(); setPlayingUI(false);
  }
  // Keep the screen on while something plays: with an instrument in both
  // hands nobody can tap the glass to stop it dimming. Inside the iPad app
  // the native shell holds the screen; in a browser the Wake Lock does.
  const nativeShell = (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.dromos) || null;
  function tellNative(message) {
    if (!nativeShell) return false;
    try { nativeShell.postMessage(message); return true; } catch (error) { return false; }
  }
  let wakeLock = null, wakeWanted = false;
  async function keepAwake(on) {
    wakeWanted = !!on;
    if (tellNative({ type: "keepAwake", on: wakeWanted })) return;
    try {
      if (wakeWanted && !wakeLock && navigator.wakeLock && document.visibilityState === "visible") {
        const lock = await navigator.wakeLock.request("screen");
        lock.addEventListener("release", () => { if (wakeLock === lock) wakeLock = null; });
        wakeLock = lock;
        if (!wakeWanted) { wakeLock = null; lock.release(); }
      } else if (!wakeWanted && wakeLock) {
        const lock = wakeLock;
        wakeLock = null;
        await lock.release();
      }
    } catch (error) { wakeLock = null; }
  }
  // The browser drops the lock when the tab is hidden; take it back on return.
  document.addEventListener("visibilitychange", () => { if (wakeWanted && document.visibilityState === "visible") keepAwake(true); });

  function setPlayingUI(p, label) {
    bankPracticeTime(p);
    keepAwake(p);
    const text = label || (p ? "⏸ Pause" : "▶ Play");
    document.body.classList.toggle("is-playing", p);
    const b = $("btnPlay");
    b.textContent = text;
    b.classList.toggle("playing", p);
    // Starting and stopping FEEL like actions: a spring tick on the morph.
    b.classList.remove("tick"); void b.offsetWidth; b.classList.add("tick");
    // Comp keeps its own Play next to the skeleton it starts; it mirrors the
    // transport rather than owning a second playback state.
    const comp = $("btnCompPlay");
    if (comp) {
      comp.textContent = text;
      comp.classList.toggle("playing", p);
      comp.classList.remove("tick"); void comp.offsetWidth; comp.classList.add("tick");
    }
    if (!p && state.view === "triads") resetCompPulse();
  }

  // Interaction canon §2: while anything plays, the interface pulses on the
  // beat. Class-retriggered CSS animation, scheduled to the audio clock,
  // gated by motionOK() so reduced motion stays still.
  function beatPulse(strong, targets) {
    if (!motionOK()) return;
    (targets || [$("btnPlay"), document.querySelector(".roadmap-chord.now")]).forEach((el) => {
      if (!el) return;
      el.classList.remove("on-pulse", "on-pulse-strong");
      void el.offsetWidth;
      el.classList.add(strong ? "on-pulse-strong" : "on-pulse");
    });
  }
  // ---- Foot pedal (FR-93) ----
  // A page-turner pedal is a two-key keyboard. On Picking, with the setting
  // on: right pedal starts the drill, then marks each loop clean; left pedal
  // marks a loop missed; holding either pedal stops. The tap is read on
  // release, so a hold never scores a loop on its way to Stop.
  const PEDAL_KEYS = { PageDown: "right", ArrowDown: "right", PageUp: "left", ArrowUp: "left" };
  const PEDAL_HOLD_MS = 650;
  let pedalDown = null;
  function pedalSide(event) {
    if (!state.pedal || state.view !== "picking" || event.metaKey || event.ctrlKey || event.altKey) return "";
    const target = event.target;
    if (target && (target.tagName === "TEXTAREA" || target.tagName === "SELECT" || (target.tagName === "INPUT" && /^(text|number|search)$/.test(target.type)))) return "";
    return PEDAL_KEYS[event.code] || "";
  }
  function pedalKeyDown(event) {
    const side = pedalSide(event);
    if (!side) return false;
    event.preventDefault();
    if (event.repeat || pedalDown) return true;
    if (!state.picking.playing) {
      // Start on the press itself: it is the gesture that lets audio begin.
      pedalDown = { side, used: true, timer: 0 };
      if (side === "right") readyPracticeAudio(pickingReferenceVoice()).then((ready) => { if (ready && !state.picking.playing) togglePlay(); });
      return true;
    }
    pedalDown = { side, used: false, timer: setTimeout(() => {
      if (!pedalDown) return;
      pedalDown.used = true;
      if (state.picking.playing) { stopPlay(); renderPickingLab(); }
    }, PEDAL_HOLD_MS) };
    return true;
  }
  function pedalKeyUp(event) {
    if (!pedalDown || PEDAL_KEYS[event.code] !== pedalDown.side) return;
    const press = pedalDown;
    pedalDown = null;
    clearTimeout(press.timer);
    if (press.used || !state.picking.playing) return;
    press.side === "right" ? logPickingPass() : missPickingPass();
  }

  function togglePlay() {
    if (state.view === "picking") { state.picking.playing ? (stopPlay(), renderPickingLab()) : playPickingExercise(); return; }
    AU.isPlaying() || playbackLoading ? stopPlay() : startPlay();
  }

  function auditionCurrent(style) {
    AU.ensure();
    if (state.view === "cycle") {
      if (state.cycleComping.focus === "chords") {
        const chord = cycleCompingEntries()[state.cycleComping.step]?.chord;
        if (!chord) return;
        AU.playChord(chord.notes, style || state.strumStyle, undefined, chordReferenceVoice());
      } else {
        const shape = cycleTriadPath()[state.index];
        if (shape) AU.playChord(shapeAudioNotes(shape), style || state.strumStyle, undefined, chordReferenceVoice());
      }
    }
    else if (state.view === "chordmap") auditionChordMap(style);
    else if (state.view === "picking") playPickingExercise();
    else if (state.view === "prog" || state.view === "solo") auditionProg();
    else if (state.view === "triads") auditionTriad();
  }

  // ============================== views ==================================
  const VIEW_CHROME = {
    cycle: { transport: true, journey: true, readout: true, split: true },
    prog: { transport: true, journey: true, readout: true, split: true },
    triads: { transport: true, journey: true, readout: true, split: true },
    solo: { transport: true, journey: true, readout: true, split: true },
    chordmap: { transport: false, journey: true, readout: true, split: true },
    songs: { transport: false, journey: false, readout: false, split: false },
    // Examples plays only its own note path: no transport, no chord inspector
    // (it kept whatever the previous view left in it) and no empty journey band.
    examples: { transport: false, journey: false, readout: false, split: false },
    picking: { transport: false, journey: true, readout: true, split: true },
    // Styles has no transport and no stepper. Space and the arrows must stay
    // with the page's own controls (Space activates the focused pulse card),
    // and the hint says what the keyboard actually does here instead of
    // promising playback the page cannot start.
    styles: {
      transport: false, journey: false, readout: false, split: false,
      space: false, arrows: false,
      hint: "Choose a pulse map · number keys jump between practice areas"
    },
    // The Fretboard page draws its own neck and plays only on a tap the player
    // switches on: no transport, and Space and the arrows stay with its controls.
    explore: {
      transport: false, journey: false, readout: false, split: false,
      space: false, arrows: false,
      hint: "Tab to the note row and press a note to add or remove it · Set root, then a note, moves the root"
    },
    // The Chords page plays only when asked (Strum, Arpeggiate, a tapped box):
    // no transport; its own keys step the grips and strum.
    chords: {
      transport: false, journey: false, readout: false, split: false,
      space: false, arrows: false,
      hint: "1 to 7 pick a degree · ← → step through the grips up the neck · ↑ ↓ change the bass note · Enter or Space strums"
    }
  };

  function motionOK() {
    return !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function setView(v) {
    // Same-document view transition (Baseline 2025): the stage and the
    // transport carry view-transition-names, so the two persistent objects
    // morph between views instead of teleporting. Fallback: instant swap.
    if (document.startViewTransition && motionOK() && !document.hidden && state.view && state.view !== v) {
      // A rapid second switch aborts the running transition - expected, and
      // the DOM swap still happens; swallow the abort so it never logs.
      const transition = document.startViewTransition(() => applyView(v));
      // A rotation or resize mid-change aborts the animation, never the view.
      transition.ready.catch(() => {});
      transition.updateCallbackDone.catch(() => {});
      transition.finished.catch(() => {});
      return;
    }
    applyView(v);
  }

  function applyView(v) {
    if (v === "lab") v = "solo";   // compatibility with bookmarks from the first version
    if (state.view === "video" && v !== "video" && V) V.destroy();
    if (v !== "explore" && EX) EX.hide();
    if (v !== "chords" && CX) CX.hide();
    stopPitchListening({ record: false, quiet: true });
    stopPlay();
    cancelTaximiBridge();
    cancelSoloDrone();
    state.view = v;
    persistPreferences();
    recordTodayVisit(v);
    document.body.setAttribute("data-view", v);
    // One table, four chrome channels. Hand-kept per-view CSS lists rotted
    // (Songs and Examples showed live-looking dead transports; Triads told
    // players to press a Play the CSS had hidden).
    const chrome = VIEW_CHROME[v] || { transport: false, journey: false, readout: false, split: false };
    document.body.classList.toggle("chrome-no-transport", !chrome.transport);
    document.body.classList.toggle("chrome-no-journey", !chrome.journey);
    document.body.classList.toggle("chrome-no-readout", !chrome.readout);
    document.body.classList.toggle("chrome-single", !chrome.split);
    document.body.setAttribute("data-solo-section", state.solo.section);
    $("btnPrev").disabled = v === "examples"; $("btnNext").disabled = v === "examples";
    $("btnPlay").disabled = v === "examples";
    $("btnPlay").title = v === "examples" ? "Use Hear the note path inside the selected example" : "Play / Pause (Space)";
    document.querySelectorAll("[data-view]").forEach((b) =>
      b.classList.toggle("active", b.getAttribute("data-view") === v));
    const nav = VIEW_NAV[v] || "harmony";
    document.body.setAttribute("data-nav", nav);
    document.querySelectorAll("[data-nav]").forEach((b) =>
      b.classList.toggle("active", b.getAttribute("data-nav") === nav));
    // The rail lists sub-views by name, so a group's default item is only
    // active on its own view, never alongside the sub-view's item.
    const railViews = new Set(Array.from(document.querySelectorAll(".nav-group-items [data-view]")).map((b) => b.getAttribute("data-view")));
    document.querySelectorAll(".app-nav [data-nav]").forEach((b) => {
      const navId = b.getAttribute("data-nav");
      b.classList.toggle("active", navId === nav && !(railViews.has(v) && NAV_DEFAULT_VIEW[navId] !== v));
    });
    document.querySelectorAll(".nav-group").forEach((group) => group.classList.toggle("has-active", !!group.querySelector(".active")));
    if ($("harmonyTabs")) $("harmonyTabs").classList.toggle("hidden", nav !== "harmony");
    if ($("repertoireTabs")) $("repertoireTabs").classList.toggle("hidden", nav !== "repertoire");
    if ($("learnTabs")) $("learnTabs").classList.toggle("hidden", nav !== "learn");
    syncHarmonyTabs();
    ["panelToday", "panelExplore", "panelChords", "panelCycle", "panelProg", "panelChordMap", "panelEar", "panelMelody", "panelLab", "panelPicking", "panelTriads", "panelSolo", "panelVideo", "panelStyles", "panelExamples", "panelSongs", "panelAnalyze", "panelConcepts", "panelCoach", "panelProgress"].forEach((id) => $(id).classList.add("hidden"));
    $("stage").classList.toggle("hidden", v === "explore" || v === "chords" || v === "ear" || v === "melody" || v === "video" || v === "styles" || v === "examples" || v === "analyze" || v === "concepts" || v === "coach" || v === "today" || v === "progress" || v === "songs");
    $("scaleStrip").classList.toggle("hidden", v !== "prog");
    $("progStrip").classList.toggle("hidden", v !== "prog");
    $("triadStrip").classList.toggle("hidden", v !== "triads");
    $("changeGuide").classList.toggle("hidden", v !== "cycle");
    $("neckCue").classList.toggle("hidden", v !== "cycle" && v !== "prog");
    $("cycleRoadmap").classList.toggle("hidden", v !== "cycle");
    $("pickingSetup").classList.toggle("hidden", v !== "picking");
    $("pickingScore").classList.toggle("hidden", v !== "picking");
    if (v !== "picking") { stopTakePlayback(); renderTakes(); }
    $("pickingStatus").classList.toggle("hidden", v !== "picking");
    if (v === "cycle") { $("panelCycle").classList.remove("hidden"); renderCycle(); }
    else if (v === "explore") { $("panelExplore").classList.remove("hidden"); if (EX) EX.show(); }
    else if (v === "chords") { $("panelChords").classList.remove("hidden"); if (CX) CX.show(); }
    else if (v === "prog") { $("panelProg").classList.remove("hidden"); syncProgControls(); renderProg(); }
    else if (v === "chordmap") { $("panelChordMap").classList.remove("hidden"); renderChordMap(); }
    else if (v === "triads") { $("panelTriads").classList.remove("hidden"); syncTriadControls(); renderTriads(); }
    else if (v === "solo") { $("panelSolo").classList.remove("hidden"); setSoloSection(state.solo.section); }
    else if (v === "picking") { $("panelPicking").classList.remove("hidden"); renderPickingLab(); }
    else if (v === "melody") { $("panelMelody").classList.remove("hidden"); renderMelodyLab(); }
    else if (v === "video") { $("panelVideo").classList.remove("hidden"); if (V) V.render(); }
    else if (v === "styles") { $("panelStyles").classList.remove("hidden"); renderStyles(); }
    else if (v === "examples") { $("panelExamples").classList.remove("hidden"); renderTacticalExamples(); }
    else if (v === "songs") { $("panelSongs").classList.remove("hidden"); renderSongs(); }
    else if (v === "analyze") { $("panelAnalyze").classList.remove("hidden"); syncAnalysisControls(); renderAnalyzer(); }
    else if (v === "concepts") { $("panelConcepts").classList.remove("hidden"); renderConcepts(); }
    else if (v === "coach") { $("panelCoach").classList.remove("hidden"); C.render(); }
    else if (v === "today") { $("panelToday").classList.remove("hidden"); renderToday(); }
    else if (v === "progress") { $("panelProgress").classList.remove("hidden"); renderProgress(); }
    else { $("panelEar").classList.remove("hidden"); setEarDrill(state.ear.drill); }
    // renderCycle rightfully decides whether the pivot explanation is visible;
    // no other practice area should inherit that explanation from a prior view.
    if (v !== "cycle") $("pivotBanner").classList.remove("show");
    // Solo renders its own stage strip via setSoloSection above; every other
    // view only needs the strip cleared (chordmap manages stageLayers itself).
    if (v !== "solo") renderSoloLayerChips();
    renderPageGuide();
    renderContextBar();
    // The view table owns the keyboard promise; pages without one keep the
    // legacy chain until their own PR derives it.
    $("keyboardHint").textContent = chrome.hint || (v === "melody"
      ? "Space replays the note · choose one degree · Check builds the harmony map"
      : v === "ear"
        ? "Space starts or replays the question · answers stay editable until Check + reveal"
        : v === "examples"
          ? "Choose an example · Hear previews pitch only · Stop clears every sound"
          : v === "picking"
            ? "Space plays or stops · ← → changes exercise · tap any event to inspect it"
          : v === "analyze"
            ? "Type chords, then Analyze · number keys still switch practice areas"
            : v === "songs"
              ? "Read the chart · switch tabs for the lyric sheet · number keys jump between practice areas"
            : v === "video"
              ? "Choose a lesson · Set A and Set B mark the loop · number keys switch practice areas"
              : "Space plays · ← → steps · number keys follow the navigation");
    // Each primary destination is a new lesson, not another state of the old
    // page. Opening at the previous page's scroll depth hides the premise and
    // setup—especially on iPad—so always begin at the top.
    window.scrollTo(0, 0);
    if (v === "concepts" && teachersTopic && teachersUi) teachersUi.showTopic(teachersTopic);
    else if (v === "concepts" && teachersMine && teachersUi) teachersUi.showMine();
    teachersTopic = null;
    teachersMine = false;
    if (focusAfterView) { const ids = focusAfterView; focusAfterView = null; focusFirst(ids); }
    if (C) C.trackView(v, coachContext());
  }

  // The Fretboard page reaches the app only through this host: one instrument
  // (the top-bar select), one key (state.tonic) and the active profile's store.
  function explorerHost() {
    return {
      tunings: () => window.Tuning.TUNINGS,
      tuning: () => window.Tuning.current(),
      setTuning: (id) => {
        const select = $("tuningSel");
        if (!select || select.value === id || !window.Tuning.TUNINGS.some((item) => item.id === id)) return;
        select.value = id;
        select.dispatchEvent(new Event("change"));
      },
      tonicPc: () => { const index = M.TONICS.indexOf(state.tonic); return index >= 0 ? index : null; },
      setTonicPc: (pc) => {
        const name = M.TONICS[((pc % 12) + 12) % 12];
        if (name === state.tonic) return;
        state.tonic = name; state.progStep = 0;
        persistPreferences();
      },
      profileId: () => (PP ? PP.active().id : null),
      lefty: () => state.lefty,
      setLefty: (on) => {
        state.lefty = !!on;
        if ($("tglLefty")) $("tglLefty").checked = state.lefty;
        persistPreferences();
      },
      load: () => (PP ? PP.active().preferences.explore : null),
      save: (value) => { if (PP) PP.updatePreferences({ explore: value }); },
      audio: AU,
      // The Shapes action on a chord card opens the Chords page on that chord.
      openChords: (spec) => { if (CX) { CX.open(spec); focusAfterView = ["chordsScaleBtn", "chordsTitle"]; setView("chords"); } },
      // The chord charts under the neck read the Chords page's options (depth,
      // fingering, reach); the depth is one setting for both pages.
      chordPrefs: () => (window.ChordsModel && PP ? window.ChordsModel.cleanPrefs(PP.active().preferences.chords) : null),
      setChordDepth: (depth) => {
        const CM = window.ChordsModel;
        if (!CM || !PP || CM.DEPTHS.indexOf(depth) < 0) return;
        const prefs = CM.cleanPrefs(PP.active().preferences.chords);
        if (prefs.depth !== depth) PP.updatePreferences({ chords: Object.assign(prefs, { depth }) });
      }
    };
  }

  // The Chords page reaches the app only through this host: the instrument,
  // handedness, the profile's store, the audio engine, and the Fretboard
  // page's current scale (for "Chords in D Rast").
  function chordsHost() {
    const base = explorerHost();
    return {
      openTopic: openTeachersTopic,
      tunings: base.tunings,
      tuning: base.tuning,
      setTuning: base.setTuning,
      profileId: base.profileId,
      lefty: base.lefty,
      setLefty: base.setLefty,
      load: () => (PP ? PP.active().preferences.chords : null),
      save: (value) => { if (PP) PP.updatePreferences({ chords: value }); },
      audio: AU,
      scale: () => {
        const XM = window.ExplorerModel;
        if (!XM || !PP) return null;
        const board = XM.cleanPrefs(PP.active().preferences.explore);
        const tonic = base.tonicPc();
        // The Fretboard page follows the app's key; so does its scale here.
        if (Number.isInteger(tonic) && board.offsets.length) board.root = tonic;
        const described = XM.describe(board);
        if (described.empty) return null;
        const entry = described.entry && !described.entry.mine ? described.entry : null;
        return {
          rootPc: board.root, acc: board.acc, offsets: board.offsets.slice(), name: described.name, base: entry ? entry.id : "",
          id: described.entry ? described.entry.id : "", greek: described.greek || ""
        };
      },
      // One key and one scale across the app: the Chords page writes the
      // app's key and the Fretboard page's scale, never a copy of its own.
      setKey: (pc) => {
        const XM = window.ExplorerModel;
        const p = ((pc % 12) + 12) % 12;
        if (XM && PP) {
          const board = XM.cleanPrefs(PP.active().preferences.explore);
          if (board.offsets.length) PP.updatePreferences({ explore: XM.autoSpell(XM.setKey(board, p)) });
        }
        base.setTonicPc(p);
      },
      setScale: (id) => {
        const XM = window.ExplorerModel;
        if (!XM || !PP || typeof id !== "string") return false;
        const board = XM.cleanPrefs(PP.active().preferences.explore);
        const tonic = base.tonicPc();
        if (Number.isInteger(tonic)) board.root = tonic;
        const next = XM.chooseScale(board, id);
        if (next === board) return false;
        PP.updatePreferences({ explore: XM.autoSpell(next) });
        return true;
      },
      setScaleAcc: (acc) => {
        const XM = window.ExplorerModel;
        if (!XM || !PP) return;
        const board = XM.cleanPrefs(PP.active().preferences.explore);
        PP.updatePreferences({ explore: Object.assign(board, { acc: acc === "sharp" ? "sharp" : "flat" }) });
      },
      savedScales: () => {
        const XM = window.ExplorerModel;
        return XM && PP ? XM.cleanPrefs(PP.active().preferences.explore).saved : [];
      },
      // The scale picker's lens and recents: one per profile, shared with the
      // Fretboard page, kept with its board.
      pickerPrefs: () => {
        const XM = window.ExplorerModel;
        if (!XM || !PP) return null;
        const board = XM.cleanPrefs(PP.active().preferences.explore);
        return { lens: board.lens, recent: board.recent };
      },
      setPickerPrefs: (p) => {
        const XM = window.ExplorerModel;
        if (!XM || !PP || !p) return;
        const board = XM.cleanPrefs(PP.active().preferences.explore);
        PP.updatePreferences({ explore: XM.cleanPrefs(Object.assign(board, { lens: p.lens, recent: p.recent })) });
      },
      // The scale sheet open or closed: one choice per profile, kept with the Fretboard page's board.
      sheetOpen: () => {
        const XM = window.ExplorerModel;
        return XM && PP ? XM.cleanPrefs(PP.active().preferences.explore).sheet : null;
      },
      setSheetOpen: (open) => {
        const XM = window.ExplorerModel;
        if (!XM || !PP) return;
        const board = XM.cleanPrefs(PP.active().preferences.explore);
        PP.updatePreferences({ explore: XM.cleanPrefs(Object.assign(board, { sheet: !!open })) });
      },
      openFretboard: () => setView("explore")
    };
  }

  // ============================= wiring ==================================
  function wire() {
    if (EX) EX.mount(explorerHost());
    if (CX) CX.mount(chordsHost());
    // Research a note: the Coach's session, the instrument's name and the scale names.
    if (window.NoteResearch) window.NoteResearch.configure({ token: () => (C && C.sessionToken ? C.sessionToken() : ""), instrument: () => window.Tuning.current().name, nameOf: noteScaleName });
    // The page guide names Research only once the service answers that it is set up (or a draft is kept).
    window.addEventListener("dromos:research", (event) => {
      const d = event.detail || {};
      const guide = $("pageGuide");
      if ((d.outcome === "available" || d.outcome === "saved") && guide && !guide.querySelector("details[open]")) renderPageGuide();
    });
    if (SH && $("conceptTeachers")) teachersUi = SH.teachers({ root: $("conceptTeachers"), openScale: openScaleOnFretboard, nameOf: noteScaleName });
    if (typeof MutationObserver !== "undefined" && svg()) {
      new MutationObserver(queueNeckLegend).observe(svg(), { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "data-target-role"] });
    }
    document.querySelectorAll("[data-view]").forEach((b) =>
      b.onclick = () => setView(b.getAttribute("data-view")));

    document.querySelectorAll("[data-nav]").forEach((b) =>
      b.onclick = () => setView(NAV_DEFAULT_VIEW[b.getAttribute("data-nav")] || "cycle"));

    document.querySelectorAll("[data-harmony-mode]").forEach((el) => el.onclick = () => {
      const wasPlaying = AU.isPlaying();
      stopPlay();
      state.cycleMode = el.getAttribute("data-harmony-mode");
      persistPreferences();
      if (state.view !== "cycle") setView("cycle");
      else renderCycle();
      syncHarmonyTabs();
      if (wasPlaying) startPlay();
    });

    document.querySelectorAll("[data-chord-map-depth]").forEach((button) => button.onclick = () => {
      stopPlay();
      state.chordMap.depth = button.getAttribute("data-chord-map-depth") === "seventh" ? "seventh" : "triad";
      state.chordMap.targetIndex = 1;
      state.chordMap.shapeIndex = 0;
      renderChordMap();
      auditionChordMap("strum");
    });
    $("btnMatrixStop").onclick = stopPlay;

    $("melodyTonicSel").onchange = (event) => {
      stopPitchListening({ record: false, quiet: true }); stopPlay(); state.tonic = event.target.value;
      state.melody.prompt = null; state.melody.guess = null; state.melody.revealed = false;
      state.melody.message = `Known home changed to ${state.tonic}. Hear it, then start a new note.`;
      persistPreferences(); renderMelodyLab(); renderPageGuide();
    };
    document.querySelectorAll("[data-melody-mode]").forEach((button) => button.onclick = () => {
      stopPitchListening({ record: false, quiet: true }); stopPlay(); state.modeId = button.getAttribute("data-melody-mode");
      state.progId = M.PROGRESSIONS[state.modeId][0].id;
      state.melody.prompt = null; state.melody.guess = null; state.melody.revealed = false;
      state.melody.message = `${M.MODES[state.modeId].name} selected. Re-hear the home before the next note.`;
      persistPreferences(); renderMelodyLab(); renderPageGuide();
    });
    document.querySelectorAll("[data-melody-depth]").forEach((button) => button.onclick = () => {
      stopPitchListening({ record: false, quiet: true }); stopPlay(); state.melody.depth = button.getAttribute("data-melody-depth") === "seventh" ? "seventh" : "triad";
      if (state.melody.prompt) {
        const degreeIndex = state.melody.prompt.degreeIndex;
        state.melody.prompt = melodyPromptFor(degreeIndex);
        state.melody.selectedDegree = state.melody.revealed ? state.melody.prompt.candidates[0].chord.degreeIndex : null;
        state.melody.selectedSuccessor = 0;
      }
      state.melody.message = state.melody.depth === "seventh"
        ? "7ths add one more lawful chord colour; the heard note itself has not changed."
        : "Triads restore the three-note foundation; the heard note itself has not changed.";
      renderMelodyLab();
    });
    $("btnMelodyHome").onclick = () => playMelodyPrompt(true);
    $("btnMelodyNew").onclick = newMelodyQuestion;
    $("btnMelodyReplay").onclick = () => playMelodyPrompt(false);
    $("btnMelodyHint").onclick = hintMelodyQuestion;
    $("btnMelodyCheck").onclick = checkMelodyQuestion;
    $("btnMelodyStop").onclick = () => {
      stopPitchListening({ record: false, quiet: true }); stopPlay(); $("melodyAudioStatus").textContent = "Stopped · your answer and harmony map stay in place";
    };
    // The sing trainer lives inside the "More" fold. A microphone must never
    // keep running behind a closed disclosure.
    $("melodyMore").ontoggle = () => {
      const sing = state.melody.sing;
      if (!$("melodyMore").open && (sing.listening || sing.requesting)) stopPitchListening({ record: true });
    };
    $("btnSingTarget").onclick = playSingTarget;
    $("btnSingStart").onclick = startPitchListening;
    $("btnSingStop").onclick = () => stopPitchListening({ record: true });
    $("singInputSel").onchange = async (event) => {
      const wasListening = state.melody.sing.listening;
      stopPitchListening({ record: false, quiet: true });
      state.melody.sing.deviceId = event.target.value;
      if (wasListening) await startPitchListening();
      else renderSingInputs();
    };

    if ($("voiceSel")) $("voiceSel").onchange = (event) => {
      state.chordVoice = event.target.value;
      saveUiPreferences();
      if (state.chordVoice === "studio") AU.prepareStudioPiano();
      updateAudioReadyStatus(AU.audioStatus());
    };
    if ($("btnSoundCheck")) $("btnSoundCheck").onclick = playSoundCheck;
    $("pickingVoiceSel").onchange = (event) => {
      state.picking.voice = ["bouzouki", "studio", "piano"].includes(event.target.value) ? event.target.value : "bouzouki";
      saveUiPreferences();
      if (state.picking.voice === "studio") AU.prepareStudioPiano();
      updateAudioReadyStatus(AU.audioStatus());
    };
    $("btnPickingSoundCheck").onclick = playPickingSoundCheck;
    if ($("tglPickup")) $("tglPickup").onchange = (event) => {
      state.pickupV2 = event.target.checked;
      saveUiPreferences();
      rerender();
    };

    $("btnPrev").onclick = () => {
      stopPlay();
      if (state.view === "cycle") state.cycleComping.focus === "chords" ? stepCycleComping(-1) : stepCycle(-1);
      else if (state.view === "chordmap") { selectChordMapDegree((state.chordMap.degree + 6) % 7, false); }
      else if (state.view === "picking") { stepPickingExercise(-1); return; }
      else if (state.view === "prog" || state.view === "solo") stepProg(-1);
      else if (state.view === "triads") stepTriad(-1);
      else return;
      auditionCurrent("block");
    };
    $("btnNext").onclick = () => {
      stopPlay();
      if (state.view === "cycle") state.cycleComping.focus === "chords" ? stepCycleComping(1) : stepCycle(1);
      else if (state.view === "chordmap") { selectChordMapDegree((state.chordMap.degree + 1) % 7, false); }
      else if (state.view === "picking") { stepPickingExercise(1); return; }
      else if (state.view === "prog" || state.view === "solo") stepProg(1);
      else if (state.view === "triads") stepTriad(1);
      else return;
      auditionCurrent();
    };
    $("btnPlay").onclick = togglePlay;
    document.querySelectorAll("[data-gym-keys]").forEach((button) => button.onclick = () => {
      const wasPlaying = AU.isPlaying();
      stopPlay(); cancelTaximiBridge();
      state.gym.keys = +button.getAttribute("data-gym-keys");
      state.gym.anchor = Math.floor(state.index / 3) * 3;
      if (state.cycleComping.focus === "chords") { state.cycleComping.step = 0; state.cycleComping.voicingIndex = 0; }
      saveUiPreferences();
      renderCycle();
      renderPageGuide();
      if (wasPlaying) startPlay();
    });
    if ($("tglGymSkeleton")) $("tglGymSkeleton").onchange = (event) => {
      state.gym.skeleton = event.target.checked;
      saveUiPreferences();
    };
    if ($("btnTaximiBridge")) $("btnTaximiBridge").onclick = taximiBridge;

    document.querySelectorAll("[data-taximi-stage]").forEach((button) => button.onclick = () => {
      document.querySelectorAll("[data-taximi-stage]").forEach((item) => item.classList.toggle("active", item === button));
    });
    if ($("btnTaximiDrone")) $("btnTaximiDrone").onclick = () => {
      if (soloDroneTimer) { cancelSoloDrone(); AU.stopAll(); return; }
      stopPlay();
      AU.ensure();
      soloDroneTimer = startDrone(M.scaleOf(state.tonic, state.modeId)[0].pc);
      $("btnTaximiDrone").textContent = "⏸ Stop the drone";
    };
    $("btnStrum").onclick = () => auditionCurrent("strum");
    $("btnArp").onclick = () => auditionCurrent("arp");
    $("btnShift").onclick = () => {
      const anchors = [null, 0, 3, 5, 7, 9];
      state.position = anchors[(anchors.indexOf(state.position) + 1) % anchors.length];
      $("btnShift").textContent = "Position: " + (state.position == null ? "auto" : state.position);
      rerender();
    };


    document.querySelectorAll("[data-cycle-focus]").forEach((button) => button.onclick = () => {
      stopPlay();
      state.cycleComping.focus = button.getAttribute("data-cycle-focus");
      document.querySelectorAll("[data-cycle-focus]").forEach((item) =>
        item.classList.toggle("active", item.getAttribute("data-cycle-focus") === state.cycleComping.focus));
      renderCycle(); renderPageGuide();
    });

    document.querySelectorAll("[data-modeid]").forEach((el) =>
      el.onclick = () => selectMode(el.getAttribute("data-modeid")));
    document.querySelectorAll("[data-chord-map-mode]").forEach((button) => button.onclick = () => {
      stopPlay();
      state.modeId = button.getAttribute("data-chord-map-mode");
      if (!M.PROGRESSIONS[state.modeId].some((progression) => progression.id === state.progId)) state.progId = M.PROGRESSIONS[state.modeId][0].id;
      state.chordMap.degree = 0; state.chordMap.targetIndex = 1; state.chordMap.shapeIndex = 0;
      persistPreferences(); renderChordMap(); auditionChordMap("strum");
    });

    document.querySelectorAll("[data-solo-section]").forEach((button) =>
      button.onclick = () => setSoloSection(button.getAttribute("data-solo-section")));
    $("soloLensSel").onchange = () => {
      state.solo.focus = $("soloLensSel").value;
      // Two-way lens/tool sync: a hand-set lens that contradicts the active
      // tool's choreography deselects the tool, so the toolkit card never
      // claims a lens it no longer drives.
      const tool = activeTool();
      if (tool && tool.choreo && tool.choreo.focus && tool.choreo.focus !== state.solo.focus) {
        state.solo.toolkit.toolId = null;
      }
      if (state.view === "solo" && state.solo.section === "targets") renderSolo();
    };

    document.querySelectorAll("[data-style-section]").forEach((button) =>
      button.onclick = () => setStyleSection(button.getAttribute("data-style-section")));

    $("analysisTonic").innerHTML = M.TONICS.map((tonic) => `<option value="${tonic}">${tonic}</option>`).join("");
    $("analysisTonic").onchange = (event) => {
      state.analysis.tonic = event.target.value; state.analysis.studyId = null; state.analysis.selected = 0; renderAnalyzer(); renderPageGuide();
    };
    document.querySelectorAll("[data-analysis-mode]").forEach((button) => {
      button.onclick = () => {
        state.analysis.modeId = button.getAttribute("data-analysis-mode"); state.analysis.studyId = null; state.analysis.selected = 0;
        syncAnalysisControls(); renderAnalyzer(); renderPageGuide();
      };
    });
    $("btnAnalyze").onclick = () => { state.analysis.studyId = null; state.analysis.selected = 0; renderAnalyzer(); };
    // The line-format help appears only while the line field is in use
    // (focused or non-empty) — no standing explainer paragraph.
    const syncLineHelp = () => $("analysisLineHelp").classList.toggle("hidden",
      document.activeElement !== $("analysisLine") && !$("analysisLine").value.trim());
    ["focus", "blur", "input"].forEach((type) => $("analysisLine").addEventListener(type, syncLineHelp));
    $("btnUseSongMap").onclick = () => {
      const { chords } = currentProgression();
      state.analysis.tonic = state.tonic;
      state.analysis.modeId = state.modeId;
      state.analysis.studyId = null;
      state.analysis.selected = 0;
      $("analysisChords").value = chords.map((chord) => chord.symbol).join(" ");
      syncAnalysisControls(); renderAnalyzer();
    };
    $("scoreFile").onchange = async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (!Q) { setScoreImportStatus("Score import is unavailable because its local parser did not load.", "error"); return; }
      try {
        const imported = Q.parseMusicXml(await file.text());
        if (!imported.ok) { setScoreImportStatus(imported.message, "error"); return; }
        $("analysisChords").value = imported.chordMap;
        $("analysisLine").value = imported.lineText;
        state.analysis.studyId = null;
        state.analysis.selected = 0;
        setScoreImportStatus((imported.title ? imported.title + ": " : "") + imported.message + (imported.lineText ? " Note groups were attached to their written chord symbols." : " No notes could be attached to a harmony symbol."), "ok");
        renderAnalyzer();
      } catch (error) {
        setScoreImportStatus("Could not read that file as uncompressed MusicXML. Export it again from your notation app and include chord symbols.", "error");
      } finally {
        event.target.value = "";
      }
    };

    const tonicSel = $("tonicSel");
    tonicSel.innerHTML = M.TONICS.map((t) =>
      `<option value="${t}"${t === state.tonic ? " selected" : ""}>${t}</option>`).join("");
    tonicSel.onchange = (e) => {
      state.tonic = e.target.value;
      persistPreferences();
      // Every chord name on this page is spelled from the key: the mode
      // signature tones and the map cards must be rebuilt, not left in the
      // old key while the strip moves.
      if (state.view === "prog") { syncProgControls(); renderProg(); }
      else if (state.view === "solo") { renderSoloMapControls(); renderSoloSection(); }
      else if (state.view === "triads") renderTriads();
      renderPageGuide();
    };
    const chordMapTonic = $("chordMapTonicSel");
    chordMapTonic.innerHTML = M.TONICS.map((tonic) => `<option value="${tonic}">${tonic}</option>`).join("");
    chordMapTonic.onchange = (event) => {
      stopPlay(); state.tonic = event.target.value; state.chordMap.degree = 0; state.chordMap.targetIndex = 1; state.chordMap.shapeIndex = 0;
      persistPreferences(); renderChordMap(); renderPageGuide(); auditionChordMap("strum");
    };

    const tuneSel = $("tuningSel");
    tuneSel.innerHTML = window.Tuning.TUNINGS.map((t) =>
      `<option value="${t.id}"${t.id === window.Tuning.currentId() ? " selected" : ""}>${t.name}</option>`).join("");
    const showTuningSub = () => { $("tuningSub").textContent = window.Tuning.current().sub; };
    tuneSel.onchange = (e) => {
      stopPlay();
      window.Tuning.set(e.target.value);
      showTuningSub();
      persistPreferences(); renderPlayerProfiles(false);
      state.position = null;
      state.chordMap.shapeIndex = 0;
      $("btnShift").textContent = "Position: auto";
      rerender();
      if (state.view === "ear") renderEarScore();
    };
    showTuningSub();
    renderGrooveControls();
    $("grooveStyle").onchange = (event) => selectGrooveStyle(event.target.value);
    $("tglBass").onchange = (event) => {
      state.groove.bass = event.target.checked;
      renderGrooveControls();
    };
    $("tglDrums").onchange = (event) => {
      state.groove.drums = event.target.checked;
      renderGrooveControls();
    };

    $("tglLabel").onchange = (e) => { state.labelMode = e.target.checked ? "note" : "interval"; persistPreferences(); rerender(); };
    $("tglGhost").onchange = (e) => { state.ghosts = e.target.checked; persistPreferences(); rerender(); };
    $("tglLefty").onchange = (e) => { state.lefty = e.target.checked; persistPreferences(); rerender(); };
    $("tglPedal").onchange = (e) => {
      state.pedal = e.target.checked;
      try { localStorage.setItem("dromos-pedal", state.pedal ? "1" : "0"); } catch (error) { /* storage unavailable */ }
    };
    $("tglScale").onchange = (e) => { state.scaleOverlay = e.target.checked; persistPreferences(); rerender(); };
    $("tglMetro").onchange = (e) => { state.metronome = e.target.checked; AU.setMetronome(state.metronome); persistPreferences(); };
    $("tglLoop").onchange = (e) => { state.loop = e.target.checked; persistPreferences(); rerender(); };
    $("tglHoldI").onchange = (e) => { state.holdI = e.target.checked; persistPreferences(); };

    $("bpm").oninput = (e) => {
      state.bpm = +e.target.value; $("bpmVal").textContent = state.bpm; AU.setBpm(state.bpm); persistPreferences();
    };

    // --- triads ---
    $("setSel").onchange = (e) => {
      state.triads.stringSet = e.target.value === "" ? null : +e.target.value;
      renderTriads();
    };
    $("triadZoneSel").onchange = (event) => {
      state.triads.zone = event.target.value; persistPreferences();
      renderTriads();
    };
    $("tglAllShapes").onchange = (e) => { state.triads.showAll = e.target.checked; renderTriads(); };
    $("btnTriadPrev").onclick = () => { stopPlay(); stepTriad(-1); };
    $("btnTriadNext").onclick = () => { stopPlay(); stepTriad(1); };
    $("btnCompPlay").onclick = togglePlay;

    // --- scale lab ---
    document.querySelectorAll("[data-drill]").forEach((b) => b.onclick = () => {
      state.lab.drill = b.getAttribute("data-drill"); state.lab.revealed = false; renderLab();
    });
    document.querySelectorAll("[data-layout]").forEach((b) => b.onclick = () => {
      document.querySelectorAll("[data-layout]").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.lab.layout = b.getAttribute("data-layout");
      state.lab.pathIndex = null; renderLab();
    });
    $("btnPosUp").onclick = () => shiftPosition(1);
    $("btnPosDown").onclick = () => shiftPosition(-1);
    $("startDeg").onchange = (e) => {
      state.lab.startDegree = +e.target.value; state.lab.cellIdx = 0;
      state.lab.revealed = false; renderLab();
    };
    $("btnStroke").onclick = () => {
      state.lab.firstStroke = state.lab.firstStroke === "down" ? "up" : "down";
      $("btnStroke").textContent = "Start: " + (state.lab.firstStroke === "down" ? "↓ downstroke" : "↑ upstroke");
      renderLab();
    };
    $("tglUpDown").onchange = (e) => { state.lab.updown = e.target.checked; renderLab(); };
    $("btnLabPlay").onclick = () => {
      if (state.lab.drill === "path") playLabPath();
      else if (state.lab.drill === "phrase") playLabPhrase();
      else playLabCell();
    };
    $("btnCellPrev").onclick = () => stepCell(-1);
    $("btnCellNext").onclick = () => stepCell(1);
    $("btnReveal").onclick = () => {
      state.lab.revealed = !state.lab.revealed;
      renderLabCell();
      if (state.lab.revealed) AU.playPath([P.buildCells(state.tonic, state.modeId,
        { startDegree: state.lab.startDegree })[state.lab.cellIdx].target], 0.3, {});
    };
    $("tglAudiate").onchange = (e) => { state.lab.audiate = e.target.checked; state.lab.revealed = false; renderLabCell(); };

    // --- dedicated picking curriculum ---
    document.querySelectorAll("[data-picking-run]").forEach((button) => button.onclick = () => {
      stopPlay(); state.picking.runMode = button.getAttribute("data-picking-run") === "evolve" ? "evolve" : "loop";
      state.picking.cleanPasses = 0; renderPickingLab(); renderPageGuide();
    });
    const setPickingBpm = (raw) => {
      stopPlay(); state.bpm = Math.max(30, Math.min(220, Math.round(+raw) || 84));
      state.picking.cleanPasses = 0; AU.setBpm(state.bpm); persistPreferences(); syncPersistentControls(); renderPickingLab();
    };
    // Dragging only updates the readout; the release commits (a full render
    // and profile save per pointer event made the slider stutter).
    $("pickingBpm").oninput = (event) => {
      const bpm = Math.max(30, Math.min(220, Math.round(+event.target.value) || 84));
      $("pickingBpmVal").textContent = `${bpm} BPM`;
      if ($("pickingBpmNum")) $("pickingBpmNum").value = String(bpm);
    };
    $("pickingBpm").onchange = (event) => setPickingBpm(event.target.value);
    const pickingTap = (event) => {
      const seamButton = event.target.closest("[data-picking-seam]");
      if (seamButton) {
        stopPlay();
        state.picking.seam = {
          exerciseId: state.picking.exerciseId, variant: state.picking.variant,
          subdivision: state.picking.subdivision, index: +seamButton.getAttribute("data-picking-seam")
        };
        selectPickingExercise("seam-loop");
        return;
      }
      const button = event.target.closest("[data-picking-step]");
      if (!button || !pickingView.session) return;
      stopPlay();
      const index = +button.getAttribute("data-picking-step");
      state.picking.markedIndex = index;
      const node = pickingView.session.nodes[index];
      state.picking.pathIndex = index;
      const voice = pickingReferenceVoice();
      readyPracticeAudio(voice).then((ready) => {
        if (!ready || !node) return;
        AU.playPath([node], 0.35, { referenceVoice: voice, onDone: () => { state.picking.pathIndex = null; if (state.view === "picking") renderPickingLab(); } });
      });
      renderPickingLab();
    };
    $("pickingLesson").addEventListener("click", pickingTap);
    $("pickingScore").addEventListener("click", pickingTap);
    document.querySelectorAll("[data-picking-travel]").forEach((button) => button.onclick = () => {
      stopPlay(); state.picking.travel = button.getAttribute("data-picking-travel") === "on";
      state.picking.cleanPasses = 0; state.picking.markedIndex = null; renderPickingLab();
    });
    $("pickingBpmNum").value = String(state.bpm);
    $("pickingBpmNum").onchange = (event) => setPickingBpm(event.target.value);
    $("pickingRepeatsSel").onchange = (event) => {
      stopPlay(); state.picking.repeats = [1, 2, 4, 6].includes(+event.target.value) ? +event.target.value : 4;
      state.picking.cleanPasses = 0; renderPickingLab();
    };
    $("pickingMoveSel").onchange = (event) => {
      stopPlay(); state.picking.movement = ["position", "key", "band", "both"].includes(event.target.value) ? event.target.value : "position";
      state.picking.cleanPasses = 0; renderPickingLab(); renderPageGuide();
    };
    $("tglPickingMetronome").onchange = (event) => {
      stopPlay(); state.picking.metronome = !!event.target.checked; renderPickingLab();
    };
    $("tglPickingCountIn").onchange = (event) => {
      stopPlay(); state.picking.countIn = !!event.target.checked; renderPickingLab();
    };
    document.querySelectorAll("[data-picking-subdivision]").forEach((button) => button.onclick = () => {
      stopPlay(); state.picking.subdivision = +button.getAttribute("data-picking-subdivision");
      if (state.picking.subdivision !== 8) state.picking.userSubdivision = state.picking.subdivision;
      state.picking.cleanPasses = 0; renderPickingLab();
    });
    document.querySelectorAll("[data-picking-route]").forEach((button) => button.onclick = () => {
      stopPlay(); state.picking.route = button.getAttribute("data-picking-route") === "tiered" ? "tiered" : "horizontal";
      state.picking.cleanPasses = 0; renderPickingLab();
    });
    $("btnPickingStroke").onclick = () => {
      stopPlay(); state.picking.firstStroke = state.picking.firstStroke === "down" ? "up" : "down";
      state.picking.cleanPasses = 0; renderPickingLab();
    };
    $("btnPickingPlay").onclick = () => {
      if (state.picking.playing) { stopPlay(); renderPickingLab(); return; }
      playPickingExercise();
    };
    $("btnPickingClean").onclick = logPickingPass;
    $("apTempo").onclick = () => { state.picking.autopilot.tempo = !state.picking.autopilot.tempo; if (state.picking.autopilot.tempo) state.picking.autopilot.two = false; state.picking.ladder = null; saveAutopilot(); renderPickingLab(); };
    $("apTwo").onclick = () => {
      stopPlay();
      const ap = state.picking.autopilot;
      ap.two = !ap.two;
      if (ap.two) {
        ap.tempo = false; state.picking.ladder = null;
        const goal = pickingLadder().goal;
        state.picking.twoPhase = "near"; state.bpm = Math.round(goal * 0.85); AU.setBpm(state.bpm);
        persistPreferences(); syncPersistentControls();
        toast(`Two tempos: near full tempo (${state.bpm}) and, after a miss, one free pass with no click.`);
      } else if (state.picking.twoPhase === "free") { state.picking.metronome = state.picking.twoClick !== false; state.picking.twoPhase = "near"; }
      saveAutopilot(); renderPickingLab();
    };
    $("apFade").onclick = () => { state.picking.autopilot.fade = !state.picking.autopilot.fade; state.picking.fadePasses = 0; saveAutopilot(); renderPickingLab(); };
    $("apMix").onclick = () => { stopPlay(); state.picking.autopilot.mix = !state.picking.autopilot.mix; saveAutopilot(); renderPickingLab(); };
    $("apMic").onclick = () => setMicScoring(!state.picking.autopilot.mic);
    $("apRec").onclick = () => setTakeRecording(!state.picking.takeOn);
    $("pickingTakes").addEventListener("click", takesTap);
    // Phone and tablet: the Autopilot options open as a sheet above the dock.
    const apSheet = (open) => { $("apGroup").classList.toggle("open", open); $("apSheetBtn").setAttribute("aria-expanded", String(open)); };
    $("apSheetBtn").onclick = () => apSheet(!$("apGroup").classList.contains("open"));
    document.addEventListener("pointerdown", (event) => {
      if ($("apGroup").classList.contains("open") && !event.target.closest("#apGroup, #apSheetBtn")) apSheet(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && $("apGroup").classList.contains("open")) { apSheet(false); $("apSheetBtn").focus(); }
    });
    $("btnPickingTempoUp").onclick = raisePickingTempo;
    $("btnPickingMiss").onclick = missPickingPass;

    $("earHomeSel").onchange = (event) => {
      const value = event.target.value;
      if (state.ear.drill === "map") { state.ear.map.homePreset = value; prepareEarMap(false); }
      else { state.ear.tonic = value; resetEarQuestion(); }
      renderEarHome();
      renderPageGuide();
    };
    $("btnEarHome").onclick = () => (state.ear.drill === "map" ? playEarMapHome() : playEarTonic());
    $("btnEarNew").onclick = newEarQuestion;
    $("btnEarReplay").onclick = () => { if (state.ear.answer) playEarPrompt(); else newEarQuestion(); };
    $("btnEarStop").onclick = () => { stopPlay(); earAudioStatus("Stopped · your answer choices are unchanged", "stopped"); };
    $("btnEarHint").onclick = hintColour;
    $("btnEarCheck").onclick = checkColourGuess;
    $("btnEarMapNew").onclick = newEarMap;
    $("btnEarMapReplay").onclick = () => { if (state.ear.map.answer) playEarMapPrompt(); else newEarMap(); };
    $("btnEarMapStop").onclick = () => { stopPlay(); earAudioStatus("Stopped · your map choices are unchanged", "stopped"); };
    $("btnEarMapHint").onclick = hintEarMap;
    $("btnEarMapCheck").onclick = checkEarMap;
    document.querySelectorAll("[data-ear-drill]").forEach((button) =>
      button.onclick = () => setEarDrill(button.getAttribute("data-ear-drill")));
    document.querySelectorAll("[data-guess]").forEach((b) =>
      b.onclick = () => selectColourGuess(b.getAttribute("data-guess")));

    const drawer = $("settingsDrawer");
    if (drawer && $("drawerClose")) {
      $("drawerClose").onclick = () => { drawer.open = false; };
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.open) drawer.open = false; });
      document.addEventListener("click", (e) => { if (drawer.open && !drawer.contains(e.target)) drawer.open = false; });
    }
    // Shell v2 wiring: chips, Coach drawer, Focus, and closing popovers.
    if ($("chipKey")) $("chipKey").onclick = (event) => { event.stopPropagation(); openContextChoice("key", $("chipKey")); };
    if ($("chipMode")) $("chipMode").onclick = (event) => { event.stopPropagation(); openContextChoice("mode", $("chipMode")); };
    if ($("chipRhythm")) $("chipRhythm").onclick = (event) => { event.stopPropagation(); openContextChoice("rhythm", $("chipRhythm")); };
    if ($("btnCoachDrawer")) $("btnCoachDrawer").onclick = () => setCoachDrawer($("coachDrawer").hidden);
    if ($("coachDrawerClose")) $("coachDrawerClose").onclick = () => { setCoachDrawer(false); $("btnCoachDrawer").focus(); };
    if ($("btnFocus")) $("btnFocus").onclick = () => setFocusMode(!document.body.classList.contains("focus-mode"));
    try { if (sessionStorage.getItem("dromos-focus") === "1") setFocusMode(true); } catch (error) { /* storage unavailable */ }
    document.addEventListener("click", (event) => {
      const pop = $("ctxPop");
      if (pop && !pop.hidden && !pop.contains(event.target)) pop.hidden = true;
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if ($("ctxPop") && !$("ctxPop").hidden) $("ctxPop").hidden = true;
      else if ($("coachDrawer") && !$("coachDrawer").hidden) setCoachDrawer(false);
    });
    // Changes Gym: its practise-mode row reads before the neck (FR-88).
    const cycleFocus = document.querySelector(".cycle-workbench > .seg");
    if (cycleFocus && $("changeGuide")) { cycleFocus.classList.add("cycle-focus-row"); $("changeGuide").after(cycleFocus); }
    // Phone: the rail becomes a bottom bar of job groups; a group opens as a
    // sheet of its tools. Desktop shows every group open, labels as headings.
    const compactNav = window.matchMedia("(max-width: 900px)");
    const closeGroups = () => document.querySelectorAll(".nav-group.open").forEach((group) => {
      group.classList.remove("open"); group.querySelector(".nav-group-label").setAttribute("aria-expanded", "false");
    });
    document.querySelectorAll("[data-nav-group]").forEach((label) => {
      label.onclick = () => {
        if (!compactNav.matches) return;
        const group = label.closest(".nav-group");
        const open = !group.classList.contains("open");
        closeGroups();
        group.classList.toggle("open", open);
        label.setAttribute("aria-expanded", String(open));
      };
    });
    document.querySelectorAll(".nav-group-items button").forEach((button) => button.addEventListener("click", closeGroups));
    const syncNavMode = () => document.querySelectorAll(".nav-group-label").forEach((label) => label.tabIndex = compactNav.matches ? 0 : -1);
    syncNavMode();
    if (compactNav.addEventListener) compactNav.addEventListener("change", () => { closeGroups(); syncNavMode(); });
    document.addEventListener("click", (event) => { if (!event.target.closest(".nav-group")) closeGroups(); });
    document.addEventListener("keyup", pedalKeyUp);
    document.addEventListener("keydown", async (e) => {
      if (pedalKeyDown(e)) return;
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA") return;
      // A page that declares no transport must not swallow the keys either:
      // Space stays with the focused button and the arrows keep scrolling.
      const keys = VIEW_CHROME[state.view] || {};
      if (keys.space === false && e.code === "Space") return;
      if (keys.arrows === false && (e.code === "ArrowLeft" || e.code === "ArrowRight")) return;
      if (e.code === "Space") {
        e.preventDefault();
        const voice = state.view === "picking" ? pickingReferenceVoice() : chordReferenceVoice();
        if (!await readyPracticeAudio(voice)) return;
        if (state.view === "ear") state.ear.drill === "map" ? playEarMapPrompt() : (state.ear.answer ? playEarPrompt() : newEarQuestion());
        else if (state.view === "melody") state.melody.prompt ? playMelodyPrompt(false) : newMelodyQuestion();
        else if (state.view === "chordmap") auditionChordMap("strum");
        else if (state.view === "picking") togglePlay();
        else if (state.view === "solo" && ["path", "phrase", "cell"].includes(state.solo.section)) $("btnLabPlay").click();
        // Space drives the transport only where the transport exists. The same
        // capability table that hides it here decides that, so a page like
        // Songs cannot start invisible playback from the keyboard.
        else if (VIEW_CHROME[state.view] && VIEW_CHROME[state.view].transport) togglePlay();
      }
      else if (e.code === "ArrowRight" && state.view === "triads") { e.preventDefault(); stepTriad(1); }
      else if (e.code === "ArrowLeft" && state.view === "triads") { e.preventDefault(); stepTriad(-1); }
      else if (e.code === "ArrowRight") { e.preventDefault(); state.view === "solo" && ["path", "phrase", "cell"].includes(state.solo.section) ? (state.lab.drill === "cell" ? stepCell(1) : shiftPosition(1)) : $("btnNext").click(); }
      else if (e.code === "ArrowLeft") { e.preventDefault(); state.view === "solo" && ["path", "phrase", "cell"].includes(state.solo.section) ? (state.lab.drill === "cell" ? stepCell(-1) : shiftPosition(-1)) : $("btnPrev").click(); }
      else if (e.key === "1") setView("today");
      else if (e.key === "2") setView("ear");
      else if (e.key === "3") setView("melody");
      else if (e.key === "4") setView("cycle");
      else if (e.key === "5") setView("solo");
      else if (e.key === "6") setView("chordmap");
      else if (e.key === "7") setView("analyze");
      else if (e.key === "8") setView("styles");
      else if (e.key === "9") setView("coach");
      else if (e.key === "0") setView("progress");
      else if (e.key.toLowerCase() === "r" && state.view === "solo" && state.solo.section === "cell") $("btnReveal").click();
      else if (e.key.toLowerCase() === "f" && !e.metaKey && !e.ctrlKey) setFocusMode(!document.body.classList.contains("focus-mode"));
      else if (state.view === "picking" && e.key.toLowerCase() === "c" && !e.metaKey && !e.ctrlKey) logPickingPass();
      else if (state.view === "picking" && e.key.toLowerCase() === "x" && !e.metaKey && !e.ctrlKey) missPickingPass();
      else if (e.key === "?") setCoachDrawer($("coachDrawer").hidden);
    });
  }

  function rerender() {
    if (state.view === "explore") { if (EX) EX.refresh(); }
    else if (state.view === "chords") { if (CX) CX.refresh(); }
    else if (state.view === "cycle") renderCycle();
    else if (state.view === "prog") renderProg();
    else if (state.view === "chordmap") renderChordMap();
    else if (state.view === "solo") { renderSoloMapControls(); renderSoloSection(); }
    else if (state.view === "picking") renderPickingLab();
    else if (state.view === "triads") { syncTriadControls(); renderTriads(); }
    else if (state.view === "ear") setEarDrill(state.ear.drill);
    else if (state.view === "styles") renderStyles();
    else if (state.view === "examples") renderTacticalExamples();
    else if (state.view === "analyze") renderAnalyzer();
    else if (state.view === "concepts") renderConcepts();
    else if (state.view === "coach") C.render();
    else if (state.view === "today") renderToday();
    else if (state.view === "progress") renderProgress();
    renderPageGuide();
  }

  // One suite per idle slice, and none while a drill plays: the 25 suites never
  // hold the page for one long block while the player is tapping.
  function showTestBadge() {
    const run = [() => T.selfTest(), () => HJ.selfTest(), () => PP.selfTest(), () => M.selfTest(), () => CM.selfTest(), () => CP.selfTest(), () => PG.selfTest(), () => MH.selfTest(), () => PL.selfTest(), () => E.selfTest(), () => S.selfTest(), () => A.selfTest(), () => U.selfTest(), () => Q.selfTest(), () => R.selfTest(), () => V.selfTest(), () => C.selfTest(), () => P.selfTest(), () => BK.selfTest(), () => PK.selfTest(), () => TK.selfTest(), () => TE.selfTest(), () => TR.selfTest(), () => GV.selfTest(), () => AU.selfTest()];
    const suites = [];
    const idle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 30));
    const step = () => {
      if (state.picking.playing || AU.isPlaying()) { window.setTimeout(step, 2000); return; }
      suites.push(run[suites.length]());
      if (suites.length < run.length) { idle(step); return; }
      const all = suites.reduce((a, s) => a.concat(s.results), []);
      const ok = suites.every((s) => s.ok);
      const nPass = all.filter((x) => x.pass).length;
      const el = $("testBadge");
      el.textContent = ok ? `✓ ${nPass}/${all.length} theory tests passing` : `✗ theory tests FAILED (${nPass}/${all.length})`;
      el.className = "test-badge " + (ok ? "ok" : "fail");
      if (!ok) console.error("Failures: " + all.filter((x) => !x.pass).map((x) => x.name || x.label || JSON.stringify(x)).join(" | "));
    };
    step();
  }

  async function showReleaseIdentity() {
    try {
      const response = await fetch("/api/release", { cache: "no-store" });
      if (!response.ok) return;
      const release = await response.json();
      const identity = [release.environment, release.branch, release.commit ? release.commit.slice(0, 8) : null].filter(Boolean).join(" · ");
      $("testBadge").title = `App v${release.appVersion}${identity ? ` · ${identity}` : ""}`;
      $("testBadge").setAttribute("data-release", release.appVersion);
    } catch { /* static/offline use has no release endpoint */ }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const player = PP.bootstrap();
    applyPlayerProfile(player);
    loadUiPreferences();
    document.addEventListener("dromos:audio-state", (event) => updateAudioReadyStatus(event.detail));
    wire();
    syncPersistentControls();
    renderPlayerProfiles(false);
    // 25 self-test suites take ~400 ms; run them when the browser is idle so
    // they never delay the first screen (npm test runs them on every change).
    (window.requestIdleCallback || ((fn) => window.setTimeout(fn, 300)))(() => showTestBadge());
    showReleaseIdentity();
    updateAudioReadyStatus(AU.audioStatus());
    $("bpm").value = state.bpm; $("bpmVal").textContent = state.bpm;
    C.mount({ context: coachContext, onAction: useCoachAction, profileId: player.id });
    // A Fretboard share link (#fretboard?...) opens that page whatever the profile last showed.
    // A Chords share link (#chords?...) opens the Chords page the same way.
    // A link to the teachers' notes (#concepts?topic=chords) opens Concepts on that topic.
    // Back and Forward across the one entry the teachers' link adds.
    window.addEventListener("popstate", (event) => {
      const s = event.state;
      if (!s || !s.dromosView) return;
      if (s.dromosView === "concepts" && s.topic) teachersTopic = s.topic;
      // Focus goes to the page's scale button or heading, never the bare page.
      if (s.dromosView === "chords") focusAfterView = ["chordsScaleBtn", "chordsTitle"];
      if (s.dromosView === "explore") focusAfterView = ["exploreScaleBtn", "exploreTitle"];
      if (state.view === s.dromosView) applyView(s.dromosView);
      else setView(s.dromosView);
    });
    window.addEventListener("hashchange", () => {
      const target = /^#fretboard/.test(location.hash) ? "explore" : /^#chords/.test(location.hash) ? "chords" : readTeachersHash() ? "concepts" : null;
      if (!target) return;
      if (state.view === target) applyView(target);
      else setView(target);
    });
    if (/^#fretboard/.test(location.hash)) setView("explore");
    else if (/^#chords/.test(location.hash)) setView("chords");
    else if (readTeachersHash()) setView("concepts");
    else setView(player.preferences.view);
    // The first screen is drawn: show it. Until now the page showed only the rail and the top bar.
    document.documentElement.classList.remove("booting");
  });
  // iOS only paints a button's pressed state when the page listens for touches.
  document.addEventListener("touchstart", () => {}, { passive: true });
})();
