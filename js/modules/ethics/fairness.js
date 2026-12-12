// Lab 2 (editable two-group confusion table, four metrics) and lab 3 (impossibility demo).
import { fairnessGaps, groupRates, impossibility, withinTolerance } from "../../core/ethics.js";
import { dfn, h, store } from "../../ui/dom.js";
import { controls, numInput, rangeField, scrollRegion, selectField, setNum } from "../../ui/forms.js";
import { fmt } from "../../ui/format.js";
import { renderValues } from "../../ui/stepper.js";
import { TABLE_EXAM, TABLE_PRESETS } from "./data.js";
import { verdict } from "./notation.js";

export const CELLS = [
  ["tp", "TP", "true positives"],
  ["fp", "FP", "false positives"],
  ["fn", "FN", "false negatives"],
  ["tn", "TN", "true negatives"],
];
export const GROUPS = ["A", "B"];
const unit = (x) => (Number.isNaN(x) ? 0 : Math.max(0, Math.min(1, x))); // chart-safe

/** Lab 2: editable table. Returns { state }. */
export function buildFairness(body, env) {
  const { ctx } = env;
  const st = store({ tables: structuredClone(TABLE_EXAM), eps: 0.05 });
  const fig = env.visual(body, "fairness-lab", {
    title: "Is the classifier fair to both groups?",
    caption: `Each group has a ${dfn("confusion table")}: how many people the model got right or wrong, split by the true label. A ${dfn("fairness metric")} compares one rate between the two groups. Edit any count, or pick a preset, and every gap follows.`,
  });

  const inputs = { A: {}, B: {} };
  const grid = h("div", { class: "tbl-ed", role: "group", "aria-label": "Confusion counts for two groups" }, h("span", { class: "tbl-h" }), ...CELLS.map(([, s, long]) => h("span", { class: "tbl-h", title: long }, s)));
  GROUPS.forEach((g) => {
    grid.append(h("span", { class: "tbl-r" }, `Group ${g}`));
    CELLS.forEach(([k, s, long]) => {
      const el = numInput(st.get().tables[g][k], `Group ${g}, ${long} (${s})`, (v) => {
        const t = structuredClone(st.get().tables);
        t[g][k] = Math.max(0, Math.round(v));
        st.set({ tables: t });
      }, { min: 0, max: 99999, step: 1, integer: true });
      inputs[g][k] = el;
      grid.append(el);
    });
  });

  const preset = selectField("Preset", TABLE_PRESETS.map((p) => [p.id, p.label]), TABLE_PRESETS[0].id, (id) => {
    const p = TABLE_PRESETS.find((x) => x.id === id);
    GROUPS.forEach((g) => CELLS.forEach(([k]) => setNum(inputs[g][k], p.tables[g][k])));
    st.set({ tables: structuredClone(p.tables) });
  });
  const eps = rangeField("Tolerance ε (a gap this small counts as equal)", { min: 0, max: 0.3, step: 0.01, value: 0.05, show: (x) => fmt(x, 2) }, (v) => st.set({ eps: v }));

  const tbody = h("tbody");
  const table = h(
    "table",
    { class: "tr-table fair-table" },
    h("caption", { class: "sr-only" }, "Rates per group, gaps and whether each criterion holds"),
    h("thead", {}, h("tr", {}, ...["Rate", "Group A", "Group B", "Gap (A − B)", "Within ε?"].map((t) => h("th", { scope: "col" }, t)))),
    tbody,
  );
  const dl = h("dl", { class: "st-values" });
  const chartEl = h("div", { class: "plot-slot" });
  fig.append(h("div", { class: "lab-grid" }, h("div", { class: "lab-ed" }, grid, controls(preset.el, eps.el)), h("div", { class: "lab-stack" }, chartEl)), scrollRegion("Fairness rates table", table), dl);

  let chart = null;
  const cell = (v, d = 4) => h("td", { "data-output": "" }, fmt(v, d));
  const row = (name, a, b, gap, ok) =>
    h("tr", {}, h("th", { scope: "row" }, name), cell(a), cell(b), gap === undefined ? h("td", {}, "—") : cell(gap), ok === undefined ? h("td", {}, "—") : h("td", { "data-output": "" }, verdict(ok)));

  function render() {
    const { tables, eps: e } = st.get();
    const [ra, rb] = GROUPS.map((g) => groupRates(tables[g]));
    const gaps = fairnessGaps(tables.A, tables.B);
    const ok = withinTolerance(gaps, e);
    tbody.replaceChildren(
      row("Base rate (share truly positive)", ra.base, rb.base),
      row("Selection rate (predicted positive)", ra.selection, rb.selection, gaps.demographicParity, ok.demographicParity),
      row("True positive rate (TPR)", ra.tpr, rb.tpr, gaps.equalOpportunity, ok.equalOpportunity),
      row("False positive rate (FPR)", ra.fpr, rb.fpr, gaps.fprGap, Number.isNaN(gaps.fprGap) ? null : Math.abs(gaps.fprGap) <= e),
      row("Precision (PPV)", ra.ppv, rb.ppv, gaps.predictiveParity, ok.predictiveParity),
      row("Accuracy", ra.accuracy, rb.accuracy, gaps.accuracyGap, Number.isNaN(gaps.accuracyGap) ? null : Math.abs(gaps.accuracyGap) <= e),
    );
    renderValues(
      dl,
      {
        "tolerance ε": e,
        "demographic parity difference": gaps.demographicParity,
        "equal opportunity gap (TPR)": gaps.equalOpportunity,
        "equalised odds (larger of TPR gap and FPR gap)": gaps.equalisedOdds,
        "predictive parity difference (PPV)": gaps.predictiveParity,
        "disparate impact ratio (smaller selection rate ÷ larger)": gaps.disparateImpact,
        "demographic parity": verdict(ok.demographicParity),
        "equal opportunity": verdict(ok.equalOpportunity),
        "equalised odds": verdict(ok.equalisedOdds),
        "predictive parity": verdict(ok.predictiveParity),
        "four-fifths rule (ratio at least 0.8)": verdict(ok.fourFifths),
      },
      ["demographic parity difference", "equal opportunity gap (TPR)"],
    );
    const vals = [ra.selection, rb.selection, ra.tpr, rb.tpr, ra.fpr, rb.fpr, ra.ppv, rb.ppv].map(unit);
    const opts = {
      labels: ["A sel.", "B sel.", "A TPR", "B TPR", "A FPR", "B FPR", "A PPV", "B PPV"],
      colorVars: ["--c-cat-1", "--c-cat-2", "--c-cat-1", "--c-cat-2", "--c-cat-1", "--c-cat-2", "--c-cat-1", "--c-cat-2"], // group A / group B; the printed A and B labels carry the group
      domain: [0, 1],
      decimals: 3,
      title: "Rates by group (each rate: group A first, then group B)",
    };
    if (!chart) chart = ctx.plots.barChart(chartEl, vals, opts);
    else chart.update(vals, opts);
  }
  env.track(st.on(render));
  render();
  return { state: st };
}

const MODES = [
  ["ppv", "Equal PPV (predictive parity) in both groups"],
  ["fpr", "Equal FPR (with equal TPR: equalised odds)"],
];
const counts = (t, feasible) => (feasible ? `[${["tp", "fp", "fn", "tn"].map((k) => fmt(t[k], 1)).join(", ")}]` : "not feasible");

/** Lab 3: with equal TPR and one more equal rate, the other rate must differ when base rates differ. */
export function buildImpossibility(body, env) {
  const { ctx } = env;
  const st = store({ baseA: 0.3, baseB: 0.6, tpr: 0.8, ppv: 0.8, fpr: 0.2, mode: "ppv" });
  const fig = env.visual(body, "impossibility", {
    title: "You cannot have every fairness at once",
    caption: `Give both groups the same ${dfn("true positive rate")} and force one more rate to match. If the ${dfn("base rate")} (how common the positive label is) differs between groups, the remaining rate must differ. Move the sliders: the gap only closes when the base rates match.`,
  });
  const pct = (x) => fmt(x, 2);
  const baseA = rangeField("Base rate, group A", { min: 0.05, max: 0.95, step: 0.01, value: 0.3, show: pct }, (v) => st.set({ baseA: v }));
  const baseB = rangeField("Base rate, group B", { min: 0.05, max: 0.95, step: 0.01, value: 0.6, show: pct }, (v) => st.set({ baseB: v }));
  const tpr = rangeField("Same TPR in both groups", { min: 0.3, max: 0.95, step: 0.01, value: 0.8, show: pct }, (v) => st.set({ tpr: v }));
  // one slider serves both modes: range, label and value follow the mode
  const SHARED = { ppv: { label: "Same PPV in both groups", min: 0.3, max: 0.95 }, fpr: { label: "Same FPR in both groups", min: 0.02, max: 0.5 } };
  const shared = rangeField(SHARED.ppv.label, { min: SHARED.ppv.min, max: SHARED.ppv.max, step: 0.01, value: 0.8, show: pct }, (v) => st.set({ [st.get().mode]: v }));
  const sharedLabel = shared.el.querySelector("label");
  const mode = selectField("Hold equal", MODES, "ppv", (m) => {
    const c = SHARED[m];
    shared.input.min = String(c.min);
    shared.input.max = String(c.max);
    sharedLabel.textContent = c.label;
    const v = st.get()[m];
    shared.sync(v);
    st.set({ mode: m });
  });
  const dl = h("dl", { class: "st-values" });
  const chartEl = h("div", { class: "plot-slot" });
  fig.append(h("div", { class: "lab-grid" }, h("div", { class: "lab-ed" }, controls(baseA.el, baseB.el), controls(tpr.el, mode.el, shared.el)), h("div", { class: "lab-stack" }, chartEl)), dl);

  let chart = null;
  function render() {
    const s = st.get();
    const r = impossibility({ baseA: s.baseA, baseB: s.baseB, tpr: s.tpr, mode: s.mode, shared: s.mode === "ppv" ? s.ppv : s.fpr });
    const ok = withinTolerance(r.gaps, 0.005);
    const apart = Math.abs(s.baseA - s.baseB) > 1e-9;
    const imperfect = s.tpr < 1 || (s.mode === "ppv" ? s.ppv < 1 : s.fpr > 0);
    renderValues(
      dl,
      {
        "base rate A, base rate B": [s.baseA, s.baseB],
        "counts per 1000 in group A (TP, FP, FN, TN)": counts(r.a.table, r.a.feasible),
        "counts per 1000 in group B (TP, FP, FN, TN)": counts(r.b.table, r.b.feasible),
        "FPR needed, group A": r.a.fpr,
        "FPR needed, group B": r.b.fpr,
        "PPV, group A": r.a.rates.ppv,
        "PPV, group B": r.b.rates.ppv,
        "gap in the rate that was not held equal": s.mode === "ppv" ? r.gaps.fprGap : r.gaps.predictiveParity,
        "possible with these inputs?": r.feasible ? "yes" : "no: one group would need more false positives than it has negatives",
        "equalised odds": verdict(ok.equalisedOdds),
        "predictive parity": verdict(ok.predictiveParity),
        "all of TPR, FPR and PPV equal at once?": apart && imperfect ? "no: base rates differ and the classifier is not perfect" : "yes: equal base rates (or a perfect classifier) remove the conflict",
      },
      ["gap in the rate that was not held equal"],
    );
    const vals = (s.mode === "ppv" ? [r.a.fpr, r.b.fpr] : [r.a.rates.ppv, r.b.rates.ppv]).map(unit);
    const opts = { labels: s.mode === "ppv" ? ["A FPR", "B FPR"] : ["A PPV", "B PPV"], colorVars: ["--c-cat-1", "--c-cat-2"], domain: [0, 1], decimals: 3, title: s.mode === "ppv" ? "False positive rate forced on each group" : "Precision forced on each group" };
    if (!chart) chart = ctx.plots.barChart(chartEl, vals, opts);
    else chart.update(vals, opts);
  }
  env.track(st.on(render));
  render();
  return { state: st };
}
