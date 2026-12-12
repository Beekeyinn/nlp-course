// BLEU lab, brevity-penalty curve and the "why clip" demo. Numbers come from js/core.
import { brevityPenalty, clipTable, evalTokens, modifiedPrecision, naivePrecision } from "../../core/evaluation.js";
import { ngrams } from "../../core/ngram.js";
import { dfn, h, store } from "../../ui/dom.js";
import { controls, rangeField, scrollRegion, selectField, textField } from "../../ui/forms.js";
import { fmt } from "../../ui/format.js";
import { renderValues } from "../../ui/stepper.js";
import { PRESETS, exOf, labOf, refTokens, runBleu } from "./data.js";
import { syncedText } from "./fields.js";

const STATUS_CLASS = { counted: "is-counted", clipped: "is-clipped", "no match": "is-none" };

// Each candidate n-gram occurrence is counted, clipped (beyond the reference maximum) or has no match.
function credit(cand, rows, n) {
  const cap = new Map(rows.map((r) => [r.gram, r.maxRef]));
  const seen = new Map();
  return ngrams(cand, n).map((g) => {
    const k = g.join(" ");
    const idx = (seen.get(k) ?? 0) + 1;
    seen.set(k, idx);
    const max = cap.get(k) ?? 0;
    return { gram: k, status: max === 0 ? "no match" : idx <= max ? "counted" : "clipped" };
  });
}

const chipList = (label, items, cls) =>
  h("ul", { class: `chips ${cls}`, "aria-label": label }, ...items.map((m) => h("li", { class: `chip ${m.status ? STATUS_CLASS[m.status] : ""}` }, h("span", { class: "chip-t" }, m.gram), m.status ? h("span", { class: "chip-s" }, m.status) : null)));

/** Lab: st = store of { cand, ref1, ref2, N, smooth, show }. */
export function buildBleuLab(body, env, st) {
  const fig = env.visual(body, "bleu-lab", {
    title: "BLEU: a candidate against its reference",
    caption: `Edit the ${dfn("candidate")} and the ${dfn("reference", "references")}. Counted n-grams earn credit, ${dfn("clipping", "clipped")} ones repeat a phrase more often than the reference does, the rest have no match. Indigo marks the candidate, bronze the reference, and the status word on each chip says what it earned.`,
  });
  const nF = rangeField("Highest n-gram order N", { min: 1, max: 4, step: 1, value: st.get().N, show: (v) => `BLEU-${v}` }, (N) => st.set({ N, show: Math.min(st.get().show, N) }));
  const preset = selectField("Load an example", PRESETS.map((p) => [p.id, p.label]), PRESETS[0].id, (id) => {
    const p = PRESETS.find((x) => x.id === id);
    st.set({ ...labOf(p), show: 1 });
    nF.setValue(p.N);
  });
  const smooth = selectField("Zero precisions", [["none", "Keep them (lecturer's form)"], ["add1", "Add-one smoothing, n ≥ 2 (not in slides)"]], "none", (v) => st.set({ smooth: v }));
  const showSel = selectField("Clipping table for n =", [["1", "1"]], "1", (v) => st.set({ show: Number(v) }));
  const cand = syncedText("Candidate (system output)", st, "cand", env);
  const ref1 = syncedText("Reference 1", st, "ref1", env);
  const ref2 = syncedText("Reference 2 (optional)", st, "ref2", env);

  const lens = h("dl", { class: "st-values" });
  const chipsEl = h("div", { class: "chip-rows" });
  const tableEl = scrollRegion("Clipping table");
  const pDl = h("dl", { class: "st-values" });
  const resDl = h("dl", { class: "st-values" });
  fig.append(controls(preset.el, nF.el, smooth.el), h("div", { class: "text-fields" }, cand.el, ref1.el, ref2.el), lens, controls(showSel.el), chipsEl, tableEl, pDl, resDl);

  function render(s) {
    const r = runBleu(exOf(s), s.smooth);
    const n = Math.min(s.show, s.N);
    const row = r.orders[n - 1];
    const refs = refTokens(exOf(s).refs);
    if (showSel.select.options.length !== s.N) showSel.select.replaceChildren(...Array.from({ length: s.N }, (_, i) => h("option", { value: String(i + 1) }, String(i + 1))));
    showSel.select.value = String(n);

    renderValues(lens, { "candidate length c": String(r.c), "reference lengths": r.refLens.length ? r.refLens.join(", ") : "none", "closest reference length r": String(r.r) });

    const marks = credit(evalTokens(s.cand), row.rows, n);
    chipsEl.replaceChildren(
      h("p", { class: "mini-h" }, marks.length ? `Candidate ${n}-grams` : `The candidate has fewer than ${n} words, so it has no ${n}-grams.`),
      marks.length ? chipList(`Candidate ${n}-grams and their credit`, marks, "is-cand") : null,
      ...refs.map((t, i) => [h("p", { class: "mini-h" }, `Reference ${i + 1} ${n}-grams`), chipList(`Reference ${i + 1} ${n}-grams`, ngrams(t, n).map((g) => ({ gram: g.join(" ") })), "is-ref")]),
    );

    const heads = ["n-gram", "in candidate", ...refs.map((_, i) => `in reference ${i + 1}`), "largest in a reference", "clipped = min"];
    tableEl.replaceChildren(
      h(
        "table",
        { class: "eval-table" },
        h("caption", {}, "Clipping table for n = ", h("span", { "data-output": "" }, String(n))),
        h("thead", {}, h("tr", {}, ...heads.map((t) => h("th", { scope: "col" }, t)))),
        h("tbody", {}, ...row.rows.map((x) => h("tr", {}, h("th", { scope: "row" }, x.gram), h("td", {}, String(x.cand)), ...x.refs.map((c) => h("td", {}, String(c))), h("td", {}, String(x.maxRef)), h("td", { class: "is-key" }, String(x.clip))))),
        h("tfoot", {}, h("tr", {}, h("th", { scope: "row" }, "Total"), h("td", { "data-output": "" }, String(row.total)), ...refs.map(() => h("td")), h("td"), h("td", { "data-output": "" }, String(row.clipped)))),
      ),
    );

    renderValues(pDl, Object.fromEntries(r.orders.map((o) => [`P_${o.n}`, `${o.clipped} / ${o.total} = ${fmt(o.p)}${s.smooth === "add1" && o.n > 1 ? `, smoothed ${fmt(o.pUsed)}` : ""}`])));
    renderValues(resDl, { "brevity penalty BP": r.bp, "geometric mean of the P_n": r.geoMean, [`BLEU-${s.N}`]: r.bleu }, [`BLEU-${s.N}`]);
  }
  env.track(st.on(render));
  render(st.get());
}

/** Brevity penalty: BP against candidate length for the lab's reference length. */
export function buildBrevity(body, env, st) {
  const fig = env.visual(body, "bp-curve", {
    title: "Brevity penalty",
    caption: `The ${dfn("brevity penalty")} is 1 when the candidate is as long as the reference or longer, and falls fast when it is shorter. The indigo dot is the lab's candidate.`,
  });
  const plotEl = h("div", { class: "lab-plot" });
  const dl = h("dl", { class: "st-values" });
  fig.append(h("div", { class: "lab-grid" }, plotEl, dl));

  const curve = (s) => {
    const { c, r } = runBleu(exOf(s), s.smooth);
    const top = Math.max(r, c) + 3;
    const points = Array.from({ length: top }, (_, i) => [i + 1, brevityPenalty(i + 1, r)]);
    const marks = c >= 1 ? [{ x: c, y: brevityPenalty(c, r), label: `c = ${c}`, colorVar: "--c-cand" }] : [];
    const opts = { xDomain: [1, top], yDomain: [0, 1], xLabel: "candidate length c", yLabel: "BP", title: `Brevity penalty for r = ${r}`, marks };
    return { c, r, series: [{ name: "BP", points, colorVar: "--ink" }], opts };
  };
  const first = curve(st.get());
  const plot = env.ctx.plots.linePlot(plotEl, first.series, first.opts);

  function render(s) {
    const { c, r, series, opts } = curve(s);
    plot.update(series, opts);
    renderValues(dl, {
      "candidate length c": String(c),
      "reference length r": String(r),
      "BP for this c": brevityPenalty(c, r),
      ...Object.fromEntries([0, 1, 2, 3].filter((k) => r - k >= 1).map((k) => [`BP if c = ${r - k}`, brevityPenalty(r - k, r)])),
    });
  }
  env.track(st.on(render));
  render(st.get());
}

/** The classic trap: one word repeated. Naive precision is perfect, clipped precision is not. */
export function buildClipDemo(body, env) {
  const st = store({ word: "the", reps: 6, ref: "the cat is on the mat" });
  const fig = env.visual(body, "clip-demo", {
    title: "Why clip? A candidate that repeats one word",
    caption: `Without ${dfn("clipping")} the candidate "the the the the the the" scores a perfect unigram ${dfn("precision")}. Clipping caps the credit at the reference's own count.`,
  });
  const word = textField("Repeated word", st.get().word, (v) => st.set({ word: v }), { maxLength: 40 });
  const reps = rangeField("Repeats", { min: 1, max: 10, step: 1, value: st.get().reps, show: (v) => `${v} times` }, (v) => st.set({ reps: v }));
  const ref = textField("Reference", st.get().ref, (v) => st.set({ ref: v }), { wide: true, maxLength: 120 });
  const dl = h("dl", { class: "st-values" });
  const barEl = h("div", { class: "lab-plot" });
  fig.append(controls(word.el, reps.el, ref.el), h("div", { class: "lab-grid" }, dl, barEl));
  const bars = env.ctx.plots.barChart(barEl, [0, 0], { labels: ["naive", "clipped"], colorVar: "--ink", domain: [0, 1], title: "Unigram precision" });

  function render(s) {
    const cand = Array(s.reps).fill(evalTokens(s.word)).flat();
    const refs = refTokens([s.ref]);
    const t = clipTable(cand, refs, 1);
    const naive = naivePrecision(cand, refs, 1);
    const clipped = modifiedPrecision(cand, refs, 1);
    renderValues(
      dl,
      { candidate: cand.join(" ") || "empty", "largest count in the reference": t.rows[0] ? String(t.rows[0].maxRef) : "—", "naive precision": naive, "clipped credit": `${t.clipped} / ${t.total}`, "clipped precision P_1": clipped },
      ["clipped precision P_1"],
    );
    bars.update([naive, clipped]);
  }
  env.track(st.on(render));
  render(st.get());
}
