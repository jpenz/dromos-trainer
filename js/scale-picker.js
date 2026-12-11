/* scale-picker.js: one scale picker for the whole app, the flow chips and
 * the one explanation slot under them.
 *
 * window.ScalePicker
 *   Pure parts (no DOM, tested under Node): the lenses, the groups of each
 *   lens, search and its ranking, recents, the keyboard model, the button
 *   label, the popover's placement; the flow chips (ScaleFamilies.flowsFrom),
 *   their labels and lines, the extra-note line, and the flow trail (Back
 *   unwinds one move at a time).
 *   create(opts): the picker. A button that shows the key and the name, and
 *   a list in a <dialog>: a bottom sheet on a phone, a popover under the
 *   button on wider screens. The search box is a WAI-ARIA combobox whose
 *   listbox is the list; groups are role="group" with their header as label.
 *   flows(opts): the Back chip and the "Moves to" chips in one row, and one
 *   explanation slot under them: "Same notes as ..." by default, an extra
 *   note's line when one is tapped, a move's line after a move.
 *
 * Every sentence about music comes from the data modules (ScaleFamilies,
 * ScaleLibrary, ChordPractice); this file only arranges it.
 */
(function (global) {
  "use strict";

  const mod12 = (n) => ((n % 12) + 12) % 12;
  const SL = () => global.ScaleLibrary;
  const SF = () => global.ScaleFamilies;
  const CP = () => global.ChordPractice;
  const PV = () => global.ProgressionsView;
  const SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  const rootName = (pc, acc) => (acc === "sharp" ? SHARP : FLAT)[mod12(pc)];
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>'"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
  const words = (name) => String(name == null ? "" : name).replace(/♭/g, " flat").replace(/♯/g, " sharp");
  const cap = (text) => { const t = String(text || ""); return t.charAt(0).toUpperCase() + t.slice(1); };

  const MAX_RECENT = 5;
  const MAX_TRAIL = 8;
  const VISIBLE_FLOWS = 6;
  const MINE = "mine";
  const ID_RE = /^(my:)?[\w-]{1,40}$/;
  const MINE_EMPTY = "To save a scale, change its notes on the Fretboard page and press Save.";

  // ---- lenses and stored choices -----------------------------------------------
  // The chips over the list: the three lenses of ScaleFamilies, then Mine.
  function lenses() {
    const f = SF();
    const list = f && Array.isArray(f.LENSES) ? Array.from(f.LENSES, (l) => ({ id: l.id, label: l.label })) : [];
    return list.concat({ id: MINE, label: "Mine" });
  }
  // The picker's stored state for one profile: the chosen lens and the recents.
  function cleanPrefs(raw) {
    const r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const ids = lenses().map((l) => l.id);
    const lens = ids.indexOf(r.lens) >= 0 ? r.lens : (ids[0] || MINE);
    const recent = [];
    (Array.isArray(r.recent) ? r.recent : []).forEach((id) => {
      if (typeof id === "string" && ID_RE.test(id) && recent.indexOf(id) < 0 && recent.length < MAX_RECENT) recent.push(id);
    });
    return { lens, recent };
  }
  // The scale just chosen goes first; five at most.
  function pushRecent(list, id) {
    if (typeof id !== "string" || !ID_RE.test(id)) return Array.from(list || []);
    return [id].concat(Array.from(list || []).filter((x) => x !== id)).slice(0, MAX_RECENT);
  }
  // Recents that still open a scale (a deleted saved scale or a retired id drops).
  function liveRecent(list, saved) { return Array.from(list || []).filter((id) => !!entryOf(id, saved)); }

  // ---- names ---------------------------------------------------------------------
  // The name a title shows: the library name up to " / " ("Niavent (Zotos)").
  function shortName(name) { return String(name == null ? "" : name).split(" / ")[0]; }
  function baseWord(name) { return fold(String(name == null ? "" : name).trim().split(/[\s(/,]+/)[0]); }
  // Zotos's own name for a scale when its first word differs from the
  // library's ("Kiourdi" for Ousak), else "".
  function zotosOther(id) {
    const f = SF();
    const s = SL() ? SL().get(id) : null;
    const z = f && typeof f.zotosName === "function" ? f.zotosName(id) : null;
    const name = z && f.ZOTOS && f.ZOTOS[z] ? f.ZOTOS[z].name : "";
    return name && s && baseWord(name) !== baseWord(s.name) ? name : "";
  }
  // A chip's scale name: the title's name, with Zotos's where its word differs:
  // "Ousak (Kiourdi)", "Karsigar (Kartsigar, Katsigiar)".
  function flowName(id) {
    const s = SL() ? SL().get(id) : null;
    const name = shortName(s ? s.name : id);
    const z = zotosOther(id);
    // "Matzore (Tsargiah)" already carries Zotos's name.
    if (!z || fold(name).indexOf(fold(z)) >= 0) return name;
    return /\)$/.test(name) ? name.replace(/\)$/, ", " + z + ")") : name + " (" + z + ")";
  }

  // ---- entries ---------------------------------------------------------------------
  // A row of the list: { id, name, greek, offsets, formula, disputed, mine, alias, zotos }.
  function formulaOf(offsets) { return SL() && Array.isArray(offsets) && offsets.length ? SL().degreeLabels(offsets).join(" ") : ""; }
  // Another name the scale goes by: the name Christos Zotos gives it, when the
  // library's own name does not already carry it ("Katsigiar" finds Karsigar).
  function aliasOf(id, name) {
    const f = SF();
    const z = f && typeof f.zotosName === "function" ? f.zotosName(id) : null;
    const alias = z && f.ZOTOS[z] ? f.ZOTOS[z].name : "";
    return alias && fold(name).indexOf(fold(alias)) < 0 ? alias : "";
  }
  function libEntry(id) {
    const s = SL() ? SL().get(id) : null;
    if (!s) return null;
    return { id: s.id, name: s.name, greek: s.greek || "", offsets: Array.from(s.offsets), formula: formulaOf(s.offsets), disputed: !!s.disputed, mine: false, alias: aliasOf(s.id, s.name), zotos: zotosOther(s.id) };
  }
  function mineEntries(saved) {
    return (Array.isArray(saved) ? saved : []).filter((s) => s && typeof s.id === "string" && Array.isArray(s.offsets))
      .map((s) => ({ id: "my:" + s.id, name: String(s.name || ""), greek: "", offsets: Array.from(s.offsets), formula: formulaOf(s.offsets), disputed: false, mine: true, alias: "", zotos: "" }));
  }
  function entryOf(id, saved) {
    if (typeof id !== "string") return null;
    if (id.indexOf("my:") === 0) return mineEntries(saved).find((e) => e.id === id) || null;
    return libEntry(id);
  }

  // ---- groups ------------------------------------------------------------------------
  // The list for one lens: [{ id, label, hint, scales: [entry] }]. Recents sit
  // above the groups in every lens. In "Where played" a scale may sit under
  // two headers. Mine: recents, the board when it holds the player's own
  // notes (custom = { name, offsets } or null), then the saved scales.
  function groups(lensId, opts) {
    const o = opts || {};
    const saved = o.saved || [];
    const out = [];
    const recent = Array.from(o.recent || []).map((id) => entryOf(id, saved)).filter(Boolean);
    if (recent.length) out.push({ id: "recent", label: "Recent", hint: "", scales: recent });
    if (lensId === MINE) {
      if (o.custom && Array.isArray(o.custom.offsets) && o.custom.offsets.length) {
        out.push({ id: "board", label: "On the board", hint: "", scales: [{ id: "", name: String(o.custom.name || ""), greek: "", offsets: Array.from(o.custom.offsets), formula: formulaOf(o.custom.offsets), disputed: false, mine: true, alias: "", zotos: "" }] });
      }
      const mine = mineEntries(saved);
      if (mine.length) out.push({ id: "mine", label: "My scales", hint: "", scales: mine });
      return out;
    }
    const f = SF();
    const list = f && typeof f.lens === "function" ? Array.from(f.lens(lensId)) : [];
    list.forEach((g) => {
      const scales = Array.from(g.scales || []).map(libEntry).filter(Boolean);
      if (scales.length) out.push({ id: g.id, label: g.label, hint: g.hint || "", scales });
    });
    return out;
  }

  // ---- search ------------------------------------------------------------------------
  // Case and accents fold away, so "μοιρολοι" finds "Μοιρολόι" and "nikriz"
  // finds "Nikriz"; the Greek final sigma reads as sigma.
  function fold(value) {
    return String(value == null ? "" : value).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/ς/g, "σ");
  }
  // "1 b3 4 5 b7" reads as degrees; null when the query has no digit.
  function formulaQuery(query) {
    const raw = String(query || "").trim().toLowerCase();
    if (!/\d/.test(raw)) return null;
    return raw.replace(/b/g, "♭").replace(/#/g, "♯").replace(/[\s,]+/g, " ").trim();
  }
  // How well a row answers a query: 1 a name starts with it, 2 a word in a
  // name starts with it, 3 a name contains it, 4 an alias holds it, 5 a run of
  // degrees in the formula; 0 no match. Names are the name and the Greek name.
  function rank(entry, query) {
    const raw = String(query || "").trim();
    if (!entry || !raw) return 0;
    const q = fold(raw);
    const names = [fold(entry.name), fold(entry.greek)].filter(Boolean);
    if (names.some((n) => n.indexOf(q) === 0)) return 1;
    if (names.some((n) => n.split(/[\s(/,)-]+/).some((w) => w.indexOf(q) === 0))) return 2;
    if (names.some((n) => n.indexOf(q) >= 0)) return 3;
    if (entry.alias && fold(entry.alias).indexOf(q) >= 0) return 4;
    if (entry.zotos && fold(entry.zotos).indexOf(q) >= 0) return 4;
    const formula = formulaQuery(raw);
    if (formula && (" " + (entry.formula || formulaOf(entry.offsets)) + " ").indexOf(" " + formula + " ") >= 0) return 5;
    return 0;
  }
  function matches(entry, query) { return !String(query || "").trim() || rank(entry, query) > 0; }
  // The rows that match, best first; ties keep the shorter name, then the order given.
  function search(entries, query) {
    const list = Array.from(entries || []);
    if (!String(query || "").trim()) return list;
    return list.map((e, i) => ({ e, i, r: rank(e, query) })).filter((x) => x.r > 0)
      .sort((a, b) => a.r - b.r || a.e.name.length - b.e.name.length || a.i - b.i).map((x) => x.e);
  }
  // Search ignores the lens: the whole library, then the player's saved scales.
  function searchAll(query, saved) {
    const lib = SL() ? Array.from(SL().SCALES, (s) => libEntry(s.id)).filter(Boolean) : [];
    const out = [];
    const all = search(lib, query);
    if (all.length) out.push({ id: "all", label: "All scales", hint: "", scales: all });
    const mine = search(mineEntries(saved), query);
    if (mine.length) out.push({ id: "mine", label: "My scales", hint: "", scales: mine });
    return out;
  }
  // The groups with the rows that match, empty groups dropped.
  function filterGroups(list, query) {
    return Array.from(list || []).map((g) => Object.assign({}, g, { scales: search(g.scales, query) })).filter((g) => g.scales.length);
  }

  // ---- keyboard ------------------------------------------------------------------------
  // The active row after a key, among `count` visible rows; -1 is the search
  // box itself. Up from the first row and Down from the last wrap.
  function nextIndex(count, index, key) {
    if (!count) return -1;
    const i = Number.isInteger(index) ? index : -1;
    if (key === "ArrowDown") return i < 0 || i >= count - 1 ? 0 : i + 1;
    if (key === "ArrowUp") return i <= 0 ? count - 1 : i - 1;
    if (key === "Home") return 0;
    if (key === "End") return count - 1;
    if (key === "PageDown") return Math.min(count - 1, Math.max(0, i) + 8);
    if (key === "PageUp") return Math.max(0, i - 8);
    return i;
  }

  // "D · Hijaz · 1 ♭2 3 4 5 ♭6 ♭7": what the button shows ("D · Hijaz" without the formula).
  function label(scale, noFormula) {
    if (!scale || !scale.name) return "No scale";
    const formula = noFormula ? "" : formulaOf(scale.offsets);
    return (Number.isInteger(scale.rootPc) ? rootName(scale.rootPc, scale.acc) + " · " : "") + scale.name + (formula ? " · " + formula : "");
  }
  // Its spoken name: "Scale: D flat Hijaz. Choose a scale".
  function buttonName(scale) {
    if (!scale || !scale.name) return "Scale: none. Choose a scale";
    return "Scale: " + words((Number.isInteger(scale.rootPc) ? rootName(scale.rootPc, scale.acc) + " " : "") + scale.name).replace(/\s+/g, " ") + ". Choose a scale";
  }

  // Where the popover goes: its left edge on the field's, unless that runs
  // past the window, then its right edge on the field's. field = { left,
  // right } in window pixels, vw = the window's width. -> { side, width }.
  function placement(field, vw) {
    const room = vw - 8;
    const width = Math.round(Math.max(field.right - field.left, Math.min(440, vw - 32)));
    if (field.left + width <= room) return { side: "left", width };
    if (field.right - width >= 8) return { side: "right", width };
    return { side: "right", width: Math.max(120, Math.round(field.right - 8)) };
  }

  // ---- flows ---------------------------------------------------------------------------
  const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th"];
  // "same tonic" rather than "on the same tonic"; the rest as written.
  function relationText(flow) { return flow.relation === "on the same tonic" ? "same tonic" : String(flow.relation || ""); }
  const sameTonic = (flow) => !flow.at;
  // "Neveser", "Ousak (Zotos) on the 2nd": the name the title will show, and
  // where the new tonic sits when it moves.
  function chipText(flow) { return flowName(flow.to) + (sameTonic(flow) ? "" : " " + relationText(flow)); }
  // The chip's full name: "Move to Neveser, same tonic".
  function chipName(flow) {
    return "Move to " + flowName(flow.to) + ", " + relationText(flow) + (flow.partLabel ? ", " + flow.partLabel : "");
  }
  // Family members first, then the rest, each in the order given.
  function flowChips(id) {
    const f = SF();
    const list = f && typeof f.flowsFrom === "function" ? Array.from(f.flowsFrom(id)) : [];
    const ordered = list.filter((x) => x.inFamily).concat(list.filter((x) => !x.inFamily));
    return ordered.map((flow, i) => ({ key: flow.to + "@" + flow.at + ":" + i, flow, text: chipText(flow), name: chipName(flow) }));
  }
  // Scales some flow leads to: the band stays for them, so Back has a place.
  let targets = null;
  function isFlowTarget(id) {
    if (!targets) {
      targets = new Set();
      const f = SF(), L = SL();
      if (f && L) L.SCALES.forEach((s) => Array.from(f.flowsFrom(s.id)).forEach((x) => targets.add(x.to)));
    }
    return targets.has(id);
  }
  // The chip row shows for a scale with moves, or one a move lands on: by scale id only.
  function hasBand(id) { return !!id && (flowChips(id).length > 0 || isFlowTarget(id)); }
  // What changes on a same-tonic move: "the 6th drops, the 7th rises", the
  // degrees named as the old scale numbers them.
  function changesText(fromId, changes) {
    const s = SL() ? SL().get(fromId) : null;
    if (!s) return "";
    const set = Array.from(s.offsets).map(mod12);
    const labels = SL().degreeLabels(set);
    return Array.from(changes || []).filter((c) => c && Number.isInteger(c.from) && Number.isInteger(c.to)).map((c) => {
      const k = set.indexOf(mod12(c.from));
      const num = k >= 0 ? Number((/(\d+)$/.exec(labels[k]) || [])[1]) : 0;
      return num ? "the " + ORD[num] + " " + (c.to < c.from ? "drops" : "rises") : "";
    }).filter(Boolean).join(", ");
  }
  // The source as the Progressions block cites it: "Sarakatsianos 2011, page 105".
  function sourceOf(x) {
    const pv = PV();
    if (pv && typeof pv.sourceOf === "function") return pv.sourceOf({ src: x.src, page: x.page });
    return null;
  }
  // The line after a move, as sentences and a source: a note on the new tonic
  // when it is not in the old dromos, the notes that change, where the new
  // tonic sits and on which part, and what was seen.
  // here = { rootPc, acc, name } of the scale the move starts from.
  function moveLine(flow, fromId, here) {
    const parts = [];
    if (flow.altered && here && Number.isInteger(here.rootPc)) {
      parts.push(rootName(mod12(here.rootPc + flow.at), here.acc) + " is not in " + rootName(here.rootPc, here.acc) + " " + shortName(here.name));
    }
    const ch = changesText(fromId, flow.changes);
    if (ch) parts.push(cap(ch));
    if (!sameTonic(flow) && flow.partLabel) parts.push(cap(relationText(flow)) + ", " + flow.partLabel);
    if (flow.seenText) parts.push(String(flow.seenText).replace(/\.$/, ""));
    return { parts, source: sourceOf(flow) };
  }
  // The line while a chip has keyboard focus: where it goes, and what was seen.
  function focusLine(flow, here) {
    const to = here && Number.isInteger(here.rootPc) ? rootName(mod12(here.rootPc + flow.at), here.acc) + " " : "";
    const parts = ["To " + to + flowName(flow.to) + ", " + relationText(flow) + (flow.partLabel ? ", " + flow.partLabel : "")];
    if (flow.seenText) parts.push(String(flow.seenText).replace(/\.$/, ""));
    return { parts, source: null };
  }
  function lineText(line) {
    if (!line) return "";
    return line.parts.map((p) => p + ".").join(" ") + (line.source ? " " + line.source.text : "");
  }
  // On a phone the link reads "page 105": the author and year stay in the
  // link's title and come back on wider screens (.sp-src-who).
  function sourceHtml(src) {
    const text = String(src.text || "");
    const cut = text.search(/, pages? /);
    const inner = cut > 0 ? `<span class="sp-src-who">${esc(text.slice(0, cut + 2))}</span>${esc(text.slice(cut + 2))}` : esc(text);
    return src.url ? `<a href="${esc(src.url)}" target="_blank" rel="noopener" title="${esc(src.cite || text)}">${inner}</a>` : inner;
  }
  function lineHtml(line) {
    if (!line) return "";
    return esc(line.parts.map((p) => p + ".").join(" ")) + (line.source ? " " + sourceHtml(line.source) : "");
  }

  // ---- extra notes --------------------------------------------------------------------
  // An extra note's source as the Progressions block cites it, else its type, with the page.
  function extraSource(x) {
    if (!x || !x.source) return null;
    const cp = CP(), pv = PV();
    const id = cp && cp.SOURCES ? Object.keys(cp.SOURCES).find((k) => cp.SOURCES[k].url === x.source.url) : null;
    const cited = id && pv && pv.sourceOf ? pv.sourceOf({ src: id, page: x.page }) : null;
    if (cited) return cited;
    const page = String(x.page || "");
    const type = String(x.source.type || "");
    return { url: x.source.url, cite: type, text: cap(type) + (page ? (/[,-]/.test(page) ? ", pages " : ", page ") + page : "") };
  }
  // "(7) going up: Zotos raises the 7th on the way up and lets it fall coming down."
  // x = a ScaleLibrary.extras item ({ degree, role, says, source, page }).
  function extraLine(x) {
    const L = SL();
    const role = L ? Array.from(L.EXTRA_ROLES || []).find((r) => r.id === x.role) : null;
    const said = String(x.says || "");
    return {
      parts: ["(" + x.degree + ")" + (role ? " " + role.label.charAt(0).toLowerCase() + role.label.slice(1) : "") + ": " + said.replace(/\.$/, "")],
      source: extraSource(x)
    };
  }
  // "Same notes as Matzore (Tsargiah), Rast".
  function sameText(id) {
    const f = SF(), L = SL();
    if (!id || !f || !L) return "";
    const same = Array.from(f.sameNotes(id)).map((x) => (L.get(x) || {}).name).filter(Boolean);
    return same.length ? "Same notes as " + same.join(", ") : "";
  }

  // ---- the flow trail ------------------------------------------------------------------------
  // A step: { from: { id, rootPc, acc, name }, to: { id, rootPc }, flow }.
  // Up to eight steps; Back takes the last one off.
  function trailPush(steps, step) { return Array.from(steps || []).concat(step).slice(-MAX_TRAIL); }
  function trailBack(steps) {
    const list = Array.from(steps || []);
    const step = list.pop() || null;
    return { steps: list, step };
  }
  // The trail holds only while the board is where the last move put it.
  function trailHolds(steps, here) {
    const last = steps && steps.length ? steps[steps.length - 1] : null;
    return !!last && !!here && last.to.id === here.id && mod12(last.to.rootPc) === mod12(here.rootPc);
  }
  // Does a move to { id, rootPc } land where Back would go? Then it is Back.
  function isBackTarget(steps, to) {
    const last = steps && steps.length ? steps[steps.length - 1] : null;
    return !!last && !!to && last.from.id === to.id && mod12(last.from.rootPc) === mod12(to.rootPc);
  }
  function backText(step) { return "Back to " + rootName(step.from.rootPc, step.from.acc) + " " + shortName(step.from.name); }
  // One trail for the app (the Fretboard and Chords pages move the same
  // scale), kept per player and never shared in a link.
  const trail = { profile: null, steps: [], used: null };
  function setProfile(id) {
    const next = id == null ? null : String(id);
    if (next === trail.profile) return;
    trail.profile = next;
    clearTrail();
  }
  function clearTrail() { trail.steps = []; trail.used = null; }
  // One move along a flow from the scale the page shows (cur = { id, rootPc,
  // acc, name }), on the shared trail: the chips above the neck and the
  // scale sheet's rows both move this way. A move that lands where Back
  // would go is Back. go(to) moves the page; now() reads where it landed
  // (a refused move leaves no step). Returns "move", "back" or "".
  function travel(flow, cur, go, now) {
    if (!flow || !cur) return "";
    const to = { id: flow.to, rootPc: mod12(cur.rootPc + flow.at) };
    if (isBackTarget(trail.steps, to)) return backOnce(go) ? "back" : "";
    const step = { from: { id: cur.id, rootPc: cur.rootPc, acc: cur.acc, name: cur.name }, to, flow };
    trail.steps = trailPush(trail.steps, step);
    trail.used = step;
    if (go) go({ id: to.id, rootPc: to.rootPc });
    const here = now ? now() : null;
    if (!here || here.id !== to.id || mod12(here.rootPc) !== to.rootPc) { trail.steps = trail.steps.slice(0, -1); trail.used = null; return ""; }
    return "move";
  }
  // Back one step on the shared trail; false when there is none.
  function backOnce(go) {
    const { steps, step } = trailBack(trail.steps);
    if (!step) return false;
    trail.steps = steps;
    trail.used = null;
    if (go) go({ id: step.from.id, rootPc: step.from.rootPc, acc: step.from.acc });
    return true;
  }

  // ============================ the picker (DOM) ===============================
  // opts = {
  //   field: the element the button and the list go in (position: relative),
  //   id: prefix for element ids ("exploreScale" -> exploreScaleBtn, exploreScalePop),
  //   short: true for a button without the formula ("D · Nikriz"),
  //   current(): { id, rootPc, acc, name, offsets, greek, custom } or null,
  //   saved(): the player's saved scales [{ id, name, offsets }],
  //   prefs(): { lens, recent }, setPrefs(prefs),
  //   choose(id): apply a scale (a library id or "my:<id>"),
  // }
  function create(opts) {
    const o = opts || {};
    const pre = o.id || "sp";
    const field = o.field;
    const doc = field.ownerDocument;
    field.insertAdjacentHTML("beforeend",
      `<button type="button" id="${pre}Btn" class="nx-select sp-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="${pre}Pop"><span id="${pre}Name" class="nx-scale-name sp-name"></span></button>` +
      `<dialog id="${pre}Pop" class="sp-pop" aria-label="Choose a scale" tabindex="-1">` +
        '<div class="sp-slot"></div>' +
        '<div class="sp-top">' +
          `<label for="${pre}Search" class="visually-hidden">Search scales by name, Greek name or degrees</label>` +
          `<input type="search" id="${pre}Search" class="sp-search" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="${pre}List" autocomplete="off" spellcheck="false" placeholder="Search name or degrees" />` +
          '<button type="button" class="nx-btn sp-close" data-sp-close>Close</button>' +
        '</div>' +
        `<div class="sp-lenses" role="group" aria-label="Group the scales by">${lenses().map((l) =>
          `<button type="button" class="sp-lens" data-sp-lens="${esc(l.id)}" aria-pressed="false">${esc(l.label)}</button>`).join("")}</div>` +
        `<div id="${pre}List" class="sp-list" role="listbox" aria-label="Scales"><div class="sp-rows"></div><div class="sp-results" hidden></div></div>` +
        `<p class="sp-empty nx-quiet" role="status" aria-live="polite"></p>` +
      "</dialog>");
    const btn = doc.getElementById(pre + "Btn");
    const pop = doc.getElementById(pre + "Pop");
    const input = doc.getElementById(pre + "Search");
    const list = doc.getElementById(pre + "List");
    const lensBox = list.querySelector(".sp-rows");
    const resultBox = list.querySelector(".sp-results");
    const empty = pop.querySelector(".sp-empty");
    const slot = pop.querySelector(".sp-slot");
    let lensRows = [];  // the lens's rows: [{ el, entry }] in list order
    let rows = [];      // the rows shown now (the lens's or the search's)
    let active = -1;    // index into rows
    let lensNow = "";
    let lensEmpty = "";
    let serial = 0;

    const prefs = () => cleanPrefs(o.prefs ? o.prefs() : null);
    const saved = () => (o.saved ? o.saved() : []);
    const isOpen = () => pop.open;
    const mq = (q) => typeof global.matchMedia === "function" && global.matchMedia(q).matches;
    const sheetWanted = () => mq("(max-width: 600px)") || mq("(max-height: 500px)");
    const coarse = () => mq("(pointer: coarse)");

    // The button: key and name (and the formula unless short).
    function render() {
      const cur = o.current ? o.current() : null;
      doc.getElementById(pre + "Name").textContent = label(cur, !!o.short);
      btn.setAttribute("aria-label", buttonName(cur));
      btn.title = cur && cur.greek ? cur.greek : "";
    }
    function optionHtml(e, curId) {
      const k = serial++;
      // The tags travel with the last word before them, so a tag never sits alone on a line.
      const tags = (e.zotos ? ` <span class="nx-tag sp-tag sp-ztag">Zotos: ${esc(e.zotos)}</span>` : "") +
        (e.disputed ? ' <span class="nx-tag sp-tag">Sources differ</span>' : "");
      const tail = (text, cls, lang) => {
        const t = String(text);
        const cut = t.lastIndexOf(" ");
        const head = cut > 0 ? t.slice(0, cut + 1) : "";
        const last = cut > 0 ? t.slice(cut + 1) : t;
        return `<span class="${cls}"${lang ? ` lang="${lang}"` : ""}>${esc(head)}<span class="sp-nw">${esc(last)}${tags}</span></span>`;
      };
      const names = e.greek
        ? `<span class="sp-oname">${esc(e.name)}</span> ` + tail(e.greek, "sp-ogreek", "el")
        : (tags ? tail(e.name, "sp-oname") : `<span class="sp-oname">${esc(e.name)}</span>`);
      return `<div class="sp-opt" role="option" id="${pre}O${k}" data-sp-scale="${esc(e.id)}" aria-selected="${e.id === curId}">` +
        names + `<span class="sp-oform">${esc(e.formula)}</span></div>`;
    }
    function groupsHtml(list0, curId, hints) {
      return list0.map((g) => {
        const gid = pre + "G" + (serial++);
        return `<div class="sp-group" role="group" aria-labelledby="${gid}">` +
          `<div class="sp-ghead" role="presentation"><span class="sp-glabel" id="${gid}">${esc(g.label)}</span>${hints && g.hint ? `<span class="sp-ghint">${esc(g.hint)}</span>` : ""}</div>` +
          g.scales.map((e) => optionHtml(e, curId)).join("") + "</div>";
      }).join("");
    }
    function curId() { const cur = o.current ? o.current() : null; return cur ? (cur.custom ? "" : cur.id) : null; }
    function rowsOf(box, list0) {
      const entries = [];
      list0.forEach((g) => g.scales.forEach((e) => entries.push(e)));
      return Array.from(box.querySelectorAll("[data-sp-scale]"), (el, k) => ({ el, entry: entries[k] }));
    }

    // The list for the chosen lens, built once per open (and on a lens change).
    function build() {
      const p = prefs();
      lensNow = p.lens;
      pop.querySelectorAll("[data-sp-lens]").forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-sp-lens") === lensNow)));
      const cur = o.current ? o.current() : null;
      const list0 = groups(lensNow, { saved: saved(), recent: liveRecent(p.recent, saved()), custom: cur && cur.custom ? cur : null });
      lensBox.innerHTML = groupsHtml(list0, curId(), true);
      lensRows = rowsOf(lensBox, list0);
      lensEmpty = list0.length ? "" : (lensNow === MINE ? MINE_EMPTY : "");
      filter(true);
    }
    // An empty query shows the lens; a query searches everything, best first.
    function filter(toCurrent) {
      const q = input.value.trim();
      if (!q) {
        resultBox.hidden = true;
        resultBox.innerHTML = "";
        lensBox.hidden = false;
        rows = lensRows;
        empty.textContent = lensEmpty;
        empty.hidden = !lensEmpty;
        const cur = rows.findIndex((r) => r.el.getAttribute("aria-selected") === "true");
        setActive(cur, false);
        if (toCurrent) showCurrent();
        return;
      }
      const found = searchAll(q, saved());
      resultBox.innerHTML = groupsHtml(found, curId(), false);
      resultBox.hidden = false;
      lensBox.hidden = true;
      rows = rowsOf(resultBox, found);
      empty.textContent = found.length ? "" : "No scale matches “" + q + "”.";
      empty.hidden = !empty.textContent;
      list.scrollTop = 0;
      setActive(rows.length ? 0 : -1, false);
    }
    function setActive(i, scroll) {
      rows.forEach((r) => { if (r.el.classList.contains("sp-active")) r.el.classList.remove("sp-active"); });
      lensRows.forEach((r) => { if (r.el.classList.contains("sp-active")) r.el.classList.remove("sp-active"); });
      active = i >= 0 && i < rows.length ? i : -1;
      if (active < 0) { input.removeAttribute("aria-activedescendant"); return; }
      const el = rows[active].el;
      el.classList.add("sp-active");
      input.setAttribute("aria-activedescendant", el.id);
      if (scroll) intoView(el);
    }
    // A row in view inside the list, never half under its group's sticky header; the page never moves.
    function intoView(el) {
      const box = list.getBoundingClientRect(), r = el.getBoundingClientRect();
      const head = el.parentNode.querySelector(".sp-ghead");
      const top = box.top + (head ? head.getBoundingClientRect().height : 0);
      if (r.top < top) list.scrollTop -= top - r.top;
      else if (r.bottom > box.bottom) list.scrollTop += r.bottom - box.bottom;
    }
    // On open and on a lens change: the current scale's row in full, its group's header above it.
    function showCurrent() {
      const row = rows.find((r) => r.el.getAttribute("aria-selected") === "true");
      if (!row) { list.scrollTop = 0; return; }
      const group = row.el.parentNode;
      const head = group.querySelector(".sp-ghead");
      const lt = list.getBoundingClientRect().top - list.scrollTop;
      const gTop = group.getBoundingClientRect().top - lt;
      const rTop = row.el.getBoundingClientRect().top - lt;
      const headH = head ? head.getBoundingClientRect().height : 0;
      // The group from its header when the row fits under it; else the row just under the stuck header.
      const want = rTop + row.el.offsetHeight - gTop <= list.clientHeight ? gTop : rTop - headH;
      list.scrollTop = Math.max(0, Math.round(want));
    }

    function lockPage(on) {
      const root = doc.documentElement;
      root.classList.toggle("sp-locked", !!on);
    }
    function open() {
      if (isOpen()) return;
      input.value = "";
      const sheet = sheetWanted();
      pop.classList.toggle("sp-sheet", sheet);
      // The sheet lives at the end of the page so a closed panel cannot hide it;
      // the popover stays in the field, under the button.
      if (sheet) { if (pop.parentNode !== doc.body) doc.body.appendChild(pop); }
      else {
        if (pop.parentNode !== field) field.appendChild(pop);
        place();
      }
      // On a touch phone the keyboard waits until the player taps the search box
      // (the sheet itself takes focus; Tab reaches the search box and the rows).
      const quiet = sheet && coarse();
      pop.autofocus = quiet;
      input.autofocus = !quiet;
      if (sheet && typeof pop.showModal === "function") { pop.showModal(); lockPage(true); } else pop.show();
      btn.setAttribute("aria-expanded", "true");
      build();
      (quiet ? pop : input).focus({ preventScroll: true });
    }
    // Under the field, its left edge on the field's; anchored right instead
    // when it would run past the window. Set before it shows, so the page never scrolls sideways.
    function place() {
      const f = field.getBoundingClientRect();
      const p = placement({ left: f.left, right: f.right }, doc.documentElement.clientWidth || global.innerWidth);
      pop.style.width = p.width + "px";
      pop.style.left = p.side === "left" ? "0" : "auto";
      pop.style.right = p.side === "right" ? "0" : "auto";
    }
    function close(returnFocus) {
      if (!isOpen()) return;
      pop.close();
      lockPage(false);
      btn.setAttribute("aria-expanded", "false");
      if (returnFocus) btn.focus();
    }
    function choose(id) {
      const p = prefs();
      if (id) {
        if (o.setPrefs) o.setPrefs({ lens: p.lens, recent: pushRecent(liveRecent(p.recent, saved()), id) });
        clearTrail();
      }
      close(true);
      if (id && o.choose) o.choose(id);
    }

    btn.addEventListener("click", () => (isOpen() ? close(true) : open()));
    input.addEventListener("input", () => filter(false));
    input.addEventListener("keydown", (event) => {
      const key = event.key;
      if (key === "Enter") {
        const row = rows[active >= 0 ? active : 0];
        if (row) { event.preventDefault(); choose(row.entry.id); }
        return;
      }
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp"].indexOf(key) < 0 && !((key === "Home" || key === "End") && event.ctrlKey)) return;
      event.preventDefault();
      event.stopPropagation();
      setActive(nextIndex(rows.length, active, key), true);
    });
    pop.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); }
    });
    // A modal sheet: Escape arrives as cancel.
    pop.addEventListener("cancel", (event) => { event.preventDefault(); close(true); });
    pop.addEventListener("close", () => lockPage(false));
    pop.addEventListener("click", (event) => {
      const t = event.target;
      // A tap on the sheet's backdrop lands on the dialog itself.
      if (t === pop && pop.classList.contains("sp-sheet")) { close(true); return; }
      const opt = t.closest("[data-sp-scale]");
      if (opt) { choose(opt.getAttribute("data-sp-scale")); return; }
      const lens = t.closest("[data-sp-lens]");
      if (lens) {
        const id = lens.getAttribute("data-sp-lens");
        if (id !== lensNow) {
          const p = prefs();
          if (o.setPrefs) o.setPrefs({ lens: id, recent: p.recent });
          if (input.value.trim()) { input.value = ""; }
          build();
        }
        return;
      }
      if (t.closest("[data-sp-close]")) close(true);
    });
    // The popover closes when focus or a click goes elsewhere.
    const leave = (event) => {
      const next = event.relatedTarget;
      if (!isOpen() || pop.classList.contains("sp-sheet") || !next || !next.closest) return;
      if (next !== btn && !pop.contains(next)) close(false);
    };
    pop.addEventListener("focusout", leave);
    btn.addEventListener("focusout", leave);
    doc.addEventListener("click", (event) => {
      if (!isOpen() || pop.classList.contains("sp-sheet")) return;
      const t = event.target;
      // A click whose target a re-render has already taken away says nothing about where it landed.
      if (!t || !t.isConnected) return;
      if (t !== btn && !btn.contains(t) && !pop.contains(t)) close(false);
    });
    global.addEventListener && global.addEventListener("resize", () => { if (isOpen() && !pop.classList.contains("sp-sheet")) place(); });

    return { render, open, close, isOpen, slot, button: btn, dialog: pop };
  }

  // ============================ the flow chips (DOM) ===========================
  // opts = {
  //   root: the element the chip row and the explanation slot go in,
  //   id: prefix for element ids,
  //   extras: true when the page draws extra notes (the slot keeps room for their lines),
  //   current(): { id (library id or ""), rootPc, acc, name },
  //   go({ id, rootPc, acc? }): move the page's key and scale,
  //   onChange(): the slot's content changed (the page marks its extra-note buttons),
  // }
  // The row shows for a scale with moves or one a move lands on; the slot for
  // a scale with moves, extra notes or a same-notes line. Both by scale id only.
  function flows(opts) {
    const o = opts || {};
    const root = o.root;
    const pre = o.id || "spf";
    const doc = root.ownerDocument;
    root.innerHTML =
      `<div class="sp-flows" hidden><div class="sp-chips" role="group" aria-labelledby="${pre}Label"></div></div>` +
      `<p class="sp-explain" id="${pre}Explain" aria-live="polite" hidden></p>`;
    const band = root.querySelector(".sp-flows");
    const row = root.querySelector(".sp-chips");
    const slot = root.querySelector(".sp-explain");
    let key = "";
    let idNow = null;
    let more = false;
    let chips = [];
    let shown = [];       // the chips drawn, in order
    let say = null;       // { kind: "extra" | "move" | "focus", key, html, text }
    let held = null;      // what the slot showed before a chip took focus
    let slotHtml = null;
    const heights = new Map();

    function here() { const c = o.current ? o.current() : null; return c && c.id ? c : null; }
    function defaultSay() { const t = sameText(idNow); return t ? { kind: "same", key: "", html: esc(t), text: t } : null; }
    function put(next) {
      const s = next || defaultSay();
      const html = s ? s.html : "";
      slot.classList.toggle("sp-quiet", !s || s.kind === "same");
      if (html === slotHtml) return;
      slotHtml = html;
      slot.innerHTML = html;
    }
    function lineSay(kind, line, k) { return { kind, key: k || "", html: lineHtml(line), text: lineText(line) }; }

    // Every line this scale's slot may hold, for its height: its same-notes
    // line, its extra notes, its chips in focus, and every move that lands on it.
    function candidates(id) {
      const out = [];
      const same = sameText(id);
      if (same) out.push(esc(same));
      const L = SL(), f = SF();
      if (o.extras && L && typeof L.extras === "function") Array.from(L.extras(id)).forEach((x) => out.push(lineHtml(extraLine(x))));
      const wide = { rootPc: 3, acc: "sharp", name: (L.get(id) || {}).name || "" };
      flowChips(id).forEach((c) => out.push(lineHtml(focusLine(c.flow, wide))));
      if (f && L) L.SCALES.forEach((s) => Array.from(f.flowsFrom(s.id)).forEach((x) => {
        if (x.to === id) out.push(lineHtml(moveLine(x, s.id, { rootPc: 3, acc: "sharp", name: s.name })));
      }));
      return out;
    }
    // The slot's height for a scale at the slot's width: the tallest line it
    // may hold, at least one line (two at 600 px and below). Measured once.
    function heightFor(id) {
      const w = Math.round(slot.clientWidth || root.clientWidth);
      if (!w) return 0;
      const k = id + "|" + w;
      if (heights.has(k)) return heights.get(k);
      const probe = doc.createElement("div");
      probe.className = "sp-probe";
      probe.setAttribute("aria-hidden", "true");
      probe.style.width = w + "px";
      probe.innerHTML = candidates(id).map((h) => `<p class="sp-explain">${h}</p>`).join("");
      root.appendChild(probe);
      const lh = parseFloat(getComputedStyle(slot).lineHeight) || 20;
      const narrow = typeof global.matchMedia === "function" && global.matchMedia("(max-width: 600px)").matches;
      let h = Math.ceil(lh * (narrow ? 2 : 1));
      Array.from(probe.children).forEach((p) => { h = Math.max(h, Math.ceil(p.getBoundingClientRect().height)); });
      probe.remove();
      heights.set(k, h);
      return h;
    }
    function fit() {
      if (slot.hidden || !idNow) return;
      const h = heightFor(idNow);
      if (h) slot.style.height = h + "px";
    }

    function render() {
      const cur = here();
      if (!cur || !trailHolds(trail.steps, cur)) { if (trail.steps.length) clearTrail(); }
      const id = cur ? cur.id : null;
      if (id !== idNow) { idNow = id; more = false; if (say && say.kind !== "move") say = null; held = null; }
      const steps = trail.steps;
      const back = steps.length ? steps[steps.length - 1] : null;
      const k = cur ? [cur.id, cur.rootPc, cur.acc, steps.length, more].join("|") : "";
      const L = SL();
      const showBand = !!cur && hasBand(cur.id);
      const showSlot = !!cur && (showBand || !!sameText(cur.id) || (!!o.extras && L && typeof L.extras === "function" && L.extras(cur.id).length > 0));
      root.hidden = !showBand && !showSlot;
      band.hidden = !showBand;
      slot.hidden = !showSlot;
      // The slot: the move just made keeps its line; an extra note's line stays
      // while the scale stays; else the same-notes line.
      if (back && trail.used === back) say = lineSay("move", moveLine(back.flow, back.from.id, back.from), "move");
      else if (say && say.kind === "move") say = null;
      if (k !== key) {
        const focus = focused();
        key = k;
        chips = cur ? flowChips(cur.id) : [];
        // A chip that goes where Back goes is Back: only Back shows.
        const visibleChips = chips.map((c, i) => ({ c, i })).filter(({ c }) => !(back && cur && isBackTarget(steps, { id: c.flow.to, rootPc: mod12(cur.rootPc + c.flow.at) })));
        shown = more ? visibleChips : visibleChips.slice(0, VISIBLE_FLOWS);
        const rest = visibleChips.length - shown.length;
        row.innerHTML = (back ? `<button type="button" class="sp-chip sp-back" data-sp-back>${esc(backText(back))}</button>` : "") +
          (chips.length ? `<span class="sp-flows-label" id="${pre}Label">Moves to</span>` : `<span class="visually-hidden" id="${pre}Label">Moves</span>`) +
          shown.map(({ c, i }) => `<button type="button" class="sp-chip" data-sp-flow="${i}" aria-label="${esc(c.name)}" title="${esc(lineText(focusLine(c.flow, cur)))}">${esc(c.text)}</button>`).join("") +
          (rest > 0 ? `<button type="button" class="sp-chip sp-more" data-sp-more aria-label="${esc("More moves, " + rest + " more")}">More</button>` : "");
        row.scrollLeft = 0;
        edges();
        restore(focus);
      }
      put(say);
      fit();
      if (o.onChange) o.onChange();
    }
    // A fade at a clipped end says the row goes on.
    function edges() {
      const over = row.scrollWidth - row.clientWidth > 1;
      row.classList.toggle("sp-fade-end", over && row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
      row.classList.toggle("sp-fade-start", over && row.scrollLeft > 1);
    }
    function focused() {
      const a = doc.activeElement;
      if (!a || !root.contains(a)) return null;
      return a.hasAttribute("data-sp-more") ? "more" : a.hasAttribute("data-sp-back") ? "back" : "chip";
    }
    // Focus never falls to the page: after a move it goes to Back, after
    // Back or More to the first chip there is.
    function restore(what) {
      if (!what) return;
      const next = (what === "back" ? row.querySelector("[data-sp-back]") : null) ||
        (what === "more" ? row.querySelectorAll("[data-sp-flow]")[VISIBLE_FLOWS] : null) ||
        row.querySelector("[data-sp-back]") || row.querySelector("[data-sp-flow]");
      if (next) next.focus({ preventScroll: true });
    }
    function flowAt(el) {
      const cur = here();
      const i = Number(el.getAttribute("data-sp-flow"));
      return cur && chips[i] ? { chip: chips[i], cur } : null;
    }
    function move(el) {
      const hit = flowAt(el);
      if (!hit) return;
      const { chip, cur } = hit;
      const to = { id: chip.flow.to, rootPc: mod12(cur.rootPc + chip.flow.at) };
      // Back where the last move came from: that is Back.
      if (isBackTarget(trail.steps, to)) { goBack(); return; }
      held = null;
      key = "";
      // The page may keep the old scale (the move was refused): no trail then.
      travel(chip.flow, cur, o.go, here);
      render();
      restore("back");
    }
    function goBack() {
      if (!trail.steps.length) return;
      say = null;
      held = null;
      key = "";
      backOnce(o.go);
      render();
      restore("chip");
    }
    row.addEventListener("click", (event) => {
      const t = event.target;
      if (t.closest("[data-sp-back]")) { goBack(); return; }
      if (t.closest("[data-sp-more]")) { more = true; key = ""; render(); restore("more"); return; }
      const c = t.closest("[data-sp-flow]");
      if (c) move(c);
    });
    row.addEventListener("scroll", edges, { passive: true });
    // Keyboard focus on a chip: the slot says where it goes. Never on hover.
    row.addEventListener("focusin", (event) => {
      const c = event.target.closest ? event.target.closest("[data-sp-flow]") : null;
      if (!c || !(c.matches && c.matches(":focus-visible"))) return;
      const hit = flowAt(c);
      if (!hit) return;
      if (!say || say.kind !== "focus") held = say;
      say = lineSay("focus", focusLine(hit.chip.flow, hit.cur), "focus");
      put(say);
    });
    row.addEventListener("focusout", (event) => {
      if (!say || say.kind !== "focus") return;
      const next = event.relatedTarget;
      if (next && row.contains(next) && next.hasAttribute("data-sp-flow")) return;
      say = held;
      held = null;
      put(say);
    });
    if (typeof ResizeObserver !== "undefined") {
      let w = 0;
      new ResizeObserver((entries) => {
        const nw = Math.round(entries[0].contentRect.width);
        if (nw === w) return;
        w = nw;
        fit();
        edges();
      }).observe(root);
    }

    // An extra note's line in the slot (x = a ScaleLibrary.extras item);
    // the same note again puts the default back.
    function showExtra(x) {
      const k = "extra:" + x.semis;
      if (say && say.key === k) { clearExtra(); return; }
      trail.used = null;
      say = lineSay("extra", extraLine(x), k);
      held = null;
      put(say);
      if (o.onChange) o.onChange();
    }
    function clearExtra() {
      if (!say || say.kind !== "extra") return false;
      say = null;
      put(say);
      if (o.onChange) o.onChange();
      return true;
    }
    function extraKey() { return say && say.kind === "extra" ? say.key : ""; }
    return {
      render, showExtra, clearExtra, extraKey,
      reset: () => { key = ""; more = false; },
      slot, band
    };
  }

  global.ScalePicker = Object.freeze({
    MAX_RECENT, MAX_TRAIL, VISIBLE_FLOWS, MINE, MINE_EMPTY,
    lenses, cleanPrefs, pushRecent, liveRecent, entryOf, mineEntries, groups, fold, formulaQuery, rank, matches, search, searchAll, filterGroups,
    nextIndex, label, buttonName, placement, aliasOf, shortName, zotosOther, flowName,
    relationText, chipText, chipName, flowChips, hasBand, isFlowTarget, changesText, moveLine, focusLine, lineText, lineHtml,
    extraSource, extraLine, sameText,
    trailPush, trailBack, trailHolds, isBackTarget, backText, setProfile, clearTrail, travel, backOnce, trail,
    create, flows, words
  });
})(typeof window !== "undefined" ? window : globalThis);
