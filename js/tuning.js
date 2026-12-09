/* tuning.js — instrument/tuning registry. Exposes window.Tuning.
 *
 * Implements: FR-24 (instrument tunings)
 * Invariant:   MI-12 (nothing may hardcode 6 strings)
 *
 * Every module that touches the neck must read string count and open pitches
 * from here — never from a literal 6. A bouzouki has four courses.
 *
 * Schema: { id, name, sub, open, names, frets, scale, octaves? }. `scale` is
 * the vibrating string length in millimetres (nut to bridge); chord reach is
 * measured on it (js/chord-shapes.js). `open` lists the
 * strings (or the thick string of each course) in physical order, MIDI.
 * `octaves` is optional: the thin octave partner of each course, or null.
 * `open` need not rise in pitch (the laouto is re-entrant), so never treat
 * index 0 as the lowest note: use pitch, or Tuning.pitchOrder().
 */
(function () {
  "use strict";

  const TUNINGS = [
    {
      id: "guitar",
      name: "Guitar",
      sub: "standard E A D G B E",
      // low -> high, MIDI
      open: [40, 45, 50, 55, 59, 64],
      names: ["E", "A", "D", "G", "B", "E"],
      frets: 24,
      scale: 650
    },
    {
      id: "bouzouki4",
      name: "Bouzouki (tetrachordo)",
      sub: "C F A D: the 4-course Greek tuning",
      // C3 F3 A3 D4 — the guitar's top four strings, each down a whole step
      open: [48, 53, 57, 62],
      names: ["C", "F", "A", "D"],
      frets: 24,
      scale: 670
    },
    {
      id: "laouto4",            // id kept so saved profiles keep working
      name: "Laouto (steriano)",
      sub: "C G D A in fifths: 4th course to 1st, octave pairs on C, G and D",
      // Courses in physical order, 4th course (top, nearest the face) first,
      // the same convention as the guitar entry. Each value is the THICK
      // string of the course: C3 G2 D3 A3. The tuning is re-entrant: the
      // 3rd course (G2) is the lowest note on the instrument, so pitch does
      // NOT rise with the course index. Sources: string-maker sets (Thomann
      // Mastro "cc' - Gg - dd' - aa", Samouelian) and a tension check; see
      // research_laouto_epirus_scales.md, Q1.
      open: [48, 43, 50, 57],
      names: ["C", "G", "D", "A"],
      // Thin partner of each course: C4 G3 D4 an octave up; A is a unison pair.
      octaves: [60, 55, 62, null],
      frets: 20,
      // 71 cm on current steriano instruments (maker listings; research Q1).
      scale: 710
    },
    {
      id: "bouzouki3",
      name: "Bouzouki (trichordo)",
      sub: "D A D: the older 3-course tuning",
      open: [50, 57, 62],
      names: ["D", "A", "D"],
      frets: 24,
      scale: 670
    },
    {
      id: "guitarDropD",
      name: "Guitar (drop D)",
      sub: "D A D G B E",
      open: [38, 45, 50, 55, 59, 64],
      names: ["D", "A", "D", "G", "B", "E"],
      frets: 24,
      scale: 650
    }
  ];

  let currentId = "guitar";

  function get(id) { return TUNINGS.find((t) => t.id === (id || currentId)) || TUNINGS[0]; }

  // True when every course is higher than the one before it (guitar, drop D,
  // both bouzouki tunings). The laouto is not: its G course sits below its C
  // course. Code that needs "the lowest string" must use sounding pitch, not
  // the course index, whenever this is false.
  function isMonotonic(t) {
    const open = (t || get()).open;
    for (let i = 1; i < open.length; i++) if (open[i] <= open[i - 1]) return false;
    return true;
  }

  // Course indexes ordered by the pitch of their (thick) open string, lowest
  // first. Equal to [0, 1, ..., n-1] on a monotonic tuning.
  function pitchOrder(t) {
    const open = (t || get()).open;
    return open.map((midi, index) => index).sort((a, b) => open[a] - open[b] || a - b);
  }

  window.Tuning = {
    TUNINGS,
    current: () => get(),
    currentId: () => currentId,
    set: (id) => { if (get(id)) currentId = id; return get(); },
    open: () => get().open.slice(),
    names: () => get().names.slice(),
    // Octave partner per course (MIDI), or null where the course is single or
    // a unison pair. Tunings without an "octaves" field return all null.
    octaves: () => {
      const t = get();
      return t.open.map((midi, index) => (Array.isArray(t.octaves) && t.octaves[index] != null) ? t.octaves[index] : null);
    },
    isMonotonic: () => isMonotonic(),
    pitchOrder: () => pitchOrder(),
    count: () => get().open.length,
    frets: () => get().frets
  };
})();
