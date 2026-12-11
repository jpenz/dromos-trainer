import { createHmac } from "node:crypto";
import { failure, json, methodNotAllowed, requestBody, requestTooLarge } from "./http.js";
import { bearerSession } from "./session.js";
import { researchAvailable, researchInput, researchNote, TIMEOUT_MS } from "./research.js";

// "Research a note". GET: is research set up? POST { text, scale, instrument }:
// one run for a signed-in player. The note and the result are never written
// to the database or to any log. A run keeps only its profile, a salted hash of
// the client address and its time, for the limits below; rows go after two days.
export const PER_HOUR = 6;          // per profile
export const PER_DAY = 20;          // per profile
export const PER_ADDRESS_DAY = 20;  // per client address (hashed)
export const DAILY_CAP = 60;        // across everyone, unless RESEARCH_DAILY_CAP says otherwise

// RESEARCH_DAILY_CAP from the environment: a whole number of runs a day, else 60.
export function dailyCap(env) {
  const raw = env && env.RESEARCH_DAILY_CAP;
  const n = typeof raw === "string" && /^\d{1,6}$/.test(raw.trim()) ? parseInt(raw, 10) : NaN;
  return Number.isInteger(n) && n >= 0 ? n : DAILY_CAP;
}

// The client address as Vercel reports it, never stored: only its HMAC with the session secret.
export function addressHash(request, secret) {
  const h = (request && request.headers) || {};
  const first = (v) => String(Array.isArray(v) ? v[0] : v || "").split(",")[0].trim();
  const address = first(h["x-real-ip"]) || first(h["x-forwarded-for"]) || (request && request.socket && request.socket.remoteAddress) || "unknown";
  if (!secret || secret.length < 32) throw new Error("coach_session_not_configured");
  return createHmac("sha256", secret).update("research-address:" + address.slice(0, 64)).digest("base64url").slice(0, 32);
}

const LIMIT_ERRORS = { service: "rate_limited_service", day: "rate_limited_day", address: "rate_limited_day", hour: "rate_limited_hour" };

// deps = { db, env, adapter, fetchImpl, now, log, timeoutMs } (tests pass stand-ins).
export function createHandler(deps) {
  const d = deps || {};
  const db = d.db;
  const env = () => d.env || process.env;
  const log = d.log || console;
  return async function handler(request, response) {
    if (request.method === "GET") return json(response, 200, { available: researchAvailable(env()) || !!d.adapter });
    if (request.method !== "POST") return methodNotAllowed(response, ["GET", "POST"]);
    if (requestTooLarge(request)) return failure(response, "request_too_large", 413);
    let input;
    try { input = researchInput(requestBody(request)); }
    catch { return failure(response, "bad_request"); }
    let session = null;
    try { session = bearerSession(request); } catch { session = null; }
    if (!session) return failure(response, "unauthorized", 401);
    if (!d.adapter && !researchAvailable(env())) return failure(response, "research_not_configured", 503);
    // One atomic claim: the run is recorded only when every limit has room.
    try {
      const ipHash = addressHash(request, env().COACH_SESSION_SECRET || process.env.COACH_SESSION_SECRET);
      const claim = await db.claimResearchRun({
        profileId: session.profileId, ipHash,
        limits: { hour: PER_HOUR, day: PER_DAY, address: PER_ADDRESS_DAY, service: dailyCap(env()) }
      });
      if (!claim || claim.ok !== true) return failure(response, LIMIT_ERRORS[claim && claim.reason] || "rate_limited_day", 429);
    } catch (error) {
      log.error("research error", "database");
      return failure(response, "research_unavailable", 503);
    }
    // Stop on the player's side closes the connection: the run is aborted with it.
    // (Node fires the request's own "close" once its body is read, so the signal is
    // the response closing before it finished, or the request's "aborted".)
    const controller = new AbortController();
    const gone = () => { if (!response.writableFinished) controller.abort(); };
    const on = (target, name) => { if (target && typeof target.once === "function") target.once(name, gone); };
    const off = (target, name) => { if (target && typeof target.off === "function") target.off(name, gone); };
    on(request, "aborted"); on(response, "close");
    try {
      const result = await researchNote(input, { adapter: d.adapter, env: env(), fetchImpl: d.fetchImpl, signal: controller.signal, timeoutMs: d.timeoutMs || TIMEOUT_MS });
      return json(response, 200, { blocks: result.blocks, sources: result.sources, model: result.model, at: new Date(d.now ? d.now() : Date.now()).toISOString() });
    } catch (error) {
      if (controller.signal.aborted && response.destroyed) return undefined;
      // Only the error's code is logged, never the note or what came back.
      const code = String(error && error.message || "").split(":")[0].replace(/[^a-z_]/g, "").slice(0, 40) || "research_model_error";
      if (code === "research_not_configured") return failure(response, code, 503);
      if (code !== "research_no_sources" && code !== "research_refused") log.error("research error", code);
      const known = ["research_refused", "research_timeout", "research_no_sources", "research_model_error"];
      return failure(response, known.indexOf(code) >= 0 ? code : "research_model_error", 502);
    } finally {
      off(request, "aborted"); off(response, "close");
    }
  };
}
