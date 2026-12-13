// Exam-style problem cards: editable givens, restated givens, live answer key, reveal-next-step checkers.
import { co2Kg, cosine, fairnessGaps, groupRates, mean, sampleStd, trainingEnergyKwh, trainingFlops } from "../../core/ethics.js";
import { fmt } from "../../ui/format.js";
import { T, h } from "../../ui/dom.js";
import { controls, field, matrixEditor, numInput } from "../../ui/forms.js";
import { texRow } from "../../ui/katex.js";
import { renderValues } from "../../ui/stepper.js";
import { RISKS, riskCodes } from "./data.js";
import { CELLS, GROUPS } from "./fairness.js";
import { problems } from "./problems.js";
import { sci } from "./notation.js";

const f4 = (x) => fmt(x, 4);
const paren = (x) => `\\left(${f4(x)}\\right)`;

function tableEditor(g, change) {
  const grid = h("div", { class: "tbl-ed", role: "group", "aria-label": "Confusion counts for two groups" }, h("span", { class: "tbl-h" }), ...CELLS.map(([, s, long]) => h("span", { class: "tbl-h", title: long }, s)));
  GROUPS.forEach((gr) => {
    grid.append(h("span", { class: "tbl-r" }, `Group ${gr}`));
    CELLS.forEach(([k, s, long]) => grid.append(numInput(g[gr][k], `Group ${gr}, ${long} (${s})`, (v) => change({ [gr]: { ...g[gr], [k]: Math.max(0, Math.round(v)) } }), { min: 0, max: 99999, step: 1, integer: true })));
  });
  return grid;
}

// ---- reveal steps, keyed by part.step; each returns thunks -> {text, tex?} ----

function fairSteps(g, which) {
  const a = groupRates(g.A);
  const b = groupRates(g.B);
  const d = fairnessGaps(g.A, g.B);
  const all = {
    dp: () => ({
      text: `<strong>Demographic parity.</strong> Selection rate = (TP + FP) / n. Group A: (${g.A.tp} + ${g.A.fp}) / ${a.n} = ${f4(a.selection)}. Group B: (${g.B.tp} + ${g.B.fp}) / ${b.n} = ${f4(b.selection)}.`,
      tex: T`\mathrm{DP}=${f4(a.selection)}-${paren(b.selection)}=${f4(d.demographicParity)}`,
    }),
    tpr: () => ({
      text: `<strong>Equal opportunity.</strong> TPR = TP / (TP + FN), the share of truly positive people the model finds. Group A: ${g.A.tp} / ${g.A.tp + g.A.fn} = ${f4(a.tpr)}. Group B: ${g.B.tp} / ${g.B.tp + g.B.fn} = ${f4(b.tpr)}.`,
      tex: T`\mathrm{EO}=${f4(a.tpr)}-${paren(b.tpr)}=${f4(d.equalOpportunity)}`,
    }),
    fpr: () => ({
      text: `<strong>False positive rate.</strong> FPR = FP / (FP + TN). Group A: ${g.A.fp} / ${g.A.fp + g.A.tn} = ${f4(a.fpr)}. Group B: ${g.B.fp} / ${g.B.fp + g.B.tn} = ${f4(b.fpr)}.`,
      tex: T`\mathrm{FPR}_A-\mathrm{FPR}_B=${f4(a.fpr)}-${paren(b.fpr)}=${f4(d.fprGap)}`,
    }),
    ppv: () => ({
      text: `<strong>Predictive parity.</strong> PPV = TP / (TP + FP), the share of positive decisions that are right. Group A: ${g.A.tp} / ${g.A.tp + g.A.fp} = ${f4(a.ppv)}. Group B: ${g.B.tp} / ${g.B.tp + g.B.fp} = ${f4(b.ppv)}.`,
      tex: T`\mathrm{PPV}_A-\mathrm{PPV}_B=${f4(a.ppv)}-${paren(b.ppv)}=${f4(d.predictiveParity)}`,
    }),
  };
  return which.map((k) => all[k]);
}

const wvals = (g) => ({ cosA: g.A.map((a) => cosine(g.w, a)), cosB: g.B.map((b) => cosine(g.w, b)) });
const energyOf = (g) => trainingEnergyKwh(g);

const STEPS = {
  fair2: (g) => fairSteps(g, ["dp", "tpr"]),
  fair3: (g) => fairSteps(g, ["dp", "tpr", "ppv"]),
  fair4: (g) => fairSteps(g, ["dp", "tpr", "fpr", "ppv"]),
  weatMeans: (g) => [
    () => ({ text: "<strong>Cosines.</strong> cos(w, a) = w·a / (|w||a|) for every attribute word.", tex: T`\cos(w,A)=${texRow(wvals(g).cosA, 4)},\quad \cos(w,B)=${texRow(wvals(g).cosB, 4)}` }),
    () => ({ text: "<strong>Average each set.</strong>", tex: T`\overline{\cos(w,A)}=${f4(mean(wvals(g).cosA))},\quad \overline{\cos(w,B)}=${f4(mean(wvals(g).cosB))}` }),
  ],
  weatS: (g) => [
    () => ({ text: "<strong>Subtract.</strong> A positive score means w sits closer to A.", tex: T`s(w,A,B)=${f4(mean(wvals(g).cosA))}-${paren(mean(wvals(g).cosB))}=${f4(mean(wvals(g).cosA) - mean(wvals(g).cosB))}` }),
  ],
  weatD: (g) => {
    const all = () => [...g.X, ...g.Y];
    return [
      () => ({ text: "<strong>Group means.</strong>", tex: T`\overline{s}_X=${f4(mean(g.X))},\quad \overline{s}_Y=${f4(mean(g.Y))}` }),
      () => ({ text: `<strong>Sample standard deviation</strong> of all ${all().length} scores. Mean ${f4(mean(all()))}; divide the sum of squared deviations by n − 1 = ${all().length - 1}.`, tex: T`\operatorname{std}=${f4(sampleStd(all()))}` }),
      () => ({ text: "<strong>Effect size.</strong> Difference of the group means divided by that spread.", tex: T`d=\dfrac{${f4(mean(g.X))}-${paren(mean(g.Y))}}{${f4(sampleStd(all()))}}=${f4((mean(g.X) - mean(g.Y)) / sampleStd(all()))}` }),
    ];
  },
  kwh: (g) => [
    () => ({ text: `<strong>Energy.</strong> GPUs × power (kW) × hours × PUE = ${g.gpus} × ${fmt(g.watts / 1000, 3)} × ${g.hours} × ${g.pue}.`, tex: T`E=${fmt(energyOf(g), 4)}\ \text{kWh}` }),
  ],
  co2: (g) => [
    () => ({ text: `<strong>First grid.</strong> kg CO₂e = kWh × (g per kWh) / 1000 = ${f4(energyOf(g))} × ${g.g1} / 1000.`, tex: T`${f4(co2Kg(energyOf(g), g.g1))}\ \text{kg}` }),
    () => ({ text: `<strong>Second grid.</strong> ${f4(energyOf(g))} × ${g.g2} / 1000.`, tex: T`${f4(co2Kg(energyOf(g), g.g2))}\ \text{kg}` }),
  ],
  flops: (g) => [
    () => ({ text: `<strong>6ND.</strong> N = ${g.params} × 10⁹, D = ${g.tokens} × 10⁹, so 6 × N × D = ${sci(trainingFlops(g.params * 1e9, g.tokens * 1e9))}.`, tex: T`\text{FLOPs}\div10^{21}=${f4(trainingFlops(g.params * 1e9, g.tokens * 1e9) / 1e21)}` }),
    () => ({ text: "<strong>Double the tokens.</strong> FLOPs grow in proportion to D, so they double.", tex: T`${f4(trainingFlops(g.params * 1e9, 2 * g.tokens * 1e9) / 1e21)}` }),
  ],
  match: (g) =>
    g.scenarios.map((s) => () => ({ text: `<strong>${s.id}.</strong> ${RISKS[s.risk]}, code ${s.risk + 1}.${s.why ? ` ${s.why}` : ""}` })),
};

// ---- kinds: editors(g, change), restate(g), key(g) ----

const KINDS = {
  fairness: {
    editors: (g, change) => [tableEditor(g, change)],
    restate: (g) => ({ "given group A (TP, FP, FN, TN)": CELLS.map(([k]) => g.A[k]), "given group B (TP, FP, FN, TN)": CELLS.map(([k]) => g.B[k]) }),
    key(g) {
      const a = groupRates(g.A);
      const b = groupRates(g.B);
      const d = fairnessGaps(g.A, g.B);
      return {
        "selection rate A, B": [a.selection, b.selection],
        "TPR A, B": [a.tpr, b.tpr],
        "FPR A, B": [a.fpr, b.fpr],
        "PPV A, B": [a.ppv, b.ppv],
        "demographic parity difference": d.demographicParity,
        "equal opportunity gap (TPR)": d.equalOpportunity,
        "FPR gap": d.fprGap,
        "predictive parity difference (PPV)": d.predictiveParity,
      };
    },
  },
  energy: {
    editors: (g, change) => [
      controls(
        field("GPUs", g.gpus, (gpus) => change({ gpus }), { min: 1, max: 1000000 }),
        field("Power per GPU (W)", g.watts, (watts) => change({ watts }), { min: 0, max: 2000 }),
        field("Hours", g.hours, (hours) => change({ hours }), { min: 0, max: 100000 }),
        field("PUE", g.pue, (pue) => change({ pue }), { min: 1, max: 3 }),
        field("First grid (g CO₂e per kWh)", g.g1, (g1) => change({ g1 }), { min: 0, max: 2000 }),
        field("Second grid (g CO₂e per kWh)", g.g2, (g2) => change({ g2 }), { min: 0, max: 2000 }),
      ),
    ],
    restate: (g) => ({ "given GPUs, W, hours, PUE": [g.gpus, g.watts, g.hours, g.pue], "given intensities (g per kWh)": [g.g1, g.g2] }),
    key: (g) => ({ "energy (kWh)": energyOf(g), "CO₂e at the first intensity (kg)": co2Kg(energyOf(g), g.g1), "CO₂e at the second intensity (kg)": co2Kg(energyOf(g), g.g2) }),
  },
  weat: {
    editors: (g, change) => [
      matrixEditor("w (the word)", [g.w], { cls: "c-emb", name: "w", onChange: (M) => change({ w: M[0] }) }),
      matrixEditor("A (male words, one per row)", g.A, { cls: "c-emb", name: "A", onChange: (A) => change({ A }) }),
      matrixEditor("B (female words, one per row)", g.B, { cls: "c-emb", name: "B", onChange: (B) => change({ B }) }),
    ],
    restate: (g) => ({ "given w": g.w, "given A": g.A, "given B": g.B }),
    key(g) {
      const { cosA, cosB } = wvals(g);
      return { "cosines with A": cosA, "cosines with B": cosB, "mean cosine with A": mean(cosA), "mean cosine with B": mean(cosB), "association score s": mean(cosA) - mean(cosB) };
    },
  },
  weatD: {
    editors: (g, change) => [
      controls(
        ...g.X.map((v, i) => field(`Group X score ${i + 1}`, v, (x) => change({ X: g.X.map((y, k) => (k === i ? x : y)) }), { min: -2, max: 2 })),
        ...g.Y.map((v, i) => field(`Group Y score ${i + 1}`, v, (x) => change({ Y: g.Y.map((y, k) => (k === i ? x : y)) }), { min: -2, max: 2 })),
      ),
    ],
    restate: (g) => ({ "given scores, group X": g.X, "given scores, group Y": g.Y }),
    key(g) {
      const std = sampleStd([...g.X, ...g.Y]);
      return { "mean X": mean(g.X), "mean Y": mean(g.Y), "sample std": std, "effect size d": (mean(g.X) - mean(g.Y)) / std };
    },
  },
  flops: {
    editors: (g, change) => [controls(field("Parameters N (billions)", g.params, (params) => change({ params }), { min: 0.001, max: 100000 }), field("Tokens D (billions)", g.tokens, (tokens) => change({ tokens }), { min: 0.001, max: 1000000 }))],
    restate: (g) => ({ "given N and D (billions)": [g.params, g.tokens] }),
    key: (g) => ({ "FLOPs ≈ 6ND": sci(trainingFlops(g.params * 1e9, g.tokens * 1e9)), "FLOPs ÷ 10²¹": trainingFlops(g.params * 1e9, g.tokens * 1e9) / 1e21, "FLOPs ÷ 10²¹ with doubled tokens": trainingFlops(g.params * 1e9, 2 * g.tokens * 1e9) / 1e21 }),
  },
  match: {
    editors: (g) => [h("ul", { class: "sc-list" }, ...g.scenarios.map((s) => h("li", { class: "sc-item" }, h("p", { class: "sc-text" }, h("strong", {}, `${s.id}. `), s.text))))],
    restate: (g) => ({ "scenarios to classify": g.scenarios.length }),
    key: (g) => ({ "category numbers": riskCodes(g.scenarios), "categories": g.scenarios.map((s) => `${s.id}: ${RISKS[s.risk]}`).join("; ") }),
  },
};

export function card(parent, env, p) {
  const { ctx } = env;
  const kind = KINDS[p.kind];
  const g = structuredClone(p.given);
  const fig = ctx.sections.visual(parent, "problem", { title: p.title });
  fig.parentElement.dataset.tag = p.tag; // tag = data only, heading shows title
  fig.parentElement.classList.add("problem");

  const dl = h("dl", { class: "st-values" });
  // Native <details>, closed until opened, so practice is not spoiled. The live key sits inside.
  const key = ctx.sections.answerKey(h("div"), { title: "Live answer key", hint: "Try the problem first, then open this." });
  key.body.append(dl);
  const checkers = h("div", { class: "checkers" });
  // Given restated as live outputs: they move with the inputs even while the key is hidden.
  const restated = h("dl", { class: "st-values" });

  function mountCheckers() {
    const prev = [...checkers.querySelectorAll("input.ck-input")].map((i) => i.value);
    checkers.replaceChildren();
    p.parts.forEach((part) => ctx.sections.checker(checkers, { label: part.label, expected: () => part.answer(g), tol: 1e-3, steps: STEPS[part.step](g) }));
    checkers.querySelectorAll("input.ck-input").forEach((i, k) => (i.value = prev[k] ?? ""));
  }
  function refresh() {
    renderValues(dl, kind.key(g));
    renderValues(restated, kind.restate(g));
    mountCheckers();
  }
  const change = (patch) => {
    Object.assign(g, patch);
    refresh();
  };

  fig.append(
    h("p", { class: "q-meta" }, h("span", { class: "marks" }, `${p.marks} marks`)),
    ...(p.prompt ? [h("p", { class: "q-text" }, p.prompt)] : []),
    h("p", { class: "q-text" }, p.ask),
    ...(p.type === "theory" ? [h("p", { class: "cs-note" }, "Write the essay on paper first, then compare it with the model answer in the trainer below. The worked part is a live check.")] : []),
    h("div", { class: "given" }, ...kind.editors(g, change)),
    restated,
    key.el,
    checkers,
  );
  refresh();
}

export function buildExam(body, env) {
  const [lead, ...more] = problems;
  card(body, env, lead);
  const extra = env.ctx.sections.collapsible(body, `More practice: ${more.length} problems in the exam's style`);
  extra.parentElement.open = true;
  more.forEach((p) => card(extra, env, p));
}
