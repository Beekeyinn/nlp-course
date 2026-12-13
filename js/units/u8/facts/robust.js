// 8.3.1 robustness and debugging: accuracy drop and slice numbers and the prose that quotes them. Pure (no DOM); arithmetic from ../calc.js.
import { fmt } from "../../../ui/format.js";
import { int, plain } from "../../u1/kit.js";
import { dropStats, overallAccuracy } from "../calc.js";
import { subject } from "../text/u8-3-1.js";

export const D = subject.data;
const d2 = (x) => fmt(x, 2);
const d3 = (x) => fmt(x, 3);

export function robustFacts() {
  const [common, rare] = D.slices;
  const cases = D.slices.reduce((s, x) => s + x.cases, 0);
  return { drop: { ...D.drop, ...dropStats(D.drop) }, slices: D.slices, common, rare, cases, overall: overallAccuracy(D.slices) };
}

/** Theory points with live numbers: item index -> () => string[]. */
export function robustTheoryText(f) {
  const { drop, common, rare, cases, overall } = f;
  return {
    2: () => [
      "Run the same test set clean and perturbed and compare.",
      `If accuracy is ${d2(drop.clean)} on clean text and ${d2(drop.perturbed)} on text with typos, the drop is ${d2(drop.clean)} - ${d2(drop.perturbed)} = ${d2(drop.absolute)}.`,
      `That is ${d2(drop.absolute)} / ${d2(drop.clean)} = ${fmt(drop.relative * 100, 1)} percent of the clean score.`,
      "Report the perturbation type, since each tests a different weakness.",
    ],
    4: () => [
      "One overall number hides weak groups.",
      `If ${int(common.cases)} test cases score ${d2(common.accuracy)} and ${int(rare.cases)} cases of one kind score ${d2(rare.accuracy)}, overall accuracy is (${plain(common.cases * common.accuracy)} + ${plain(rare.cases * rare.accuracy)}) / ${int(cases)} = ${d3(overall)}.`,
      `That looks fine while the small slice fails ${rare.accuracy === 0.5 ? "half the time" : `${fmt((1 - rare.accuracy) * 100, 0)} percent of the time`}.`,
      "Sort errors into types, count each type, and slice by group, length, language and topic.",
    ],
  };
}

/** Pitfall text with live numbers: item index -> { pitfall index in that item -> () => string }. */
export function robustPitfallText(f) {
  const { drop, rare, overall } = f;
  return {
    2: { 0: () => `Quote the clean score beside the perturbed one. ${d2(drop.perturbed)} means little without the ${d2(drop.clean)} it fell from.` },
    4: { 0: () => `Report the metric per group, language and topic. A ${d3(overall)} overall can contain a ${d2(rare.accuracy)} slice.` },
  };
}
