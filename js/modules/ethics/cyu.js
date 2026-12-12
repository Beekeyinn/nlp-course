// Check your understanding: one conceptual, one numeric with live checker, one "what breaks if".
import { fairnessGaps, impliedFpr } from "../../core/ethics.js";
import { fmt } from "../../ui/format.js";
import { h } from "../../ui/dom.js";
import { weatModel } from "./data.js";
import { T, dfn } from "../../ui/dom.js";

const TBL = { A: { tp: 20, fp: 10, fn: 10, tn: 60 }, B: { tp: 8, fp: 2, fn: 12, tn: 78 } };

export function buildCyu(body, env) {
  const { choice } = env.ctx.sections;
  const m = weatModel();
  choice(body, {
    q: `<strong>1. Concept.</strong> The gender direction is projected out of every occupation vector and the association score drops to zero. Is the embedding now unbiased?`,
    options: [
      { text: "Yes: a score of zero means no bias is left anywhere." },
      { text: `No. The score only tests the direction we removed. Occupations still cluster by their old stereotype: neighbour purity is ${fmt(m.purityAfter, 2)} after projection (${fmt(m.purityBefore, 2)} before), so the bias resurfaces in neighbourhoods.`, ok: true },
      { text: "No, because projecting a vector makes it longer." },
    ],
    why: "A single score tests a single direction. Words keep the other features that correlate with the old stereotype.",
  });

  const g = () => fairnessGaps(TBL.A, TBL.B);
  const num = h(
    "div",
    { class: "cyu-num" },
    h("p", { html: `<strong>2. Numbers.</strong> Group A: TP ${TBL.A.tp}, FP ${TBL.A.fp}, FN ${TBL.A.fn}, TN ${TBL.A.tn}. Group B: TP ${TBL.B.tp}, FP ${TBL.B.fp}, FN ${TBL.B.fn}, TN ${TBL.B.tn}. Compute the ${dfn("demographic parity")} difference and the ${dfn("equal opportunity")} gap (A minus B).` }),
  );
  body.append(num);
  env.ctx.sections.checker(num, {
    label: "Demographic parity difference, equal opportunity gap (2 numbers)",
    expected: () => [g().demographicParity, g().equalOpportunity],
    steps: [
      { text: `Selection rates: A = (${TBL.A.tp} + ${TBL.A.fp}) / 100 and B = (${TBL.B.tp} + ${TBL.B.fp}) / 100, so the difference is ${fmt(g().demographicParity, 4)}.` },
      { text: `TPR = TP / (TP + FN): A = ${TBL.A.tp} / ${TBL.A.tp + TBL.A.fn}, B = ${TBL.B.tp} / ${TBL.B.tp + TBL.B.fn}. The gap is ${fmt(g().equalOpportunity, 4)}.`, tex: T`\mathrm{EO}=${fmt(g().equalOpportunity, 4)}` },
    ],
  });

  const P = { a: 0.3, b: 0.6, tpr: 0.8, ppv: 0.8 }; // givens of question 3
  const fa = impliedFpr(P.a, P.tpr, P.ppv);
  const fb = impliedFpr(P.b, P.tpr, P.ppv);
  choice(body, {
    q: `<strong>3. What breaks if…</strong> two groups have different ${dfn("base rate", "base rates")} (${fmt(P.a, 2)} and ${fmt(P.b, 2)}) and you demand equal TPR (${fmt(P.tpr, 2)}) and equal PPV (${fmt(P.ppv, 2)}) in both?`,
    options: [
      { text: "Nothing: the false positive rate is free to match as well." },
      { text: `The false positive rates are forced apart: ${fmt(fa, 4)} for the first group and ${fmt(fb, 4)} for the second, so equalised odds cannot hold too. Only a perfect classifier or equal base rates escapes this.`, ok: true },
      { text: "Both groups must get the same selection rate." },
    ],
    why: "FPR = p/(1 − p) × (1 − PPV)/PPV × TPR. With TPR and PPV fixed, FPR moves with the base rate p, so it differs when p differs.",
  });
}
