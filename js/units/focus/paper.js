// Exam focus practice paper: six fixed questions, attempt any five, 90-minute timer with Pause, then model answers and self-marking.
// Own storage record per paper (store.js). The mock exam engine and its saved attempt are not touched; only its timer is reused.
import { clock } from "../../core/mockexam.js";
import { createTimer } from "../../modules/mock-exam/timer.js";
import { h, setText, uid } from "../../ui/dom.js";
import { computeQuestion } from "./compute.js";
import { KIND, letter, modelAnswer, plural, schemeAndMistakes } from "./kit.js";
import { clearAttempt, loadAttempt, saveAttempt } from "./store.js";
import { questionById } from "./text/questions.js";
import { paperById } from "./text/papers.js";

const ANSWER_MAX = 6000; // six questions of answers stay far below the storage quota
const NOT_SAVED = "Not saved. This browser blocked or filled its storage, so a refresh would lose your answers.";
const pad = (n) => String(n).padStart(2, "0");
const hhmm = () => `${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;
const num = (v, max) => Math.min(max, Math.max(0, Number.isFinite(Number(v)) ? Number(v) : 0));

/** Marks of one question: its part marks, each kept between 0 and the part's maximum. marks may be missing or damaged. */
export const questionMarks = (q, marks = []) => q.parts.reduce((t, p, i) => t + num(marks?.[i], p.marks), 0);

/** Paper score: the best `paper.attempt` marks among questions not skipped. a = a saved attempt. */
export function paperScore(paper, a) {
  const earned = paper.questions.filter((id) => !a.skipped?.[id]).map((id) => questionMarks(questionById[id], a.marks?.[id]));
  return earned.sort((x, y) => y - x).slice(0, paper.attempt).reduce((t, x) => t + x, 0);
}

/** One line for the overview: where a saved attempt of this paper stands, or "" when there is none. */
export function attemptLine(paper) {
  const a = loadAttempt(paper.id);
  if (!a) return "";
  return a.phase === "review" ? `Marked: ${paperScore(paper, a)} of ${paper.totalMarks}` : `In progress: ${clock(a.elapsedMs)} used of ${paper.durationMinutes}:00`;
}

export function mountPaper(root, ctx) {
  const paper = paperById[ctx.page.paper];
  const qs = paper.questions.map((id) => questionById[id]);
  const values = Object.fromEntries(qs.map((q) => [q.id, computeQuestion(q)]));
  const totalMs = paper.durationMinutes * 60000;
  const saved = loadAttempt(paper.id);
  const fresh = () => ({
    phase: "ready",
    timeUp: false,
    resumed: false,
    saveFailed: false,
    answers: Object.fromEntries(qs.map((q) => [q.id, q.parts.map(() => "")])),
    skipped: {},
    marks: Object.fromEntries(qs.map((q) => [q.id, q.parts.map(() => 0)])),
  });
  const S = fresh();
  if (saved) {
    // saved record rebuilt against this paper: a changed question bank cannot break it
    Object.assign(S, { phase: saved.phase, timeUp: Boolean(saved.timeUp), resumed: true, skipped: { ...saved.skipped } });
    for (const q of qs) {
      S.answers[q.id] = q.parts.map((_, i) => String(saved.answers?.[q.id]?.[i] ?? "").slice(0, ANSWER_MAX));
      S.marks[q.id] = q.parts.map((p, i) => num(saved.marks?.[q.id]?.[i], p.marks));
    }
  }

  const live = h("p", { class: "sr-only", role: "status", "aria-live": "polite" });
  const announce = (msg) => {
    live.textContent = "";
    setTimeout(() => (live.textContent = msg), 60); // cleared first so a repeated message is spoken again
  };
  const host = h("div", { class: "fp" });
  root.append(live, host);

  // ---- saving ----
  const saveEl = h("p", { class: "fp-save" });
  const guard = (e) => (e.preventDefault(), (e.returnValue = ""));
  function paintSave(ok) {
    setText(saveEl, ok ? `Saved ${hhmm()}` : NOT_SAVED);
    saveEl.classList.toggle("is-bad", !ok);
    if (ok === !S.saveFailed) return;
    S.saveFailed = !ok;
    // a failed save arms the leave prompt: a refresh would lose the answers
    window[ok ? "removeEventListener" : "addEventListener"]("beforeunload", guard);
    announce(ok ? "Saving works again." : NOT_SAVED);
  }
  const snapshot = () => ({ v: 1, phase: S.phase, elapsedMs: timer.elapsed(), timeUp: S.timeUp, answers: S.answers, skipped: S.skipped, marks: S.marks });
  function persist() {
    if (S.phase === "ready") return;
    paintSave(saveAttempt(paper.id, snapshot()));
  }
  let saveTimer = 0;
  const persistSoon = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 400);
  };

  // ---- timer ----
  const tickSubs = new Set();
  let lastLeft = Infinity;
  let sinceSave = 0;
  const timer = createTimer(totalMs, {
    onTick(e) {
      tickSubs.forEach((fn) => fn(e));
      if (S.phase !== "exam" || !timer.running()) return;
      const left = Math.ceil((totalMs - e) / 60000);
      if ([10, 5, 1].includes(left) && left < lastLeft) announce(`${plural(left, "minute")} left.`);
      lastLeft = Math.min(lastLeft, left);
      if (++sinceSave >= 20) (persist(), (sinceSave = 0)); // every 5 s
    },
    onEnd() {
      S.timeUp = true;
      persist();
      tickSubs.forEach((fn) => fn(totalMs));
      announce("Time is up. Stop writing, finish the paper and mark yourself.");
    },
  });
  if (S.phase !== "ready") timer.set(saved.elapsedMs);
  const onHide = () => persist();
  addEventListener("pagehide", onHide);

  let phaseOff = null;
  function show(phase, { focus = true } = {}) {
    phaseOff?.();
    S.phase = phase;
    host.replaceChildren();
    phaseOff = { ready: renderReady, exam: renderExam, review: renderReview }[phase]();
    if (focus) host.querySelector("[data-phase-title], h2")?.focus();
  }
  const heading = (text) => h("h2", { tabindex: "-1", "data-phase-title": "" }, text);
  const section = (key, label, ...kids) => {
    const hid = uid("fps");
    return h("section", { class: "fp-sec", "data-section": key, "data-nav-label": label, "aria-labelledby": hid }, h("h2", { id: hid, tabindex: "-1" }, label), ...kids);
  };
  const askLine = (p, i) => h("p", { class: "fq-ask" }, h("strong", { class: "fq-no" }, `(${letter(i)})`), " ", p.ask, " ", h("span", { class: "marks" }, plural(p.marks, "mark")));
  const confirm = (opts) => ctx.dialog.confirmDialog(host, opts);

  async function startOver({ title, body, confirmLabel, say }) {
    if (!(await confirm({ title, body: h("p", {}, body), confirm: confirmLabel, cancel: "Keep it", danger: true }))) return;
    timer.set(0);
    clearAttempt(paper.id);
    clearTimeout(saveTimer);
    window.removeEventListener("beforeunload", guard);
    setText(saveEl, "");
    Object.assign(S, fresh());
    lastLeft = Infinity;
    show("ready");
    announce(say);
  }

  // ---- phase 1: ready ----
  function renderReady() {
    const facts = [
      ["Questions", `${qs.length}, attempt any ${paper.attempt}`],
      ["Marks", `${paper.totalMarks}, about ${paper.totalMarks / paper.attempt} per question`],
      ["Time", `${paper.durationMinutes} minutes`],
    ];
    host.append(
      section(
        "rules",
        "The paper",
        h("dl", { class: "facts" }, ...facts.map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v)))),
        h("ul", { class: "plain" }, ...paper.instructions.map((t) => h("li", {}, t))),
        h("p", {}, h("strong", {}, "Time plan. "), paper.timePlan.note),
      ),
      section(
        "start",
        "Start",
        h("p", {}, "The clock starts when you press Start. You can pause it; answers are locked while it is paused. Your answers are saved in this browser, so you can leave and come back."),
        ctx.forms.button("Start the paper", start, { primary: true }),
      ),
    );
    return null;
  }
  function start() {
    timer.set(0);
    lastLeft = Infinity;
    Object.assign(S, { timeUp: false, resumed: false });
    S.phase = "exam";
    persist();
    timer.start(); // before the render: the bar paints running, answers unlocked
    show("exam");
    announce(`Paper started. ${paper.durationMinutes} minutes on the clock.`);
  }

  // ---- phase 2: exam ----
  function renderExam() {
    const clockEl = h("output", { class: "fp-clock", role: "timer", "aria-live": "off", "aria-label": "Time remaining" }, clock(totalMs - timer.elapsed()));
    const pauseBtn = ctx.forms.button("Pause timer", togglePause);
    const counts = h("p", { class: "fp-counts" });
    const rule = h("p", { class: "fp-rule" });
    const timeUp = h("p", { class: "fp-timeup", role: "alert" });
    const note = h("p", { class: "fp-note", role: "status" });
    const finishBtn = ctx.forms.button("Finish and review", finish, { primary: true });
    const bar = h("div", { class: "fp-bar", role: "group", "aria-label": "Paper status" }, clockEl, pauseBtn, counts, finishBtn, ctx.forms.button("Discard attempt", () => discard()), saveEl);

    const answered = (q) => !S.skipped[q.id] && S.answers[q.id].some((t) => t.trim());
    function paintCounts() {
      const skipped = qs.filter((q) => S.skipped[q.id]).length;
      const attempted = qs.length - skipped;
      setText(counts, `${qs.filter(answered).length} answered, ${skipped} skipped.`);
      setText(
        rule,
        attempted > paper.attempt
          ? `You are attempting ${attempted} questions. Only your best ${paper.attempt} will count; skip ${attempted - paper.attempt} or treat the extra as practice.`
          : attempted === paper.attempt
            ? `Attempting exactly ${paper.attempt}, as the exam asks.`
            : `You skipped ${skipped}: at most ${attempted * (paper.totalMarks / paper.attempt)} marks are available.`,
      );
    }
    const changed = () => (persistSoon(), paintCounts());

    const items = qs.map((q, n) => {
      const fields = q.parts.map((p, i) => ctx.forms.areaField(`Your answer to part (${letter(i)})`, S.answers[q.id][i], (v) => ((S.answers[q.id][i] = v), changed()), { rows: 6, maxLength: ANSWER_MAX }));
      const card = h("li", { class: "fp-q" });
      const skip = ctx.forms.checkField(`Skip question ${n + 1} (you attempt any ${paper.attempt} of ${qs.length})`, Boolean(S.skipped[q.id]), (on) => {
        if (on) S.skipped[q.id] = true;
        else delete S.skipped[q.id];
        paintSkip();
        changed();
        announce(rule.textContent); // the rule line is not live: say it once per toggle
      });
      function paintSkip() {
        fields.forEach((f) => (f.input.disabled = skip.input.checked));
        card.classList.toggle("is-skipped", skip.input.checked);
      }
      const hid = uid("fpq");
      card.append(
        h(
          "section",
          { "data-section": `q${n + 1}`, "data-nav-label": `Question ${n + 1}`, "aria-labelledby": hid },
          h("h2", { id: hid }, `Question ${n + 1}`, h("span", { class: "marks" }, `${q.marks} marks`), h("span", { class: "marks" }, KIND[q.kind] ?? q.kind)),
          h("p", { class: "q-text fq-prompt" }, q.prompt),
          ...q.parts.map((p, i) => h("div", { class: "fp-part" }, askLine(p, i), fields[i].el)),
          skip.el,
        ),
      );
      paintSkip();
      return card;
    });
    const sheet = h("fieldset", { class: "fp-sheet" }, h("legend", { class: "sr-only" }, "Answer sheet"), h("ol", { class: "fp-qs" }, ...items));

    function togglePause() {
      if (S.timeUp) return;
      if (timer.running()) {
        timer.pause();
        persist();
        announce("Timer paused. Answers are locked.");
      } else {
        timer.start();
        S.resumed = false;
        announce("Timer running.");
      }
      paintPause();
    }
    function paintPause() {
      const running = timer.running();
      setText(pauseBtn, running ? "Pause timer" : "Resume timer");
      pauseBtn.hidden = S.timeUp;
      sheet.disabled = S.timeUp || !running; // locked while paused: a pause must not buy writing time
      setText(note, S.timeUp || running ? "" : S.resumed ? `Welcome back. The timer is paused at ${clock(timer.elapsed())}. Resume when you are ready to write.` : `Timer paused at ${clock(timer.elapsed())}. Answers are locked until you resume.`);
      setText(timeUp, S.timeUp ? `Time is up: ${paper.durationMinutes} minutes used. Stop writing and finish the paper to mark yourself.` : "");
    }
    const onTick = (e) => {
      setText(clockEl, clock(totalMs - e));
      if (S.timeUp) {
        paintPause();
        finishBtn.focus(); // the locked sheet cannot keep focus
      }
    };
    tickSubs.add(onTick);

    async function finish() {
      if (!S.timeUp) {
        const blank = qs.filter((q) => !S.skipped[q.id] && !answered(q)).length;
        const body = h("p", {}, `You still have ${clock(totalMs - timer.elapsed())} on the clock. Finishing stops the timer and opens the model answers; you cannot return to writing.`, blank ? ` ${plural(blank, "question")} not skipped and still blank.` : "");
        if (!(await confirm({ title: "Finish the paper?", body, confirm: "Finish and review", cancel: "Keep writing" }))) return;
      }
      timer.pause();
      S.phase = "review";
      persist();
      show("review");
      announce("Paper finished. Compare each answer with the model answer and enter the marks you earned.");
    }
    const discard = () => startOver({ title: "Discard this attempt?", body: "Your answers and the timer are deleted from this browser. This cannot be undone.", confirmLabel: "Discard attempt", say: "Attempt discarded. The paper is ready to start again." });

    // sticky from 40rem (css): tell the shell the bar's height so jumps land clear of it
    const syncSticky = () => ctx.stickyHeight(getComputedStyle(bar).position === "sticky" ? bar.offsetHeight : 0);
    const sizeWatch = new ResizeObserver(syncSticky);
    sizeWatch.observe(bar);

    host.append(heading("Paper in progress"), bar, rule, timeUp, note, sheet);
    paintCounts();
    paintPause();
    return () => {
      tickSubs.delete(onTick);
      sizeWatch.disconnect();
      ctx.stickyHeight(0);
    };
  }

  // ---- phase 3: review and self-marking ----
  function renderReview() {
    const score = h("output", { class: "fp-score", "aria-live": "off" });
    const scoreLine = h("p", { class: "fp-scoreline", role: "status" }, "Score: ", score);
    const paintScore = () => setText(score, `${paperScore(paper, S)} of ${paper.totalMarks}`);

    const cards = qs.map((q, n) => {
      const skipped = Boolean(S.skipped[q.id]);
      const total = h("span", { class: "marks" });
      const paintTotal = () => setText(total, skipped ? "Skipped" : `${questionMarks(q, S.marks[q.id])} of ${q.marks}`);
      paintTotal();
      const hid = uid("fpr");
      const el = h(
        "section",
        { class: "fq", "data-section": `q${n + 1}`, "data-nav-label": `Question ${n + 1}`, "aria-labelledby": hid },
        h("h2", { id: hid }, `Question ${n + 1}`, total, h("span", { class: "marks" }, KIND[q.kind] ?? q.kind)),
        h("p", { class: "q-text fq-prompt" }, q.prompt),
        skipped ? h("p", { class: "fp-note" }, "You skipped this question. The model answer is shown for practice and is not marked.") : null,
      );
      const parts = h("ol", { class: "fq-parts" });
      q.parts.forEach((p, i) => {
        const mine = S.answers[q.id][i].trim();
        const li = h("li", { class: "fq-part" }, askLine(p, i), h("p", { class: "fp-lab" }, "Your answer"), mine ? h("p", { class: "fp-yours" }, S.answers[q.id][i]) : h("p", { class: "fp-yours is-empty" }, "No answer written."), h("p", { class: "fp-lab" }, "Model answer"), modelAnswer(q, i, values[q.id]));
        if (!skipped) {
          const f = ctx.forms.numField(`Marks you earned for part (${letter(i)}), out of ${p.marks}`, S.marks[q.id][i], (v) => {
            S.marks[q.id][i] = v;
            paintTotal();
            paintScore();
            persistSoon();
          }, { min: 0, max: p.marks, step: 0.5 });
          li.append(f.el);
        }
        parts.append(li);
      });
      el.append(parts);
      schemeAndMistakes(ctx, el, q);
      return el;
    });
    paintScore();
    host.append(
      heading("Review and mark yourself"),
      h("p", {}, `Compare each answer with the model answer and the marking scheme, then enter the marks you earned for every part. The best ${paper.attempt} of the questions you attempted count.`),
      scoreLine,
      h("div", { class: "fp-actions" }, ctx.forms.button("Retake this paper", () => startOver({ title: "Retake this paper?", body: "Your answers, marks and score for this paper are deleted from this browser. This cannot be undone.", confirmLabel: "Retake paper", say: "Paper reset. It is ready to start again." })), h("a", { class: "btn", href: "#/focus" }, "Back to the focus topics")),
      ...cards,
    );
    return null;
  }

  ctx.track(() => {
    clearTimeout(saveTimer);
    if (S.phase !== "ready") persist(); // before the timer is torn down: elapsed is read from it
    removeEventListener("pagehide", onHide);
    removeEventListener("beforeunload", guard);
    timer.destroy();
    phaseOff?.();
  });
  show(S.phase, { focus: false });
}
