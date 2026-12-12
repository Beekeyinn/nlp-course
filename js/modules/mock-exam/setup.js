// Setup phase: choose paper kind and seed, see which topics it covers, start the clock. Every control updates the preview outputs.
import { EXAM, normalizeSeed } from "../../core/mockexam.js";
import { h, setText, uid } from "../../ui/dom.js";
import { button, controls, numField, scrollRegion, selectField, setDisabled } from "../../ui/forms.js";

const KIND = { compute: "Explain and compute", essay: "Theory essay" };
const SEED_MAX = 4294967295;

/** Renders into panel; returns cleanup. S is the lab session (store, makePaper, randomSeed, actions, data). */
export function renderSetup(panel, S) {
  const { store, data } = S;
  const hintId = uid("mxh");
  const s0 = store.get();

  const modes = [
    ["random", "Random paper (weighted by the syllabus)"],
    ["sample", "Sample paper (21.11.2025), the real exam"],
    ...(s0.retryOf ? [["retry", `Retry weak topics (${s0.retryOf.map((m) => data.titles[m]).join(", ")})`]] : []),
  ];
  const paper = selectField("Paper", modes, s0.mode, (m) => setMode(m));

  // numField validates and shows a written error; only a valid whole seed in range reaches here.
  const seedF = numField(
    "Seed",
    s0.seed,
    (n) => {
      const seed = normalizeSeed(n);
      if (seed === null) return;
      const s = store.get();
      store.set({ seed, paper: S.makePaper(s.mode, seed, s.retryOf) });
    },
    { min: 0, max: SEED_MAX, integer: true },
  );
  const seed = seedF.input;
  seed.setAttribute("aria-describedby", hintId);
  seedF.el.classList.add("mx-seed");

  const fresh = button("New paper", () => {
    const n = S.randomSeed();
    const s = store.get();
    seedF.sync(n);
    store.set({ seed: n, paper: S.makePaper(s.mode, n, s.retryOf) });
    S.announce(`New paper, seed ${n}.`);
  });

  function setMode(m) {
    const s = store.get();
    store.set({ mode: m, paper: S.makePaper(m, s.seed, s.retryOf) });
  }

  const tbody = h("tbody");
  const summary = h("dl", { class: "st-values" });
  const note = h("p", { class: "mx-note", id: uid("mxn"), role: "status" });
  const start = button(`Start exam (${EXAM.minutes}:00 timer begins)`, () => S.actions.start(), { primary: true });
  const out = (name, dd) => h("div", { class: "kv" }, h("dt", {}, name), dd);
  const dd = { seed: h("dd", { "data-output": "" }), compute: h("dd", { "data-output": "" }), essay: h("dd", { "data-output": "" }), modules: h("dd", { "data-output": "" }) };
  summary.append(out("Seed", dd.seed), out("Explain-and-compute questions", dd.compute), out("Theory questions", dd.essay), out("Different modules", dd.modules));

  // Unavailable button keeps focus (aria-disabled) and points at `note`, which says why.
  const unavailable = (btn, on) => {
    setDisabled(btn, on);
    if (on) btn.setAttribute("aria-describedby", note.id);
    else btn.removeAttribute("aria-describedby");
  };

  function paint(s) {
    const sample = s.mode === "sample";
    seed.readOnly = sample;
    if (sample) seed.setAttribute("aria-readonly", "true");
    else seed.removeAttribute("aria-readonly");
    unavailable(fresh, sample);
    if (paper.select.value !== s.mode) paper.sync(s.mode);
    const qs = s.paper.questions;
    tbody.replaceChildren(
      ...qs.map((q) => h("tr", {}, h("th", { scope: "row" }, `Q${q.n}`), h("td", { "data-output": "" }, data.titles[q.moduleId] ?? q.moduleId), h("td", { "data-output": "" }, KIND[q.category]), h("td", {}, `${q.marks}`))),
    );
    setText(dd.seed, sample ? "fixed paper" : String(s.seed));
    setText(dd.compute, String(qs.filter((q) => q.category === "compute").length));
    setText(dd.essay, String(qs.filter((q) => q.category === "essay").length));
    setText(dd.modules, String(new Set(qs.map((q) => q.moduleId)).size));
    const scaled = qs.filter((q) => q.scale !== 1).length;
    const missing = s.paper.missing?.length ?? 0;
    setText(
      note,
      [
        sample ? "The sample paper is fixed, so the seed and New paper are off." : "",
        scaled ? `${scaled} question${scaled > 1 ? "s come" : " comes"} from smaller problems and ${scaled > 1 ? "are" : "is"} scaled to ${EXAM.marksEach} marks.` : "",
        missing ? `${missing} sample question${missing > 1 ? "s are" : " is"} unavailable because its module did not load.` : "",
        qs.length && qs.length < EXAM.questions ? `Only ${qs.length} questions could be built from the loaded modules.` : "",
        qs.length === 0 ? "No questions could be built, so Start is off." : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
    unavailable(start, qs.length === 0);
  }

  const failed = data.failed.length
    ? h("p", { class: "mx-note is-bad", role: "alert" }, `Could not load problems from: ${data.failed.map((f) => data.titles[f.id] ?? f.id).join(", ")}. Papers use the modules that loaded.`)
    : null;

  panel.append(
    h("h3", { tabindex: "-1", "data-phase-title": "" }, "Set up your paper"),
    h("p", { class: "mx-lede" }, `${EXAM.questions} questions, attempt any ${EXAM.attempt}, ${EXAM.marks} marks, ${EXAM.minutes} minutes (about ${EXAM.minutesEach} per question). The topics are chosen by syllabus weight; you see the questions when you start.`),
    failed,
    controls(paper.el, seedF.el, fresh),
    h("p", { class: "mx-hint", id: hintId }, "The seed fixes the paper: type an old seed to get the same paper again. Not used for the sample paper."),
    scrollRegion(
      "Paper preview",
      h(
        "table",
        { class: "mx-table" },
        h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Question"), h("th", { scope: "col" }, "Topic"), h("th", { scope: "col" }, "Type"), h("th", { scope: "col" }, "Marks"))),
        tbody,
      ),
    ),
    summary,
    note,
    h("p", {}, start),
  );
  paint(s0);
  return store.on(paint);
}
