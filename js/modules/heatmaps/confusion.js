// Confusion matrix lab: editable predictions -> counts -> row-normalised. Returns the shared state for the stepper.
import { confusionMatrix, confusionStats, rowNormalise } from "../../core/heatmaps.js";
import { dfn, h, store } from "../../ui/dom.js";
import { renderValues } from "../../ui/stepper.js";
import { mapSlot } from "./legend.js";

export const CLASSES = ["pos", "neu", "neg"];
const TRUTH = ["pos", "pos", "pos", "pos", "pos", "pos", "neu", "neu", "neu", "neg", "neg", "neg"];
const PRED = ["pos", "pos", "pos", "pos", "neu", "neg", "neu", "neu", "pos", "neg", "neg", "neu"];

const select = (value, aria, onChange) => {
  const el = h("select", { "data-live": true, "aria-label": aria }, ...CLASSES.map((c) => h("option", { value: c, selected: c === value }, c)));
  el.addEventListener("change", () => onChange(el.value));
  return el;
};

export function buildConfusion(body, env) {
  const { ctx } = env;
  const st = store({ truth: TRUTH.slice(), pred: PRED.slice() });
  const fig = env.visual(body, "confusion-matrix", {
    title: "Confusion matrix: where the classifier goes wrong",
    caption: `Rows are the true class, columns the predicted class. The left map shows ${dfn("confusion matrix", "counts")}; the right divides each row by its total, so the diagonal reads as ${dfn("recall")} and a rare class is not drowned out by a common one. Change any prediction.`,
  });
  const items = h("div", { class: "cm-items", role: "group", "aria-label": "Twelve sentiment predictions" });
  st.get().truth.forEach((t, i) => {
    items.append(
      h(
        "div",
        { class: "cm-item" },
        h("span", { class: "cm-n" }, `#${i + 1}`),
        h("span", { class: "fld-l" }, "true"),
        select(t, `Item ${i + 1} true class`, (v) => st.set({ truth: st.get().truth.map((x, k) => (k === i ? v : x)) })),
        h("span", { class: "fld-l" }, "predicted"),
        select(PRED[i], `Item ${i + 1} predicted class`, (v) => st.set({ pred: st.get().pred.map((x, k) => (k === i ? v : x)) })),
      ),
    );
  });
  const cSlot = mapSlot(ctx, env);
  const rSlot = mapSlot(ctx, env);
  rSlot.leg.update({ domain: [0, 1], colorVar: "--ink", decimals: 2 });
  const dl = h("dl", { class: "st-values" });
  fig.append(
    items,
    h("div", { class: "lab-grid" }, h("div", {}, h("p", { class: "mini-h" }, "Counts"), cSlot.el), h("div", {}, h("p", { class: "mini-h" }, "Each row divided by its total"), rSlot.el)),
    dl,
  );
  let c = null;
  let r = null;
  const base = { rowLabels: CLASSES.map((x) => `true ${x}`), colLabels: CLASSES.map((x) => `pred ${x}`), colorVar: "--ink", decimals: 2 };
  function render() {
    const { truth, pred } = st.get();
    const C = confusionMatrix(truth, pred, CLASSES);
    const R = rowNormalise(C);
    const stats = confusionStats(C);
    const co = { ...base, domain: [0, Math.max(1, ...C.flat())], decimals: 0, caption: "Confusion matrix counts, row = true class, column = predicted class" };
    const ro = { ...base, domain: [0, 1], caption: "Row-normalised confusion matrix, each row sums to 1" };
    cSlot.leg.update({ domain: co.domain, colorVar: "--ink", decimals: 0 });
    if (!c) {
      c = ctx.plots.heatmap(cSlot.mapEl, C, co);
      r = ctx.plots.heatmap(rSlot.mapEl, R, ro);
    } else {
      c.update(C, co);
      r.update(R, ro);
    }
    renderValues(dl, { accuracy: stats.accuracy, "recall per class (pos, neu, neg)": stats.recall, "precision per class (pos, neu, neg)": stats.precision, "items in each true class": C.map((row) => row.reduce((a, b) => a + b, 0)) }, ["accuracy"]);
  }
  st.on(render);
  render();
  env.track(() => {
    c?.destroy();
    r?.destroy();
  });
  return { state: st };
}
