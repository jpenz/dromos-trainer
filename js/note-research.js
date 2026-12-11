/* note-research.js: "Research a note", the browser side.
 *
 * window.NoteResearch
 *   configure({ fetch, token(), instrument(), nameOf(scaleId), online() }):
 *     js/app.js wires the Coach's session token, the instrument's name and
 *     the scale names. Tests pass stand-ins.
 *   available(): a promise of true or false. True only when the Coach has a
 *     session token and GET /api/notes says research is set up. The server is
 *     asked once per visit; any failure, or being offline, is false.
 *   ready(): the same answer, now, without asking (false until asked).
 *   payload(note): exactly what Send sends: { text, scale, instrument }.
 *   run(note, { signal }): one POST /api/notes with the Coach's bearer token.
 *     -> { ok: true, research } or { ok: false, code, message }.
 *   start(store, note) / stop(id) / state(id) / clear(id): a run kept by note
 *     id, so it lands on its note even if the player left the scale or the
 *     page. A run remembers the exact text it sent: a result for a note whose
 *     text changed meanwhile is saved as made for an earlier version. Every
 *     way a run can end is recorded (it never stays running). state(id) is
 *     { running, sent } or { error: { code, message, retry, sent, kept } }.
 *     Each change fires "dromos:research" on window with
 *     { id, outcome: "available" | "started" | "saved" | "stopped" | "failed" | "gone", message }.
 *   status() / clearStatus(id): the page's one line next to a sheet's title:
 *     { kind: "running" | "ready" | "failed", id } or null.
 *
 * A note never leaves the device unless the player presses Send: nothing
 * here runs a POST any other way, and the POST carries the note's text, its
 * scale's name and the instrument's name, nothing else.
 */
(function (global) {
  "use strict";

  const MESSAGES = {
    not_signed_in: "Not signed in to the Coach service on this device. Open the Coach page once, then try again.",
    rate_limited_day: "You have used today's research runs. Try again tomorrow.",
    rate_limited_hour: "You have used this hour's research runs. Try again in an hour.",
    rate_limited_service: "Research has reached today's limit for everyone. Try again tomorrow.",
    research_no_sources: "No sources found for this note. Nothing was saved. Try adding a name, a tune or a place to the note.",
    research_refused: "The AI service would not research this note. Nothing was saved.",
    research_model_error: "The AI service had a problem. Nothing was saved. Try again later.",
    research_timeout: "The AI service took too long. Nothing was saved. Try again.",
    research_not_configured: "Research is not available right now. Nothing was saved.",
    research_unavailable: "Research is not available right now. Nothing was saved.",
    unreachable: "Could not reach the research service. Check your connection and try again. Nothing was saved.",
    offline: "You are offline. Research needs a connection.",
    bad_request: "This note could not be sent. Nothing was saved. Try shortening the note.",
    client_error: "Research stopped on this device. Nothing was saved. Reload the app, then try again.",
    save_failed: "Could not save on this device. The research is kept only until you close or reload the app. Export your notes to keep it."
  };
  // A failure where pressing Try again can work (the rest need something else first).
  const RETRY = ["research_model_error", "research_timeout", "unreachable", "offline", "research_unavailable"];
  const MN = () => global.MyNotes;
  let cfg = {
    fetch: (...a) => global.fetch(...a),
    token: () => "",
    instrument: () => "",
    nameOf: () => "",
    online: () => !global.navigator || global.navigator.onLine !== false
  };
  let asked = null;      // the GET's promise, once per visit
  let answer = false;    // what it said
  const runs = new Map(); // note id -> { controller } while running, or { error }

  function configure(options) {
    cfg = Object.assign({}, cfg, options || {});
  }
  function emit(id, outcome, message) {
    if (typeof global.dispatchEvent !== "function" || typeof global.CustomEvent !== "function") return;
    global.dispatchEvent(new global.CustomEvent("dromos:research", { detail: { id, outcome, message: message || "" } }));
  }
  const token = () => { try { return String(cfg.token() || ""); } catch (error) { return ""; } };
  function ready() { return answer && !!token(); }
  function available() {
    if (!token() || !cfg.online()) return Promise.resolve(false);
    if (!asked) {
      asked = Promise.resolve().then(() => cfg.fetch("/api/notes", { method: "GET", headers: { Accept: "application/json" } }))
        .then((r) => (r && r.ok ? r.json() : null))
        .then((data) => !!(data && data.available === true), () => false)
        .then((yes) => { answer = yes; if (yes) emit("", "available"); return yes; });
    }
    return asked.then((yes) => yes && !!token());
  }
  // For tests: forget the visit's answer and every run.
  function reset() { asked = null; answer = false; runs.forEach((r) => r.controller && r.controller.abort()); runs.clear(); status = null; }

  function payload(note) {
    const n = note || {};
    let scale = "";
    try { scale = n.scale ? String(cfg.nameOf(n.scale) || "") : ""; } catch (error) { scale = ""; }
    let instrument = "";
    try { instrument = String(cfg.instrument() || ""); } catch (error) { instrument = ""; }
    return { text: String(n.text || ""), scale: scale.slice(0, 80), instrument: instrument.slice(0, 80) };
  }
  const fail = (code) => ({ ok: false, code: MESSAGES[code] ? code : "research_model_error", message: MESSAGES[code] || MESSAGES.research_model_error });
  async function run(note, options) {
    const o = options || {};
    const t = token();
    if (!t) return fail("not_signed_in");
    if (!cfg.online()) return fail("offline");
    if (o.signal && o.signal.aborted) return { ok: false, code: "stopped", message: "" };
    let response;
    try {
      response = await cfg.fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + t },
        body: JSON.stringify(payload(note)),
        signal: o.signal
      });
    } catch (error) {
      if (o.signal && o.signal.aborted) return { ok: false, code: "stopped", message: "" };
      return fail(cfg.online() ? "unreachable" : "offline");
    }
    let data = null;
    try { data = await response.json(); } catch (error) {
      data = null;
      // The connection dropped while the answer was coming in.
      if (response.ok && !(o.signal && o.signal.aborted)) return fail(cfg.online() ? "unreachable" : "offline");
    }
    if (o.signal && o.signal.aborted) return { ok: false, code: "stopped", message: "" };
    if (!response.ok) {
      const code = data && typeof data.error === "string" ? data.error : "";
      if (response.status === 401) return fail("not_signed_in");
      if (code === "research_not_configured") answer = false;
      if (response.status === 413) return fail("bad_request");
      if (MESSAGES[code]) return fail(code);
      if (response.status === 400 || response.status === 413) return fail("bad_request");
      if (response.status === 0 || response.status >= 520) return fail("unreachable");
      return fail("research_model_error");
    }
    const research = MN() && data ? MN().cleanResearch({ at: data.at, model: data.model, blocks: data.blocks, sources: data.sources }) : null;
    return research ? { ok: true, research } : fail("research_no_sources");
  }

  // id -> { controller, sent } while running, or { error: { code, message, retry, sent } } after a failure.
  // The page's one status (next to a sheet's title): { kind: "running" | "ready" | "failed", id } or null.
  let status = null;
  function state(id) {
    const r = runs.get(id);
    return r ? (r.controller ? { running: true, sent: r.sent } : { error: r.error }) : null;
  }
  function getStatus() { return status ? Object.assign({}, status) : null; }
  function clearStatus(id) { if (status && (id == null || status.id === id) && status.kind !== "running") { status = null; return true; } return false; }
  function clear(id) { const r = runs.get(id); if (r && !r.controller) { runs.delete(id); return true; } return false; }
  function stop(id) { const r = runs.get(id); if (r && r.controller) r.controller.abort(); }
  function failed(id, code, sent) {
    const message = MESSAGES[code] || MESSAGES.research_model_error;
    runs.set(id, { error: { code, message, retry: RETRY.indexOf(code) >= 0, sent } });
    status = { kind: "failed", id };
    emit(id, "failed", message);
  }
  // One run for one note. It remembers the exact text it sent: a result that lands
  // after the note changed (here or in another tab) is kept as made for an earlier
  // version. Every way it can end is recorded; it never stays "running".
  function start(store, note) {
    // Only while the service is set up and the Coach session is here; one run a note at a time.
    if (!ready() || !store || !note || !note.id || (runs.get(note.id) || {}).controller) return false;
    const id = note.id;
    const sent = String(note.text || "");
    const controller = typeof AbortController === "function" ? new AbortController() : { signal: undefined, abort() {} };
    runs.set(id, { controller, sent });
    status = { kind: "running", id };
    emit(id, "started");
    const mine = () => (runs.get(id) || {}).controller === controller;
    const land = (r) => {
      if (!mine()) return;
      if (r.code === "stopped") { runs.delete(id); status = null; emit(id, "stopped", "Research stopped"); return; }
      if (!r.ok) { failed(id, r.code, sent); return; }
      const now = typeof store.get === "function" ? store.get(id) : null;
      if (!now) { runs.delete(id); status = null; emit(id, "gone"); return; }
      const stale = now.text !== sent;
      const saved = store.setResearch(id, Object.assign({}, r.research, { stale }));
      if (!saved || !saved.ok) { runs.delete(id); status = null; emit(id, "gone"); return; }
      if (saved.saved === false) {
        runs.set(id, { error: { code: "save_failed", message: MESSAGES.save_failed, retry: false, sent, kept: true } });
        status = { kind: "ready", id };
        emit(id, "saved", MESSAGES.save_failed);
        return;
      }
      runs.delete(id);
      status = { kind: "ready", id };
      emit(id, "saved", stale ? "Research ready, made for an earlier version of the note" : "Research ready");
    };
    Promise.resolve()
      .then(() => run(note, { signal: controller.signal }))
      .then(land)
      .catch(() => { if (mine()) failed(id, "client_error", sent); });
    return true;
  }

  global.NoteResearch = Object.freeze({ MESSAGES, configure, available, ready, reset, payload, run, start, stop, state, clear, status: getStatus, clearStatus });
})(typeof window !== "undefined" ? window : globalThis);
