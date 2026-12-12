// Lab 4: hallucination and grounding. Same answer text with and without retrieved context, plus a token-overlap groundedness check (toy).
import { groundedness } from "../../core/rag.js";
import { dfn, h, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { areaField, controls, rangeField, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { derive } from "./rag-state.js";

const OWN = "Students may request a review within 20 working days. The dean decides every request personally.";

export function buildGrounding(body, env, rag) {
  const st = store({ source: "closed", own: OWN, thr: 0.6 });
  const fig = env.visual(body, "grounding", {
    title: "Hallucination and grounding",
    caption: `A ${dfn("hallucination")} is a fluent claim the evidence does not support. The closed-book toy answers from a fixed "memory" of typical policies. The grounded toy copies sentences from retrieved chunks. The ${dfn("groundedness check")} flags a sentence when too few of its content words appear in any retrieved chunk. It is a crude overlap test: real systems use a trained checker.`,
  });
  const src = selectField(
    "Answer to check",
    [["closed", "Without retrieval (closed-book toy)"], ["grounded", "With retrieval (grounded toy)"], ["own", "My own answer"]],
    "closed",
    (source) => st.set({ source }),
  );
  const thr = rangeField("Support threshold", { min: 0, max: 1, step: 0.05, value: 0.6, show: (v) => v.toFixed(2) }, (v) => st.set({ thr: v }));
  const own = areaField("Your answer", OWN, (v) => st.set({ own: v }), { rows: 3, maxLength: 1000 });
  own.el.hidden = true;
  const closedP = h("p", { class: "answer", "data-output": "" });
  const groundedP = h("p", { class: "answer", "data-output": "" });
  const tbl = h("table", { class: "mt" });
  const empty = h("p", { class: "note", hidden: true }, "Nothing to check yet: the answer has no sentences.");
  const dl = h("dl", { class: "st-values" });
  fig.append(
    controls(src.el, thr.el),
    own.el,
    h("div", { class: "lab-grid" }, h("div", {}, h("h4", {}, "Without retrieved context"), closedP), h("div", {}, h("h4", {}, "With retrieved context"), groundedP)),
    h("h4", {}, "Groundedness check against the retrieved chunks"),
    empty,
    h("div", { class: "grid-wrap" }, tbl),
    dl,
  );

  function render() {
    const { source, own: ownText, thr: t } = st.get();
    const D = derive(rag.get());
    own.el.hidden = source !== "own";
    closedP.textContent = D.closed.text;
    groundedP.textContent = D.answer.text;
    const answer = source === "closed" ? D.closed.text : source === "grounded" ? D.answer.text : ownText;
    const g = groundedness(answer, D.evidence, t);
    empty.hidden = g.sentences.length > 0;
    tbl.replaceChildren(
      h("thead", {}, h("tr", {}, ...["Sentence", "Best chunk", "Support", "Verdict", "Words missing from that chunk"].map((x) => h("th", { scope: "col" }, x)))),
      h(
        "tbody",
        {},
        ...g.sentences.map((x) =>
          h(
            "tr",
            {},
            h("th", { scope: "row" }, x.sentence),
            h("td", { "data-output": "" }, x.chunk ?? "none"),
            h("td", { "data-output": "" }, fmt(x.support, 3)),
            h("td", { class: x.noContent ? "" : x.supported ? "is-ok" : "is-bad", "data-output": "" }, x.noContent ? "No content words" : x.supported ? "Supported" : "Unsupported"),
            h("td", { "data-output": "" }, x.missing.join(", ") || "none"),
          ),
        ),
      ),
    );
    renderValues(
      dl,
      {
        "evidence chunks (top-k)": D.evidence.map((c) => c.id).join(", ") || "none",
        "sentences checked": String(g.sentences.length),
        "sentences scored (with content words)": String(g.scoredCount),
        "sentences supported": String(g.supportedCount),
        "share supported": g.fraction,
        threshold: t,
      },
      ["share supported"],
    );
  }
  env.track(st.on(render));
  env.track(rag.on(render));
  render();
}
