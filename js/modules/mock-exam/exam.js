// Exam phase: sticky clock bar, six question cards, skip toggle, autosaved answers. Model answers stay hidden until marking.
import { EXAM, clock, pacing } from "../../core/mockexam.js";
import { h, setText, uid } from "../../ui/dom.js";
import { areaField, button, checkField, textField } from "../../ui/forms.js";
import { key, paperLabel } from "./store.js";

const NEEDS_EXPLAIN = /\b(explain|describe|discuss|why|define|compare)\b/i;
const KIND = { compute: "Explain and compute", essay: "Theory" };
const words = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
// Caps keep six answers far below the localStorage quota; a paste cannot overflow it.
const ESSAY_MAX = 6000;
const NUMS_MAX = 200;

/** Renders into panel; returns cleanup. */
export function renderExam(panel, S) {
  const { ctx, store, data, timer } = S;
  const s0 = store.get();
  const qs = s0.paper.questions;
  const total = qs.length;

  // ---- status bar ----
  // Clock, counts and notes rewrite often: setText leaves unchanged text alone, so nothing is re-announced.
  const clockEl = h("output", { class: "mx-clock", role: "timer", "aria-live": "off", "aria-label": "Time remaining" }, clock(EXAM.minutes * 60000 - timer.elapsed()));
  const pauseBtn = button("Pause timer", () => togglePause());
  pauseBtn.dataset.ctl = "exam-pause";
  const counts = { answered: h("span", { "data-output": "" }), skipped: h("span", { "data-output": "" }), slot: h("span", { "data-output": "" }) };
  // Not a live region: it changes with every skip toggle. The toggle announces it once, on the user's action.
  const rule = h("p", { class: "mx-rule" });
  const timeUp = h("p", { class: "mx-timeup", role: "alert" });
  const pausedNote = h("p", { class: "mx-note", role: "status" });
  const bar = h(
    "div",
    { class: "mx-statusbar", role: "group", "aria-label": "Exam status" },
    clockEl,
    pauseBtn,
    h("p", { class: "mx-counts" }, counts.answered, " answered, ", counts.skipped, " skipped. Slot ", counts.slot, "."),
    button("Finish exam", () => S.actions.finish(), { primary: true }),
    button("Discard attempt", () => S.actions.discard()),
    S.saveEl,
  );

  function togglePause() {
    if (store.get().timeUp) return;
    if (timer.running()) {
      timer.pause();
      S.persist();
      S.announce("Timer paused.");
    } else {
      timer.start();
      if (store.get().resumed) store.set({ resumed: false });
      S.announce("Timer running.");
    }
    paintPause();
  }
  function paintPause() {
    const s = store.get();
    setText(pauseBtn, timer.running() ? "Pause timer" : "Resume timer");
    pauseBtn.hidden = s.timeUp;
    setText(pausedNote, s.timeUp ? "" : timer.running() ? "" : s.resumed ? `Welcome back. The timer is paused at ${clock(timer.elapsed())}. Resume when you are ready.` : `Timer paused at ${clock(timer.elapsed())}.`);
    setText(timeUp, s.timeUp ? `Time is up: ${EXAM.minutes} minutes used. Stop writing, finish the exam and mark yourself.` : "");
  }

  // ---- questions ----
  const cards = qs.map((q, i) => {
    const spec = data.find(q.moduleId, q.problemId);
    const k = key(q);
    const resp = (s0.answers[k] ??= { parts: spec.parts.map(() => ""), text: "" });
    if (resp.parts.length !== spec.parts.length) resp.parts = spec.parts.map((_, j) => resp.parts[j] ?? "");
    const id = uid("mxq");
    const hint = h("p", { class: "mx-hint", id: `${id}-hint` }, `Numbers separated by commas. Marked to ±${EXAM.tol}. Show your working on paper.`);
    const fields = [];

    if (spec.mode !== "numeric") {
      const label = spec.mode === "mixed" ? "Your explanation (write as you would on paper)" : "Your answer (write as you would on paper)";
      const f = areaField(label, resp.text, (v) => {
        resp.text = v;
        setText(wc, `${words(v)} words`);
        changed();
      }, { rows: 8, maxLength: ESSAY_MAX, hint: `Up to ${ESSAY_MAX} characters, about ${Math.round(ESSAY_MAX / 6)} words.` });
      // Count is not live (rewritten per keystroke); it is a described-by note read on demand.
      const wc = h("output", { class: "mx-wc", id: `${id}-wc`, for: f.input.id, "aria-live": "off", "data-output": "" }, `${words(resp.text)} words`);
      f.input.setAttribute("aria-describedby", `${f.input.getAttribute("aria-describedby")} ${wc.id}`);
      f.el.append(wc);
      fields.push(f.el);
    }
    spec.parts.forEach((p, j) => {
      const f = textField(p.label, resp.parts[j], (v) => {
        resp.parts[j] = v;
        changed();
      }, { inputmode: "decimal", "aria-describedby": hint.id });
      f.input.maxLength = NUMS_MAX; // textField would add a hint line per part; the cap is only a storage guard
      fields.push(f.el);
    });

    const skipF = checkField(`Skip question ${q.n} (you attempt any ${EXAM.attempt} of ${EXAM.questions})`, Boolean(s0.skipped[k]), (on) => {
      const sk = store.get().skipped;
      if (on) sk[k] = true;
      else delete sk[k];
      paintSkip();
      changed();
      S.announce(rule.textContent); // the rule line is not live: say it once per toggle
    });
    const answerBox = h("div", { class: "mx-answer" }, ...fields, spec.parts.length ? hint : null);
    const paintSkip = () => {
      answerBox.querySelectorAll("input, textarea").forEach((el) => (el.disabled = skipF.input.checked));
      card.classList.toggle("is-skipped", skipF.input.checked);
    };

    const givenList = spec.given.length
      ? h("dl", { class: "mx-given", "aria-label": "Given" }, ...spec.given.map((g) => h("div", {}, h("dt", {}, g.name), h("dd", {}, g.multiline ? h("pre", {}, g.text) : g.text))))
      : null;
    const card = h(
      "li",
      { class: "mx-q" },
      h(
        "section",
        { "aria-labelledby": `${id}-h` },
        h("h4", { id: `${id}-h` }, `Question ${q.n}`, h("span", { class: "marks" }, `${q.marks} marks`), h("span", { class: "marks" }, KIND[q.category]), h("span", { class: "mx-topic" }, data.titles[q.moduleId])),
        spec.prompt ? h("p", { class: "mx-qtext" }, spec.prompt) : null,
        spec.ask ? h("p", { class: "mx-qtext" }, spec.ask) : null,
        givenList,
        spec.mode === "numeric" && NEEDS_EXPLAIN.test(`${spec.prompt} ${spec.ask}`) ? h("p", { class: "mx-hint" }, "Marks on this paper follow your numbers; the explanation part is not marked here, so say it aloud or on paper.") : null,
        answerBox,
        skipF.el,
      ),
    );
    paintSkip();
    return card;
  });

  function changed() {
    S.persistSoon();
    paintCounts();
  }
  function paintCounts() {
    const s = store.get();
    const skipped = qs.filter((q) => s.skipped[key(q)]).length;
    const attempted = total - skipped;
    setText(counts.answered, S.answeredCount());
    setText(counts.skipped, skipped);
    setText(
      rule,
      attempted > EXAM.attempt
        ? `You are attempting ${attempted} questions. Only your best ${EXAM.attempt} will count; skip ${attempted - EXAM.attempt} or treat the extra as practice.`
        : attempted === EXAM.attempt
          ? `Attempting exactly ${EXAM.attempt}, as the exam asks.`
          : `You skipped ${skipped}: at most ${attempted * EXAM.marksEach} marks are available.`,
    );
  }
  const onTick = (e) => {
    setText(clockEl, clock(EXAM.minutes * 60000 - e));
    const p = pacing(e, S.answeredCount());
    setText(counts.slot, `${p.slot} of ${EXAM.minutes / EXAM.minutesEach} (${p.status})`);
  };
  const offTick = S.onTick(onTick);
  const offStore = store.on(paintPause);

  panel.append(
    h("h3", { tabindex: "-1", "data-phase-title": "" }, "Exam in progress"),
    h("p", { class: "mx-hint" }, paperLabel(s0)),
    bar,
    rule,
    timeUp,
    pausedNote,
    h("ol", { class: "mx-qs" }, ...cards),
    h("p", { class: "mx-end" }, button("Finish exam", () => S.actions.finish(), { primary: true })),
  );

  // F17: the bar is sticky from 40rem up; tell the shell its height so jumps land clear of it. Wrapping or resizing changes it.
  const syncSticky = () => ctx.stickyHeight(getComputedStyle(bar).position === "sticky" ? bar.offsetHeight : 0);
  const sizeWatch = new ResizeObserver(syncSticky);
  sizeWatch.observe(bar);
  const unstick = () => (sizeWatch.disconnect(), ctx.stickyHeight(0));
  ctx.track(unstick);

  paintCounts();
  paintPause();
  onTick(timer.elapsed());
  return () => (offTick(), offStore(), unstick());
}
