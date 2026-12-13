// 9.2.1 hallucination and 9.2.2 training-cost figures. Numbers from compute.js and js/core/ethics.js.
import { co2Kg, gpuHours, tokensPerParam, trainingEnergyKwh, trainingFlops } from "../../../core/ethics.js";
import { fmt } from "../../../ui/format.js";
import { h } from "../../../ui/dom.js";
import { rangeField } from "../../../ui/forms.js";
import { rowsFigure, sci } from "../../u1/figures/rows.js";
import { chain, faithfulness, hallucinationRate, rate } from "../compute.js";
import { subject as hall } from "../text/u9-2-1.js";
import { subject as cost } from "../text/u9-2-2.js";
import { T } from "../../../ui/dom.js";
import { B, c, E, flowPart, M, pk, shape } from "./flow.js";

const n2 = (x) => Number(x).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---- 9.2.1 ----

export function hallFacts() {
  const { total, supported } = hall.data.claims;
  const { retrieval, faithfulGivenRetrieval } = hall.data.rag;
  const sc = hall.data.selfConsistency;
  const faith = faithfulness(supported, total);
  return { total, supported, faith, rateH: hallucinationRate(faith), retrieval, gen: faithfulGivenRetrieval, chain: chain(retrieval, faithfulGivenRetrieval), samples: sc.samples, agree: sc.agree, agreement: rate(sc.agree, sc.samples) };
}

const claimChips = (f, judged) => Array.from({ length: f.total }, (_, i) => ({ id: `cl${i}`, t: `Claim ${i + 1}`, sub: judged ? (i < f.supported ? "supported" : "not supported") : "", cls: judged ? (i < f.supported ? "is-win" : "is-miss") : "is-on" }));

export function hallStates() {
  const f = hallFacts();
  return [
    {
      rows: [
        { label: "Ask", chips: [c("Question")] },
        { label: "Model answers", chips: [c("Smooth answer", "cites three papers"), c("Open each source", "none of them exists", "is-miss")] },
      ],
    },
    {
      rows: [
        { label: "Source says", chips: [c("Event in 1958")] },
        { label: "Summary line 1", chips: [c("Event in 1985", "contradicts the source: intrinsic", "is-miss")] },
        { label: "Summary line 2", chips: [c("A quote the article never had", "adds unsupported content: extrinsic", "is-new")] },
      ],
    },
    {
      rows: [
        { label: "Four things push toward a wrong word", chips: [c("Next-word objective"), c("Data gaps"), c("Sampling"), c("Forced answer")].map((x, i) => ({ ...x, id: `c${i}` })) },
        { label: "Result", chips: [c("Plausible wrong output", "", "is-miss")] },
      ],
    },
    {
      rows: [
        { label: "Answer split into claims, each checked", chips: claimChips(f, true) },
        { bars: [{ label: "Faithfulness", value: f.faith, max: 1, text: fmt(f.faith, 2), fmt: (v) => fmt(v, 2) }, { label: "Hallucination rate", value: f.rateH, max: 1, text: fmt(f.rateH, 2), fmt: (v) => fmt(v, 2) }] },
      ],
    },
    {
      rows: [
        { label: "Rungs, from cheapest to last", chips: [c("Better data and instructions"), c("Answer only from the context"), c("Retrieval grounding"), c("Lower temperature"), c("Abstain when unsure"), c("Human review", "", "is-win")].map((x, i) => ({ ...x, id: `r${i}` })) },
        { bars: [{ label: `Self-consistency: ${fmt(f.agree, 0)} of ${fmt(f.samples, 0)} samples agree`, value: f.agreement, max: 1, text: fmt(f.agreement, 2), fmt: (v) => fmt(v, 2) }] },
      ],
    },
    {
      rows: [
        { label: "Grounded answer", chips: [c("Question"), c("Retriever", "top passages"), c("Augmented prompt"), c("Generator"), c("Grounding check", "claim by claim"), c("Answer with citations", "", "is-win")].map((x, i) => ({ ...x, id: `g${i}` })) },
        { label: "No support found", chips: [c("Abstain", "context lacks the answer", "is-miss")] },
      ],
    },
    {
      rows: [
        {
          bars: [
            { label: "P(good retrieval)", value: f.retrieval, max: 1, text: fmt(f.retrieval, 2), fmt: (v) => fmt(v, 2) },
            { label: "P(faithful | good retrieval)", value: f.gen, max: 1, text: fmt(f.gen, 2), fmt: (v) => fmt(v, 2) },
            { label: "Product of the two", value: f.chain, max: 1, text: fmt(f.chain, 3), fmt: (v) => fmt(v, 3) },
          ],
        },
      ],
    },
    {
      rows: [
        { label: "Threats around a deployed model", chips: [c("Misinformation"), c("Prompt injection", "hidden instructions in retrieved text"), c("Harmful output"), c("Data leakage")].map((x, i) => ({ ...x, id: `t${i}` })) },
        { label: "At the gate", chips: [c("Human review", "before use", "is-win")] },
      ],
    },
  ];
}

export const hallFigure = rowsFigure(() => hallStates());

// ---- data flow of 9.2.1: answer -> claims -> verdicts -> count -> faithfulness -> hallucination rate ----

const HALL_LABELS = ["Answer in", "Split into claims", "Check each claim", "Count the supported", "Faithfulness", "Hallucination rate"];

export function hallDef(state) {
  const n = state.total;
  const k = state.supported;
  const faith = faithfulness(k, n);
  const rateH = hallucinationRate(faith);
  const verdicts = Array.from({ length: n }, (_, i) => `claim ${i + 1} ${i < k ? "supported" : "not supported"}`).join("; ");
  const boxes = [
    B("ans", "Draft answer", 0, 0, M(T`a=\text{model}(q,\ \text{passages})`, "the model writes an answer from the question and the retrieved passages.", { answer: "1 text" })),
    B("split", "Split into claims", 1, 0, M(T`a\;\mapsto\;\{c_1,\dots,c_n\}`, "cut the answer into single statements that can each be true or false.", { n: String(n) })),
    B("check", "Check each claim", 2, 0, M(T`v_i=\begin{cases}1&\text{a passage supports }c_i\\0&\text{otherwise}\end{cases}`, "compare each claim with the passages and mark it supported or not.", { verdicts })),
    B("count", "Count supported", 2, 1, M(T`k=\sum_{i=1}^{n}v_i`, "add up the ones.", { k: String(k), n: String(n) })),
    B("faith", "Faithfulness", 1, 1, M(T`\text{faithfulness}=\dfrac{k}{n}`, "supported claims divided by all claims.", { "k / n": `${k} / ${n}`, faithfulness: fmt(faith, 3) })),
    B("rate", "Hallucination rate", 0, 1, M(T`\text{rate}=1-\dfrac{k}{n}`, "one minus faithfulness.", { "1 − faithfulness": `1 − ${fmt(faith, 3)}`, rate: fmt(rateH, 3) })),
  ];
  const edges = [
    E("ans", "split", "1 text"),
    E("split", "check", shape(n)),
    E("check", "count", shape(n)),
    E("count", "faith", "2 numbers"),
    E("faith", "rate", "1 number"),
  ];
  const steps = [
    { caption: "The draft answer and the retrieved passages enter the check.", body: "The model has written a draft from the question and the retrieved passages.", active: ["ans"], packets: [pk("ans>split", "answer")], values: { answer: "1 text" } },
    { caption: `The answer is split into ${n} single claims.`, body: `Cut the answer into ${n} statements that can each be checked alone.`, active: ["split"], packets: [pk("split>check", "claims")], values: { claims: String(n) } },
    { caption: `Each claim is compared with the passages: ${k} supported, ${n - k} not.`, body: `Compare every claim with the passages: ${k} supported, ${n - k} not supported.`, active: ["check"], packets: [pk("check>count", "verdicts")], values: { verdicts } },
    { caption: `${k} of ${n} claims are supported.`, body: `Count the supported claims: k = ${k} of n = ${n}.`, active: ["count"], packets: [pk("count>faith", "k and n")], values: { k: String(k), n: String(n) } },
    { caption: `Faithfulness = ${k} / ${n} = ${fmt(faith, 3)}.`, body: `Divide: ${k} / ${n} = ${fmt(faith, 3)}.`, active: ["faith"], packets: [pk("faith>rate", "faithfulness")], values: { "k / n": `${k} / ${n}`, faithfulness: fmt(faith, 3) } },
    { caption: `Hallucination rate = 1 − ${fmt(faith, 3)} = ${fmt(rateH, 3)}.`, body: `Subtract from one: 1 − ${fmt(faith, 3)} = ${fmt(rateH, 3)}.`, active: ["rate"], packets: [], values: { faithfulness: fmt(faith, 3), "hallucination rate": fmt(rateH, 3) } },
  ].map((st, i) => ({ ...st, label: HALL_LABELS[i] }));
  return { boxes, edges, steps };
}

/** Data-flow part of 9.2.1: typed claim counts over the claim-check chain. */
export const hallFlowPart = () => {
  const { total, supported } = hall.data.claims;
  return flowPart({
    init: { total, supported },
    fields: [
      { key: "total", label: "Claims in the answer", min: 1, max: 12, integer: true },
      { key: "supported", label: "Claims the passages support", min: 0, max: 12, integer: true, why: "it cannot exceed the claims in the answer" },
    ],
    def: hallDef,
    normalise: (s) => ({ ...s, supported: Math.min(s.supported, s.total) }),
  });
};

/** Step part of 9.2.1: from claims to the chain. */
export function hallSteps() {
  const f = hallFacts();
  return [
    { label: hall.data.steps[0], caption: `Split the answer into ${fmt(f.total, 0)} claims.`, rows: [{ chips: claimChips(f, false) }] },
    { label: hall.data.steps[1], caption: `${fmt(f.supported, 0)} of the ${fmt(f.total, 0)} claims are in the source.`, rows: [{ chips: claimChips(f, true) }] },
    {
      label: hall.data.steps[2],
      caption: `${fmt(f.supported, 0)} supported over ${fmt(f.total, 0)} claims.`,
      latex: String.raw`\text{faithfulness}=\dfrac{${f.supported}}{${f.total}}=${fmt(f.faith, 2)}`,
      values: { faithfulness: f.faith, "hallucination rate": f.rateH },
      highlight: "faithfulness",
      rows: [{ chips: claimChips(f, true) }, { bars: [{ label: "Faithfulness", value: f.faith, max: 1, text: fmt(f.faith, 2) }] }],
    },
    { label: hall.data.steps[3], caption: "Retrieve passages, answer only from them, check each claim.", rows: [{ chips: [c("Retrieve"), c("Answer from passages"), c("Check claims", "", "is-win")].map((x, i) => ({ ...x, id: `p${i}` })) }] },
    {
      label: hall.data.steps[4],
      caption: `Multiply the stage reliabilities: ${fmt(f.retrieval, 2)} × ${fmt(f.gen, 2)}.`,
      latex: String.raw`${f.retrieval}\times ${f.gen}=${fmt(f.chain, 3)}`,
      values: { "chain reliability": f.chain },
      highlight: "chain reliability",
      rows: [{ bars: [{ label: "Retrieval", value: f.retrieval, max: 1, text: fmt(f.retrieval, 2) }, { label: "Generation", value: f.gen, max: 1, text: fmt(f.gen, 2) }, { label: "Chain", value: f.chain, max: 1, text: fmt(f.chain, 3) }] }],
    },
  ];
}

// ---- 9.2.2 ----

export function costFacts() {
  const d = cost.data;
  const energy = trainingEnergyKwh(d.run);
  const co2 = d.grids.map((g) => co2Kg(energy, g.gramsPerKwh));
  const fe = trainingEnergyKwh(d.fineTune);
  const flops = trainingFlops(d.scale.params, d.scale.tokens);
  const { peakTflops, mfu } = d.scale;
  return {
    run: d.run, grids: d.grids, energy, co2, ratio: co2[2] / co2[0],
    fine: d.fineTune, fineEnergy: fe, fineCo2: [co2Kg(fe, d.grids[0].gramsPerKwh), co2Kg(fe, d.grids[2].gramsPerKwh)],
    scale: d.scale, flops, hours: gpuHours(flops, { peakTflops, mfu }), tpp: tokensPerParam(d.scale.params, d.scale.tokens),
  };
}

// two sliders (parameters, tokens) -> FLOPs and GPU-hours
function computeEl() {
  const f = costFacts();
  const host = h("div", { class: "u9-compute" });
  const out = h("div", { class: "u1-bars" });
  const state = { p: f.scale.params / 1e9, t: f.scale.tokens / 1e9 };
  const row = (label, text) => h("div", { class: "u1-bar" }, h("span", { class: "u1-bl" }, label), h("span", { class: "u1-bt", "aria-hidden": "true" }), h("span", { class: "u1-bv" }, text));
  const paint = () => {
    const fl = trainingFlops(state.p * 1e9, state.t * 1e9);
    out.replaceChildren(row("Training FLOPs", sci(fl, 2)), row("GPU-hours", fmt(gpuHours(fl, f.scale), 0)));
  };
  const a = rangeField("Parameters N (billions)", { min: 1, max: 70, step: 1, value: state.p, show: (v) => fmt(v, 0) }, (v) => ((state.p = v), paint()));
  const b = rangeField("Tokens D (billions)", { min: 100, max: 2000, step: 100, value: state.t, show: (v) => fmt(v, 0) }, (v) => ((state.t = v), paint()));
  paint();
  host.append(h("div", { class: "ctl-row" }, a.el, b.el), out);
  return host;
}

export function costStates() {
  const f = costFacts();
  const r = f.run;
  return [
    {
      rows: [
        { label: "From run to carbon", chips: [c(`${r.gpus} GPUs × ${r.watts} W`), c(`${r.hours} hours`), c(`PUE ${fmt(r.pue, 1)}`), c(`${n2(f.energy)} kWh`, "energy", "is-win"), c("× grid g/kWh", "carbon", "is-new")].map((x, i) => ({ ...x, id: `e${i}` })) },
      ],
    },
    {
      rows: [
        { bars: [{ label: "Energy (kWh)", value: f.energy, max: f.energy, text: n2(f.energy) }] },
        { label: "The same energy on three grids (kg CO₂)", bars: f.grids.map((g, i) => ({ label: `${g.name} (${fmt(g.gramsPerKwh, 0)} g/kWh)`, value: f.co2[i], max: Math.max(...f.co2), text: n2(f.co2[i]) })) },
      ],
    },
    { rows: [{ label: "Compute from N and D", chips: [c("6 × N × D", "FLOPs"), c("÷ speed achieved", "GPU-seconds"), c("÷ 3600", "GPU-hours", "is-win")].map((x, i) => ({ ...x, id: `f${i}` })) }, { el: () => computeEl() }], note: `Preset: N = ${fmt(f.scale.params / 1e9, 0)} billion, D = ${fmt(f.scale.tokens / 1e9, 0)} billion tokens.` },
    {
      rows: [
        { label: "Reuse: energy of two runs (kWh)", bars: [{ label: "Train from scratch", value: f.energy, max: f.energy, text: n2(f.energy) }, { label: "Fine-tune an existing model", value: f.fineEnergy, max: f.energy, text: n2(f.fineEnergy) }] },
        { label: "Clean grid: the fine-tune run (kg CO₂)", bars: [{ label: f.grids[0].name, value: f.fineCo2[0], max: f.fineCo2[1], text: n2(f.fineCo2[0]) }, { label: f.grids[2].name, value: f.fineCo2[1], max: f.fineCo2[1], text: n2(f.fineCo2[1]) }] },
      ],
    },
  ];
}

export const costFigure = rowsFigure(() => costStates());
