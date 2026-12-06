/* take-recorder.js - record a run, listen back, keep the best one (FR-90).
 *
 * Pure parts (tested in node): the shelf that holds the takes (newest first,
 * a cap on takes that are not kept, kept takes never pushed out), labels and
 * clock formatting, the recording format choice, and how late to play the
 * app's own sound into the take so it lines up with the player.
 *
 * Browser part: the microphone goes to a recording destination on the SAME
 * audio context as playback and never to the speakers. With "include the
 * click" on (headphones), the app's output is mixed into the take, delayed
 * by the measured round trip, so the take holds the click and the player in
 * time. On speakers the microphone already hears the click in the room.
 */
(function () {
  "use strict";

  const FORMATS = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];

  function pickFormat(isSupported) {
    for (let i = 0; i < FORMATS.length; i++) if (isSupported(FORMATS[i])) return FORMATS[i];
    return "";
  }

  function extensionFor(mime) {
    if (/mp4/.test(mime)) return "m4a";
    if (/ogg/.test(mime)) return "ogg";
    return "webm";
  }

  function clock(seconds) {
    const whole = Math.max(0, Math.round(seconds || 0));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  }

  // "Take 3 · 84 BPM · 0:32", plus the loop score when any loop was scored.
  function label(take) {
    const parts = [`Take ${take.number}`, `${take.bpm} BPM`, clock(take.seconds)];
    if (take.loops) parts.push(`${take.clean} of ${take.loops} loop${take.loops === 1 ? "" : "s"} clean`);
    return parts.join(" · ");
  }

  function fileName(take) {
    const slug = String(take.title || "take").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "take";
    return `dromos-${slug}-take-${take.number}-${take.bpm}bpm.${extensionFor(take.mime || "")}`;
  }

  // Seconds to hold the app's sound back in the take: the measured round
  // trip when the mic was calibrated, the audio device's own figures if not.
  function mixDelay(calibration, context) {
    let delay = calibration && typeof calibration.latency === "number" ? calibration.latency
      : ((context && context.outputLatency) || 0) + ((context && context.baseLatency) || 0);
    if (!(delay > 0)) delay = 0;
    return Math.min(0.5, delay);
  }

  // Newest first. Takes the player kept are never pushed out; of the rest
  // only the newest `cap` stay. add() returns the takes that fell off, so
  // the caller can free their audio.
  function createShelf(cap) {
    const limit = cap || 6;
    let takes = [];
    let counter = 0;
    function trim() {
      const dropped = [];
      let loose = 0;
      takes = takes.filter((take) => {
        if (take.kept) return true;
        loose += 1;
        if (loose <= limit) return true;
        dropped.push(take);
        return false;
      });
      return dropped;
    }
    return {
      add(take) {
        counter += 1;
        const entry = Object.assign({ kept: false, loops: 0, clean: 0 }, take, { id: `take-${counter}`, number: counter });
        takes.unshift(entry);
        return { take: entry, dropped: trim() };
      },
      keep(id, kept) {
        const take = takes.find((item) => item.id === id);
        if (take) take.kept = kept == null ? !take.kept : !!kept;
        return { take: take || null, dropped: trim() };
      },
      remove(id) {
        const take = takes.find((item) => item.id === id) || null;
        takes = takes.filter((item) => item.id !== id);
        return take;
      },
      get(id) { return takes.find((item) => item.id === id) || null; },
      list() { return takes.slice(); },
      size() { return takes.length; }
    };
  }

  function selfTest() {
    const results = [];
    const check = (name, pass, detail) => results.push({ name, pass: !!pass, detail: pass ? "" : detail || "" });
    check("the first supported format wins", pickFormat((mime) => mime === "audio/mp4" || mime === "audio/webm") === "audio/mp4");
    check("no supported format falls back to the browser default", pickFormat(() => false) === "");
    check("clock reads minutes and seconds", clock(92.4) === "1:32" && clock(0) === "0:00" && clock(7) === "0:07");
    const shelf = createShelf(3);
    const added = [];
    for (let i = 0; i < 3; i++) added.push(shelf.add({ bpm: 84, seconds: 30 + i }).take);
    check("takes are numbered in order, newest first", shelf.list()[0].number === 3 && shelf.list()[2].number === 1);
    shelf.keep(added[0].id, true);
    const fourth = shelf.add({ bpm: 88, seconds: 20 });
    check("a kept take is not counted against the cap", fourth.dropped.length === 0 && shelf.size() === 4);
    const fifth = shelf.add({ bpm: 88, seconds: 20 });
    check("the oldest loose take falls off, the kept one stays", fifth.dropped.length === 1 && fifth.dropped[0].number === 2 && shelf.get(added[0].id) !== null);
    const released = shelf.keep(added[0].id, false);
    check("letting a kept take go applies the cap again", released.dropped.length === 1 && released.dropped[0].number === 1, JSON.stringify(released.dropped.map((take) => take.number)));
    check("a removed take is handed back and gone", shelf.remove(fifth.take.id).number === 5 && shelf.get(fifth.take.id) === null);
    check("the label carries number, tempo and length", label({ number: 2, bpm: 96, seconds: 61 }) === "Take 2 · 96 BPM · 1:01");
    check("the label adds the loop score when loops were scored", label({ number: 2, bpm: 96, seconds: 61, loops: 4, clean: 3 }) === "Take 2 · 96 BPM · 1:01 · 3 of 4 loops clean");
    check("the file name is safe and says what it is", fileName({ title: "Scale roads: box, then the soloing shapes", number: 4, bpm: 84, mime: "audio/mp4" }) === "dromos-scale-roads-box-then-the-soloing-shapes-take-4-84bpm.m4a");
    check("the mix delay uses the calibrated round trip", mixDelay({ latency: 0.12 }, { outputLatency: 0.02, baseLatency: 0.01 }) === 0.12);
    check("without calibration the device figures stand in", Math.abs(mixDelay(null, { outputLatency: 0.02, baseLatency: 0.01 }) - 0.03) < 1e-9);
    check("the mix delay is never negative or longer than half a second", mixDelay({ latency: -1 }, null) === 0 && mixDelay({ latency: 3 }, null) === 0.5);
    return { ok: results.every((result) => result.pass), results };
  }

  // ---- Browser: one microphone stream, one recording per run ---------------
  function createRecorder() {
    let stream = null, source = null, destination = null, tap = null, delay = null, mixGain = null;
    let recorder = null, startedAt = 0, context = null, mime = "";
    async function arm(ctx) {
      if (stream) return;
      if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("unsupported");
      context = ctx;
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false
      });
      source = ctx.createMediaStreamSource(stream);
      destination = ctx.createMediaStreamDestination();
      source.connect(destination); // to the take only, never to the speakers
    }
    function disarm() {
      if (recorder && recorder.state !== "inactive") try { recorder.stop(); } catch (error) { /* already stopped */ }
      recorder = null;
      unmix();
      if (source) try { source.disconnect(); } catch (error) { /* already gone */ }
      if (stream) stream.getTracks().forEach((track) => track.stop());
      stream = source = destination = null;
    }
    function unmix() {
      if (tap && delay) try { tap.disconnect(delay); } catch (error) { /* not connected */ }
      if (delay) try { delay.disconnect(); } catch (error) { /* already gone */ }
      if (mixGain) try { mixGain.disconnect(); } catch (error) { /* already gone */ }
      tap = delay = mixGain = null;
    }
    // options: { appOutput: AudioNode, includeApp: boolean, delay: seconds }
    function start(options) {
      if (!stream || !destination) throw new Error("not armed");
      if (recorder && recorder.state !== "inactive") return;
      const opts = options || {};
      unmix();
      if (opts.includeApp && opts.appOutput) {
        tap = opts.appOutput;
        delay = context.createDelay(1);
        delay.delayTime.value = Math.max(0, Math.min(0.5, opts.delay || 0));
        mixGain = context.createGain();
        mixGain.gain.value = 0.8;
        tap.connect(delay); delay.connect(mixGain); mixGain.connect(destination);
      }
      mime = pickFormat((type) => MediaRecorder.isTypeSupported(type));
      recorder = mime ? new MediaRecorder(destination.stream, { mimeType: mime }) : new MediaRecorder(destination.stream);
      // Each recording owns its chunks: a stopped take's last data must not
      // land in the next take when Start follows Stop at once.
      const chunks = [];
      recorder.takeChunks = chunks;
      recorder.ondataavailable = (event) => { if (event.data && event.data.size) chunks.push(event.data); };
      startedAt = context.currentTime;
      recorder.start();
    }
    // Resolves with { blob, seconds, mime }, or null when nothing was recording.
    function stop() {
      const active = recorder;
      if (!active || active.state === "inactive") return Promise.resolve(null);
      const seconds = context.currentTime - startedAt;
      recorder = null;
      return new Promise((resolve) => {
        active.onstop = () => {
          const type = active.mimeType || mime || "audio/webm";
          resolve({ blob: new Blob(active.takeChunks || [], { type }), seconds, mime: type });
        };
        try { active.stop(); } catch (error) { resolve(null); }
      });
    }
    return { arm, disarm, start, stop, armed: () => !!stream, recording: () => !!recorder && recorder.state === "recording" };
  }

  window.TakeRecorder = { FORMATS, pickFormat, extensionFor, clock, label, fileName, mixDelay, createShelf, createRecorder, selfTest };
})();
