// 9.1.1 risks and 9.1.3 privacy figures. Numbers from compute.js (k, Laplace scale).
import { fmt } from "../../../ui/format.js";
import { h } from "../../../ui/dom.js";
import { rangeField } from "../../../ui/forms.js";
import { RISKS, SCENARIOS, riskCodes } from "../../../modules/ethics/data.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { kAnonymity, laplaceDensity, laplaceScale } from "../compute.js";
import { subject as risk } from "../text/u9-1-1.js";
import { subject as priv } from "../text/u9-1-3.js";
import { c } from "./flow.js";

// ---- 9.1.1 ----

/** Scenario key from the old module, checked against the text file's key. */
export function riskFacts() {
  const rows = SCENARIOS.map((s) => ({ id: s.id, text: s.text, risk: RISKS[s.risk] }));
  const agree = rows.every((r, i) => r.risk === risk.data.scenarios[i].risk);
  return { rows, codes: riskCodes(SCENARIOS), agree };
}

export function riskStates() {
  const f = riskFacts();
  return [
    { rows: [{ label: "From draft to use", chips: [c("AI draft", "reads fluently"), c("A person reviews", "facts, sources, bias", "is-new"), c("Used or published", "", "is-win")].map((x, i) => ({ ...x, id: `d${i}` })) }] },
    {
      rows: [
        { label: "Risk", chips: [c("Hallucination", "", "is-miss"), c("Bias", "", "is-miss"), c("Misinformation", "", "is-miss"), c("Data leakage", "", "is-miss")] },
        { label: "Safeguard", chips: [c("Check a source", "", "is-win"), c("Test by group", "", "is-win"), c("Verify before sharing", "", "is-win"), c("Keep private data out", "", "is-win")] },
      ],
    },
    { rows: [{ table: { caption: "Scenario and its main risk", head: ["Scenario", "Main risk"], rows: f.rows.map((r) => [`${r.id}. ${r.text}`, r.risk]) } }] },
    { rows: [{ label: "Principle and what it asks", chips: [c("Transparency and accountability", "say AI was used"), c("Accuracy and integrity", "verify facts and sources"), c("No misuse or plagiarism", "do not pass it off as yours"), c("Privacy and confidentiality", "keep shared data out")] }] },
    { rows: [{ label: "Who answers for the text", chips: [c("AI draft"), c("Reviewer checks it", "facts, bias, sensitive data", "is-new"), c("Reviewer's name attached", "", "is-win"), c("Published")].map((x, i) => ({ ...x, id: `a${i}` })) }] },
  ];
}

export const riskFigure = rowsFigure(() => riskStates());

// ---- 9.1.3 ----

const REC = (id, age, post) => [id, age, post];
// Six records: ages banded, postcodes cut; widening merges the last one into the middle group.
const BEFORE = [REC("R1", "30-39", "44600"), REC("R2", "30-39", "44600"), REC("R3", "30-39", "44600"), REC("R4", "40-49", "44600"), REC("R5", "40-49", "44600"), REC("R6", "50-59", "44700")];
const AFTER = BEFORE.map(([id, a, p]) => (id === "R6" || a === "40-49" ? [id, "40-59", "446xx"] : [id, a, p]));

const groupSizes = (recs) => [...recs.reduce((m, [, a, p]) => m.set(`${a}|${p}`, (m.get(`${a}|${p}`) ?? 0) + 1), new Map()).values()];

export function privacyFacts() {
  const d = priv.data;
  const before = groupSizes(BEFORE);
  const after = groupSizes(AFTER);
  const { sensitivity, epsilons } = d.dp;
  return { before, after, kBefore: kAnonymity(before), kAfter: kAnonymity(after), groupsOk: before.join() === d.groups.join() && after.join() === d.merged.join(), sensitivity, epsilons, scales: epsilons.map((e) => laplaceScale(sensitivity, e)) };
}

// table with each record's group size; mark = first record of the smallest group
const recTable = (caption, recs) => {
  const key = ([, a, p]) => `${a}|${p}`;
  const n = (r) => recs.filter((x) => key(x) === key(r)).length;
  const min = Math.min(...recs.map(n));
  return { caption, head: ["Record", "Age band", "Postcode", "Group size"], rows: recs.map((r) => [r[0], r[1], r[2], n(r)]), mark: recs.findIndex((r) => n(r) === min) };
};

// slider for epsilon: noise scale and peak density move together
function noiseEl() {
  const f = privacyFacts();
  const host = h("div", { class: "u9-noise" });
  const out = h("div", { class: "u1-bars" });
  const bar = (label, v, max, text) =>
    h("div", { class: "u1-bar" }, h("span", { class: "u1-bl" }, label), h("span", { class: "u1-bt", "aria-hidden": "true" }, h("span", { class: "u1-bf", style: `inline-size:${(Math.max(0, Math.min(1, v / max)) * 100).toFixed(1)}%` })), h("span", { class: "u1-bv" }, text));
  const paint = (eps) => {
    const b = laplaceScale(f.sensitivity, eps);
    out.replaceChildren(bar("Noise scale b", b, 4, fmt(b, 2)), bar("Peak density at 0", laplaceDensity(0, b), 1, fmt(laplaceDensity(0, b), 3)));
  };
  const field = rangeField("Privacy budget ε", { min: 0.25, max: 2, step: 0.25, value: f.epsilons[0], show: (v) => fmt(v, 2) }, paint);
  paint(f.epsilons[0]);
  host.append(h("div", { class: "ctl-row" }, field.el), out);
  return host;
}

export function privacyStates() {
  const f = privacyFacts();
  return [
    { rows: [{ label: "Where private text can leave", chips: [c("Prompt", "pasted into a public tool"), c("Model", "memorised training text"), c("Outputs and logs", "kept by the service")].map((x, i) => ({ ...x, id: `l${i}` })) }] },
    { rows: [{ label: "Prefix in, record out", chips: [c("My email address is", "prefix typed in"), c("…@example.org", "a string seen in training", "is-miss")] }] },
    {
      rows: [
        { table: recTable("Before: groups on age band and postcode", BEFORE) },
        { table: recTable("After: the single record is merged", AFTER) },
        { bars: [{ label: "k before", value: f.kBefore, max: f.kAfter, text: fmt(f.kBefore, 0), fmt: (v) => fmt(v, 0) }, { label: "k after", value: f.kAfter, max: f.kAfter, text: fmt(f.kAfter, 0), fmt: (v) => fmt(v, 0) }] },
      ],
    },
    {
      rows: [
        { label: `Count query, sensitivity ${fmt(f.sensitivity, 0)}`, bars: f.epsilons.map((e, i) => ({ label: `ε = ${fmt(e, 1)}`, value: f.scales[i], max: Math.max(...f.scales), text: `scale ${fmt(f.scales[i], 0)}` })) },
        { el: () => noiseEl() },
      ],
    },
    { rows: [{ label: "Before pasting data", chips: [c("Is it confidential?", "", "is-new"), c("Yes: approved platform only", "", "is-win"), c("Unsure: do not enter", "", "is-miss")] }] },
  ];
}

export const privacyFigure = rowsFigure(() => privacyStates());
