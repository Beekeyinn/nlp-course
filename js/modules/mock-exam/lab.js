// Lab controller: one store, three phases (setup, exam, results), persistent charts, timer, storage.
import { EXAM, SYLLABUS, buildPaper, clock, markQuestion, retryPaper, samplePaper, scorePaper } from "../../core/mockexam.js";
import { h, setText, store as createStore } from "../../ui/dom.js";
import { renderExam } from "./exam.js";
import { renderResults } from "./results.js";
import { renderSetup } from "./setup.js";
import { clearAttempt, key, loadAttempt, saveAttempt } from "./store.js";
import { createTimer } from "./timer.js";
import { createCoverage, createPacing, createResults } from "./visuals.js";

const TOTAL_MS = EXAM.minutes * 60000;
const SLOTS = EXAM.minutes / EXAM.minutesEach;
const randomSeed = () => 100000 + Math.floor(Math.random() * 900000);
const countBy = (qs) => qs.reduce((c, q) => ((c[q.moduleId] = (c[q.moduleId] ?? 0) + 1), c), {});
const pad = (n) => String(n).padStart(2, "0");
const hhmm = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const NOT_SAVED = "Not saved. This browser blocked or filled its storage, so a refresh would lose your answers.";

/** Builds the lab. Returns { store, onPaper(fn) -> off, getPaper() }. env.visual makes figures. Teardown goes through ctx.track. */
export function buildLab(body, env, data) {
  const { ctx } = env;
  const weights = SYLLABUS;
  const makePaper = (mode, seed, retryOf) =>
    mode === "sample" ? samplePaper(data.pools) : mode === "retry" && retryOf?.length ? retryPaper(data.pools, weights, retryOf, seed) : buildPaper(data.pools, weights, seed);

  // dropped: a record exists but is corrupt or out of date. Say so; Start overwrites it.
  const { attempt: saved, dropped } = loadAttempt((a) => a.questions.every((q) => data.find(q.moduleId, q.problemId)));
  const seed0 = saved?.seed ?? randomSeed();
  const base = saved ? makePaper(saved.mode, saved.seed, saved.retryOf) : makePaper("random", seed0, null);
  // Stored questions win; the rebuilt paper's draw trace is kept only when it still matches them.
  const same = saved && base.questions.length === saved.questions.length && base.questions.every((q, i) => q.moduleId === saved.questions[i].moduleId && q.problemId === saved.questions[i].problemId);
  const store = createStore(
    saved
      ? { phase: saved.phase, mode: saved.mode, seed: seed0, retryOf: saved.retryOf ?? null, paper: { ...base, questions: saved.questions, coverage: countBy(saved.questions), draws: same ? base.draws : [] }, timeUp: Boolean(saved.timeUp), answers: saved.answers, skipped: saved.skipped, ticks: saved.ticks, resumed: true, saveFailed: false }
      : { phase: "setup", mode: "random", seed: seed0, retryOf: null, paper: base, timeUp: false, answers: {}, skipped: {}, ticks: {}, resumed: false, saveFailed: false },
  );

  // Live region for spoken status; cleared first so a repeated message is announced again.
  const live = h("p", { class: "sr-only", role: "status", "aria-live": "polite" });
  const announce = (msg) => {
    live.textContent = "";
    setTimeout(() => (live.textContent = msg), 60);
  };

  // ---- save status (F4) ----
  // Plain text, no live role: "Saved hh:mm" changes often. Only a failure or its recovery is announced, through `live`.
  const saveEl = h("p", { class: "mx-save" });
  const leaveGuard = (e) => {
    e.preventDefault();
    e.returnValue = ""; // legacy browsers need a value to show the prompt
  };
  // Guard is on only while saving fails: a refresh would then lose answers. Removal is also registered through ctx.track below.
  const guardLeave = (on) => (on ? window.addEventListener("beforeunload", leaveGuard) : window.removeEventListener("beforeunload", leaveGuard));
  // defer: return the message instead of announcing, so the caller can join it with its own (a second announce would replace it).
  function paintSave(ok, defer = false) {
    setText(saveEl, ok ? `Saved ${hhmm()}` : NOT_SAVED);
    saveEl.classList.toggle("is-bad", !ok);
    if (ok !== store.get().saveFailed) return "";
    store.set({ saveFailed: !ok });
    guardLeave(!ok);
    const msg = ok ? "Saving works again." : NOT_SAVED;
    if (defer) return msg;
    announce(msg);
    return "";
  }
  const say = (note, msg) => announce(note ? `${note} ${msg}` : msg);
  function clearSave() {
    store.set({ saveFailed: false });
    guardLeave(false);
    setText(saveEl, "");
    saveEl.classList.remove("is-bad");
  }

  const tickSubs = new Set();
  let lastSlot = 0;
  let lastLeftMin = Infinity;
  let sinceSave = 0;
  const timer = createTimer(TOTAL_MS, {
    onTick(e) {
      tickSubs.forEach((fn) => fn(e));
      if (store.get().phase !== "exam" || !timer.running()) return;
      const slot = Math.floor(e / (EXAM.minutesEach * 60000));
      if (slot > lastSlot && slot < SLOTS) announce(`${slot * EXAM.minutesEach} minutes used. Question slot ${slot + 1} of ${SLOTS} begins.`);
      lastSlot = Math.max(lastSlot, slot);
      const leftMin = Math.ceil((TOTAL_MS - e) / 60000);
      if ([10, 5, 1].includes(leftMin) && leftMin < lastLeftMin) announce(`${leftMin} minute${leftMin > 1 ? "s" : ""} left.`);
      lastLeftMin = Math.min(lastLeftMin, leftMin);
      if (++sinceSave >= 20) (persist(), (sinceSave = 0));
    },
    onEnd() {
      store.set({ timeUp: true });
      say(persist(true), "Time is up. Stop writing, finish the exam and mark yourself.");
    },
  });

  function persist(defer = false) {
    const s = store.get();
    if (s.phase === "setup") return "";
    return paintSave(saveAttempt({ v: 1, phase: s.phase, mode: s.mode, seed: s.seed, retryOf: s.retryOf, questions: s.paper.questions, elapsedMs: timer.elapsed(), timeUp: s.timeUp, answers: s.answers, skipped: s.skipped, ticks: s.ticks }), defer === true);
  }
  let saveTimer = 0;
  const persistSoon = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 400);
  };

  // ---- figures (always present: coverage, pacing, results) ----
  const charts = h("details", { class: "mx-charts", open: true }, h("summary", {}, "Charts: coverage, pacing, results"));
  const strip = h("div", { class: "mx-strip" });
  charts.append(strip);
  const cov = createCoverage(env.visual(strip, "coverage", { title: "Paper coverage against the syllabus", caption: "Outline bar: syllabus weight. Solid bar: share of this paper's questions. One paper is lumpy; many papers average out to the weights." }));
  const pace = createPacing(env.visual(strip, "pacing", { title: `Pacing: ${SLOTS} ${EXAM.minutesEach}-minute slots`, caption: "The bar fills as time passes. Aim to finish one question per slot; the extra question is your spare." }));
  const res = createResults(env.visual(strip, "results", { title: "Results breakdown", caption: `Marks per question after you finish. Only the best ${EXAM.attempt} count.` }));

  const answeredCount = () => {
    const s = store.get();
    return s.paper.questions.filter((q) => {
      const a = s.answers[key(q)];
      return !s.skipped[key(q)] && a && (a.text?.trim() || a.parts.some((p) => p.trim()));
    }).length;
  };

  function refreshCharts() {
    const s = store.get();
    cov.update(s.paper, weights, data.titles);
    const e = s.phase === "setup" ? 0 : timer.elapsed();
    pace.update(e, answeredCount(), s.phase !== "setup");
    if (s.phase === "results") {
      const marked = s.paper.questions.map((q) => markQuestion(data.find(q.moduleId, q.problemId), { skipped: Boolean(s.skipped[key(q)]), parts: s.answers[key(q)]?.parts ?? [], ticks: s.ticks[key(q)] ?? [] }, { max: q.marks }));
      const awards = marked.map((m, i) => ({ skipped: Boolean(s.skipped[key(s.paper.questions[i])]), earned: m.earned }));
      res.update(scorePaper(s.paper, awards).perQuestion, data.titles);
    } else res.update(null, data.titles);
  }
  tickSubs.add((e) => pace.update(e, answeredCount(), store.get().phase !== "setup"));

  // ---- panel ----
  const panel = h("div", { class: "mx-panel" });
  let phaseOff = null;
  const S = {
    ctx,
    env,
    data,
    store,
    weights,
    timer,
    live,
    saveEl,
    announce,
    persist,
    persistSoon,
    makePaper,
    randomSeed,
    refreshCharts,
    answeredCount,
    onTick: (fn) => (tickSubs.add(fn), () => tickSubs.delete(fn)),
    root: body,
    actions: {},
  };

  function show(phase, { focus = true } = {}) {
    phaseOff?.();
    panel.replaceChildren();
    panel.dataset.phase = phase;
    phaseOff = { setup: renderSetup, exam: renderExam, results: renderResults }[phase](panel, S);
    charts.open = phase !== "exam";
    refreshCharts();
    if (focus) panel.querySelector("[data-phase-title]")?.focus({ preventScroll: false });
  }

  const dropNote = dropped
    ? h("p", { class: "mx-note" }, h("strong", {}, "Saved attempt discarded. "), "An older saved attempt did not match this version of the problem bank, or was damaged, so it was not loaded. Your next exam replaces it in this browser.")
    : null;

  S.actions.start = () => {
    dropNote?.remove();
    timer.set(0);
    lastSlot = 0;
    lastLeftMin = Infinity;
    store.set({ phase: "exam", timeUp: false, answers: {}, skipped: {}, ticks: {}, resumed: false });
    const note = persist(true);
    show("exam");
    timer.start();
    say(note, `Exam started. ${EXAM.minutes} minutes on the clock.`);
  };

  S.actions.finish = async () => {
    const s = store.get();
    if (!s.timeUp) {
      const left = clock(TOTAL_MS - timer.elapsed());
      const blank = s.paper.questions.filter((q) => !s.skipped[key(q)]).length - answeredCount();
      const ok = await ctx.dialog.confirmDialog(body, {
        title: "Finish the exam?",
        body: h("p", {}, `You still have ${left} on the clock. Finishing stops the timer and opens marking; you cannot return to writing.`, blank > 0 ? ` ${blank} question${blank > 1 ? "s are" : " is"} not skipped and still blank.` : ""),
        confirm: "Finish and mark",
        cancel: "Keep working",
      });
      if (!ok) return;
    }
    timer.pause();
    store.set({ phase: "results" });
    const note = persist(true);
    show("results");
    say(note, "Exam finished. Compare each answer with the model answer and tick the marks you earned.");
  };

  S.actions.discard = async () => {
    const ok = await ctx.dialog.confirmDialog(body, {
      title: "Discard this attempt?",
      body: h("p", {}, "Your answers, marks and timer are deleted from this browser. This cannot be undone."),
      confirm: "Discard attempt",
      cancel: "Keep attempt",
      danger: true,
    });
    if (!ok) return;
    timer.set(0);
    clearAttempt();
    clearSave();
    const seed = randomSeed();
    store.set({ phase: "setup", mode: "random", seed, retryOf: null, paper: makePaper("random", seed, null), timeUp: false, answers: {}, skipped: {}, ticks: {}, resumed: false });
    show("setup");
    announce("Attempt discarded. Set up a new paper.");
  };

  // F20: the stored result stays on disk until Start overwrites it, and setup is reachable only from results through the three
  // actions below, so one confirm here covers Start too. Cancel ("Back to my results") leaves the results view untouched.
  const okToLeaveResults = (confirm) =>
    ctx.dialog.confirmDialog(body, {
      title: "Leave your marked result?",
      body: h("p", {}, "Starting the next exam replaces the result saved in this browser: your answers, ticks and score. This cannot be undone."),
      confirm,
      cancel: "Back to my results",
      danger: true,
    });
  // Setup keeps the stored result until Start replaces it, so a refresh still shows the last marked paper.
  const toSetup = (patch) => {
    timer.pause();
    clearSave(); // setup never holds the leave guard; a failed save is re-detected on Start
    store.set({ phase: "setup", timeUp: false, resumed: false, ...patch });
    show("setup");
  };
  S.actions.newPaper = async () => {
    if (!(await okToLeaveResults("Set up a new paper"))) return;
    const seed = randomSeed();
    toSetup({ mode: "random", seed, retryOf: null, paper: makePaper("random", seed, null) });
  };
  S.actions.retake = async () => {
    if (!(await okToLeaveResults("Set up a retake"))) return;
    const s = store.get();
    toSetup({ paper: { ...s.paper } }); // the marked paper itself: a rebuild may differ if the bank changed
  };
  S.actions.retryWeak = async (moduleIds) => {
    if (!(await okToLeaveResults("Set up a retry"))) return;
    const seed = randomSeed();
    toSetup({ mode: "retry", seed, retryOf: moduleIds, paper: makePaper("retry", seed, moduleIds) });
  };

  const paperSubs = new Set();
  let lastPaper = null;
  const off = store.on((s) => {
    if (s.paper !== lastPaper) {
      lastPaper = s.paper;
      refreshCharts();
      paperSubs.forEach((fn) => fn(s.paper, s));
    }
  });

  // Refresh or tab close: save the exact elapsed time (timer stays paused on return).
  const onHide = () => persist();
  window.addEventListener("pagehide", onHide);
  // Restore the timer before cleanup can run: ctx.track runs it at once if the shell already disposed, and persist() would save elapsedMs 0.
  if (store.get().phase !== "setup") {
    timer.set(saved.elapsedMs);
    lastSlot = Math.floor(saved.elapsedMs / (EXAM.minutesEach * 60000));
    lastLeftMin = Math.ceil((TOTAL_MS - saved.elapsedMs) / 60000);
  }
  // Registered before first render so a failed mount still cleans up.
  ctx.track(() => {
    clearTimeout(saveTimer);
    if (store.get().phase !== "setup") persist(); // before removals: a failed save may re-arm the guard
    window.removeEventListener("pagehide", onHide);
    window.removeEventListener("beforeunload", leaveGuard);
    timer.destroy();
    phaseOff?.();
    off();
  });

  body.append(live, ...(dropNote ? [dropNote] : []), charts, panel);
  if (dropNote) announce("Saved attempt discarded. It was out of date or damaged.");
  lastPaper = store.get().paper;
  show(store.get().phase, { focus: false });
  paperSubs.forEach((fn) => fn(lastPaper, store.get()));

  return {
    store,
    getPaper: () => store.get().paper,
    onPaper(fn) {
      paperSubs.add(fn);
      fn(store.get().paper, store.get());
      return () => paperSubs.delete(fn);
    },
  };
}
