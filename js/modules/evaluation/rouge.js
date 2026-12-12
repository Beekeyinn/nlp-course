// ROUGE lab: ROUGE-N overlap table, and ROUGE-1, ROUGE-2 and ROUGE-L side by side. Numbers come from js/core.
import { clipTable, evalTokens, rougeL, rougeN } from "../../core/evaluation.js";
import { dfn, h, setText } from "../../ui/dom.js";
import { controls, rangeField, scrollRegion } from "../../ui/forms.js";
import { fmt } from "../../ui/format.js";
import { renderValues } from "../../ui/stepper.js";
import { ROUGE_PAIR } from "./data.js";
import { syncedText } from "./fields.js";

export const ROUGE_MAX = 8; // words kept per text, so the LCS table stays readable

/** First ROUGE_MAX word tokens. */
export const rougeTokens = (text) => evalTokens(text).slice(0, ROUGE_MAX);

/** Initial state of the ROUGE store. */
export const rougeStart = () => ({ ...ROUGE_PAIR, n: 2 });

/** Lab: rs = store of { cand, ref, n }. */
export function buildRouge(body, env, rs) {
  const fig = env.visual(body, "rouge-lab", {
    title: "ROUGE: how much of the reference does the candidate cover?",
    caption: `${dfn("rouge")} divides by the reference, so it measures coverage (recall). The default pair uses the same six words in a different order: ROUGE-1 cannot tell, ROUGE-2 and ROUGE-L can. Not covered in slides.`,
  });
  const cand = syncedText("Candidate summary", rs, "cand", env);
  const ref = syncedText("Reference summary", rs, "ref", env);
  const nF = rangeField("n in ROUGE-N", { min: 1, max: 3, step: 1, value: rs.get().n, show: (v) => `ROUGE-${v}` }, (n) => rs.set({ n }));
  const note = h("p", { class: "mini-h", role: "status" }); // setText: re-announces only when the text changes
  const tableEl = scrollRegion("ROUGE-N overlap table");
  const dl = h("dl", { class: "st-values" });
  const allEl = scrollRegion("ROUGE scores table");
  fig.append(h("div", { class: "text-fields" }, cand.el, ref.el), controls(nF.el), note, tableEl, dl, allEl);

  function render(s) {
    const [c, r] = [rougeTokens(s.cand), rougeTokens(s.ref)];
    const t = clipTable(c, [r], s.n);
    const rn = rougeN(c, r, s.n);
    setText(note, evalTokens(s.cand).length > ROUGE_MAX || evalTokens(s.ref).length > ROUGE_MAX ? `Only the first ${ROUGE_MAX} words of each text are used.` : "");

    tableEl.replaceChildren(
      h(
        "table",
        { class: "eval-table" },
        h("caption", {}, `Overlap of ${s.n}-grams, candidate side`),
        h("thead", {}, h("tr", {}, ...["n-gram", "in candidate", "in reference", "matched = min"].map((x) => h("th", { scope: "col" }, x)))),
        h("tbody", {}, ...t.rows.map((x) => h("tr", {}, h("th", { scope: "row" }, x.gram), h("td", {}, String(x.cand)), h("td", {}, String(x.maxRef)), h("td", { class: "is-key" }, String(x.clip))))),
      ),
    );
    renderValues(
      dl,
      {
        [`matched ${s.n}-grams`]: String(rn.match),
        [`reference ${s.n}-grams`]: String(rn.refTotal),
        [`candidate ${s.n}-grams`]: String(rn.candTotal),
        [`ROUGE-${s.n} recall = matched / reference`]: rn.recall,
        [`ROUGE-${s.n} precision = matched / candidate`]: rn.precision,
        [`ROUGE-${s.n} F1`]: rn.f,
      },
      [`ROUGE-${s.n} recall = matched / reference`],
    );

    const l = rougeL(c, r);
    const rows = [["ROUGE-1", rougeN(c, r, 1)], ["ROUGE-2", rougeN(c, r, 2)], ["ROUGE-L (LCS)", l]];
    allEl.replaceChildren(
      h(
        "table",
        { class: "eval-table" },
        h("caption", {}, "The same pair, three ROUGE scores"),
        h("thead", {}, h("tr", {}, ...["score", "recall", "precision", "F1"].map((x) => h("th", { scope: "col" }, x)))),
        h("tbody", {}, ...rows.map(([name, v]) => h("tr", {}, h("th", { scope: "row" }, name), h("td", { "data-output": "" }, fmt(v.recall)), h("td", { "data-output": "" }, fmt(v.precision)), h("td", { "data-output": "" }, fmt(v.f))))),
      ),
    );
  }
  env.track(rs.on(render));
  render(rs.get());
}
